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

import { hymnSlug, rankByLikes, type LikesBySlug } from './hymnRanking';

export type CommunityChatChannelId =
  | 'church-testimonios'
  | 'church-himnos'
  | 'church-gratitud'
  | 'church-oracion';

export type CommunityTabKey = CommunityChatChannelId | 'popular';

export interface CommunityChannelMeta {
  id: CommunityTabKey;
  isChatChannel: boolean;
}

export const COMMUNITY_CHANNELS: readonly CommunityChannelMeta[] = [
  { id: 'church-testimonios', isChatChannel: true },
  { id: 'church-himnos', isChatChannel: true },
  { id: 'church-gratitud', isChatChannel: true },
  { id: 'church-oracion', isChatChannel: true },
  { id: 'popular', isChatChannel: false },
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

/**
 * Type-safe ranking helper for the "Populares" tab and Iglesia card preview.
 * Always wraps raw hymns in `{ hymn }` as required by `rankByLikes` so calling
 * code can never crash with `Cannot read property 'id' of undefined`.
 */
export function rankPopularHymns<T extends { id: string | number }>(
  hymns: readonly T[],
  likes: LikesBySlug | null | undefined,
  limit = 30,
): { hymn: T; slug: string; likes: number }[] {
  if (!Array.isArray(hymns) || hymns.length === 0 || !likes || typeof likes !== 'object') {
    return [];
  }
  const wrapped = hymns
    .filter((h): h is T => Boolean(h && h.id !== undefined && h.id !== null))
    .map((hymn) => ({ hymn }));
  return rankByLikes(wrapped, likes)
    .slice(0, Math.max(0, limit))
    .map((entry) => ({
      hymn: entry.hymn,
      slug: hymnSlug(entry.hymn.id),
      likes: entry.likes,
    }));
}

/** Compact editorial relative timestamp (`ahora`, `20m`, `3h`, `2d`, `14 dic`). */
export function formatShortRelativeTime(createdAtMs: number, es: boolean, nowMs = Date.now()): string {
  if (typeof createdAtMs !== 'number' || !Number.isFinite(createdAtMs) || createdAtMs <= 0) {
    return '';
  }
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
