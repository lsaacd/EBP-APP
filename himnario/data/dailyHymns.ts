/**
 * dailyHymns — Deterministic daily hymn rotation across all 637 official hymns
 * and poetic excerpt extraction for the Home Screen & Lock Screen "Himno del Día" widget.
 *
 * - Uses the exact same DST-immune `getLocalDayNumber` calendar index as `dailyVerses.ts`.
 * - Coprime stride permutation (`197`, gcd(197, 637) = 1 since 637 = 7² × 13) visits all
 *   637 official hymns in varied order with zero repeats across 637 consecutive days.
 * - Prefers the Chorus (`CORO` / `CHORUS`) for compact Small / Medium / Lock Screen layouts,
 *   falling back cleanly to Estrofa 1 when a hymn has no chorus.
 */
import type { Language } from '../context/LanguageContext';
import { hymnsData } from './alabanzasPaginas';
import { getLocalizedHymn } from './alabanzasEnglish';
import { hasHymnAudio } from './audioRegistry';
import { getLocalDayNumber } from './dailyVerses';
import type { DailyHymnWidgetProps } from '../widgets/DailyHymnWidget';

const CORO_HEADER_RE =
  /^((?:\d+\s*(?:er|do|ro|to|ndo|st|nd|rd|th)?\.?\s*)?(?:coro|chorus))[:\s]*/i;
const LEADING_VERSE_NUM_RE = /^\d+[.)\s-]+/;
const REPEAT_MARKERS_RE = /\/:\/|\/:|:\//g;

/** Coprime with 637 (7² × 13) so the daily sequence is a full 637-day bijection. */
const DAILY_STRIDE = 197;
const DAILY_OFFSET = 41;

export interface DailyHymnRecord {
  id: string;
  number: number;
  title: string;
  categories: string;
  lyrics: string;
  hasAudio: boolean;
}

export interface DailyHymnExcerpt {
  /** Minimal 2-line poetic couplet for Small & Medium widgets (spacious, zero wall-of-text). */
  shortCouplet: string;
  /** Compact 4-line poetic snippet (prefers CORO when available, else Estrofa 1). */
  featuredText: string;
  /** Label for the featured snippet (`CORO` / `CHORUS` / `ESTROFA 1` / `VERSE 1`). */
  featuredLabel: string;
  /** True when the featured snippet is a chorus (renders in italic serif). */
  featuredItalic: boolean;
  /** First verse lines for Large / iPad Extra Large layouts. */
  stanzaOneText: string;
  /** Second section (Chorus if present, otherwise Verse 2) for Large / iPad layouts. */
  secondSectionText: string;
  /** Label for second section (`CORO` / `CHORUS` / `2`). */
  secondSectionLabel: string;
  /** True when second section is a chorus (renders in italic serif). */
  secondSectionItalic: boolean;
}

const OFFICIAL_HYMNS: readonly DailyHymnRecord[] = (hymnsData as any[])
  .filter((h) => h && h.id != null && typeof h.lyrics === 'string' && h.lyrics.trim().length > 0)
  .map((h) => ({
    id: String(h.id),
    number: Number(h.number) || Number(h.id) || 0,
    title: String(h.title || '').trim(),
    categories: String(h.categories || '').trim(),
    lyrics: String(h.lyrics || ''),
    hasAudio: hasHymnAudio(String(h.id)),
  }));

