/**
 * LaunchSplashOverlay — Refined "Sacred Ink Classic" animated splash veil.
 *
 * - Hands off seamlessly from the native iOS/Android LaunchScreen (same EBP crest
 *   and pure obsidian / warm parchment canvas, zero flicker).
 * - Holds gracefully (~1.15s minimum, hard-capped at 2.2s offline) while Auth,
 *   RecentHymns, VerseCard background/cover prefs, and today's live verse like
 *   count hydrate silently underneath — eliminating the empty-Home flash.
 * - Pure 120 Hz Reanimated UI-thread entrance, shimmer, and smooth exit fade.
 */
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Image, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Reanimated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePathname } from 'expo-router';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useRecentHymns } from '../context/RecentHymnsContext';
import { initVerseBackgroundPrefs, refreshOfflineVerseBackgrounds } from '../data/verseBackgrounds';
import { initHymnCovers } from '../data/hymnCovers';
import { isLaunchVerseReady, subscribeLaunchReadiness } from '../utils/launchReadiness';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';

const EBP_CREST = require('../assets/images/EBP-LOGO1.png');

const MIN_VISIBLE_MS = 1150;
const MIN_VISIBLE_REDUCE_MOTION_MS = 380;
const MAX_WAIT_MS = 2200;
const EXIT_DURATION_MS = 320;
const SHIMMER_TRACK_WIDTH = 56;
const SHIMMER_BAR_WIDTH = 24;

let hasCompletedColdLaunchSplash = false;

