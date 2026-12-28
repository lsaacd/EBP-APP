/**
 * LaunchSplashOverlay — Refined "Sacred Ink Classic" 120 Hz animated splash veil.
 *
 * - Hands off pixel-for-pixel from Build #54's native iOS/Android LaunchScreen
 *   (starts at the exact 280 pt centered crest size and glides smoothly into
 *   the editorial Sacred Ink lockup as soon as the first frame paints).
 * - Holds a calm 4.5-second lapse while Auth, RecentHymns, VerseCard backgrounds,
 *   covers, and today's live verse like count hydrate silently underneath —
 *   eliminating the empty-Home flash. Users can also tap anywhere to enter early.
 * - Memoized (`React.memo`) with cached GPU aura rasterization so background
 *   route/provider hydration never drops a frame during the entrance or hover.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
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

const NATIVE_LAUNCH_LOGO_WIDTH = 280;
const AUTO_DISMISS_MS = 4500;
const AUTO_DISMISS_REDUCE_MOTION_MS = 1000;
const EXIT_DURATION_MS = 280;
const TAP_EXIT_DURATION_MS = 210;

let hasCompletedColdLaunchSplash = false;
let launchRedirectHandled = false;
const dismissListeners = new Set<() => void>();
let externalDismissHandler: ((skipDefaultHomeRedirect: boolean) => void) | null = null;

export function isLaunchSplashDone(): boolean {
  return hasCompletedColdLaunchSplash;
}

export function isLaunchRedirectHandled(): boolean {
  return launchRedirectHandled;
}

/**
 * Dismisses the cold-launch splash veil early when a Home Screen Quick Action
 * or Siri App Intent routes directly to a specific destination.
 */
export function requestDismissLaunchSplash(options?: {
  skipDefaultHomeRedirect?: boolean;
}): void {
  const skipHome = options?.skipDefaultHomeRedirect ?? false;
  if (skipHome) {
    launchRedirectHandled = true;
  }
  if (hasCompletedColdLaunchSplash) return;
  externalDismissHandler?.(skipHome);
}

/** Subscribe to early-tap / auto-dismiss start so `/` can swap straight to `/home` without delay. */
export function onLaunchSplashDismissStart(listener: () => void): () => void {
  dismissListeners.add(listener);
  return () => {
    dismissListeners.delete(listener);
  };
}

function notifyDismissStart() {
  dismissListeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // ignore
    }
  });
}

interface LaunchSplashOverlayProps {
  onReady?: () => void;
}

