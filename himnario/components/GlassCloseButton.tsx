/**
 * GlassCloseButton — Unified iOS 26/27 native Liquid Glass circular `✕` dismiss button
 * matching Apple's native `<Stack.Toolbar.Button icon="xmark">` presentation.
 *
 * - iOS: `GlassSurface` (`isInteractive`, `glassEffectStyle="regular"`) with crisp
 *   SF Symbol `xmark` tinted in Sacred Ink (`#6E1619`) in light mode or `#FFFFFF` in dark mode.
 * - Android / Web: Clean circular tonal button with matching icon contrast.
 */
import React from 'react';
import { Platform, Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import AppMenuIcon from './AppMenuIcon';
import GlassSurface from './GlassSurface';

export interface GlassCloseButtonProps {
  onPress: () => void;
  accessibilityLabel: string;
  /** Circle diameter in pt (default 36, matching iOS 26 sheet/toolbar close circles). */
  size?: number;
  /** Force dark glass appearance (e.g. inside the always-dark MusicPlayer). */
  forceDark?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function GlassCloseButton({
  onPress,
  accessibilityLabel,
  size = 36,
  forceDark = false,
  style,
}: GlassCloseButtonProps) {
  const { theme, isDarkMode } = useTheme();
  const dark = forceDark || isDarkMode;
  const radius = size / 2;
  const iconSize = Math.round(size * 0.42);
  const iconColor = dark ? '#FFFFFF' : theme.primary;
  const fallbackBg = dark ? 'rgba(255,255,255,0.14)' : 'rgba(23,18,17,0.08)';
  const fallbackBorder = dark ? 'rgba(255,255,255,0.16)' : 'rgba(23,18,17,0.10)';

  const circleDims = { width: size, height: size, borderRadius: radius };

  if (Platform.OS === 'ios') {
    return (
      <GlassSurface
        isInteractive
        forceDark={forceDark ? true : undefined}
        glassEffectStyle="regular"
        intensity={65}
        style={[styles.glassCircle, circleDims, style]}
      >
        <Pressable
          onPress={onPress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          style={({ pressed }) => [
            styles.hit,
            circleDims,
            { opacity: pressed ? 0.65 : 1 },
          ]}
        >
          <AppMenuIcon
            ios="xmark"
            android="close"
            size={iconSize}
            containerSize={iconSize + 2}
            weight="medium"
            color={iconColor}
          />
        </Pressable>
      </GlassSurface>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.fallbackCircle,
        circleDims,
        {
          backgroundColor: fallbackBg,
          borderColor: fallbackBorder,
          opacity: pressed ? 0.68 : 1,
        },
        style,
      ]}
    >
      <AppMenuIcon
        ios="xmark"
        android="close"
        size={iconSize}
        containerSize={iconSize + 2}
        weight="medium"
        color={iconColor}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glassCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  hit: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackCircle: {
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
