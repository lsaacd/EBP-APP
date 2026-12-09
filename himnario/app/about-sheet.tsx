/**
 * AboutSheet Route (`/about-sheet`) — Native iOS 26/27 Liquid Glass `formSheet`
 * using `<Stack.Toolbar>` glass header controls and smooth detent-to-opaque
 * transition when swiped up to full height.
 */
import React, { useCallback, useRef } from 'react';
import {
  type LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from '../utils/haptics';
import { useTheme } from '../theme/ThemeContext';
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import AboutHymnalContent from '../components/AboutHymnalContent';
import { isIOSLiquidGlassAvailable } from '../utils/expoSwiftUI';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';

export default function AboutSheetScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const { theme, isDarkMode } = useTheme();
  const { t } = useLanguage();
  const { reduceTransparency } = useAccessibilityPrefs();
  const isIOS = Platform.OS === 'ios';
  const hasGlass = isIOSLiquidGlassAvailable() && !reduceTransparency;
  const headerAccent = isDarkMode ? '#ffffff' : theme.primary;

  // Liquid Glass at the compact 0.78 detent; smoothly fades to solid opaque
  // parchment/charcoal when the user swipes up to full height.
  const expandedProgress = useSharedValue(0);
  const isExpandedRef = useRef(false);

  const handleRootLayout = useCallback(
    (e: LayoutChangeEvent) => {
      if (!isIOS || !hasGlass) return;
      const expanded = e.nativeEvent.layout.height > windowHeight * 0.85;
      if (expanded !== isExpandedRef.current) {
        isExpandedRef.current = expanded;
        expandedProgress.set(withTiming(expanded ? 1 : 0, { duration: 210 }));
      }
    },
    [expandedProgress, hasGlass, isIOS, windowHeight],
  );

  const solidSheetBg = isDarkMode ? '#141414' : '#FAF5EE';
  const rootAnimatedBgStyle = useAnimatedStyle(() => {
    if (!isIOS || !hasGlass) {
      return { backgroundColor: solidSheetBg };
    }
    return {
      backgroundColor: interpolateColor(
        expandedProgress.value,
        [0, 1],
        isDarkMode
          ? ['rgba(20,20,20,0)', 'rgba(20,20,20,1)']
          : ['rgba(250,245,238,0)', 'rgba(250,245,238,1)'],
      ),
    };
  }, [hasGlass, isDarkMode, isIOS, solidSheetBg]);

  const handleClose = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.back();
  }, [router]);

  return (
    <Animated.View
      onLayout={handleRootLayout}
      style={[styles.root, rootAnimatedBgStyle]}
    >
      <Stack.Screen options={{ title: t.about }} />
      {isIOS ? (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Button
            icon="xmark"
            tintColor={headerAccent}
            accessibilityLabel={t.close}
            onPress={handleClose}
          >
            {t.close}
          </Stack.Toolbar.Button>
        </Stack.Toolbar>
      ) : null}

      {!isIOS && (
        <View style={[styles.fallbackHeader, { paddingTop: insets.top + 12 }]}>
          <Text style={[styles.fallbackTitle, { color: theme.onSurface }]}>{t.about}</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.close}
            onPress={handleClose}
            style={[styles.fallbackCloseBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={[styles.fallbackCloseText, { color: theme.onPrimary }]}>
              {t.close}
            </Text>
          </Pressable>
        </View>
      )}

      {/* ScrollView remains subviews[0] on iOS so RNSScreen sizes formSheet detents reliably. */}
      <ScrollView
        contentInsetAdjustmentBehavior={isIOS ? 'automatic' : undefined}
        showsVerticalScrollIndicator
        indicatorStyle={isDarkMode ? 'white' : 'black'}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 16 },
        ]}
      >
        <AboutHymnalContent />
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  fallbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  fallbackTitle: {
    ...fonts.sansBold,
    fontSize: 18,
  },
  fallbackCloseBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  fallbackCloseText: {
    ...fonts.sansSemiBold,
    fontSize: 14,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
});
