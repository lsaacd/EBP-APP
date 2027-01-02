/**
 * Native audio driver (iOS AVQueuePlayer + Android ExoPlayer via react-native-track-player).
 *
 * AGENT NOTE — December 10, 2026 Instant-Skip & Lossless R2 Trim Architecture:
 * • Low-latency startup: `waitForBuffer: false` disables iOS AVPlayer's stall-wait
 *   (`automaticallyWaitsToMinimizeStalling = false`), and `playBuffer: 0.5` lowers
 *   Android ExoPlayer's startup buffer from 2.5 s to 0.5 s.
 * • Zero-teardown sliding queue (`[prev?, current, next?]`): NEVER call `TrackPlayer.reset()`
 *   between skips — on iOS `reset()` sets `currentItem = nil`, which deactivates the
 *   AirPods `AVAudioSession` and causes Bluetooth renegotiation lag. We instead advance
 *   via `skipToNext()` / `skipToPrevious()` / `skip()`, or swap non-adjacent tracks in-place
 *   with `TrackPlayer.load(track)`, reserving `reset()` strictly for explicit Stop/clear.
 * • No JS silence-seek offsets: all 612 recordings with leading/trailing dead air were
 *   losslessly trimmed directly on Cloudflare R2 (`?v=2` in `data/audioRegistry.native.ts`)
 *   with `+faststart` (`moov` at byte 0), so every recording begins on byte 0 and hands off
 *   gaplessly via `Event.PlaybackActiveTrackChanged` with zero `seekTo` latency.
 */
import TrackPlayer, { AppKilledPlaybackBehavior, Capability, Event, RepeatMode, State } from 'react-native-track-player';
import { Asset } from 'expo-asset';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { hasHymnAudio } from '../data/audioRegistry';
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
let overrideArtworkUri: string | null = null;
let artworkUpdateGen = 0;
let trackTitleResolver: ((id: string, fallbackTitle: string) => string) | null = null;

// Sliding native queue & smart background prefetch state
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

export function setLockScreenArtworkUri(
  uri: string | null,
  opts?: { updateActiveTrackInQueue?: boolean },
) {
  const normalized = uri && uri.trim().length > 0 ? uri.trim() : null;
  if (overrideArtworkUri === normalized) return;
  overrideArtworkUri = normalized;
  const gen = ++artworkUpdateGen;
  if (!ready) return;
  const activeId = nativePlayer.getSnapshot().currentHymnId;
  if (!activeId) return;
  const updateActiveInQueue = Boolean(opts?.updateActiveTrackInQueue);
  void (async () => {
    try {
      const artwork = await getCoverArtworkUri();
      if (gen !== artworkUpdateGen) return;
      const { title, artist } = buildTrackMetadata(activeId);
      let updatedActiveViaQueue = false;

      if (
        hasSlidingQueueApi() &&
        typeof TrackPlayer.updateMetadataForTrack === 'function'
      ) {
        const [queue, activeIdx] = await Promise.all([
          TrackPlayer.getQueue(),
          TrackPlayer.getActiveTrackIndex(),
        ]);
        if (gen !== artworkUpdateGen) return;
        for (let idx = 0; idx < queue.length; idx += 1) {
          if (gen !== artworkUpdateGen) return;
          const isCurrent = typeof activeIdx === 'number' && idx === activeIdx;
          // On Android, updateMetadataForTrack calls ExoPlayer replaceItem() which can glitch
          // the actively playing track; only update active track in-place on iOS (safe mutation)
          // while always updating pre-queued prev/next items on both platforms.
          if (isCurrent && !updateActiveInQueue) continue;
          const item = queue[idx];
          const itemMeta = item?.id
            ? buildTrackMetadata(String(item.id))
            : {
                title: (item?.title as string | undefined) || title,
                artist: (item?.artist as string | undefined) || artist,
              };
          await TrackPlayer.updateMetadataForTrack(idx, {
            title: itemMeta.title,
            artist: itemMeta.artist,
            artwork,
          });
          if (isCurrent) updatedActiveViaQueue = true;
        }
      }

      if (
        !updatedActiveViaQueue &&
        gen === artworkUpdateGen &&
        typeof TrackPlayer.updateNowPlayingMetadata === 'function'
      ) {
        await TrackPlayer.updateNowPlayingMetadata({ title, artist, artwork });
      }
    } catch {
      // Non-critical: lock-screen metadata refreshes on next track load anyway
    }
  })();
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
  if (overrideArtworkUri) {
    return Promise.resolve(overrideArtworkUri);
  }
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
      existingNext.url === nextTrack.url &&
      existingNext.artwork === nextTrack.artwork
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
  async load(id: string, options?: LoadOptions) {
    clearPendingPrefetch();
    upcomingSyncGen += 1;

    // Fast path: reuse warm native queue via skipToNext / skipToPrevious / skip / in-place load
    // without calling reset() (which deactivates iOS AVAudioSession on AirPods!).
    if (hasSlidingQueueApi()) {
      const [queue, activeIdx] = await Promise.all([
        TrackPlayer.getQueue(),
        TrackPlayer.getActiveTrackIndex(),
      ]);

      if (typeof activeIdx === 'number' && queue.length > 0) {
        const direction = options?.direction;

        if (
          direction === 1 &&
          queue[activeIdx + 1]?.id === id &&
          typeof TrackPlayer.skipToNext === 'function'
        ) {
          await TrackPlayer.skipToNext();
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
          await TrackPlayer.skipToPrevious();
          void resolvePlaybackUri(id, { deferSaveMs: SELF_CACHE_DEFER_MS }).catch(() => {});
          return;
        }

        const existingIdx = queue.findIndex(item => item?.id === id);
        if (existingIdx >= 0 && existingIdx !== activeIdx && typeof TrackPlayer.skip === 'function') {
          await TrackPlayer.skip(existingIdx);
          void resolvePlaybackUri(id, { deferSaveMs: SELF_CACHE_DEFER_MS }).catch(() => {});
          void trimOldHistory();
          return;
        }

        if (typeof TrackPlayer.load === 'function') {
          const track = await buildTrackForActive(id);
          await TrackPlayer.load(track);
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
      return;
    }

    // Minimal fallback (e.g. unit test mocks without queue inspection APIs)
    const track = await buildTrackForActive(id);
    await TrackPlayer.reset();
    await TrackPlayer.add(track);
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
    if (typeof cancelDeferredAudioSaves === 'function') {
      cancelDeferredAudioSaves();
    }
    if (ready) await TrackPlayer.reset();
  },
  seek: position => TrackPlayer.seekTo(position),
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
    if (event.state === State.Error) nativePlayer.playbackError(event.error);
    else {
      const isPlaying = event.state === State.Playing;
      const isLoading = event.state === State.Loading || event.state === State.Buffering;
      const explicitlyPaused =
        event.state === State.Paused ||
        event.state === State.Stopped ||
        event.state === State.Ended;
      nativePlayer.playbackState(isPlaying, isLoading, explicitlyPaused);
    }
  });
}

export const androidPlayer = nativePlayer;
export const registerAndroidPlaybackService = registerPlaybackService;
