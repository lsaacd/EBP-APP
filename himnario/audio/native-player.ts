import TrackPlayer, { AppKilledPlaybackBehavior, Capability, Event, RepeatMode, State } from 'react-native-track-player';
import { Asset } from 'expo-asset';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { hasHymnAudio } from '../data/audioRegistry';
import { getHymnAudioLeadTrim } from '../data/audioLeadTrim';
import {
  cancelDeferredAudioSaves,
  peekPlaybackUri,
  resolvePlaybackUri,
  saveHymnAudio,
} from './offline-audio';
import { createAndroidPlaybackController, type LoadOptions } from './android-playback-controller';

let ready = false;
let preparing: Promise<void> | null = null;
let cachedArtworkPromise: Promise<string | undefined> | null = null;
let trackTitleResolver: ((id: string, fallbackTitle: string) => string) | null = null;

// Sliding native queue & smart background prefetch state
let pendingLeadTrim: { id: string; target: number } | null = null;
let upcomingSyncGen = 0;
let prefetchGen = 0;
let prefetchTimer: ReturnType<typeof setTimeout> | null = null;

const SELF_CACHE_DEFER_MS = 1200;
const NEIGHBOR_PREFETCH_DEFER_MS = 1100;

export function setTrackTitleResolver(
  resolver: ((id: string, fallbackTitle: string) => string) | null,
) {
  trackTitleResolver = resolver;
}

function hasSlidingQueueApi(): boolean {
  return (
    typeof TrackPlayer.getQueue === 'function' &&
    typeof TrackPlayer.getActiveTrackIndex === 'function'
  );
}

async function prepare() {
  if (ready) return;
  if (!preparing) {
    preparing = (async () => {
      try {
        // Low-latency startup: disable iOS AVPlayer stall-wait delay (waitForBuffer: false)
        // and shrink Android ExoPlayer initial playBuffer from 2.5s -> 0.5s.
        await TrackPlayer.setupPlayer({
          waitForBuffer: false,
          minBuffer: 5,
          maxBuffer: 25,
          playBuffer: 0.5,
          backBuffer: 10,
        });
      } catch (error) {
        if ((error as { code?: string }).code !== 'player_already_initialized') throw error;
      }
      await TrackPlayer.updateOptions({
        capabilities: [Capability.Play, Capability.Pause, Capability.Stop, Capability.SkipToNext, Capability.SkipToPrevious, Capability.SeekTo],
        compactCapabilities: [Capability.Play, Capability.Pause, Capability.SkipToNext],
        android: { appKilledPlaybackBehavior: AppKilledPlaybackBehavior.StopPlaybackAndRemoveNotification },
      });
      ready = true;
    })().finally(() => { preparing = null; });
  }
  return preparing;
}

function getCoverArtworkUri(): Promise<string | undefined> {
  if (!cachedArtworkPromise) {
    cachedArtworkPromise = (async () => {
      try {
        const asset = Asset.fromModule(require('../assets/images/EBP_HYMN_COVER.png'));
        if (!asset.localUri) await asset.downloadAsync();
        return asset.localUri || asset.uri;
      } catch (error) {
        console.warn('[NativePlayback] Artwork unavailable:', error);
        cachedArtworkPromise = null;
        return undefined;
      }
    })();
  }
  return cachedArtworkPromise;
}

function buildTrackMetadata(id: string) {
  const data = id.startsWith('E') ? estribillosData : hymnsData;
  const hymn = data.find((item: { id: string | number }) => String(item.id) === id);
  const fallbackTitle = hymn?.title || `Himno ${id}`;
  const title = trackTitleResolver ? trackTitleResolver(id, fallbackTitle) : fallbackTitle;
  return {
    title,
    artist: hymn?.author || 'Himnario El Buen Pastor',
  };
}

async function buildTrackForActive(id: string) {
  const [url, artwork] = await Promise.all([
    resolvePlaybackUri(id, { deferSaveMs: SELF_CACHE_DEFER_MS }),
    getCoverArtworkUri(),
  ]);
  const { title, artist } = buildTrackMetadata(id);
  return { id, url, title, artist, artwork };
}

async function buildTrackForLookahead(id: string) {
  const uriResolver =
    typeof peekPlaybackUri === 'function'
      ? peekPlaybackUri(id).then(r => r.uri)
      : resolvePlaybackUri(id);
  const [url, artwork] = await Promise.all([uriResolver, getCoverArtworkUri()]);
  const { title, artist } = buildTrackMetadata(id);
  return { id, url, title, artist, artwork };
}

function armLeadTrim(id: string): number {
  const target = getHymnAudioLeadTrim(id);
  pendingLeadTrim = target > 0 ? { id, target } : null;
  return target;
}

async function applyPendingLeadTrimIfNeeded() {
  const trim = pendingLeadTrim;
  if (!trim) return;
  pendingLeadTrim = null;
  try {
    if (typeof TrackPlayer.getProgress === 'function') {
      const { position } = await TrackPlayer.getProgress();
      if (Number.isFinite(position) && position >= trim.target - 0.12) return;
    }
    await TrackPlayer.seekTo(trim.target);
  } catch {
    // Ignore transient seek races during rapid track switches.
  }
}

