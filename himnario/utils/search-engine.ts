export interface SearchableHymn {
  id: string;
  number: number;
  title: string;
  lyrics?: string;
  categories?: string | readonly string[];
}

export type SearchField = 'all' | 'number' | 'title' | 'lyrics';

export interface SearchOptions {
  field?: SearchField;
  /**
   * When `false`, skips eager per-line lyric snippet extraction across all
   * matched hymns so callers using virtualized lists can compute snippets
   * lazily via `extractLyricSnippet()` only for visible rows. Defaults to `true`.
   */
  includeSnippets?: boolean;
}

export interface SearchResult<T extends SearchableHymn = SearchableHymn> {
  hymn: T;
  score: number;
  kind: string;
  snippet: string;
  /** True when the match came from lyrics (useful when `includeSnippets: false`). */
  matchedInLyrics?: boolean;
}

const NON_ASCII_RE = /[^\x00-\x7F]/;

export function normalize(s: unknown): string {
  const str = String(s ?? '');
  if (!str) return '';
  const folded = NON_ASCII_RE.test(str)
    ? str.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    : str;
  return folded
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

const containsToken = (text: string, token: string): boolean =>
  token.length <= 2 ? ` ${text} `.includes(` ${token} `) : text.includes(token);

// Reusable DP scratch rows so Levenshtein checks allocate zero arrays in hot loops.
let dpPrev = new Uint8Array(64);
let dpNext = new Uint8Array(64);

function ensureDpCapacity(size: number) {
  if (dpPrev.length < size) {
    dpPrev = new Uint8Array(size);
    dpNext = new Uint8Array(size);
  }
}

export function near(a: string, b: string, maxOverride?: number): boolean {
  if (a === b) return true;
  const limit = maxOverride ?? (a.length >= 8 ? 2 : 1);
  if (a.length < 3 || Math.abs(a.length - b.length) > limit) return false;
  if (maxOverride === undefined && a.length < 4) return false;

  if (a.length === b.length) {
    let diffCount = 0;
    let d0 = -1;
    let d1 = -1;
    for (let i = 0; i < a.length; i++) {
      if (a.charCodeAt(i) !== b.charCodeAt(i)) {
        if (diffCount === 0) d0 = i;
        else if (diffCount === 1) d1 = i;
        else break;
        diffCount++;
      }
    }
    if (
      diffCount === 2 &&
      d1 === d0 + 1 &&
      a.charCodeAt(d0) === b.charCodeAt(d1) &&
      a.charCodeAt(d1) === b.charCodeAt(d0)
    ) {
      return true;
    }
  }

  const bLen = b.length;
  ensureDpCapacity(bLen + 1);
  for (let j = 0; j <= bLen; j++) dpPrev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    dpNext[0] = i;
    let rowMin = i;
    const aCode = a.charCodeAt(i - 1);
    for (let j = 1; j <= bLen; j++) {
      const cost = aCode === b.charCodeAt(j - 1) ? 0 : 1;
      const del = dpPrev[j] + 1;
      const ins = dpNext[j - 1] + 1;
      const sub = dpPrev[j - 1] + cost;
      const val = del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub);
      dpNext[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > limit) return false;
    const swap = dpPrev;
    dpPrev = dpNext;
    dpNext = swap;
  }
  return dpPrev[bLen] <= limit;
}

/**
 * Extracts the best matching lyric line for a single hymn on demand.
 * Designed to be called lazily inside visible virtualized search rows instead
 * of across hundreds of off-screen search matches during typing.
 */
export function extractLyricSnippet(lyrics: string | undefined, rawQuery: string): string {
  if (!lyrics) return '';
  const q = normalize(rawQuery);
  if (!q) return '';
  const tokens = [...new Set(q.split(' '))].filter((t) => t.length > 2).slice(0, 12);
  const rawLines = String(lyrics).split('\n');
  let fallbackTokenLine = '';
  let firstCleanLine = '';

  for (let i = 0; i < rawLines.length; i++) {
    const cleaned = rawLines[i].replace(/^\/:\/|\/:\/$/g, '').trim();
    if (!cleaned) continue;
    if (!firstCleanLine) firstCleanLine = cleaned;
    const normLine = normalize(cleaned);
    if (normLine.includes(q)) return cleaned;
    if (!fallbackTokenLine && tokens.length > 0) {
      for (let j = 0; j < tokens.length; j++) {
        if (normLine.includes(tokens[j])) {
          fallbackTokenLine = cleaned;
          break;
        }
      }
    }
  }
  return fallbackTokenLine || firstCleanLine;
}