function LaunchSplashOverlayInner({ onReady }: LaunchSplashOverlayProps) {
  const [mounted, setMounted] = useState(
    () => Platform.OS !== 'web' && !hasCompletedColdLaunchSplash,
  );
  const [exiting, setExiting] = useState(false);

  const { isDarkMode } = useTheme();
  const { t } = useLanguage();
  const { reduceMotion } = useAccessibilityPrefs();
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;
  const insets = useSafeAreaInsets();

  // Compute crest sizing once from initial window width to avoid layout churn during launch
  const [{ logoSize, glowSize, initialScale }] = useState(() => {
    const w = Dimensions.get('window').width;
    const size = Math.min(Math.round(w * 0.44), 196);
    const glow = Math.round(size * 1.65);
    const startScale = Math.min(NATIVE_LAUNCH_LOGO_WIDTH / size, 1.48);
    return { logoSize: size, glowSize: glow, initialScale: startScale };
  });

  const exitStartedRef = useRef(false);
  const entranceStartedRef = useRef(false);
  const readyNotifiedRef = useRef(false);

  // 120 Hz UI-thread animation values — crest starts at exact native LaunchScreen size & center
  const overlayOpacity = useSharedValue(1);
  const overlayScale = useSharedValue(1);
  const crestY = useSharedValue(reduceMotion ? 0 : 34);
  const crestFloatY = useSharedValue(0);
  const crestScale = useSharedValue(reduceMotion ? 1 : initialScale);
  const glowOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const titleOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const titleY = useSharedValue(reduceMotion ? 0 : 12);
  const subOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const subY = useSharedValue(reduceMotion ? 0 : 12);
  const footerOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const tapHintOpacity = useSharedValue(reduceMotion ? 0.72 : 1);

  const finishDismiss = useCallback(() => {
    hasCompletedColdLaunchSplash = true;
    setMounted(false);
  }, []);

  const triggerExit = useCallback(
    (fromTap: boolean, skipNotifyDefaultHome = false) => {
      if (exitStartedRef.current) return;
      exitStartedRef.current = true;
      setExiting(true);
      if (!skipNotifyDefaultHome) {
        notifyDismissStart();
      }

      const rm = reduceMotionRef.current;
      const exitMs = rm ? 150 : fromTap ? TAP_EXIT_DURATION_MS : EXIT_DURATION_MS;

      if (!rm) {
        overlayScale.value = withTiming(1.022, {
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
    [finishDismiss, overlayOpacity, overlayScale],
  );

  useEffect(() => {
    if (!mounted) return;
    externalDismissHandler = (skipDefaultHomeRedirect: boolean) => {
      triggerExit(true, skipDefaultHomeRedirect);
    };
    return () => {
      externalDismissHandler = null;
    };
  }, [mounted, triggerExit]);

  const startEntrance = useCallback(() => {
    if (entranceStartedRef.current) return;
    entranceStartedRef.current = true;
    if (reduceMotionRef.current) return;

    const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
    crestY.value = withTiming(0, { duration: 540, easing: easeOut });
    crestScale.value = withTiming(1, { duration: 540, easing: easeOut });
    glowOpacity.value = withTiming(1, { duration: 680, easing: Easing.out(Easing.quad) });

    // Pure GPU-composited hover on the crest Image only (zero SVG per-frame redraw)
    crestFloatY.value = withDelay(
      560,
      withRepeat(
        withSequence(
          withTiming(-6, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      ),
    );

    titleOpacity.value = withDelay(120, withTiming(1, { duration: 460, easing: easeOut }));
    titleY.value = withDelay(120, withTiming(0, { duration: 460, easing: easeOut }));

    subOpacity.value = withDelay(220, withTiming(1, { duration: 440, easing: easeOut }));
    subY.value = withDelay(220, withTiming(0, { duration: 440, easing: easeOut }));

    footerOpacity.value = withDelay(
      320,
      withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) }),
    );

    tapHintOpacity.value = withDelay(
      380,
      withRepeat(
        withSequence(
          withTiming(0.35, { duration: 900, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        false,
      ),
    );
  }, [
    crestFloatY,
    crestScale,
    crestY,
    footerOpacity,
    glowOpacity,
    subOpacity,
    subY,
    tapHintOpacity,
    titleOpacity,
    titleY,
  ]);

  const handleLayout = useCallback(() => {
    if (readyNotifiedRef.current) return;
    readyNotifiedRef.current = true;
    // Let the first frame paint cleanly, hide native LaunchScreen, then start the 120 Hz glide.
    requestAnimationFrame(() => {
      onReady?.();
      startEntrance();
    });
  }, [onReady, startEntrance]);

  // Schedule quiet background prefs hydration + 2.5s auto-dismiss timer once mounted
  useEffect(() => {
    if (!mounted) return;

    // Defer disk-cache prefs slightly so the 0–540ms crest glide has a completely clear thread
    const prefsTimer = setTimeout(() => {
      void Promise.allSettled([
        initVerseBackgroundPrefs(),
        refreshOfflineVerseBackgrounds(),
        initHymnCovers(),
      ]);
    }, 360);

    const dismissTimer = setTimeout(
      () => {
        triggerExit(false);
      },
      reduceMotionRef.current ? AUTO_DISMISS_REDUCE_MOTION_MS : AUTO_DISMISS_MS,
    );

    return () => {
      clearTimeout(prefsTimer);
      clearTimeout(dismissTimer);
      cancelAnimation(crestFloatY);
      cancelAnimation(tapHintOpacity);
    };
  }, [crestFloatY, mounted, tapHintOpacity, triggerExit]);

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
      onLayout={handleLayout}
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
            shouldRasterizeIOS
            renderToHardwareTextureAndroid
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
              fadeDuration={0}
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

const LaunchSplashOverlay = React.memo(LaunchSplashOverlayInner);
export default LaunchSplashOverlay;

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
