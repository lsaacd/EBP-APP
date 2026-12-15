/**
 * Structured recent search entries for HymnSearchOverlay.
 *
 * Mirrors Spotify / Apple Music / YouTube Music recents:
 * - Opening or playing a hymn from search records the actual hymn (`# · Title`)
 *   for 1-tap direct open instead of saving unfinished half-typed query strings.
 * - Explicitly submitting a non-number search via keyboard records a text query.
 * - Backward-compatible with legacy `string[]` payloads saved in AsyncStorage.
 */

export const RECENT_SEARCHES_STORAGE_KEY = '@ebp_recent_searches';
export const MAX_RECENT_SEARCHES = 6;

export type RecentSearchEntry =
  | {
      type: 'hymn';
      id: string;
      number: string;
      title: string;
      isChorus?: boolean;
    }
  | {
      type: 'query';
      term: string;
    };

export function getRecentSearchKey(entry: RecentSearchEntry): string {
  return entry.type === 'hymn'
    ? `h:${entry.id}`
    : `q:${entry.term.trim().toLowerCase()}`;
}

export function parseStoredRecentSearches(raw: string | null): RecentSearchEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: RecentSearchEntry[] = [];
    for (const item of parsed) {
      let entry: RecentSearchEntry | null = null;
      if (typeof item === 'string') {
        const clean = item.trim();
        if (clean) {
          entry = { type: 'query', term: clean };
        }
      } else if (item && typeof item === 'object') {
        if (
          item.type === 'hymn' &&
          typeof item.id === 'string' &&
          item.id.trim() &&
          typeof item.title === 'string' &&
          item.title.trim()
        ) {
          entry = {
            type: 'hymn',
            id: item.id.trim(),
            number: String(item.number ?? '').trim(),
            title: item.title.trim(),
            isChorus: Boolean(item.isChorus ?? item.id.trim().startsWith('E')),
          };
        } else if (
          item.type === 'query' &&
          typeof item.term === 'string' &&
          item.term.trim()
        ) {
          entry = { type: 'query', term: item.term.trim() };
        }
      }
      if (!entry) continue;
      const key = getRecentSearchKey(entry);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(entry);
      if (out.length >= MAX_RECENT_SEARCHES) break;
    }
    return out;
  } catch {
    return [];
  }
}

export function recordRecentHymnEntry(
  prev: RecentSearchEntry[],
  hymn: { id: string | number; number: string | number; title: string },
): RecentSearchEntry[] {
  const id = String(hymn.id ?? '').trim();
  const title = String(hymn.title ?? '').trim();
  if (!id || !title) return prev;
  const num = String(hymn.number ?? '').trim();
  const nextEntry: RecentSearchEntry = {
    type: 'hymn',
    id,
    number: num,
    title,
    isChorus: id.startsWith('E'),
  };
  const nextKey = getRecentSearchKey(nextEntry);
  const filtered = prev.filter((item) => {
    if (getRecentSearchKey(item) === nextKey) return false;
    // Drop a redundant raw number query (e.g. "363") once we record the actual hymn
    if (item.type === 'query' && num && item.term.trim() === num) return false;
    return true;
  });
  return [nextEntry, ...filtered].slice(0, MAX_RECENT_SEARCHES);
}

export function recordRecentQueryEntry(
  prev: RecentSearchEntry[],
  rawQuery: string,
): RecentSearchEntry[] {
  const clean = rawQuery.trim();
  if (!clean) return prev;
  const nextEntry: RecentSearchEntry = { type: 'query', term: clean };
  const nextKey = getRecentSearchKey(nextEntry);
  const filtered = prev.filter((item) => getRecentSearchKey(item) !== nextKey);
  return [nextEntry, ...filtered].slice(0, MAX_RECENT_SEARCHES);
}

export function removeRecentSearchEntry(
  prev: RecentSearchEntry[],
  keyToRemove: string,
): RecentSearchEntry[] {
  return prev.filter((item) => getRecentSearchKey(item) !== keyToRemove);
}
