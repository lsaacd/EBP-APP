/**
 * Pure geometry helpers for the fullscreen church photo lightbox:
 *  - Computes exact `contentFit="contain"` photo bounds for any portrait/landscape image.
 *  - Computes exact pan clamp bounds so zoomed panning reaches every edge/corner
 *    without drifting into dead black space.
 *  - Computes focal-anchored double-tap zoom translation.
 *
 * Every function is pure so worklets and Node unit tests share identical math.
 */

export const PHOTO_MIN_SCALE = 1;
export const PHOTO_MAX_SCALE = 4;
export const PHOTO_DOUBLE_TAP_SCALE = 2.5;

export interface ContainedPhotoRect {
  width: number;
  height: number;
}

/**
 * Returns the rendered `{ width, height }` of an image with `naturalWidth x naturalHeight`
 * inside a `viewportWidth x viewportHeight` frame using `contain` scaling.
 */
export function computeContainedPhotoSize(
  viewportWidth: number,
  viewportHeight: number,
  naturalWidth: number,
  naturalHeight: number,
): ContainedPhotoRect {
  'worklet';
  const vw = Math.max(1, viewportWidth);
  const vh = Math.max(1, viewportHeight);
  if (
    !Number.isFinite(naturalWidth) ||
    !Number.isFinite(naturalHeight) ||
    naturalWidth <= 0 ||
    naturalHeight <= 0
  ) {
    return { width: vw, height: vh };
  }
  const viewportAspect = vw / vh;
  const imageAspect = naturalWidth / naturalHeight;
  if (imageAspect > viewportAspect) {
    return { width: vw, height: vw / imageAspect };
  }
  return { width: vh * imageAspect, height: vh };
}

/**
 * Maximum horizontal and vertical translation permitted at `scale` so the zoomed
 * photo fills its visible span without revealing empty black margins past the edges.
 */
export function computePanBounds(
  viewportWidth: number,
  viewportHeight: number,
  renderedWidth: number,
  renderedHeight: number,
  scale: number,
): { maxX: number; maxY: number } {
  'worklet';
  const scaledW = renderedWidth * scale;
  const scaledH = renderedHeight * scale;
  return {
    maxX: Math.max(0, (scaledW - viewportWidth) / 2),
    maxY: Math.max(0, (scaledH - viewportHeight) / 2),
  };
}

/** Clamps a translation coordinate to `[-limit, +limit]`. */
export function clampOffset(value: number, limit: number): number {
  'worklet';
  if (limit <= 0) return 0;
  return Math.max(-limit, Math.min(limit, value));
}

/**
 * Computes the clamped target `(x, y)` translation when double-tapping at screen
 * coordinate `(tapX, tapY)` to zoom cleanly onto the tapped spot (e.g., church sign).
 */
export function computeDoubleTapZoomTarget(params: {
  tapX: number;
  tapY: number;
  viewportWidth: number;
  viewportHeight: number;
  renderedWidth: number;
  renderedHeight: number;
  targetScale?: number;
}): { x: number; y: number; scale: number } {
  'worklet';
  const {
    tapX,
    tapY,
    viewportWidth,
    viewportHeight,
    renderedWidth,
    renderedHeight,
    targetScale = PHOTO_DOUBLE_TAP_SCALE,
  } = params;

  const offsetX = tapX - viewportWidth / 2;
  const offsetY = tapY - viewportHeight / 2;
  const rawX = -offsetX * (targetScale - 1);
  const rawY = -offsetY * (targetScale - 1);
  const { maxX, maxY } = computePanBounds(
    viewportWidth,
    viewportHeight,
    renderedWidth,
    renderedHeight,
    targetScale,
  );
  return {
    scale: targetScale,
    x: clampOffset(rawX, maxX),
    y: clampOffset(rawY, maxY),
  };
}
