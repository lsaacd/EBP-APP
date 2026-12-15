/**
 * Every church in the directory is an "IDDV El Buen Pastor" congregation, so
 * repeating that in each name is noise. Show what tells them apart instead:
 * "IDDV El Buen Pastor — Riverbank" → "Riverbank".
 *
 * The stored name is left untouched (profiles match on it); this only affects
 * what is displayed. Falls back to the city, then to the original name.
 */
const DENOMINATION_PREFIX =
  /^\s*(?:IDDV\s+)?(?:Iglesia\s+)?(?:El\s+)?Buen\s+Pastor\b\s*[—–\-:·,|/]*\s*/i;

export function churchDisplayName(name: string | null | undefined, city?: string | null): string {
  const original = (name ?? '').trim();
  const stripped = original.replace(DENOMINATION_PREFIX, '').trim();
  if (stripped) return stripped;
  return (city ?? '').trim() || original;
}

/**
 * The person leading a congregation is entered as a plain name ("Azael
 * Tapia") and shown as "SDD Hno Azael Tapia": SDD (Siervo de Dios) and Hno are
 * added for display. Older records that carry a title ("Pastor",
 * "Co-Pastor", "Hno") lose it first; a record entered as "Hna" keeps Hna.
 */
const LEADER_TITLE =
  /^\s*(?:SDD|S\.D\.D\.?|Siervo\s+de\s+Dios|Sierva\s+de\s+Dios|Co-?\s?Pastor|Pastor|Pastora|Ministro|Ministra|Rev\.?|Reverendo)\b[\s.:,\-–—]*/i;
const SIBLING_TITLE = /^\s*(Hno|Hna|Hermano|Hermana)\b[\s.:,\-–—]*/i;

function splitServant(name: string | null | undefined): { bare: string; sister: boolean } {
  let rest = (name ?? '').trim();
  let sister = false;
  // Titles can be stacked ("SDD Pastor Hno Juan"), so strip until none is left.
  for (let i = 0; i < 4; i++) {
    if (LEADER_TITLE.test(rest)) {
      rest = rest.replace(LEADER_TITLE, '').trim();
      continue;
    }
    const sibling = SIBLING_TITLE.exec(rest);
    if (!sibling) break;
    sister = /^(hna|hermana)$/i.test(sibling[1]);
    rest = rest.replace(SIBLING_TITLE, '').trim();
  }
  return { bare: rest, sister };
}

/** Just the name, for the form field: "Hno Azael Tapia" → "Azael Tapia". */
export function servantBareName(name: string | null | undefined): string {
  return splitServant(name).bare;
}

export function servantDisplayName(name: string | null | undefined): string {
  const { bare, sister } = splitServant(name);
  return bare ? `SDD ${sister ? 'Hna' : 'Hno'} ${bare}` : '';
}

const KNOWN_CITY_ABBREVIATIONS: Record<string, string> = {
  'los angeles': 'L.A.',
  'san francisco': 'SF',
  'san bernardino': 'S. Bern.',
  'san jose': 'S. José',
  'san diego': 'S. Diego',
  'san antonio': 'S. Antonio',
  'santa ana': 'Sta. Ana',
  'santa rosa': 'Sta. Rosa',
  'santa maria': 'Sta. María',
  'santa barbara': 'Sta. Bárbara',
  'santa cruz': 'Sta. Cruz',
  'las vegas': 'L. Vegas',
  'ciudad de mexico': 'CDMX',
  'mexico city': 'CDMX',
  guadalajara: 'Gdl.',
  monterrey: 'Mty.',
  sacramento: 'Sac.',
  bakersfield: 'Bakers.',
  albuquerque: 'ABQ',
  'salt lake city': 'SLC',
  'oklahoma city': 'OKC',
  'kansas city': 'K.C.',
  'new york': 'NYC',
  'fort worth': 'Ft. Worth',
  'west sacramento': 'W. Sac.',
  'north highlands': 'N. High.',
};

function normalizeCityKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Compact city label for narrow iPhone headers so names never clip mid-word
 * (e.g. "San Bernardino" → "S. Bern.", "Los Angeles" → "L.A.", while short
 * names like "Riverbank" stay intact).
 */
export function abbreviateCityName(city: string | null | undefined, maxChars = 11): string {
  const clean = (city ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';

  // Apply well-known short forms (L.A., SF, Sac., S. Bern., CDMX...) whenever the
  // city is 10+ characters or exceeds maxChars so narrow iPhones stay uncluttered.
  if (clean.length > Math.min(9, maxChars)) {
    const known = KNOWN_CITY_ABBREVIATIONS[normalizeCityKey(clean)];
    if (known && known.length <= maxChars) return known;
  }

  if (clean.length <= maxChars) return clean;

  const shortened = clean
    .replace(/^Santa\s+/i, 'Sta. ')
    .replace(/^Santo\s+/i, 'Sto. ')
    .replace(/^San\s+/i, 'S. ')
    .replace(/^Ciudad\s+(?:de\s+)?/i, 'Cd. ')
    .replace(/^Puerto\s+/i, 'Pto. ')
    .replace(/^Saint\s+/i, 'St. ')
    .replace(/^Mount\s+/i, 'Mt. ')
    .replace(/^Fort\s+/i, 'Ft. ')
    .replace(/^North\s+/i, 'N. ')
    .replace(/^South\s+/i, 'S. ')
    .replace(/^East\s+/i, 'E. ')
    .replace(/^West\s+/i, 'W. ');

  if (shortened.length <= maxChars) return shortened;
  return `${shortened.slice(0, Math.max(3, maxChars - 1)).trimEnd()}.`;
}
