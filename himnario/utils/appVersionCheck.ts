/**
 * Server-driven iOS App Store update policy evaluator & shared lightweight store.
 *
 * - Evaluates the immutable native `Updates.runtimeVersion` alongside
 *   `Constants.expoConfig?.version` so legacy SDK 54 `2.0.0` (`2.0.0-release-5`)
 *   is distinguished cleanly from live SDK 58 `2.0.0` (`2.0.0-sdk58-1`), without
 *   requiring any extra native module (`expo-application` is not installed).
 * - Fails open on network errors, timeouts, or malformed payloads so the hymnal
 *   always stays 100% usable offline during worship.
 * - Android is intentionally skipped (`Platform.OS !== 'ios'`) while Google Play
 *   testing is in progress.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { Linking, Platform } from 'react-native';
import { AUTH_SYNC_API_URL } from '../context/AuthContext';

export type UpdatePromptMode = 'none' | 'soft' | 'force';

export interface UpdateHighlight {
  id: string;
  iosIcon: string;
  androidIcon: string;
  title: string;
  body: string;
}

export interface UpdateCopyBlock {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  highlights?: (string | Partial<UpdateHighlight>)[];
  cta?: string;
  later?: string;
}

export interface PlatformUpdatePolicy {
  mode?: UpdatePromptMode | string;
  latestVersion?: string;
  latestRuntime?: string;
  minVersion?: string;
  deprecatedRuntimes?: string[];
  forceRuntimes?: string[];
  snoozeHours?: number;
  storeUrl?: string;
  fallbackUrl?: string;
  copy?: {
    es?: UpdateCopyBlock | null;
    en?: UpdateCopyBlock | null;
  } | null;
}

export interface AppVersionPolicyResponse {
  schemaVersion?: number;
  updatedAt?: string;
  ios?: PlatformUpdatePolicy | null;
  android?: PlatformUpdatePolicy | null;
}

export interface UpdateSnoozeRecord {
  targetKey: string;
  snoozedAt?: number;
  snoozedUntil: number;
}

export interface UpdateEvaluation {
  action: 'soft' | 'force';
  targetKey: string;
  latestVersion: string;
  latestRuntime: string;
  snoozeHours: number;
  storeUrl: string;
  fallbackUrl: string;
  copy: {
    es?: UpdateCopyBlock | null;
    en?: UpdateCopyBlock | null;
  } | null;
}

export interface ClientVersionInfo {
  appVersion: string;
  runtimeVersion: string;
}

export const APP_UPDATE_SNOOZE_KEY = '@himnario_update_prompt_snooze_v1';
export const DEFAULT_IOS_STORE_URL = 'itms-apps://apps.apple.com/app/id6794435414';
export const DEFAULT_IOS_FALLBACK_URL = 'https://apps.apple.com/app/id6794435414';

const DEFAULT_SNOOZE_HOURS = 12;
const CHECK_THROTTLE_MS = 30 * 60 * 1000; // 30 minutes between foreground checks
const FETCH_TIMEOUT_MS = 5000;

/**
 * Safe dotted-semver comparator (`"1.1.0"` vs `"2.0.0"`).
 * Non-numeric suffixes (e.g. `"2.0.0-beta.1"`) compare on their leading integers.
 */
export function compareSemver(a: string, b: string): number {
  const parse = (raw: string): [number, number, number] => {
    const cleaned = String(raw || '').trim().replace(/^v/i, '').split(/[-+]/)[0];
    const parts = cleaned.split('.').map((p) => {
      const n = parseInt(p, 10);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    });
    return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
  };
  const [aMaj, aMin, aPat] = parse(a);
  const [bMaj, bMin, bPat] = parse(b);
  if (aMaj !== bMaj) return aMaj < bMaj ? -1 : 1;
  if (aMin !== bMin) return aMin < bMin ? -1 : 1;
  if (aPat !== bPat) return aPat < bPat ? -1 : 1;
  return 0;
}

export function normalizeRuntimeVersion(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function clampSnoozeHours(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_SNOOZE_HOURS;
  return Math.max(1, Math.min(720, Math.round(value)));
}

function safeStoreUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^(https:\/\/|itms-apps:\/\/|market:\/\/)/i.test(trimmed)) return trimmed;
  return fallback;
}

/**
 * Pure policy evaluation for a single platform block.
 * Returns `null` when up to date, disabled (`mode: "none"`), or invalid.
 */
