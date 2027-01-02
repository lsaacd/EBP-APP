/**
 * MiniPlayer — Floating compact player bar above the tab bar.
 *
 * Visible whenever a hymn is loaded (playing or paused).
 * - Tap or swipe up on the bar to open the full-screen MusicPlayer.
 * - Swipe left or right on the track area (YouTube Music style) to scrub to the next/previous hymn.
 * - Prev / Play-Pause / Next controls anchored on the right.
 */
import { fonts } from '../theme/theme';
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  useWindowDimensions,
} from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import TrackPlayer from 'react-native-track-player';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { useNowPlaying } from '../context/NowPlayingContext';
import { hymnsData, estribillosData } from '../data/alabanzasPaginas';
import { getLocalizedHymn } from '../data/alabanzasEnglish';
import { hasHymnAudio } from '../data/audioRegistry';
import {
  hymnCoversStore,
  initHymnCovers,
  resolveActiveHymnCover,
} from '../data/hymnCovers';
import { clampMiniPlayerDrag, miniPlayerSwipeDirection } from '../utils/gestureMotion';
import { lyricsNavigation } from '../utils/playerPresentation';
import * as Haptics from '../utils/haptics';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import WebIcon from './WebIcon';
import GlassSurface from './GlassSurface';
import AppMenuIcon from './AppMenuIcon';
import { LinearGradient } from 'expo-linear-gradient';
import { NativeMusicPlayerZoomSourceView } from '../modules/native-music-player';

const ALL_MODAL_ORIENTATIONS: ('portrait' | 'landscape' | 'landscape-left' | 'landscape-right')[] = [
  'portrait',
  'landscape',
  'landscape-left',
  'landscape-right',
];
const SWIPE_SPRING = { damping: 30, stiffness: 360, mass: 0.75, overshootClamping: true };

const ALL_HYMN_AUDIO_IDS = hymnsData.map((h: any) => String(h.id)).filter(hasHymnAudio);
const ALL_ESTRIBILLO_AUDIO_IDS = estribillosData.map((h: any) => String(h.id)).filter(hasHymnAudio);
const HYMN_BY_ID = new Map<string, any>(
  [...hymnsData, ...estribillosData].map((h: any) => [String(h.id), h]),
);

/**
 * Oyelo-inspired smooth marquee title for long hymn names inside the iOS capsule.
 * Rests calmly at x = 0 for 1.8s before gliding smoothly; falls back to static truncation
 * when text fits, during swipes, or when Reduce Motion is enabled.
 */
