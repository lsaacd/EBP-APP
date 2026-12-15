/**
 * Pure typography layout helpers for the Hymn Reader:
 *  - Selecting the widest candidate lines across an entire hymn (verses + choruses)
 *    for exact native CoreText/Android width measurement.
 *  - Deterministic frame-0 font-size estimation so every hymn fits its longest line
 *    on a single line uniformly with zero unwanted wraps (used on frame 0, during
 *    120fps PageFlipTransition neighbor previews, and in HymnPeekPreview).
 *  - Exact conversion from native measured probe width to a single uniform font size.
 */
import type { ReaderFontStyle } from '../theme/fonts';

export const AUTO_FIT_PROBE_FONT_SIZE = 18;
export const MIN_AUTO_FIT_FONT_PX = 11;
export const MAX_AUTO_FIT_PHONE_PX = 28;
export const MAX_AUTO_FIT_TABLET_PX = 34;

export interface AutoFitLineCandidate {
  text: string;
  isCoro: boolean;
}

/**
 * Relative horizontal advance factor per font style (calibrated to iOS CoreText
 * average em-widths for Spanish/English devotional poetry at 16–22pt).
 */
const FONT_WIDTH_FACTORS: Record<ReaderFontStyle, number> = {
  serif: 0.495,
  sans: 0.515,
  rounded: 0.525,
  avenir: 0.535,
  iowan: 0.525,
  seravek: 0.5,
  charter: 0.53,
  georgia: 0.545,
  palatino: 0.515,
};

const WIDE_CHARS = new Set([
  'M', 'W', 'm', 'w', 'G', 'O', 'Q', 'D', 'H', 'N', 'U', 'Ó', 'Ú', 'Ñ', 'Á', 'É', 'Í', '—',
]);
const NARROW_CHARS = new Set([
  'i', 'l', 'I', 'j', 't', 'f', 'r', '!', '¡', '.', ',', ';', ':', "'", '"', '(', ')', '/', '|', '1',
]);

/**
 * Computes a weighted horizontal advance score (in average lowercase-em units)
 * for a single lyric line so we can reliably rank candidate widest lines across
 * all stanzas before native measurement.
 */
export function estimateLineWidthUnits(
  line: string,
  letterSpacingPct = 0,
  wordSpacingPct = 0,
  isCoro = false,
): number {
  const clean = line.trim();
  if (!clean) return 0;

  const letterDelta = letterSpacingPct / 100;
  // Matches `renderWordSpacedLine`: extra space kerning is `fontSize * 0.42 * (wordSpacingPct / 100)`
  const spaceUnit = Math.max(0.18, 0.48 + 0.42 * (wordSpacingPct / 100));

  let units = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (ch === ' ') {
      units += spaceUnit;
    } else if (WIDE_CHARS.has(ch)) {
      units += 1.32;
    } else if (NARROW_CHARS.has(ch)) {
      units += 0.5;
    } else if (ch >= 'A' && ch <= 'Z') {
      units += 1.16;
    } else {
      units += 0.96;
    }
    units += letterDelta;
  }

  // Italic chorus glyphs carry a slight slant overhang on the final glyph
  return Math.max(0.5, isCoro ? units * 1.015 : units);
}

/**
 * Picks up to `count` widest unique non-empty lines from a list of hymn lines
 * (either plain strings or `{ text, isCoro }` candidates). Probing the top 3
 * guarantees we catch the true CoreText widest line even when glyph metrics
 * swap rank slightly between serif, sans, and geometric typefaces.
 */