function cleanPoeticLine(line: string): string {
  return line
    .replace(REPEAT_MARKERS_RE, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function cleanStanzaLines(block: string, isCoro: boolean): string[] {
  const stripped = isCoro
    ? block.replace(CORO_HEADER_RE, '').trim()
    : block.replace(LEADING_VERSE_NUM_RE, '').trim();
  return stripped
    .split(/\r?\n/)
    .map(cleanPoeticLine)
    .filter((line) => line.length > 0);
}

/**
 * Parses a hymn's lyrics into clean, widget-ready poetic excerpts.
 * Prefers the Chorus (`CORO` / `CHORUS`) for the featured snippet when present.
 */
export function extractDailyHymnExcerpt(
  lyrics: string,
  hymnLang: 'es' | 'en',
): DailyHymnExcerpt {
  const isEn = hymnLang === 'en';
  const rawBlocks = String(lyrics || '')
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  let stanzaOneLines: string[] = [];
  let stanzaTwoLines: string[] = [];
  let chorusLines: string[] = [];

  for (const block of rawBlocks) {
    const isCoro = CORO_HEADER_RE.test(block);
    const lines = cleanStanzaLines(block, isCoro);
    if (!lines.length) continue;

    if (isCoro) {
      if (!chorusLines.length) chorusLines = lines;
    } else if (!stanzaOneLines.length) {
      stanzaOneLines = lines;
    } else if (!stanzaTwoLines.length) {
      stanzaTwoLines = lines;
    }
  }

  // Fallback if a hymn only had a single unsplit block
  if (!stanzaOneLines.length && chorusLines.length) {
    stanzaOneLines = chorusLines;
  }

  const hasUsableChorus = chorusLines.length >= 2;
  const featuredLines = hasUsableChorus
    ? chorusLines.slice(0, 4)
    : stanzaOneLines.slice(0, 4);

  // Clean 2-line poetic couplet for Small & Medium cards (finishes cleanly without dangling commas)
  const coupletLines = featuredLines.slice(0, 2).map((line, idx, arr) =>
    idx === arr.length - 1 ? line.replace(/[,;:]+$/, '.') : line,
  );

  const secondLines = hasUsableChorus
    ? chorusLines.slice(0, 5)
    : stanzaTwoLines.slice(0, 5);

  return {
    shortCouplet: coupletLines.join('\n'),
    featuredText: featuredLines.join('\n'),
    featuredLabel: hasUsableChorus
      ? isEn
        ? 'CHORUS'
        : 'CORO'
      : isEn
        ? 'VERSE 1'
        : 'ESTROFA 1',
    featuredItalic: hasUsableChorus,
    stanzaOneText: stanzaOneLines.slice(0, 5).join('\n'),
    secondSectionText: secondLines.join('\n'),
    secondSectionLabel: hasUsableChorus
      ? isEn
        ? 'CHORUS'
        : 'CORO'
      : secondLines.length > 0
        ? '2'
        : '',
    secondSectionItalic: hasUsableChorus,
  };
}

/**
 * Returns the deterministic Hymn of the Day for any local calendar date.
 * Visits all 637 official hymns before repeating.
 */
export function getDailyHymn(date = new Date()): {
  dayIndex: number;
  hymn: DailyHymnRecord;
} {
  const dayNumber = getLocalDayNumber(date);
  const len = OFFICIAL_HYMNS.length;
  const dayIndex = (((dayNumber * DAILY_STRIDE + DAILY_OFFSET) % len) + len) % len;
  return { dayIndex, hymn: OFFICIAL_HYMNS[dayIndex] };
}

/**
 * Builds the serialized props payload for `DailyHymnWidget` (iOS & Android).
 */
export function buildDailyHymnWidgetProps(
  date: Date,
  uiLanguage: Language,
  hymnLanguage: Language = 'es',
): DailyHymnWidgetProps {
  const effectiveHymnLang: 'es' | 'en' = hymnLanguage === 'en' ? 'en' : 'es';
  const isUiEn = uiLanguage === 'en';
  const { hymn } = getDailyHymn(date);
  const localized = getLocalizedHymn(hymn, effectiveHymnLang);
  const excerpt = extractDailyHymnExcerpt(localized.lyrics, effectiveHymnLang);
  const primaryCategory = hymn.categories
    ? hymn.categories.split(',')[0].trim()
    : '';

  return {
    hymnId: hymn.id,
    eyebrow: isUiEn ? 'HYMN OF THE DAY' : 'HIMNO DEL DÍA',
    numberLabel: isUiEn ? `Hymn ${hymn.number}` : `Himno ${hymn.number}`,
    title: localized.title || hymn.title,
    category: primaryCategory,
    shortCouplet: excerpt.shortCouplet,
    featuredText: excerpt.featuredText,
    featuredLabel: excerpt.featuredLabel,
    featuredItalic: excerpt.featuredItalic,
    stanzaOneText: excerpt.stanzaOneText,
    stanzaOneLabel: isUiEn ? '1' : '1',
    secondSectionText: excerpt.secondSectionText,
    secondSectionLabel: excerpt.secondSectionLabel,
    secondSectionItalic: excerpt.secondSectionItalic,
    hasAudio: hymn.hasAudio,
    brandLabel: 'El Buen Pastor',
    deepLinkUrl: `el-buen-pastor-himnario://hymn/${encodeURIComponent(hymn.id)}`,
  };
}
