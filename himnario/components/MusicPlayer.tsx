/**
 * MusicPlayer — Persistent full-screen player overlay (Portrait & 2-Column Landscape).
 *
 * Features:
 * - Gesture-driven 120 Hz expansion/collapse morphing seamlessly from/to MiniPlayer
 *   (in both portrait and sideways landscape modes)
 * - Dwell-style iOS 26 Liquid Glass top bar: circular chevron-down minimize,
 *   centered `Escuchar | Letra` segmented toggle, and circular `•••` Liquid Glass menu
 *   (Stop & close, Offline status, plus 180° flip & Portrait switch in landscape)
 * - Swipeable album art stage with neighbor preview cards & warm radial Sacred Ink aura
 * - Title + credit row with Dwell-style circular Liquid Glass Favorite & Share buttons
 * - Single-line YouTube Music–style horizontally scrollable glass pill carousel:
 *   Joined Like|Dislike (with radial LikeSparkBurst), Playlist, Community Chat,
 *   Projector, Playback Speed (native Liquid Glass MenuView), Sleep Timer (native
 *   Liquid Glass MenuView), and native AirPlay picker
 * - 120 Hz Apple Music / Dwell elastic hairline scrubber (expands smoothly on touch,
 *   tappable remaining/total time, zero oversized slider thumb)
 * - Crisp SF Symbols transport row (Shuffle, Prev, Play/Pause, Next, Repeat)
 * - Bottom `En cola` / `Up Next` in-overlay Liquid Glass queue drawer (portrait & landscape)
 */
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  interpolateColor,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons } from '@expo/vector-icons';
import { MenuView } from '@react-native-menu/menu';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Asset } from 'expo-asset';
import TrackPlayer from 'react-native-track-player';
import { useRouter } from 'expo-router';

import {
  isNativeMusicPlayerAvailable,
  NativeMusicPlayerView,
  type NativePlayerLabels,
  type NativePlayerLyricStanza,
  type NativePlayerQueueItem,
} from '../modules/native-music-player';

import MiniPlayer from './MiniPlayer';
import GlassSurface from './GlassSurface';
import GlassCloseButton from './GlassCloseButton';
import LiquidGlassSegmented from './LiquidGlassSegmented';
import AnimatedEqualizer from './AnimatedEqualizer';
import LikeSparkBurst from './LikeSparkBurst';
import ShareSheet from './ShareSheet';
import AddToPlaylistModal from './AddToPlaylistModal';
import ProjectorModal, {
  parseHymnStanzas,
  type ProjectorStanza,
} from './ProjectorModal';
import AppMenuIcon from './AppMenuIcon';
import ProjectorIcon from './ProjectorIcon';
import {
  computeSidewaysDualPaneMetrics,
  expandedArtworkFrame,
  expandedLandscapeArtworkFrame,
  isLandscapePlayerViewport,
} from '../utils/playerPresentation';
import {
  artworkSwipeDirection,
  clampArtworkDrag,
  miniPlayerFrame,
  shouldCollapsePlayer,
} from '../utils/gestureMotion';
import {
  getCurrentReaderOrientation,
  isReaderOrientationSupported,
} from '../modules/reader-orientation';
import { setPlayerManualOrientation } from '../utils/readerOrientationSync';
import { formatRepeatMarks } from '../utils/repeatMarks';
import {
  formatChorusLabel,
  parseHymnStanzas as parseHymnLyricsStanzas,
} from '../utils/hymnChorus';
import {
  AirplayRoutePicker,
  isAirplayRoutePickerAvailable,
} from '../modules/airplay-route-picker';
import * as Haptics from '../utils/haptics';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { useLanguage } from '../context/LanguageContext';
import { useFavorites } from '../context/FavoritesContext';
import { useNowPlaying } from '../context/NowPlayingContext';
import { useHymnCommunity } from '../utils/hymnCommunity';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import { showErrorToast } from '../utils/toast';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import { hasHymnAudio } from '../data/audioRegistry';
import {
  hymnCoversStore,
  initHymnCovers,
  resolveActiveHymnCover,
} from '../data/hymnCovers';
import { offlineAudio } from '../audio/offline-audio';
import { nativePlayer } from '../audio/native-player';

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────

// On iOS, omitting fontFamily (undefined) resolves to genuine Apple SF Pro with optical sizing.
// On Android, 'sans-serif' resolves to native Roboto.
const SYSTEM_FONT = Platform.OS === 'ios' ? undefined : 'sans-serif';
const QUEUE_ROW_HEIGHT = 60;
const PLAYBACK_RATES_IOS = [2, 1.75, 1.5, 1.25, 1.15, 1, 0.85, 0.75];
const PLAYBACK_RATES_ANDROID = [0.75, 0.85, 1, 1.15, 1.25, 1.5, 1.75, 2];

/** Full-bleed rounded thumb icon on a unified 24×24 optical grid. */
function ThumbIcon({
  direction,
  filled,
  size = 19,
  color,
}: {
  direction: 'up' | 'down';
  filled: boolean;
  size?: number;
  color: string;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      style={direction === 'down' ? { transform: [{ rotate: '180deg' }] } : undefined}
    >
      <Path
        d="M3.8 10.6C2.8 11 2.2 11.9 2.2 13V18.2C2.2 19.5 3.1 20.6 4.4 20.8L7.4 21.4C9 21.8 10.8 22 12.8 22H17.4C19.1 22 20.4 20.9 20.7 19.3C20.8 18.7 20.7 18.1 20.4 17.6C21.3 17.1 21.9 16.2 21.9 15.1C21.9 14.2 21.5 13.5 20.9 12.9C21.6 12.3 22 11.3 21.8 10.2C21.6 8.8 20.4 7.8 18.9 7.8H14.8C15.3 6.2 15.6 4.4 15.3 3.1C15 1.9 14.1 1.3 12.9 1.3C12.1 1.3 11.5 1.8 11.2 2.6C10.4 5 8.8 7.7 6.3 9.5C5.4 10.1 4.6 10.4 3.8 10.6Z"
        fill={filled ? color : 'none'}
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Full-bleed rounded comment-text-outline SVG matching the 2.2 stroke weight. */
function CommentIcon({
  size = 18,
  color,
}: {
  size?: number;
  color: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M2.4 5C2.4 3.5 3.6 2.4 5.1 2.4H18.9C20.4 2.4 21.6 3.5 21.6 5V15.8C21.6 17.3 20.4 18.4 18.9 18.4H10.2L5.9 21.8C5.3 22.2 4.5 21.8 4.5 21.1V18.4H5.1C3.6 18.4 2.4 17.3 2.4 15.8V5Z"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M7.2 8.2H16.8M7.2 12.6H13.4"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

const formatTime = (ms: number): string => {
  if (!ms || Number.isNaN(ms) || ms < 0) return '0:00';
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
};

// ─────────────────────────────────────────────────────────────
// ElasticProgressBar — 120 Hz Apple Music / Dwell hairline scrubber
// Isolated React.memo component so 250 ms polling never re-renders the player.
// ─────────────────────────────────────────────────────────────

const ElasticProgressBar = React.memo(function ElasticProgressBar({
  audioAvailable,
  active,
  centerCaption,
  centerHighlight = false,
  compact = false,
}: {
  active: boolean;
  audioAvailable: boolean;
  centerCaption?: string | null;
  centerHighlight?: boolean;
  compact?: boolean;
}) {
  const [{ position, duration }, setProgress] = useState({ position: 0, duration: 0 });
  const [showRemaining, setShowRemaining] = useState(true);
  const [isScrubbingUI, setIsScrubbingUI] = useState(false);
  const [seekVal, setSeekVal] = useState(0);

  const isSeekingRef = useRef(false);
  const pendingSeek = useRef<number | null>(null);
  const seekGeneration = useRef(0);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const trackWidthSV = useSharedValue(0);
  const playbackRatioSV = useSharedValue(0);
  const scrubRatioSV = useSharedValue(0);
  const isScrubbingSV = useSharedValue(false);
  const didBeginScrubSV = useSharedValue(false);
  const edgeTickSV = useSharedValue(0);
  const barHeightSV = useSharedValue(4.5);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let busy = false;
    const poll = async () => {
      if (busy) return;
      busy = true;
      try {
        const value = await TrackPlayer.getProgress();
        if (!cancelled) setProgress(value);
      } catch {
        // Player may still be warming up.
      } finally {
        busy = false;
      }
    };
    void poll();
    const timer = setInterval(() => void poll(), 250);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [active]);

  const currentMs = Math.floor((position ?? 0) * 1000);
  const durationMs = Math.floor((duration ?? 0) * 1000);
  const durationRef = useRef(durationMs);
  durationRef.current = durationMs;
  const currentMsRef = useRef(currentMs);
  currentMsRef.current = currentMs;

  useEffect(() => {
    if (pendingSeek.current !== null && Math.abs(currentMs - pendingSeek.current) < 1000) {
      pendingSeek.current = null;
      if (settleTimer.current) clearTimeout(settleTimer.current);
    }
    if (!isSeekingRef.current && pendingSeek.current === null) {
      const ratio = durationMs > 0 ? Math.max(0, Math.min(1, currentMs / durationMs)) : 0;
      playbackRatioSV.value = ratio;
    }
  }, [currentMs, durationMs, playbackRatioSV]);

  useEffect(
    () => () => {
      if (settleTimer.current) clearTimeout(settleTimer.current);
    },
    [],
  );

  const fireGrabHaptic = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, []);

  const fireEdgeHaptic = useCallback(() => {
    void Haptics.selectionAsync().catch(() => {});
  }, []);

  const handleScrubStart = useCallback(
    (ratio: number) => {
      ++seekGeneration.current;
      if (settleTimer.current) clearTimeout(settleTimer.current);
      pendingSeek.current = null;
      isSeekingRef.current = true;
      setIsScrubbingUI(true);
      const target = Math.floor(ratio * Math.max(0, durationRef.current));
      setSeekVal(target);
      fireGrabHaptic();
    },
    [fireGrabHaptic],
  );

  const handleScrubMove = useCallback((ratio: number) => {
    const target = Math.floor(ratio * Math.max(0, durationRef.current));
    setSeekVal(target);
  }, []);

  const handleScrubEnd = useCallback(
    (ratio: number) => {
      const dur = durationRef.current;
      const target = Math.floor(Math.max(0, Math.min(1, ratio)) * Math.max(0, dur));
      const generation = ++seekGeneration.current;
      isSeekingRef.current = false;
      setIsScrubbingUI(false);
      pendingSeek.current = target;
      setSeekVal(target);
      playbackRatioSV.value = dur > 0 ? Math.max(0, Math.min(1, target / dur)) : 0;
      if (settleTimer.current) clearTimeout(settleTimer.current);
      // Prevent stale 250ms polls from pulling the bar back while AVPlayer seeks.
      settleTimer.current = setTimeout(() => {
        pendingSeek.current = null;
      }, 2000);
      if (dur > 0) {
        void nativePlayer.seek(target / 1000).catch(() => {
          if (generation === seekGeneration.current) {
            pendingSeek.current = null;
            playbackRatioSV.value =
              durationRef.current > 0
                ? Math.max(0, Math.min(1, currentMsRef.current / durationRef.current))
                : 0;
          }
        });
      }
    },
    [playbackRatioSV],
  );

  const scrubGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(audioAvailable)
        .minDistance(0)
        .maxPointers(1)
        .shouldCancelWhenOutside(false)
        .onBegin((event) => {
          const width = trackWidthSV.value;
          if (width <= 0) return;
          didBeginScrubSV.value = true;
          isScrubbingSV.value = true;
          edgeTickSV.value = 0;
          barHeightSV.value = withSpring(9, { damping: 20, stiffness: 360, mass: 0.7 });
          const ratio = Math.max(0, Math.min(1, event.x / width));
          scrubRatioSV.value = ratio;
          runOnJS(handleScrubStart)(ratio);
        })
        .onUpdate((event) => {
          if (!didBeginScrubSV.value) return;
          const width = trackWidthSV.value;
          if (width <= 0) return;
          const rawRatio = event.x / width;
          const ratio = Math.max(0, Math.min(1, rawRatio));
          scrubRatioSV.value = ratio;
          if ((rawRatio <= 0 || rawRatio >= 1) && edgeTickSV.value === 0) {
            edgeTickSV.value = 1;
            runOnJS(fireEdgeHaptic)();
          } else if (rawRatio > 0.02 && rawRatio < 0.98 && edgeTickSV.value !== 0) {
            edgeTickSV.value = 0;
          }
          runOnJS(handleScrubMove)(ratio);
        })
        .onFinalize(() => {
          if (!didBeginScrubSV.value) return;
          const finalRatio = scrubRatioSV.value;
          didBeginScrubSV.value = false;
          isScrubbingSV.value = false;
          barHeightSV.value = withSpring(4.5, { damping: 22, stiffness: 320, mass: 0.75 });
          runOnJS(handleScrubEnd)(finalRatio);
        }),
    [
      audioAvailable,
      barHeightSV,
      didBeginScrubSV,
      edgeTickSV,
      fireEdgeHaptic,
      handleScrubEnd,
      handleScrubMove,
      handleScrubStart,
      isScrubbingSV,
      scrubRatioSV,
      trackWidthSV,
    ],
  );

  const trackAnimStyle = useAnimatedStyle(() => ({
    height: barHeightSV.value,
    borderRadius: barHeightSV.value / 2,
  }));

  const fillAnimStyle = useAnimatedStyle(() => {
    const ratio = isScrubbingSV.value ? scrubRatioSV.value : playbackRatioSV.value;
    const clamped = Math.max(0, Math.min(1, ratio));
    return {
      width: `${clamped * 100}%`,
      backgroundColor: isScrubbingSV.value ? '#FFFFFF' : 'rgba(255,255,255,0.88)',
    };
  });

  const displayMs =
    isScrubbingUI || pendingSeek.current !== null ? seekVal : currentMs;
  const remainingMs = Math.max(0, durationMs - displayMs);
  const rightTimeLabel =
    durationMs > 0
      ? showRemaining
        ? `-${formatTime(remainingMs)}`
        : formatTime(durationMs)
      : '0:00';

  const handleAccessibilityAction = useCallback(
    (actionName: string) => {
      if (!audioAvailable || durationMs <= 0) return;
      const step = 10_000;
      const nextMs =
        actionName === 'increment'
          ? Math.min(durationMs, displayMs + step)
          : Math.max(0, displayMs - step);
      handleScrubEnd(nextMs / durationMs);
    },
    [audioAvailable, displayMs, durationMs, handleScrubEnd],
  );

  return (
    <View style={[progressStyles.section, compact && progressStyles.sectionCompact]}>
      <GestureDetector gesture={scrubGesture}>
        <View
          collapsable={false}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Audio progress"
          accessibilityValue={{
            min: 0,
            max: Math.max(1, Math.floor(durationMs / 1000)),
            now: Math.floor(displayMs / 1000),
            text: `${formatTime(displayMs)} / ${formatTime(durationMs)}`,
          }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => handleAccessibilityAction(e.nativeEvent.actionName)}
          onLayout={({ nativeEvent: { layout } }) => {
            if (layout.width > 0) trackWidthSV.value = layout.width;
          }}
          style={progressStyles.hitArea}
        >
          <Animated.View
            style={[
              progressStyles.track,
              !audioAvailable && { opacity: 0.35 },
              trackAnimStyle,
            ]}
          >
            <Animated.View style={[progressStyles.fill, fillAnimStyle]} />
          </Animated.View>
        </View>
      </GestureDetector>

      <View style={progressStyles.timeRow}>
        <Text
          style={[
            progressStyles.timeText,
            isScrubbingUI && progressStyles.timeTextActive,
          ]}
        >
          {formatTime(displayMs)}
        </Text>

        {centerCaption ? (
          <Text
            numberOfLines={1}
            style={[
              progressStyles.centerCaption,
              centerHighlight && progressStyles.centerCaptionHighlight,
            ]}
          >
            {centerCaption}
          </Text>
        ) : (
          <View />
        )}

        <Pressable
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            setShowRemaining((prev) => !prev);
          }}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={rightTimeLabel}
        >
          <Text
            style={[
              progressStyles.timeText,
              isScrubbingUI && progressStyles.timeTextActive,
            ]}
          >
            {rightTimeLabel}
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

const progressStyles = StyleSheet.create({
  section: {
    marginTop: 2,
    marginBottom: 4,
  },
  sectionCompact: {
    marginTop: 0,
    marginBottom: 2,
  },
  hitArea: {
    width: '100%',
    height: 28,
    justifyContent: 'center',
  },
  track: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -2,
    paddingHorizontal: 1,
    gap: 8,
  },
  timeText: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '600',
    fontSize: 12,
    color: 'rgba(255,255,255,0.58)',
    fontVariant: ['tabular-nums'],
  },
  timeTextActive: {
    color: '#FFFFFF',
  },
  centerCaption: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '600',
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.52)',
    letterSpacing: 0.1,
    flexShrink: 1,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  centerCaptionHighlight: {
    color: '#FCA5A5',
    fontWeight: '700',
  },
});

