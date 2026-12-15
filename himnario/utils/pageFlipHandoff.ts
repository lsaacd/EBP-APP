/**
 * Pure 3-phase state machine for `PageFlipTransition` zero-flash handoffs.
 *
 * Why 3 strictly ordered phases are required between React Fabric and Reanimated:
 * - Resetting `svActive = 0` synchronously BEFORE React paints an opaque cover
 *   snaps the old `children` hymn full-screen for 2–4 frames on EVERY page turn.
 * - Swapping `pageKey` (`activeId`) WHILE `svActive = 1` without a cover lets
 *   Fabric paint the *next* neighbor into the visible underlay 1 frame before
 *   `svActive = 0` arrives on the UI thread.
 *
 * Strict invariant:
 *   1. `painting`   — curl stays frozen at `t = 1`; opaque `zIndex: 8` cover paints target hymn.
 *   2. `committing` — cover is composited on screen (after 2 RAFs); reset `svActive = 0` & call `onSwipeFlip`.
 *   3. `unmasking`  — new `pageKey` has committed; hold cover 2 RAFs until new `children` paints, then clear.
 */

export type HandoffPhase = 'idle' | 'painting' | 'committing' | 'unmasking';

export interface HandoffState {
  phase: HandoffPhase;
  seq: number;
  dir: 'left' | 'right' | null;
  fromPageKey: string | null;
}

export const INITIAL_HANDOFF_STATE: HandoffState = {
  phase: 'idle',
  seq: 0,
  dir: null,
  fromPageKey: null,
};

/** Phase 1: Curl finished at `t = 1`; freeze curl & paint opaque cover first. */
export function beginHandoff(
  state: HandoffState,
  dir: 'left' | 'right',
  fromPageKey: string,
): HandoffState {
  return {
    phase: 'painting',
    seq: state.seq + 1,
    dir,
    fromPageKey,
  };
}

/**
 * Phase 2: Called 2 RAFs after cover mounted (guaranteed composited on GPU).
 * Only transitions if `seq` still matches and we are in `painting`.
 */
export function advanceCoverPainted(
  state: HandoffState,
  seq: number,
): { next: HandoffState; shouldDispatchCommit: boolean } {
  if (state.phase !== 'painting' || state.seq !== seq || !state.dir) {
    return { next: state, shouldDispatchCommit: false };
  }
  return {
    next: { ...state, phase: 'committing' },
    shouldDispatchCommit: true,
  };
}

/**
 * Phase 3: Called when `pageKey` commits a new hymn.
 * - If we are in `committing` (our own Phase 2 swap just landed), enter `unmasking`
 *   and wait 2 RAFs before removing the cover.
 * - If an external jump changed `pageKey` while still `painting` (before commit),
 *   abort immediately so the stale cover never hides the external destination.
 */
export function handlePageKeyCommitted(
  state: HandoffState,
  newPageKey: string,
): { next: HandoffState; action: 'none' | 'schedule_unmask' | 'clear_now' } {
  if (state.phase === 'idle') {
    return { next: state, action: 'none' };
  }
  if (state.phase === 'committing' && state.fromPageKey !== newPageKey) {
    return {
      next: { ...state, phase: 'unmasking' },
      action: 'schedule_unmask',
    };
  }
  if (state.phase === 'painting' && state.fromPageKey !== newPageKey) {
    return {
      next: { ...INITIAL_HANDOFF_STATE, seq: state.seq + 1 },
      action: 'clear_now',
    };
  }
  return { next: state, action: 'none' };
}

/** Final step of Phase 3: unmask cover after new `children` has painted. */
export function finishUnmask(state: HandoffState, seq: number): HandoffState {
  if (state.seq !== seq) return state;
  return { ...INITIAL_HANDOFF_STATE, seq: state.seq + 1 };
}

/** Aborts any active handoff immediately (e.g., rapid arrow cancel, new gesture, or timeout). */
export function cancelHandoff(state: HandoffState): HandoffState {
  if (state.phase === 'idle') return state;
  return { ...INITIAL_HANDOFF_STATE, seq: state.seq + 1 };
}
