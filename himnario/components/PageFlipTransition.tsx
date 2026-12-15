/**
 * PageFlipTransition — 120fps Physical 3-Layer Paper-Curl Engine for Hymn Navigation.
 *
 * Mirrors the companion website's Turn.js / Heyzine fold-bisector paper-curl engine
 * (`docs/js/page-flip.js` + `docs/css/reading-player.css`) natively on the UI thread
 * with react-native-reanimated v4 + react-native-gesture-handler v2:
 *   - Zero static book spine or left grey gradient bar at rest (pure serene reading canvas).
 *   - Layer 1: Revealed incoming hymn underlay + seam-locked cast shadow + dynamic turn-only spine shadow.
 *   - Layer 2: Diagonal fold-clipped active foreground page (stationary pixels, preserves ScrollView scroll offset).
 *   - Layer 3: Dark flipped-page underside drop shadow + curled reverse-paper leaf with mirrored ink bleed-through
 *              and crease-locked 3D cylindrical specular highlight.
 *   - Supports top-corner, sleek angled mid-side, and bottom-corner swipe gestures as well as
 *     imperative `< prev` / `next >` parabolic button turns (`ref.current?.turn(dir)`).
 */
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useAccessibilityPrefs } from '../utils/useAccessibilityPrefs';
import {
  INITIAL_HANDOFF_STATE,
  advanceCoverPainted,
  beginHandoff,
  cancelHandoff,
  finishUnmask,
  handlePageKeyCommitted,
  type HandoffState,
} from '../utils/pageFlipHandoff';

export type FlipDirection = 'left' | 'right';

export interface PageFlipTransitionHandle {
  /** Trigger a snappy physical parabolic paper-curl turn programmatically (`'right'` = next, `'left'` = prev). */
  turn: (dir: FlipDirection, opts?: { duration?: number }) => boolean;
  /** Cancel an in-flight programmatic curl immediately (enables fast desktop-speed rapid arrow tapping). */
  cancel: () => void;
}

export type PageFlipTransitionProps = {
  /** Unique key for the current page — resets curl cleanly when the hymn route commits */
  pageKey: string;
  /** Direction of the last transition (optional; curl direction is driven directly by gesture/turn) */
  direction?: FlipDirection;
  /** Called when a swipe or programmatic turn finishes curling across the page */
  onSwipeFlip?: (direction: FlipDirection) => void;
  /** Whether swipe gestures are enabled */
  gestureEnabled?: boolean;
  /** Whether there is a previous page to flip to */
  hasPrev?: boolean;
  /** Whether there is a next page to flip to */
  hasNext?: boolean;
  /** The current interactive page content */
  children: React.ReactNode;
  /** Render function for the previous page preview (unfolds from the left spine during left-to-right curl, Apple Books style) */
  renderPrevPage?: () => React.ReactNode;
  /** Render function for the next page preview (revealed underneath during right-to-left curl) */
  renderNextPage?: () => React.ReactNode;
  /** Optional lightweight preview of the current page for subtle mirrored ink bleed-through on the curled back flap */
  renderCurrentBack?: () => React.ReactNode;
  /** Optional lightweight preview of the previous page for subtle mirrored ink bleed-through during inverted left-to-right unfold */
  renderPrevBack?: () => React.ReactNode;
  /** Theme mode — drives warm cream vs obsidian underside paper & shadow intensities */
  isDarkMode: boolean;
  /** Solid opaque paper color for Layer 1 underlays and Layer 2 foreground page (prevents text bleed-through) */
  pageBackgroundColor?: string;
};

interface FoldGeometry {
  active: number;
  dir: number; // 1 = next (curling right edge leftward), -1 = prev (curling left edge rightward)
  isTop: number; // 1 = top corner, 0 = bottom corner
  liftOp: number;
  spineOp: number;
  clipTx: number;
  clipTy: number;
  clipDeg: number;
  frontTx: number;
  frontTy: number;
  frontDeg: number;
  fwrapTx: number;
  fwrapTy: number;
  fwrapDeg: number;
  fpageTx: number;
  fpageTy: number;
  fpageDeg: number;
  shadeTx: number;
  shadeTy: number;
  shadeDeg: number;
}

const REST_GEOMETRY: FoldGeometry = {
  active: 0,
  dir: 1,
  isTop: 0,
  liftOp: 0,
  spineOp: 0,
  clipTx: 0,
  clipTy: 0,
  clipDeg: 0,
  frontTx: 0,
  frontTy: 0,
  frontDeg: 0,
  fwrapTx: 0,
  fwrapTy: 0,
  fwrapDeg: 0,
  fpageTx: 0,
  fpageTy: 0,
  fpageDeg: 0,
  shadeTx: 0,
  shadeTy: 0,
  shadeDeg: 0,
};

/**
 * Converts a CSS transform `translate(tx, ty) rotate(deg)` around local pivot `(ox, oy)`
 * into an algebraically identical React Native center-pivot `(w/2, h/2)` translation + rotation.
 */
function toCenterPivot(
  tx: number,
  ty: number,
  deg: number,
  ox: number,
  oy: number,
  w: number,
  h: number,
): { tx: number; ty: number; deg: number } {
  'worklet';
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = ox - w * 0.5;
  const dy = oy - h * 0.5;
  return {
    tx: tx + dx - (dx * cos - dy * sin),
    ty: ty + dy - (dx * sin + dy * cos),
    deg,
  };
}

/** Two-pass Heyzine w() two-circle spine-hinge physical paper radius constraint. */
function clampToSpineWorklet(
  px: number,
  py: number,
  isLeft: boolean,
  isTop: boolean,
  W: number,
  H: number,
): { x: number; y: number } {
  'worklet';
  const isRight = !isLeft;
  const cornerY = isTop ? 0 : H;
  const spineX = isRight ? 0 : W;
  const diag = Math.hypot(W, H);

  let x = px;
  let y = py;
  for (let pass = 0; pass < 2; pass += 1) {
    // Hinge 1: same-edge spine corner (radius W)
    const dx1 = x - spineX;
    const dy1 = y - cornerY;
    const d1 = Math.hypot(dx1, dy1);
    if (d1 > W && d1 > 0.001) {
      x = spineX + (dx1 * W) / d1;
      y = cornerY + (dy1 * W) / d1;
    }
    // Hinge 2: opposite spine corner (radius hypot(W, H))
    const oppY = H - cornerY;
    const dx2 = x - spineX;
    const dy2 = y - oppY;
    const d2 = Math.hypot(dx2, dy2);
    if (d2 > diag && d2 > 0.001) {
      x = spineX + (dx2 * diag) / d2;
      y = oppY + (dy2 * diag) / d2;
    }
  }
  x = isRight ? Math.min(W - 1, x) : Math.max(1, x);
  return { x, y };
}

