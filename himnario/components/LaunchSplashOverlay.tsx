/**
 * LaunchSplashOverlay — Refined "Sacred Ink Classic" animated splash veil.
 *
 * - Hands off seamlessly from the native iOS/Android LaunchScreen (same EBP crest
 *   and pure obsidian / warm parchment canvas, zero flicker).
 * - Gives a calm 2.5-second lapse while Auth, RecentHymns, VerseCard backgrounds,
 *   covers, and today's live verse like count hydrate silently underneath —
 *   eliminating the empty-Home flash. Users can also tap anywhere to enter early.
 * - Pure 120 Hz Reanimated UI-thread entrance, gentle crest hover, pulsing
 *   "Toca para continuar" hint, and smooth exit fade.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Reanimated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { useLanguage } from '../context/LanguageContext';
import { initVerseBackgroundPrefs, refreshOfflineVerseBackgrounds } from '../data/verseBackgrounds';
import { initHymnCovers } from '../data/hymnCovers';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';

const EBP_CREST = require('../assets/images/EBP-LOGO1.png');

const AUTO_DISMISS_MS = 2500;
const AUTO_DISMISS_REDUCE_MOTION_MS = 1000;
const EXIT_DURATION_MS = 300;
const TAP_EXIT_DURATION_MS = 220;

let hasCompletedColdLaunchSplash = false;

export default function LaunchSplashOverlay() {
  const [mounted, setMounted] = useState(
    () => Platform.OS !== 'web' && !hasCompletedColdLaunchSplash,
  );
  const [exiting, setExiting] = useState(false);

  const { isDarkMode } = useTheme();
  const { t } = useLanguage();
  const { reduceMotion } = useAccessibilityPrefs();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const logoSize = Math.min(Math.round(width * 0.44), 196);
  const glowSize = Math.round(logoSize * 1.65);

  const exitStartedRef = useRef(false);

  // 120 Hz UI-thread animation values
  const overlayOpacity = useSharedValue(1);
  const overlayScale = useSharedValue(1);
  const crestY = useSharedValue(reduceMotion ? 0 : 18);
  const crestFloatY = useSharedValue(0);
  const crestScale = useSharedValue(reduceMotion ? 1 : 1.06);
  const glowOpacity = useSharedValue(reduceMotion ? 1 : 0.15);
  const titleOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const titleY = useSharedValue(reduceMotion ? 0 : 10);
  const subOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const subY = useSharedValue(reduceMotion ? 0 : 10);
  const footerOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const tapHintOpacity = useSharedValue(reduceMotion ? 0.72 : 1);

  const finishDismiss = useCallback(() => {
    hasCompletedColdLaunchSplash = true;
    setMounted(false);
  }, []);

  const triggerExit = useCallback(
    (fromTap: boolean) => {
      if (exitStartedRef.current) return;
      exitStartedRef.current = true;
      setExiting(true);

      const exitMs = reduceMotion
        ? 150
        : fromTap
          ? TAP_EXIT_DURATION_MS
          : EXIT_DURATION_MS;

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
    },
    [finishDismiss, overlayOpacity, overlayScale, reduceMotion],
  );

  // Kick off local visual-prefs hydration + 2.5s auto-dismiss timer on mount
  useEffect(() => {
    if (!mounted) return;

    void Promise.allSettled([
      initVerseBackgroundPrefs(),
      refreshOfflineVerseBackgrounds(),
      initHymnCovers(),
    ]);

    const timer = setTimeout(
      () => {
        triggerExit(false);
      },
      reduceMotion ? AUTO_DISMISS_REDUCE_MOTION_MS : AUTO_DISMISS_MS,
    );

    return () => {
      clearTimeout(timer);
    };
  }, [mounted, reduceMotion, triggerExit]);

  // Entrance animations + gentle crest hover + pulsing "Toca para continuar"
  useEffect(() => {
    if (!mounted || reduceMotion) return;

    const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
    crestY.value = withTiming(0, { duration: 640, easing: easeOut });
    crestScale.value = withTiming(1, { duration: 640, easing: easeOut });
    glowOpacity.value = withSequence(
      withTiming(1, { duration: 820, easing: Easing.out(Easing.quad) }),
      withRepeat(
        withSequence(
          withTiming(0.74, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );

    crestFloatY.value = withDelay(
      640,
      withRepeat(
        withSequence(
          withTiming(-6, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );

    titleOpacity.value = withDelay(150, withTiming(1, { duration: 500, easing: easeOut }));
    titleY.value = withDelay(150, withTiming(0, { duration: 500, easing: easeOut }));

    subOpacity.value = withDelay(270, withTiming(1, { duration: 480, easing: easeOut }));
    subY.value = withDelay(270, withTiming(0, { duration: 480, easing: easeOut }));

    footerOpacity.value = withDelay(
      380,
      withTiming(1, { duration: 440, easing: Easing.out(Easing.quad) }),
    );

    tapHintOpacity.value = withDelay(
      420,
      withRepeat(
        withSequence(
          withTiming(0.35, { duration: 900, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      ),
    );

    return () => {
      cancelAnimation(crestFloatY);
      cancelAnimation(glowOpacity);
      cancelAnimation(tapHintOpacity);
    };
  }, [
    crestFloatY,
    crestScale,
    crestY,
    footerOpacity,
    glowOpacity,
    mounted,
    reduceMotion,
    subOpacity,
    subY,
    tapHintOpacity,
    titleOpacity,
    titleY,
  ]);

  const rootAnimStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
    transform: [{ scale: overlayScale.value }],
  }));

  const crestAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: crestY.value + crestFloatY.value },
      { scale: crestScale.value },
    ],
  }));

  const glowAnimStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
    transform: [{ translateY: crestFloatY.value * 0.5 }],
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

  const tapHintAnimStyle = useAnimatedStyle(() => ({
    opacity: tapHintOpacity.value,
  }));

  if (!mounted) return null;

  const canvasBg = isDarkMode ? '#010101' : '#FAF5EE';
  const titleColor = isDarkMode ? '#FAF4EB' : '#6E1619';
  const subColor = isDarkMode ? 'rgba(244, 232, 218, 0.72)' : 'rgba(86, 66, 64, 0.85)';
  const footerColor = isDarkMode ? 'rgba(244, 232, 218, 0.44)' : 'rgba(86, 66, 64, 0.54)';
  const tapHintColor = isDarkMode ? 'rgba(244, 232, 218, 0.56)' : 'rgba(86, 66, 64, 0.62)';
  const ruleCenterColor = isDarkMode ? 'rgba(226, 178, 134, 0.62)' : 'rgba(110, 22, 25, 0.40)';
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
      <View style={styles.centerBlock} pointerEvents="none">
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

      {/* Quiet Bottom Colophon + Classic Pulsing Tap Hint */}
      <Reanimated.View
        pointerEvents="none"
        style={[
          styles.footer,
          { bottom: Math.max(insets.bottom, 22) + 18 },
          footerAnimStyle,
        ]}
      >
        <Text style={[styles.editionText, { color: footerColor }]}>
          {t.splashEdition}
        </Text>
        <Reanimated.Text style={[styles.tapHint, { color: tapHintColor }, tapHintAnimStyle]}>
          {t.splashTapToContinue}
        </Reanimated.Text>
      </Reanimated.View>

      {/* Full-screen tap zone so users can dismiss early during the 2.5s lapse */}
      <Pressable
        style={styles.tapZone}
        accessibilityRole="button"
        accessibilityLabel={t.splashTapToContinue}
        onPress={() => triggerExit(true)}
      />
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
  editionText: {
    ...fonts.sansSemiBold,
    fontSize: 10,
    letterSpacing: 2.6,
  },
  tapHint: {
    ...fonts.sansRegular,
    fontSize: 11,
    letterSpacing: 1.8,
  },
  tapZone: {
    ...StyleSheet.absoluteFill,
    zIndex: 20,
  },
});
