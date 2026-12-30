import {
  isReaderOrientationSupported,
  setReaderOrientationMode,
  type ReaderOrientationMode,
} from '../modules/reader-orientation';

export interface OrientationClaimState {
  projectorActive: boolean;
  projectorMode: ReaderOrientationMode;
  playerActive: boolean;
  playerManualMode: ReaderOrientationMode;
  readerActive: boolean;
  readerAllowsLandscape: boolean;
  readerManualMode: ReaderOrientationMode;
}

/**
 * Pure priority arbiter resolving the single winning native orientation mode across
 * ProjectorModal > Full-Screen MusicPlayer > Focused Hymn Reader > Default Portrait.
 */
export function resolveEffectiveOrientationMode(
  state: OrientationClaimState,
): ReaderOrientationMode {
  if (state.projectorActive) {
    return state.projectorMode;
  }
  if (state.playerActive) {
    return state.playerManualMode;
  }
  if (state.readerActive && state.readerAllowsLandscape) {
    return state.readerManualMode;
  }
  return 'portrait';
}

const claimState: OrientationClaimState = {
  projectorActive: false,
  projectorMode: 'auto',
  playerActive: false,
  playerManualMode: 'auto',
  readerActive: false,
  readerAllowsLandscape: false,
  readerManualMode: 'auto',
};

let lastAppliedMode: ReaderOrientationMode | null = null;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function applyEffectiveOrientation(force = false): void {
  if (!isReaderOrientationSupported()) return;
  const next = resolveEffectiveOrientationMode(claimState);
  if (!force && next === lastAppliedMode) return;
  lastAppliedMode = next;
  void setReaderOrientationMode(next);
}

/** Returns the Hymn Reader's current manual orientation preference (`'auto'` by default). */
export function getReaderManualOrientation(): ReaderOrientationMode {
  return claimState.readerManualMode;
}

/**
 * Sets an explicit orientation preference (e.g. `'portrait'`, `'landscapeLeft'`, `'landscapeRight'`,
 * or `'auto'`) shared across the Hymn Reader and Full-Screen MusicPlayer so flipping 180° or
 * switching portrait/landscape inside the player never fights the underlying reader.
 */
export function setReaderManualOrientation(next: ReaderOrientationMode): void {
  const changed =
    claimState.readerManualMode !== next ||
    (claimState.playerActive && claimState.playerManualMode !== next);
  claimState.readerManualMode = next;
  if (claimState.playerActive) {
    claimState.playerManualMode = next;
  }
  if (changed) notifyListeners();
  applyEffectiveOrientation(true);
}

export function subscribeReaderManualOrientation(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Registers or clears the focused Hymn Reader's orientation claim. */
export function setReaderOrientationClaim(
  active: boolean,
  allowsLandscape: boolean,
  manualMode?: ReaderOrientationMode,
): void {
  claimState.readerActive = active;
  claimState.readerAllowsLandscape = allowsLandscape;
  if (manualMode !== undefined) {
    claimState.readerManualMode = manualMode;
  }
  if (!active || !allowsLandscape) {
    claimState.readerManualMode = 'auto';
  }
  notifyListeners();
  applyEffectiveOrientation();
}

/**
 * Unlocks smooth sideways auto-rotation whenever the full-screen MusicPlayer is open
 * (even when opened from Home, Hymns, Favorites, or Playlists), and hands control cleanly
 * back to the underlying screen on dismiss.
 */
export function setPlayerOrientationClaim(active: boolean): void {
  const wasActive = claimState.playerActive;
  claimState.playerActive = active;
  if (active && !wasActive) {
    // Inherit an active manual landscape lock from the Hymn Reader if one was set;
    // otherwise start in `'auto'` so physically rotating sideways works immediately.
    claimState.playerManualMode =
      claimState.readerActive &&
      claimState.readerAllowsLandscape &&
      claimState.readerManualMode !== 'auto'
        ? claimState.readerManualMode
        : 'auto';
  } else if (!active && wasActive) {
    claimState.playerManualMode = 'auto';
  }
  notifyListeners();
  applyEffectiveOrientation();
}

/** Applies an explicit orientation override triggered from the MusicPlayer `•••` menu. */
export function setPlayerManualOrientation(mode: ReaderOrientationMode): void {
  claimState.playerManualMode = mode;
  if (claimState.readerActive && claimState.readerAllowsLandscape) {
    claimState.readerManualMode = mode;
  }
  notifyListeners();
  applyEffectiveOrientation(true);
}

/** Registers or clears ProjectorModal's highest-priority orientation claim. */
export function setProjectorOrientationClaim(
  active: boolean,
  mode: ReaderOrientationMode = 'auto',
  force = false,
): void {
  const wasActive = claimState.projectorActive;
  claimState.projectorActive = active;
  claimState.projectorMode = active ? mode : 'auto';
  if (active !== wasActive || active) {
    applyEffectiveOrientation(force);
  }
}

/** Resets baseline orientation on cold launch without overriding an active modal/reader claim. */
export function initializeOrientationCoordinator(): void {
  applyEffectiveOrientation(true);
}