// ─────────────────────────────────────────────────────────────
// UpNextQueueDrawer — Landscape-safe in-overlay Liquid Glass queue sheet
// ─────────────────────────────────────────────────────────────

interface QueueTrackEntry {
  id: string;
  number: string | number;
  title: string;
  subtitle: string;
}

const UpNextQueueDrawer = React.memo(function UpNextQueueDrawer({
  visible,
  isLandscape,
  width,
  height,
  insets,
  tracks,
  currentId,
  isPlaying,
  isShuffled,
  repeatMode,
  queueTitle,
  queueSubtitle,
  onToggleShuffle,
  onCycleRepeat,
  onSelectTrack,
  onClose,
}: {
  visible: boolean;
  isLandscape: boolean;
  width: number;
  height: number;
  insets: { top: number; bottom: number; left: number; right: number };
  tracks: QueueTrackEntry[];
  currentId: string;
  isPlaying: boolean;
  isShuffled: boolean;
  repeatMode: 'off' | 'all' | 'one';
  queueTitle: string;
  queueSubtitle: string;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSelectTrack: (id: string) => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const listRef = useRef<FlatList<QueueTrackEntry>>(null);
  const [rendered, setRendered] = useState(visible);
  const progress = useSharedValue(1);
  const dragOrigin = useSharedValue(0);

  const sheetHeight = isLandscape
    ? Math.max(250, height - Math.max(insets.top, 10) - Math.max(insets.bottom, 10) - 16)
    : Math.min(Math.round(height * 0.72), height - insets.top - 56);

  const currentIdx = useMemo(
    () => Math.max(0, tracks.findIndex((item) => item.id === currentId)),
    [tracks, currentId],
  );

  useEffect(() => {
    if (visible) {
      setRendered(true);
      cancelAnimation(progress);
      progress.value = withSpring(0, {
        damping: 26,
        stiffness: 260,
        mass: 0.85,
        overshootClamping: true,
      });
    } else if (rendered) {
      cancelAnimation(progress);
      progress.value = withTiming(
        1,
        { duration: 210, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) runOnJS(setRendered)(false);
        },
      );
    }
  }, [visible, rendered, progress]);

  // Center the currently playing hymn once the drawer opens
  useEffect(() => {
    if (!visible || !rendered || tracks.length === 0) return;
    const targetIdx = Math.max(0, currentIdx - 1);
    const timer = setTimeout(() => {
      listRef.current?.scrollToIndex({
        index: targetIdx,
        animated: false,
        viewPosition: 0.15,
      });
    }, 45);
    return () => clearTimeout(timer);
  }, [visible, rendered, currentIdx, tracks.length]);

  const dismissFromGesture = useCallback(() => {
    onClose();
  }, [onClose]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(visible)
        .activeOffsetY(10)
        .maxPointers(1)
        .onStart(() => {
          cancelAnimation(progress);
          dragOrigin.value = progress.value;
        })
        .onUpdate((e) => {
          progress.value = Math.max(
            0,
            Math.min(1, dragOrigin.value + e.translationY / Math.max(180, sheetHeight)),
          );
        })
        .onEnd((e, success) => {
          const shouldClose =
            success && (progress.value > 0.28 || (progress.value > 0.06 && e.velocityY > 750));
          if (shouldClose) {
            progress.value = withTiming(
              1,
              { duration: 185, easing: Easing.out(Easing.cubic) },
              (finished) => {
                if (finished) {
                  runOnJS(setRendered)(false);
                  runOnJS(dismissFromGesture)();
                }
              },
            );
          } else {
            progress.value = withSpring(0, {
              damping: 26,
              stiffness: 260,
              mass: 0.85,
              overshootClamping: true,
            });
          }
        }),
    [dismissFromGesture, dragOrigin, progress, sheetHeight, visible],
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [0.56, 0], Extrapolation.CLAMP),
  }));

  const sheetAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: progress.value * (sheetHeight + 40) }],
  }));

  const renderItem = useCallback(
    ({ item }: { item: QueueTrackEntry }) => {
      const active = item.id === currentId;
      const badge = item.id.startsWith('E') ? `E${item.number}` : `#${item.number}`;
      return (
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync().catch(() => {});
            onSelectTrack(item.id);
          }}
          style={({ pressed }) => [
            queueStyles.row,
            active && queueStyles.rowActive,
            pressed && { backgroundColor: 'rgba(255,255,255,0.10)' },
          ]}
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
        >
          <View style={[queueStyles.badgeBox, active && queueStyles.badgeBoxActive]}>
            {active ? (
              <AnimatedEqualizer playing={isPlaying} color="#FFFFFF" size={16} />
            ) : (
              <Text style={queueStyles.badgeText} numberOfLines={1}>
                {badge}
              </Text>
            )}
          </View>
          <View style={queueStyles.rowText}>
            <Text
              style={[queueStyles.rowTitle, active && queueStyles.rowTitleActive]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            <Text style={queueStyles.rowSub} numberOfLines={1}>
              {item.subtitle}
            </Text>
          </View>
          {active ? (
            <AppMenuIcon
              ios="waveform"
              android="graphic-eq"
              size={15}
              containerSize={17}
              color="#FCA5A5"
            />
          ) : null}
        </Pressable>
      );
    },
    [currentId, isPlaying, onSelectTrack],
  );

  if (!rendered) return null;

  const panelWidth = isLandscape
    ? Math.min(480, width - Math.max(insets.left, 20) - Math.max(insets.right, 20))
    : width;

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: '#000000' }, backdropStyle]}
      />
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityLabel={t.close}
      />

      <Animated.View
        style={[
          queueStyles.sheetAnchor,
          isLandscape
            ? {
                bottom: Math.max(insets.bottom, 10),
                alignSelf: 'center',
                width: panelWidth,
              }
            : {
                bottom: 0,
                left: 0,
                right: 0,
              },
          sheetAnimStyle,
        ]}
      >
        <GlassSurface
          stableBackdrop
          forceDark
          intensity={90}
          tonalColor="#1A0B0D"
          style={[
            queueStyles.sheet,
            {
              height: sheetHeight,
              borderBottomLeftRadius: isLandscape ? 26 : 0,
              borderBottomRightRadius: isLandscape ? 26 : 0,
              paddingBottom: isLandscape ? 8 : Math.max(insets.bottom, 14),
            },
          ]}
        >
          {/* Swipe-down header handle */}
          <GestureDetector gesture={pan}>
            <View style={queueStyles.headerWrap}>
              <View style={queueStyles.grabber} />
              <View style={queueStyles.headerRow}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={queueStyles.title} numberOfLines={1}>
                    {queueTitle}
                  </Text>
                  <Text style={queueStyles.subtitle} numberOfLines={1}>
                    {queueSubtitle}
                  </Text>
                </View>

                {/* Quick Shuffle & Repeat toggles inside queue */}
                <View style={queueStyles.headerControls}>
                  <Pressable
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                      onToggleShuffle();
                    }}
                    style={[
                      queueStyles.miniChip,
                      isShuffled && queueStyles.miniChipActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isShuffled }}
                  >
                    <AppMenuIcon
                      ios="shuffle"
                      android="shuffle"
                      size={15}
                      containerSize={16}
                      weight="semibold"
                      color={isShuffled ? '#FFFFFF' : 'rgba(255,255,255,0.68)'}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
                      onCycleRepeat();
                    }}
                    style={[
                      queueStyles.miniChip,
                      repeatMode !== 'off' && queueStyles.miniChipActive,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: repeatMode !== 'off' }}
                  >
                    <AppMenuIcon
                      ios={repeatMode === 'one' ? 'repeat.1' : 'repeat'}
                      android={repeatMode === 'one' ? 'repeat-one' : 'repeat'}
                      size={15}
                      containerSize={16}
                      weight="semibold"
                      color={repeatMode !== 'off' ? '#FFFFFF' : 'rgba(255,255,255,0.68)'}
                    />
                  </Pressable>
                  <GlassCloseButton
                    onPress={onClose}
                    accessibilityLabel={t.close}
                    size={32}
                    forceDark
                  />
                </View>
              </View>
            </View>
          </GestureDetector>

          <View style={queueStyles.divider} />

          <FlatList
            ref={listRef}
            data={tracks}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            getItemLayout={(_data, index) => ({
              length: QUEUE_ROW_HEIGHT,
              offset: QUEUE_ROW_HEIGHT * index,
              index,
            })}
            onScrollToIndexFailed={() => {}}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={queueStyles.listContent}
            initialNumToRender={14}
            maxToRenderPerBatch={14}
            windowSize={7}
          />
        </GlassSurface>
      </Animated.View>
    </View>
  );
});

const queueStyles = StyleSheet.create({
  sheetAnchor: {
    position: 'absolute',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  headerWrap: {
    paddingTop: 10,
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  grabber: {
    width: 36,
    height: 4.5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255,255,255,0.28)',
    alignSelf: 'center',
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '700',
    fontSize: 17,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '500',
    fontSize: 13,
    color: 'rgba(255,255,255,0.58)',
    marginTop: 2,
  },
  headerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniChipActive: {
    backgroundColor: 'rgba(185,28,28,0.85)',
    borderColor: 'rgba(255,255,255,0.28)',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  listContent: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  row: {
    height: QUEUE_ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    borderRadius: 14,
    gap: 12,
  },
  rowActive: {
    backgroundColor: 'rgba(185,28,28,0.28)',
  },
  badgeBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeBoxActive: {
    backgroundColor: 'rgba(185,28,28,0.85)',
  },
  badgeText: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '700',
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.82)',
    fontVariant: ['tabular-nums'],
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '600',
    fontSize: 15,
    color: 'rgba(255,255,255,0.92)',
    letterSpacing: -0.2,
  },
  rowTitleActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  rowSub: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '500',
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.52)',
    marginTop: 2,
  },
});

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

