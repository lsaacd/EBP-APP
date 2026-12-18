/**
 * ToastCapsule — Bottom-anchored iOS 26 Liquid Glass snackbar / status bar
 * modeled on Apple iOS 26 floating glass bars, YouTube Music bottom undo snackbars,
 * and Emil Kowalski's Sonner conventions.
 *
 * - Action / Undo mode: full-width floating rounded bar sitting cleanly above the
 *   tab bar (or MiniPlayer), with contextual icon, single-line message, bold pill
 *   Undo button (`↩ Deshacer`), and a smooth Reanimated bottom countdown hairline.
 * - Status-only mode: compact centered Liquid Glass capsule at the bottom so it
 *   never covers top headers or segmented controls.
 */
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import AppMenuIcon from './AppMenuIcon';
import GlassSurface from './GlassSurface';

export type ToastCapsuleVariant = 'success' | 'info' | 'error' | 'undo';

export interface ToastCapsuleProps {
  variant: ToastCapsuleVariant;
  message: string;
  description?: string;
  durationMs?: number;
  toastKey?: number;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export default function ToastCapsule({
  variant,
  message,
  description,
  durationMs,
  toastKey = 0,
  action,
}: ToastCapsuleProps) {
  const { theme, isDarkMode } = useTheme();
  const isIOS = Platform.OS === 'ios';
  const hasAction = Boolean(action);

  // Smooth countdown hairline for Undo / action snackbars (drains 100% -> 0%)
  const progress = useSharedValue(1);

  useEffect(() => {
    if (!hasAction || !durationMs || durationMs <= 0) return;
    cancelAnimation(progress);
    progress.value = 1;
    progress.value = withTiming(0, {
      duration: durationMs,
      easing: Easing.linear,
    });
    return () => {
      cancelAnimation(progress);
    };
  }, [durationMs, hasAction, progress, toastKey]);

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0, Math.min(100, progress.value * 100))}%`,
  }));

  const iconSpec =
    variant === 'error'
      ? {
          ios: 'exclamationmark.circle.fill' as const,
          android: 'error' as const,
          color: '#E5484D',
        }
      : variant === 'undo'
        ? {
            ios: 'trash' as const,
            android: 'delete-outline' as const,
            color: isDarkMode ? 'rgba(235,235,245,0.68)' : '#6C645E',
          }
        : variant === 'info'
          ? {
              ios: 'info.circle.fill' as const,
              android: 'info' as const,
              color: isDarkMode ? '#FDF9F2' : theme.primary,
            }
          : {
              ios: 'checkmark.circle.fill' as const,
              android: 'check-circle' as const,
              color: '#30A46C',
            };

  const borderColor = isDarkMode
    ? 'rgba(255,255,255,0.16)'
    : 'rgba(23,18,17,0.09)';
  const fallbackBg = isDarkMode
    ? 'rgba(28,28,32,0.95)'
    : 'rgba(255,253,249,0.97)';
  const actionPillBg = isDarkMode ? '#FDF9F2' : theme.primary;
  const actionPillInk = isDarkMode ? '#141211' : '#FFFFFF';
  const progressTrackColor = isDarkMode
    ? 'rgba(255,255,255,0.08)'
    : 'rgba(110,22,25,0.09)';
  const progressFillColor = isDarkMode ? 'rgba(253,249,242,0.88)' : theme.primary;

  return (
    <View style={styles.outer} pointerEvents="box-none">
      <GlassSurface
        glassEffectStyle="regular"
        isInteractive={hasAction}
        intensity={82}
        tonalColor={isIOS ? undefined : fallbackBg}
        style={[
          hasAction ? styles.actionBar : styles.statusPill,
          {
            borderColor,
            backgroundColor: isIOS ? undefined : fallbackBg,
          },
        ]}
      >
        <View style={styles.row}>
          <View style={styles.iconWrap}>
            <AppMenuIcon
              ios={iconSpec.ios}
              android={iconSpec.android}
              size={variant === 'undo' ? 16 : 17}
              containerSize={20}
              weight="medium"
              color={iconSpec.color}
            />
          </View>

          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[
              styles.messageText,
              hasAction && styles.messageTextFlex,
              { color: theme.onSurface },
            ]}
          >
            {message}
            {description ? (
              <Text style={[styles.inlineDesc, { color: theme.onSurfaceVariant }]}>
                {` · ${description}`}
              </Text>
            ) : null}
          </Text>

          {action ? (
            <Pressable
              onPress={action.onPress}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              style={({ pressed }) => [
                styles.actionPill,
                {
                  backgroundColor: actionPillBg,
                  opacity: pressed ? 0.8 : 1,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                },
              ]}
            >
              <AppMenuIcon
                ios="arrow.uturn.backward"
                android="undo"
                size={12.5}
                containerSize={14}
                weight="bold"
                color={actionPillInk}
              />
              <Text
                style={[styles.actionPillLabel, { color: actionPillInk }]}
                numberOfLines={1}
              >
                {action.label}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {hasAction && durationMs && durationMs > 0 ? (
          <View
            pointerEvents="none"
            style={[styles.progressTrack, { backgroundColor: progressTrackColor }]}
          >
            <Animated.View
              style={[
                styles.progressFill,
                { backgroundColor: progressFillColor },
                progressBarStyle,
              ]}
            />
          </View>
        ) : null}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  actionBar: {
    width: '100%',
    maxWidth: 460,
    minHeight: 54,
    borderRadius: 27,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingLeft: 16,
    paddingRight: 10,
    paddingVertical: 9,
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOpacity: 0.16,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      },
      android: {
        elevation: 8,
      },
    }),
  },
  statusPill: {
    alignSelf: 'center',
    maxWidth: 360,
    minHeight: 44,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingLeft: 14,
    paddingRight: 18,
    paddingVertical: 10,
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOpacity: 0.14,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 5 },
      },
      android: {
        elevation: 6,
      },
    }),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageText: {
    ...fonts.sansSemiBold,
    fontSize: 14.5,
    lineHeight: 19,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  messageTextFlex: {
    flex: 1,
  },
  inlineDesc: {
    ...fonts.sansRegular,
    fontSize: 14,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 999,
    flexShrink: 0,
  },
  actionPillLabel: {
    ...fonts.sansBold,
    fontSize: 13.5,
    letterSpacing: -0.15,
  },
  progressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 2.5,
  },
  progressFill: {
    height: '100%',
  },
});
