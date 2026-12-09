/**
 * ToastCapsule — Sleek, auto-sized iOS 26/27 Liquid Glass status capsule
 * inspired by FrameKit's `StatusToastView` & Deargrain's Dynamic Island HUD.
 *
 * - Never stretches edge-to-edge across the screen; sizes tightly to its text.
 * - Uses native `GlassSurface` (respecting iOS Reduce Transparency automatically).
 * - Supports an optional inline pill action (e.g. `Deshacer / Undo`) on the same row.
 */
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import AppMenuIcon from './AppMenuIcon';
import GlassSurface from './GlassSurface';

export type ToastCapsuleVariant = 'success' | 'info' | 'error';

export interface ToastCapsuleProps {
  variant: ToastCapsuleVariant;
  message: string;
  description?: string;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export default function ToastCapsule({
  variant,
  message,
  description,
  action,
}: ToastCapsuleProps) {
  const { theme, isDarkMode } = useTheme();
  const isIOS = Platform.OS === 'ios';

  const iconName =
    variant === 'error'
      ? { ios: 'exclamationmark.circle.fill' as const, android: 'error' as const, color: '#E5484D' }
      : variant === 'info'
        ? {
            ios: 'info.circle.fill' as const,
            android: 'info' as const,
            color: isDarkMode ? '#FDF9F2' : theme.primary,
          }
        : { ios: 'checkmark.circle.fill' as const, android: 'check-circle' as const, color: '#30A46C' };

  const borderColor = isDarkMode ? 'rgba(255,255,255,0.16)' : 'rgba(23,18,17,0.10)';
  const fallbackBg = isDarkMode ? 'rgba(28,28,30,0.92)' : 'rgba(255,253,249,0.96)';
  const actionBg = isDarkMode ? 'rgba(255,255,255,0.15)' : 'rgba(110,22,25,0.11)';
  const actionText = isDarkMode ? '#FFFFFF' : theme.primary;

  return (
    <View style={styles.outer} pointerEvents="box-none">
      <GlassSurface
        glassEffectStyle="regular"
        isInteractive={Boolean(action)}
        intensity={78}
        tonalColor={isIOS ? undefined : fallbackBg}
        style={[
          styles.capsule,
          {
            borderColor,
            backgroundColor: isIOS ? undefined : fallbackBg,
          },
        ]}
      >
        <View style={styles.iconWrap}>
          <AppMenuIcon
            ios={iconName.ios}
            android={iconName.android}
            size={17}
            containerSize={18}
            color={iconName.color}
          />
        </View>

        <View style={styles.textWrap}>
          <Text
            numberOfLines={1}
            style={[styles.title, { color: theme.onSurface }]}
          >
            {message}
          </Text>
          {description ? (
            <Text
              numberOfLines={1}
              style={[styles.desc, { color: theme.onSurfaceVariant }]}
            >
              {description}
            </Text>
          ) : null}
        </View>

        {action ? (
          <Pressable
            onPress={action.onPress}
            hitSlop={6}
            style={({ pressed }) => [
              styles.actionBtn,
              { backgroundColor: actionBg, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={[styles.actionLabel, { color: actionText }]} numberOfLines={1}>
              {action.label}
            </Text>
          </Pressable>
        ) : null}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    maxWidth: 330,
    gap: 8,
    paddingLeft: 12,
    paddingRight: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOpacity: 0.16,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
      },
      android: {
        elevation: 6,
      },
    }),
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flexShrink: 1,
    gap: 1,
  },
  title: {
    ...fonts.sansSemiBold,
    fontSize: 13.5,
    lineHeight: 17,
    letterSpacing: -0.15,
  },
  desc: {
    ...fonts.sansRegular,
    fontSize: 11.5,
    lineHeight: 14,
  },
  actionBtn: {
    marginLeft: 4,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  actionLabel: {
    ...fonts.sansBold,
    fontSize: 12.5,
    letterSpacing: -0.1,
  },
});