/** Keeps at most 1 previous track behind the active item so the native queue stays <= 3 items. */
async function trimOldHistory() {
  if (!hasSlidingQueueApi() || typeof TrackPlayer.remove !== 'function') return;
  try {
    const activeIdx = await TrackPlayer.getActiveTrackIndex();
    if (typeof activeIdx === 'number' && activeIdx > 1) {
      const staleIndexes: number[] = [];
      for (let i = 0; i < activeIdx - 1; i += 1) staleIndexes.push(i);
      await TrackPlayer.remove(staleIndexes);
    }
  } catch {
    // Non-critical housekeeping
  }
}

async function syncUpcomingTrack(nextId: string | null) {
  if (!ready || !hasSlidingQueueApi() || typeof TrackPlayer.removeUpcomingTracks !== 'function') {
    return;
  }
  const gen = ++upcomingSyncGen;
  try {
    await trimOldHistory();
    if (gen !== upcomingSyncGen) return;

    const [queue, activeIdx] = await Promise.all([
      TrackPlayer.getQueue(),
      TrackPlayer.getActiveTrackIndex(),
    ]);
    if (gen !== upcomingSyncGen || typeof activeIdx !== 'number') return;

    if (!nextId) {
      if (queue.length > activeIdx + 1) {
        await TrackPlayer.removeUpcomingTracks();
      }
      return;
    }

    const nextTrack = await buildTrackForLookahead(nextId);
    if (gen !== upcomingSyncGen) return;

    const existingNext = queue[activeIdx + 1];
    if (
      existingNext?.id === nextId &&
      queue.length === activeIdx + 2 &&
      existingNext.url === nextTrack.url
    ) {
      return;
    }

    if (queue.length > activeIdx + 1) {
      await TrackPlayer.removeUpcomingTracks();
    }
    if (gen !== upcomingSyncGen) return;
    await TrackPlayer.add(nextTrack);
  } catch {
    // Lookahead is strictly opportunistic; never interrupt active playback.
  }
}

function clearPendingPrefetch() {
  prefetchGen += 1;
  if (prefetchTimer) {
    clearTimeout(prefetchTimer);
    prefetchTimer = null;
  }
}

function scheduleNeighborPrefetch(ids: string[]) {
  clearPendingPrefetch();
  if (!ids.length || typeof saveHymnAudio !== 'function') return;
  const gen = prefetchGen;
  prefetchTimer = setTimeout(() => {
    prefetchTimer = null;
    void (async () => {
      for (let i = 0; i < ids.length; i += 1) {
        if (gen !== prefetchGen) return;
        const targetId = ids[i];
        try {
          const saved = await saveHymnAudio(targetId);
          // Once the immediate next track (+1) lands on disk, upgrade the pre-queued native item to file://
          if (saved && i === 0 && gen === prefetchGen) {
            void syncUpcomingTrack(targetId);
          }
        } catch {
          // Ignore individual background prefetch failures
        }
      }
    })();
  }, NEIGHBOR_PREFETCH_DEFER_MS);
}