const MarqueeTitle = React.memo(function MarqueeTitle({
  text,
  style,
  enabled,
}: {
  text: string;
  style: any;
  enabled: boolean;
}) {
  const [viewportWidth, setViewportWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const translateX = useSharedValue(0);
  const gap = 34;
  const shouldScroll = enabled && viewportWidth > 0 && textWidth > viewportWidth + 2;

  useEffect(() => {
    cancelAnimation(translateX);
    translateX.value = 0;
    if (!shouldScroll) return;
    const travel = textWidth + gap;
    const durationMs = Math.max(2200, Math.round((travel / 26) * 1000));
    translateX.value = withDelay(
      1800,
      withRepeat(
        withSequence(
          withTiming(-travel, { duration: durationMs, easing: Easing.linear }),
          withTiming(0, { duration: 0 }),
          withDelay(1800, withTiming(0, { duration: 0 })),
        ),
        -1,
        false,
      ),
    );
    return () => {
      cancelAnimation(translateX);
      translateX.value = 0;
    };
  }, [shouldScroll, text, textWidth, translateX]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View
      style={marqueeStyles.clip}
      onLayout={({ nativeEvent: { layout } }) => {
        if (layout.width > 0) {
          setViewportWidth((prev) => (Math.abs(prev - layout.width) < 1 ? prev : layout.width));
        }
      }}
    >
      {/* Hidden intrinsic width probe: wide absolute row lets inner Text shrink to its exact glyph width */}
      <View pointerEvents="none" style={marqueeStyles.probeWrap}>
        <Text
          style={[style, marqueeStyles.probeText]}
          numberOfLines={1}
          onLayout={({ nativeEvent: { layout } }) => {
            if (layout.width > 0) {
              setTextWidth((prev) => (Math.abs(prev - layout.width) < 1 ? prev : layout.width));
            }
          }}
          accessible={false}
          importantForAccessibility="no"
        >
          {text}
        </Text>
      </View>

      {shouldScroll ? (
        <Animated.View style={[marqueeStyles.row, animStyle]}>
          <Text style={[style, marqueeStyles.noWrap]} numberOfLines={1}>
            {text}
          </Text>
          <View style={{ width: gap }} />
          <Text
            style={[style, marqueeStyles.noWrap]}
            numberOfLines={1}
            accessible={false}
            importantForAccessibility="no"
          >
            {text}
          </Text>
        </Animated.View>
      ) : (
        <Text style={style} numberOfLines={1}>
          {text}
        </Text>
      )}
    </View>
  );
});

const marqueeStyles = StyleSheet.create({
  clip: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  probeWrap: {
    position: 'absolute',
    opacity: 0,
    left: 0,
    top: 0,
    width: 2400,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  probeText: {
    flexShrink: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  noWrap: {
    flexShrink: 0,
  },
});

/**
 * Isolated ultra-subtle progress hairline (Oyelo pattern): polls TrackPlayer only inside
 * this leaf component so playback ticks never re-render MiniPlayer or its swipe gestures.
 */
const MiniPlayerProgressHairline = React.memo(function MiniPlayerProgressHairline({
  hymnId,
  isPlaying,
  active,
  isDarkMode,
  insetHorizontal = 22,
}: {
  hymnId: string;
  isPlaying: boolean;
  active: boolean;
  isDarkMode: boolean;
  insetHorizontal?: number;
}) {
  const [ratio, setRatio] = useState(0);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let busy = false;
    const poll = async () => {
      if (busy) return;
      busy = true;
      try {
        const { position, duration } = await TrackPlayer.getProgress();
        if (!cancelled) {
          const next = duration > 0 ? Math.max(0, Math.min(1, position / duration)) : 0;
          setRatio((prev) => (Math.abs(prev - next) < 0.004 ? prev : next));
        }
      } catch {
        // Player may still be warming up
      } finally {
        busy = false;
      }
    };
    void poll();
    if (!isPlaying) {
      return () => {
        cancelled = true;
      };
    }
    const timer = setInterval(() => void poll(), 500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [active, hymnId, isPlaying]);

  if (ratio <= 0.002) return null;

  return (
    <View
      pointerEvents="none"
      style={[
        hairlineStyles.track,
        {
          left: insetHorizontal,
          right: insetHorizontal,
          backgroundColor: isDarkMode ? 'rgba(255,255,255,0.10)' : 'rgba(28,28,24,0.08)',
        },
      ]}
    >
      <View
        style={[
          hairlineStyles.fill,
          {
            width: `${Math.min(100, Math.max(1, ratio * 100))}%`,
            backgroundColor: isDarkMode ? 'rgba(255,255,255,0.52)' : 'rgba(110,22,25,0.48)',
          },
        ]}
      />
    </View>
  );
});

const hairlineStyles = StyleSheet.create({
  track: {
    position: 'absolute',
    bottom: 2,
    height: 2,
    borderRadius: 1,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 1,
  },
});

export default function MiniPlayer({
  showWhileExpanded = false,
  transitionPreview = false,
  variant = 'floating',
  accessoryPlacement = 'regular',
}: {
  showWhileExpanded?: boolean;
  /** Noninteractive visual endpoint used while the full player collapses. */
  transitionPreview?: boolean;
  /**
   * - `'accessory'`: renders transparently inside Apple's native iOS 26 `NativeTabs.BottomAccessory` capsule.
   * - `'floating'`: renders a matching iOS 26 Apple Music Liquid Glass capsule on pushed screens (M3 card on Android).
   * - `'inline-dock'`: compact 48pt capsule designed to sit inline inside the sideways Hymn Reader bottom dock.
   */
  variant?: 'floating' | 'accessory' | 'inline-dock';
  /** Placement reported by `NativeTabs.BottomAccessory.usePlacement()` (`'regular' | 'inline'`). */
  accessoryPlacement?: 'regular' | 'inline';
}) {
  const android = Platform.OS === 'android';
  const ios = Platform.OS === 'ios';
  const isAccessory = variant === 'accessory' && ios;
  const isInlineDock = variant === 'inline-dock';
  const isInlineAccessory = isAccessory && accessoryPlacement === 'inline';
  // Unify all iOS variants (`accessory`, `floating`, `inline-dock`) to the sleek Apple Music iOS 26 capsule look
  const useAppleMusicCapsule = ios;
  const [surfaceSize, setSurfaceSize] = useState({ width: 360, height: 72 });
  const [slotWidthState, setSlotWidthState] = useState(210);
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuBottomOffset, setMenuBottomOffset] = useState(140);
  const [showDelayedSpinner, setShowDelayedSpinner] = useState(false);
  const barRef = useRef<React.ComponentRef<typeof View>>(null);
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const { theme, isDarkMode } = useTheme();
  const { reduceMotion } = useAccessibilityPrefs();
  const { t, hymnLanguage } = useLanguage();
  const displayHymnLang = hymnLanguage;
  const {
    currentHymnId,
    currentQueueIds,
    repeatMode,
    isPlaying,
    isLoading,
    showFullPlayer,
    togglePlayPause,
    skipNext,
    skipPrev,
    openPlayer,
    closeFullPlayer,
    clearNowPlaying,
  } = useNowPlaying();

  // Shared values for 120Hz UI-thread horizontal track carousel + Oyelo-style attention pulse
  const translateX = useSharedValue(0);
  const slotWidth = useSharedValue(210);
  const hasPrevShared = useSharedValue(false);
  const hasNextShared = useSharedValue(false);
  const isCommitting = useSharedValue(false);
  const gestureMode = useSharedValue<0 | 1 | 2>(0); // 0 = undecided, 1 = horizontal track swipe, 2 = vertical expand
  const crossedThreshold = useSharedValue(false);
  const pulseScale = useSharedValue(1);
  const pulseLift = useSharedValue(0);
  const touchX = useSharedValue(0);
  const touchY = useSharedValue(0);
  const touchInControls = useSharedValue(false);
  const lastPulsedIdRef = useRef<string | null>(null);
  const suppressNextPulseRef = useRef(false);

  const suppressTapUntilRef = useRef(0);
  const lastOpenTapAtRef = useRef(0);
  const showFullPlayerSinceRef = useRef(0);
  const reopenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const commitFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { hymn, prevHymn, nextHymn } = useMemo(() => {
    if (!currentHymnId) return { hymn: null, prevHymn: null, nextHymn: null };
    const idStr = String(currentHymnId);
    const current = HYMN_BY_ID.get(idStr) ?? null;
    if (!current) return { hymn: null, prevHymn: null, nextHymn: null };

    const custom = currentQueueIds?.length ? currentQueueIds.map(String).filter(hasHymnAudio) : null;
    const list = custom?.length
      ? custom
      : idStr.startsWith('E')
        ? ALL_ESTRIBILLO_AUDIO_IDS
        : ALL_HYMN_AUDIO_IDS;
    const idx = list.indexOf(idStr);
    const localizedCurrent = getLocalizedHymn(current, displayHymnLang);
    if (idx < 0 || list.length <= 1) {
      return { hymn: localizedCurrent, prevHymn: null, nextHymn: null };
    }

    const wraps = Boolean(custom?.length) || repeatMode === 'all';
    const prevIdx = idx > 0 ? idx - 1 : wraps ? list.length - 1 : -1;
    const nextIdx = idx < list.length - 1 ? idx + 1 : wraps ? 0 : -1;
    const prevRaw = prevIdx >= 0 ? (HYMN_BY_ID.get(list[prevIdx]) ?? null) : null;
    const nextRaw = nextIdx >= 0 ? (HYMN_BY_ID.get(list[nextIdx]) ?? null) : null;

    return {
      hymn: localizedCurrent,
      prevHymn: prevRaw ? getLocalizedHymn(prevRaw, displayHymnLang) : null,
      nextHymn: nextRaw ? getLocalizedHymn(nextRaw, displayHymnLang) : null,
    };
  }, [currentHymnId, currentQueueIds, repeatMode, displayHymnLang]);

  useEffect(() => {
    hasPrevShared.value = Boolean(prevHymn);
    hasNextShared.value = Boolean(nextHymn);
  }, [prevHymn, nextHymn, hasPrevShared, hasNextShared]);

  // Synchronously reset strip offset when currentHymnId updates so the newly active hymn sits at x = 0 with zero flash
  useLayoutEffect(() => {
    if (commitFallbackTimerRef.current) {
      clearTimeout(commitFallbackTimerRef.current);
      commitFallbackTimerRef.current = null;
    }
    cancelAnimation(translateX);
    translateX.value = 0;
    isCommitting.value = false;
    crossedThreshold.value = false;
  }, [currentHymnId, translateX, isCommitting, crossedThreshold]);

  // Subtle Oyelo-inspired attention pulse when a track first starts (skipped on horizontal swipes so swiping stays flat and silky)
  useEffect(() => {
    const idStr = currentHymnId ? String(currentHymnId) : null;
    if (!idStr || transitionPreview || reduceMotion) {
      lastPulsedIdRef.current = idStr;
      suppressNextPulseRef.current = false;
      return;
    }
    if (lastPulsedIdRef.current === idStr) return;
    const hadPrevious = lastPulsedIdRef.current !== null;
    lastPulsedIdRef.current = idStr;
    if (suppressNextPulseRef.current || hadPrevious) {
      suppressNextPulseRef.current = false;
      return;
    }
    pulseScale.value = withSequence(
      withTiming(1.018, { duration: 150 }),
      withSpring(1, { damping: 20, stiffness: 280, mass: 0.8 }),
    );
    pulseLift.value = withSequence(
      withTiming(-2.5, { duration: 150 }),
      withSpring(0, { damping: 20, stiffness: 280, mass: 0.8 }),
    );
  }, [currentHymnId, pulseLift, pulseScale, reduceMotion, transitionPreview]);

  useEffect(() => {
    showFullPlayerSinceRef.current = showFullPlayer ? Date.now() : 0;
  }, [showFullPlayer]);

  useEffect(() => {
    return () => {
      if (reopenTimerRef.current) clearTimeout(reopenTimerRef.current);
      if (commitFallbackTimerRef.current) clearTimeout(commitFallbackTimerRef.current);
    };
  }, []);

  useEffect(() => {
    void initHymnCovers();
  }, []);
  const coverState = useSyncExternalStore(
    hymnCoversStore.subscribe,
    hymnCoversStore.getSnapshot,
    hymnCoversStore.getSnapshot,
  );
  const [failedCoverKey, setFailedCoverKey] = useState<string | null>(null);
  const activeCoverKey = `${coverState.selectedId}:${coverState.squareLocalUris[coverState.selectedId] || coverState.localUris[coverState.selectedId] || ''}`;
  const activeCover = useMemo(
    () =>
      resolveActiveHymnCover(
        coverState,
        failedCoverKey === activeCoverKey ? coverState.selectedId : null,
        'square',
      ),
    [coverState, failedCoverKey, activeCoverKey],
  );

  useEffect(() => {
    if (!currentHymnId || showFullPlayer) setMenuVisible(false);
  }, [currentHymnId, showFullPlayer]);

  // Never flash a loading/buffer spinner on pause or quick switches — only show if
  // an active play load genuinely takes >650 ms on slow network.
  useEffect(() => {
    if (!isLoading || !isPlaying) {
      setShowDelayedSpinner(false);
      return;
    }
    const timer = setTimeout(() => setShowDelayedSpinner(true), 650);
    return () => clearTimeout(timer);
  }, [isLoading, isPlaying]);

  const handleOpenContextMenu = useCallback(() => {
    if (transitionPreview || !currentHymnId) return;
    suppressTapUntilRef.current = Date.now() + 500;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (!reduceMotion) {
      pulseScale.value = withSequence(
        withTiming(0.97, { duration: 90 }),
        withSpring(1, { damping: 20, stiffness: 320, mass: 0.7 }),
      );
    }
    const showAt = (bottomOffset: number) => {
      const isCompactLandscape = windowWidth > windowHeight && windowHeight < 520;
      const minBottom = isCompactLandscape ? Math.max(68, insets.bottom + 56) : 84;
      const maxBottom = Math.max(minBottom, windowHeight - (isCompactLandscape ? 210 : 240));
      setMenuBottomOffset(Math.max(minBottom, Math.min(maxBottom, bottomOffset)));
      setMenuVisible(true);
    };
    if (barRef.current?.measureInWindow) {
      barRef.current.measureInWindow((_x: number, y: number) => {
        if (Number.isFinite(y) && y > 0) {
          showAt(Math.round(windowHeight - y + 10));
        } else {
          showAt(140);
        }
      });
    } else {
      showAt(140);
    }
  }, [currentHymnId, insets.bottom, pulseScale, reduceMotion, transitionPreview, windowHeight, windowWidth]);

  const handleClosePlayer = useCallback(() => {
    setMenuVisible(false);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    clearNowPlaying();
  }, [clearNowPlaying]);

  const markHorizontalSwipe = useCallback(() => {
    suppressTapUntilRef.current = Date.now() + 350;
  }, []);

  const triggerThresholdHaptic = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  }, []);

  const reopenOrOpenPlayer = useCallback(
    (id: string) => {
      const now = Date.now();
      // Ignore rapid duplicate taps while a native iOS .zoom presentation is already opening
      // (rapid close -> reopen pulses mid-zoom can wedge UIKit's _UIZoomTransitionController).
      if (now - lastOpenTapAtRef.current < 650) {
        return;
      }
      lastOpenTapAtRef.current = now;
      if (Platform.OS === 'ios' && showFullPlayer) {
        // Only self-heal if showFullPlayer has stayed stuck true well past the zoom animation.
        if (showFullPlayerSinceRef.current > 0 && now - showFullPlayerSinceRef.current < 1200) {
          return;
        }
        closeFullPlayer();
        if (reopenTimerRef.current) clearTimeout(reopenTimerRef.current);
        reopenTimerRef.current = setTimeout(() => {
          reopenTimerRef.current = null;
          openPlayer(id);
        }, 450);
        return;
      }
      openPlayer(id);
    },
    [closeFullPlayer, openPlayer, showFullPlayer],
  );

  const handleSwipeOpen = useCallback(() => {
    if (transitionPreview || !currentHymnId) return;
    suppressTapUntilRef.current = Date.now() + 350;
    reopenOrOpenPlayer(String(currentHymnId));
  }, [transitionPreview, currentHymnId, reopenOrOpenPlayer]);

  const handleCommitTrackSwipe = useCallback((direction: 1 | -1) => {
    suppressTapUntilRef.current = Date.now() + 350;
    suppressNextPulseRef.current = true;
    void Haptics.selectionAsync().catch(() => {});
    if (direction === 1) {
      skipNext({ silent: true });
    } else {
      skipPrev({ silent: true });
    }
    // Safety fallback if the queue could not advance
    if (commitFallbackTimerRef.current) clearTimeout(commitFallbackTimerRef.current);
    commitFallbackTimerRef.current = setTimeout(() => {
      isCommitting.value = false;
      translateX.value = withSpring(0, SWIPE_SPRING);
    }, 260);
  }, [skipNext, skipPrev, isCommitting, translateX]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!transitionPreview && Boolean(currentHymnId))
        .manualActivation(true)
        .maxPointers(1)
        .onTouchesDown(event => {
          gestureMode.value = 0;
          if (!event.allTouches.length) return;
          touchX.value = event.allTouches[0].absoluteX;
          touchY.value = event.allTouches[0].absoluteY;
        })
        .onTouchesMove((event, manager) => {
          if (!event.allTouches.length) return;
          if (touchInControls.value || isCommitting.value) {
            manager.fail();
            return;
          }
          if (gestureMode.value !== 0) return;
          const dx = event.allTouches[0].absoluteX - touchX.value;
          const dy = event.allTouches[0].absoluteY - touchY.value;

          // Vertical upward swipe -> open full MusicPlayer
          if (dy < -8 && Math.abs(dy) > Math.abs(dx) * 1.15) {
            gestureMode.value = 2;
            manager.activate();
            return;
          }
          // Downward drag on mini-player -> fail immediately
          if (dy > 14 && Math.abs(dy) > Math.abs(dx)) {
            manager.fail();
            return;
          }
          // Horizontal thumb swipe -> scrub between previous and next tracks
          if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            gestureMode.value = 1;
            manager.activate();
          }
        })
        .onStart(() => {
          if (gestureMode.value === 2) {
            runOnJS(handleSwipeOpen)();
          } else if (gestureMode.value === 1) {
            cancelAnimation(translateX);
            runOnJS(markHorizontalSwipe)();
          }
        })
        .onUpdate(event => {
          if (gestureMode.value !== 1 || isCommitting.value) return;
          const clamped = clampMiniPlayerDrag(
            event.translationX,
            slotWidth.value,
            hasPrevShared.value,
            hasNextShared.value,
          );
          translateX.value = clamped;
          const canSwipeThisWay =
            (clamped > 0 && hasPrevShared.value) ||
            (clamped < 0 && hasNextShared.value);
          const ratio = Math.abs(clamped) / Math.max(slotWidth.value, 1);
          if (canSwipeThisWay && ratio >= 0.28 && !crossedThreshold.value) {
            crossedThreshold.value = true;
            runOnJS(triggerThresholdHaptic)();
          } else if (ratio < 0.2 && crossedThreshold.value) {
            crossedThreshold.value = false;
          }
        })
        .onEnd(event => {
          if (gestureMode.value !== 1 || isCommitting.value) return;
          const dir = miniPlayerSwipeDirection(
            event.translationX,
            event.velocityX,
            slotWidth.value,
            hasPrevShared.value,
            hasNextShared.value,
          );
          if (dir !== 0) {
            isCommitting.value = true;
            const targetX = -dir * slotWidth.value;
            const remainingPx = Math.abs(targetX - translateX.value);
            if (remainingPx <= slotWidth.value * 0.1) {
              translateX.value = targetX;
              runOnJS(handleCommitTrackSwipe)(dir);
              return;
            }
            const speed = Math.max(1450, Math.abs(event.velocityX));
            const duration = Math.max(70, Math.min(145, Math.round((remainingPx / speed) * 1000)));
            translateX.value = withTiming(
              targetX,
              { duration, easing: Easing.out(Easing.cubic) },
              finished => {
                if (finished) {
                  runOnJS(handleCommitTrackSwipe)(dir);
                } else {
                  isCommitting.value = false;
                  translateX.value = withSpring(0, SWIPE_SPRING);
                }
              },
            );
          } else {
            translateX.value = withSpring(0, SWIPE_SPRING);
          }
        })
        .onFinalize((_event, success) => {
          if (gestureMode.value === 1 && !success && !isCommitting.value) {
            translateX.value = withSpring(0, SWIPE_SPRING);
          }
          gestureMode.value = 0;
          crossedThreshold.value = false;
          touchInControls.value = false;
        }),
    [
      transitionPreview,
      currentHymnId,
      gestureMode,
      crossedThreshold,
      touchX,
      touchY,
      touchInControls,
      isCommitting,
      translateX,
      slotWidth,
      hasPrevShared,
      hasNextShared,
      handleSwipeOpen,
      markHorizontalSwipe,
      triggerThresholdHaptic,
      handleCommitTrackSwipe,
    ],
  );

  const trackStripAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pulseLift.value }, { scale: pulseScale.value }],
  }));

  const centerSlotAnimStyle = useAnimatedStyle(() => {
    const progress = Math.min(1, Math.abs(translateX.value) / Math.max(slotWidth.value, 1));
    return { opacity: 1 - progress * 0.45 };
  });

  const prevSlotAnimStyle = useAnimatedStyle(() => {
    const progress = Math.min(1, Math.max(0, translateX.value) / Math.max(slotWidth.value, 1));
    return { opacity: 0.35 + progress * 0.65 };
  });

  const nextSlotAnimStyle = useAnimatedStyle(() => {
    const progress = Math.min(1, Math.max(0, -translateX.value) / Math.max(slotWidth.value, 1));
    return { opacity: 0.35 + progress * 0.65 };
  });

  // Don't render if nothing is loaded or full player is open
  if (!currentHymnId || (showFullPlayer && !showWhileExpanded && !transitionPreview)) return null;
  if (!hymn) return null;

  const audioAvailable = hasHymnAudio(String(hymn.id));
  if (!audioAvailable) return null;

  // ── Theme-aware colors ──────────────────────────────────
  const textColor = isDarkMode ? '#ffffff' : '#1c1c18';
  const subtitleColor = isDarkMode ? 'rgba(255,255,255,0.55)' : 'rgba(28,28,24,0.5)';
  const playBtnBg = isDarkMode ? (android ? '#fdf9f2' : '#ffffff') : '#6e1619';
  const playBtnIcon = isDarkMode ? '#010101' : '#ffffff';
  const controlColor = isDarkMode ? 'rgba(255,255,255,0.7)' : 'rgba(28,28,24,0.55)';

  // CSS linear-gradient(155deg, #2b2b2b, #171717 70%). Calculate
  // endpoints in the measured rectangle so the angle survives aspect changes.
  const angle = 155 * Math.PI / 180;
  const dx = Math.sin(angle);
  const dy = -Math.cos(angle);
  const lineLength = Math.abs(surfaceSize.width * dx) + Math.abs(surfaceSize.height * dy);
  const halfX = dx * lineLength / (2 * surfaceSize.width);
  const halfY = dy * lineLength / (2 * surfaceSize.height);

  const isCompactSingleLine = isInlineAccessory || isInlineDock;
  const marqueeEnabled =
    useAppleMusicCapsule &&
    !transitionPreview &&
    !showFullPlayer &&
    !menuVisible &&
    !reduceMotion;

  const formatMiniTitle = (item: any) => {
    const prefix = String(item.id).startsWith('E') ? `E${item.number}` : String(item.number);
    return `${prefix} ${item.title}`;
  };

  const renderTrackSlot = (item: any, isCenter: boolean) => {
    const displayTitle = formatMiniTitle(item);
    return (
      <View
        style={[
          styles.trackSlotInner,
          android && { gap: 12 },
          isCompactSingleLine && { gap: 8 },
        ]}
      >
        <Image
          source={activeCover.source}
          resizeMode={activeCover.is3D ? 'contain' : 'cover'}
          onError={() => setFailedCoverKey(activeCoverKey)}
          style={[
            styles.cover,
            useAppleMusicCapsule &&
              (isCompactSingleLine ? styles.coverInlineAccessory : styles.coverAccessory),
            android && { width: 48, height: 48, borderRadius: 12 },
            isCenter && transitionPreview && { opacity: 0 },
          ]}
        />
        <View style={styles.textBlock}>
          {useAppleMusicCapsule ? (
            isCenter ? (
              <MarqueeTitle
                text={displayTitle}
                style={[
                  styles.titleAccessory,
                  isCompactSingleLine && styles.titleInlineAccessory,
                  { color: textColor },
                ]}
                enabled={marqueeEnabled}
              />
            ) : (
              <Text
                style={[
                  styles.titleAccessory,
                  isCompactSingleLine && styles.titleInlineAccessory,
                  { color: textColor },
                ]}
                numberOfLines={1}
              >
                {displayTitle}
              </Text>
            )
          ) : (
            <Text
              style={[
                styles.title,
                android && { fontSize: 18 },
                { color: textColor },
              ]}
              numberOfLines={1}
            >
              {displayTitle}
            </Text>
          )}
        </View>
      </View>
    );
  };

  const playerInnerRow = (
    <Pressable
      disabled={transitionPreview}
      delayLongPress={360}
      onLongPress={transitionPreview ? undefined : handleOpenContextMenu}
      onPress={() => {
        if (Date.now() < suppressTapUntilRef.current) return;
        reopenOrOpenPlayer(String(hymn.id));
      }}
      style={[
        styles.content,
        useAppleMusicCapsule &&
          (isCompactSingleLine ? styles.contentInlineAccessory : styles.contentAccessory),
        android && { padding: 12, gap: 12 },
      ]}
    >
      {/* Clipped 3-slot YouTube Music track carousel */}
      <View
        style={styles.trackViewport}
        onLayout={({ nativeEvent: { layout } }) => {
          if (layout.width <= 0) return;
          slotWidth.value = layout.width;
          setSlotWidthState(prev => (Math.abs(prev - layout.width) < 1 ? prev : layout.width));
        }}
      >
        <Animated.View style={[styles.trackStrip, trackStripAnimatedStyle]}>
          {prevHymn && !transitionPreview && (
            <Animated.View
              pointerEvents="none"
              style={[styles.neighborSlot, { left: -slotWidthState, width: slotWidthState }, prevSlotAnimStyle]}
            >
              {renderTrackSlot(prevHymn, false)}
            </Animated.View>
          )}
          <Animated.View style={centerSlotAnimStyle}>
            {renderTrackSlot(hymn, true)}
          </Animated.View>
          {nextHymn && !transitionPreview && (
            <Animated.View
              pointerEvents="none"
              style={[styles.neighborSlot, { left: slotWidthState, width: slotWidthState }, nextSlotAnimStyle]}
            >
              {renderTrackSlot(nextHymn, false)}
            </Animated.View>
          )}
        </Animated.View>
      </View>

      {/* Controls — Unified Native SF Symbols on iOS (Previous + Play/Pause + Next) */}
      <View
        style={[styles.controls, useAppleMusicCapsule && styles.controlsAccessory]}
        onTouchStart={() => {
          touchInControls.value = true;
        }}
        onTouchEnd={() => {
          touchInControls.value = false;
        }}
        onTouchCancel={() => {
          touchInControls.value = false;
        }}
      >
        {!isInlineAccessory ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Previous hymn"
            disabled={!prevHymn}
            onPress={event => { event.stopPropagation(); skipPrev(); }}
            hitSlop={6}
            style={[
              styles.skipIconHit,
              useAppleMusicCapsule && styles.skipIconHitAccessory,
              android && { padding: 4 },
              !prevHymn && { opacity: 0.32 },
            ]}
          >
            {!useAppleMusicCapsule ? (
              <WebIcon name="previous" color={controlColor} />
            ) : (
              <AppMenuIcon
                ios="backward.fill"
                android="skip-previous"
                size={isInlineDock ? 13 : 14}
                containerSize={17}
                weight="semibold"
                color={controlColor}
              />
            )}
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity
          onPress={event => { event.stopPropagation(); togglePlayPause(); }}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
          style={[
            useAppleMusicCapsule ? styles.playBtnAccessory : styles.playBtn,
            android && { width: 46, height: 46, borderRadius: 14 },
            !useAppleMusicCapsule && { backgroundColor: playBtnBg },
          ]}
        >
          {showDelayedSpinner ? (
            <ActivityIndicator size="small" color={useAppleMusicCapsule ? textColor : playBtnIcon} />
          ) : android ? (
            <WebIcon name={isPlaying ? 'pause' : 'play'} color={playBtnIcon} />
          ) : (
            <AppMenuIcon
              ios={isPlaying ? 'pause.fill' : 'play.fill'}
              android={isPlaying ? 'pause' : 'play-arrow'}
              size={isCompactSingleLine ? 16 : 18}
              containerSize={isCompactSingleLine ? 18 : 20}
              weight="bold"
              color={textColor}
            />
          )}
        </TouchableOpacity>

        {!isInlineAccessory ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Next hymn"
            disabled={!nextHymn}
            onPress={event => { event.stopPropagation(); skipNext(); }}
            hitSlop={6}
            style={[
              styles.skipIconHit,
              useAppleMusicCapsule && styles.skipIconHitAccessory,
              android && { padding: 4 },
              !nextHymn && { opacity: 0.32 },
            ]}
          >
            {android ? (
              <WebIcon name="next" color={controlColor} />
            ) : (
              <AppMenuIcon
                ios="forward.fill"
                android="skip-next"
                size={isInlineDock ? 13 : 14}
                containerSize={17}
                weight="semibold"
                color={controlColor}
              />
            )}
          </TouchableOpacity>
        ) : null}
      </View>
    </Pressable>
  );

  return (
    <>
    <GestureDetector gesture={panGesture}>
      <Animated.View
        style={[
          !isAccessory && !isInlineDock && styles.wrapper,
          !isAccessory && ios && styles.iosShadow,
          !isAccessory && !isInlineDock && android && { paddingHorizontal: 12 },
          transitionPreview && { paddingHorizontal: 0 },
          isAccessory && styles.accessoryHost,
          isInlineDock && styles.inlineDockHost,
          pulseAnimatedStyle,
        ]}
      >
        <NativeMusicPlayerZoomSourceView
          active={
            !transitionPreview &&
            (!isAccessory ||
              pathname === '/' ||
              pathname === '/home' ||
              pathname === '/(tabs)/home' ||
              pathname === '/hymns' ||
              pathname === '/(tabs)/hymns' ||
              pathname === '/favorites' ||
              pathname === '/(tabs)/favorites' ||
              pathname.startsWith('/favorites/playlist/') ||
              pathname.startsWith('/(tabs)/favorites/') ||
              pathname === '/community' ||
              pathname === '/(tabs)/community')
          }
          cornerRadius={isAccessory ? 28 : isInlineDock ? 24 : 27}
          style={isAccessory ? styles.accessoryInner : undefined}
        >
        <View ref={barRef} collapsable={false} style={isAccessory ? styles.accessoryInner : undefined}>
        {isAccessory ? (
          <View style={styles.accessorySurfaceWrap}>
            {playerInnerRow}
            {!isInlineAccessory && !transitionPreview ? (
              <MiniPlayerProgressHairline
                hymnId={String(hymn.id)}
                isPlaying={isPlaying}
                active={!showFullPlayer}
                isDarkMode={isDarkMode}
                insetHorizontal={20}
              />
            ) : null}
          </View>
        ) : (
        <GlassSurface
          stableBackdrop={!ios || transitionPreview}
          style={[
            styles.container,
            ios && (isInlineDock ? styles.iosInlineDockCapsule : styles.iosCapsule),
            android && { borderRadius: 18, borderWidth: 1, borderColor: isDarkMode ? '#ffffff35' : '#e3dfd3', elevation: 8 },
          ]}
          intensity={62}
          glassEffectStyle="regular"
          isInteractive
          tonalColor={android ? (isDarkMode ? '#202020' : '#fcf9f2') : theme.surfaceVariants.containerLow}
        >
          {android && isDarkMode && <>
            <LinearGradient pointerEvents="none" colors={['#2b2b2b', '#171717']} locations={[0, 0.7]}
              start={{ x: 0.5 - halfX, y: 0.5 - halfY }} end={{ x: 0.5 + halfX, y: 0.5 + halfY }}
              style={StyleSheet.absoluteFill}
              onLayout={({ nativeEvent: { layout } }) => {
                if (layout.width <= 0 || layout.height <= 0) return;
                setSurfaceSize(current => current.width === layout.width && current.height === layout.height
                  ? current : { width: layout.width, height: layout.height });
              }} />
            <View pointerEvents="none" style={styles.androidHighlight} />
          </>}
          {playerInnerRow}
          {useAppleMusicCapsule && !transitionPreview ? (
            <MiniPlayerProgressHairline
              hymnId={String(hymn.id)}
              isPlaying={isPlaying}
              active={!showFullPlayer}
              isDarkMode={isDarkMode}
              insetHorizontal={isInlineDock ? 18 : 24}
            />
          ) : null}
        </GlassSurface>
        )}
        </View>
        </NativeMusicPlayerZoomSourceView>
      </Animated.View>
    </GestureDetector>

    {/* Long-press context pop-up anchored directly above MiniPlayer */}
    <Modal
      visible={menuVisible && !transitionPreview}
      transparent
      animationType="fade"
      statusBarTranslucent
      supportedOrientations={ALL_MODAL_ORIENTATIONS}
      onRequestClose={() => setMenuVisible(false)}
    >
      <View style={styles.menuBackdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setMenuVisible(false)}
          accessibilityLabel={t.close}
        />
        <View
          pointerEvents="box-none"
          style={[
            styles.menuAnchor,
            {
              bottom: menuBottomOffset,
              left: Math.max(20, insets.left + 16),
              right: Math.max(20, insets.right + 16),
            },
          ]}
        >
          <GlassSurface
            glassEffectStyle="regular"
            intensity={70}
            tonalColor={isDarkMode ? '#1C191A' : '#FFFFFF'}
            style={[
              styles.menuCard,
              {
                borderColor: isDarkMode ? 'rgba(255,255,255,0.14)' : 'rgba(28,28,24,0.10)',
              },
            ]}
          >
            <View style={styles.menuHeader}>
              <Text style={[styles.menuHeaderTitle, { color: textColor }]} numberOfLines={1}>
                {hymn.title}
              </Text>
              <Text style={[styles.menuHeaderSub, { color: subtitleColor }]} numberOfLines={1}>
                {String(hymn.id).startsWith('E') ? `E${hymn.number}` : `#${hymn.number}`}
              </Text>
            </View>

            <View
              style={[
                styles.menuDivider,
                { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(28,28,24,0.09)' },
              ]}
            />

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenuVisible(false);
                void Haptics.selectionAsync().catch(() => {});
                togglePlayPause();
              }}
              style={({ pressed }) => [
                styles.menuRow,
                pressed && {
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(28,28,24,0.06)',
                },
              ]}
            >
              <AppMenuIcon
                ios={isPlaying ? 'pause.fill' : 'play.fill'}
                android={isPlaying ? 'pause' : 'play-arrow'}
                size={16}
                containerSize={20}
                weight="medium"
                color={textColor}
              />
              <Text style={[styles.menuRowLabel, { color: textColor }]}>
                {isPlaying ? t.miniPlayerPause : t.miniPlayerPlay}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMenuVisible(false);
                void Haptics.selectionAsync().catch(() => {});
                const nav = lyricsNavigation(pathname, String(hymn.id));
                const href = `/hymn/${encodeURIComponent(String(hymn.id))}` as any;
                if (nav === 'push') {
                  router.push(href);
                } else if (nav === 'replace') {
                  router.replace(href);
                }
              }}
              style={({ pressed }) => [
                styles.menuRow,
                pressed && {
                  backgroundColor: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(28,28,24,0.06)',
                },
              ]}
            >
              <AppMenuIcon
                ios="book"
                android="menu-book"
                size={16}
                containerSize={20}
                weight="medium"
                color={textColor}
              />
              <Text style={[styles.menuRowLabel, { color: textColor }]}>
                {t.miniPlayerOpenHymn}
              </Text>
            </Pressable>

            <View
              style={[
                styles.menuDivider,
                { backgroundColor: isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(28,28,24,0.09)' },
              ]}
            />

            <Pressable
              accessibilityRole="button"
              onPress={handleClosePlayer}
              style={({ pressed }) => [
                styles.menuRow,
                pressed && {
                  backgroundColor: isDarkMode ? 'rgba(255,105,97,0.14)' : 'rgba(220,38,38,0.08)',
                },
              ]}
            >
              <AppMenuIcon
                ios="xmark.circle"
                android="close"
                size={17}
                containerSize={20}
                weight="medium"
                color={isDarkMode ? '#FF6961' : '#DC2626'}
              />
              <Text
                style={[
                  styles.menuRowLabel,
                  { color: isDarkMode ? '#FF6961' : '#DC2626' },
                ]}
              >
                {t.miniPlayerClose}
              </Text>
            </Pressable>
          </GlassSurface>
        </View>
      </View>
    </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 20,
  },
  accessoryHost: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
  },
  accessoryInner: {
    flex: 1,
    justifyContent: 'center',
  },
  accessorySurfaceWrap: {
    flex: 1,
    justifyContent: 'center',
    position: 'relative',
  },
  inlineDockHost: {
    flex: 1,
    minWidth: 0,
    maxWidth: 320,
  },
  container: {
    borderRadius: 16,
  },
  iosCapsule: {
    borderRadius: 27,
    borderCurve: 'continuous',
    minHeight: 54,
    justifyContent: 'center',
  },
  iosInlineDockCapsule: {
    borderRadius: 24,
    borderCurve: 'continuous',
    height: 48,
    justifyContent: 'center',
  },
  iosShadow: { shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 5 } },
  androidHighlight: { position: 'absolute', top: 0, left: 20, right: 20, height: StyleSheet.hairlineWidth, backgroundColor: '#ffffff12' },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 10,
  },
  contentAccessory: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    gap: 10,
  },
  contentInlineAccessory: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 8,
  },
  trackViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  trackStrip: {
    width: '100%',
  },
  trackSlotInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingRight: 4,
  },
  neighborSlot: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  cover: {
    width: 40,
    height: 40,
    borderRadius: 8,
  },
  coverAccessory: {
    width: 34,
    height: 34,
    borderRadius: 8,
  },
  coverInlineAccessory: {
    width: 28,
    height: 28,
    borderRadius: 7,
  },
  textBlock: {
    flex: 1,
    justifyContent: 'center',
  },
  subtitle: {
    ...fonts.sansSemiBold,
    fontSize: 9,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    ...fonts.boldItalic,
    fontSize: 15,
    marginTop: 1,
  },
  titleAccessory: {
    ...fonts.sansSemiBold,
    fontSize: 15,
    letterSpacing: -0.22,
  },
  titleInlineAccessory: {
    fontSize: 13.5,
    marginTop: 0,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  controlsAccessory: {
    gap: 1,
  },
  skipIconHit: {
    width: 30,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipIconHitAccessory: {
    width: 28,
    height: 32,
  },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnAccessory: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },
  menuAnchor: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'flex-start',
  },
  menuCard: {
    minWidth: 248,
    maxWidth: 312,
    borderRadius: 22,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
  },
  menuHeader: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  menuHeaderTitle: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    flex: 1,
  },
  menuHeaderSub: {
    ...fonts.sansMedium,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  menuDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 3,
  },
  menuRow: {
    minHeight: 46,
    marginHorizontal: 6,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuRowLabel: {
    ...fonts.sansMedium,
    fontSize: 15.5,
  },
});
