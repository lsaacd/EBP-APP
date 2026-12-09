/**
 * BrightnessPillBar — Apple Control Center / Apple Books style horizontal pill scroller.
 *
 * - Full-width 44pt continuous pill capsule that responds immediately on tap or left/right drag.
 * - 120Hz Reanimated fill bar with a pill-capped minimum width so even 8% stays crisp.
 * - Fires subtle haptic ticks at every 10% mark and endpoints.
 * - Full VoiceOver adjustable action support (`increment` / `decrement` in 5% steps).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { MaterialIcons } from '@expo/vector-icons';
import * as Haptics from '../utils/haptics';

const BAR_HEIGHT = 38;
const MIN_FILL_WIDTH = BAR_HEIGHT;

export interface BrightnessPillBarProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (nextPct: number) => void;
  fillColor: string;
  fillIconColor: string;
  trackColor: string;
  trackBorderColor: string;
  trackIconColor: string;
  accessibilityLabel: string;
  reduceMotion?: boolean;
}

export default function BrightnessPillBar({
  value,
  min = 8,
  max = 100,
  onChange,
  fillColor,
  fillIconColor,
  trackColor,
  trackBorderColor,
  trackIconColor,
  accessibilityLabel,
  reduceMotion = false,
}: BrightnessPillBarProps) {
  const [barWidth, setBarWidth] = useState(0);
  const trackWidth = useSharedValue(0);
  const ratio = useSharedValue(
    Math.min(1, Math.max(0, (value - min) / Math.max(1, max - min))),
  );
  const isDraggingRef = useRef(false);
  const lastEmittedPct = useSharedValue(Math.round(value));
  const lastHapticDecadeRef = useRef(Math.floor(value / 10));
  const onChangeRef = useRef(onChange);

  const setDraggingState = useCallback((active: boolean) => {
    isDraggingRef.current = active;
  }, []);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Sync external updates (e.g. Auto reset) smoothly when not dragging
  useEffect(() => {
    if (isDraggingRef.current) return;
    const nextRatio = Math.min(1, Math.max(0, (value - min) / Math.max(1, max - min)));
    lastEmittedPct.set(Math.round(value));
    ratio.set(reduceMotion ? nextRatio : withTiming(nextRatio, { duration: 160 }));
  }, [lastEmittedPct, max, min, ratio, reduceMotion, value]);

  const emitBrightness = useCallback(
    (pct: number, isStart: boolean) => {
      const clamped = Math.min(max, Math.max(min, Math.round(pct)));
      if (Platform.OS === 'ios') {
        const decade = Math.floor(clamped / 10);
        if (isStart) {
          lastHapticDecadeRef.current = decade;
          void Haptics.selectionAsync().catch(() => {});
        } else if (clamped === min || clamped === max) {
          if (decade !== lastHapticDecadeRef.current) {
            lastHapticDecadeRef.current = decade;
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid).catch(() => {});
          }
        } else if (decade !== lastHapticDecadeRef.current) {
          lastHapticDecadeRef.current = decade;
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        }
      }
      onChangeRef.current(clamped);
    },
    [max, min],
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .maxPointers(1)
        .onBegin((event) => {
          const w = trackWidth.value;
          if (w <= 0) return;
          runOnJS(setDraggingState)(true);
          const travel = Math.max(1, w - MIN_FILL_WIDTH);
          const nextRatio = Math.min(1, Math.max(0, (event.x - MIN_FILL_WIDTH / 2) / travel));
          ratio.value = nextRatio;
          const nextPct = Math.round(min + nextRatio * (max - min));
          lastEmittedPct.value = nextPct;
          runOnJS(emitBrightness)(nextPct, true);
        })
        .onUpdate((event) => {
          const w = trackWidth.value;
          if (w <= 0) return;
          const travel = Math.max(1, w - MIN_FILL_WIDTH);
          const nextRatio = Math.min(1, Math.max(0, (event.x - MIN_FILL_WIDTH / 2) / travel));
          ratio.value = nextRatio;
          const nextPct = Math.round(min + nextRatio * (max - min));
          if (nextPct !== lastEmittedPct.value) {
            lastEmittedPct.value = nextPct;
            runOnJS(emitBrightness)(nextPct, false);
          }
        })
        .onFinalize(() => {
          runOnJS(setDraggingState)(false);
        }),
    [emitBrightness, lastEmittedPct, max, min, ratio, setDraggingState, trackWidth],
  );

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const w = e.nativeEvent.layout.width;
      if (w <= 0) return;
      trackWidth.set(w);
      setBarWidth((prev) => (Math.abs(prev - w) < 1 ? prev : w));
    },
    [trackWidth],
  );

  const handleAccessibilityAction = useCallback(
    (event: AccessibilityActionEvent) => {
      const delta =
        event.nativeEvent.actionName === 'increment'
          ? 5
          : event.nativeEvent.actionName === 'decrement'
            ? -5
            : 0;
      if (!delta) return;
      emitBrightness(value + delta, true);
    },
    [emitBrightness, value],
  );

  const fillAnimStyle = useAnimatedStyle(() => {
    const w = trackWidth.value;
    if (w <= 0) return { width: MIN_FILL_WIDTH };
    const fillW = MIN_FILL_WIDTH + ratio.value * Math.max(0, w - MIN_FILL_WIDTH);
    return { width: fillW };
  });

  // High icon sits on the right end: switches to fillIconColor once the fill covers it (>86%)
  const highIconOnFill = value >= 86;

  return (
    <GestureDetector gesture={panGesture}>
      <View
        style={[
          styles.track,
          {
            backgroundColor: trackColor,
            borderColor: trackBorderColor,
          },
        ]}
        onLayout={handleLayout}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: `${Math.round(value)}%` }}
        accessibilityActions={[
          { name: 'increment' },
          { name: 'decrement' },
        ]}
        onAccessibilityAction={handleAccessibilityAction}
      >
        {barWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.fill,
              { backgroundColor: fillColor },
              fillAnimStyle,
            ]}
          />
        ) : null}

        {/* Left low-sun icon always sits inside the luminous fill cap */}
        <View pointerEvents="none" style={styles.iconsOverlay}>
          <View style={styles.iconCap}>
            <MaterialIcons name="brightness-low" size={17} color={fillIconColor} />
          </View>
          <View style={styles.iconCap}>
            <MaterialIcons
              name="brightness-high"
              size={18}
              color={highIconOnFill ? fillIconColor : trackIconColor}
            />
          </View>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: BAR_HEIGHT / 2,
    borderCurve: 'continuous',
  },
  iconsOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: BAR_HEIGHT,
  },
  iconCap: {
    width: BAR_HEIGHT,
    height: BAR_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