export default function LaunchSplashOverlay() {
  const [mounted, setMounted] = useState(
    () => Platform.OS !== 'web' && !hasCompletedColdLaunchSplash,
  );
  const [exiting, setExiting] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);
  const [maxTimedOut, setMaxTimedOut] = useState(false);
  const [localPrefsReady, setLocalPrefsReady] = useState(false);

  const { isDarkMode } = useTheme();
  const { t } = useLanguage();
  const { isLoading: authLoading } = useAuth();
  const { hydrated: recentsHydrated } = useRecentHymns();
  const { reduceMotion } = useAccessibilityPrefs();
  const verseReady = useSyncExternalStore(subscribeLaunchReadiness, isLaunchVerseReady);
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const logoSize = Math.min(Math.round(width * 0.44), 196);
  const glowSize = Math.round(logoSize * 1.65);

  const exitStartedRef = useRef(false);

  // 120 Hz UI-thread animation values
  const overlayOpacity = useSharedValue(1);
  const overlayScale = useSharedValue(1);
  const crestY = useSharedValue(reduceMotion ? 0 : 18);
  const crestScale = useSharedValue(reduceMotion ? 1 : 1.06);
  const glowOpacity = useSharedValue(reduceMotion ? 1 : 0.15);
  const titleOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const titleY = useSharedValue(reduceMotion ? 0 : 10);
  const subOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const subY = useSharedValue(reduceMotion ? 0 : 10);
  const footerOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const shimmerX = useSharedValue(-SHIMMER_BAR_WIDTH);

  // Kick off local visual-prefs hydration + min/max timers immediately on mount
  useEffect(() => {
    if (!mounted) return;
    let active = true;

    void Promise.allSettled([
      initVerseBackgroundPrefs(),
      refreshOfflineVerseBackgrounds(),
      initHymnCovers(),
    ]).finally(() => {
      if (active) setLocalPrefsReady(true);
    });

    const minTimer = setTimeout(
      () => {
        if (active) setMinElapsed(true);
      },
      reduceMotion ? MIN_VISIBLE_REDUCE_MOTION_MS : MIN_VISIBLE_MS,
    );

    const maxTimer = setTimeout(() => {
      if (active) setMaxTimedOut(true);
    }, MAX_WAIT_MS);

    return () => {
      active = false;
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
    };
  }, [mounted, reduceMotion]);

  // Entrance animations (staggered crest rise, glow bloom, typography, shimmer)
  useEffect(() => {
    if (!mounted || reduceMotion) return;

    const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
    crestY.value = withTiming(0, { duration: 660, easing: easeOut });
    crestScale.value = withTiming(1, { duration: 660, easing: easeOut });
    glowOpacity.value = withTiming(1, { duration: 850, easing: Easing.out(Easing.quad) });

    titleOpacity.value = withDelay(160, withTiming(1, { duration: 520, easing: easeOut }));
    titleY.value = withDelay(160, withTiming(0, { duration: 520, easing: easeOut }));

    subOpacity.value = withDelay(290, withTiming(1, { duration: 500, easing: easeOut }));
    subY.value = withDelay(290, withTiming(0, { duration: 500, easing: easeOut }));

    footerOpacity.value = withDelay(420, withTiming(1, { duration: 460, easing: Easing.out(Easing.quad) }));

    shimmerX.value = -SHIMMER_BAR_WIDTH;
    shimmerX.value = withRepeat(
      withTiming(SHIMMER_TRACK_WIDTH + SHIMMER_BAR_WIDTH, {
        duration: 1350,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      false,
    );

    return () => {
      cancelAnimation(shimmerX);
    };
  }, [
    crestScale,
    crestY,
    footerOpacity,
    glowOpacity,
    mounted,
    reduceMotion,
    shimmerX,
    subOpacity,
    subY,
    titleOpacity,
    titleY,
  ]);

  const finishDismiss = useCallback(() => {
    hasCompletedColdLaunchSplash = true;
    setMounted(false);
  }, []);

  const isHomeRoute =
    pathname === '/' || pathname === '/home' || pathname === '/(tabs)/home';
  const allHydrated =
    !authLoading && recentsHydrated && localPrefsReady && (!isHomeRoute || verseReady);
  const readyToDismiss = maxTimedOut || (minElapsed && allHydrated);

  useEffect(() => {
    if (!mounted || !readyToDismiss || exitStartedRef.current) return;
    exitStartedRef.current = true;
    setExiting(true);

    const exitMs = reduceMotion ? 160 : EXIT_DURATION_MS;
    if (!reduceMotion) {
      overlayScale.value = withTiming(1.025, {
        duration: exitMs,
        easing: Easing.out(Easing.cubic),
      });
    }
    overlayOpacity.value = withTiming(
      0,
      { duration: exitMs, easing: Easing.out(Easing.cubic) },
      (finished) => {
        if (finished) {
          runOnJS(finishDismiss)();
        }
      },
    );
  }, [finishDismiss, mounted, overlayOpacity, overlayScale, readyToDismiss, reduceMotion]);

  const rootAnimStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
    transform: [{ scale: overlayScale.value }],
  }));

  const crestAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: crestY.value }, { scale: crestScale.value }],
  }));

  const glowAnimStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const titleAnimStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const subAnimStyle = useAnimatedStyle(() => ({
    opacity: subOpacity.value,
    transform: [{ translateY: subY.value }],
  }));

  const footerAnimStyle = useAnimatedStyle(() => ({
    opacity: footerOpacity.value,
  }));

  const shimmerAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }],
  }));

  if (!mounted) return null;

  const canvasBg = isDarkMode ? '#010101' : '#FAF5EE';
  const titleColor = isDarkMode ? '#FAF4EB' : '#6E1619';
  const subColor = isDarkMode ? 'rgba(244, 232, 218, 0.72)' : 'rgba(86, 66, 64, 0.85)';
  const footerColor = isDarkMode ? 'rgba(244, 232, 218, 0.44)' : 'rgba(86, 66, 64, 0.54)';
  const ruleCenterColor = isDarkMode ? 'rgba(226, 178, 134, 0.62)' : 'rgba(110, 22, 25, 0.40)';
  const trackBg = isDarkMode ? 'rgba(255, 255, 255, 0.11)' : 'rgba(110, 22, 25, 0.12)';
  const fillBg = isDarkMode ? 'rgba(242, 200, 152, 0.78)' : '#6E1619';
  const glowColor = isDarkMode ? '#B6363E' : '#6E1619';
  const glowPeakOpacity = isDarkMode ? 0.28 : 0.10;

  return (
    <Reanimated.View
      pointerEvents={exiting ? 'none' : 'auto'}
      accessibilityElementsHidden={exiting}
      style={[
        styles.overlay,
        { backgroundColor: canvasBg },
        rootAnimStyle,
      ]}
    >
      {/* Subtle Sacred Ink top-to-bottom depth veil */}
      <LinearGradient
        colors={
          isDarkMode
            ? ['#1B0609', '#070203', '#010101']
            : ['#FFFDF9', '#FAF5EE', '#F3EAE0']
        }
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Centered Emblem + Editorial Typography */}
      <View style={styles.centerBlock}>
        <View style={[styles.crestStage, { width: glowSize, height: logoSize }]}>
          <Reanimated.View
            pointerEvents="none"
            style={[
              styles.glowWrap,
              { width: glowSize, height: glowSize },
              glowAnimStyle,
            ]}
          >
            <Svg width={glowSize} height={glowSize} viewBox="0 0 200 200">
              <Defs>
                <RadialGradient id="splash-aura" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor={glowColor} stopOpacity={glowPeakOpacity} />
                  <Stop offset="65%" stopColor={glowColor} stopOpacity={glowPeakOpacity * 0.22} />
                  <Stop offset="100%" stopColor={glowColor} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx="100" cy="100" r="100" fill="url(#splash-aura)" />
            </Svg>
          </Reanimated.View>

          <Reanimated.View style={crestAnimStyle}>
            <Image
              source={EBP_CREST}
              style={{ width: logoSize, height: logoSize }}
              resizeMode="contain"
            />
          </Reanimated.View>
        </View>

        <Reanimated.View style={[styles.titleWrap, titleAnimStyle]}>
          <Text
            style={[styles.headline, { color: titleColor }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.72}
          >
            {t.splashTitle}
          </Text>
        </Reanimated.View>

        <Reanimated.View style={[styles.subWrap, subAnimStyle]}>
          <Text style={[styles.subtitle, { color: subColor }]} numberOfLines={1}>
            {t.splashSubtitle}
          </Text>

          <LinearGradient
            colors={['transparent', ruleCenterColor, 'transparent']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.hairlineRule}
          />
        </Reanimated.View>
      </View>

      {/* Quiet Bottom Colophon + Shimmer Hydration Indicator */}
      <Reanimated.View
        style={[
          styles.footer,
          { bottom: Math.max(insets.bottom, 22) + 18 },
          footerAnimStyle,
        ]}
      >
        <View style={[styles.shimmerTrack, { backgroundColor: trackBg }]}>
          <Reanimated.View
            style={[
              styles.shimmerFill,
              { backgroundColor: fillBg },
              shimmerAnimStyle,
            ]}
          />
        </View>
        <Text style={[styles.editionText, { color: footerColor }]}>
          {t.splashEdition}
        </Text>
      </Reanimated.View>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    marginTop: -24,
  },
  crestStage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    marginTop: 22,
    alignItems: 'center',
  },
  headline: {
    ...fonts.bold,
    fontSize: 28,
    letterSpacing: -0.4,
    lineHeight: 34,
    textAlign: 'center',
  },
  subWrap: {
    marginTop: 8,
    alignItems: 'center',
  },
  subtitle: {
    ...fonts.regularItalic,
    fontSize: 17,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  hairlineRule: {
    width: 60,
    height: 1.5,
    borderRadius: 99,
    marginTop: 20,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: 10,
  },
  shimmerTrack: {
    width: SHIMMER_TRACK_WIDTH,
    height: 2,
    borderRadius: 99,
    overflow: 'hidden',
  },
  shimmerFill: {
    width: SHIMMER_BAR_WIDTH,
    height: 2,
    borderRadius: 99,
  },
  editionText: {
    ...fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 2.6,
  },
});
