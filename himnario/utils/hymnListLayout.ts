/**
 * Pure layout & fast-scrubber math for the Hymns / Estribillos list.
 *
 * Every row renders at one deterministic fixed height (`computeHymnRowHeight`),
 * enabling smooth native recycling, zero layout drift, and accurate O(1) index
 * jumps when dragging the right-edge fast scroller from #1 to #637.
 */

export const BASE_HYMN_ROW_HEIGHT = 76;
export const HYMN_LIST_HEADER_HEIGHT = 64;
export const SCRUB_JUMP_THROTTLE_MS = 40;

/** Returns the exact fixed pixel height for every hymn/estribillo row at the current Dynamic Type scale. */
export function computeHymnRowHeight(fontScale: number): number {
  const safeScale = Number.isFinite(fontScale)
    ? Math.max(1, Math.min(2.0, fontScale))
    : 1;
  return Math.round(BASE_HYMN_ROW_HEIGHT * safeScale);
}

/** Deterministic FlatList `getItemLayout` metrics matching the fixed header + uniform row geometry. */
export function getHymnListItemLayout(
  index: number,
  rowHeight: number,
  headerHeight: number = HYMN_LIST_HEADER_HEIGHT,
): { length: number; offset: number; index: number } {
  const safeIndex = Math.max(0, Math.floor(index));
  return {
    length: rowHeight,
    offset: Math.max(0, headerHeight) + safeIndex * rowHeight,
    index: safeIndex,
  };
}

export interface ScrubTargetParams {
  fraction: number;
  itemCount: number;
  rowHeight: number;
  headerHeight: number;
  viewportHeight: number;
  measuredContentHeight?: number;
}

export interface ScrubTargetResult {
  fraction: number;
  index: number;
  offset: number;
}

/**
 * Computes exact clamped fraction, item index, and pixel scroll offset for any
 * scrubber fraction `[0..1]`, using deterministic fixed-row geometry so jumps
 * land on the exact pixel even before offscreen rows are measured.
 */
export function computeScrubTarget({
  fraction,
  itemCount,
  rowHeight,
  headerHeight,
  viewportHeight,
  measuredContentHeight = 0,
}: ScrubTargetParams): ScrubTargetResult {
  const clamped = Number.isFinite(fraction)
    ? Math.max(0, Math.min(1, fraction))
    : 0;
  if (itemCount <= 0 || rowHeight <= 0) {
    return { fraction: clamped, index: 0, offset: 0 };
  }
  const index = Math.max(0, Math.min(itemCount - 1, Math.round(clamped * (itemCount - 1))));
  const safeHeader = Math.max(0, headerHeight);
  const deterministicTotal = safeHeader + itemCount * rowHeight;
  const totalHeight =
    measuredContentHeight > deterministicTotal * 0.9
      ? measuredContentHeight
      : deterministicTotal;
  const maxY = Math.max(0, totalHeight - Math.max(0, viewportHeight));
  const rawOffset =
    clamped <= 0.001
      ? 0
      : clamped >= 0.999
        ? maxY
        : safeHeader + index * rowHeight;
  const offset = Math.max(0, Math.min(maxY, rawOffset));
  return { fraction: clamped, index, offset };
}

/**
 * Converts a live `contentOffset.y` back into `[0..1]` fraction and top-visible
 * item index using the exact fixed header + uniform row geometry.
 */
export function computeScrollProgress({
  offsetY,
  itemCount,
  rowHeight,
  headerHeight,
  viewportHeight,
  measuredContentHeight = 0,
}: {
  offsetY: number;
  itemCount: number;
  rowHeight: number;
  headerHeight: number;
  viewportHeight: number;
  measuredContentHeight?: number;
}): { fraction: number; index: number } {
  if (itemCount <= 0 || rowHeight <= 0) return { fraction: 0, index: 0 };
  const safeY = Number.isFinite(offsetY) ? Math.max(0, offsetY) : 0;
  const safeHeader = Math.max(0, headerHeight);
  const deterministicTotal = safeHeader + itemCount * rowHeight;
  const totalHeight =
    measuredContentHeight > deterministicTotal * 0.9
      ? measuredContentHeight
      : deterministicTotal;
  const maxY = Math.max(0, totalHeight - Math.max(0, viewportHeight));
  const fraction = maxY > 0 ? Math.max(0, Math.min(1, safeY / maxY)) : 0;
  let index: number;
  if (safeY <= safeHeader) {
    index = 0;
  } else if (maxY > 0 && safeY >= maxY - 4) {
    index = itemCount - 1;
  } else {
    index = Math.max(
      0,
      Math.min(itemCount - 1, Math.floor((safeY - safeHeader + rowHeight * 0.35) / rowHeight)),
    );
  }
  return { fraction, index };
}
