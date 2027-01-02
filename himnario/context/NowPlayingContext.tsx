/**
 * NowPlayingContext — Global audio state for the entire app (iOS & Android).
 *
 * Uses react-native-track-player via the shared, UI-independent controller in
 * `audio/native-player.ts` for lock screen controls, Control Center (iOS),
 * Dynamic Island (iOS), and notification media controls (Android).
 */
import React, { createContext, useContext, useState, useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Asset } from 'expo-asset';
import * as Haptics from '../utils/haptics';
import {
  nativePlayer,
  setLockScreenArtworkUri,
  setTrackTitleResolver,
} from '../audio/native-player';
import { refreshOfflineAudio } from '../audio/offline-audio';
import { useLanguage } from './LanguageContext';
import { ALABANZAS_ENGLISH } from '../data/alabanzasEnglish';
import {
  hymnCoversStore,
  initHymnCovers,
  resolveActiveHymnCover,
} from '../data/hymnCovers';

const LAST_PLAYED_STORAGE_KEY = '@ebp_last_played_hymn_id';

export type SleepTimerState =
  | { mode: 'off' }
  | { mode: 'endOfHymn'; hymnId: string }
  | { mode: 'deadline'; endsAt: number };

interface NowPlayingState {
  isLoading?: boolean;
  playbackError?: string | null;
  /** The hymn ID currently loaded (null = nothing loaded) */
  currentHymnId: string | null;
  /** The last hymn ID played in this or a previous session */
  lastPlayedHymnId: string | null;
  /** Whether audio is actively playing */
  isPlaying: boolean;
  /** Whether the full-screen player modal is open */
  showFullPlayer: boolean;
  /** Live rendered height of the floating MiniPlayer bar */
  miniPlayerHeight: number;
  /** Report the measured MiniPlayer bar height from RootLayout */
  setMiniPlayerHeight: (height: number) => void;
  /** Shuffle mode */
  isShuffled: boolean;
  /** Repeat mode */
  repeatMode: 'off' | 'all' | 'one';
  /** Current playback speed multiplier (default 1) */
  playbackRate: number;
  /** The list of hymn IDs currently in the playback queue (for playlists / favorites) */
  currentQueueIds: string[] | null;
  /** Optional human-readable label for the active queue (e.g. "Mis Favoritos" or playlist name) */
  queueLabel: string | null;
  /** Set a custom playback queue */
  setQueue: (ids: string[] | null, label?: string | null) => void;
  /** Change playback speed (e.g. 0.75, 0.85, 1, 1.15, 1.25, 1.5) */
  setPlaybackRate: (rate: number) => void;
  /** Open the full-screen player for a specific hymn */
  openPlayer: (
    hymnId: string,
    queueIds?: string[] | null,
    opts?: { label?: string | null; shuffle?: boolean },
  ) => void;
  /** Close the full-screen player (audio keeps playing) */
  closeFullPlayer: () => void;
  /** Fully stop and clear now-playing state */
  clearNowPlaying: () => void;
  /** Play / Pause toggle */
  togglePlayPause: () => void;
  /** Skip to next track */
  skipNext: (opts?: { silent?: boolean }) => void;
  /** Skip to previous track */
  skipPrev: (opts?: { silent?: boolean }) => void;
  /** Change the current track (used internally by the full player) */
  setCurrentHymnId: (id: string, queueIds?: string[] | null) => void;
  /** Toggle shuffle */
  toggleShuffle: () => void;
  /** Deterministically set shuffle mode */
  setShuffle: (enabled: boolean) => void;
  /** Cycle repeat mode */
  cycleRepeat: () => void;
  /** Session-only sleep timer (Oyelo pattern — resets cleanly on relaunch) */
  sleepTimer: SleepTimerState;
  /** Start a countdown sleep timer in minutes */
  setSleepTimerMinutes: (minutes: number) => void;
  /** Pause automatically as soon as the current hymn finishes */
  setSleepTimerEndOfHymn: () => void;
  /** Cancel any active sleep timer */
  clearSleepTimer: () => void;
  /** True while the hymn reader is in distraction-free Fullscreen Focus mode (hides MiniPlayer). */
  readerFullscreen: boolean;
  /** Toggle distraction-free Fullscreen Focus mode from the hymn reader. */
  setReaderFullscreen: (enabled: boolean) => void;
}

