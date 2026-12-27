/**
 * Offline audio (iOS & Android): recordings stream from Cloudflare R2, and each
 * one is saved on the device the first time it plays so it works offline
 * afterwards. "Download all" saves every recording for full offline use.
 *
 * AGENT NOTE — December 10, 2026 Lossless R2 Silence-Trim (v2) & Throttled Refresh:
 * • 612 recordings were losslessly trimmed (leading + trailing silence) and
 *   remuxed with +faststart on Cloudflare R2, bumping AUDIO_REVISIONS to 2 in
 *   data/audioRegistry.native.ts.
 * • When refreshOfflineAudio() finds superseded v1 files on a device, it deletes
 *   the old local files and queues their v2 replacements through a throttled
 *   2-worker background refresher (STALE_REFRESH_CONCURRENCY = 2) instead of
 *   firing hundreds of simultaneous downloads at launch.
 *
 * iOS storage rule: Apple's iOS Data Storage Guidelines require re-downloadable
 * content to be excluded from iCloud backup. On iOS we store recordings in
 * `FileSystem.cacheDirectory` (Library/Caches/hymn-audio/), which iOS excludes
 * from iCloud backups automatically. If the OS reclaims cache space, the app
 * streams again transparently and `refreshOfflineAudio()` updates the count.
 */
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { getAllAudioIds, getHymnAudio, getHymnAudioRevision } from '../data/audioRegistry.native';

export type DownloadAllState = {
  status: 'idle' | 'downloading' | 'done' | 'error';
  saved: number;      // recordings stored on this device
  total: number;      // recordings available
  failed: number;     // failures in the current/last "download all" run
  bytes: number;      // space used by saved recordings
  cancelling: boolean;
  started: boolean;   // a "download all" has been started on this device
  savedIds: ReadonlySet<string>; // IDs currently stored on disk
};

const BASE_DIR =
  Platform.OS === 'ios'
    ? (FileSystem.cacheDirectory || FileSystem.documentDirectory || '')
    : (FileSystem.documentDirectory || FileSystem.cacheDirectory || '');
const DIR = `${BASE_DIR}hymn-audio/`;
const CONCURRENCY = 3;
const STALE_REFRESH_CONCURRENCY = 2;
// Reject empty / truncated error stubs; captive-portal HTML pages of any size are rejected by Content-Type.
const MIN_VALID_AUDIO_BYTES = 512;
const fileBaseFor = (id: string) => {
  const rev = getHymnAudioRevision(id);
  const revSuffix = rev > 1 ? `_v${rev}` : '';
  return `hymn_${encodeURIComponent(id)}${revSuffix}.m4a`;
};
const fileFor = (id: string) => `${DIR}${fileBaseFor(id)}`;
const STARTED_MARKER = `${DIR}.download-all-started`;

const inFlight = new Map<string, Promise<boolean>>();
const deferredSaveTimers = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();
const savedIdSet = new Set<string>();
let state: DownloadAllState = {
  status: 'idle',
  saved: 0,
  total: getAllAudioIds().length,
  failed: 0,
  bytes: 0,
  cancelling: false,
  started: false,
  savedIds: new Set<string>(),
};
let cancelRequested = false;
let dirReady: Promise<void> | null = null;
const staleRefreshQueue: string[] = [];
const staleRefreshQueuedSet = new Set<string>();
let staleRefreshRunning = false;
let staleRefreshToken = 0;

function enqueueStaleRevisionRefresh(ids: string[]) {
  if (!ids.length || state.status === 'downloading') return;
  for (const id of ids) {
    if (!staleRefreshQueuedSet.has(id) && !savedIdSet.has(id)) {
      staleRefreshQueuedSet.add(id);
      staleRefreshQueue.push(id);
    }
  }
  if (staleRefreshRunning || !staleRefreshQueue.length) return;
  staleRefreshRunning = true;
  const token = staleRefreshToken;
  const worker = async () => {
    while (token === staleRefreshToken && state.status !== 'downloading') {
      const id = staleRefreshQueue.shift();
      if (id === undefined) return;
      staleRefreshQueuedSet.delete(id);
      await saveHymnAudio(id);
    }
  };
  void Promise.all(
    Array.from({ length: Math.min(STALE_REFRESH_CONCURRENCY, staleRefreshQueue.length) }, worker),
  ).finally(() => {
    if (token === staleRefreshToken) {
      staleRefreshRunning = false;
      if (staleRefreshQueue.length && state.status !== 'downloading') {
        enqueueStaleRevisionRefresh([]);
      }
    }
  });
}

function update(patch: Partial<DownloadAllState>) {
  state = { ...state, ...patch };
  listeners.forEach(listener => listener());
}

function ensureDir() {
  if (!dirReady) {
    dirReady = FileSystem.makeDirectoryAsync(DIR, { intermediates: true }).catch(async error => {
      const info = await FileSystem.getInfoAsync(DIR);
      if (!info.exists) { dirReady = null; throw error; }
    });
  }
  return dirReady;
}

