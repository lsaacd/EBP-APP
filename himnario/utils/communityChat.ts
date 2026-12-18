/**
 * communityChat — Shared channel definitions, hymn-tag parsing, and time helpers
 * for the Iglesia tab's Community & Testimonies ("Comunidad y Testimonios") chat.
 *
 * All 4 discussion channels map directly to existing live Cloudflare Worker
 * `/verses/:channelId/(summary|comments)` endpoints (`[a-z0-9-]{3,40}`), giving full
 * real-time likes, threaded replies, moderation, reporting, blocking, UGC terms,
 * and push notifications with zero backend schema changes.
 *
 * Pure TypeScript (no React Native imports) so it can also be unit-tested in Node.
 */

export type CommunityChatChannelId =
  | 'church-testimonios'
  | 'church-himnos'
  | 'church-gratitud'
  | 'church-oracion';

export type CommunityTabKey = CommunityChatChannelId | 'popular';

export interface CommunityChannelMeta {
  id: CommunityTabKey;
  isChatChannel: boolean;
  /** Cross-free SF Symbol name */
  iosIcon: string;
  /** MaterialIcons fallback name */
  androidIcon: string;
  /** Medallion gradient colors [start, end] */
  lightGradient: [string, string];
  darkGradient: [string, string];
  /** Warm prompt card wash [start, end] */
  promptLightBg: [string, string];
  promptDarkBg: [string, string];
  accentLight: string;
  accentDark: string;
}

export const COMMUNITY_CHANNELS: readonly CommunityChannelMeta[] = [
  {
    id: 'church-testimonios',
    isChatChannel: true,
    iosIcon: 'sparkles',
    androidIcon: 'auto-awesome',
    lightGradient: ['#7A1C21', '#B85A3A'],
    darkGradient: ['#6E1619', '#9E482D'],
    promptLightBg: ['#F7ECE7', '#EFE0D8'],
    promptDarkBg: ['#2E1517', '#1E1113'],
    accentLight: '#6E1619',
    accentDark: '#F2C1B8',
  },
  {
    id: 'church-himnos',
    isChatChannel: true,
    iosIcon: 'music.note.list',
    androidIcon: 'library-music',
    lightGradient: ['#2B4766', '#567B9C'],
    darkGradient: ['#1E364F', '#406587'],
    promptLightBg: ['#EBF1F6', '#E1EAF2'],
    promptDarkBg: ['#14202C', '#101820'],
    accentLight: '#284563',
    accentDark: '#B9D3EB',
  },
  {
    id: 'church-gratitud',
    isChatChannel: true,
    iosIcon: 'sun.max.fill',
    androidIcon: 'wb-sunny',
    lightGradient: ['#9E651E', '#D49A42'],
    darkGradient: ['#7C4E15', '#B67D2C'],
    promptLightBg: ['#F8F1E3', '#F1E6D2'],
    promptDarkBg: ['#2B2010', '#1D160C'],
    accentLight: '#8C5614',
    accentDark: '#F2CE8E',
  },
  {
    id: 'church-oracion',
    isChatChannel: true,
    iosIcon: 'heart.fill',
    androidIcon: 'favorite',
    lightGradient: ['#2B6655', '#509480'],
    darkGradient: ['#1E4C3E', '#3A7866'],
    promptLightBg: ['#E9F3EF', '#DFECE7'],
    promptDarkBg: ['#122620', '#0D1B17'],
    accentLight: '#245B4B',
    accentDark: '#A8DEC9',
  },
  {
    id: 'popular',
    isChatChannel: false,
    iosIcon: 'flame.fill',
    androidIcon: 'local-fire-department',
    lightGradient: ['#8C1D22', '#C7653B'],
    darkGradient: ['#74171B', '#A64D2B'],
    promptLightBg: ['#F7EBE6', '#F0DFD8'],
    promptDarkBg: ['#2D1615', '#1E1110'],
    accentLight: '#7D191E',
    accentDark: '#F5C2B3',
  },
] as const;

export function isChatChannelId(value: string | null | undefined): value is CommunityChatChannelId {
  return (
    value === 'church-testimonios' ||
    value === 'church-himnos' ||
    value === 'church-gratitud' ||
    value === 'church-oracion'
  );
}

export function isCommunityTabKey(value: string | null | undefined): value is CommunityTabKey {
  return value === 'popular' || isChatChannelId(value);
}

export function getCommunityChannel(id: string | null | undefined): CommunityChannelMeta {
  const found = COMMUNITY_CHANNELS.find((c) => c.id === id);
  return found ?? COMMUNITY_CHANNELS[0];
}

// Prefix format stored cleanly in plain-text comments (passes `normalizeComment` with zero HTML/URLs):
// e.g. `[Himno #364] Me fortaleció mucho hoy.` or `[Coro E12] Qué hermoso estribillo.`
const HYMN_TAG_PREFIX_RE = /^\s*\[(?:Himno|Hymn|Coro|Chorus)\s*#?\s*(E?\d+(?:\s*[A-Za-z])?)\]\s*/i;

export interface ParsedHymnTag {
  hymnId: string | null;
  cleanBody: string;
}

export function parseHymnTagFromBody(rawBody: string): ParsedHymnTag {
  if (!rawBody) return { hymnId: null, cleanBody: '' };
  const match = rawBody.match(HYMN_TAG_PREFIX_RE);
  if (!match) return { hymnId: null, cleanBody: rawBody };
  const rawToken = match[1].trim().replace(/\s+/g, ' ');
  const isChorus = /^e\d+$/i.test(rawToken);
  const normalizedId = isChorus
    ? `E${rawToken.slice(1)}`
    : rawToken.replace(/^(\d+)\s*([a-z])$/i, (_m, n, l) => `${n} ${l.toUpperCase()}`);
  return {
    hymnId: normalizedId,
    cleanBody: rawBody.slice(match[0].length).trimStart(),
  };
}

export function formatBodyWithHymnTag(
  hymnId: string | null | undefined,
  body: string,
): string {
  const trimmed = body.trim();
  if (!hymnId) return trimmed;
  const cleanId = String(hymnId).trim();
  if (!cleanId) return trimmed;
  const isChorus = /^E\d+$/i.test(cleanId);
  const tag = isChorus ? `[Coro ${cleanId.toUpperCase()}]` : `[Himno #${cleanId}]`;
  return trimmed ? `${tag} ${trimmed}` : tag;
}

/** Compact Glorify-style relative timestamp (`ahora`, `20m`, `3h`, `2d`, `14 dic`). */
export function formatShortRelativeTime(createdAtMs: number, es: boolean, nowMs = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - createdAtMs) / 1000));
  if (diffSec < 60) return es ? 'ahora' : 'now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}${es ? 'sem' : 'w'}`;
  try {
    return new Date(createdAtMs).toLocaleDateString(es ? 'es' : 'en', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return `${days}d`;
  }
}
