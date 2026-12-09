/**
 * useAccessibilityPrefs — Shared module-level store for iOS/Android system
 * Reduce Transparency and Reduce Motion accessibility settings.
 *
 * Uses a single native AccessibilityInfo subscription shared across all
 * GlassSurface, MiniPlayer, DialRuler, and formSheet instances (zero listener churn).
 */
import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

export interface AccessibilityPrefs {
  reduceTransparency: boolean;
  reduceMotion: boolean;
}

let snapshot: AccessibilityPrefs = {
  reduceTransparency: false,
  reduceMotion: false,
};

let initialized = false;
const listeners = new Set<() => void>();

function emit(patch: Partial<AccessibilityPrefs>) {
  const next: AccessibilityPrefs = { ...snapshot, ...patch };
  if (
    next.reduceTransparency === snapshot.reduceTransparency &&
    next.reduceMotion === snapshot.reduceMotion
  ) {
    return;
  }
  snapshot = next;
  listeners.forEach((cb) => cb());
}

function ensureInitialized() {
  if (initialized || Platform.OS === 'web') return;
  initialized = true;

  try {
    if (typeof AccessibilityInfo.isReduceTransparencyEnabled === 'function') {
      void AccessibilityInfo.isReduceTransparencyEnabled()
        .then((enabled) => emit({ reduceTransparency: Boolean(enabled) }))
        .catch(() => {});
    }
    if (typeof AccessibilityInfo.isReduceMotionEnabled === 'function') {
      void AccessibilityInfo.isReduceMotionEnabled()
        .then((enabled) => emit({ reduceMotion: Boolean(enabled) }))
        .catch(() => {});
    }

    AccessibilityInfo.addEventListener('reduceTransparencyChanged', (enabled) => {
      emit({ reduceTransparency: Boolean(enabled) });
    });
    AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      emit({ reduceMotion: Boolean(enabled) });
    });
  } catch {
    // Older/mock environments without AccessibilityInfo listeners
  }
}

function subscribe(cb: () => void) {
  ensureInitialized();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot(): AccessibilityPrefs {
  return snapshot;
}

export function useAccessibilityPrefs(): AccessibilityPrefs {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