const INITIAL_WIN = Dimensions.get('window');

const PageFlipTransition = forwardRef<PageFlipTransitionHandle, PageFlipTransitionProps>(
  function PageFlipTransition(
    {
      pageKey,
      onSwipeFlip,
      gestureEnabled = true,
      hasPrev = false,
      hasNext = false,
      children,
      renderPrevPage,
      renderNextPage,
      renderCurrentBack,
      renderPrevBack,
      isDarkMode,
      pageBackgroundColor,
    },
    ref,
  ) {
    const { reduceMotion } = useAccessibilityPrefs();
    const svReduceMotion = useSharedValue(reduceMotion ? 1 : 0);
    useEffect(() => {
      svReduceMotion.value = reduceMotion ? 1 : 0;
    }, [reduceMotion, svReduceMotion]);

    const [dims, setDims] = useState(() => {
      const w = Math.max(320, Math.round(INITIAL_WIN.width));
      const h = Math.max(320, Math.round(INITIAL_WIN.height));
      return { w, h, x: Math.ceil(Math.hypot(w, h)) + 8 };
    });

    const svW = useSharedValue(dims.w);
    const svH = useSharedValue(dims.h);
    const svX = useSharedValue(dims.x);

    // Curl state shared values (driven 100% on UI thread)
    const svActive = useSharedValue(0); // 0 = rest, 1 = dragging or animating
    const svAnimating = useSharedValue(0); // 1 = settling/completing animation locked
    const svDir = useSharedValue(1); // 1 = next (right-to-left), -1 = prev (left-to-right)
    const svIsTop = useSharedValue(0); // 1 = top corner, 0 = bottom corner
    const svMidSide = useSharedValue(0); // 1 = initiated in middle 50% vertical zone

    // Current peeled corner point (px, py)
    const svPx = useSharedValue(dims.w - 1);
    const svPy = useSharedValue(dims.h);

    // Parabolic release / programmatic turn interpolators
    const svUseArc = useSharedValue(0);
    const svAnimT = useSharedValue(0);
    const svFromX = useSharedValue(0);
    const svFromY = useSharedValue(0);
    const svToX = useSharedValue(0);
    const svToY = useSharedValue(0);
    const svArcLiftY = useSharedValue(0);

    const svHasPrev = useSharedValue(hasPrev ? 1 : 0);
    const svHasNext = useSharedValue(hasNext ? 1 : 0);
    useEffect(() => {
      svHasPrev.value = hasPrev ? 1 : 0;
      svHasNext.value = hasNext ? 1 : 0;
    }, [hasPrev, hasNext, svHasNext, svHasPrev]);

    const safetyResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const paintRaf1Ref = useRef<number | null>(null);
    const paintRaf2Ref = useRef<number | null>(null);
    const unmaskRaf1Ref = useRef<number | null>(null);
    const unmaskRaf2Ref = useRef<number | null>(null);
    const turnTokenRef = useRef(0);
    const pageKeyRef = useRef(pageKey);
    const onSwipeFlipRef = useRef(onSwipeFlip);
    const handoffRef = useRef<HandoffState>(INITIAL_HANDOFF_STATE);
    const [settledCover, setSettledCover] = useState<{
      seq: number;
      node: React.ReactNode;
    } | null>(null);
    const latestPrevNodeRef = useRef<React.ReactNode | null>(null);
    const latestNextNodeRef = useRef<React.ReactNode | null>(null);

    useLayoutEffect(() => {
      pageKeyRef.current = pageKey;
      onSwipeFlipRef.current = onSwipeFlip;
    }, [onSwipeFlip, pageKey]);

    const clearHandoffRafs = useCallback(() => {
      if (paintRaf1Ref.current !== null) {
        cancelAnimationFrame(paintRaf1Ref.current);
        paintRaf1Ref.current = null;
      }
      if (paintRaf2Ref.current !== null) {
        cancelAnimationFrame(paintRaf2Ref.current);
        paintRaf2Ref.current = null;
      }
      if (unmaskRaf1Ref.current !== null) {
        cancelAnimationFrame(unmaskRaf1Ref.current);
        unmaskRaf1Ref.current = null;
      }
      if (unmaskRaf2Ref.current !== null) {
        cancelAnimationFrame(unmaskRaf2Ref.current);
        unmaskRaf2Ref.current = null;
      }
    }, []);

    const clearSafetyTimer = useCallback(() => {
      if (safetyResetTimerRef.current) {
        clearTimeout(safetyResetTimerRef.current);
        safetyResetTimerRef.current = null;
      }
    }, []);

    const resetCurlSharedValues = useCallback(() => {
      cancelAnimation(svAnimT);
      svUseArc.set(0);
      svAnimT.set(0);
      svAnimating.set(0);
      svActive.set(0);
    }, [svActive, svAnimT, svAnimating, svUseArc]);

    const resetToRest = useCallback(() => {
      turnTokenRef.current += 1;
      clearSafetyTimer();
      resetCurlSharedValues();
    }, [clearSafetyTimer, resetCurlSharedValues]);

    const abortHandoffNow = useCallback(() => {
      clearSafetyTimer();
      clearHandoffRafs();
      handoffRef.current = cancelHandoff(handoffRef.current);
      setSettledCover(null);
    }, [clearHandoffRafs, clearSafetyTimer]);

    const scheduleUnmaskCover = useCallback(
      (seq: number) => {
        if (unmaskRaf1Ref.current !== null) cancelAnimationFrame(unmaskRaf1Ref.current);
        if (unmaskRaf2Ref.current !== null) cancelAnimationFrame(unmaskRaf2Ref.current);
        // Phase 3: Wait 2 painted frames after `pageKey` commits so the new `children`
        // (and ScrollView scroll-to-top) are 100% rendered underneath before unmasking.
        unmaskRaf1Ref.current = requestAnimationFrame(() => {
          unmaskRaf1Ref.current = null;
          unmaskRaf2Ref.current = requestAnimationFrame(() => {
            unmaskRaf2Ref.current = null;
            if (handoffRef.current.seq !== seq) return;
            clearSafetyTimer();
            handoffRef.current = finishUnmask(handoffRef.current, seq);
            setSettledCover(null);
          });
        });
      },
      [clearSafetyTimer],
    );

    // Phase 2: Once `settledCover` (`zIndex: 8`) commits and renders 2 frames on screen,
    // reset the hidden curl layers and ask the parent to swap `pageKey` behind the cover.
    useEffect(() => {
      if (!settledCover) return;
      const { seq } = settledCover;
      if (handoffRef.current.phase !== 'painting' || handoffRef.current.seq !== seq) {
        return;
      }
      if (paintRaf1Ref.current !== null) cancelAnimationFrame(paintRaf1Ref.current);
      if (paintRaf2Ref.current !== null) cancelAnimationFrame(paintRaf2Ref.current);

      paintRaf1Ref.current = requestAnimationFrame(() => {
        paintRaf1Ref.current = null;
        paintRaf2Ref.current = requestAnimationFrame(() => {
          paintRaf2Ref.current = null;
          const { next, shouldDispatchCommit } = advanceCoverPainted(handoffRef.current, seq);
          handoffRef.current = next;
          if (!shouldDispatchCommit || !next.dir) return;
          // 100% hidden behind the already-composited `zIndex: 8` cover:
          // reset curl layers to rest AND commit the new hymn in the parent.
          resetCurlSharedValues();
          onSwipeFlipRef.current?.(next.dir);
        });
      });
    }, [resetCurlSharedValues, settledCover]);

    // Phase 3: React to `pageKey` committing cleanly without unmasking prematurely.
    useLayoutEffect(() => {
      const { next, action } = handlePageKeyCommitted(handoffRef.current, pageKey);
      handoffRef.current = next;
      if (action === 'schedule_unmask') {
        resetToRest();
        scheduleUnmaskCover(next.seq);
      } else if (action === 'clear_now') {
        clearHandoffRafs();
        resetToRest();
        setSettledCover(null);
      } else {
        resetToRest();
      }
    }, [clearHandoffRafs, pageKey, resetToRest, scheduleUnmaskCover]);

    useEffect(
      () => () => {
        clearSafetyTimer();
        clearHandoffRafs();
      },
      [clearHandoffRafs, clearSafetyTimer],
    );

    const handleLayout = useCallback(
      (e: LayoutChangeEvent) => {
        const w = Math.max(240, Math.round(e.nativeEvent.layout.width));
        const h = Math.max(240, Math.round(e.nativeEvent.layout.height));
        if (w !== dims.w || h !== dims.h) {
          const x = Math.ceil(Math.hypot(w, h)) + 8;
          svW.value = w;
          svH.value = h;
          svX.value = x;
          setDims({ w, h, x });
        }
      },
      [dims.h, dims.w, svH, svW, svX],
    );

    const notifyFlipComplete = useCallback(
      (dir: FlipDirection, token?: number) => {
        if (typeof token === 'number' && token !== turnTokenRef.current) {
          return;
        }
        clearSafetyTimer();
        clearHandoffRafs();
        const handoffNode =
          dir === 'right' ? latestNextNodeRef.current : latestPrevNodeRef.current;

        // Fallback if no preview underlay exists (e.g. reduceMotion without previews)
        if (!handoffNode) {
          resetCurlSharedValues();
          onSwipeFlipRef.current?.(dir);
          return;
        }

        // Phase 1: KEEP `svActive = 1` & `svAnimT = 1` FROZEN on the UI thread while
        // painting the opaque `zIndex: 8` target cover FIRST. Never reset `svActive`
        // before the cover has composited (prevents 100% of old-hymn flashes!).
        const started = beginHandoff(handoffRef.current, dir, pageKeyRef.current);
        handoffRef.current = started;
        setSettledCover({ seq: started.seq, node: handoffNode });

        // Safety fallback in case parent declines to change `pageKey`
        safetyResetTimerRef.current = setTimeout(() => {
          if (handoffRef.current.seq !== started.seq) return;
          clearHandoffRafs();
          handoffRef.current = cancelHandoff(handoffRef.current);
          resetToRest();
          setSettledCover(null);
        }, 420);
      },
      [clearHandoffRafs, clearSafetyTimer, resetCurlSharedValues, resetToRest],
    );

    // Imperative programmatic page-curl turn (snappy & interruptible for rapid `< prev` / `next >` taps)
    useImperativeHandle(
      ref,
      () => ({
        cancel() {
          abortHandoffNow();
          resetToRest();
        },
        turn(dir: FlipDirection, opts?: { duration?: number }): boolean {
          const dirNum = dir === 'right' ? 1 : -1;
          if (dirNum > 0 && !hasNext) return false;
          if (dirNum < 0 && !hasPrev) return false;

          abortHandoffNow();
          clearSafetyTimer();
          cancelAnimation(svAnimT);
          const myToken = ++turnTokenRef.current;

          if (reduceMotion) {
            notifyFlipComplete(dir, myToken);
            return true;
          }

          const W = svW.value;
          const H = svH.value;
          // Physical left-spine book:
          // - Next (`dirNum > 0`): peel current page right -> left (`W - 44` -> `-W`).
          // - Prev (`dirNum < 0`): Apple Books inverted unfold of previous page left -> right (`-W + 52` -> `W - 1`).
          const startX = dirNum > 0 ? W - 44 : -W + 52;
          const startY = H - 22;
          const targetX = dirNum > 0 ? -W : W - 1;
          const targetY = H;
          const arcLift = dirNum > 0 ? -Math.min(140, H * 0.18) : -Math.min(120, H * 0.15);
          const duration = opts?.duration ?? 155;

          svDir.set(dirNum);
          svIsTop.set(0);
          svMidSide.set(0);
          svPx.set(startX);
          svPy.set(startY);
          svFromX.set(startX);
          svFromY.set(startY);
          svToX.set(targetX);
          svToY.set(targetY);
          svArcLiftY.set(arcLift);
          svAnimT.set(0);
          svUseArc.set(1);
          svAnimating.set(1);
          svActive.set(1);

          svAnimT.set(
            withTiming(
              1,
              { duration, easing: Easing.out(Easing.quad) },
              (finished) => {
                if (finished) {
                  runOnJS(notifyFlipComplete)(dir, myToken);
                }
              },
            ),
          );
          return true;
        },
      }),
      [
        abortHandoffNow,
        clearSafetyTimer,
        hasNext,
        hasPrev,
        notifyFlipComplete,
        reduceMotion,
        resetToRest,
        svActive,
        svAnimT,
        svAnimating,
        svArcLiftY,
        svDir,
        svFromX,
        svFromY,
        svH,
        svIsTop,
        svMidSide,
        svPx,
        svPy,
        svToX,
        svToY,
        svUseArc,
        svW,
      ],
    );

    // ── Interactive Pan Gesture (120fps UI-thread worklet, memoized so cover unmasking never cancels an active drag) ──
    const panGesture = useMemo(
      () =>
        Gesture.Pan()
          .enabled(gestureEnabled)
          .activeOffsetX([-14, 14])
          .failOffsetY([-18, 18])
          .onStart((e) => {
            'worklet';
            if (svAnimating.value === 1) return;
            if (svReduceMotion.value === 1) return;

            const W = svW.value;
            const H = svH.value;
            const dirNum = e.translationX <= 0 ? 1 : -1;
            // On Page 1 (no previous hymn), there is no prior page tucked behind the left spine to pull back
            if (dirNum < 0 && svHasPrev.value === 0) return;

            const relY = Math.max(0, Math.min(H, e.y));
            const midSide = relY > H * 0.24 && relY < H * 0.74;
            const isTop = relY < (midSide ? H * 0.49 : H * 0.36);

            svDir.value = dirNum;
            svMidSide.value = midSide ? 1 : 0;
            svIsTop.value = isTop ? 1 : 0;
            svUseArc.value = 0;

            if (dirNum > 0) {
              const initPull = Math.min(28, Math.max(10, Math.abs(e.translationX)));
              svPx.value = W - initPull;
            } else {
              // Apple Books inverted unfold: previous page emerges smoothly from the left spine (`-W -> W`)
              const initPull = Math.min(48, Math.max(16, Math.abs(e.translationX) * 2.0));
              svPx.value = -W + initPull;
            }
            svPy.value = midSide ? (isTop ? 12 : H - 12) : Math.max(2, Math.min(H - 2, relY));
            svActive.value = 1;
            runOnJS(abortHandoffNow)();
          })
          .onUpdate((e) => {
            'worklet';
            if (svReduceMotion.value === 1) return;
            if (svAnimating.value === 1 || svActive.value === 0) return;

            const W = svW.value;
            const H = svH.value;
            const dirNum = svDir.value;
            const canTurn = dirNum > 0 ? svHasNext.value === 1 : svHasPrev.value === 1;
            const rawMoved = dirNum > 0 ? -e.translationX : e.translationX;
            const clampedMoved = Math.max(0, rawMoved);

            let mappedX: number;
            if (dirNum > 0) {
              // Tactile bound-page resistance on last hymn; natural 1:1.42 Apple Books pull otherwise
              const pullPx = canTurn
                ? Math.max(2, Math.min(W * 1.96, 12 + clampedMoved * 1.42))
                : Math.max(2, Math.min(44, clampedMoved * 0.2));
              mappedX = W - pullPx;
            } else {
              // Inverted Apple Books unfold: sweeps `-W -> W - 1` so prev page front + curled back roll rightward
              const pullPx = Math.max(4, Math.min(W * 2 - 2, 16 + clampedMoved * 2.15));
              mappedX = -W + pullPx;
            }

            if (svMidSide.value === 1) {
              if (Math.abs(e.translationY) > 22) {
                svIsTop.value = e.translationY > 0 ? 1 : 0;
              }
              const ty = Math.max(6, Math.min(H * 0.52, 10 + Math.abs(e.translationY) * 0.65));
              svPy.value = svIsTop.value === 1 ? ty : H - ty;
            } else {
              const relY = Math.max(2, Math.min(H - 2, e.y));
              svPy.value = relY;
            }
            svPx.value = mappedX;
          })
          .onEnd((e) => {
            'worklet';
            if (svReduceMotion.value === 1) {
              const dirNum = e.translationX <= 0 ? 1 : -1;
              const canTurn = dirNum > 0 ? svHasNext.value === 1 : svHasPrev.value === 1;
              if (canTurn && Math.abs(e.translationX) > 48) {
                runOnJS(notifyFlipComplete)(dirNum > 0 ? 'right' : 'left');
              }
              return;
            }
            if (svAnimating.value === 1 || svActive.value === 0) return;

            const W = svW.value;
            const H = svH.value;
            const dirNum = svDir.value;
            const isTop = svIsTop.value === 1;
            const canTurn = dirNum > 0 ? svHasNext.value === 1 : svHasPrev.value === 1;
            const moved = dirNum > 0 ? -e.translationX : e.translationX;
            const speedToward = dirNum > 0 ? -e.velocityX : e.velocityX;

            const commit =
              canTurn &&
              speedToward > -360 &&
              (moved > W * 0.22 || (moved > 24 && speedToward > 420));

            svFromX.value = svPx.value;
            svFromY.value = svPy.value;

            if (commit) {
              // Physical left-spine book: Next peels off past `-W`; Prev unfolds flat to `W - 1`
              const targetX = dirNum > 0 ? -W : W - 1;
              const targetY = isTop ? 0 : H;
              const speedBoost = Math.min(1, Math.max(0, speedToward / 2200));
              const remRatio = Math.min(1, Math.abs(targetX - svPx.value) / (2 * W));
              const duration = Math.round(
                Math.max(185, Math.min(320, 310 * remRatio * (1 - speedBoost * 0.35) + 95)),
              );
              const subtleArc = svMidSide.value === 1 ? (isTop ? 24 : -24) : (isTop ? 48 : -48);

              svToX.value = targetX;
              svToY.value = targetY;
              svArcLiftY.value = subtleArc * remRatio;
              svAnimT.value = 0;
              svUseArc.value = 1;
              svAnimating.value = 1;

              const finishedDir: FlipDirection = dirNum > 0 ? 'right' : 'left';
              svAnimT.value = withTiming(
                1,
                { duration, easing: Easing.out(Easing.cubic) },
                (finished) => {
                  if (finished) {
                    runOnJS(notifyFlipComplete)(finishedDir);
                  }
                },
              );
            } else {
              // Cancel: Next lays current page flat (`W - 1`); Prev rolls previous page back into left spine (`-W + 1`)
              const restX = dirNum > 0 ? W - 1 : -W + 1;
              const restY = isTop ? 0 : H;
              svToX.value = restX;
              svToY.value = restY;
              svArcLiftY.value = 0;
              svAnimT.value = 0;
              svUseArc.value = 1;
              svAnimating.value = 1;

              svAnimT.value = withTiming(
                1,
                { duration: 210, easing: Easing.out(Easing.cubic) },
                (finished) => {
                  if (finished) {
                    svUseArc.value = 0;
                    svAnimating.value = 0;
                    svActive.value = 0;
                  }
                },
              );
            }
          })
          .onFinalize((_e, success) => {
            'worklet';
            // Recover cleanly if iOS interrupts the gesture (e.g., Control Center / notification pull-down)
            if (!success && svActive.value === 1 && svAnimating.value === 0) {
              svUseArc.value = 0;
              svAnimT.value = 0;
              svActive.value = 0;
            }
          }),
      [
        abortHandoffNow,
        gestureEnabled,
        notifyFlipComplete,
        svActive,
        svAnimT,
        svAnimating,
        svArcLiftY,
        svDir,
        svFromX,
        svFromY,
        svH,
        svHasNext,
        svHasPrev,
        svIsTop,
        svMidSide,
        svPx,
        svPy,
        svReduceMotion,
        svToX,
        svToY,
        svUseArc,
        svW,
      ],
    );

    // ── Single-Pass UI-Thread Fold Solver (computed once per frame) ──────
    const fold = useDerivedValue<FoldGeometry>(() => {
      if (svActive.value === 0) {
        return REST_GEOMETRY;
      }

      const W = svW.value;
      const H = svH.value;
      const X = svX.value;
      const dir = svDir.value;
      // Real physical book: the spine ALWAYS stays on the left edge (`x = 0`), even when
      // unfolding the previous page back from left to right (Apple Books inverted page flip).
      const isLeft = false;
      const isTop = svIsTop.value === 1;

      let pxIn = svPx.value;
      let pyIn = svPy.value;
      if (svUseArc.value === 1) {
        const t = svAnimT.value;
        pxIn = svFromX.value + (svToX.value - svFromX.value) * t;
        pyIn =
          svFromY.value +
          (svToY.value - svFromY.value) * t +
          Math.sin(t * Math.PI) * svArcLiftY.value;
      }

      const clamped = clampToSpineWorklet(pxIn, pyIn, isLeft, isTop, W, H);
      const ox = isLeft ? 0 : W;
      const oy = isTop ? 0 : H;

      let px = isLeft ? Math.max(1, clamped.x) : Math.min(W - 1, clamped.x);
      let py = clamped.y;

      // Exact 2-iteration Turn.js / Heyzine Y() fold-bisector solver
      let c = 0;
      let F = 0;
      let Wx = 0;
      let Wy = 0;
      let Hx = 0;
      let Hy = 0;
      let Rx = 0;
      let Ry = 0;

      for (let depth = 0; depth < 3; depth += 1) {
        const tx = ox ? ox - px : px;
        const ty = oy ? oy - py : py;
        const nxMid = isLeft ? W - tx * 0.5 : px + tx * 0.5;
        const nyMid = ty * 0.5;

        c = Math.PI * 0.5 - Math.atan2(ty, Math.max(0.0001, tx));
        F = (c / Math.PI) * 180;

        const pAngle = c - Math.atan2(nyMid, nxMid);
        const u = Math.max(0, Math.sin(pAngle) * Math.hypot(nxMid, nyMid));
        Wx = u * Math.sin(c);
        Wy = u * Math.cos(c);
        Hx = 0;
        Hy = 0;

        if (c > Math.PI * 0.5) {
          Wx = Wx + Math.abs((Wy * ty) / Math.max(0.0001, tx));
          Wy = 0;
          if (depth < 2 && Math.round(Wx * Math.tan(Math.PI - c)) < H) {
            const rad = H * H + 2 * nxMid * tx;
            if (rad > 0) {
              py = Math.sqrt(rad);
              if (isTop) py = H - py;
              continue;
            }
          }
          const hAng = Math.PI - c;
          const sinH = Math.max(0.001, Math.sin(hAng));
          const fLen = X - H / sinH;
          Hx = Math.round(fLen * Math.cos(hAng));
          Hy = Math.round(fLen * Math.sin(hAng));
          if (isLeft) Hx = -Hx;
          if (isTop) Hy = -Hy;
        }

        const rawTan = Math.tan(c);
        const tanC = Math.abs(rawTan) < 0.0001 ? (rawTan < 0 ? -0.0001 : 0.0001) : rawTan;
        const WxRound = Math.round(Wx);
        const WyRound = Math.round(Wy);
        const P = Math.round(WyRound / tanC + WxRound);
        const m = Math.max(0, W - P);
        const gCos = m * Math.cos(2 * c);
        const vSin = m * Math.sin(2 * c);
        Rx = Math.round(isLeft ? m - gCos : P + gCos);
        Ry = Math.round(isTop ? vSin : H - vSin);
        Wx = WxRound;
        Wy = WyRound;
        break;
      }

      const oxF = isLeft ? 1 : 0;
      const oyF = isTop ? 0 : 1;
      const nx = isLeft ? Wx : -Wx;
      const ny = isTop ? Wy : -Wy;
      const deg = isLeft === isTop ? F : -F;
      const uOff = (W - X) * oxF;
      const hOff = (H - X) * oyF;
      const nudge = Math.abs(deg) !== 90 ? (isLeft ? -0.5 : 0.5) : 0;

      const clipTf = toCenterPivot(
        -nx + uOff - nudge,
        -ny + hOff,
        -deg,
        oxF * X,
        oyF * X,
        X,
        X,
      );

      const degRad = (deg * Math.PI) / 180;
      const cosD = Math.cos(degRad);
      const sinD = Math.sin(degRad);
      const fnx = nx + nudge;
      const rFrontX = fnx * cosD - ny * sinD;
      const rFrontY = fnx * sinD + ny * cosD;
      const frontTf = toCenterPivot(rFrontX, rFrontY, deg, oxF * W, oyF * H, W, H);

      const fwrapTf = toCenterPivot(
        -nx + Hx + uOff,
        -ny + Hy + hOff,
        -deg,
        oxF * X,
        oyF * X,
        X,
        X,
      );

      const fTx = nx + Rx - Hx - W * oxF;
      const fTy = ny + Ry - Hy - H * oyF;
      const reflectDeg = Math.abs(deg) < 0.001 ? 180 : 180 - 2 * deg;
      const rfTx = fTx * cosD - fTy * sinD;
      const rfTy = fTx * sinD + fTy * cosD;
      const fpageTf = toCenterPivot(rfTx, rfTy, deg + reflectDeg, oxF * W, oyF * H, W, H);

      const negRefRad = (-reflectDeg * Math.PI) / 180;
      const cosR = Math.cos(negRefRad);
      const sinR = Math.sin(negRefRad);
      const sTx = -fTx * cosR + fTy * sinR;
      const sTy = -fTx * sinR - fTy * cosR;
      const shadeTf = toCenterPivot(sTx, sTy, -reflectDeg - deg, oxF * X, oyF * X, X, X);

      const cornerX = isLeft ? 0 : W;
      const cornerY = isTop ? 0 : H;
      const liftPx = Math.hypot(px - cornerX, py - cornerY);
      const maxSpan = 2 * W;
      const turnFrac = Math.min(1, Math.max(0, liftPx / Math.max(1, maxSpan)));
      // Fade shadows smoothly at very start of lift and at final 6% sweep-off
      const liftIn = Math.min(1, Math.max(0, liftPx / 46));
      const liftOut = turnFrac > 0.92 ? Math.max(0, (1 - turnFrac) / 0.08) : 1;
      const liftOp = liftIn * liftOut;
      const spineOp = Math.sin(turnFrac * Math.PI) * liftIn;

      return {
        active: 1,
        dir,
        isTop: isTop ? 1 : 0,
        liftOp,
        spineOp,
        clipTx: clipTf.tx,
        clipTy: clipTf.ty,
        clipDeg: clipTf.deg,
        frontTx: -uOff + frontTf.tx,
        frontTy: -hOff + frontTf.ty,
        frontDeg: frontTf.deg,
        fwrapTx: fwrapTf.tx,
        fwrapTy: fwrapTf.ty,
        fwrapDeg: fwrapTf.deg,
        fpageTx: -uOff + fpageTf.tx,
        fpageTy: -hOff + fpageTf.ty,
        fpageDeg: fpageTf.deg,
        shadeTx: uOff + shadeTf.tx,
        shadeTy: hOff + shadeTf.ty,
        shadeDeg: shadeTf.deg,
      };
    });

    // ── Animated Layer Styles ────────────────────────────────────────────
    const nextUnderlayStyle = useAnimatedStyle(() => ({
      opacity: fold.value.active === 1 && fold.value.dir > 0 ? 1 : 0,
    }));

    const nextCastWrapStyle = useAnimatedStyle(() => {
      const f = fold.value;
      if (f.active === 0 || f.dir < 0) {
        return { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }] };
      }
      return {
        opacity: 1,
        transform: [
          { translateX: f.clipTx },
          { translateY: f.clipTy },
          { rotate: `${f.clipDeg}deg` },
        ],
      };
    });

    const prevCastWrapStyle = useAnimatedStyle(() => {
      const f = fold.value;
      if (f.active === 0 || f.dir > 0) {
        return { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }] };
      }
      return {
        opacity: 1,
        transform: [
          { translateX: f.clipTx },
          { translateY: f.clipTy },
          { rotate: `${f.clipDeg}deg` },
        ],
      };
    });

    const castBandBottomStyle = useAnimatedStyle(() => ({
      opacity: fold.value.active === 1 && fold.value.isTop === 0 ? fold.value.liftOp : 0,
    }));

    const castBandTopStyle = useAnimatedStyle(() => ({
      opacity: fold.value.active === 1 && fold.value.isTop === 1 ? fold.value.liftOp : 0,
    }));

    // Layer 2 (`children`): clips only during Forward turns (`dir > 0`).
    // During Backward turns (`dir < 0`), stays stationary & unclipped underneath the unfolding prev page.
    const clipStyle = useAnimatedStyle(() => {
      const f = fold.value;
      if (f.active === 0 || f.dir < 0) {
        return {
          transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }],
        };
      }
      return {
        transform: [
          { translateX: f.clipTx },
          { translateY: f.clipTy },
          { rotate: `${f.clipDeg}deg` },
        ],
      };
    });

    const frontStyle = useAnimatedStyle(() => {
      const f = fold.value;
      if (f.active === 0 || f.dir < 0) {
        return {
          transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }],
        };
      }
      return {
        transform: [
          { translateX: f.frontTx },
          { translateY: f.frontTy },
          { rotate: `${f.frontDeg}deg` },
        ],
      };
    });

    // Layer 2B (`prevPage`): Apple Books inverted unfold from the left spine ON TOP of stationary `children`.
    const prevClipStyle = useAnimatedStyle(() => {
      const f = fold.value;
      if (f.active === 0 || f.dir > 0) {
        return {
          opacity: 0,
          transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }],
        };
      }
      return {
        opacity: 1,
        transform: [
          { translateX: f.clipTx },
          { translateY: f.clipTy },
          { rotate: `${f.clipDeg}deg` },
        ],
      };
    });

    const prevFrontStyle = useAnimatedStyle(() => {
      const f = fold.value;
      if (f.active === 0 || f.dir > 0) {
        return {
          transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }],
        };
      }
      return {
        transform: [
          { translateX: f.frontTx },
          { translateY: f.frontTy },
          { rotate: `${f.frontDeg}deg` },
        ],
      };
    });

    const backMirrorOpacity = isDarkMode ? 0.13 : 0.1;
    const currentBackMirrorStyle = useAnimatedStyle(() => ({
      opacity: fold.value.active === 1 && fold.value.dir > 0 ? backMirrorOpacity : 0,
    }));

    const prevBackMirrorStyle = useAnimatedStyle(() => ({
      opacity: fold.value.active === 1 && fold.value.dir < 0 ? backMirrorOpacity : 0,
    }));

    const fwrapStyle = useAnimatedStyle(() => {
      const f = fold.value;
      if (f.active === 0) {
        return {
          opacity: 0,
          transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }],
        };
      }
      return {
        opacity: 1,
        transform: [
          { translateX: f.fwrapTx },
          { translateY: f.fwrapTy },
          { rotate: `${f.fwrapDeg}deg` },
        ],
      };
    });

    // Native iOS CALayer alpha-silhouette drop shadow cast around the exact clipped
    // folded paper polygon (matches Desktop CSS `filter: drop-shadow(...)` with zero
    // corner notch or overhanging triangle artifacts).
    const fwrapShadowHostStyle = useAnimatedStyle(() => {
      const f = fold.value;
      if (f.active === 0) {
        return {
          shadowOpacity: 0,
          shadowOffset: { width: 0, height: 0 },
        };
      }
      return {
        shadowOpacity: (isDarkMode ? 0.72 : 0.28) * f.liftOp,
        shadowOffset: {
          width: -6,
          height: 5,
        },
      };
    });

    const fpageStyle = useAnimatedStyle(() => {
      const f = fold.value;
      if (f.active === 0) {
        return {
          transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }],
        };
      }
      return {
        transform: [
          { translateX: f.fpageTx },
          { translateY: f.fpageTy },
          { rotate: `${f.fpageDeg}deg` },
        ],
      };
    });

    const flapShadeStyle = useAnimatedStyle(() => {
      const f = fold.value;
      if (f.active === 0) {
        return {
          transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: '0deg' }],
        };
      }
      return {
        transform: [
          { translateX: f.shadeTx },
          { translateY: f.shadeTy },
          { rotate: `${f.shadeDeg}deg` },
        ],
      };
    });

    const flapBandBottomStyle = useAnimatedStyle(() => ({
      opacity: fold.value.active === 1 && fold.value.isTop === 0 ? fold.value.liftOp : 0,
    }));

    const flapBandTopStyle = useAnimatedStyle(() => ({
      opacity: fold.value.active === 1 && fold.value.isTop === 1 ? fold.value.liftOp : 0,
    }));

    // Dynamic spine shadow — STRICTLY opacity 0 at rest so normal reading has zero left grey bar
    const dynamicSpineStyle = useAnimatedStyle(() => ({
      opacity: fold.value.active === 1 ? fold.value.spineOp : 0,
    }));

    // Theme-reactive Apple Books paper-curl palette (solid opaque foreground + crisp matte reverse leaf)
    const resolvedPageBg = pageBackgroundColor ?? (isDarkMode ? '#010101' : '#fcf9f2');
    const backPaperBg = isDarkMode ? '#1B1B1E' : '#F1EAE0';
    const backPaperBorder = isDarkMode ? 'rgba(255,255,255,0.12)' : 'rgba(23,18,17,0.10)';
    const castColors: [string, string, string, string] = isDarkMode
      ? ['rgba(0,0,0,0.88)', 'rgba(0,0,0,0.46)', 'rgba(0,0,0,0.14)', 'rgba(0,0,0,0)']
      : ['rgba(22,14,10,0.30)', 'rgba(22,14,10,0.13)', 'rgba(22,14,10,0.035)', 'rgba(22,14,10,0)'];
    const flapColors: [string, string, string, string, string] = isDarkMode
      ? [
          'rgba(0,0,0,0.58)',
          'rgba(255,255,255,0.14)',
          'rgba(255,255,255,0.04)',
          'rgba(0,0,0,0.16)',
          'rgba(0,0,0,0)',
        ]
      : [
          'rgba(28,18,13,0.20)',
          'rgba(255,254,250,0.78)',
          'rgba(255,252,246,0.28)',
          'rgba(42,28,20,0.07)',
          'rgba(42,28,20,0)',
        ];
    const flapLocations: [number, number, number, number, number] = [0, 0.16, 0.4, 0.72, 1];
    const spineColors: [string, string, string] = isDarkMode
      ? ['rgba(0,0,0,0.62)', 'rgba(0,0,0,0.18)', 'rgba(0,0,0,0)']
      : ['rgba(22,14,10,0.18)', 'rgba(22,14,10,0.045)', 'rgba(22,14,10,0)'];

    const prevRenderedNode = hasPrev && renderPrevPage ? renderPrevPage() : null;
    const nextRenderedNode = hasNext && renderNextPage ? renderNextPage() : null;
    useLayoutEffect(() => {
      latestPrevNodeRef.current = prevRenderedNode;
      latestNextNodeRef.current = nextRenderedNode;
    }, [nextRenderedNode, prevRenderedNode]);

    return (
      <GestureDetector gesture={panGesture}>
        <View
          style={[styles.container, { backgroundColor: resolvedPageBg }]}
          onLayout={handleLayout}
        >
          {/* Layer 1A: Revealed Next Hymn Underlay (stationary underneath during right-to-left curl) */}
          {nextRenderedNode ? (
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                styles.underlay,
                { backgroundColor: resolvedPageBg },
                nextUnderlayStyle,
              ]}
            >
              {nextRenderedNode}
            </Animated.View>
          ) : null}

          {/* Layer 1.5A: Cast Shadow strictly on the revealed Next page underneath the fold */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.castWrap,
              { width: dims.x, height: dims.x },
              nextCastWrapStyle,
            ]}
          >
            <Animated.View
              style={[
                styles.castBand,
                { top: dims.x },
                castBandBottomStyle,
              ]}
            >
              <LinearGradient
                colors={castColors}
                locations={[0, 0.3, 0.66, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
            <Animated.View
              style={[
                styles.castBand,
                { top: -68 },
                castBandTopStyle,
              ]}
            >
              <LinearGradient
                colors={castColors}
                locations={[0, 0.3, 0.66, 1]}
                start={{ x: 0, y: 1 }}
                end={{ x: 0, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </Animated.View>

          {/* Layer 2A: Solid Opaque Active Foreground Hymn Page
              - Forward (`dir > 0`): peels right-to-left along the diagonal fold crease.
              - Backward (`dir < 0`): stays 100% stationary underneath the unfolding previous page. */}
          <Animated.View
            collapsable={false}
            style={[
              styles.clip,
              { width: dims.x, height: dims.x },
              clipStyle,
            ]}
          >
            <Animated.View
              collapsable={false}
              style={[
                styles.front,
                { width: dims.w, height: dims.h, backgroundColor: resolvedPageBg },
                frontStyle,
              ]}
            >
              {children}
            </Animated.View>
          </Animated.View>

          {/* Layer 2.5B: Cast Shadow cast onto stationary Current page by the unfolding Previous page */}
          {hasPrev && renderPrevPage ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.prevCastWrap,
                { width: dims.x, height: dims.x },
                prevCastWrapStyle,
              ]}
            >
              <Animated.View
                style={[
                  styles.castBand,
                  { top: dims.x },
                  castBandBottomStyle,
                ]}
              >
                <LinearGradient
                  colors={castColors}
                  locations={[0, 0.3, 0.66, 1]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>
              <Animated.View
                style={[
                  styles.castBand,
                  { top: -68 },
                  castBandTopStyle,
                ]}
              >
                <LinearGradient
                  colors={castColors}
                  locations={[0, 0.3, 0.66, 1]}
                  start={{ x: 0, y: 1 }}
                  end={{ x: 0, y: 0 }}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>
            </Animated.View>
          ) : null}

          {/* Layer 2B: Apple Books Inverted Previous Page Unfold (rolls in left-to-right OVER current page) */}
          {prevRenderedNode ? (
            <Animated.View
              collapsable={false}
              pointerEvents="none"
              style={[
                styles.prevClip,
                { width: dims.x, height: dims.x },
                prevClipStyle,
              ]}
            >
              <Animated.View
                collapsable={false}
                style={[
                  styles.front,
                  { width: dims.w, height: dims.h, backgroundColor: resolvedPageBg },
                  prevFrontStyle,
                ]}
              >
                {prevRenderedNode}
              </Animated.View>
            </Animated.View>
          ) : null}

          {/* Layer 3: Clipped Reverse-Paper Leaf wrapped in a transparent CALayer shadow host
              so iOS casts a continuous drop shadow around the exact folded polygon (matching Desktop) */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.fwrapShadowHost,
              {
                shadowColor: isDarkMode ? '#000000' : '#140c0a',
                shadowRadius: isDarkMode ? 16 : 11,
              },
              fwrapShadowHostStyle,
            ]}
          >
            <Animated.View
              collapsable={false}
              pointerEvents="none"
              style={[
                styles.fwrap,
                { width: dims.x, height: dims.x },
                fwrapStyle,
              ]}
            >
              <Animated.View
                collapsable={false}
                style={[
                  styles.fpage,
                  {
                    width: dims.w,
                    height: dims.h,
                    backgroundColor: backPaperBg,
                    borderColor: backPaperBorder,
                  },
                  fpageStyle,
                ]}
              >
                {renderCurrentBack ? (
                  <Animated.View
                    pointerEvents="none"
                    style={[styles.fpageBackMirror, currentBackMirrorStyle]}
                  >
                    {renderCurrentBack()}
                  </Animated.View>
                ) : null}
                {hasPrev && (renderPrevBack || renderPrevPage) ? (
                  <Animated.View
                    pointerEvents="none"
                    style={[styles.fpageBackMirror, prevBackMirrorStyle]}
                  >
                    {renderPrevBack ? renderPrevBack() : renderPrevPage?.()}
                  </Animated.View>
                ) : null}

                {/* Crease-locked 3D cylindrical curl shading clipped strictly inside the paper triangle */}
                <Animated.View
                  style={[
                    styles.flapShade,
                    { width: dims.x, height: dims.x },
                    flapShadeStyle,
                  ]}
                >
                  <Animated.View style={[styles.flapBandBottom, flapBandBottomStyle]}>
                    <LinearGradient
                      colors={flapColors}
                      locations={flapLocations}
                      start={{ x: 0, y: 1 }}
                      end={{ x: 0, y: 0 }}
                      style={StyleSheet.absoluteFill}
                    />
                  </Animated.View>
                  <Animated.View style={[styles.flapBandTop, flapBandTopStyle]}>
                    <LinearGradient
                      colors={flapColors}
                      locations={flapLocations}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={StyleSheet.absoluteFill}
                    />
                  </Animated.View>
                </Animated.View>
              </Animated.View>
            </Animated.View>
          </Animated.View>

          {/* Dynamic Spine Hinge Shadow — 100% invisible at rest (zero left grey bar during normal reading) */}
          <Animated.View
            pointerEvents="none"
            style={[styles.dynamicSpine, dynamicSpineStyle]}
          >
            <LinearGradient
              colors={spineColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>

          {/* Strict 3-phase handoff cover holding the completed target page pixel-for-pixel
              while Reanimated resets `svActive = 0` and React swaps `children` underneath. */}
          {settledCover ? (
            <View
              key={settledCover.seq}
              collapsable={false}
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                styles.settledCover,
                { backgroundColor: resolvedPageBg },
              ]}
            >
              {settledCover.node}
            </View>
          ) : null}
        </View>
      </GestureDetector>
    );
  },
);

export default PageFlipTransition;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  underlay: {
    zIndex: 1,
    overflow: 'hidden',
  },
  castWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 2,
    overflow: 'visible',
  },
  castBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 68,
  },
  clip: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 3,
    overflow: 'hidden',
  },
  prevCastWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 4,
    overflow: 'visible',
  },
  prevClip: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 5,
    overflow: 'hidden',
  },
  front: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  fwrapShadowHost: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 6,
    overflow: 'visible',
  },
  fwrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  fpage: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
  },
  fpageBackMirror: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    transform: [{ scaleX: -1 }],
    overflow: 'hidden',
  },
  flapShade: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  flapBandBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 88,
  },
  flapBandTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 88,
  },
  dynamicSpine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 26,
    zIndex: 7,
  },
  settledCover: {
    zIndex: 8,
    overflow: 'hidden',
  },
});
