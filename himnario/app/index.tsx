import React, { useEffect } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import { useLanguage } from '../context/LanguageContext';
import {
  isLaunchRedirectHandled,
  onLaunchSplashDismissStart,
} from '../components/LaunchSplashOverlay';

const EBP_CREST = require('../assets/images/EBP-LOGO1.png');

/**
 * AppSplashScreen (`/`) — Fallback route aligned with the Sacred Ink Classic
 * LaunchSplashOverlay in `_layout.tsx`. Redirects immediately into `/(tabs)/home`
 * while staying cancelled if a push notification or Siri intent already took over.
 */
export default function AppSplashScreen() {
  const router = useRouter();
  const isFocused = useIsFocused();
  const { isDarkMode } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const logoSize = Math.min(Math.round(width * 0.44), 196);
  const glowSize = Math.round(logoSize * 1.65);

  useEffect(() => {
    if (!isFocused) return;
    let navigated = false;
    const goHome = () => {
      if (navigated || isLaunchRedirectHandled()) return;
      navigated = true;
      router.replace('/home');
    };
    // Let LaunchSplashOverlay finish its 540ms crest entrance completely uncontested
    // before mounting NativeTabs + HomeScreen silently underneath (still ~2s to hydrate).
    const timer = setTimeout(goHome, 560);
    // If the user taps the splash early, jump immediately.
    const unsub = onLaunchSplashDismissStart(goHome);
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [isFocused, router]);

  const canvasBg = isDarkMode ? '#010101' : '#FAF5EE';
  const titleColor = isDarkMode ? '#FAF4EB' : '#6E1619';
  const subColor = isDarkMode ? 'rgba(244, 232, 218, 0.72)' : 'rgba(86, 66, 64, 0.85)';
  const footerColor = isDarkMode ? 'rgba(244, 232, 218, 0.44)' : 'rgba(86, 66, 64, 0.54)';
  const tapHintColor = isDarkMode ? 'rgba(244, 232, 218, 0.56)' : 'rgba(86, 66, 64, 0.62)';
  const ruleCenterColor = isDarkMode ? 'rgba(226, 178, 134, 0.62)' : 'rgba(110, 22, 25, 0.40)';
  const glowColor = isDarkMode ? '#B6363E' : '#6E1619';
  const glowPeakOpacity = isDarkMode ? 0.28 : 0.10;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: canvasBg }]}
      edges={['top', 'bottom', 'left', 'right']}
    >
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

      <View style={styles.main}>
        <View style={[styles.crestStage, { width: glowSize, height: logoSize }]}>
          <View
            pointerEvents="none"
            style={[styles.glowWrap, { width: glowSize, height: glowSize }]}
          >
            <Svg width={glowSize} height={glowSize} viewBox="0 0 200 200">
              <Defs>
                <RadialGradient id="route-splash-aura" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor={glowColor} stopOpacity={glowPeakOpacity} />
                  <Stop offset="65%" stopColor={glowColor} stopOpacity={glowPeakOpacity * 0.22} />
                  <Stop offset="100%" stopColor={glowColor} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Circle cx="100" cy="100" r="100" fill="url(#route-splash-aura)" />
            </Svg>
          </View>
          <Image
            source={EBP_CREST}
            style={{ width: logoSize, height: logoSize }}
            resizeMode="contain"
          />
        </View>

        <Text
          style={[styles.headline, { color: titleColor }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {t.splashTitle}
        </Text>
        <Text style={[styles.subhead, { color: subColor }]} numberOfLines={1}>
          {t.splashSubtitle}
        </Text>
        <LinearGradient
          colors={['transparent', ruleCenterColor, 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.divider}
        />
      </View>

      <View style={[styles.footer, { bottom: Math.max(insets.bottom, 22) + 18 }]}>
        <Text style={[styles.footerText, { color: footerColor }]}>
          {t.splashEdition}
        </Text>
        <Text style={[styles.tapHint, { color: tapHintColor }]}>
          {t.splashTapToContinue}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.tapZone}
        activeOpacity={1}
        onPress={() => router.replace('/home')}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  main: {
    flex: 1,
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
  headline: {
    ...fonts.bold,
    fontSize: 28,
    textAlign: 'center',
    marginTop: 22,
    letterSpacing: -0.4,
    lineHeight: 34,
  },
  subhead: {
    ...fonts.regularItalic,
    fontSize: 17,
    textAlign: 'center',
    marginTop: 8,
    letterSpacing: 0.2,
  },
  divider: {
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
  footerText: {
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
    zIndex: 99,
  },
});
