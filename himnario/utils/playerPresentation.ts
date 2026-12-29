/** Nested hymn screens should replace one another, never stack native sheets. */
export function lyricsNavigation(
  pathname: string,
  hymnId: string,
): 'none' | 'replace' | 'push' {
  if (pathname === `/hymn/${hymnId}`) return 'none';
  return pathname.startsWith('/hymn/') ? 'replace' : 'push';
}

/** True when the player should use the 2-column sideways layout (art left, controls right). */
export function isLandscapePlayerViewport(width: number, height: number): boolean {
  return width > height && width >= 560;
}

/** Reserve controls/safe areas before choosing the portrait artwork's deterministic frame. */
export function expandedArtworkFrame(
  width: number,
  height: number,
  top: number,
  bottom: number,
  hasError: boolean,
) {
  // Handle (17), top bar (66), margins, info, progress, playback and actions.
  const fixedControlsHeight = 474 + (hasError ? 80 : 0);
  const size = Math.min(
    width - 56,
    Math.max(120, height - top - bottom - fixedControlsHeight),
    500,
  );
  return { x: (width - size) / 2, y: top + 83, width: size, height: size };
}

/**
 * Compute deterministic left-column square artwork bounds for the 2-column
 * landscape MusicPlayer (works across iPhone SE → Pro Max and iPad landscape).
 */
export function expandedLandscapeArtworkFrame(
  width: number,
  height: number,
  top: number,
  bottom: number,
  left: number,
  right: number,
) {
  const padL = Math.max(left, 20);
  const padR = Math.max(right, 20);
  const topBarHeight = top + 52;
  const padB = Math.max(bottom, 14);
  const usableW = Math.max(320, width - padL - padR);
  const usableH = Math.max(160, height - topBarHeight - padB);
  const leftColumnWidth = Math.floor(usableW * 0.37);
  const size = Math.max(140, Math.min(leftColumnWidth, usableH - 12, 340));
  const x = padL + Math.max(0, Math.floor((leftColumnWidth - size) / 2));
  const y = topBarHeight + Math.max(0, Math.floor((usableH - size) / 2));
  return {
    x,
    y,
    width: size,
    height: size,
    leftColumnWidth,
    topBarHeight,
    padLeft: padL,
    padRight: padR,
    padBottom: padB,
  };
}
