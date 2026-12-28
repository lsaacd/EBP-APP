/**
 * Repeat-mark display formatting for hymn lyrics across Reader, Preview,
 * Projector, Share/Copy, and PDF Export.
 *
 * Keeps source hymnal data untouched while letting readers choose between:
 * - `'slash-colon'` (`/:/`) — default app style
 * - `'slashes'` (`//`) — classic double-slash style
 * - `'colons'` (`::`) — printed hymnal double-colon style (e.g. `::Cuando Cristo venga::`)
 *
 * Preserves URLs (`https://`) and triple/quadruple repeat markers (`///`, `////`, `:::`)
 * such as `///Amén///` and `////Alabaré////`.
 */
export type ReaderRepeatMarkStyle = 'slash-colon' | 'slashes' | 'colons';

export const DEFAULT_READER_REPEAT_MARK_STYLE: ReaderRepeatMarkStyle = 'slash-colon';

export const REPEAT_MARK_SYMBOLS: Record<ReaderRepeatMarkStyle, string> = {
  'slash-colon': '/:/',
  slashes: '//',
  colons: '::',
};

export function isValidRepeatMarkStyle(value: unknown): value is ReaderRepeatMarkStyle {
  return value === 'slash-colon' || value === 'slashes' || value === 'colons';
}

// Zero-lookbehind alternation (100% safe across Hermes, JSC, V8, and Safari):
// Preserves URLs, CORO:/CHORUS: labels, and 3+ repeat sequences (`///`, `////`, `:::`),
// then normalizes every 2× repeat delimiter (`/:/`, `//:`, `://`, `: //`, `//`, `::`, `/:`, `:/`, `: /`).
const REPEAT_TOKEN_RE =
  /https?:\/\/|\b(?:coro|chorus)[ \t]*:|\/{3,}|:{3,}|\/:\/|\/\/:|:[ \t]?\/\/|\/\/|::|\/:|:[ \t]?\//gi;

const PRESERVE_TOKEN_RE = /^(?:https?:\/\/|\/{3,}|:{3,}|(?:coro|chorus)[ \t]*:)$/i;

export function formatRepeatMarks(
  text: string,
  style: ReaderRepeatMarkStyle = DEFAULT_READER_REPEAT_MARK_STYLE,
): string {
  if (!text) return text;
  const symbol = REPEAT_MARK_SYMBOLS[style] ?? REPEAT_MARK_SYMBOLS[DEFAULT_READER_REPEAT_MARK_STYLE];
  return text.replace(REPEAT_TOKEN_RE, (token) =>
    PRESERVE_TOKEN_RE.test(token) ? token : symbol,
  );
}
