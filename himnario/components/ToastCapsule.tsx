/**
 * ToastCapsule — Sleek iOS 26/27 Liquid Glass capsule notification modeled after
 * Oyelo's native SwiftUI `undoBar` (`.glassEffect(.regular, in: Capsule())`).
 *
 * Design principles:
 * - True Apple Liquid Glass `Capsule()` (`minHeight: 50`, `borderRadius: 25`)
 *   matching the floating `MiniPlayer` capsule edge-to-edge so stacked notices
 *   feel like one cohesive native surface.
 * - Theme-harmonious palette (no harsh inverted black slab on cream):
 *   • Light Mode (Sacred Ink): translucent Liquid Glass with `#1C1C18` text,
 *     borderless bold `#6E1619` burgundy action CTA, and subtle `xmark` dismiss.
 *   • Dark Mode: translucent dark Liquid Glass with `#FFFFFF` text, borderless
 *     bold `#FFFFFF` action CTA, and subtle `xmark` dismiss — matching Oyelo.
 * - Action/Undo toasts stay ultra-clean (no noisy colored circle badge or bottom
 *   progress bar); plain status toasts show a refined minimal SF Symbol glyph.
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
import { useLanguage } from '../context/LanguageContext';
import { fonts } from '../theme/theme';
import * as Haptics from '../utils/haptics';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import AppMenuIcon from './AppMenuIcon';
import GlassSurface from './GlassSurface';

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
  /** Kept for caller compatibility; Oyelo-style Liquid Glass capsules omit countdown bars. */
  durationMs?: number;
  toastKey?: number;
  iconOverride?: ToastCapsuleIconOverride;
  /** Horizontal margin around the capsule (defaults to 20 on iOS to align flush with MiniPlayer). */
  horizontalInset?: number;
  /** Dismiss callback wired to the subtle trailing `×` button (and optional swipe gesture). */
  onDismiss?: () => void;
  /** Enable local downward pan-to-dismiss gesture (leave false inside `sonner-native`). */
  swipeToDismiss?: boolean;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export default function ToastCapsule({
  variant,
  message,
  description,
  toastKey = 0,
  iconOverride,
  horizontalInset = Platform.OS === 'ios' ? 16 : 12,
  onDismiss,
  swipeToDismiss = false,
  action,
}: ToastCapsuleProps) {
  const { isDarkMode } = useTheme();
  const { t } = useLanguage();
  const { reduceMotion } = useAccessibilityPrefs();
  const isIOS = Platform.OS === 'ios';
  const hasAction = Boolean(action);
  const showDismiss = Boolean(onDismiss);
  const swipeEnabled = Boolean(onDismiss && swipeToDismiss);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  // Optional swipe-down-to-dismiss gesture state for standalone inline capsules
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

  const triggerDismissHaptic = useCallback(() => {
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const notifyDismiss = useCallback(() => {
    onDismissRef.current?.();
  }, []);

  const handleDismissPress = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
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

  // Theme-harmonious Sacred Ink + Oyelo Liquid Glass ink tokens
  const primaryInk = isDarkMode ? '#FFFFFF' : '#1C1C18';
  const secondaryInk = isDarkMode
    ? 'rgba(255,255,255,0.60)'
    : 'rgba(28,28,24,0.54)';
  const actionInk = isDarkMode ? '#FFFFFF' : '#6E1619';
  const dismissInk = isDarkMode
    ? 'rgba(255,255,255,0.68)'
    : 'rgba(28,28,24,0.48)';
  const fallbackTonalBg = isDarkMode ? '#222120' : '#FAF6EE';
  const fallbackBorder = isDarkMode
    ? 'rgba(255,255,255,0.14)'
    : 'rgba(110,22,25,0.12)';

  // Minimalist leading glyph: omitted on Undo/action toasts to match Oyelo's
  // pure `Moved to Archive    Undo  ×` silhouette; subtle on plain status toasts.
  const leadingIcon = useMemo(() => {
    if (iconOverride) {
      return {
        ios: iconOverride.ios,
        android: iconOverride.android,
        color: iconOverride.color ?? (isDarkMode ? '#FDF9F2' : '#6E1619'),
        size: 19,
      };
    }
    if (hasAction) return null;
    if (variant === 'error') {
      return {
        ios: 'exclamationmark.circle.fill' as const,
        android: 'error' as const,
        color: isDarkMode ? '#FF6961' : '#C62828',
        size: 19,
      };
    }
    if (variant === 'info') {
      return {
        ios: 'info.circle' as const,
        android: 'info' as const,
        color: secondaryInk,
        size: 18,
      };
    }
    if (variant === 'success') {
      return {
        ios: 'checkmark' as const,
        android: 'check' as const,
        color: isDarkMode ? '#FFFFFF' : '#6E1619',
        size: 17,
      };
    }
    return null;
  }, [hasAction, iconOverride, isDarkMode, secondaryInk, variant]);

  const trimmedDescription = description?.trim();

  const card = (
    <Animated.View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      accessibilityActions={
        showDismiss ? [{ name: 'escape', label: t.close }] : undefined
      }
      onAccessibilityAction={
        showDismiss
          ? (e) => {
              if (e.nativeEvent.actionName === 'escape') {
                notifyDismiss();
              }
            }
          : undefined
      }
      style={[
        styles.capsuleWrap,
        isIOS && {
          shadowOpacity: isDarkMode ? 0.24 : 0.11,
        },
        swipeEnabled ? swipeAnimStyle : undefined,
      ]}
    >
      <GlassSurface
        glassEffectStyle="regular"
        intensity={62}
        tonalColor={fallbackTonalBg}
        style={[
          styles.capsule,
          !isIOS && { borderColor: fallbackBorder },
          {
            paddingLeft: leadingIcon ? 17 : 21,
            paddingRight: showDismiss ? 12 : hasAction ? 18 : 21,
          },
        ]}
      >
        <View style={styles.row}>
          {leadingIcon ? (
            <View style={styles.iconWrap}>
              <AppMenuIcon
                ios={leadingIcon.ios}
                android={leadingIcon.android}
                size={leadingIcon.size}
                containerSize={22}
                weight="semibold"
                color={leadingIcon.color}
              />
            </View>
          ) : null}

          <View style={styles.textWrap}>
            <Text
              numberOfLines={hasAction ? 1 : 2}
              ellipsizeMode="tail"
              style={[styles.messageText, { color: primaryInk }]}
            >
              {message}
              {trimmedDescription ? (
                <Text style={[styles.descriptionInline, { color: secondaryInk }]}>
                  {` · ${trimmedDescription}`}
                </Text>
              ) : null}
            </Text>
          </View>

          {action || showDismiss ? (
            <View style={styles.trailingGroup}>
              {action ? (
                <Pressable
                  onPress={action.onPress}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    pressed && styles.pressedControl,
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

              {showDismiss ? (
                <Pressable
                  onPress={handleDismissPress}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t.close}
                  style={({ pressed }) => [
                    styles.dismissBtn,
                    pressed && styles.pressedControl,
                  ]}
                >
                  <AppMenuIcon
                    ios="xmark"
                    android="close"
                    size={14.5}
                    containerSize={18}
                    weight="semibold"
                    color={dismissInk}
                  />
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
      </GlassSurface>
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
  capsuleWrap: {
    width: '100%',
    maxWidth: 520,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      },
      android: {
        elevation: 6,
      },
    }),
  },
  capsule: {
    width: '100%',
    minHeight: 58,
    borderRadius: 29,
    borderCurve: 'continuous',
    paddingVertical: 12,
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  messageText: {
    ...fonts.sansMedium,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  descriptionInline: {
    ...fonts.sansRegular,
    fontSize: 15.5,
    lineHeight: 21,
    letterSpacing: -0.15,
  },
  trailingGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  actionBtn: {
    minHeight: 36,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    ...fonts.sansBold,
    fontSize: 16,
    letterSpacing: -0.15,
  },
  dismissBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedControl: {
    opacity: 0.52,
    transform: [{ scale: 0.96 }],
  },
});
