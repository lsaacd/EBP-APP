/**
 * DialRuler — Tactile magnifying tick-ruler control inspired by Apple Camera / Deargrain.
 *
 * - Horizontal snapping scroll strip seated inside a soft recessed continuous capsule.
 * - Marks near the center needle smoothly magnify (Gaussian bell curve) and brighten
 *   on the 120Hz UI thread, while edge marks dissolve cleanly to 0% opacity with zero
 *   hard rectangular clipping on transparent Liquid Glass.
 * - Velocity-throttled haptics: crisp rigid impact on whole-stop marks, light selection
 *   tick on minor steps.
 * - Two-way synced: external button/preset/reset changes glide the ruler to match.
 * - Full VoiceOver adjustable action support (`increment` / `decrement`).
 */
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import * as Haptics from '../utils/haptics';

const TICK_SPACING = 11;
const RULER_HEIGHT = 38;
const HAPTIC_THROTTLE_MS = 18;

export interface DialRulerProps {
  value: number;
  min: number;
  max: number;
  step: number;
  /** Interval for taller "whole stop" marks (e.g. every 4px or 0.20x). */
  majorStep: number;
  onChange: (nextValue: number) => void;
  accentColor: string;
  tickColor: string;
  /** Soft recessed pill fill behind the dial track. */
  trackBackgroundColor: string;
  /** Subtle hairline outline around the recessed pill track. */
  trackBorderColor: string;
  accessibilityLabel: string;
  accessibilityValueText: string;
  reduceMotion?: boolean;
}

interface DialTickProps {
  index: number;
  isMajor: boolean;
  scrollX: SharedValue<number>;
  halfWidth: SharedValue<number>;
  tickColor: string;
}

const DialTick = memo(function DialTick({
  index,
  isMajor,
  scrollX,
  halfWidth,
  tickColor,
}: DialTickProps) {
  const tickCenter = index * TICK_SPACING;
  const baseHeight = isMajor ? 14 : 8;

  const animStyle = useAnimatedStyle(() => {
    const half = Math.max(halfWidth.value, 56);
    const dist = Math.min(Math.abs(tickCenter - scrollX.value) / half, 1);
    // Smoothly dissolves to 0% before the capsule edges so ticks never hard-clip on glass.
    const edgeFade = Math.max(0, 1 - Math.pow(dist / 0.94, 2.2));
    const focus = Math.exp(-Math.pow(dist / 0.25, 2));
    const scaleY = 0.85 + 0.55 * focus;
    const scaleX = 1 + 0.28 * focus;
    const opacity = edgeFade * ((isMajor ? 0.42 : 0.28) + 0.58 * focus);

    return {
      opacity,
      transform: [{ scaleX }, { scaleY }],
    };
  }, [isMajor, tickCenter]);

  return (
    <View style={styles.tickSlot}>
      <Animated.View
        style={[
          styles.tickBar,
          {
            height: baseHeight,
            width: isMajor ? 2 : 1.5,
            backgroundColor: tickColor,
          },
          animStyle,
        ]}
      />
    </View>
  );
});

function snapToStep(raw: number, min: number, max: number, step: number): number {
  const decimals = step < 1 ? Math.max(0, Math.ceil(-Math.log10(step))) : 0;
  const snapped = min + Math.round((raw - min) / step) * step;
  const clamped = Math.min(max, Math.max(min, snapped));
  return decimals > 0 ? Number(clamped.toFixed(decimals)) : Math.round(clamped);
}