/**
 * Finds relaxed "Did you mean?" hymn title suggestions when a search yields zero matches.
 * Runs only on the empty-results screen (never during normal typing).
 */
export function findDidYouMean<T extends SearchableHymn>(
  hymns: readonly T[],
  rawQuery: string,
  limit = 3,
): T[] {
  const q = normalize(rawQuery);
  if (!q || q.length < 3 || /^\d+$/.test(q)) return [];
  const tokens = [...new Set(q.split(' '))].filter((t) => t.length >= 3).slice(0, 6);
  if (tokens.length === 0) return [];

  const scored: { hymn: T; score: number }[] = [];
  for (let i = 0; i < hymns.length; i++) {
    const h = hymns[i];
    const normTitle = normalize(h.title);
    if (!normTitle) continue;
    const words = normTitle.split(' ');
    let hits = 0;
    let bonus = 0;

    for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
      const tok = tokens[tIdx];
      let matched = false;
      for (let wIdx = 0; wIdx < words.length; wIdx++) {
        const w = words[wIdx];
        if (w.startsWith(tok) || (tok.length >= 4 && w.includes(tok.slice(0, 3)) && near(tok, w, 2))) {
          matched = true;
          bonus += w.startsWith(tok) ? 4 : 2;
          break;
        }
        if (tok.length >= 4 && near(tok, w, 2)) {
          matched = true;
          bonus += 1;
          break;
        }
      }
      if (matched) hits++;
    }

    if (hits > 0 && (tokens.length === 1 || hits >= Math.ceil(tokens.length * 0.5))) {
      scored.push({ hymn: h, score: hits * 10 + bonus });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.hymn.number - b.hymn.number);
  return scored.slice(0, limit).map((s) => s.hymn);
}

function normalizeCategories(categories: string | readonly string[] | undefined): string {
  if (!categories) return '';
  if (Array.isArray(categories)) return normalize(categories.join(' '));
  return normalize(String(categories));
}

