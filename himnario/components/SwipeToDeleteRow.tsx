/**
 * SwipeToDeleteRow — YouTube Music–style 120Hz bidirectional swipe-to-delete row.
 *
 * - Swipe LEFT or swipe RIGHT reveals a full-height red action panel (`#FF3B30`)
 *   with a white trash icon that scales up smoothly as you pull.
 * - Cross the full-swipe threshold (or flick quickly) -> slides off cleanly and calls `onDelete()`.
 * - Release past the reveal threshold -> snaps open to expose the tappable red trash button.
 * - Strict `.activeOffsetX([-14, 14]).failOffsetY([-10, 10])` keeps vertical scrolling 100% locked.
 */
import React, { useCallback, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
import * as Haptics from '../utils/haptics';
import AppMenuIcon from './AppMenuIcon';

const OPEN_OFFSET = 86;
const FULL_DELETE_THRESHOLD = 148;
const SNAP_SPRING = { damping: 24, stiffness: 280, mass: 0.9 };

export interface SwipeToDeleteRowProps {
  children: React.ReactNode;
  onDelete: () => void;
  rowBackgroundColor: string;
  accessibilityDeleteLabel?: string;
  borderRadius?: number;
  disabled?: boolean;
}

export default function SwipeToDeleteRow({
  children,
  onDelete,
  rowBackgroundColor,
  accessibilityDeleteLabel = 'Delete',
  borderRadius = 0,
  disabled = false,
}: SwipeToDeleteRowProps) {
  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);
  const crossedThreshold = useSharedValue(false);
  const rowWidth = useSharedValue(360);
  const deletingRef = useRef(false);

  const fireThresholdHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  }, []);

  const triggerDelete = useCallback(() => {
    if (deletingRef.current) return;
    deletingRef.current = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onDelete();
  }, [onDelete]);

  const handlePressDelete = useCallback(() => {
    const dir = translateX.value >= 0 ? 1 : -1;
    translateX.value = withTiming(dir * Math.max(rowWidth.value, 360), { duration: 170 }, (done) => {
      if (done) {
        runOnJS(triggerDelete)();
      }
    });
  }, [rowWidth, translateX, triggerDelete]);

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
          const maxDrag = Math.max(rowWidth.value * 0.85, 280);
          translateX.value = Math.max(-maxDrag, Math.min(maxDrag, next));

          const pastFull = Math.abs(translateX.value) >= FULL_DELETE_THRESHOLD;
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
          const absTx = Math.abs(tx);
          const fastDelete =
            (tx < -56 && vx < -720) || (tx > 56 && vx > 720);

          if (absTx >= FULL_DELETE_THRESHOLD || fastDelete) {
            const dir = tx >= 0 ? 1 : -1;
            translateX.value = withTiming(
              dir * Math.max(rowWidth.value, 360),
              { duration: 180 },
              (done) => {
                if (done) {
                  runOnJS(triggerDelete)();
                }
              },
            );
            return;
          }

          if (absTx >= 46) {
            const dir = tx >= 0 ? 1 : -1;
            translateX.value = withSpring(dir * OPEN_OFFSET, SNAP_SPRING);
          } else {
            translateX.value = withSpring(0, SNAP_SPRING);
          }
        }),
    [crossedThreshold, disabled, fireThresholdHaptic, rowWidth, startX, translateX, triggerDelete],
  );

  const foregroundStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  // Keep red underlay invisible when closed so zero red pixel peeks around rounded rows
  const leftActionStyle = useAnimatedStyle(() => ({
    opacity: translateX.value > 1 ? 1 : 0,
  }));

  const rightActionStyle = useAnimatedStyle(() => ({
    opacity: translateX.value < -1 ? 1 : 0,
  }));

  const leftIconStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(
          translateX.value,
          [0, OPEN_OFFSET, FULL_DELETE_THRESHOLD],
          [0.65, 1, 1.18],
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
          [0.65, 1, 1.18],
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
      {/* Revealed when swiping RIGHT */}
      <Reanimated.View style={[styles.actionBackdrop, styles.leftBackdrop, leftActionStyle]}>
        <Pressable
          onPress={handlePressDelete}
          accessibilityRole="button"
          accessibilityLabel={accessibilityDeleteLabel}
          style={styles.actionHitLeft}
        >
          <Reanimated.View style={leftIconStyle}>
            <AppMenuIcon
              ios="trash"
              android="delete-outline"
              size={22}
              containerSize={28}
              weight="medium"
              color="#FFFFFF"
            />
          </Reanimated.View>
        </Pressable>
      </Reanimated.View>

      {/* Revealed when swiping LEFT */}
      <Reanimated.View style={[styles.actionBackdrop, styles.rightBackdrop, rightActionStyle]}>
        <Pressable
          onPress={handlePressDelete}
          accessibilityRole="button"
          accessibilityLabel={accessibilityDeleteLabel}
          style={styles.actionHitRight}
        >
          <Reanimated.View style={rightIconStyle}>
            <AppMenuIcon
              ios="trash"
              android="delete-outline"
              size={22}
              containerSize={28}
              weight="medium"
              color="#FFFFFF"
            />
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
    backgroundColor: '#FF3B30',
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
  foreground: {
    width: '100%',
  },
});
