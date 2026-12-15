/**
 * Pure state-sync helper for in-place hymn flipping with debounced `router.setParams`.
 *
 * Prevents out-of-order / delayed `router.setParams` echoes (e.g. flipping 3 hymns
 * forward and 1 backward rapidly) from snapping `activeId` back to a stale hymn
 * for ~150–500 ms, while still honoring genuine external route changes (e.g.
 * tapping "Ver letra" from MusicPlayer or opening a deep link).
 */
export interface RouteSyncDecision {
  adopt: boolean;
  consumeOwnEcho: boolean;
}

export function evaluateExternalRouteId(params: {
  routeId: string;
  prevRouteId: string;
  activeId: string;
  ownEmittedIds: ReadonlySet<string>;
}): RouteSyncDecision {
  const { routeId, prevRouteId, activeId, ownEmittedIds } = params;
  if (!routeId || routeId === prevRouteId) {
    return { adopt: false, consumeOwnEcho: false };
  }
  if (routeId === activeId) {
    return { adopt: false, consumeOwnEcho: ownEmittedIds.has(routeId) };
  }
  if (ownEmittedIds.has(routeId)) {
    return { adopt: false, consumeOwnEcho: true };
  }
  return { adopt: true, consumeOwnEcho: false };
}