export function evaluateUpdatePolicy(
  policy: PlatformUpdatePolicy | null | undefined,
  client: ClientVersionInfo,
): UpdateEvaluation | null {
  if (!policy || typeof policy !== 'object') return null;

  const mode = policy.mode;
  if (mode !== 'soft' && mode !== 'force') return null;

  const clientRuntime = normalizeRuntimeVersion(client.runtimeVersion);
  const clientVersion = String(client.appVersion || '').trim();
  const latestRuntime = normalizeRuntimeVersion(policy.latestRuntime);
  const latestVersion = String(policy.latestVersion || '').trim();
  const minVersion = String(policy.minVersion || '').trim();

  // Client is already running the latest native runtime binary.
  if (clientRuntime && latestRuntime && clientRuntime === latestRuntime) {
    return null;
  }

  const forceRuntimes = Array.isArray(policy.forceRuntimes) ? policy.forceRuntimes : [];
  const deprecatedRuntimes = Array.isArray(policy.deprecatedRuntimes)
    ? policy.deprecatedRuntimes
    : [];

  const isForceRuntime = Boolean(clientRuntime && forceRuntimes.includes(clientRuntime));
  const isDeprecatedRuntime = Boolean(clientRuntime && deprecatedRuntimes.includes(clientRuntime));
  const isBelowLatest = Boolean(
    latestVersion && clientVersion && compareSemver(clientVersion, latestVersion) < 0,
  );
  const isBelowMin = Boolean(
    minVersion && clientVersion && compareSemver(clientVersion, minVersion) < 0,
  );

  let action: 'soft' | 'force' | null = null;
  if (mode === 'force') {
    if (isForceRuntime || isDeprecatedRuntime || isBelowLatest || isBelowMin) {
      action = 'force';
    }
  } else {
    // mode === 'soft'
    if (isForceRuntime) {
      action = 'force';
    } else if (isDeprecatedRuntime || isBelowLatest) {
      action = 'soft';
    }
  }

  if (!action) return null;

  const targetKey = `${latestVersion || 'latest'}|${latestRuntime || 'runtime'}`;
  return {
    action,
    targetKey,
    latestVersion: latestVersion || '2.0.0',
    latestRuntime,
    snoozeHours: clampSnoozeHours(policy.snoozeHours),
    storeUrl: safeStoreUrl(policy.storeUrl, DEFAULT_IOS_STORE_URL),
    fallbackUrl: safeStoreUrl(policy.fallbackUrl, DEFAULT_IOS_FALLBACK_URL),
    copy: policy.copy ?? null,
  };
}

/**
 * Decides whether the sheet should auto-present now, taking snooze into account.
 * A new `targetKey` (future app release) automatically resets any older snooze.
 */
export function shouldAutoPresentUpdate(
  evaluation: UpdateEvaluation | null,
  snooze: UpdateSnoozeRecord | null,
  nowMs: number = Date.now(),
): boolean {
  if (!evaluation) return false;
  if (evaluation.action === 'force') return true;
  if (
    snooze &&
    snooze.targetKey === evaluation.targetKey &&
    typeof snooze.snoozedUntil === 'number'
  ) {
    const effectiveUntil =
      typeof snooze.snoozedAt === 'number' && Number.isFinite(snooze.snoozedAt)
        ? Math.min(
            snooze.snoozedUntil,
            snooze.snoozedAt + evaluation.snoozeHours * 60 * 60 * 1000,
          )
        : snooze.snoozedUntil;
    if (effectiveUntil > nowMs) {
      return false;
    }
  }
  return true;
}

export function normalizeHighlights(
  raw: UpdateCopyBlock['highlights'],
): UpdateHighlight[] {
  if (!Array.isArray(raw)) return [];
  const items: UpdateHighlight[] = [];
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i];
    if (typeof entry === 'string') {
      const text = entry.trim();
      if (text) {
        items.push({
          id: `item-${i}`,
          iosIcon: 'sparkles',
          androidIcon: 'auto-awesome',
          title: text,
          body: '',
        });
      }
    } else if (entry && typeof entry === 'object' && typeof entry.title === 'string') {
      const title = entry.title.trim();
      if (title) {
        items.push({
          id: typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : `item-${i}`,
          iosIcon:
            typeof entry.iosIcon === 'string' && entry.iosIcon.trim()
              ? entry.iosIcon.trim()
              : 'sparkles',
          androidIcon:
            typeof entry.androidIcon === 'string' && entry.androidIcon.trim()
              ? entry.androidIcon.trim()
              : 'auto-awesome',
          title,
          body: typeof entry.body === 'string' ? entry.body.trim() : '',
        });
      }
    }
  }
  return items;
}

export function getCurrentClientVersionInfo(): ClientVersionInfo {
  const runtimeVersion = normalizeRuntimeVersion(Updates.runtimeVersion);
  const appVersion = String(Constants.expoConfig?.version || '').trim();
  return { appVersion, runtimeVersion };
}

