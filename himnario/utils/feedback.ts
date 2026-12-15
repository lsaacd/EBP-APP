import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { AUTH_SYNC_API_URL } from '../context/AuthContext';

const FEEDBACK_BASE_URL = 'https://himnarioebp.com/feedback';

export type FeedbackFormType = 'audio' | 'site';
export type FeedbackCategory =
  | 'lyrics_error'
  | 'audio_error'
  | 'missing_audio'
  | 'submit_audio'
  | 'suggestion'
  | 'bug'
  | 'projector'
  | 'other';

export interface OpenFeedbackSheetParams {
  hymnId?: string | number;
  hymnNumber?: string | number;
  hymnTitle?: string;
  defaultCategory?: FeedbackCategory;
}

export interface SubmitAppFeedbackPayload {
  formType: FeedbackFormType;
  category: FeedbackCategory;
  hymnRef?: string;
  message: string;
  contactEmail?: string;
  elapsedMs?: number;
  token?: string | null;
}

export interface SubmitAppFeedbackResult {
  ok: boolean;
  id?: string;
  errorCode?: string;
  status?: number;
}

/**
 * Opens the native in-app report / feedback sheet (`/feedback-sheet`).
 * Keeps reports structured (category + required description) and submits
 * directly to the Cloudflare Worker inbox without exposing any personal email
 * or opening empty `mailto:` templates.
 */
export const openFeedbackSheet = (
  router: { push: (href: any) => void },
  params?: OpenFeedbackSheetParams,
) => {
  const query: Record<string, string> = {};
  if (params?.hymnId !== undefined && String(params.hymnId).trim() !== '') {
    query.hymnId = String(params.hymnId);
  }
  if (params?.hymnNumber !== undefined && String(params.hymnNumber).trim() !== '') {
    query.hymnNumber = String(params.hymnNumber);
  }
  if (params?.hymnTitle && params.hymnTitle.trim() !== '') {
    query.hymnTitle = params.hymnTitle.trim();
  }
  if (params?.defaultCategory) {
    query.category = params.defaultCategory;
  }
  router.push({
    pathname: '/feedback-sheet',
    params: query,
  });
};

/**
 * Opens the Turnstile-protected quick feedback form on himnarioebp.com
 * as a fallback if the native endpoint is unreachable.
 */
export const openFeedbackForm = async (
  hymnNumber?: string | number,
  hymnTitle?: string,
) => {
  const params = new URLSearchParams({ form: hymnNumber !== undefined ? 'audio' : 'site' });
  if (hymnNumber !== undefined && String(hymnNumber).trim() !== '') {
    params.set('hymn', `#${hymnNumber}`);
  }
  if (hymnTitle !== undefined && hymnTitle.trim() !== '') {
    params.set('title', hymnTitle.trim());
  }
  const formUrl = `${FEEDBACK_BASE_URL}?${params.toString()}`;

  try {
    await WebBrowser.openBrowserAsync(formUrl);
  } catch {
    Linking.openURL(formUrl).catch((err) => {
      console.error('Failed to open feedback form:', err);
    });
  }
};

function resolveMobilePlatform(): 'ios' | 'ipad' | 'android' {
  if (Platform.OS === 'android') return 'android';
  if (Platform.OS === 'ios' && (Platform as { isPad?: boolean }).isPad) return 'ipad';
  return 'ios';
}

/**
 * Submits structured feedback from the native mobile app straight to
 * `POST /app/feedback` (stored in Cloudflare D1 `web_feedback` + admin notification).
 */
export const submitAppFeedback = async (
  payload: SubmitAppFeedbackPayload,
): Promise<SubmitAppFeedbackResult> => {
  const platform = resolveMobilePlatform();
  const appVersion = Constants.expoConfig?.version ?? '2.1.0';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-EBP-Client': `ebp-mobile-${platform}`,
  };
  if (payload.token) {
    headers.Authorization = `Bearer ${payload.token}`;
  }

  try {
    const res = await fetch(`${AUTH_SYNC_API_URL}/app/feedback`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        formType: payload.formType,
        category: payload.category,
        hymnRef: payload.hymnRef?.trim() || undefined,
        platform,
        appVersion,
        message: payload.message.trim(),
        contactEmail: payload.contactEmail?.trim() || undefined,
        elapsedMs: payload.elapsedMs,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.ok) {
      return { ok: true, id: typeof data.id === 'string' ? data.id : undefined, status: res.status };
    }
    return {
      ok: false,
      status: res.status,
      errorCode: typeof data?.error === 'string' ? data.error : 'request_failed',
    };
  } catch {
    return { ok: false, errorCode: 'network_error' };
  }
};