export function create<T extends SearchableHymn>(hymns: readonly T[]) {
  const records = hymns.map((h) => {
    const title = normalize(h.title);
    const lyrics = normalize(h.lyrics ?? '');
    const tags = normalizeCategories(h.categories);
    const isExtra = String(h.id).startsWith('E');
    return {
      h,
      numStr: String(h.number),
      isExtra,
      title,
      lyrics,
      tags,
      // Pre-joined once so hot search loops never allocate giant concatenated strings.
      combined: `${title} ${lyrics} ${tags}`,
      words: title ? title.split(' ') : [],
    };
  });

  return function search(
    raw: string,
    { field = 'all', includeSnippets = true }: SearchOptions = {},
  ): SearchResult<T>[] {
    const q = normalize(raw);
    if (!q) {
      return hymns.map((h) => ({ hymn: h, score: 0, kind: '', snippet: '' }));
    }

    const numeric = String(raw)
      .trim()
      .match(/^(?:(himno|hymn|h|estribillo|coro|chorus|e)\s*#?\s*|#\s*)?(\d+)$/i);
    const tokens = [...new Set(q.split(' '))].slice(0, 20);
    const hasFuzzyToken = tokens.some((t) => t.length >= 4);
    const results: SearchResult<T>[] = [];

    if (numeric && (field === 'all' || field === 'number')) {
      const prefix = (numeric[1] || '').toLowerCase();
      const wantExtraOnly = ['e', 'estribillo', 'coro', 'chorus'].includes(prefix);
      const wantHymnOnly = ['h', 'himno', 'hymn'].includes(prefix);
      const n = String(Number(numeric[2]));

      for (let i = 0; i < records.length; i++) {
        const r = records[i];
        if ((wantExtraOnly && !r.isExtra) || (wantHymnOnly && r.isExtra)) continue;
        if (r.numStr === n) {
          results.push({
            hymn: r.h,
            score: 2000 + (r.isExtra ? 0 : 10),
            kind: 'Número exacto',
            snippet: '',
            matchedInLyrics: false,
          });
        } else if (r.numStr.startsWith(n)) {
          results.push({
            hymn: r.h,
            score: 800 - r.numStr.length,
            kind: 'Número similar',
            snippet: '',
            matchedInLyrics: false,
          });
        }
      }
    } else if (field !== 'number') {
      const titleOK = field === 'all' || field === 'title';
      const lyricOK = field === 'all' || field === 'lyrics';

      for (let i = 0; i < records.length; i++) {
        const r = records[i];
        let score = 0;
        let kind = '';
        let matchedInLyrics = false;

        if (titleOK && r.title === q) {
          score = 1900;
          kind = 'Título exacto';
        } else if (titleOK && r.title.startsWith(q)) {
          score = 1700;
          kind = 'Título';
        } else if (titleOK && r.title.includes(q)) {
          score = 1500;
          kind = 'Título';
        } else if (titleOK && tokens.every((t) => r.words.some((w) => w.startsWith(t)))) {
          score = 1300;
          kind = 'Palabras del título';
        } else if (lyricOK && r.lyrics.includes(q)) {
          score = 1000;
          kind = 'Coincidencia en la letra';
          matchedInLyrics = true;
        } else if (lyricOK && tokens.every((t) => containsToken(r.lyrics, t))) {
          score = 700;
          kind = 'Palabras en la letra';
          matchedInLyrics = true;
        } else if (
          field === 'all' &&
          tokens.every((t) => containsToken(r.combined, t))
        ) {
          score = 600;
          kind = 'Título, letra o categoría';
          matchedInLyrics = true;
        } else if (
          titleOK &&
          hasFuzzyToken &&
          tokens.every((t) => r.words.some((w) => w.startsWith(t) || near(t, w)))
        ) {
          score = 350;
          kind = 'Título aproximado';
        }

        if (score) {
          const snippet =
            includeSnippets && lyricOK && matchedInLyrics
              ? extractLyricSnippet(r.h.lyrics, raw)
              : '';
          results.push({ hymn: r.h, score, kind, snippet, matchedInLyrics });
        }
      }
    }

    return results.sort(
      (a, b) =>
        b.score - a.score ||
        Number(String(a.hymn.id).startsWith('E')) - Number(String(b.hymn.id).startsWith('E')) ||
        a.hymn.number - b.hymn.number
    );
  };
}

export function ranges(text: string, query: string): [number, number][] {
  const terms = normalize(query)
    .split(' ')
    .filter((t) => t.length > 1);
  if (terms.length === 0 || !text) return [];

  const map: [number, number][] = [];
  const chars: string[] = [];
  let offset = 0;

  for (const c of text) {
    const clean = c
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    for (const ch of clean) {
      chars.push(/[a-z0-9]/.test(ch) ? ch : ' ');
      map.push([offset, offset + c.length]);
    }
    offset += c.length;
  }

  const flat = chars.join('');
  const hits: [number, number][] = [];

  for (const term of terms) {
    let pos = flat.indexOf(term);
    while (pos !== -1) {
      if (
        term.length > 2 ||
        (!/[a-z0-9]/.test(flat[pos - 1] || ' ') &&
          !/[a-z0-9]/.test(flat[pos + term.length] || ' '))
      ) {
        hits.push([map[pos][0], map[pos + term.length - 1][1]]);
      }
      pos = flat.indexOf(term, pos + term.length);
    }
  }

  hits.sort((a, b) => a[0] - b[0]);
  return hits.reduce<[number, number][]>((out, hit) => {
    const last = out[out.length - 1];
    if (last && hit[0] <= last[1]) {
      last[1] = Math.max(last[1], hit[1]);
    } else {
      out.push([hit[0], hit[1]]);
    }
    return out;
  }, []);
}

export interface TextSegment {
  text: string;
  highlight: boolean;
}

export function segmentTextByRanges(text: string, query: string): TextSegment[] {
  if (!text) return [];
  const matchRanges = ranges(text, query);
  if (matchRanges.length === 0) {
    return [{ text, highlight: false }];
  }

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const [start, end] of matchRanges) {
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), highlight: false });
    }
    if (end > start) {
      segments.push({ text: text.slice(start, end), highlight: true });
    }
    cursor = Math.max(cursor, end);
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlight: false });
  }

  return segments;
}

