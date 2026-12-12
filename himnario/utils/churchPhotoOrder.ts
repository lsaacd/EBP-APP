/**
 * Pure photo-reordering helpers shared by ChurchPhotoManager (iOS SwiftUI
 * List.ForEach onMove + inline nudge arrows) and regression tests.
 */

/**
 * Applies a SwiftUI `DynamicViewContent.onMove(fromOffsets:toOffset:)` move.
 * `destination` counts positions before the moved items are removed, so it may
 * equal `items.length`.
 */
export function applySwiftUIMove<T>(
  items: readonly T[],
  sourceIndices: readonly number[],
  destination: number,
): T[] {
  if (items.length <= 1 || sourceIndices.length === 0) return [...items];
  const validSources = Array.from(
    new Set(
      sourceIndices.filter(
        (i) => Number.isInteger(i) && i >= 0 && i < items.length,
      ),
    ),
  ).sort((a, b) => a - b);
  if (validSources.length === 0) return [...items];

  const sourceSet = new Set(validSources);
  const moved = validSources.map((i) => items[i]);
  const remaining = items.filter((_, i) => !sourceSet.has(i));
  const clampedDest = Math.max(0, Math.min(items.length, destination));
  const removedBeforeDest = validSources.filter((i) => i < clampedDest).length;
  const insertAt = Math.max(
    0,
    Math.min(remaining.length, clampedDest - removedBeforeDest),
  );

  const next = [...remaining];
  next.splice(insertAt, 0, ...moved);
  return next;
}

/** Moves an item from `fromIndex` by `delta` (-1 left/up, +1 right/down). */
export function movePhotoByDelta<T>(
  items: readonly T[],
  fromIndex: number,
  delta: -1 | 1,
): T[] {
  const toIndex = fromIndex + delta;
  if (
    fromIndex < 0 ||
    fromIndex >= items.length ||
    toIndex < 0 ||
    toIndex >= items.length
  ) {
    return [...items];
  }
  const next = [...items];
  const [picked] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, picked);
  return next;
}

/** Promotes the item at `index` to slot 0 (primary cover). */
export function promotePhotoToCover<T>(
  items: readonly T[],
  index: number,
): T[] {
  if (index <= 0 || index >= items.length) return [...items];
  const next = [...items];
  const [picked] = next.splice(index, 1);
  next.unshift(picked);
  return next;
}
