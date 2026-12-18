/**
 * SwipeToDeleteRow — 120Hz iOS-standard asymmetric swipe action row.
 *
 * - Swipe LEFT (trailing): reveals destructive red action (`#FF3B30`) with white trash icon.
 *   Cross the full-swipe threshold (or flick quickly) -> slides off cleanly and calls `onDelete()`.
 * - Swipe RIGHT (leading, optional `leadingAction`): reveals a distinct positive quick action
 *   (e.g., Add to Playlist, Toggle Favorite, or Play Playlist) with its own color, icon & label.
 *   Cross the full-swipe threshold (or tap the open action) -> fires `leadingAction.onPress()`
 *   with haptic feedback and springs smoothly back into place (never deletes the row!).
 * - Strict `.activeOffsetX([-14, 14]).failOffsetY([-10, 10])` keeps vertical scrolling 100% locked.
 */
import React, { useCallback, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Reanimated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { fonts } from '../theme/theme';
import * as Haptics from '../utils/haptics';
import AppMenuIcon from './AppMenuIcon';

const OPEN_OFFSET = 88;
const FULL_DELETE_THRESHOLD = 148;
const FULL_LEADING_THRESHOLD = 122;
const SNAP_SPRING = { damping: 24, stiffness: 280, mass: 0.9 };

export interface SwipeLeadingAction {
  label: string;
  iosIcon: React.ComponentProps<typeof AppMenuIcon>['ios'];
  androidIcon: React.ComponentProps<typeof AppMenuIcon>['android'];
  color: string;
  onPress: () => void;
}

export interface SwipeToDeleteRowProps {
  children: React.ReactNode;
  onDelete: () => void;
  rowBackgroundColor: string;
  accessibilityDeleteLabel?: string;
  deleteShortLabel?: string;
  leadingAction?: SwipeLeadingAction;
  borderRadius?: number;
  disabled?: boolean;
}

export default function SwipeToDeleteRow({
  children,
  onDelete,
  rowBackgroundColor,
  accessibilityDeleteLabel = 'Delete',
  deleteShortLabel,
  leadingAction,
  borderRadius = 0,
  disabled = false,
}: SwipeToDeleteRowProps) {
  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);
  const crossedThreshold = useSharedValue(false);
  const rowWidth = useSharedValue(360);
  const deletingRef = useRef(false);
  const hasLeading = Boolean(leadingAction);

  const fireThresholdHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, []);

  const triggerDelete = useCallback(() => {
    if (deletingRef.current) return;
    deletingRef.current = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onDelete();
  }, [onDelete]);

  const triggerLeading = useCallback(() => {
    if (!leadingAction) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    leadingAction.onPress();
  }, [leadingAction]);

  const handlePressDelete = useCallback(() => {
    translateX.value = withTiming(-Math.max(rowWidth.value, 360), { duration: 170 }, (done) => {
      if (done) {
        runOnJS(triggerDelete)();
      }
    });
  }, [rowWidth, translateX, triggerDelete]);

  const handlePressLeading = useCallback(() => {
    translateX.value = withSpring(0, SNAP_SPRING);
    triggerLeading();
  }, [translateX, triggerLeading]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!disabled)
        .activeOffsetX([-14, 14])
        .failOffsetY([-10, 10])
        .onStart(() => {
          startX.value = translateX.value;
          crossedThreshold.value = false;
        })
        .onUpdate((event) => {
          const next = startX.value + event.translationX;
          const maxLeftDrag = Math.max(rowWidth.value * 0.85, 280);
          const maxRightDrag = hasLeading ? Math.min(rowWidth.value * 0.52, 184) : 0;
          translateX.value = Math.max(-maxLeftDrag, Math.min(maxRightDrag, next));

          const tx = translateX.value;
          const pastFull =
            tx <= -FULL_DELETE_THRESHOLD ||
            (hasLeading && tx >= FULL_LEADING_THRESHOLD);
          if (pastFull && !crossedThreshold.value) {
            crossedThreshold.value = true;
            runOnJS(fireThresholdHaptic)();
          } else if (!pastFull && crossedThreshold.value) {
            crossedThreshold.value = false;
          }
        })
        .onEnd((event) => {
          const tx = translateX.value;
          const vx = event.velocityX;

          // Trailing (left swipe) -> destructive delete
          if (tx < 0) {
            const fastDelete = tx < -56 && vx < -720;
            if (tx <= -FULL_DELETE_THRESHOLD || fastDelete) {
              translateX.value = withTiming(
                -Math.max(rowWidth.value, 360),
                { duration: 180 },
                (done) => {
                  if (done) {
                    runOnJS(triggerDelete)();
                  }
                },
              );
              return;
            }
            if (tx <= -46) {
              translateX.value = withSpring(-OPEN_OFFSET, SNAP_SPRING);
            } else {
              translateX.value = withSpring(0, SNAP_SPRING);
            }
            return;
          }

          // Leading (right swipe) -> positive quick action (springs cleanly back!)
          if (hasLeading && tx > 0) {
            const fastLeading = tx > 54 && vx > 680;
            if (tx >= FULL_LEADING_THRESHOLD || fastLeading) {
              translateX.value = withSpring(0, SNAP_SPRING);
              runOnJS(triggerLeading)();
              return;
            }
            if (tx >= 46) {
              translateX.value = withSpring(OPEN_OFFSET, SNAP_SPRING);
            } else {
              translateX.value = withSpring(0, SNAP_SPRING);
            }
            return;
          }

          translateX.value = withSpring(0, SNAP_SPRING);
        }),
    [
      crossedThreshold,
      disabled,
      fireThresholdHaptic,
      hasLeading,
      rowWidth,
      startX,
      translateX,
      triggerDelete,
      triggerLeading,
    ],
  );

  const foregroundStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  // Keep underlays invisible when closed so zero colored pixel peeks around rounded rows
  const leftActionStyle = useAnimatedStyle(() => ({
    opacity: hasLeading && translateX.value > 1 ? 1 : 0,
  }));

  const rightActionStyle = useAnimatedStyle(() => ({
    opacity: translateX.value < -1 ? 1 : 0,
  }));

  const leftIconStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(
          translateX.value,
          [0, OPEN_OFFSET, FULL_LEADING_THRESHOLD],
          [0.68, 1, 1.16],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  const rightIconStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(
          -translateX.value,
          [0, OPEN_OFFSET, FULL_DELETE_THRESHOLD],
          [0.68, 1, 1.18],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  return (
    <View
      style={[
        styles.container,
        borderRadius > 0 && { borderRadius, overflow: 'hidden' },
      ]}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0) rowWidth.value = w;
      }}
    >
      {/* Revealed when swiping RIGHT (positive quick action) */}
      {leadingAction ? (
        <Reanimated.View
          style={[
            styles.actionBackdrop,
            styles.leftBackdrop,
            { backgroundColor: leadingAction.color },
            leftActionStyle,
          ]}
        >
          <Pressable
            onPress={handlePressLeading}
            accessibilityRole="button"
            accessibilityLabel={leadingAction.label}
            style={styles.actionHitLeft}
          >
            <Reanimated.View style={[styles.actionInner, leftIconStyle]}>
              <AppMenuIcon
                ios={leadingAction.iosIcon}
                android={leadingAction.androidIcon}
                size={21}
                containerSize={24}
                weight="semibold"
                color="#FFFFFF"
              />
              <Text style={styles.actionLabel} numberOfLines={1}>
                {leadingAction.label}
              </Text>
            </Reanimated.View>
          </Pressable>
        </Reanimated.View>
      ) : null}

      {/* Revealed when swiping LEFT (destructive remove/delete) */}
      <Reanimated.View
        style={[
          styles.actionBackdrop,
          styles.rightBackdrop,
          { backgroundColor: '#FF3B30' },
          rightActionStyle,
        ]}
      >
        <Pressable
          onPress={handlePressDelete}
          accessibilityRole="button"
          accessibilityLabel={accessibilityDeleteLabel}
          style={styles.actionHitRight}
        >
          <Reanimated.View style={[styles.actionInner, rightIconStyle]}>
            <AppMenuIcon
              ios="trash"
              android="delete-outline"
              size={21}
              containerSize={24}
              weight="medium"
              color="#FFFFFF"
            />
            {deleteShortLabel ? (
              <Text style={styles.actionLabel} numberOfLines={1}>
                {deleteShortLabel}
              </Text>
            ) : null}
          </Reanimated.View>
        </Pressable>
      </Reanimated.View>

      <GestureDetector gesture={panGesture}>
        <Reanimated.View
          style={[
            styles.foreground,
            { backgroundColor: rowBackgroundColor },
            foregroundStyle,
          ]}
        >
          {children}
        </Reanimated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  actionBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  leftBackdrop: {
    alignItems: 'flex-start',
  },
  rightBackdrop: {
    alignItems: 'flex-end',
  },
  actionHitLeft: {
    width: OPEN_OFFSET,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionHitRight: {
    width: OPEN_OFFSET,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 6,
  },
  actionLabel: {
    ...fonts.sansSemiBold,
    fontSize: 11,
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  foreground: {
    width: '100%',
  },
});
