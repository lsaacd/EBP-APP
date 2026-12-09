/**
 * BrightnessPillBar — Apple Control Center–style vertical brightness pillar.
 *
 * - Sleek, tall 52pt-wide continuous rounded pillar stretching the full height beside Live Preview, Tamaño & Interlineado.
 * - Responds immediately on tap or vertical drag (drag up = brighter, drag down = dimmer).
 * - 120Hz Reanimated fill rising from the bottom with auto-contrasting sun icon & bold tabular %.
 * - Fires subtle haptic ticks at every 10% mark and endpoints.
 * - Full VoiceOver adjustable action support (`increment` / `decrement` in 5% steps).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { fonts } from '../theme/theme';
import * as Haptics from '../utils/haptics';
import AppMenuIcon from './AppMenuIcon';

const PILLAR_WIDTH = 52;
const MIN_FILL_HEIGHT = 40;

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
  const [pillarHeight, setPillarHeight] = useState(0);
  const trackHeight = useSharedValue(0);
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

  // Sync external updates (e.g. Restablecer) smoothly when not dragging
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

  // Vertical Control Center drag: top (y = 0) is 100%, bottom (y = h) is min (8%).
  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .minDistance(0)
        .maxPointers(1)
        .onBegin((event) => {
          'worklet';
          const h = trackHeight.get();
          if (h <= 0) return;
          runOnJS(setDraggingState)(true);
          const travel = Math.max(1, h - MIN_FILL_HEIGHT);
          const fromBottom = h - event.y;
          const nextRatio = Math.min(1, Math.max(0, (fromBottom - MIN_FILL_HEIGHT / 2) / travel));
          ratio.set(nextRatio);
          const nextPct = Math.round(min + nextRatio * (max - min));
          lastEmittedPct.set(nextPct);
          runOnJS(emitBrightness)(nextPct, true);
        })
        .onUpdate((event) => {
          'worklet';
          const h = trackHeight.get();
          if (h <= 0) return;
          const travel = Math.max(1, h - MIN_FILL_HEIGHT);
          const fromBottom = h - event.y;
          const nextRatio = Math.min(1, Math.max(0, (fromBottom - MIN_FILL_HEIGHT / 2) / travel));
          ratio.set(nextRatio);
          const nextPct = Math.round(min + nextRatio * (max - min));
          if (nextPct !== lastEmittedPct.get()) {
            lastEmittedPct.set(nextPct);
            runOnJS(emitBrightness)(nextPct, false);
          }
        })
        .onFinalize(() => {
          'worklet';
          runOnJS(setDraggingState)(false);
        }),
    [emitBrightness, lastEmittedPct, max, min, ratio, setDraggingState, trackHeight],
  );

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const h = e.nativeEvent.layout.height;
      if (h <= 0) return;
      trackHeight.set(h);
      setPillarHeight((prev) => (Math.abs(prev - h) < 1 ? prev : h));
    },
    [trackHeight],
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
    const h = trackHeight.get();
    if (h <= 0) return { height: MIN_FILL_HEIGHT };
    const fillH = MIN_FILL_HEIGHT + ratio.get() * Math.max(0, h - MIN_FILL_HEIGHT);
    return { height: fillH };
  });

  // Top percentage label switches to fillIconColor once the luminous fill rises over it (>76%)
  const pctOnFill = value >= 76;

  return (
    <GestureDetector gesture={panGesture}>
      <View
        style={[
          styles.pillar,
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
        {pillarHeight > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.fill,
              { backgroundColor: fillColor },
              fillAnimStyle,
            ]}
          />
        ) : null}

        <View pointerEvents="none" style={styles.overlay}>
          <Text
            style={[
              styles.pctLabel,
              { color: pctOnFill ? fillIconColor : trackIconColor },
            ]}
            numberOfLines={1}
          >
            {`${Math.round(value)}%`}
          </Text>

          <View style={styles.sunWrap}>
            <AppMenuIcon
              ios="sun.max.fill"
              android="brightness-high"
              color={fillIconColor}
              size={20}
              containerSize={21}
              weight="semibold"
            />
          </View>
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  pillar: {
    width: PILLAR_WIDTH,
    flex: 1,
    minHeight: 196,
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 10,
  },
  pctLabel: {
    ...fonts.sansBold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.2,
  },
  sunWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
