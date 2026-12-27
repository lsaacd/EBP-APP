import { Gesture } from 'react-native-gesture-handler';
import {
  Easing,
  cancelAnimation,
  runOnJS,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { sheetDismissDurationMs, shouldCollapsePlayer } from './gestureMotion';

const DEFAULT_SPRING = {
  damping: 30,
  stiffness: 320,
  mass: 0.88,
  overshootClamping: true,
};

export const SHEET_OPEN_SPRING = DEFAULT_SPRING;

/**
 * Deterministic, zero-lag sheet dismissal callable from JS (`animateClose`, tap-outside, `✕`).
 * Uses a fast cubic-out `withTiming` with zero invisible spring tail so `<Modal>` unmounts
 * immediately once the sheet exits the viewport.
 */
export function dismissSheetFromJS(
  progress: SharedValue<number>,
  onFinishDismiss: () => void,
  options?: { travel?: number; velocityY?: number; reduceMotion?: boolean },
) {
  cancelAnimation(progress);
  const duration = options?.reduceMotion
    ? 0
    : sheetDismissDurationMs(progress.value, options?.travel ?? 360, options?.velocityY ?? 0);
  if (duration <= 0) {
    progress.value = 1;
    onFinishDismiss();
    return;
  }
  progress.value = withTiming(
    1,
    { duration, easing: Easing.out(Easing.cubic) },
    (finished) => {
      'worklet';
      if (finished) runOnJS(onFinishDismiss)();
    },
  );
}

export interface SheetBackdropGestureOptions {
  progress: SharedValue<number>;
  dragOrigin: SharedValue<number>;
  travel: number;
  /** Called when a quick tap lands on the dimmed backdrop. */
  onTapClose: () => void;
  /** Called after a downward swipe finishes animating closed. */
  onFinishDismiss: () => void;
  /** Optional callback fired the instant a swipe commits to dismissing (e.g. disable backdrop hit-testing). */
  onCommitDismiss?: () => void;
  /** Optional custom handler when a swipe crosses the dismiss threshold (e.g. unsaved-draft prompt). */
  onInterceptDismiss?: (progressAtEnd: number) => void;
  /** Optional callback on drag start (e.g. clearing pending post-close navigation). */
  onDragStart?: () => void;
  /** Fraction of travel used as collapse span (default 0.45). */
  collapseRatio?: number;
  enabled?: boolean;
  /** Skip closing animation when Reduce Motion is enabled. */
  reduceMotion?: boolean;
  /** Optional stage rotation in degrees (0, 90, -90) when hosted inside a rotated iOS sideways modal. */
  rotation?: 0 | 90 | -90;
}

/**
 * Glorify-style sheet gesture:
 * - Dragging down anywhere on the dimmed backdrop or grabber pill tracks 1:1 and dismisses
 *   with zero bottom-settling delay (instant if dragged to bottom, velocity-matched cubic-out otherwise).
 * - Pulling up applies subtle damped elastic resistance and springs back on release.
 * - Quick tapping the dimmed backdrop closes immediately.
 */
export function buildSheetPanGesture({
  progress,
  dragOrigin,
  travel,
  onFinishDismiss,
  onCommitDismiss,
  onInterceptDismiss,
  onDragStart,
  collapseRatio = 0.45,
  enabled = true,
  reduceMotion = false,
  rotation = 0,
}: Omit<SheetBackdropGestureOptions, 'onTapClose'>) {
  const isRotated = rotation !== 0;
  const rotSign = rotation === -90 ? 1 : -1;
  const base = Gesture.Pan().enabled(enabled).maxPointers(1);
  const axisConfigured = isRotated
    ? base.activeOffsetX([-8, 8]).failOffsetY([-24, 24])
    : base.activeOffsetY([-8, 8]).failOffsetX([-24, 24]);

  return axisConfigured
    .onStart(() => {
      cancelAnimation(progress);
      dragOrigin.value = progress.value;
      if (onDragStart) runOnJS(onDragStart)();
    })
    .onUpdate((event) => {
      const localTy = isRotated ? event.translationX * rotSign : event.translationY;
      const raw = dragOrigin.value + localTy / travel;
      if (raw < 0) {
        progress.value = Math.max(-0.045, raw * 0.16);
      } else {
        progress.value = Math.min(1, raw);
      }
    })
    .onEnd((event, success) => {
      const localVy = isRotated ? event.velocityX * rotSign : event.velocityY;
      const collapse =
        success &&
        progress.value > 0 &&
        shouldCollapsePlayer(
          progress.value * travel,
          localVy,
          travel * collapseRatio,
        );
      if (collapse && onInterceptDismiss) {
        runOnJS(onInterceptDismiss)(progress.value);
        return;
      }
      if (collapse) {
        if (onCommitDismiss) runOnJS(onCommitDismiss)();
        const duration = reduceMotion
          ? 0
          : sheetDismissDurationMs(progress.value, travel, localVy);
        if (duration <= 0) {
          progress.value = 1;
          runOnJS(onFinishDismiss)();
          return;
        }
        progress.value = withTiming(
          1,
          { duration, easing: Easing.out(Easing.cubic) },
          (finished) => {
            if (finished) runOnJS(onFinishDismiss)();
          },
        );
        return;
      }
      progress.value = withSpring(0, { ...DEFAULT_SPRING, velocity: localVy / travel });
    });
}

export function buildSheetBackdropGesture(options: SheetBackdropGestureOptions) {
  const pan = buildSheetPanGesture(options);
  const tap = Gesture.Tap()
    .enabled(options.enabled ?? true)
    .maxDistance(10)
    .onEnd((_, success) => {
      if (success) runOnJS(options.onTapClose)();
    });
  return Gesture.Exclusive(pan, tap);
}