async function savedSize(id: string): Promise<number> {
  const path = fileFor(id);
  const info = await FileSystem.getInfoAsync(path);
  if (!info.exists || info.isDirectory) return 0;
  const size = info.size ?? 0;
  if (size < MIN_VALID_AUDIO_BYTES) {
    // Discard empty or captive-portal truncated files so playback streams cleanly from R2.
    await FileSystem.deleteAsync(path, { idempotent: true }).catch(() => {});
    return 0;
  }
  return size;
}

function isValidAudioContentType(headers?: Record<string, string>): boolean {
  if (!headers) return true;
  const entry = Object.entries(headers).find(([k]) => k.toLowerCase() === 'content-type');
  if (!entry || !entry[1]) return true;
  const ct = entry[1].toLowerCase().trim();
  return (
    ct.startsWith('audio/') ||
    ct.startsWith('video/mp4') ||
    ct.startsWith('application/octet-stream')
  );
}

/** True when a recording is known to be saved locally on this device. */
export function isHymnAudioSaved(id: string): boolean {
  return state.savedIds.has(String(id));
}

/** Saves one recording; resolves true when it is stored (or already was). */
export function saveHymnAudio(id: string): Promise<boolean> {
  const existing = inFlight.get(id);
  if (existing) return existing;
  const remote = getHymnAudio(id);
  if (!remote) return Promise.resolve(false);
  const target = fileFor(id);
  const partial = `${target}.part`;
  const job = (async () => {
    const existingSize = await savedSize(id);
    if (existingSize) {
      if (!savedIdSet.has(id)) {
        savedIdSet.add(id);
        update({ savedIds: new Set(savedIdSet) });
      }
      return true;
    }
    await ensureDir();
    try {
      const result = await FileSystem.downloadAsync(remote, partial);
      if (result.status !== 200) throw new Error(`HTTP ${result.status} for ${remote}`);
      if (!isValidAudioContentType(result.headers)) {
        throw new Error(`Invalid content-type for ${remote}`);
      }
      const partInfo = await FileSystem.getInfoAsync(partial);
      const partSize = partInfo.exists && !partInfo.isDirectory ? partInfo.size ?? 0 : 0;
      if (partSize < MIN_VALID_AUDIO_BYTES) {
        throw new Error(`Truncated audio download (${partSize} B) for ${remote}`);
      }
      await FileSystem.deleteAsync(target, { idempotent: true });
      await FileSystem.moveAsync({ from: partial, to: target });
      const size = await savedSize(id);
      if (!size) throw new Error(`Audio file failed post-move validation for ${remote}`);
      const wasCounted = savedIdSet.has(id);
      savedIdSet.add(id);
      update({
        saved: wasCounted ? state.saved : state.saved + 1,
        bytes: wasCounted ? state.bytes : state.bytes + size,
        savedIds: new Set(savedIdSet),
      });
      return true;
    } catch (error) {
      await FileSystem.deleteAsync(partial, { idempotent: true }).catch(() => {});
      console.warn('[OfflineAudio] Could not save', id, error);
      return false;
    }
  })().finally(() => { inFlight.delete(id); });
  inFlight.set(id, job);
  return job;
}

/** Cancels any pending deferred self-cache timers (e.g. when skipping rapidly). */
export function cancelDeferredAudioSaves(keepId?: string): void {
  for (const [id, timer] of deferredSaveTimers.entries()) {
    if (keepId !== undefined && id === keepId) continue;
    clearTimeout(timer);
    deferredSaveTimers.delete(id);
  }
}

/**
 * Peeks the playback URI without starting a background download.
 * Used when pre-queuing upcoming tracks so lookahead never steals startup
 * bandwidth from the track currently buffering.
 */
export async function peekPlaybackUri(id: string): Promise<{ uri: string; isLocal: boolean }> {
  const remote = getHymnAudio(id);
  if (!remote) throw new Error(`No recording registered for ${id}`);
  try {
    if (await savedSize(id)) {
      if (!savedIdSet.has(id)) {
        savedIdSet.add(id);
        update({ savedIds: new Set(savedIdSet) });
      }
      return { uri: fileFor(id), isLocal: true };
    } else if (savedIdSet.has(id)) {
      savedIdSet.delete(id);
      update({
        saved: Math.max(0, state.saved - 1),
        savedIds: new Set(savedIdSet),
        status: state.status === 'done' ? 'idle' : state.status,
      });
    }
  } catch (error) {
    console.warn('[OfflineAudio] Saved file check failed', id, error);
  }
  return { uri: remote, isLocal: false };
}

/**
 * URI for playback: the saved file when available, otherwise the stream URL
 * (and the recording is saved in the background for next time).
 * Pass `deferSaveMs` to delay the background download so it doesn't compete
 * with initial playback buffering or waste bandwidth on rapidly skipped tracks.
 */
