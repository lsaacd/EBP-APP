import type { ReaderOrientationMode } from '../modules/reader-orientation';

/**
 * Lightweight shared store syncing the Hymn Reader's manual orientation override
 * (`'auto' | 'portrait' | 'landscape' | 'landscapeLeft' | 'landscapeRight'`) with
 * the global MusicPlayer so flipping 180° or switching back to portrait from inside
 * the landscape MusicPlayer never fights the underlying Hymn Reader.
 */
let currentManualOrientation: ReaderOrientationMode = 'auto';
const listeners = new Set<() => void>();

export function getReaderManualOrientation(): ReaderOrientationMode {
  return currentManualOrientation;
}

export function setReaderManualOrientation(next: ReaderOrientationMode): void {
  if (currentManualOrientation === next) return;
  currentManualOrientation = next;
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeReaderManualOrientation(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
