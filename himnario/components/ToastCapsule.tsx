/**
 * ToastCapsule — High-contrast, full-width rounded snackbar card shared across
 * the entire app (global `sonner-native` host, modal sheets, and Church editor).
 *
 * Design principles:
 * - Full-width rounded rectangle (`borderRadius: 16`, `minHeight: 58`) — never a
 *   tiny low-contrast pill — inspired by Gmail, Outlook, and YouTube Music on iOS.
 * - Inverted surface contrast so every pop-up stands out immediately:
 *   • Dark Mode: luminous warm hymnal-ivory card (`#F5F1EA`) with deep ink text
 *     and Sacred Ink (`#7D191D`) bold Undo CTA.
 *   • Light Mode: deep charcoal-espresso card (`#1C191A`) with crisp white text
 *     and luminous warm rose-cream (`#FAD1D3`) bold Undo CTA.
 * - Smooth Reanimated bottom countdown hairline whenever an Undo action is shown.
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

export type ToastCapsuleVariant = 'success' | 'info' | 'error' | 'undo';

export interface ToastCapsuleIconOverride {
  ios: React.ComponentProps<typeof AppMenuIcon>['ios'];
  android: React.ComponentProps<typeof AppMenuIcon>['android'];
  color?: string;
}

export interface ToastCapsuleProps {
  variant: ToastCapsuleVariant;
  message: string;
  description?: string;
  durationMs?: number;
  toastKey?: number;
  iconOverride?: ToastCapsuleIconOverride;
  /** Horizontal margin around the card (defaults to 14; set 0 if parent already pads). */
  horizontalInset?: number;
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
  iconOverride,
  horizontalInset = 14,
  action,
}: ToastCapsuleProps) {
  const { isDarkMode } = useTheme();
  const hasAction = Boolean(action);

  // Smooth bottom countdown hairline for Undo / action snackbars (drains 100% -> 0%)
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

  // Inverted high-contrast palette (Warm Ivory on Dark Mode, Deep Espresso on Light Mode)
  const cardBg = isDarkMode ? '#F5F1EA' : '#1C191A';
  const cardBorder = isDarkMode
    ? 'rgba(255,255,255,0.72)'
    : 'rgba(255,255,255,0.14)';
  const primaryInk = isDarkMode ? '#171312' : '#FFFFFF';
  const secondaryInk = isDarkMode ? '#5E544D' : 'rgba(255,255,255,0.74)';

  const actionInk = isDarkMode ? '#7D191D' : '#FAD1D3';
  const actionBg = isDarkMode
    ? 'rgba(125,25,29,0.09)'
    : 'rgba(250,209,211,0.14)';
  const actionPressedBg = isDarkMode
    ? 'rgba(125,25,29,0.18)'
    : 'rgba(250,209,211,0.25)';

  const progressTrackColor = isDarkMode
    ? 'rgba(125,25,29,0.12)'
    : 'rgba(255,255,255,0.14)';
  const progressFillColor = isDarkMode ? '#7D191D' : '#F4B8BA';

  const defaultIconSpec =
    variant === 'error'
      ? {
          ios: 'exclamationmark.circle.fill' as const,
          android: 'error' as const,
          color: isDarkMode ? '#C62828' : '#FB7185',
        }
      : variant === 'undo'
        ? {
            ios: 'minus.circle.fill' as const,
            android: 'remove-circle' as const,
            color: isDarkMode ? '#B8282E' : '#F87171',
          }
        : variant === 'info'
          ? {
              ios: 'info.circle.fill' as const,
              android: 'info' as const,
              color: isDarkMode ? '#7D191D' : '#F4B8BA',
            }
          : {
              ios: 'checkmark.circle.fill' as const,
              android: 'check-circle' as const,
              color: isDarkMode ? '#1D8A4E' : '#4ADE80',
            };

  const resolvedIcon = {
    ios: iconOverride?.ios ?? defaultIconSpec.ios,
    android: iconOverride?.android ?? defaultIconSpec.android,
    color: iconOverride?.color ?? defaultIconSpec.color,
  };

  return (
    <View
      style={[styles.outer, { paddingHorizontal: horizontalInset }]}
      pointerEvents="box-none"
    >
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.snackbar,
          {
            backgroundColor: cardBg,
            borderColor: cardBorder,
            paddingRight: hasAction ? 10 : 16,
            shadowOpacity: isDarkMode ? 0.44 : 0.24,
          },
        ]}
      >
        <View style={styles.row}>
          <View style={styles.iconWrap}>
            <AppMenuIcon
              ios={resolvedIcon.ios}
              android={resolvedIcon.android}
              size={21}
              containerSize={24}
              weight="semibold"
              color={resolvedIcon.color}
            />
          </View>

          <View style={styles.textCol}>
            <Text
              numberOfLines={description ? 1 : 2}
              ellipsizeMode="tail"
              style={[
                styles.messageText,
                { color: primaryInk },
              ]}
            >
              {message}
            </Text>
            {description ? (
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[styles.descriptionText, { color: secondaryInk }]}
              >
                {description}
              </Text>
            ) : null}
          </View>

          {action ? (
            <Pressable
              onPress={action.onPress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              style={({ pressed }) => [
                styles.actionBtn,
                {
                  backgroundColor: pressed ? actionPressedBg : actionBg,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                },
              ]}
            >
              <Text
                style={[styles.actionLabel, { color: actionInk }]}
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    alignItems: 'center',
  },
  snackbar: {
    width: '100%',
    maxWidth: 540,
    minHeight: 58,
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingLeft: 16,
    paddingVertical: 12,
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowRadius: 18,
        shadowOffset: { width: 0, height: 8 },
      },
      android: {
        elevation: 10,
      },
    }),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textCol: {
    flex: 1,
    gap: 1,
    justifyContent: 'center',
  },
  messageText: {
    ...fonts.sansSemiBold,
    fontSize: 15.5,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  descriptionText: {
    ...fonts.sansRegular,
    fontSize: 13.5,
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  actionBtn: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  actionLabel: {
    ...fonts.sansBold,
    fontSize: 15,
    letterSpacing: -0.15,
  },
  progressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
  },
  progressFill: {
    height: '100%',
  },
});