export async function readUpdateSnooze(): Promise<UpdateSnoozeRecord | null> {
  try {
    const raw = await AsyncStorage.getItem(APP_UPDATE_SNOOZE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.targetKey === 'string' &&
      typeof parsed.snoozedUntil === 'number' &&
      Number.isFinite(parsed.snoozedUntil)
    ) {
      return {
        targetKey: parsed.targetKey,
        ...(typeof parsed.snoozedAt === 'number' && Number.isFinite(parsed.snoozedAt)
          ? { snoozedAt: parsed.snoozedAt }
          : {}),
        snoozedUntil: parsed.snoozedUntil,
      };
    }
  } catch {
    // Ignore storage corruption / unavailable storage
  }
  return null;
}

export async function writeUpdateSnooze(
  targetKey: string,
  snoozeHours: number,
  nowMs: number = Date.now(),
): Promise<void> {
  try {
    const record: UpdateSnoozeRecord = {
      targetKey,
      snoozedAt: nowMs,
      snoozedUntil: nowMs + clampSnoozeHours(snoozeHours) * 60 * 60 * 1000,
    };
    await AsyncStorage.setItem(APP_UPDATE_SNOOZE_KEY, JSON.stringify(record));
  } catch {
    // Non-fatal
  }
}

export async function fetchAppVersionPolicy(
  apiBaseUrl: string = AUTH_SYNC_API_URL,
  timeoutMs: number = FETCH_TIMEOUT_MS,
): Promise<AppVersionPolicyResponse | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${apiBaseUrl}/app/version`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'X-EBP-Client': 'himnario-mobile',
      },
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!data || typeof data !== 'object') return null;
    return data as AppVersionPolicyResponse;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function openAppStoreUpdate(
  storeUrl: string = DEFAULT_IOS_STORE_URL,
  fallbackUrl: string = DEFAULT_IOS_FALLBACK_URL,
): Promise<boolean> {
  try {
    await Linking.openURL(storeUrl);
    return true;
  } catch {
    try {
      await Linking.openURL(fallbackUrl);
      return true;
    } catch {
      return false;
    }
  }
}

// ─── Shared lightweight reactive store for RootLayout & Settings ────────────

export interface AppUpdateSnapshot {
  evaluation: UpdateEvaluation | null;
  shouldAutoShow: boolean;
  checkedAt: number;
}

let snapshot: AppUpdateSnapshot = {
  evaluation: null,
  shouldAutoShow: false,
  checkedAt: 0,
};

let inflightCheck: Promise<AppUpdateSnapshot> | null = null;
const listeners = new Set<() => void>();

function emitSnapshot(next: AppUpdateSnapshot) {
  snapshot = next;
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {}
  });
}

export function getAppUpdateSnapshot(): AppUpdateSnapshot {
  return snapshot;
}

export function subscribeAppUpdate(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function refreshAppUpdatePolicy(options?: {
  force?: boolean;
}): Promise<AppUpdateSnapshot> {
  // iOS only while Android Play Store testing is still in progress.
  if (Platform.OS !== 'ios' || __DEV__) {
    return snapshot;
  }
  const now = Date.now();
  if (!options?.force && snapshot.checkedAt > 0 && now - snapshot.checkedAt < CHECK_THROTTLE_MS) {
    return snapshot;
  }
  if (inflightCheck) return inflightCheck;

  inflightCheck = (async () => {
    try {
      const policyResponse = await fetchAppVersionPolicy();
      if (!policyResponse) {
        return snapshot;
      }
      const evaluation = evaluateUpdatePolicy(
        policyResponse.ios,
        getCurrentClientVersionInfo(),
      );
      if (!evaluation) {
        const cleared: AppUpdateSnapshot = {
          evaluation: null,
          shouldAutoShow: false,
          checkedAt: Date.now(),
        };
        emitSnapshot(cleared);
        return cleared;
      }
      const snooze = await readUpdateSnooze();
      const autoShow = shouldAutoPresentUpdate(evaluation, snooze, Date.now());
      const next: AppUpdateSnapshot = {
        evaluation,
        shouldAutoShow: autoShow,
        checkedAt: Date.now(),
      };
      emitSnapshot(next);
      return next;
    } catch {
      return snapshot;
    } finally {
      inflightCheck = null;
    }
  })();

  return inflightCheck;
}

export async function snoozeCurrentAppUpdate(): Promise<void> {
  const current = snapshot.evaluation;
  if (!current || current.action === 'force') return;
  await writeUpdateSnooze(current.targetKey, current.snoozeHours);
  emitSnapshot({
    ...snapshot,
    shouldAutoShow: false,
  });
}
