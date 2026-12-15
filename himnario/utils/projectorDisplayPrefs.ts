/**
 * Pure persisted preferences model for Sanctuary Presentation Mode (`ProjectorModal`).
 *
 * Controls what elements are visible on the projected slide (Eye / Display popover)
 * and worship-presentation typography helpers (ALL CAPS, alignment, auto-fit 1-line).
 */

export interface ProjectorDisplayPrefs {
  /** Show Hymn Number + Title (Slide 1 full header & Slide 2+ running header). */
  showHeader: boolean;
  /** Show borderless ESTROFA N / CORO stanza cue above lyrics. */
  showStanzaLabel: boolean;
  /** Show top 2.5 pt Sacred Ink slide-progress hairline. */
  showProgress: boolean;
  /** Show subtle bottom watermark when controls auto-hide. */
  showWatermark: boolean;
  /** Show operator-only "Siguiente" next-stanza whisper inside the dock. */
  showNextWhisper: boolean;
  /** Automatically fade controls after 4 s of inactivity. */
  autoHideControls: boolean;
  /** Render projected lyrics in ALL CAPS (ProPresenter / sanctuary style). */
  uppercaseLyrics: boolean;
}

export const DEFAULT_PROJECTOR_DISPLAY_PREFS: ProjectorDisplayPrefs = {
  showHeader: true,
  showStanzaLabel: true,
  showProgress: true,
  showWatermark: true,
  showNextWhisper: true,
  autoHideControls: true,
  uppercaseLyrics: false,
};

export const PROJECTOR_DISPLAY_PREFS_KEY = '@himnario_projector_display_prefs_v1';

/** Safely parses a JSON blob from AsyncStorage, merging with defaults. */
export function parseProjectorDisplayPrefs(raw: string | null | undefined): ProjectorDisplayPrefs {
  if (!raw) return { ...DEFAULT_PROJECTOR_DISPLAY_PREFS };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_PROJECTOR_DISPLAY_PREFS };
    }
    return {
      showHeader:
        typeof parsed.showHeader === 'boolean'
          ? parsed.showHeader
          : DEFAULT_PROJECTOR_DISPLAY_PREFS.showHeader,
      showStanzaLabel:
        typeof parsed.showStanzaLabel === 'boolean'
          ? parsed.showStanzaLabel
          : DEFAULT_PROJECTOR_DISPLAY_PREFS.showStanzaLabel,
      showProgress:
        typeof parsed.showProgress === 'boolean'
          ? parsed.showProgress
          : DEFAULT_PROJECTOR_DISPLAY_PREFS.showProgress,
      showWatermark:
        typeof parsed.showWatermark === 'boolean'
          ? parsed.showWatermark
          : DEFAULT_PROJECTOR_DISPLAY_PREFS.showWatermark,
      showNextWhisper:
        typeof parsed.showNextWhisper === 'boolean'
          ? parsed.showNextWhisper
          : DEFAULT_PROJECTOR_DISPLAY_PREFS.showNextWhisper,
      autoHideControls:
        typeof parsed.autoHideControls === 'boolean'
          ? parsed.autoHideControls
          : DEFAULT_PROJECTOR_DISPLAY_PREFS.autoHideControls,
      uppercaseLyrics:
        typeof parsed.uppercaseLyrics === 'boolean'
          ? parsed.uppercaseLyrics
          : DEFAULT_PROJECTOR_DISPLAY_PREFS.uppercaseLyrics,
    };
  } catch {
    return { ...DEFAULT_PROJECTOR_DISPLAY_PREFS };
  }
}

/** Returns true when any display-visibility option differs from its default. */
export function hasCustomProjectorDisplayPrefs(prefs: ProjectorDisplayPrefs): boolean {
  return (
    prefs.showHeader !== DEFAULT_PROJECTOR_DISPLAY_PREFS.showHeader ||
    prefs.showStanzaLabel !== DEFAULT_PROJECTOR_DISPLAY_PREFS.showStanzaLabel ||
    prefs.showProgress !== DEFAULT_PROJECTOR_DISPLAY_PREFS.showProgress ||
    prefs.showWatermark !== DEFAULT_PROJECTOR_DISPLAY_PREFS.showWatermark ||
    prefs.showNextWhisper !== DEFAULT_PROJECTOR_DISPLAY_PREFS.showNextWhisper ||
    prefs.autoHideControls !== DEFAULT_PROJECTOR_DISPLAY_PREFS.autoHideControls
  );
}
