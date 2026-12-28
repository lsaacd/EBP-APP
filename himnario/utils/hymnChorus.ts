/**
 * hymnChorus — Single source of truth for detecting, stripping, and formatting
 * chorus stanzas (plain, 1st/2nd/3rd, Spanish & English ordinals, and distinct
 * second choruses) across the Reader, Projector, Peek Preview, PDF Studio,
 * Feedback Tags, and Daily Hymn Widget.
 *
 * Handles every variant across all 761 hymns & estribillos:
 *  - Plain: `CORO:`, `Coro:`, `CORO`, `CORO:¡Oh ciudad!`, `CHORUS:`, `Chorus:`
 *  - Prefix ordinals: `1er. CORO:`, `2do. CORO:`, `2º Coro:`, `2º CORO:`,
 *    `2º. Coro:`, `2° CORO:`, `2NDO CORO:`, `1st CHORUS:`, `2nd CHORUS:`, `2ND CHORUS:`
 *  - Suffix ordinals: `CORO: (2):`, `CORO (2):`, `CORO 2:`, `CHORUS: (2):`
 *  - Distinct unlabeled 2nd chorus in multi-chorus hymns (#185, #546, #552)
 *  - Word-boundary safe: never false-matches normal lyrics like "Coronados..." (#217)
 */

export type HymnChorusLang = 'es' | 'en';

export const CORO_RE =
  /^((?:(?:\d+\s*(?:[º°ª]|er|do|ro|to|ndo|st|nd|rd|th)?\.?\s*|(?:primer[oa]?|segund[oa]|tercer[oa]?|first|second|third)\s+))?(?:coro|chorus)(?:\s*:?\s*\(\d+\)|\s+\d+)?)(?=\s*[:\n]|\s+$|$|\s+)(?:\s*:)?[ \t]*(?:\r?\n)?/i;

export interface ParsedHymnStanza {
  isCoro: boolean;
  text: string;
  verseNum: number;
  coroLabel?: string;
  coroOrdinal?: number | null;
}

export interface ParseHymnStanzasOptions {
  /** Strips leading verse digits like `1. ` or `2) ` from non-chorus stanzas (used in Projector). */
  stripLeadingVerseNumbers?: boolean;
}

/** Extracts an explicit numeric chorus ordinal (`1`, `2`, `3`, ...) from a matched raw header. */
export function extractChorusOrdinal(rawLabel?: string): number | null {
  if (!rawLabel) return null;
  const s = rawLabel.trim();
  const numMatch = s.match(/(\d+)/);
  if (numMatch) {
    const n = parseInt(numMatch[1], 10);
    if (n >= 1 && n <= 9) return n;
  }
  if (/^(?:primer[oa]?|first)\b/i.test(s)) return 1;
  if (/^(?:segund[oa]|second)\b/i.test(s)) return 2;
  if (/^(?:tercer[oa]?|third)\b/i.test(s)) return 3;
  return null;
}

/** Infers language from a raw chorus header when callers do not pass explicit `hymnLanguage`. */
export function inferChorusLang(rawLabel?: string): HymnChorusLang {
  return rawLabel && /\bchorus\b/i.test(rawLabel) ? 'en' : 'es';
}

/**
 * Normalizes any chorus header into a crisp editorial uppercase label:
 *  - ES: `CORO`, `1° CORO`, `2° CORO`, `3° CORO`
 *  - EN: `CHORUS`, `1ST CHORUS`, `2ND CHORUS`, `3RD CHORUS`
 */
export function formatChorusLabel(
  rawLabel: string | undefined,
  hymnLanguage?: HymnChorusLang,
  fallbackOrdinal?: number | null,
): string {
  const lang = hymnLanguage ?? inferChorusLang(rawLabel);
  const ord = extractChorusOrdinal(rawLabel) ?? fallbackOrdinal ?? null;
  if (lang === 'en') {
    if (!ord) return 'CHORUS';
    const suf = ord === 1 ? 'ST' : ord === 2 ? 'ND' : ord === 3 ? 'RD' : 'TH';
    return `${ord}${suf} CHORUS`;
  }
  if (!ord) return 'CORO';
  return `${ord}° CORO`;
}

/** Short chip label for Projector slide pills (`C`, `C1`, `C2`, ...). */
export function formatChorusChipLabel(coroOrdinal?: number | null): string {
  return coroOrdinal && coroOrdinal >= 1 ? `C${coroOrdinal}` : 'C';
}

/** Title-cased section chip label for Feedback error tags (`Coro`, `2° Coro`, `Chorus`, `2nd Chorus`). */
export function formatChorusSectionTag(
  coroOrdinal: number | null | undefined,
  lang: HymnChorusLang,
): string {
  if (lang === 'en') {
    if (!coroOrdinal) return 'Chorus';
    const suf =
      coroOrdinal === 1 ? 'st' : coroOrdinal === 2 ? 'nd' : coroOrdinal === 3 ? 'rd' : 'th';
    return `${coroOrdinal}${suf} Chorus`;
  }
  if (!coroOrdinal) return 'Coro';
  return `${coroOrdinal}° Coro`;
}

/**
 * Parses raw hymn lyrics into structured stanzas & choruses.
 * Automatically promotes any distinct 2nd+ chorus in the same hymn that lacks an
 * explicit ordinal in source data (e.g. Hymns #185, #546, #552) to `2° CORO` / `2ND CHORUS`.
 */
export function parseHymnStanzas(
  lyrics: string | undefined,
  hymnLanguage?: HymnChorusLang,
  options?: ParseHymnStanzasOptions,
): ParsedHymnStanza[] {
  if (!lyrics) return [];
  const rawBlocks = String(lyrics)
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  let verseCounter = 0;
  let chorusCount = 0;
  let firstChorusNorm: string | null = null;
  const stripNums = Boolean(options?.stripLeadingVerseNumbers);

  return rawBlocks.map((block) => {
    const match = block.match(CORO_RE);
    if (match) {
      chorusCount += 1;
      const body = block.slice(match[0].length).trim() || block;
      const normBody = body.toLowerCase().replace(/\s+/g, ' ');
      if (firstChorusNorm === null) firstChorusNorm = normBody;
      const explicitOrd = extractChorusOrdinal(match[1]);
      const inferredOrd =
        explicitOrd === null && chorusCount >= 2 && normBody !== firstChorusNorm
          ? chorusCount
          : null;
      const coroOrdinal = explicitOrd ?? inferredOrd;
      return {
        isCoro: true,
        text: body,
        verseNum: 0,
        coroOrdinal,
        coroLabel: formatChorusLabel(match[1], hymnLanguage, inferredOrd),
      };
    }

    verseCounter += 1;
    const text = stripNums
      ? block.replace(/^\d+[.)\s-]+/, '').trim() || block
      : block;
    return {
      isCoro: false,
      text,
      verseNum: verseCounter,
    };
  });
}