export function findWidestCandidateLines(
  lines: readonly (string | AutoFitLineCandidate)[],
  count = 3,
  letterSpacingPct = 0,
  wordSpacingPct = 0,
): AutoFitLineCandidate[] {
  const seen = new Set<string>();
  const scored: { item: AutoFitLineCandidate; score: number }[] = [];

  for (const raw of lines) {
    const text = (typeof raw === 'string' ? raw : raw.text).trim();
    if (!text) continue;
    const isCoro = typeof raw === 'string' ? false : Boolean(raw.isCoro);
    const dedupeKey = `${isCoro ? 'c' : 'v'}:${text}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    scored.push({
      item: { text, isCoro },
      score: estimateLineWidthUnits(text, letterSpacingPct, wordSpacingPct, isCoro),
    });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, Math.max(1, count)).map((entry) => entry.item);
}

/**
 * Pure frame-0 estimator for the largest uniform font size where the widest line
 * fits within `availableWidth` without wrapping onto a second line.
 */
export function estimateAutoFitFontSize(params: {
  lines: readonly (string | AutoFitLineCandidate)[];
  availableWidth: number;
  fontStyle: ReaderFontStyle;
  boldText: boolean;
  letterSpacingPct?: number;
  wordSpacingPct?: number;
  minPx?: number;
  maxPx?: number;
  safetyPx?: number;
}): number {
  const {
    lines,
    availableWidth,
    fontStyle,
    boldText,
    letterSpacingPct = 0,
    wordSpacingPct = 0,
    minPx = MIN_AUTO_FIT_FONT_PX,
    maxPx = MAX_AUTO_FIT_PHONE_PX,
    safetyPx = 8,
  } = params;

  const usable = Math.max(120, availableWidth - safetyPx);
  const candidates = findWidestCandidateLines(lines, 1, letterSpacingPct, wordSpacingPct);
  if (candidates.length === 0) return Math.min(maxPx, Math.max(minPx, 22));

  const widest = candidates[0];
  const units = estimateLineWidthUnits(
    widest.text,
    letterSpacingPct,
    wordSpacingPct,
    widest.isCoro,
  );
  const fontFactor = FONT_WIDTH_FACTORS[fontStyle] ?? 0.52;
  const boldFactor = boldText ? 1.06 : 1.0;
  // Estimate horizontal width per 1px of fontSize
  const widthPerPx = Math.max(1, units * fontFactor * boldFactor);
  const raw = Math.floor(usable / widthPerPx);
  return Math.min(maxPx, Math.max(minPx, raw));
}

/**
 * Converts an exact native CoreText / Android measured line width (at `probeFontSize`)
 * into the largest uniform integer font size guaranteed to stay on a single line.
 */
export function computeExactFitFontSize(params: {
  measuredWidth: number;
  probeFontSize?: number;
  availableWidth: number;
  minPx?: number;
  maxPx?: number;
  safetyPx?: number;
}): number {
  const {
    measuredWidth,
    probeFontSize = AUTO_FIT_PROBE_FONT_SIZE,
    availableWidth,
    minPx = MIN_AUTO_FIT_FONT_PX,
    maxPx = MAX_AUTO_FIT_PHONE_PX,
    safetyPx = 8,
  } = params;

  if (!Number.isFinite(measuredWidth) || measuredWidth <= 0) {
    return Math.min(maxPx, Math.max(minPx, 22));
  }
  const usable = Math.max(120, availableWidth - safetyPx);
  const raw = Math.floor((usable / measuredWidth) * probeFontSize);
  return Math.min(maxPx, Math.max(minPx, raw));
}

/**
 * Builds a stable cache key for native probe measurements so stale measurements
 * from a previous hymn, font, or spacing never bleed into the active view.
 */
export function buildAutoFitProbeKey(params: {
  candidates: readonly AutoFitLineCandidate[];
  fontStyle: ReaderFontStyle;
  boldText: boolean;
  letterSpacingPct: number;
  wordSpacingPct: number;
}): string {
  const { candidates, fontStyle, boldText, letterSpacingPct, wordSpacingPct } = params;
  const linesSig = candidates.map((c) => `${c.isCoro ? 'c' : 'v'}:${c.text}`).join('\u001f');
  return `${fontStyle}|${boldText ? '1' : '0'}|${letterSpacingPct}|${wordSpacingPct}|${linesSig}`;
}
