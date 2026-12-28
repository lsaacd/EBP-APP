/**
 * Symmetric Apple Books–style reader margin math (`-10%` to `+10%`, `0%` dead center).
 *
 * - `-10%` (far left): tight 10 pt edge-to-edge margins for wide full-width reading.
 * - `0%`   (dead center): balanced editorial margins (~6.8% of content width, 24–40 pt).
 * - `+10%` (far right): deep focused column (~21.5% per side — ~84 pt on a 390 pt iPhone),
 *   matching Apple Books' `+10%` Margins feel while guaranteeing a readable text column.
 */
export const DEFAULT_READER_MARGIN_OFFSET = 0;
export const MIN_READER_MARGIN_OFFSET = -10;
export const MAX_READER_MARGIN_OFFSET = 10;

/**
 * Clamps margin offset to `[-10, +10]`, proportionally migrating legacy stored
 * values from the older asymmetric `-50..+80` / `-50..+150` scales.
 */
export function normalizeStoredMarginOffset(raw: number): number {
  if (!Number.isFinite(raw)) return DEFAULT_READER_MARGIN_OFFSET;
  if (raw < MIN_READER_MARGIN_OFFSET) {
    return Math.max(MIN_READER_MARGIN_OFFSET, Math.round((raw / 50) * 10));
  }
  if (raw > MAX_READER_MARGIN_OFFSET) {
    return Math.min(MAX_READER_MARGIN_OFFSET, Math.round((raw / 80) * 10));
  }
  return Math.round(raw);
}

export function clampMarginOffset(raw: number): number {
  if (!Number.isFinite(raw)) return DEFAULT_READER_MARGIN_OFFSET;
  return Math.max(
    MIN_READER_MARGIN_OFFSET,
    Math.min(MAX_READER_MARGIN_OFFSET, Math.round(raw)),
  );
}

export function computeReaderHorizontalPadding(
  contentWidth: number,
  marginOffset: number,
  customLayout: boolean,
): number {
  const w = Number.isFinite(contentWidth) && contentWidth > 0 ? contentWidth : 390;
  const basePad = Math.round(Math.max(24, Math.min(40, w * 0.068)));
  if (!customLayout || !Number.isFinite(marginOffset) || marginOffset === 0) {
    return basePad;
  }
  const clamped = clampMarginOffset(marginOffset);
  if (clamped < 0) {
    const minPad = 10;
    const t = -clamped / 10;
    return Math.round(basePad - (basePad - minPad) * t);
  }
  const minTextWidth = Math.min(176, Math.round(w * 0.52));
  const maxPad = Math.max(
    basePad + 24,
    Math.min(Math.round(w * 0.215), Math.floor((w - minTextWidth) / 2)),
  );
  const t = clamped / 10;
  return Math.round(basePad + (maxPad - basePad) * t);
}

export function computeProjectorHorizontalPadding(
  stageWidth: number,
  marginOffset: number,
  customLayout: boolean,
): number {
  const w = Number.isFinite(stageWidth) && stageWidth > 0 ? stageWidth : 390;
  const basePad = Math.round(Math.max(22, Math.min(44, w * 0.06)));
  if (!customLayout || !Number.isFinite(marginOffset) || marginOffset === 0) {
    return basePad;
  }
  const clamped = clampMarginOffset(marginOffset);
  if (clamped < 0) {
    const minPad = 10;
    const t = -clamped / 10;
    return Math.round(basePad - (basePad - minPad) * t);
  }
  const minTextWidth = Math.min(200, Math.round(w * 0.52));
  const maxPad = Math.max(
    basePad + 24,
    Math.min(Math.round(w * 0.22), Math.floor((w - minTextWidth) / 2)),
  );
  const t = clamped / 10;
  return Math.round(basePad + (maxPad - basePad) * t);
}