const NowPlayingContext = createContext<NowPlayingState | null>(null);

export function useNowPlaying() {
  const ctx = useContext(NowPlayingContext);
  if (!ctx) throw new Error('useNowPlaying must be inside NowPlayingProvider');
  return ctx;
}

export function NowPlayingProvider({ children }: { children: React.ReactNode }) {
  const { hymnLanguage } = useLanguage();
  const displayHymnLang = hymnLanguage;
  const snapshot = useSyncExternalStore(nativePlayer.subscribe, nativePlayer.getSnapshot);
  const coverState = useSyncExternalStore(
    hymnCoversStore.subscribe,
    hymnCoversStore.getSnapshot,
    hymnCoversStore.getSnapshot,
  );
  const [showFullPlayer, setShowFullPlayer] = useState(false);
  const [readerFullscreen, setReaderFullscreen] = useState(false);
  const [miniPlayerHeight, setMiniPlayerHeight] = useState(0);
  const [lastPlayedHymnId, setLastPlayedHymnId] = useState<string | null>(null);
  const [queueLabel, setQueueLabel] = useState<string | null>(null);
  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>({ mode: 'off' });

  // Enforce deadline sleep timer with exact timeout + periodic wall-clock check on wake
  useEffect(() => {
    if (sleepTimer.mode !== 'deadline') return;
    const checkDeadline = () => {
      if (Date.now() >= sleepTimer.endsAt) {
        setSleepTimer({ mode: 'off' });
        void nativePlayer.pause();
      }
    };
    const remaining = Math.max(0, sleepTimer.endsAt - Date.now());
    const timer = setTimeout(checkDeadline, remaining);
    const heartbeat = setInterval(checkDeadline, 3000);
    return () => {
      clearTimeout(timer);
      clearInterval(heartbeat);
    };
  }, [sleepTimer]);

  // Enforce "End of this hymn" sleep timer as soon as track advances
  useEffect(() => {
    if (sleepTimer.mode !== 'endOfHymn') return;
    if (!snapshot.currentHymnId) {
      setSleepTimer({ mode: 'off' });
      return;
    }
    if (snapshot.currentHymnId !== sleepTimer.hymnId) {
      setSleepTimer({ mode: 'off' });
      void nativePlayer.pause();
    }
  }, [sleepTimer, snapshot.currentHymnId]);

  useEffect(() => {
    setTrackTitleResolver((id, fallbackTitle) =>
      displayHymnLang === 'en' ? ALABANZAS_ENGLISH[id]?.title || fallbackTitle : fallbackTitle,
    );
  }, [displayHymnLang]);

  useEffect(() => {
    void initHymnCovers();
    void refreshOfflineAudio();
    AsyncStorage.getItem(LAST_PLAYED_STORAGE_KEY)
      .then((stored) => {
        if (stored) setLastPlayedHymnId(stored);
      })
      .catch(() => {});
  }, []);

  // Keep iOS Lock Screen, Control Center, Dynamic Island, and Android notification artwork
  // synced live with the user's chosen 1:1 square Portada del Himnario.
  useEffect(() => {
    let cancelled = false;
    const active = resolveActiveHymnCover(coverState, null, 'square');
    const source = active.source;
    const syncOpts = { updateActiveTrackInQueue: Platform.OS === 'ios' };
    if (typeof source === 'object' && source && 'uri' in source) {
      setLockScreenArtworkUri(source.uri || null, syncOpts);
      return () => {
        cancelled = true;
      };
    }
    try {
      const asset = Asset.fromModule(source);
      if (asset.localUri) {
        setLockScreenArtworkUri(asset.localUri, syncOpts);
      } else {
        void asset
          .downloadAsync()
          .then(() => {
            if (!cancelled) setLockScreenArtworkUri(asset.localUri || asset.uri || null, syncOpts);
          })
          .catch(() => {
            if (!cancelled) setLockScreenArtworkUri(asset.uri || null, syncOpts);
          });
      }
    } catch {
      // Keep default bundled artwork on error
    }
    return () => {
      cancelled = true;
    };
  }, [coverState]);

  useEffect(() => {
    if (!snapshot.currentHymnId) {
      setShowFullPlayer(false);
    } else {
      setLastPlayedHymnId(snapshot.currentHymnId);
      AsyncStorage.setItem(LAST_PLAYED_STORAGE_KEY, snapshot.currentHymnId).catch(() => {});
    }
  }, [snapshot.currentHymnId]);

  return (
    <NowPlayingContext.Provider
      value={{
        currentHymnId: snapshot.currentHymnId,
        lastPlayedHymnId,
        isPlaying: snapshot.isPlaying,
        isLoading: snapshot.isLoading,
        playbackError: snapshot.error,
        isShuffled: snapshot.isShuffled,
        repeatMode: snapshot.repeatMode,
        playbackRate: snapshot.playbackRate ?? 1,
        currentQueueIds: snapshot.currentQueueIds,
        queueLabel,
        showFullPlayer,
        miniPlayerHeight,
        setMiniPlayerHeight: (height: number) => {
          if (height > 0) {
            setMiniPlayerHeight((prev) => (Math.abs(prev - height) < 1 ? prev : height));
          }
        },
        setQueue: (ids, label) => {
          if (label !== undefined) setQueueLabel(label);
          else if (!ids) setQueueLabel(null);
          nativePlayer.setQueue(ids);
        },
        setPlaybackRate: (rate: number) => {
          void nativePlayer.setPlaybackRate(rate);
        },
        openPlayer: (id, ids, opts) => {
          if (opts?.shuffle !== undefined) {
            nativePlayer.setShuffle(opts.shuffle);
          }
          if (opts?.label !== undefined) {
            setQueueLabel(opts.label);
          } else if (ids === null) {
            setQueueLabel(null);
          }
          setShowFullPlayer(true);
          if (String(id) !== snapshot.currentHymnId || snapshot.error || ids !== undefined) void nativePlayer.open(String(id), ids);
        },
        closeFullPlayer: () => setShowFullPlayer(false),
        clearNowPlaying: () => {
          setShowFullPlayer(false);
          setQueueLabel(null);
          setSleepTimer({ mode: 'off' });
          void nativePlayer.clear();
        },
        togglePlayPause: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          void nativePlayer.toggle();
        },
        skipNext: (opts) => {
          if (!opts?.silent) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          void nativePlayer.next();
        },
        skipPrev: (opts) => {
          if (!opts?.silent) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          void nativePlayer.previous();
        },
        setCurrentHymnId: (id, ids) => {
          void nativePlayer.select(String(id), ids);
        },
        toggleShuffle: nativePlayer.toggleShuffle,
        setShuffle: nativePlayer.setShuffle,
        cycleRepeat: () => {
          void nativePlayer.cycleRepeat();
        },
        sleepTimer,
        setSleepTimerMinutes: (minutes: number) => {
          const mins = Math.max(1, Math.round(minutes));
          setSleepTimer({ mode: 'deadline', endsAt: Date.now() + mins * 60_000 });
        },
        setSleepTimerEndOfHymn: () => {
          if (!snapshot.currentHymnId) {
            setSleepTimer({ mode: 'off' });
            return;
          }
          setSleepTimer({ mode: 'endOfHymn', hymnId: snapshot.currentHymnId });
        },
        clearSleepTimer: () => {
          setSleepTimer({ mode: 'off' });
        },
        readerFullscreen,
        setReaderFullscreen,
      }}
    >
      {children}
    </NowPlayingContext.Provider>
  );
}