interface MusicPlayerProps {
  visible: boolean;
  hymnId: string;
  onClose: () => void;
  onViewLyrics?: (hymnId: string) => void;
  miniPlayerBottom: number;
  miniPlayerHeight: number;
}

// ─────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────

function MusicPlayerInner({
  visible,
  hymnId,
  onClose,
  onViewLyrics,
  miniPlayerBottom,
  miniPlayerHeight,
}: MusicPlayerProps) {
  const { isDarkMode, readerRepeatMarkStyle, readerLandscapeSide, setReaderLandscapeSide } = useTheme();
  const { t, hymnLanguage } = useLanguage();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { reduceMotion } = useAccessibilityPrefs();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const android = Platform.OS === 'android';
  const ios = Platform.OS === 'ios';
  const useNativeSwiftUIPlayer = isNativeMusicPlayerAvailable();
  const isLandscape = isLandscapePlayerViewport(width, height);
  const nativeOrientationAvailable = isReaderOrientationSupported();

  const {
    currentHymnId,
    currentQueueIds,
    queueLabel,
    isPlaying,
    isShuffled,
    repeatMode,
    playbackRate = 1,
    setPlaybackRate,
    setCurrentHymnId,
    togglePlayPause,
    skipNext,
    skipPrev,
    toggleShuffle,
    cycleRepeat,
    closeFullPlayer,
    clearNowPlaying,
    isLoading = false,
    playbackError,
    sleepTimer,
    setSleepTimerMinutes,
    setSleepTimerEndOfHymn,
    clearSleepTimer,
  } = useNowPlaying();

  const [sleepNowMs, setSleepNowMs] = useState(() => Date.now());
  const [showBufferSpinner, setShowBufferSpinner] = useState(false);
  const [playlistModalVisible, setPlaylistModalVisible] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [projectorVisible, setProjectorVisible] = useState(false);
  const [queueVisible, setQueueVisible] = useState(false);
  const [sidewaysPane, setSidewaysPane] = useState<'lyrics' | 'queue' | 'artwork'>('lyrics');
  const [resolvedCoverUri, setResolvedCoverUri] = useState<string | null>(null);
  const [failedCoverKey, setFailedCoverKey] = useState<string | null>(null);
  const [nativeProgress, setNativeProgress] = useState({ position: 0, duration: 0 });

  const coverState = useSyncExternalStore(
    hymnCoversStore.subscribe,
    hymnCoversStore.getSnapshot,
    hymnCoversStore.getSnapshot,
  );
  useEffect(() => {
    void initHymnCovers();
  }, []);
  const activeCoverKey = `${coverState.selectedId}:${coverState.localUris[coverState.selectedId] || ''}`;
  const activeCover = useMemo(
    () =>
      resolveActiveHymnCover(
        coverState,
        failedCoverKey === activeCoverKey ? coverState.selectedId : null,
      ),
    [coverState, failedCoverKey, activeCoverKey],
  );
  const activeCoverSource = activeCover.source;
  const activeCoverIs3D = Boolean(activeCover.preset.is3D);
  const activeCoverResizeMode = activeCoverIs3D ? 'contain' : 'cover';

  // Sync the user's selected Portada del Himnario cover URI live into the native SwiftUI MusicPlayer
  useEffect(() => {
    if (!useNativeSwiftUIPlayer) return;
    let cancelled = false;
    if (typeof activeCoverSource === 'object' && activeCoverSource && 'uri' in activeCoverSource) {
      setResolvedCoverUri(activeCoverSource.uri || null);
      return;
    }
    try {
      const asset = Asset.fromModule(activeCoverSource);
      if (asset.localUri) {
        setResolvedCoverUri(asset.localUri);
      } else {
        void asset
          .downloadAsync()
          .then(() => {
            if (!cancelled) setResolvedCoverUri(asset.localUri || asset.uri || null);
          })
          .catch(() => {
            if (!cancelled) setResolvedCoverUri(asset.uri || null);
          });
      }
    } catch {
      if (!cancelled) setResolvedCoverUri(null);
    }
    return () => {
      cancelled = true;
    };
  }, [activeCoverSource, useNativeSwiftUIPlayer]);

  // Lightweight 500 ms progress sync for SwiftUI (SwiftUI interpolates smoothly at 60/120 FPS)
  useEffect(() => {
    if (!useNativeSwiftUIPlayer || !visible) return;
    let cancelled = false;
    let busy = false;
    const poll = async () => {
      if (busy) return;
      busy = true;
      try {
        const val = await TrackPlayer.getProgress();
        if (!cancelled) setNativeProgress(val);
      } catch {
        // Player may still be starting
      } finally {
        busy = false;
      }
    };
    void poll();
    const id = setInterval(() => void poll(), 500);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [useNativeSwiftUIPlayer, visible, currentHymnId]);

  // Grace-period buffering spinner: only appear if slow network load takes >550 ms while actively playing (never when paused)
  useEffect(() => {
    if (!isLoading || !isPlaying) {
      setShowBufferSpinner(false);
      return;
    }
    const timer = setTimeout(() => setShowBufferSpinner(true), 550);
    return () => clearTimeout(timer);
  }, [isLoading, isPlaying]);

  useEffect(() => {
    if (sleepTimer.mode !== 'deadline') return;
    setSleepNowMs(Date.now());
    const id = setInterval(() => setSleepNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [sleepTimer.mode]);

  useEffect(() => {
    if (!visible) setQueueVisible(false);
  }, [visible]);

  const portraitArtwork = expandedArtworkFrame(
    width,
    height,
    insets.top,
    insets.bottom,
    Boolean(playbackError),
  );
  const landscapeArtwork = expandedLandscapeArtworkFrame(
    width,
    height,
    insets.top,
    insets.bottom,
    insets.left,
    insets.right,
  );
  const artwork = isLandscape ? landscapeArtwork : portraitArtwork;
  const artSize = artwork.width;

  const offlineSnapshot = useSyncExternalStore(
    offlineAudio.subscribe,
    offlineAudio.getSnapshot,
  );
  const currentId = String(currentHymnId ?? hymnId);
  const displayHymnLang = hymnLanguage;
  const activeData = currentId.startsWith('E') ? estribillosData : hymnsData;
  const rawHymn = activeData.find((h: any) => String(h.id) === currentId);
  const hymn = rawHymn ? getLocalizedHymn(rawHymn, displayHymnLang) : undefined;
  const isSavedOffline = offlineSnapshot.savedIds.has(currentId);

  const projectorStanzas = useMemo<ProjectorStanza[]>(
    () => parseHymnStanzas(hymn?.lyrics, displayHymnLang),
    [hymn?.lyrics, displayHymnLang],
  );

  const nativeLyricsStanzas = useMemo<NativePlayerLyricStanza[]>(() => {
    if (!hymn?.lyrics) return [];
    const parsed = parseHymnLyricsStanzas(
      formatRepeatMarks(hymn.lyrics, readerRepeatMarkStyle),
      displayHymnLang,
    );
    return parsed.map((stanza, index) => ({
      id: `${currentId}-${index}`,
      label: stanza.isCoro
        ? stanza.coroLabel || formatChorusLabel(undefined, displayHymnLang)
        : String(stanza.verseNum),
      isCoro: stanza.isCoro,
      text: stanza.text,
    }));
  }, [currentId, displayHymnLang, hymn?.lyrics, readerRepeatMarkStyle]);

  const effectiveSidewaysPane: 'lyrics' | 'queue' | 'artwork' =
    sidewaysPane === 'lyrics' && nativeLyricsStanzas.length === 0 ? 'artwork' : sidewaysPane;

  const dualPaneMetrics = useMemo(
    () =>
      computeSidewaysDualPaneMetrics(
        width,
        height,
        insets.top,
        insets.bottom,
        insets.left,
        insets.right,
      ),
    [height, insets.bottom, insets.left, insets.right, insets.top, width],
  );

  const {
    summary: hymnSummary,
    isAdmin,
    errorMessage: hymnCommunityError,
    react: reactToHymn,
  } = useHymnCommunity(currentId);

  useEffect(() => {
    if (hymnCommunityError) {
      showErrorToast(hymnCommunityError);
    }
  }, [hymnCommunityError]);

  // Crisp micro-animations + YouTube-style Like spark burst
  const likeScale = useSharedValue(1);
  const likeRotate = useSharedValue(0);
  const likeTranslateY = useSharedValue(0);
  const likeBurst = useSharedValue(0);
  const dislikeScale = useSharedValue(1);
  const commentScale = useSharedValue(1);
  const projectorScale = useSharedValue(1);
  const playlistScale = useSharedValue(1);
  const favScale = useSharedValue(1);
  const shareScale = useSharedValue(1);
  const shareTranslateY = useSharedValue(0);

  const likeAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: likeTranslateY.value },
      { rotate: `${likeRotate.value}deg` },
      { scale: likeScale.value },
    ],
  }));
  const dislikeAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: dislikeScale.value }],
  }));
  const commentAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: commentScale.value }],
  }));
  const projectorAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: projectorScale.value }],
  }));
  const playlistAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: playlistScale.value }],
  }));
  const favAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: favScale.value }],
  }));
  const shareAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: shareScale.value }, { translateY: shareTranslateY.value }],
  }));

  const handleLikeTap = () => {
    const willLike = hymnSummary.myReaction !== 1;
    void Haptics.impactAsync(
      willLike ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
    ).catch(() => {});
    if (!reduceMotion) {
      cancelAnimation(likeScale);
      cancelAnimation(likeRotate);
      cancelAnimation(likeTranslateY);
      if (willLike) {
        likeScale.value = withSequence(
          withTiming(0.84, { duration: 60, easing: Easing.out(Easing.quad) }),
          withTiming(1.2, { duration: 130, easing: Easing.out(Easing.cubic) }),
          withTiming(1, { duration: 130, easing: Easing.inOut(Easing.quad) }),
        );
        likeRotate.value = withSequence(
          withTiming(-16, { duration: 60, easing: Easing.out(Easing.quad) }),
          withTiming(8, { duration: 130, easing: Easing.out(Easing.cubic) }),
          withTiming(0, { duration: 130, easing: Easing.inOut(Easing.quad) }),
        );
        likeTranslateY.value = withSequence(
          withTiming(1, { duration: 60 }),
          withTiming(-2.5, { duration: 130, easing: Easing.out(Easing.cubic) }),
          withTiming(0, { duration: 130, easing: Easing.inOut(Easing.quad) }),
        );
        cancelAnimation(likeBurst);
        likeBurst.value = withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(1, { duration: 400, easing: Easing.out(Easing.cubic) }),
        );
      } else {
        likeRotate.value = 0;
        likeTranslateY.value = 0;
        likeScale.value = withSequence(
          withTiming(0.88, { duration: 65, easing: Easing.out(Easing.quad) }),
          withTiming(1, { duration: 120, easing: Easing.out(Easing.cubic) }),
        );
      }
    }
    reactToHymn(1);
  };

  const handleDislikeTap = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!reduceMotion) {
      cancelAnimation(dislikeScale);
      dislikeScale.value = withSequence(
        withTiming(0.86, { duration: 65, easing: Easing.out(Easing.quad) }),
        withTiming(1.08, { duration: 100, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 110, easing: Easing.inOut(Easing.quad) }),
      );
    }
    reactToHymn(-1);
  };

  const handleCommentsTap = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!reduceMotion) {
      cancelAnimation(commentScale);
      commentScale.value = withSequence(
        withTiming(0.86, { duration: 60, easing: Easing.out(Easing.quad) }),
        withTiming(1.08, { duration: 95, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 105, easing: Easing.inOut(Easing.quad) }),
      );
    }
    const targetHymnId = currentId;
    closeFullPlayer();
    onClose();
    const go = () =>
      router.push({
        pathname: '/community-chat',
        params: { channel: 'church-himnos', hymnId: targetHymnId },
      } as any);
    if (useNativeSwiftUIPlayer) {
      setTimeout(go, 180);
    } else {
      go();
    }
  };

  const handleProjectorTap = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!reduceMotion) {
      cancelAnimation(projectorScale);
      projectorScale.value = withSequence(
        withTiming(0.86, { duration: 60, easing: Easing.out(Easing.quad) }),
        withTiming(1.08, { duration: 95, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 105, easing: Easing.inOut(Easing.quad) }),
      );
    }
    setProjectorVisible(true);
  };

  const handleFavoriteTap = () => {
    if (!hymn) return;
    const willBeFav = !isFavorite(String(hymn.id));
    void Haptics.impactAsync(
      willBeFav ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
    ).catch(() => {});
    if (!reduceMotion) {
      cancelAnimation(favScale);
      favScale.value = withSequence(
        withTiming(0.84, { duration: 65, easing: Easing.out(Easing.quad) }),
        withTiming(willBeFav ? 1.16 : 1.06, { duration: 110, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 115, easing: Easing.inOut(Easing.quad) }),
      );
    }
    toggleFavorite(String(hymn.id));
  };

  const handleShareTap = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!reduceMotion) {
      cancelAnimation(shareScale);
      cancelAnimation(shareTranslateY);
      shareScale.value = withSequence(
        withTiming(0.88, { duration: 60, easing: Easing.out(Easing.quad) }),
        withTiming(1.08, { duration: 95, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 105, easing: Easing.inOut(Easing.quad) }),
      );
      shareTranslateY.value = withSequence(
        withTiming(-2.5, { duration: 90, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 120, easing: Easing.inOut(Easing.quad) }),
      );
    }
    setShowShareModal(true);
  };

  const handlePlaylistTap = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (!reduceMotion) {
      cancelAnimation(playlistScale);
      playlistScale.value = withSequence(
        withTiming(0.86, { duration: 60, easing: Easing.out(Easing.quad) }),
        withTiming(1.08, { duration: 95, easing: Easing.out(Easing.cubic) }),
        withTiming(1, { duration: 105, easing: Easing.inOut(Easing.quad) }),
      );
    }
    setPlaylistModalVisible(true);
  };

  const handleSpeedSelect = (rate: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setPlaybackRate(rate);
  };

  const handleSleepTimerAction = (actionId: string) => {
    Haptics.haptic.selection();
    if (actionId === 'off') {
      clearSleepTimer();
      return;
    }
    if (actionId === 'end') {
      setSleepTimerEndOfHymn();
      return;
    }
    const mins = Number(actionId);
    if (Number.isFinite(mins) && mins > 0) {
      setSleepTimerMinutes(mins);
    }
  };

  const handleOpenLyrics = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const lyricsId = currentId;
    closeFullPlayer();
    onClose();
    const go = () => {
      if (onViewLyrics) onViewLyrics(lyricsId);
      else router.replace(`/hymn/${lyricsId}`);
    };
    if (useNativeSwiftUIPlayer) {
      setTimeout(go, 180);
    } else {
      go();
    }
  }, [closeFullPlayer, currentId, onClose, onViewLyrics, router, useNativeSwiftUIPlayer]);

  const handleTopMoreAction = useCallback(
    (actionId: string) => {
      if (actionId === 'stop') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        clearNowPlaying();
        onClose();
        return;
      }
      if (actionId === 'offline') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        closeFullPlayer();
        onClose();
        setTimeout(() => router.push('/settings'), 260);
        return;
      }
      if (actionId === 'flip180') {
        Haptics.haptic.selection();
        if (nativeOrientationAvailable) {
          const current = getCurrentReaderOrientation();
          const next: 'landscapeLeft' | 'landscapeRight' =
            current === 'landscapeLeft' ? 'landscapeRight' : 'landscapeLeft';
          setReaderLandscapeSide(next === 'landscapeLeft' ? 'left' : 'right');
          setPlayerManualOrientation(next);
        }
        return;
      }
      if (actionId === 'portrait') {
        Haptics.haptic.selection();
        if (nativeOrientationAvailable) {
          setPlayerManualOrientation('portrait');
        }
        return;
      }
      if (actionId === 'landscape') {
        Haptics.haptic.selection();
        if (nativeOrientationAvailable) {
          const target: 'landscapeLeft' | 'landscapeRight' =
            readerLandscapeSide === 'left' ? 'landscapeLeft' : 'landscapeRight';
          setPlayerManualOrientation(target);
        }
      }
    },
    [
      clearNowPlaying,
      closeFullPlayer,
      nativeOrientationAvailable,
      onClose,
      readerLandscapeSide,
      router,
      setReaderLandscapeSide,
    ],
  );

  const sleepRemainingLabel = (() => {
    if (sleepTimer.mode === 'off') return null;
    if (sleepTimer.mode === 'endOfHymn') return t.sleepTimerEndOfHymnShort;
    const remSec = Math.max(0, Math.ceil((sleepTimer.endsAt - sleepNowMs) / 1000));
    const mins = Math.floor(remSec / 60);
    const secs = remSec % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  })();

  const finishMinimize = useCallback(() => {
    setQueueVisible(false);
    closeFullPlayer();
    onClose();
  }, [closeFullPlayer, onClose]);

  const audioAvailable = hymn ? hasHymnAudio(String(hymn.id)) : false;

  const allHymnsById = useMemo(() => {
    const map = new Map<string, any>();
    for (const h of hymnsData) map.set(String(h.id), h);
    for (const e of estribillosData) map.set(String(e.id), e);
    return map;
  }, []);

  const { prevHymn, nextHymn, prevHymnItem, nextHymnItem, activeQueueIds } = useMemo(() => {
    const custom = currentQueueIds?.length
      ? currentQueueIds.map(String).filter(hasHymnAudio)
      : null;
    const defaultIds = activeData.map((h: any) => String(h.id)).filter(hasHymnAudio);
    const ids = custom?.length ? custom : defaultIds;
    const idx = ids.indexOf(currentId);
    if (idx < 0 || ids.length <= 1) {
      return {
        prevHymn: null,
        nextHymn: null,
        prevHymnItem: null,
        nextHymnItem: null,
        activeQueueIds: ids,
      };
    }
    const wraps = Boolean(custom?.length) || repeatMode === 'all';
    const hasPrev = idx > 0 || wraps;
    const hasNext = idx < ids.length - 1 || wraps || isShuffled;
    const prevId = hasPrev ? ids[(idx - 1 + ids.length) % ids.length] : null;
    const nextId = hasNext && !isShuffled ? ids[(idx + 1) % ids.length] : null;
    const prevRaw = prevId ? allHymnsById.get(prevId) : null;
    const nextRaw = nextId ? allHymnsById.get(nextId) : null;
    return {
      prevHymn: hasPrev ? true : null,
      nextHymn: hasNext ? true : null,
      prevHymnItem: prevRaw ? getLocalizedHymn(prevRaw, displayHymnLang) : null,
      nextHymnItem: nextRaw ? getLocalizedHymn(nextRaw, displayHymnLang) : null,
      activeQueueIds: ids,
    };
  }, [currentId, currentQueueIds, activeData, repeatMode, isShuffled, allHymnsById, displayHymnLang]);

  // Build localized queue rows lazily when Up Next drawer, sideways inline queue, or native SwiftUI player is visible
  const queueTracks = useMemo<QueueTrackEntry[]>(() => {
    const needsQueue =
      queueVisible ||
      (useNativeSwiftUIPlayer && visible) ||
      (isLandscape && visible && effectiveSidewaysPane === 'queue');
    if (!needsQueue) return [];
    const out: QueueTrackEntry[] = [];
    for (const id of activeQueueIds) {
      const raw = allHymnsById.get(id);
      if (!raw) continue;
      const loc = getLocalizedHymn(raw, displayHymnLang);
      out.push({
        id,
        number: loc.number,
        title: loc.title,
        subtitle:
          loc.audioCredit?.name
            ? `@${loc.audioCredit.name}`
            : loc.author || 'Himnario El Buen Pastor',
      });
    }
    return out;
  }, [activeQueueIds, allHymnsById, displayHymnLang, queueVisible, useNativeSwiftUIPlayer, visible]);

  const nativeQueueItems = useMemo<NativePlayerQueueItem[]>(
    () =>
      queueTracks.map((item) => ({
        id: item.id,
        number: String(item.number),
        title: item.title,
        subtitle: item.subtitle,
      })),
    [queueTracks],
  );

  const nativeLabels = useMemo<NativePlayerLabels>(
    () => ({
      listen: t.playerTabListen,
      read: t.playerTabRead,
      moreOptions: t.playerMoreOptions,
      stopAndClose: t.playerStopAndClose,
      flip180: t.playerFlip180,
      switchToPortrait: t.playerSwitchToPortrait,
      switchToLandscape: t.playerSwitchToLandscape,
      tabArtwork: t.playerTabArtwork,
      openFullReader: t.playerOpenFullReader,
      volume: t.playerVolume,
      queueTitle: t.playerQueueTitle,
      nowPlayingSection: t.playerNowPlayingTitle,
      upNextSection: t.playerUpNextTitle,
      queueCountTemplate: t.playerQueueCount,
      playlistShort: t.playerPlaylistShort,
      commentShort: t.playerCommentShort,
      projectShort: t.playerProjectShort,
      repeatShort: t.playerRepeatShort,
      repeatOneShort: t.playerRepeatOneShort,
      optionsShort: t.playerOptionsShort,
      readAlongShort: t.playerReadAlongShort,
      savedOffline: t.playerSavedOffline,
      downloadOffline: t.playerDownloadOffline,
      playbackSpeed: t.playerPlaybackSpeed,
      normalSpeed: t.player1xNormal,
      sleepTimer: t.sleepTimerTitle,
      sleepShort: t.playerSleepShort,
      sleepOff: t.sleepTimerOff,
      sleepEndOfHymn: t.sleepTimerEndOfHymn,
      sleepMinutesTemplate: t.sleepTimerMinutes,
      sleepHour: t.playerSleepHour,
      like: t.playerLike,
      dislike: t.playerDislike,
      favorite: t.playerFavorite,
      share: t.shareModalTitle,
      close: t.close,
      shuffleNextHint: t.playerShuffleNextHint,
      audioUnavailable: t.audioUnavailable,
      audioError: t.audioPlaybackError,
      openOfflineSettings: t.offlineAudioOpenSettings,
      airPlay: t.playerAirPlay,
    }),
    [t],
  );

  // Swipeable artwork track switcher
  const artGap = 20;
  const artStride = artSize + artGap;
  const artDragX = useSharedValue(0);

  useEffect(() => {
    artDragX.value = 0;
  }, [currentId, visible, isLandscape, artDragX]);

  const commitArtworkSwipe = useCallback(
    (direction: -1 | 1) => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      if (direction === 1) skipNext({ silent: true });
      else skipPrev({ silent: true });
      artDragX.value = 0;
    },
    [skipNext, skipPrev, artDragX],
  );

  const hasPrevTrack = Boolean(prevHymn);
  const hasNextTrack = Boolean(nextHymn);
  const playerGesturesEnabled =
    visible && !showShareModal && !playlistModalVisible && !projectorVisible && !queueVisible;

  const artworkPan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(playerGesturesEnabled)
        .activeOffsetX([-12, 12])
        .failOffsetY([-16, 16])
        .maxPointers(1)
        .onStart(() => {
          cancelAnimation(artDragX);
        })
        .onUpdate((event) => {
          artDragX.value = clampArtworkDrag(
            event.translationX,
            artStride,
            hasPrevTrack,
            hasNextTrack,
          );
        })
        .onEnd((event, success) => {
          const dir = success
            ? artworkSwipeDirection(
                artDragX.value,
                event.velocityX,
                artStride,
                hasPrevTrack,
                hasNextTrack,
              )
            : 0;
          if (dir !== 0) {
            artDragX.value = withTiming(
              -dir * artStride,
              { duration: 175, easing: Easing.out(Easing.cubic) },
              (finished) => {
                if (finished) runOnJS(commitArtworkSwipe)(dir);
              },
            );
          } else {
            artDragX.value = withSpring(0, { damping: 24, stiffness: 260, mass: 0.85 });
          }
        }),
    [artDragX, artStride, commitArtworkSwipe, hasNextTrack, hasPrevTrack, playerGesturesEnabled],
  );

  // Unified UI-thread sheet + cover morph shared value
  const progress = useSharedValue(1);
  const dragOrigin = useSharedValue(0);
  const frame = miniPlayerFrame(
    width,
    height,
    miniPlayerBottom,
    android,
    miniPlayerHeight,
    insets.left,
    insets.right,
  );
  const travel = Math.max(1, frame.y);

  useEffect(() => {
    progress.value = withSpring(visible ? 0 : 1, {
      damping: 28,
      stiffness: 215,
      mass: 0.92,
      overshootClamping: true,
    });
  }, [progress, visible]);

  useEffect(() => {
    if (!visible || Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (queueVisible) {
        setQueueVisible(false);
        return true;
      }
      finishMinimize();
      return true;
    });
    return () => subscription.remove();
  }, [visible, queueVisible, finishMinimize]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(playerGesturesEnabled)
        .activeOffsetY(12)
        .failOffsetX([-18, 18])
        .maxPointers(1)
        .onStart(() => {
          cancelAnimation(progress);
          dragOrigin.value = progress.value;
        })
        .onUpdate((event) => {
          progress.value = Math.max(0, Math.min(1, dragOrigin.value + event.translationY / travel));
        })
        .onEnd((event, success) => {
          const collapse =
            success && shouldCollapsePlayer(progress.value * travel, event.velocityY, travel);
          progress.value = withSpring(collapse ? 1 : 0, {
            damping: 28,
            stiffness: 215,
            mass: 0.92,
            overshootClamping: true,
            velocity: event.velocityY / travel,
          });
          if (collapse) runOnJS(finishMinimize)();
        }),
    [dragOrigin, finishMinimize, playerGesturesEnabled, progress, travel],
  );

  const carouselNativeGesture = useMemo(
    () => Gesture.Native().disallowInterruption(true),
    [],
  );

  const sheetStyle = useAnimatedStyle(() => ({
    top: progress.value * frame.y,
    left: progress.value * frame.x,
    width: interpolate(progress.value, [0, 1], [width, frame.width]),
    height: interpolate(progress.value, [0, 1], [height, frame.height]),
    borderRadius: progress.value * (android ? 18 : 16),
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      ['#0e0404', isDarkMode ? '#202020' : '#fcf9f2'],
    ),
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.65, 0.85], [1, 0.3, 0], Extrapolation.CLAMP),
  }));

  const compactStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.65, 1], [0, 1], Extrapolation.CLAMP),
  }));

  const coverStyle = useAnimatedStyle(() => {
    const expandedFactor = interpolate(progress.value, [0, 0.06], [1, 0], Extrapolation.CLAMP);
    const dragX = artDragX.value * expandedFactor;
    const swipeScale = interpolate(
      Math.abs(dragX),
      [0, artStride],
      [1, 0.94],
      Extrapolation.CLAMP,
    );
    const hideForLandscapeCompanion =
      isLandscape ? interpolate(progress.value, [0, 0.35], [0, 1], Extrapolation.CLAMP) : 1;
    return {
      top: interpolate(progress.value, [0, 1], [artwork.y, android ? 13 : 8.5]),
      left: interpolate(progress.value, [0, 1], [artwork.x, android ? 13 : 10.5]),
      width: interpolate(progress.value, [0, 1], [artwork.width, android ? 48 : 40]),
      height: interpolate(progress.value, [0, 1], [artwork.height, android ? 48 : 40]),
      borderRadius: interpolate(progress.value, [0, 1], [18, android ? 12 : 8]),
      transform: [{ translateX: dragX }, { scale: swipeScale }],
      opacity: hideForLandscapeCompanion,
    };
  });

  const peekPrevStyle = useAnimatedStyle(() => {
    const expandedFactor = interpolate(progress.value, [0, 0.04], [1, 0], Extrapolation.CLAMP);
    const reveal = interpolate(artDragX.value, [4, 34], [0, 1], Extrapolation.CLAMP);
    const scale = interpolate(artDragX.value, [0, artStride], [0.92, 1], Extrapolation.CLAMP);
    return {
      opacity: reveal * expandedFactor,
      transform: [{ translateX: -artStride + artDragX.value }, { scale }],
    };
  });

  const peekNextStyle = useAnimatedStyle(() => {
    const expandedFactor = interpolate(progress.value, [0, 0.04], [1, 0], Extrapolation.CLAMP);
    const reveal = interpolate(-artDragX.value, [4, 34], [0, 1], Extrapolation.CLAMP);
    const scale = interpolate(-artDragX.value, [0, artStride], [0.92, 1], Extrapolation.CLAMP);
    return {
      opacity: reveal * expandedFactor,
      transform: [{ translateX: artStride + artDragX.value }, { scale }],
    };
  });

  // Decode at expanded size on iOS; layout-resizing a thumbnail can retain a low-resolution decode.
  const coverImageStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleX: interpolate(progress.value, [0, 1], [artwork.width, android ? 48 : 40]) / artSize },
      { scaleY: interpolate(progress.value, [0, 1], [artwork.height, android ? 48 : 40]) / artSize },
    ],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.99, 1], [1, 0], Extrapolation.CLAMP),
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: (1 - progress.value) * 0.3,
  }));

  const modeSegments = useMemo(
    () =>
      [
        { key: 'listen', label: t.playerTabListen },
        { key: 'read', label: t.playerTabRead },
      ] as const,
    [t.playerTabListen, t.playerTabRead],
  );

  const moreMenuActions = useMemo(() => {
    const items: {
      id: string;
      title: string;
      subtitle?: string;
      attributes?: { destructive?: boolean; disabled?: boolean };
      image?: string;
      imageColor?: string;
    }[] = [
      {
        id: 'offline',
        title: isSavedOffline ? t.playerSavedOffline : t.playerDownloadOffline,
        image: Platform.select({
          ios: isSavedOffline ? 'checkmark.circle.fill' : 'arrow.down.circle',
          default: undefined,
        }),
        imageColor: isSavedOffline ? '#4ADE80' : '#FFFFFF',
      },
    ];

    if (nativeOrientationAvailable) {
      if (isLandscape) {
        items.push(
          {
            id: 'flip180',
            title: t.playerFlip180,
            image: Platform.select({ ios: 'rotate.right', default: undefined }),
            imageColor: '#FFFFFF',
          },
          {
            id: 'portrait',
            title: t.playerSwitchToPortrait,
            image: Platform.select({ ios: 'iphone', default: undefined }),
            imageColor: '#FFFFFF',
          },
        );
      } else {
        items.push({
          id: 'landscape',
          title: t.playerSwitchToLandscape,
          image: Platform.select({ ios: 'rotate.right', default: undefined }),
          imageColor: '#FFFFFF',
        });
      }
    }

    items.push({
      id: 'stop',
      title: t.playerStopAndClose,
      attributes: { destructive: true },
      image: Platform.select({ ios: 'xmark.circle', default: undefined }),
      imageColor: '#FF6961',
    });

    return items;
  }, [
    isLandscape,
    isSavedOffline,
    nativeOrientationAvailable,
    t.playerDownloadOffline,
    t.playerFlip180,
    t.playerSavedOffline,
    t.playerStopAndClose,
    t.playerSwitchToLandscape,
    t.playerSwitchToPortrait,
  ]);

  const speedMenuActions = useMemo(
    () =>
      (ios ? PLAYBACK_RATES_IOS : PLAYBACK_RATES_ANDROID).map((rate) => ({
        id: String(rate),
        title: rate === 1 ? t.player1xNormal : `${rate}×`,
        state: (Math.abs(playbackRate - rate) < 0.01 ? 'on' : 'off') as 'on' | 'off',
        image: Platform.select({
          ios:
            rate === 1
              ? 'gauge.with.dots.needle.50percent'
              : rate < 1
                ? 'tortoise'
                : 'hare',
          default: undefined,
        }),
        imageColor: '#FFFFFF',
      })),
    [ios, playbackRate, t.player1xNormal],
  );

  const sleepMenuActions = useMemo(
    () => [
      {
        id: 'off',
        title: t.sleepTimerOff,
        state: (sleepTimer.mode === 'off' ? 'on' : 'off') as 'on' | 'off',
        image: Platform.select({ ios: 'xmark.circle', default: undefined }),
        imageColor: '#FFFFFF',
      },
      {
        id: 'end',
        title: t.sleepTimerEndOfHymn,
        state: (sleepTimer.mode === 'endOfHymn' ? 'on' : 'off') as 'on' | 'off',
        image: Platform.select({ ios: 'flag.checkered', default: undefined }),
        imageColor: '#FFFFFF',
      },
      ...[10, 15, 30, 45, 60].map((mins) => ({
        id: String(mins),
        title:
          mins === 60
            ? t.playerSleepHour
            : t.sleepTimerMinutes.replace('{n}', String(mins)),
        state: 'off' as const,
        image: Platform.select({ ios: 'moon.fill', default: undefined }),
        imageColor: '#FFFFFF',
      })),
    ],
    [sleepTimer.mode, t.playerSleepHour, t.sleepTimerEndOfHymn, t.sleepTimerMinutes, t.sleepTimerOff],
  );

  if (!hymn) return null;

  const isLiked = hymnSummary.myReaction === 1;
  const isDisliked = hymnSummary.myReaction === -1;
  const favActive = isFavorite(String(hymn.id));
  const speedActive = Math.abs(playbackRate - 1) >= 0.01;
  const hymnBadge = currentId.startsWith('E') ? `E${hymn.number}` : `#${hymn.number}`;
  const scrubberCenterCaption = sleepRemainingLabel
    ? `🌙 ${sleepRemainingLabel}`
    : speedActive
      ? `${hymnBadge} · ${playbackRate}×`
      : hymnBadge;
  const queueSubtitle = `${queueLabel || 'Himnario El Buen Pastor'} · ${t.playerQueueCount.replace(
    '{n}',
    String(activeQueueIds.length),
  )}`;
  const creditSubtitle = hymn.audioCredit?.name
    ? `${hymn.author ? `${hymn.author} · ` : ''}@${hymn.audioCredit.name}`
    : hymn.author || 'Himnario El Buen Pastor';

  // ── Native iOS 18+/26 Modally Presented SwiftUI Music Player w/ UIKit Zoom Transition ──
  if (useNativeSwiftUIPlayer) {
    return (
      <NativeMusicPlayerView
        style={{ position: 'absolute', width: 0, height: 0 }}
        visible={visible}
        hymnId={currentId}
        hymnBadge={hymnBadge}
        title={hymn.title}
        subtitle={creditSubtitle}
        creditUrl={hymn.audioCredit?.url ?? null}
        queueLabel={queueLabel || 'Himnario El Buen Pastor'}
        coverUri={resolvedCoverUri}
        coverIs3D={activeCoverIs3D}
        isPlaying={isPlaying}
        isLoading={Boolean(isLoading && isPlaying)}
        audioAvailable={audioAvailable}
        playbackError={playbackError ?? null}
        isFavorite={favActive}
        isSavedOffline={isSavedOffline}
        isShuffled={isShuffled}
        repeatMode={repeatMode}
        playbackRate={playbackRate}
        myReaction={hymnSummary.myReaction}
        likesCount={hymnSummary.likesCount}
        isAdmin={isAdmin}
        dislikesCount={
          typeof hymnSummary.dislikesCount === 'number' ? hymnSummary.dislikesCount : 0
        }
        sleepMode={sleepTimer.mode}
        sleepRemainingLabel={sleepRemainingLabel}
        hasPrev={hasPrevTrack}
        hasNext={hasNextTrack}
        prevCaption={
          prevHymnItem ? `#${prevHymnItem.number} · ${prevHymnItem.title}` : null
        }
        nextCaption={
          nextHymnItem ? `#${nextHymnItem.number} · ${nextHymnItem.title}` : null
        }
        positionSec={nativeProgress.position}
        durationSec={nativeProgress.duration}
        canRotateOrientation={nativeOrientationAvailable}
        queueItems={nativeQueueItems}
        lyricsStanzas={nativeLyricsStanzas}
        labels={nativeLabels}
        onDismiss={finishMinimize}
        onStopAndClose={() => {
          clearNowPlaying();
          onClose();
        }}
        onOpenLyrics={handleOpenLyrics}
        onTogglePlayPause={togglePlayPause}
        onSkipPrev={(e) => skipPrev({ silent: Boolean(e.nativeEvent?.silent) })}
        onSkipNext={(e) => skipNext({ silent: Boolean(e.nativeEvent?.silent) })}
        onSeek={(e) => {
          const secs = e.nativeEvent?.seconds;
          if (typeof secs === 'number' && Number.isFinite(secs)) {
            setNativeProgress((prev) => ({ ...prev, position: secs }));
            void nativePlayer.seek(secs).catch(() => {});
          }
        }}
        onToggleShuffle={toggleShuffle}
        onCycleRepeat={cycleRepeat}
        onToggleFavorite={() => toggleFavorite(String(hymn.id))}
        onShare={() => setShowShareModal(true)}
        onReact={(e) => {
          const val = e.nativeEvent?.value;
          if (val === 1 || val === -1) reactToHymn(val);
        }}
        onOpenPlaylist={() => setPlaylistModalVisible(true)}
        onOpenComments={handleCommentsTap}
        onOpenProjector={() => setProjectorVisible(true)}
        onSetPlaybackRate={(e) => {
          const rate = e.nativeEvent?.rate;
          if (typeof rate === 'number' && Number.isFinite(rate)) setPlaybackRate(rate);
        }}
        onSleepAction={(e) => {
          const actionId = e.nativeEvent?.actionId;
          if (actionId) handleSleepTimerAction(actionId);
        }}
        onOpenOfflineSettings={() => {
          closeFullPlayer();
          onClose();
          setTimeout(() => router.push('/settings'), 260);
        }}
        onFlip180={() => handleTopMoreAction('flip180')}
        onSwitchPortrait={() => handleTopMoreAction('portrait')}
        onSwitchLandscape={() => handleTopMoreAction('landscape')}
        onSelectQueueTrack={(e) => {
          const id = e.nativeEvent?.id;
          if (id) setCurrentHymnId(id, currentQueueIds);
        }}
        onOpenCreditUrl={(e) => {
          const url = e.nativeEvent?.url;
          if (url) Linking.openURL(url).catch(() => {});
        }}
      >
        {/* Child RN Modals mount inside NativeMusicPlayerViewController.childModalHostContainer
            so UIKit presents Share, Playlist, and Projector cleanly ON TOP of the zoomed modal */}
        <ShareSheet
          variant="player"
          visible={showShareModal}
          onClose={() => setShowShareModal(false)}
          hymn={hymn}
        />

        <AddToPlaylistModal
          visible={playlistModalVisible}
          onClose={() => setPlaylistModalVisible(false)}
          hymnId={currentId}
        />

        <ProjectorModal
          visible={projectorVisible}
          onClose={() => setProjectorVisible(false)}
          hymn={hymn}
          stanzas={projectorStanzas}
          initialDarkMode={true}
        />
      </NativeMusicPlayerView>
    );
  }

  // ── Shared Sub-blocks (reused identically across Portrait & Landscape) ──

  const renderTopBar = () => (
    <View
      style={[
        styles.topBar,
        isLandscape && styles.topBarLandscape,
      ]}
    >
      {/* Left: Dwell-style Circular Liquid Glass Minimize */}
      <GlassSurface
        isInteractive
        forceDark
        glassEffectStyle="regular"
        intensity={65}
        style={styles.topCircleGlass}
      >
        <Pressable
          onPress={finishMinimize}
          hitSlop={8}
          id="music-player-close"
          accessibilityRole="button"
          accessibilityLabel={t.close}
          style={({ pressed }) => [styles.topCircleHit, pressed && { opacity: 0.68 }]}
        >
          <AppMenuIcon
            ios="chevron.down"
            android="keyboard-arrow-down"
            size={ios ? 18 : 24}
            containerSize={ios ? 20 : 24}
            weight="semibold"
            color="#FFFFFF"
          />
        </Pressable>
      </GlassSurface>

      {/* Center: Dwell-style `Escuchar | Letra` Segmented Pill (single glass layer, zero double-glass) */}
      <View style={styles.topSegmentWrap}>
        <LiquidGlassSegmented
          items={modeSegments}
          value="listen"
          compact
          forceDark
          onChange={(next) => {
            if (next === 'read') {
              handleOpenLyrics();
            }
          }}
        />
      </View>

      {/* Right: Dwell-style Circular Liquid Glass `•••` Native Menu */}
      <MenuView
        title={queueLabel || 'Himnario El Buen Pastor'}
        themeVariant="dark"
        shouldOpenOnLongPress={false}
        actions={moreMenuActions}
        onPressAction={({ nativeEvent }) => handleTopMoreAction(nativeEvent.event)}
      >
        <GlassSurface
          isInteractive
          forceDark
          glassEffectStyle="regular"
          intensity={65}
          style={styles.topCircleGlass}
        >
          <View
            style={styles.topCircleHit}
            accessibilityRole="button"
            accessibilityLabel={t.playerMoreOptions}
          >
            <AppMenuIcon
              ios="ellipsis"
              android="more-horiz"
              size={ios ? 18 : 22}
              containerSize={ios ? 20 : 22}
              weight="semibold"
              color="#FFFFFF"
            />
          </View>
        </GlassSurface>
      </MenuView>
    </View>
  );

  const renderArtworkStage = () => (
    <GestureDetector gesture={artworkPan}>
      <View
        style={
          isLandscape
            ? [
                styles.artStageLandscape,
                {
                  width: landscapeArtwork.leftColumnWidth,
                  height: artSize,
                },
              ]
            : [styles.artStage, { height: artSize }]
        }
      >
        {/* Peeking Previous Cover Card */}
        {prevHymn && (
          <Animated.View
            pointerEvents="none"
            style={[styles.peekCard, { width: artSize, height: artSize }, peekPrevStyle]}
          >
            <Animated.Image
              source={activeCoverSource}
              style={styles.albumArt}
              resizeMode={activeCoverResizeMode}
              onError={() => setFailedCoverKey(activeCoverKey)}
            />
            {prevHymnItem && (
              <View style={styles.peekCaption}>
                <Text style={styles.peekCaptionText} numberOfLines={1}>
                  #{prevHymnItem.number} · {prevHymnItem.title}
                </Text>
              </View>
            )}
          </Animated.View>
        )}

        {/* Peeking Next Cover Card */}
        {nextHymn && (
          <Animated.View
            pointerEvents="none"
            style={[styles.peekCard, { width: artSize, height: artSize }, peekNextStyle]}
          >
            <Animated.Image
              source={activeCoverSource}
              style={styles.albumArt}
              resizeMode={activeCoverResizeMode}
              onError={() => setFailedCoverKey(activeCoverKey)}
            />
            <View style={styles.peekCaption}>
              <Text style={styles.peekCaptionText} numberOfLines={1}>
                {isShuffled
                  ? t.playerShuffleNextHint
                  : nextHymnItem
                    ? `#${nextHymnItem.number} · ${nextHymnItem.title}`
                    : ''}
              </Text>
            </View>
          </Animated.View>
        )}

        {/* Active Album Art Frame (aligned to exact morph slot) */}
        <View style={[styles.artContainer, { width: artSize, height: artSize }]}>
          {!audioAvailable && (
            <View style={styles.noAudioOverlay}>
              <MaterialIcons name="music-off" size={38} color="rgba(255,255,255,0.5)" />
              <Text style={styles.noAudioText}>{t.audioUnavailable}</Text>
            </View>
          )}
        </View>
      </View>
    </GestureDetector>
  );

  const renderControlsDeck = () => (
    <View style={[styles.lowerDeck, isLandscape && styles.lowerDeckLandscape]}>
      {/* Error banner if audio failed to load */}
      {playbackError ? (
        <View style={styles.errorBanner}>
          <Text accessibilityRole="alert" style={styles.errorText}>
            {t.audioPlaybackError}
          </Text>
          <TouchableOpacity
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
              closeFullPlayer();
              onClose();
              setTimeout(() => router.push('/settings'), 280);
            }}
            style={styles.errorCta}
          >
            <MaterialIcons name="download-for-offline" size={15} color="#FFFFFF" />
            <Text style={styles.errorCtaText}>{t.offlineAudioOpenSettings}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* 1. Title + Author on left, Dwell-style Circular Glass Favorite + Share on right */}
      <View style={styles.titleRow}>
        <View style={styles.titleCol}>
          <View style={styles.titleLineRow}>
            <Text
              style={[styles.hymnTitle, isLandscape && styles.hymnTitleLandscape]}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
            >
              {hymn.title}
            </Text>
            {isSavedOffline ? (
              <View style={styles.offlineBadge} accessibilityLabel={t.offlineAudioBadge}>
                <AppMenuIcon
                  ios="arrow.down.circle.fill"
                  android="offline-pin"
                  size={14}
                  containerSize={15}
                  color="rgba(255,255,255,0.88)"
                />
              </View>
            ) : null}
          </View>
          <TouchableOpacity
            onPress={() => {
              if (hymn.audioCredit?.url) {
                Linking.openURL(hymn.audioCredit.url).catch(() => {});
              }
            }}
            activeOpacity={0.7}
            disabled={!hymn.audioCredit?.url}
          >
            <Text style={styles.creditLine} numberOfLines={1}>
              {hymn.audioCredit?.name
                ? `${hymn.author ? `${hymn.author} · ` : ''}@${hymn.audioCredit.name}`
                : hymn.author || 'Himnario El Buen Pastor'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 2 Dwell-inspired Circular Liquid Glass Buttons: Favorite & Share */}
        <View style={styles.titleActions}>
          <GlassSurface
            isInteractive
            forceDark
            glassEffectStyle="regular"
            tintColor={favActive ? 'rgba(185,28,28,0.52)' : undefined}
            intensity={60}
            style={[
              styles.titleCircleGlass,
              !ios && favActive && styles.titleCircleFavAndroid,
            ]}
          >
            <Pressable
              onPress={handleFavoriteTap}
              id="music-player-favorite"
              accessibilityRole="button"
              accessibilityLabel={t.playerFavorite}
              accessibilityState={{ selected: favActive }}
              style={({ pressed }) => [styles.titleCircleHit, pressed && { opacity: 0.72 }]}
            >
              <Animated.View style={favAnimStyle}>
                <AppMenuIcon
                  ios={favActive ? 'bookmark.fill' : 'bookmark'}
                  android={favActive ? 'bookmark' : 'bookmark-border'}
                  size={ios ? 17 : 21}
                  containerSize={ios ? 19 : 21}
                  weight="semibold"
                  color={favActive ? '#FCA5A5' : '#FFFFFF'}
                />
              </Animated.View>
            </Pressable>
          </GlassSurface>

          <GlassSurface
            isInteractive
            forceDark
            glassEffectStyle="regular"
            intensity={60}
            style={styles.titleCircleGlass}
          >
            <Pressable
              onPress={handleShareTap}
              id="music-player-share"
              accessibilityRole="button"
              accessibilityLabel={t.shareModalTitle}
              style={({ pressed }) => [styles.titleCircleHit, pressed && { opacity: 0.72 }]}
            >
              <Animated.View style={shareAnimStyle}>
                <AppMenuIcon
                  ios="square.and.arrow.up"
                  android="share"
                  size={ios ? 17 : 20}
                  containerSize={ios ? 19 : 20}
                  weight="semibold"
                  color="#FFFFFF"
                />
              </Animated.View>
            </Pressable>
          </GlassSurface>
        </View>
      </View>

      {/* 2. Single-Line Horizontally Scrollable Glass Pill Carousel (YouTube Music–inspired) */}
      <View
        style={
          isLandscape
            ? [
                styles.carouselBleedLandscape,
                { marginRight: -landscapeArtwork.padRight },
              ]
            : styles.carouselBleed
        }
      >
        <GestureDetector gesture={carouselNativeGesture}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            bounces
            decelerationRate="fast"
            contentContainerStyle={[
              styles.carouselContent,
              isLandscape && [
                styles.carouselContentLandscape,
                { paddingRight: landscapeArtwork.padRight },
              ],
            ]}
          >
            {/* 1. Joined Like | Dislike Pill with Radial LikeSparkBurst */}
            <View style={styles.pillJoined}>
              <Pressable
                onPress={handleLikeTap}
                style={({ pressed }) => [
                  styles.pillJoinedHalf,
                  pressed && { opacity: 0.72 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={t.playerLike}
                accessibilityState={{ selected: isLiked }}
              >
                <View style={styles.likeSparkAnchor}>
                  <LikeSparkBurst progress={likeBurst} />
                  <Animated.View style={likeAnimStyle}>
                    <ThumbIcon
                      direction="up"
                      filled={isLiked}
                      size={18}
                      color="#FFFFFF"
                    />
                  </Animated.View>
                </View>
                {hymnSummary.likesCount > 0 ? (
                  <Text
                    style={[
                      styles.pillText,
                      isLiked && { color: '#FFFFFF', fontWeight: '700' },
                    ]}
                  >
                    {hymnSummary.likesCount}
                  </Text>
                ) : null}
              </Pressable>

              <View style={styles.pillDivider} />

              <Pressable
                onPress={handleDislikeTap}
                style={({ pressed }) => [
                  styles.pillJoinedHalf,
                  styles.pillJoinedRight,
                  pressed && { opacity: 0.72 },
                ]}
                accessibilityRole="button"
                accessibilityLabel={t.playerDislike}
                accessibilityState={{ selected: isDisliked }}
              >
                <Animated.View style={dislikeAnimStyle}>
                  <ThumbIcon
                    direction="down"
                    filled={isDisliked}
                    size={17}
                    color={isDisliked ? '#FFFFFF' : 'rgba(255,255,255,0.88)'}
                  />
                </Animated.View>
                {isAdmin &&
                typeof hymnSummary.dislikesCount === 'number' &&
                hymnSummary.dislikesCount > 0 ? (
                  <Text style={styles.adminDislikeCount}>
                    {hymnSummary.dislikesCount}
                  </Text>
                ) : null}
              </Pressable>
            </View>

            {/* 2. Add to Playlist Pill */}
            <Pressable
              onPress={handlePlaylistTap}
              style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
              accessibilityRole="button"
              accessibilityLabel={t.playerSaveToPlaylist}
            >
              <Animated.View style={playlistAnimStyle}>
                <AppMenuIcon
                  ios="text.badge.plus"
                  android="playlist-add"
                  size={ios ? 16 : 19}
                  containerSize={ios ? 18 : 19}
                  weight="semibold"
                  color="#FFFFFF"
                />
              </Animated.View>
              <Text style={styles.pillText} numberOfLines={1}>
                {t.playerPlaylistShort}
              </Text>
            </Pressable>

            {/* 3. Community Comments Pill */}
            <Pressable
              onPress={handleCommentsTap}
              style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
              accessibilityRole="button"
              accessibilityLabel={t.readerCommentInCommunity}
            >
              <Animated.View style={commentAnimStyle}>
                <CommentIcon size={17} color="#FFFFFF" />
              </Animated.View>
              <Text style={styles.pillText} numberOfLines={1}>
                {t.playerCommentShort}
              </Text>
            </Pressable>

            {/* 4. Projector Pill */}
            <Pressable
              onPress={handleProjectorTap}
              style={({ pressed }) => [styles.pill, pressed && styles.pillPressed]}
              accessibilityRole="button"
              accessibilityLabel={t.projectHymn}
            >
              <Animated.View style={projectorAnimStyle}>
                <ProjectorIcon size={17} color="#FFFFFF" />
              </Animated.View>
              <Text style={styles.pillText} numberOfLines={1}>
                {t.playerProjectShort}
              </Text>
            </Pressable>

            {/* 5. Playback Speed Pill (Dwell-style Native Liquid Glass MenuView) */}
            <MenuView
              title={t.playerPlaybackSpeed}
              themeVariant="dark"
              shouldOpenOnLongPress={false}
              actions={speedMenuActions}
              onPressAction={({ nativeEvent }) => {
                const chosen = Number(nativeEvent.event);
                if (Number.isFinite(chosen)) handleSpeedSelect(chosen);
              }}
            >
              <View
                style={[styles.pill, speedActive && styles.pillActive]}
                accessibilityRole="button"
                accessibilityLabel={t.playerPlaybackSpeed}
              >
                <AppMenuIcon
                  ios="gauge.with.dots.needle.50percent"
                  android="speed"
                  size={ios ? 15 : 17}
                  containerSize={ios ? 17 : 17}
                  weight="semibold"
                  color="#FFFFFF"
                />
                <Text style={styles.pillText} numberOfLines={1}>
                  {playbackRate === 1 ? '1×' : `${playbackRate}×`}
                </Text>
              </View>
            </MenuView>

            {/* 6. Sleep Timer Pill (Dwell-style Native Liquid Glass MenuView) */}
            <MenuView
              title={t.sleepTimerTitle}
              themeVariant="dark"
              shouldOpenOnLongPress={false}
              actions={sleepMenuActions}
              onPressAction={({ nativeEvent }) => {
                handleSleepTimerAction(nativeEvent.event);
              }}
            >
              <View
                style={[styles.pill, Boolean(sleepRemainingLabel) && styles.pillActive]}
                accessibilityRole="button"
                accessibilityLabel={t.sleepTimerTitle}
              >
                <AppMenuIcon
                  ios={sleepRemainingLabel ? 'moon.fill' : 'moon'}
                  android="bedtime"
                  size={ios ? 15 : 17}
                  containerSize={ios ? 17 : 17}
                  weight="semibold"
                  color="#FFFFFF"
                />
                <Text style={styles.pillText} numberOfLines={1}>
                  {sleepRemainingLabel || t.sleepTimerTitle}
                </Text>
              </View>
            </MenuView>

            {/* 7. Native Apple AirPlay / Bluetooth Output Pill (iOS Build #57+) */}
            {ios && isAirplayRoutePickerAvailable() ? (
              <View style={styles.airplayPill}>
                <AirplayRoutePicker
                  style={StyleSheet.absoluteFill}
                  tintColor="#FFFFFF"
                  activeTintColor="#FCA5A5"
                  prioritizesVideoDevices={false}
                  accessibilityLabelText={t.playerAirPlay}
                />
              </View>
            ) : null}
          </ScrollView>
        </GestureDetector>
      </View>

      {/* 3. Elastic Apple Music / Dwell Hairline Progress Scrubber */}
      <ElasticProgressBar
        key={currentId}
        active={visible}
        audioAvailable={audioAvailable}
        centerCaption={scrubberCenterCaption}
        centerHighlight={Boolean(sleepRemainingLabel) || speedActive}
        compact={isLandscape}
      />

      {/* 4. Crisp Native SF Symbols Transport Row */}
      <View style={[styles.controls, isLandscape && styles.controlsLandscape]}>
        {/* Shuffle */}
        <TouchableOpacity
          style={styles.controlBtnSmall}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            toggleShuffle();
          }}
          id="music-player-shuffle"
          accessibilityRole="button"
          accessibilityState={{ selected: isShuffled }}
        >
          <AppMenuIcon
            ios="shuffle"
            android="shuffle"
            size={ios ? 20 : 25}
            containerSize={ios ? 22 : 25}
            weight="semibold"
            color={isShuffled ? '#FFFFFF' : 'rgba(255,255,255,0.48)'}
          />
          {isShuffled ? <View style={styles.activeDot} /> : null}
        </TouchableOpacity>

        {/* Previous */}
        <TouchableOpacity
          onPress={() => skipPrev()}
          style={styles.controlBtn}
          disabled={!prevHymn}
          id="music-player-prev"
          accessibilityRole="button"
          accessibilityLabel="Previous hymn"
        >
          <AppMenuIcon
            ios="backward.fill"
            android="skip-previous"
            size={ios ? 30 : 40}
            containerSize={ios ? 34 : 40}
            weight="semibold"
            color={prevHymn ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.22)'}
          />
        </TouchableOpacity>

        {/* Play / Pause */}
        <TouchableOpacity
          onPress={togglePlayPause}
          disabled={!audioAvailable}
          style={[
            styles.playBtn,
            isLandscape && styles.playBtnLandscape,
            { opacity: audioAvailable ? 1 : 0.35 },
          ]}
          id="music-player-playpause"
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? t.miniPlayerPause : t.miniPlayerPlay}
        >
          {showBufferSpinner ? (
            <ActivityIndicator size={isLandscape ? 26 : 30} color="#0A0405" />
          ) : (
            <View style={!isPlaying && ios ? { marginLeft: 3 } : undefined}>
              <AppMenuIcon
                ios={isPlaying ? 'pause.fill' : 'play.fill'}
                android={isPlaying ? 'pause' : 'play-arrow'}
                size={isLandscape ? (ios ? 26 : 36) : ios ? 32 : 42}
                containerSize={isLandscape ? (ios ? 28 : 36) : ios ? 34 : 42}
                weight="bold"
                color="#0A0405"
              />
            </View>
          )}
        </TouchableOpacity>

        {/* Next */}
        <TouchableOpacity
          onPress={() => skipNext()}
          disabled={!nextHymn}
          style={styles.controlBtn}
          id="music-player-next"
          accessibilityRole="button"
          accessibilityLabel="Next hymn"
        >
          <AppMenuIcon
            ios="forward.fill"
            android="skip-next"
            size={ios ? 30 : 40}
            containerSize={ios ? 34 : 40}
            weight="semibold"
            color={nextHymn ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.22)'}
          />
        </TouchableOpacity>

        {/* Repeat */}
        <TouchableOpacity
          style={styles.controlBtnSmall}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            cycleRepeat();
          }}
          id="music-player-repeat"
          accessibilityRole="button"
          accessibilityState={{ selected: repeatMode !== 'off' }}
        >
          <AppMenuIcon
            ios={repeatMode === 'one' ? 'repeat.1' : 'repeat'}
            android={repeatMode === 'one' ? 'repeat-one' : 'repeat'}
            size={ios ? 20 : 25}
            containerSize={ios ? 22 : 25}
            weight="semibold"
            color={repeatMode !== 'off' ? '#FFFFFF' : 'rgba(255,255,255,0.48)'}
          />
          {repeatMode !== 'off' ? <View style={styles.activeDot} /> : null}
        </TouchableOpacity>
      </View>

      {/* 5. Bottom Switcher: Sideways Companion Tabs (`Letra` · `En cola` · `Portada`) or Portrait `En cola` trigger */}
      {isLandscape ? (
        <View style={styles.sidewaysTabRow}>
          {nativeLyricsStanzas.length > 0 ? (
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync().catch(() => {});
                setSidewaysPane(effectiveSidewaysPane === 'lyrics' ? 'artwork' : 'lyrics');
              }}
              style={[
                styles.sidewaysTabBtn,
                effectiveSidewaysPane === 'lyrics' && styles.sidewaysTabBtnActive,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: effectiveSidewaysPane === 'lyrics' }}
            >
              <AppMenuIcon
                ios={effectiveSidewaysPane === 'lyrics' ? 'quote.bubble.fill' : 'text.quote'}
                android="subject"
                size={15}
                containerSize={17}
                weight="semibold"
                color={effectiveSidewaysPane === 'lyrics' ? '#FFFFFF' : 'rgba(255,255,255,0.68)'}
              />
              <Text
                style={[
                  styles.sidewaysTabLabel,
                  effectiveSidewaysPane === 'lyrics' && styles.sidewaysTabLabelActive,
                ]}
                numberOfLines={1}
              >
                {t.playerReadAlongShort}
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setSidewaysPane(
                effectiveSidewaysPane === 'queue'
                  ? nativeLyricsStanzas.length > 0
                    ? 'lyrics'
                    : 'artwork'
                  : 'queue',
              );
            }}
            style={[
              styles.sidewaysTabBtn,
              effectiveSidewaysPane === 'queue' && styles.sidewaysTabBtnActive,
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: effectiveSidewaysPane === 'queue' }}
          >
            <AppMenuIcon
              ios="list.bullet"
              android="queue-music"
              size={15}
              containerSize={17}
              weight="semibold"
              color={effectiveSidewaysPane === 'queue' ? '#FFFFFF' : 'rgba(255,255,255,0.68)'}
            />
            <Text
              style={[
                styles.sidewaysTabLabel,
                effectiveSidewaysPane === 'queue' && styles.sidewaysTabLabelActive,
              ]}
              numberOfLines={1}
            >
              {t.playerQueueTitle}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              setSidewaysPane('artwork');
            }}
            style={[
              styles.sidewaysTabBtn,
              effectiveSidewaysPane === 'artwork' && styles.sidewaysTabBtnActive,
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: effectiveSidewaysPane === 'artwork' }}
          >
            <AppMenuIcon
              ios={effectiveSidewaysPane === 'artwork' ? 'photo.fill' : 'photo'}
              android="album"
              size={15}
              containerSize={17}
              weight="semibold"
              color={effectiveSidewaysPane === 'artwork' ? '#FFFFFF' : 'rgba(255,255,255,0.68)'}
            />
            <Text
              style={[
                styles.sidewaysTabLabel,
                effectiveSidewaysPane === 'artwork' && styles.sidewaysTabLabelActive,
              ]}
              numberOfLines={1}
            >
              {t.playerTabArtwork}
            </Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
            setQueueVisible(true);
          }}
          style={({ pressed }) => [
            styles.queueTrigger,
            pressed && { opacity: 0.72 },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t.playerQueueTitle}
        >
          <AppMenuIcon
            ios="list.bullet"
            android="queue-music"
            size={ios ? 14 : 17}
            containerSize={ios ? 16 : 17}
            weight="semibold"
            color="rgba(255,255,255,0.78)"
          />
          <Text style={styles.queueTriggerTitle} numberOfLines={1}>
            {t.playerQueueTitle}
          </Text>
          <Text style={styles.queueTriggerDot}>·</Text>
          <Text style={styles.queueTriggerSub} numberOfLines={1}>
            {queueLabel || 'Himnario El Buen Pastor'}
          </Text>
        </Pressable>
      )}
    </View>
  );

  const renderSidewaysCompanionPane = () => {
    if (effectiveSidewaysPane === 'lyrics') {
      return (
        <View style={styles.companionStage}>
          <View style={styles.companionLyricsTopRow}>
            <Pressable
              onPress={handleProjectorTap}
              style={({ pressed }) => [styles.companionChip, pressed && { opacity: 0.72 }]}
              accessibilityRole="button"
              accessibilityLabel={t.projectHymn}
            >
              <ProjectorIcon size={13} color="#FFFFFF" />
              <Text style={styles.companionChipText}>{t.playerProjectShort}</Text>
            </Pressable>
            <Pressable
              onPress={handleOpenLyrics}
              style={({ pressed }) => [styles.companionChip, pressed && { opacity: 0.72 }]}
              accessibilityRole="button"
              accessibilityLabel={t.playerOpenFullReader}
            >
              <AppMenuIcon
                ios="book"
                android="menu-book"
                size={13}
                containerSize={15}
                weight="semibold"
                color="#FFFFFF"
              />
              <Text style={styles.companionChipText}>{t.playerOpenFullReader}</Text>
            </Pressable>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.companionLyricsScroll}
          >
            {nativeLyricsStanzas.map((stanza) => (
              <View key={stanza.id} style={styles.companionStanzaBlock}>
                <Text
                  style={[
                    styles.companionStanzaLabel,
                    stanza.isCoro && styles.companionStanzaLabelCoro,
                  ]}
                >
                  {stanza.isCoro ? stanza.label.toUpperCase() : stanza.label}
                </Text>
                <Text
                  style={[
                    styles.companionStanzaText,
                    stanza.isCoro && styles.companionStanzaTextCoro,
                  ]}
                >
                  {stanza.text}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      );
    }

    if (effectiveSidewaysPane === 'queue') {
      return (
        <View style={styles.companionStage}>
          <View style={styles.companionQueueHeader}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.companionQueueTitle} numberOfLines={1}>
                {t.playerQueueTitle}
              </Text>
              <Text style={styles.companionQueueSub} numberOfLines={1}>
                {queueSubtitle}
              </Text>
            </View>
          </View>
          <FlatList
            data={queueTracks}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.companionQueueList}
            renderItem={({ item }) => {
              const active = item.id === currentId;
              const badge = item.id.startsWith('E') ? `E${item.number}` : `#${item.number}`;
              return (
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync().catch(() => {});
                    setCurrentHymnId(item.id, currentQueueIds);
                  }}
                  style={({ pressed }) => [
                    queueStyles.row,
                    active && queueStyles.rowActive,
                    pressed && { backgroundColor: 'rgba(255,255,255,0.10)' },
                  ]}
                >
                  <View style={[queueStyles.badgeBox, active && queueStyles.badgeBoxActive]}>
                    {active ? (
                      <AnimatedEqualizer playing={isPlaying} color="#FFFFFF" size={16} />
                    ) : (
                      <Text style={queueStyles.badgeText} numberOfLines={1}>
                        {badge}
                      </Text>
                    )}
                  </View>
                  <View style={queueStyles.rowText}>
                    <Text
                      style={[queueStyles.rowTitle, active && queueStyles.rowTitleActive]}
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                    <Text style={queueStyles.rowSub} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />
        </View>
      );
    }

    const companionArtSize = Math.max(
      140,
      Math.min(dualPaneMetrics.secondaryWidth - 20, dualPaneMetrics.usableH - 20, 320),
    );
    return (
      <View style={styles.companionArtWrap}>
        <GestureDetector gesture={artworkPan}>
          <View style={[styles.artContainer, { width: companionArtSize, height: companionArtSize }]}>
            <Animated.Image
              source={activeCoverSource}
              style={styles.albumArt}
              resizeMode={activeCoverResizeMode}
              onError={() => setFailedCoverKey(activeCoverKey)}
            />
            {!audioAvailable && (
              <View style={styles.noAudioOverlay}>
                <MaterialIcons name="music-off" size={38} color="rgba(255,255,255,0.5)" />
                <Text style={styles.noAudioText}>{t.audioUnavailable}</Text>
              </View>
            )}
          </View>
        </GestureDetector>
      </View>
    );
  };

  // ─────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────
  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      style={[
        StyleSheet.absoluteFill,
        { zIndex: 100, elevation: android ? 24 : 0 },
        overlayStyle,
      ]}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, backdropStyle]}
        />

        <GestureDetector gesture={pan}>
          <Animated.View style={[styles.animatedWrapper, sheetStyle]}>
            <Animated.View style={[{ width, height }, contentStyle]}>
              {/* Rich Sacred Ink velvet-burgundy to deep obsidian gradient */}
              <LinearGradient
                colors={['#491216', '#1f070a', '#090203']}
                locations={[0, 0.5, 1]}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={[
                  styles.root,
                  isLandscape
                    ? {
                        paddingTop: insets.top,
                        paddingBottom: landscapeArtwork.padBottom,
                        paddingLeft: landscapeArtwork.padLeft,
                        paddingRight: landscapeArtwork.padRight,
                      }
                    : {
                        paddingTop: insets.top,
                        paddingBottom: Math.max(insets.bottom, 14),
                        paddingHorizontal: 24,
                      },
                ]}
              >
                {isLandscape ? (
                  /* ═══════ Oyelo-Inspired 2-Pane Sideways / Duo Player (Controls Left · Lyrics/Queue/Art Right) ═══════ */
                  <>
                    {renderTopBar()}
                    <View style={[styles.landscapeBody, { gap: dualPaneMetrics.gap }]}>
                      <ScrollView
                        style={[
                          styles.landscapePrimaryScroll,
                          { width: dualPaneMetrics.primaryWidth },
                        ]}
                        contentContainerStyle={styles.landscapePrimaryContent}
                        showsVerticalScrollIndicator={false}
                      >
                        {renderControlsDeck()}
                      </ScrollView>
                      <View style={styles.landscapePaneDivider} />
                      <View style={styles.landscapeRightCol}>
                        {renderSidewaysCompanionPane()}
                      </View>
                    </View>
                  </>
                ) : (
                  /* ═══════ Portrait Apple Music / Dwell Player ═══════ */
                  <>
                    <View style={styles.dragHandleContainer}>
                      <View style={styles.dragHandle} />
                    </View>
                    {renderTopBar()}
                    {renderArtworkStage()}
                    {renderControlsDeck()}
                  </>
                )}
              </LinearGradient>
            </Animated.View>

            {/* Collapsed MiniPlayer endpoint preview during morph */}
            <Animated.View
              pointerEvents="none"
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[StyleSheet.absoluteFill, compactStyle]}
            >
              <MiniPlayer transitionPreview />
            </Animated.View>

            {/* Seamless shared-element cover image */}
            <Animated.View
              pointerEvents="none"
              style={[{ position: 'absolute', overflow: 'hidden', borderCurve: 'continuous' }, coverStyle]}
            >
              <Animated.Image
                source={activeCoverSource}
                style={[{ width: artSize, height: artSize, transformOrigin: 'top left' }, coverImageStyle]}
                resizeMode={activeCoverResizeMode}
                onError={() => setFailedCoverKey(activeCoverKey)}
              />
            </Animated.View>
          </Animated.View>
        </GestureDetector>

        {/* In-overlay Up Next Queue Drawer (portrait & landscape safe) */}
        <UpNextQueueDrawer
          visible={queueVisible}
          isLandscape={isLandscape}
          width={width}
          height={height}
          insets={insets}
          tracks={queueTracks}
          currentId={currentId}
          isPlaying={isPlaying}
          isShuffled={isShuffled}
          repeatMode={repeatMode}
          queueTitle={t.playerQueueTitle}
          queueSubtitle={queueSubtitle}
          onToggleShuffle={toggleShuffle}
          onCycleRepeat={cycleRepeat}
          onSelectTrack={(id) => {
            setCurrentHymnId(id, currentQueueIds);
          }}
          onClose={() => setQueueVisible(false)}
        />

        {/* Child Sheets (all landscape-safe with supportedOrientations) */}
        <ShareSheet
          variant="player"
          visible={showShareModal}
          onClose={() => setShowShareModal(false)}
          hymn={hymn}
        />

        <AddToPlaylistModal
          visible={playlistModalVisible}
          onClose={() => setPlaylistModalVisible(false)}
          hymnId={currentId}
        />

        <ProjectorModal
          visible={projectorVisible}
          onClose={() => setProjectorVisible(false)}
          hymn={hymn}
          stanzas={projectorStanzas}
          initialDarkMode={true}
        />
      </GestureHandlerRootView>
    </Animated.View>
  );
}

