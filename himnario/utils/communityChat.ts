/**
 * communityChat — Shared 3-channel definitions, hymn-tag parsing, and time helpers
 * for the Iglesia tab's Community & Testimonies ("Comunidad y Testimonios") chat.
 *
 * The 3 focused channels (`Testimonios`, `Himnos`, `Peticiones`) map directly to
 * existing live Cloudflare Worker `/verses/:channelId/(summary|comments)` endpoints
 * (`[a-z0-9-]{3,40}`), giving full real-time likes, threaded replies, moderation,
 * reporting, blocking, UGC terms, and push notifications with zero backend changes.
 *
 * Pure TypeScript (no React Native imports) so it can also be unit-tested in Node.
 */

export type CommunityChatChannelId =
  | 'church-testimonios'
  | 'church-himnos'
  | 'church-oracion';

export type CommunityTabKey = CommunityChatChannelId;

export interface CommunityChannelMeta {
  id: CommunityChatChannelId;
  isChatChannel: true;
}

export const COMMUNITY_CHANNELS: readonly CommunityChannelMeta[] = [
  { id: 'church-testimonios', isChatChannel: true },
  { id: 'church-himnos', isChatChannel: true },
  { id: 'church-oracion', isChatChannel: true },
] as const;

export function isChatChannelId(value: string | null | undefined): value is CommunityChatChannelId {
  return (
    value === 'church-testimonios' ||
    value === 'church-himnos' ||
    value === 'church-oracion'
  );
}

export function isCommunityTabKey(value: string | null | undefined): value is CommunityTabKey {
  return isChatChannelId(value);
}

/** Resolves any channel param (including legacy `church-gratitud` deep links) to one of the 3 active channels. */
export function resolveCommunityChannelId(value: string | null | undefined): CommunityChatChannelId {
  if (isChatChannelId(value)) return value;
  if (value === 'church-gratitud') return 'church-testimonios';
  return 'church-testimonios';
}

export function getCommunityChannel(id: string | null | undefined): CommunityChannelMeta {
  const resolved = resolveCommunityChannelId(id);
  return COMMUNITY_CHANNELS.find((c) => c.id === resolved) ?? COMMUNITY_CHANNELS[0];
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
