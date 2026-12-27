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
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import * as Haptics from '../utils/haptics';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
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
  /** Optional swipe-down dismiss handler for inline modal snackbars. */
  onDismiss?: () => void;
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
  onDismiss,
  action,
}: ToastCapsuleProps) {
  const { isDarkMode } = useTheme();
  const { reduceMotion } = useAccessibilityPrefs();
  const hasAction = Boolean(action);
  const swipeEnabled = Boolean(onDismiss);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  // Smooth bottom countdown hairline for Undo / action snackbars (drains 100% -> 0%)
  const progress = useSharedValue(1);
  // Swipe-down-to-dismiss gesture state (only active when `onDismiss` is supplied)
  const translateY = useSharedValue(0);
  const dragOpacity = useSharedValue(1);
  const isDismissed = useSharedValue(false);

  useEffect(() => {
    cancelAnimation(translateY);
    cancelAnimation(dragOpacity);
    translateY.value = 0;
    dragOpacity.value = 1;
    isDismissed.value = false;
  }, [dragOpacity, isDismissed, toastKey, translateY]);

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

  const triggerDismissHaptic = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const notifyDismiss = useCallback(() => {
    onDismissRef.current?.();
  }, []);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(swipeEnabled)
        .activeOffsetY([-12, 6])
        .failOffsetX([-24, 24])
        .onUpdate((e) => {
          'worklet';
          if (isDismissed.value) return;
          if (e.translationY > 0) {
            translateY.value = e.translationY;
            dragOpacity.value = interpolate(
              e.translationY,
              [0, 90],
              [1, 0.2],
              Extrapolation.CLAMP,
            );
          } else {
            translateY.value = e.translationY * 0.22;
            dragOpacity.value = 1;
          }
        })
        .onEnd((e) => {
          'worklet';
          if (isDismissed.value) return;
          if (e.translationY > 26 || e.velocityY > 380) {
            isDismissed.value = true;
            runOnJS(triggerDismissHaptic)();
            if (reduceMotion) {
              dragOpacity.value = 0;
              runOnJS(notifyDismiss)();
            } else {
              dragOpacity.value = withTiming(0, {
                duration: 150,
                easing: Easing.out(Easing.cubic),
              });
              translateY.value = withTiming(
                110,
                { duration: 150, easing: Easing.out(Easing.cubic) },
                (finished) => {
                  if (finished) {
                    runOnJS(notifyDismiss)();
                  }
                },
              );
            }
          } else {
            translateY.value = withSpring(0, {
              damping: 24,
              stiffness: 360,
              mass: 0.7,
            });
            dragOpacity.value = withTiming(1, { duration: 140 });
          }
        })
        .onFinalize(() => {
          'worklet';
          if (!isDismissed.value && translateY.value !== 0) {
            translateY.value = withSpring(0, {
              damping: 24,
              stiffness: 360,
              mass: 0.7,
            });
            dragOpacity.value = withTiming(1, { duration: 140 });
          }
        }),
    [
      dragOpacity,
      isDismissed,
      notifyDismiss,
      reduceMotion,
      swipeEnabled,
      translateY,
      triggerDismissHaptic,
    ],
  );

  const swipeAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: dragOpacity.value,
  }));

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0, Math.min(100, progress.value * 100))}%`,
  }));

  // Inverted high-contrast palette (Warm White + Sacred Ink on Dark Mode;
  // Apple Charcoal + Pure White/Sacred Ink CTA on Light Mode — zero muddy pink)
  const cardBg = isDarkMode ? '#F8F5F0' : '#1C1C1E';
  const cardBorder = isDarkMode
    ? 'rgba(255,255,255,0.82)'
    : 'rgba(255,255,255,0.10)';
  const primaryInk = isDarkMode ? '#141212' : '#FFFFFF';
  const secondaryInk = isDarkMode ? '#5A5550' : 'rgba(235,235,245,0.72)';

  const actionInk = isDarkMode ? '#FFFFFF' : '#6E1619';
  const actionBg = isDarkMode ? '#6E1619' : '#FFFFFF';
  const actionPressedBg = isDarkMode ? '#551013' : '#EDE6DC';

  const progressTrackColor = isDarkMode
    ? 'rgba(110,22,25,0.12)'
    : 'rgba(255,255,255,0.14)';
  const progressFillColor = isDarkMode ? '#6E1619' : 'rgba(255,255,255,0.86)';

  const defaultIconSpec =
    variant === 'error'
      ? {
          ios: 'exclamationmark.circle.fill' as const,
          android: 'error' as const,
          color: isDarkMode ? '#D70015' : '#FF453A',
        }
      : variant === 'undo'
        ? {
            ios: 'minus.circle.fill' as const,
            android: 'remove-circle' as const,
            color: isDarkMode ? '#D70015' : '#FF453A',
          }
        : variant === 'info'
          ? {
              ios: 'info.circle.fill' as const,
              android: 'info' as const,
              color: isDarkMode ? '#6E1619' : '#FFFFFF',
            }
          : {
              ios: 'checkmark.circle.fill' as const,
              android: 'check-circle' as const,
              color: isDarkMode ? '#248A3D' : '#30D158',
            };

  const resolvedIcon = {
    ios: iconOverride?.ios ?? defaultIconSpec.ios,
    android: iconOverride?.android ?? defaultIconSpec.android,
    color: iconOverride?.color ?? defaultIconSpec.color,
  };

  const card = (
    <Animated.View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      accessibilityActions={
        swipeEnabled ? [{ name: 'escape', label: 'Dismiss' }] : undefined
      }
      onAccessibilityAction={
        swipeEnabled
          ? (e) => {
              if (e.nativeEvent.actionName === 'escape') {
                notifyDismiss();
              }
            }
          : undefined
      }
      style={[
        styles.snackbar,
        {
          backgroundColor: cardBg,
          borderColor: cardBorder,
          paddingRight: hasAction ? 10 : 16,
          shadowOpacity: isDarkMode ? 0.44 : 0.24,
        },
        swipeEnabled ? swipeAnimStyle : undefined,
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
    </Animated.View>
  );

  return (
    <View
      style={[styles.outer, { paddingHorizontal: horizontalInset }]}
      pointerEvents="box-none"
    >
      {swipeEnabled ? (
        <GestureDetector gesture={panGesture}>{card}</GestureDetector>
      ) : (
        card
      )}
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
    paddingHorizontal: 15,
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