export async function resolvePlaybackUri(
  id: string,
  options?: { deferSaveMs?: number },
): Promise<string> {
  const { uri, isLocal } = await peekPlaybackUri(id);
  if (isLocal) return uri;
  const deferMs = options?.deferSaveMs ?? 0;
  if (deferMs > 0) {
    cancelDeferredAudioSaves(id);
    if (!deferredSaveTimers.has(id)) {
      const timer = setTimeout(() => {
        deferredSaveTimers.delete(id);
        void saveHymnAudio(id);
      }, deferMs);
      deferredSaveTimers.set(id, timer);
    }
  } else {
    void saveHymnAudio(id);
  }
  return uri;
}

/** Recounts saved recordings and their size (used on launch and when Settings opens). */
export async function refreshOfflineAudio(): Promise<void> {
  try {
    await ensureDir();
    const rawNames = await FileSystem.readDirectoryAsync(DIR);
    const names = new Set(rawNames);
    const started = names.has('.download-all-started');
    let saved = 0, bytes = 0;
    savedIdSet.clear();
    const allIds = getAllAudioIds();
    const expectedFiles = new Set<string>();
    const staleIdsToRedownload: string[] = [];

    for (const id of allIds) {
      const expectedName = fileBaseFor(id);
      expectedFiles.add(expectedName);
      if (!names.has(expectedName)) {
        // Check if an older revision of this hymn exists on disk (e.g. hymn_198.m4a when expected is hymn_198_v2.m4a)
        const legacyPrefix = `hymn_${encodeURIComponent(id)}`;
        const hasOldRevision = rawNames.some(
          n => n === `${legacyPrefix}.m4a` || (n.startsWith(`${legacyPrefix}_v`) && n.endsWith('.m4a') && n !== expectedName)
        );
        if (hasOldRevision) {
          staleIdsToRedownload.push(id);
        }
        continue;
      }
      const size = await savedSize(id);
      if (size) {
        saved += 1;
        bytes += size;
        savedIdSet.add(id);
      }
    }

    // Clean up any superseded audio revision files
    for (const name of rawNames) {
      if (name.endsWith('.m4a') && !expectedFiles.has(name)) {
        await FileSystem.deleteAsync(`${DIR}${name}`, { idempotent: true }).catch(() => {});
      }
    }

    const nextStatus =
      state.status === 'downloading'
        ? 'downloading'
        : saved >= allIds.length
          ? 'done'
          : state.status === 'done'
            ? 'idle'
            : state.status;
    update({
      saved,
      bytes,
      started,
      status: nextStatus,
      savedIds: new Set(savedIdSet),
    });

    // Automatically re-download superseded revisions through a bounded 2-worker queue
    // so users who already saved hundreds of hymns refresh smoothly without flooding bandwidth.
    enqueueStaleRevisionRefresh(staleIdsToRedownload);
  } catch (error) {
    console.warn('[OfflineAudio] Refresh failed', error);
  }
}

/** Saves every recording not yet stored. Safe to call again to resume. */
export async function downloadAllHymnAudio(): Promise<void> {
  if (state.status === 'downloading') return;
  cancelRequested = false;
  update({ status: 'downloading', failed: 0, cancelling: false, started: true });
  await refreshOfflineAudio();
  try {
    await FileSystem.writeAsStringAsync(STARTED_MARKER, new Date().toISOString());
  } catch (error) {
    console.warn('[OfflineAudio] Could not record download start', error);
  }
  update({ started: true });
  const queue = [...getAllAudioIds()];
  let failed = 0;
  const worker = async () => {
    while (!cancelRequested) {
      const id = queue.shift();
      if (id === undefined) return;
      if (!(await saveHymnAudio(id))) failed += 1;
      update({ failed });
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  update({
    status: cancelRequested ? 'idle' : failed ? 'error' : 'done',
    failed,
    cancelling: false,
  });
}

/** Stops "download all" after the recordings in progress finish. */
export function cancelDownloadAll() {
  if (state.status !== 'downloading') return;
  cancelRequested = true;
  update({ cancelling: true });
}

/** Removes every saved recording (they will stream again when played). */
export async function deleteSavedHymnAudio(): Promise<void> {
  cancelRequested = true;
  staleRefreshToken += 1;
  staleRefreshQueue.length = 0;
  staleRefreshQueuedSet.clear();
  staleRefreshRunning = false;
  cancelDeferredAudioSaves();
  await Promise.allSettled([...inFlight.values()]);
  await FileSystem.deleteAsync(DIR, { idempotent: true });
  dirReady = null;
  savedIdSet.clear();
  update({
    status: 'idle',
    saved: 0,
    bytes: 0,
    failed: 0,
    cancelling: false,
    started: false,
    savedIds: new Set<string>(),
  });
}

export const offlineAudio = {
  getSnapshot: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
};
