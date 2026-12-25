/**
 * launchReadiness — Lightweight startup hydration signal so the animated
 * LaunchSplashOverlay stays up smoothly until HomeScreen's VerseCard summary
 * (live like count + cached background) finishes its initial load, preventing
 * the empty "0 likes / blank verse / empty recents" flash on cold launch.
 */
type Listener = () => void;

let verseReady = false;
const listeners = new Set<Listener>();

export function markLaunchVerseReady(): void {
  if (verseReady) return;
  verseReady = true;
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {}
  });
}

export function isLaunchVerseReady(): boolean {
  return verseReady;
}

export function subscribeLaunchReadiness(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