export const nativePlayer = createAndroidPlaybackController({
  prepare,
  getLeadTrim: getHymnAudioLeadTrim,
  async load(id: string, options?: LoadOptions) {
    clearPendingPrefetch();
    upcomingSyncGen += 1;
    const leadTrim = armLeadTrim(id);

    // Fast path: reuse warm native queue via skipToNext / skipToPrevious / skip / in-place load
    // without calling reset() (which deactivates iOS AVAudioSession on AirPods!).
    if (hasSlidingQueueApi()) {
      const [queue, activeIdx] = await Promise.all([
        TrackPlayer.getQueue(),
        TrackPlayer.getActiveTrackIndex(),
      ]);

      if (typeof activeIdx === 'number' && queue.length > 0) {
        const direction = options?.direction;
        const initPos = leadTrim > 0 ? leadTrim : -1;

        if (
          direction === 1 &&
          queue[activeIdx + 1]?.id === id &&
          typeof TrackPlayer.skipToNext === 'function'
        ) {
          await TrackPlayer.skipToNext(initPos);
          // Trigger deferred offline save in case the pre-queued track was still streaming remotely
          void resolvePlaybackUri(id, { deferSaveMs: SELF_CACHE_DEFER_MS }).catch(() => {});
          void trimOldHistory();
          return;
        }

        if (
          direction === -1 &&
          activeIdx > 0 &&
          queue[activeIdx - 1]?.id === id &&
          typeof TrackPlayer.skipToPrevious === 'function'
        ) {
          await TrackPlayer.skipToPrevious(initPos);
          void resolvePlaybackUri(id, { deferSaveMs: SELF_CACHE_DEFER_MS }).catch(() => {});
          return;
        }

        const existingIdx = queue.findIndex(item => item?.id === id);
        if (existingIdx >= 0 && existingIdx !== activeIdx && typeof TrackPlayer.skip === 'function') {
          await TrackPlayer.skip(existingIdx, initPos);
          void resolvePlaybackUri(id, { deferSaveMs: SELF_CACHE_DEFER_MS }).catch(() => {});
          void trimOldHistory();
          return;
        }

        if (typeof TrackPlayer.load === 'function') {
          const track = await buildTrackForActive(id);
          await TrackPlayer.load(track);
          if (leadTrim > 0) {
            await TrackPlayer.seekTo(leadTrim);
          }
          if (typeof TrackPlayer.removeUpcomingTracks === 'function') {
            await TrackPlayer.removeUpcomingTracks();
          }
          return;
        }
      }

      // Cold start (empty native queue) or driver without TrackPlayer.load
      const track = await buildTrackForActive(id);
      if (queue.length > 0) {
        await TrackPlayer.reset();
      }
      await TrackPlayer.add(track);
      if (leadTrim > 0) {
        await TrackPlayer.seekTo(leadTrim);
      }
      return;
    }

    // Minimal fallback (e.g. unit test mocks without queue inspection APIs)
    const track = await buildTrackForActive(id);
    await TrackPlayer.reset();
    await TrackPlayer.add(track);
    if (leadTrim > 0) {
      await TrackPlayer.seekTo(leadTrim);
    }
  },
  syncUpcoming: syncUpcomingTrack,
  prefetchNeighbors: scheduleNeighborPrefetch,
  prefetch(id) {
    if (typeof saveHymnAudio === 'function') {
      void Promise.resolve(saveHymnAudio(id)).catch(() => {});
    }
  },
  play: () => TrackPlayer.play(),
  pause: () => TrackPlayer.pause(),
  // Stop can arrive before a track was selected; never initialize a service in the background.
  async reset() {
    clearPendingPrefetch();
    upcomingSyncGen += 1;
    pendingLeadTrim = null;
    if (typeof cancelDeferredAudioSaves === 'function') {
      cancelDeferredAudioSaves();
    }
    if (ready) await TrackPlayer.reset();
  },
  seek(position) {
    // Manual seek always takes precedence over automatic leading-silence jump.
    pendingLeadTrim = null;
    return TrackPlayer.seekTo(position);
  },
  async setRate(rate) { if (ready) await TrackPlayer.setRate(rate); },
  getPlayWhenReady: () => TrackPlayer.getPlayWhenReady(),
  async setRepeatOne(enabled) { await TrackPlayer.setRepeatMode(enabled ? RepeatMode.Track : RepeatMode.Off); },
  hasAudio: hasHymnAudio,
  collection: id => (id.startsWith('E') ? estribillosData : hymnsData).map((h: { id: string | number }) => String(h.id)),
  report: error => console.warn('[NativePlayback]', error),
});

let registered = false;

/** Registered once by service.js on both iOS and Android; none of these actions depend on a mounted screen. */
export function registerPlaybackService() {
  if (registered) return;
  registered = true;
  TrackPlayer.addEventListener(Event.RemotePlay, () => nativePlayer.play());
  TrackPlayer.addEventListener(Event.RemotePause, () => nativePlayer.pause());
  TrackPlayer.addEventListener(Event.RemoteStop, () => nativePlayer.clear());
  TrackPlayer.addEventListener(Event.RemoteNext, () => nativePlayer.next());
  TrackPlayer.addEventListener(Event.RemotePrevious, () => nativePlayer.previous());
  TrackPlayer.addEventListener(Event.RemoteSeek, event => nativePlayer.seek(event.position));
  TrackPlayer.addEventListener(Event.RemoteDuck, event => nativePlayer.interrupt(event));
  TrackPlayer.addEventListener(Event.PlaybackQueueEnded, () => nativePlayer.ended());
  TrackPlayer.addEventListener(Event.PlaybackError, error => nativePlayer.playbackError(error));
  if (Event.PlaybackActiveTrackChanged) {
    TrackPlayer.addEventListener(Event.PlaybackActiveTrackChanged, event => {
      const nextTrackId = event?.track?.id;
      if (nextTrackId !== undefined && nextTrackId !== null) {
        void nativePlayer.nativeTrackChanged(String(nextTrackId));
      }
    });
  }
  TrackPlayer.addEventListener(Event.PlaybackState, event => {
    if (event.state === State.Error) {
      pendingLeadTrim = null;
      nativePlayer.playbackError(event.error);
    } else {
      if (
        pendingLeadTrim &&
        (event.state === State.Ready || event.state === State.Playing)
      ) {
        void applyPendingLeadTrimIfNeeded();
      }
      nativePlayer.playbackState(event.state === State.Playing, event.state === State.Loading || event.state === State.Buffering);
    }
  });
}

export const androidPlayer = nativePlayer;
export const registerAndroidPlaybackService = registerPlaybackService;