// Memoize to prevent re-renders when the parent page scrolls
export default React.memo(MusicPlayerInner);

// ─────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-start',
  },

  // Drag handle (portrait: 8 + 5 + 4 = 17pt; paired with 66pt topBar = exact 83pt)
  dragHandleContainer: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
    zIndex: 100,
  },
  dragHandle: {
    width: 38,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },

  // Top bar — Dwell-style Liquid Glass circle controls + centered Escuchar|Letra pill
  topBar: {
    height: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    paddingBottom: 14,
    gap: 10,
  },
  topBarLandscape: {
    height: 52,
    paddingTop: 6,
    paddingBottom: 6,
  },
  topCircleGlass: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Platform.OS === 'ios' ? undefined : 'rgba(255,255,255,0.12)',
  },
  topCircleHit: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topSegmentWrap: {
    width: 176,
    maxWidth: '56%',
  },

  // 2-Column Landscape Shell
  landscapeBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  landscapeLeftCol: {
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  landscapeRightCol: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
  },

  // Album art stage
  artStage: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    overflow: 'visible',
  },
  artStageLandscape: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  peekCard: {
    position: 'absolute',
    borderRadius: 18,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: '#120405',
  },
  peekCaption: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(10, 4, 5, 0.76)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  peekCaptionText: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '600',
    fontSize: 12,
    color: 'rgba(255,255,255,0.92)',
    textAlign: 'center',
  },
  artContainer: {
    alignSelf: 'center',
    borderRadius: 18,
    borderCurve: 'continuous',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 18 },
        shadowOpacity: 0.55,
        shadowRadius: 26,
      },
      android: { elevation: 20 },
    }),
  },
  albumArt: {
    width: '100%',
    height: '100%',
  },
  noAudioOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  noAudioText: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '500',
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.5,
  },

  // Lower controls deck — intentional compact spacing (no stretched empty voids)
  lowerDeck: {
    flex: 1,
    justifyContent: 'flex-end',
    gap: 14,
    paddingBottom: 4,
  },
  lowerDeckLandscape: {
    flex: 0,
    justifyContent: 'center',
    gap: 10,
    paddingBottom: 0,
  },

  errorBanner: {
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  errorText: {
    fontFamily: SYSTEM_FONT,
    color: '#ffb4ab',
    textAlign: 'center',
    fontSize: 12.5,
  },
  errorCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  errorCtaText: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '600',
    fontSize: 12,
    color: '#FFFFFF',
  },

  // Title + Dwell-style circular glass buttons
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  titleLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  hymnTitle: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '700',
    fontSize: 22,
    color: '#FFFFFF',
    lineHeight: 26,
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  hymnTitleLandscape: {
    fontSize: 20,
    lineHeight: 24,
  },
  offlineBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  creditLine: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '500',
    fontSize: 14,
    color: 'rgba(255,255,255,0.62)',
    letterSpacing: -0.15,
    marginTop: 3,
  },
  titleActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  titleCircleGlass: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Platform.OS === 'ios' ? undefined : 'rgba(255,255,255,0.13)',
  },
  titleCircleFavAndroid: {
    backgroundColor: 'rgba(185,28,28,0.65)',
  },
  titleCircleHit: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Single-Line Scrollable Glass Pill Carousel
  carouselBleed: {
    marginHorizontal: -24,
    overflow: 'visible',
  },
  carouselBleedLandscape: {
    marginLeft: 0,
    overflow: 'visible',
  },
  carouselContent: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    marginVertical: -6,
    gap: 8,
    alignItems: 'center',
  },
  carouselContentLandscape: {
    paddingLeft: 0,
    paddingVertical: 6,
    marginVertical: -4,
  },
  pillJoined: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    borderRadius: 18,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.18)',
    overflow: 'visible',
  },
  pillJoinedHalf: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 36,
    paddingLeft: 13,
    paddingRight: 11,
    gap: 6,
    overflow: 'visible',
  },
  pillJoinedRight: {
    paddingLeft: 11,
    paddingRight: 13,
  },
  pillDivider: {
    width: StyleSheet.hairlineWidth,
    height: 18,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  likeSparkAnchor: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 18,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.18)',
    gap: 6,
  },
  pillActive: {
    backgroundColor: 'rgba(185,28,28,0.82)',
    borderColor: 'rgba(255,255,255,0.28)',
  },
  pillPressed: {
    backgroundColor: 'rgba(255,255,255,0.20)',
  },
  pillText: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '600',
    fontSize: 13.5,
    color: 'rgba(255,255,255,0.95)',
    letterSpacing: -0.15,
    fontVariant: ['tabular-nums'],
  },
  adminDislikeCount: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '700',
    fontSize: 12.5,
    color: '#FCA5A5',
    fontVariant: ['tabular-nums'],
  },
  airplayPill: {
    width: 48,
    height: 36,
    borderRadius: 18,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },

  // Transport controls row
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginVertical: 2,
  },
  controlsLandscape: {
    marginVertical: 0,
    paddingHorizontal: 2,
  },
  controlBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlBtnSmall: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    position: 'absolute',
    bottom: 4,
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
    backgroundColor: '#FCA5A5',
  },
  playBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.42,
        shadowRadius: 14,
      },
      android: { elevation: 12 },
    }),
  },
  playBtnLandscape: {
    width: 58,
    height: 58,
    borderRadius: 29,
  },

  // Bottom `En cola` / `Up Next` trigger
  queueTrigger: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    maxWidth: '90%',
  },
  queueTriggerLandscape: {
    height: 30,
    paddingHorizontal: 12,
  },
  queueTriggerTitle: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '600',
    fontSize: 13,
    color: 'rgba(255,255,255,0.88)',
    letterSpacing: -0.15,
  },
  queueTriggerDot: {
    fontFamily: SYSTEM_FONT,
    fontSize: 13,
    color: 'rgba(255,255,255,0.42)',
  },
  queueTriggerSub: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '500',
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.56)',
    flexShrink: 1,
  },

  animatedWrapper: {
    position: 'absolute',
    overflow: 'hidden',
  },

  // Sideways 2-pane Oyelo/Duo companion stage styles (RN fallback)
  landscapePrimaryScroll: {
    height: '100%',
    flexGrow: 0,
    flexShrink: 0,
  },
  landscapePrimaryContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 4,
  },
  landscapePaneDivider: {
    width: StyleSheet.hairlineWidth,
    height: '84%',
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  sidewaysTabRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  sidewaysTabBtn: {
    flex: 1,
    height: 34,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  sidewaysTabBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  sidewaysTabLabel: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '500',
    fontSize: 12,
    color: 'rgba(255,255,255,0.68)',
  },
  sidewaysTabLabelActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  companionStage: {
    flex: 1,
    height: '100%',
  },
  companionLyricsTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    paddingBottom: 6,
  },
  companionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  companionChipText: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '600',
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.9)',
  },
  companionLyricsScroll: {
    paddingVertical: 8,
    paddingHorizontal: 6,
    gap: 18,
  },
  companionStanzaBlock: {
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.035)',
  },
  companionStanzaLabel: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '700',
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.48)',
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  companionStanzaLabelCoro: {
    color: '#FCA5A5',
    letterSpacing: 1.8,
  },
  companionStanzaText: {
    ...fonts.regular,
    fontSize: 19,
    lineHeight: 27,
    color: 'rgba(255,255,255,0.92)',
  },
  companionStanzaTextCoro: {
    ...fonts.regularItalic,
    color: 'rgba(255,255,255,0.96)',
  },
  companionQueueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.12)',
  },
  companionQueueTitle: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '700',
    fontSize: 16,
    color: '#FFFFFF',
  },
  companionQueueSub: {
    fontFamily: SYSTEM_FONT,
    fontWeight: '500',
    fontSize: 12,
    color: 'rgba(255,255,255,0.55)',
    marginTop: 2,
  },
  companionQueueList: {
    paddingVertical: 6,
  },
  companionArtWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
