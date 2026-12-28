/**
 * Pure helper utilities for `/feedback-sheet` (Hymn Error Report & General Feedback).
 *
 * - Extracts actual hymn section tags (`Título`, `Estrofa 1`, `Coro`, `Estrofa 2`, ...)
 *   so members can pinpoint a lyrics typo in 1 tap instead of typing stanza numbers.
 * - Supports 1-tap Audio diagnostic tags (`Falta audio`, `No reproduce`, `Se corta`,
 *   `Audio incorrecto`) that compose a valid structured report without forcing extra typing.
 */

export type AudioQuickTagId =
  | 'missing_audio'
  | 'wont_play'
  | 'cuts_out'
  | 'wrong_audio';

export type FeedbackSubmitCategory =
  | 'lyrics_error'
  | 'audio_error'
  | 'missing_audio'
  | 'submit_audio'
  | 'suggestion'
  | 'bug'
  | 'projector'
  | 'other';

import { formatChorusSectionTag, parseHymnStanzas } from './hymnChorus';

export const MIN_FEEDBACK_MESSAGE_LEN = 10;

/**
 * Extracts crisp section chips from a hymn's raw lyrics (`Título`, `Estrofa 1`, `Coro`, `2° Coro`, ...).
 */
export function extractHymnSectionTags(
  lyrics: string | undefined,
  lang: 'es' | 'en',
): string[] {
  const titleTag = lang === 'en' ? 'Title' : 'Título';
  const tags: string[] = [titleTag];
  if (!lyrics || !lyrics.trim()) return tags;

  const seenTags = new Set<string>([titleTag]);
  const stanzas = parseHymnStanzas(lyrics, lang);
  for (const stanza of stanzas) {
    const tag = stanza.isCoro
      ? formatChorusSectionTag(stanza.coroOrdinal, lang)
      : lang === 'en'
        ? `Verse ${stanza.verseNum}`
        : `Estrofa ${stanza.verseNum}`;
    if (!seenTags.has(tag)) {
      seenTags.add(tag);
      tags.push(tag);
    }
  }
  return tags;
}

export interface ComposeFeedbackParams {
  baseCategory: FeedbackSubmitCategory;
  /** Optional 1-tap lyrics section tag (e.g. "Estrofa 3", "Coro", "Título"). */
  sectionTag?: string | null;
  /** Optional 1-tap audio diagnostic tag id. */
  audioTagId?: AudioQuickTagId | null;
  /** Localized display label for the selected audio tag. */
  audioTagLabel?: string | null;
  /** Freeform description typed by the user. */
  userMessage: string;
  /** Formatted hymn reference (e.g. "#471 · Cristianos Todos Marchemos"). */
  hymnBanner?: string;
  lang: 'es' | 'en';
}

export interface ComposedFeedback {
  category: FeedbackSubmitCategory;
  message: string;
  /** True when ready to submit (either >= 10 chars typed, or a 1-tap audio preset). */
  isReady: boolean;
  /** Remaining chars needed when the user still needs to type a brief note. */
  charsRemaining: number;
}

/**
 * Resolves the final backend category, formatted message, and readiness state.
 */
export function composeFeedbackSubmission(
  params: ComposeFeedbackParams,
): ComposedFeedback {
  const {
    baseCategory,
    sectionTag,
    audioTagId,
    audioTagLabel,
    userMessage,
    hymnBanner,
    lang,
  } = params;

  const trimmed = userMessage.trim();
  const category: FeedbackSubmitCategory =
    audioTagId === 'missing_audio' ? 'missing_audio' : baseCategory;

  // 1-tap audio diagnostic preset: allows immediate submission even without extra typing.
  if (audioTagId && audioTagLabel) {
    const cleanBanner = hymnBanner?.trim();
    if (trimmed.length > 0) {
      const msg = `[${audioTagLabel}] ${trimmed}`;
      return {
        category,
        message: msg,
        isReady: msg.length >= MIN_FEEDBACK_MESSAGE_LEN,
        charsRemaining: Math.max(0, MIN_FEEDBACK_MESSAGE_LEN - msg.length),
      };
    }
    const autoBase =
      lang === 'en'
        ? cleanBanner
          ? `${audioTagLabel} — ${cleanBanner}`
          : `${audioTagLabel} reported for this hymn`
        : cleanBanner
          ? `${audioTagLabel} — ${cleanBanner}`
          : `${audioTagLabel} reportado para esta alabanza`;
    return {
      category,
      message: autoBase,
      isReady: autoBase.length >= MIN_FEEDBACK_MESSAGE_LEN,
      charsRemaining: 0,
    };
  }

  // Standard message (with optional [Estrofa N] prefix when user picked a section tag).
  const charsRemaining = Math.max(0, MIN_FEEDBACK_MESSAGE_LEN - trimmed.length);
  const isReady = trimmed.length >= MIN_FEEDBACK_MESSAGE_LEN;
  const message =
    sectionTag && trimmed.length > 0 ? `[${sectionTag}] ${trimmed}` : trimmed;

  return {
    category,
    message,
    isReady,
    charsRemaining,
  };
}