export default function DialRuler({
  value,
  min,
  max,
  step,
  majorStep,
  onChange,
  accentColor,
  tickColor,
  trackBackgroundColor,
  trackBorderColor,
  accessibilityLabel,
  accessibilityValueText,
  reduceMotion = false,
}: DialRulerProps) {
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const [rulerWidth, setRulerWidth] = useState(0);
  const halfWidth = useSharedValue(110);

  const count = useMemo(() => {
    if (step <= 0 || max <= min) return 1;
    return Math.round((max - min) / step) + 1;
  }, [max, min, step]);

  const ticks = useMemo(() => {
    const eps = step * 0.05;
    const list: { index: number; isMajor: boolean }[] = [];
    for (let i = 0; i < count; i++) {
      const val = min + i * step;
      const mod = Math.abs(val % majorStep);
      const isMajor =
        i === 0 ||
        i === count - 1 ||
        mod < eps ||
        Math.abs(mod - majorStep) < eps;
      list.push({ index: i, isMajor });
    }
    return list;
  }, [count, majorStep, min, step]);

  const currentIndex = useMemo(() => {
    if (step <= 0) return 0;
    return Math.min(count - 1, Math.max(0, Math.round((value - min) / step)));
  }, [count, min, step, value]);

  const scrollX = useSharedValue(currentIndex * TICK_SPACING);
  const isInteracting = useSharedValue(false);
  const lastEmittedIndex = useSharedValue(currentIndex);
  const isInteractingRef = useRef(false);
  const hasPositionedRef = useRef(false);
  const lastHapticTimeRef = useRef(0);
  const onChangeRef = useRef(onChange);
  const majorFlagsRef = useRef<boolean[]>([]);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    majorFlagsRef.current = ticks.map((t) => t.isMajor);
  }, [ticks]);

  const triggerStepFeedback = useCallback(
    (idx: number) => {
      const clampedIdx = Math.min(count - 1, Math.max(0, idx));
      const nextVal = snapToStep(min + clampedIdx * step, min, max, step);

      if (Platform.OS === 'ios') {
        const now = Date.now();
        if (now - lastHapticTimeRef.current >= HAPTIC_THROTTLE_MS) {
          lastHapticTimeRef.current = now;
          const isMajor = Boolean(majorFlagsRef.current[clampedIdx]);
          if (isMajor) {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid).catch(() => {});
          } else {
            void Haptics.selectionAsync().catch(() => {});
          }
        }
      }

      onChangeRef.current(nextVal);
    },
    [count, max, min, step],
  );

  const markInteracting = useCallback((active: boolean) => {
    isInteractingRef.current = active;
  }, []);

  const scrollHandler = useAnimatedScrollHandler({
    onBeginDrag: () => {
      isInteracting.value = true;
      runOnJS(markInteracting)(true);
    },
    onScroll: (event) => {
      const x = event.contentOffset.x;
      scrollX.value = x;
      if (!isInteracting.value) return;
      const rawIdx = Math.round(x / TICK_SPACING);
      const clampedIdx = Math.min(count - 1, Math.max(0, rawIdx));
      if (clampedIdx !== lastEmittedIndex.value) {
        lastEmittedIndex.value = clampedIdx;
        runOnJS(triggerStepFeedback)(clampedIdx);
      }
    },
    onEndDrag: (event) => {
      const vx = Math.abs(event.velocity?.x ?? 0);
      if (vx < 0.05) {
        isInteracting.value = false;
        runOnJS(markInteracting)(false);
      }
    },
    onMomentumEnd: (event) => {
      const rawIdx = Math.round(event.contentOffset.x / TICK_SPACING);
      const clampedIdx = Math.min(count - 1, Math.max(0, rawIdx));
      if (clampedIdx !== lastEmittedIndex.value) {
        lastEmittedIndex.value = clampedIdx;
        runOnJS(triggerStepFeedback)(clampedIdx);
      }
      isInteracting.value = false;
      runOnJS(markInteracting)(false);
    },
  });

  // Sync scroll offset whenever layout initializes or external buttons/presets change `value`.
  useEffect(() => {
    if (rulerWidth <= 0) return;
    const targetX = currentIndex * TICK_SPACING;
    if (!hasPositionedRef.current) {
      hasPositionedRef.current = true;
      lastEmittedIndex.set(currentIndex);
      scrollX.set(targetX);
      scrollRef.current?.scrollTo({ x: targetX, y: 0, animated: false });
      return;
    }
    if (isInteractingRef.current) return;
    if (lastEmittedIndex.value !== currentIndex) {
      lastEmittedIndex.set(currentIndex);
      scrollX.set(targetX);
      scrollRef.current?.scrollTo({ x: targetX, y: 0, animated: !reduceMotion });
    }
  }, [currentIndex, lastEmittedIndex, reduceMotion, rulerWidth, scrollRef, scrollX]);

  useEffect(() => {
    hasPositionedRef.current = false;
  }, [min, max, step]);

  const handleLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const w = e.nativeEvent.layout.width;
      if (w <= 0) return;
      halfWidth.set(w / 2);
      setRulerWidth((prev) => (Math.abs(prev - w) < 1 ? prev : w));
    },
    [halfWidth],
  );

  const handleAccessibilityAction = useCallback(
    (event: AccessibilityActionEvent) => {
      const delta =
        event.nativeEvent.actionName === 'increment'
          ? 1
          : event.nativeEvent.actionName === 'decrement'
            ? -1
            : 0;
      if (!delta) return;
      const nextIdx = Math.min(count - 1, Math.max(0, currentIndex + delta));
      if (nextIdx === currentIndex) return;
      triggerStepFeedback(nextIdx);
    },
    [count, currentIndex, triggerStepFeedback],
  );

  const sidePadding = rulerWidth > 0 ? Math.max(0, (rulerWidth - TICK_SPACING) / 2) : 0;

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: trackBackgroundColor,
          borderColor: trackBorderColor,
        },
      ]}
      onLayout={handleLayout}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: accessibilityValueText }}
      accessibilityActions={[
        { name: 'increment' },
        { name: 'decrement' },
      ]}
      onAccessibilityAction={handleAccessibilityAction}
    >
      {rulerWidth > 0 ? (
        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          directionalLockEnabled
          alwaysBounceHorizontal
          alwaysBounceVertical={false}
          bounces
          bouncesZoom={false}
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          automaticallyAdjustsScrollIndicatorInsets={false}
          overScrollMode="never"
          decelerationRate="fast"
          snapToInterval={TICK_SPACING}
          snapToAlignment="start"
          scrollEventThrottle={16}
          onScroll={scrollHandler}
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: sidePadding },
          ]}
        >
          {ticks.map((tick) => (
            <DialTick
              key={tick.index}
              index={tick.index}
              isMajor={tick.isMajor}
              scrollX={scrollX}
              halfWidth={halfWidth}
              tickColor={tickColor}
            />
          ))}
        </Animated.ScrollView>
      ) : null}

      {/* Fixed center indicator needle + top dot pointer */}
      <View pointerEvents="none" style={styles.needleWrap}>
        <View style={[styles.needleDot, { backgroundColor: accentColor }]} />
        <View style={[styles.needle, { backgroundColor: accentColor }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    height: RULER_HEIGHT,
    borderRadius: RULER_HEIGHT / 2,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  scrollView: {
    width: '100%',
    height: RULER_HEIGHT,
  },
  scrollContent: {
    alignItems: 'center',
    height: RULER_HEIGHT,
  },
  tickSlot: {
    width: TICK_SPACING,
    height: RULER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tickBar: {
    borderRadius: 999,
  },
  needleWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  needleDot: {
    position: 'absolute',
    top: 2.5,
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
  },
  needle: {
    width: 2.5,
    height: 19,
    borderRadius: 999,
  },
});
