/* =========================================================================
   EBP Web Auth & Cloud Sync Controller (himnarioebp.com)
   - Zero Worker requests for anonymous visitors (local browser storage only)
   - Reuses live Cloudflare Worker (ebp-himnario-sync) auth, OAuth & /sync
   - Admin sessions default to sessionStorage (auto-clear on tab close) unless
     the device is explicitly registered in D1 admin_trusted_devices (90-day
     localStorage persistence with instant remote revocation)
   - Member sessions stay in localStorage & sync Favorites + Playlists
   ========================================================================= */
(() => {
  'use strict';

  const API_BASE = 'https://ebp-himnario-sync.himnario.workers.dev';
  const GOOGLE_CLIENT_ID = '242867050819-6o5j0qalrhv9db32vgon8ks4km19cnkj.apps.googleusercontent.com';
  const APPLE_CLIENT_ID = 'com.elbuenpastor.web';
  const AVATAR_CDN_PREFIX = 'https://audio.himnarioebp.com/';
  const MEMBER_STORAGE_KEY = 'ebp_web_session_v1';
  const ADMIN_STORAGE_KEY = 'ebp_web_admin_session_v1';
  const ADMIN_TRUSTED_STORAGE_KEY = 'ebp_web_admin_trusted_v1';
  const ADMIN_DEVICE_TOKEN_KEY = 'ebp_web_admin_device_v1';
  const HYMN_ID_RE = /^(?:E)?\d{1,4}(?: [AB])?$/;

  const NAV_TEXT = {
    es: {
      signIn: 'Entrar',
      account: 'Mi cuenta',
      favorites: 'Mis favoritos',
      adminPanel: 'Panel de administración',
      signOut: 'Cerrar sesión',
      drawerGroup: 'Cuenta',
      drawerSignInTitle: 'Iniciar sesión',
      drawerSignInSub: 'Sincroniza tus favoritos con la app',
      drawerAccountSub: 'Favoritos sincronizados en la nube',
      drawerAdminSub: 'Cuenta de administración',
      adminBadge: 'Admin',
      menuLabel: 'Menú de cuenta',
    },
    en: {
      signIn: 'Sign in',
      account: 'My account',
      favorites: 'My favorites',
      adminPanel: 'Admin console',
      signOut: 'Sign out',
      drawerGroup: 'Account',
      drawerSignInTitle: 'Sign in',
      drawerSignInSub: 'Sync your favorites with the app',
      drawerAccountSub: 'Favorites synced to the cloud',
      drawerAdminSub: 'Administrator account',
      adminBadge: 'Admin',
      menuLabel: 'Account menu',
    },
  };

  function currentLang() {
    if (window.EBPLang?.get) return window.EBPLang.get() === 'en' ? 'en' : 'es';
    try {
      const saved = localStorage.getItem('ebp_web_lang') || localStorage.getItem('ebp-lang');
      if (saved === 'en' || saved === 'es') return saved;
    } catch {}
    return document.documentElement.lang === 'en' ? 'en' : 'es';
  }

  function safeJsonParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function sanitizeHymnIds(list, max = 1000) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const raw of list) {
      const id = String(raw || '').trim();
      if (HYMN_ID_RE.test(id) && !seen.has(id)) {
        seen.add(id);
        out.push(id);
        if (out.length >= max) break;
      }
    }
    return out;
  }

  function readLocalFavorites() {
    try {
      return sanitizeHymnIds(safeJsonParse(localStorage.getItem('ebp-favorites'), []), 1000);
    } catch {
      return [];
    }
  }

  function readLocalPlaylists() {
    try {
      const raw = safeJsonParse(localStorage.getItem('ebp-lists'), []);
      if (!Array.isArray(raw)) return [];
      const seen = new Set();
      const out = [];
      for (const p of raw) {
        if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') continue;
        const id = p.id.replace(/[^\w-]/g, '').slice(0, 100);
        const name = p.name.trim().slice(0, 100);
        if (!id || !name || seen.has(id)) continue;
        seen.add(id);
        const createdAt = Number.isSafeInteger(p.createdAt) && p.createdAt >= 0 ? p.createdAt : Date.now();
        out.push({
          id,
          name,
          hymnIds: sanitizeHymnIds(p.ids || p.hymnIds || [], 1000),
          createdAt,
        });
        if (out.length >= 200) break;
      }
      return out;
    } catch {
      return [];
    }
  }

  function writeLocalFromCloud(favorites, playlists) {
    const cleanFavs = sanitizeHymnIds(favorites, 1000);
    const webLists = (Array.isArray(playlists) ? playlists : [])
      .filter(p => p && typeof p.id === 'string' && typeof p.name === 'string')
      .map(p => ({
        id: p.id,
        name: p.name.trim(),
        ids: sanitizeHymnIds(p.hymnIds || p.ids || [], 1000),
        createdAt: Number.isSafeInteger(p.createdAt) && p.createdAt >= 0 ? p.createdAt : Date.now(),
      }));
    try {
      localStorage.setItem('ebp-favorites', JSON.stringify(cleanFavs));
      localStorage.setItem('ebp-lists', JSON.stringify(webLists));
    } catch {}
    window.dispatchEvent(new CustomEvent('ebp:sync-updated', {
      detail: { favorites: cleanFavs, playlists: webLists },
    }));
  }

  function mergeLocalAndCloud(cloudData) {
    const localFavs = readLocalFavorites();
    const cloudFavs = sanitizeHymnIds(cloudData?.favorites, 1000);
    const mergedFavs = sanitizeHymnIds([...cloudFavs, ...localFavs], 1000);

    const localLists = readLocalPlaylists();
    const cloudLists = Array.isArray(cloudData?.playlists) ? cloudData.playlists : [];
    const byId = new Map();
    cloudLists.forEach(p => {
      if (p && typeof p.id === 'string' && typeof p.name === 'string') {
        byId.set(p.id, {
          id: p.id,
          name: p.name.trim().slice(0, 100),
          hymnIds: sanitizeHymnIds(p.hymnIds || p.ids || [], 1000),
          createdAt: Number.isSafeInteger(p.createdAt) && p.createdAt >= 0 ? p.createdAt : Date.now(),
        });
      }
    });
    let hadLocalOnly = mergedFavs.length !== cloudFavs.length;
    localLists.forEach(p => {
      if (!byId.has(p.id)) {
        byId.set(p.id, p);
        hadLocalOnly = true;
      } else {
        const existing = byId.get(p.id);
        const combined = sanitizeHymnIds([...existing.hymnIds, ...p.hymnIds], 1000);
        if (combined.length !== existing.hymnIds.length) {
          existing.hymnIds = combined;
          hadLocalOnly = true;
        }
      }
    });

    const mergedPlaylists = [...byId.values()].slice(0, 200);
    return { mergedFavs, mergedPlaylists, hadLocalOnly };
  }

  // ── Session Persistence (Untrusted Admin -> sessionStorage; Trusted Admin & Member -> localStorage) ──
  let session = null;
  let cloudMeta = {
    updatedAt: 0,
    recents: [],
    preferences: {},
  };

  function readSavedDeviceRecord() {
    try {
      const raw = localStorage.getItem(ADMIN_DEVICE_TOKEN_KEY);
      if (!raw) return null;
      const parsed = safeJsonParse(raw, null);
      if (parsed && typeof parsed.deviceToken === 'string' && /^[a-f0-9]{64}$/i.test(parsed.deviceToken)) {
        return parsed;
      }
    } catch {}
    return null;
  }

  function writeSavedDeviceRecord(rec) {
    try {
      if (!rec) localStorage.removeItem(ADMIN_DEVICE_TOKEN_KEY);
      else localStorage.setItem(ADMIN_DEVICE_TOKEN_KEY, JSON.stringify(rec));
    } catch {}
  }

  function detectDeviceDefaults() {
    const ua = String(navigator.userAgent || '');
    let browser = 'Browser';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/OPR\//i.test(ua)) browser = 'Opera';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';
    else if (/CriOS|Chrome\//i.test(ua)) browser = 'Chrome';
    else if (/Safari\//i.test(ua)) browser = 'Safari';

    let os = 'Desktop';
    let deviceType = 'desktop';
    let deviceName = 'PC';
    if (/iPhone/i.test(ua)) {
      os = 'iOS';
      deviceType = 'phone';
      deviceName = 'iPhone';
    } else if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
      os = 'iPadOS';
      deviceType = 'tablet';
      deviceName = 'iPad';
    } else if (/Android/i.test(ua)) {
      os = 'Android';
      deviceType = /Mobile/i.test(ua) ? 'phone' : 'tablet';
      deviceName = deviceType === 'phone' ? 'Android' : 'Android Tablet';
    } else if (/Macintosh|Mac OS X/i.test(ua)) {
      os = 'macOS';
      deviceType = 'laptop';
      deviceName = 'Mac';
    } else if (/Windows/i.test(ua)) {
      os = 'Windows';
      deviceType = 'desktop';
      deviceName = 'Windows PC';
    } else if (/Linux/i.test(ua)) {
      os = 'Linux';
      deviceType = 'desktop';
      deviceName = 'Linux PC';
    }
    return {
      label: `${deviceName} · ${browser}`,
      deviceType,
      browserHint: `${browser} · ${os}`,
    };
  }

  function loadStoredSession() {
    try {
      const adminRaw = sessionStorage.getItem(ADMIN_STORAGE_KEY);
      if (adminRaw) {
        const parsed = safeJsonParse(adminRaw, null);
        if (parsed?.token && parsed?.user?.id) return { ...parsed, trusted: false };
      }
    } catch {}
    try {
      const trustedRaw = localStorage.getItem(ADMIN_TRUSTED_STORAGE_KEY);
      if (trustedRaw) {
        const parsed = safeJsonParse(trustedRaw, null);
        if (parsed?.token && parsed?.user?.id && parsed?.user?.role === 'admin') {
          return { ...parsed, trusted: true };
        }
      }
    } catch {}
    try {
      const memberRaw = localStorage.getItem(MEMBER_STORAGE_KEY);
      if (memberRaw) {
        const parsed = safeJsonParse(memberRaw, null);
        if (parsed?.token && parsed?.user?.id) return parsed;
      }
    } catch {}
    return null;
  }

  function persistSession(next, opts = {}) {
    const prevTrusted = Boolean(session?.trusted);
    const shouldTrustAdmin =
      next?.user?.role === 'admin'
        ? opts.trusted !== undefined
          ? Boolean(opts.trusted)
          : next.trusted !== undefined
            ? Boolean(next.trusted)
            : prevTrusted
        : false;
    session = next ? { ...next, ...(next.user?.role === 'admin' ? { trusted: shouldTrustAdmin } : {}) } : null;
    try { sessionStorage.removeItem(ADMIN_STORAGE_KEY); } catch {}
    try { localStorage.removeItem(ADMIN_TRUSTED_STORAGE_KEY); } catch {}
    try { localStorage.removeItem(MEMBER_STORAGE_KEY); } catch {}
    if (session && session.token && session.user) {
      const payload = JSON.stringify({
        token: session.token,
        user: session.user,
        updatedAt: session.updatedAt || 0,
        ...(session.trusted ? { trusted: true, trustedDeviceId: session.trustedDeviceId || null } : {}),
      });
      if (session.user.role === 'admin') {
        if (session.trusted) {
          try { localStorage.setItem(ADMIN_TRUSTED_STORAGE_KEY, payload); } catch {}
        } else {
          try { sessionStorage.setItem(ADMIN_STORAGE_KEY, payload); } catch {}
        }
      } else {
        try { localStorage.setItem(MEMBER_STORAGE_KEY, payload); } catch {}
      }
    }
    renderNavAuth();
    window.dispatchEvent(new CustomEvent('ebp:authchange', { detail: { session } }));
  }

  session = loadStoredSession();
  if (session?.updatedAt) cloudMeta.updatedAt = Number(session.updatedAt) || 0;

  function clearSessionLocal(forgetTrustedDevice = false) {
    cloudMeta = { updatedAt: 0, recents: [], preferences: {} };
    clearTimeout(syncTimer);
    syncTimer = 0;
    if (forgetTrustedDevice) writeSavedDeviceRecord(null);
    persistSession(null);
  }

  async function maybeBindSavedTrustedDevice() {
    if (!session?.token || session?.user?.role !== 'admin') return false;
    const saved = readSavedDeviceRecord();
    if (!saved?.deviceToken) return false;
    const hints = detectDeviceDefaults();
    const res = await apiFetch('/mod/trusted-devices/bind', {
      method: 'POST',
      body: { deviceToken: saved.deviceToken, browserHint: hints.browserHint },
      keepSessionOn401: true,
    });
    if (res.ok && res.data?.device) {
      writeSavedDeviceRecord({
        ...saved,
        deviceId: res.data.device.id,
        label: res.data.device.label,
        deviceType: res.data.device.deviceType,
      });
      persistSession(
        { ...session, trusted: true, trustedDeviceId: res.data.device.id },
        { trusted: true },
      );
      return true;
    }
    if (res.status === 403 || res.status === 404) {
      writeSavedDeviceRecord(null);
      persistSession({ ...session, trusted: false }, { trusted: false });
    }
    return false;
  }

  async function trustCurrentDevice({ label, deviceType } = {}) {
    if (!session?.token || session?.user?.role !== 'admin') {
      return { ok: false, error: 'forbidden' };
    }
    const defaults = detectDeviceDefaults();
    const cleanLabel = String(label || defaults.label).trim().slice(0, 60);
    const cleanType = deviceType || defaults.deviceType;
    const res = await apiFetch('/mod/trusted-devices', {
      method: 'POST',
      body: {
        label: cleanLabel,
        deviceType: cleanType,
        browserHint: defaults.browserHint,
      },
    });
    if (!res.ok || !res.data?.device || !res.data?.deviceToken) {
      return { ok: false, status: res.status, error: res.data?.error || 'trust_failed' };
    }
    writeSavedDeviceRecord({
      deviceId: res.data.device.id,
      deviceToken: res.data.deviceToken,
      label: res.data.device.label,
      deviceType: res.data.device.deviceType,
    });
    persistSession(
      { ...session, trusted: true, trustedDeviceId: res.data.device.id },
      { trusted: true },
    );
    return { ok: true, device: res.data.device };
  }

  async function listTrustedDevices() {
    if (!session?.token || session?.user?.role !== 'admin') {
      return { ok: false, devices: [] };
    }
    const saved = readSavedDeviceRecord();
    const headers = saved?.deviceToken ? { 'X-EBP-Device-Token': saved.deviceToken } : {};
    const res = await apiFetch('/mod/trusted-devices', { method: 'GET', headers });
    if (!res.ok) return { ok: false, status: res.status, devices: [] };
    const devices = Array.isArray(res.data?.devices) ? res.data.devices : [];
    if (session?.trusted && !devices.some(d => d.isCurrent)) {
      writeSavedDeviceRecord(null);
      persistSession({ ...session, trusted: false, trustedDeviceId: null }, { trusted: false });
    }
    return {
      ok: true,
      devices,
      maxDevices: Number(res.data?.maxDevices || 5),
      ttlDays: Number(res.data?.ttlDays || 90),
    };
  }

  async function renameTrustedDevice(id, { label, deviceType } = {}) {
    if (!session?.token || session?.user?.role !== 'admin') return { ok: false };
    const res = await apiFetch(`/mod/trusted-devices/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: {
        ...(label !== undefined ? { label: String(label).trim() } : {}),
        ...(deviceType !== undefined ? { deviceType } : {}),
      },
    });
    if (res.ok && res.data?.device) {
      const saved = readSavedDeviceRecord();
      if (saved?.deviceId === id) {
        writeSavedDeviceRecord({ ...saved, label: res.data.device.label, deviceType: res.data.device.deviceType });
      }
      return { ok: true, device: res.data.device };
    }
    return { ok: false, status: res.status, error: res.data?.error || 'rename_failed' };
  }

  async function revokeTrustedDevice(id) {
    if (!session?.token || session?.user?.role !== 'admin') return { ok: false };
    const res = await apiFetch(`/mod/trusted-devices/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) return { ok: false, status: res.status, error: res.data?.error || 'revoke_failed' };
    const saved = readSavedDeviceRecord();
    if (res.data?.revokedCurrent || saved?.deviceId === id) {
      clearSessionLocal(true);
    }
    return { ok: true, revokedCurrent: Boolean(res.data?.revokedCurrent) };
  }

  async function revokeOtherTrustedDevices() {
    if (!session?.token || session?.user?.role !== 'admin') return { ok: false };
    const saved = readSavedDeviceRecord();
    const headers = saved?.deviceToken ? { 'X-EBP-Device-Token': saved.deviceToken } : {};
    const res = await apiFetch('/mod/trusted-devices?keepCurrent=1', {
      method: 'DELETE',
      headers,
    });
    return { ok: res.ok, revokedCount: Number(res.data?.revokedCount || 0) };
  }

  async function apiFetch(path, opts = {}) {
    const headers = { Accept: 'application/json', ...(opts.headers || {}) };
    if (opts.auth !== false && session?.token) {
      headers.Authorization = `Bearer ${session.token}`;
    }
    if (opts.body && typeof opts.body === 'object' && !(opts.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }
    let res;
    try {
      res = await fetch(`${API_BASE}${path}`, {
        method: opts.method || 'GET',
        headers,
        body: opts.body && typeof opts.body === 'object' && !(opts.body instanceof FormData)
          ? JSON.stringify(opts.body)
          : opts.body,
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        signal: opts.signal,
      });
    } catch {
      return { ok: false, status: 0, data: null };
    }
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (res.status === 401 && opts.auth !== false && session?.token && !opts.keepSessionOn401) {
      clearSessionLocal(Boolean(session?.trusted));
    }
    return { ok: res.ok, status: res.status, data };
  }

  function applyCloudSnapshot(data, mergeLocal = false) {
    if (!data) return;
    cloudMeta.updatedAt = Number(data.updatedAt) || 0;
    cloudMeta.recents = sanitizeHymnIds(data.recents, 10);
    cloudMeta.preferences = data.preferences && typeof data.preferences === 'object' ? { ...data.preferences } : {};
    if (session) {
      session.updatedAt = cloudMeta.updatedAt;
    }
    if (mergeLocal) {
      const { mergedFavs, mergedPlaylists, hadLocalOnly } = mergeLocalAndCloud(data);
      writeLocalFromCloud(mergedFavs, mergedPlaylists);
      if (hadLocalOnly) scheduleSync(350);
    } else {
      writeLocalFromCloud(data.favorites || [], data.playlists || []);
    }
  }

  function buildLocalSyncPayload() {
    return {
      favorites: readLocalFavorites(),
      playlists: readLocalPlaylists(),
      recents: cloudMeta.recents || [],
      preferences: cloudMeta.preferences || {},
    };
  }

  async function loginEmail({ email, password }) {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      auth: false,
      body: { email: String(email || '').trim().toLowerCase(), password: String(password || '') },
    });
    if (!res.ok || !res.data?.token || !res.data?.user) {
      return { ok: false, status: res.status, error: res.data?.error || 'invalid_credentials', retryAfterSeconds: res.data?.retryAfterSeconds };
    }
    persistSession({ token: res.data.token, user: res.data.user, updatedAt: res.data.data?.updatedAt || 0 }, { trusted: false });
    if (res.data.user?.role === 'admin') await maybeBindSavedTrustedDevice();
    applyCloudSnapshot(res.data.data, true);
    return { ok: true, user: res.data.user };
  }

  async function registerEmail({ name, email, password }) {
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      auth: false,
      body: {
        name: String(name || '').trim(),
        email: String(email || '').trim().toLowerCase(),
        password: String(password || ''),
        language: currentLang(),
        localData: buildLocalSyncPayload(),
      },
    });
    if (!res.ok || !res.data?.token || !res.data?.user) {
      return { ok: false, status: res.status, error: res.data?.error || 'register_failed', retryAfterSeconds: res.data?.retryAfterSeconds };
    }
    persistSession({ token: res.data.token, user: res.data.user, updatedAt: res.data.data?.updatedAt || 0 });
    applyCloudSnapshot(res.data.data, false);
    return { ok: true, user: res.data.user, emailDeliveryPending: !!res.data.emailDeliveryPending };
  }

  async function loginGoogle(idToken) {
    const res = await apiFetch('/auth/oauth/google', {
      method: 'POST',
      auth: false,
      body: { idToken, localData: buildLocalSyncPayload() },
    });
    if (!res.ok || !res.data?.token || !res.data?.user) {
      return { ok: false, status: res.status, error: res.data?.error || 'oauth_failed', retryAfterSeconds: res.data?.retryAfterSeconds };
    }
    persistSession({ token: res.data.token, user: res.data.user, updatedAt: res.data.data?.updatedAt || 0 }, { trusted: false });
    if (res.data.user?.role === 'admin') await maybeBindSavedTrustedDevice();
    applyCloudSnapshot(res.data.data, true);
    return { ok: true, user: res.data.user, isNewUser: !!res.data.isNewUser };
  }

  async function loginApple({ identityToken, rawNonce, givenName, familyName }) {
    const res = await apiFetch('/auth/oauth/apple', {
      method: 'POST',
      auth: false,
      body: {
        identityToken,
        rawNonce,
        givenName: givenName || undefined,
        familyName: familyName || undefined,
        localData: buildLocalSyncPayload(),
      },
    });
    if (!res.ok || !res.data?.token || !res.data?.user) {
      return { ok: false, status: res.status, error: res.data?.error || 'oauth_failed', retryAfterSeconds: res.data?.retryAfterSeconds };
    }
    persistSession({ token: res.data.token, user: res.data.user, updatedAt: res.data.data?.updatedAt || 0 }, { trusted: false });
    if (res.data.user?.role === 'admin') await maybeBindSavedTrustedDevice();
    applyCloudSnapshot(res.data.data, true);
    return { ok: true, user: res.data.user, isNewUser: !!res.data.isNewUser };
  }

  async function requestPasswordReset(email) {
    const res = await apiFetch('/auth/recovery/request', {
      method: 'POST',
      auth: false,
      body: { email: String(email || '').trim().toLowerCase(), language: currentLang() },
    });
    return { ok: res.ok, status: res.status, error: res.data?.error || null, retryAfterSeconds: res.data?.retryAfterSeconds };
  }

  async function resendVerification() {
    if (!session?.token) return { ok: false, error: 'unauthorized' };
    const res = await apiFetch('/auth/verification/request', {
      method: 'POST',
      body: { language: currentLang() },
    });
    return { ok: res.ok, status: res.status, error: res.data?.error || null };
  }

  async function acceptUgcTerms() {
    if (!session?.token) return { ok: false, error: 'unauthorized' };
    const res = await apiFetch('/auth/ugc-terms/accept', {
      method: 'POST',
      body: { version: '2026-11-17' },
    });
    if (res.ok && res.data?.user) {
      persistSession({ token: session.token, user: res.data.user, updatedAt: session.updatedAt || 0 });
      return { ok: true, user: res.data.user };
    }
    return { ok: false, status: res.status, error: res.data?.error || 'failed' };
  }

  async function updateProfile(patch) {
    if (!session?.token) return { ok: false, error: 'unauthorized' };
    const res = await apiFetch('/auth/profile', {
      method: 'PUT',
      body: patch || {},
    });
    if (res.ok && res.data?.user) {
      persistSession({ token: session.token, user: res.data.user, updatedAt: session.updatedAt || 0 });
      return { ok: true, user: res.data.user };
    }
    return { ok: false, status: res.status, error: res.data?.error || 'invalid_profile' };
  }

  async function refreshSync(mergeLocal = true) {
    if (!session?.token) return { ok: false };
    const res = await apiFetch('/sync', { method: 'GET' });
    if (!res.ok || !res.data?.user) return { ok: false, status: res.status };
    persistSession({
      token: session.token,
      user: res.data.user,
      updatedAt: res.data.data?.updatedAt || 0,
    });
    applyCloudSnapshot(res.data.data, mergeLocal);
    return { ok: true, user: res.data.user, data: res.data.data };
  }

  let syncTimer = 0;
  let syncInFlight = false;

  async function pushSyncNow(allowConflictRetry = true) {
    if (!session?.token || syncInFlight) return false;
    syncInFlight = true;
    try {
      const payload = {
        ...buildLocalSyncPayload(),
        expectedRevision: Number.isSafeInteger(cloudMeta.updatedAt) && cloudMeta.updatedAt >= 0 ? cloudMeta.updatedAt : 0,
      };
      const res = await apiFetch('/sync', { method: 'PUT', body: payload });
      if (res.ok && res.data?.updatedAt) {
        cloudMeta.updatedAt = Number(res.data.updatedAt);
        if (session) {
          session.updatedAt = cloudMeta.updatedAt;
          persistSession(session);
        }
        return true;
      }
      if (res.status === 409 && allowConflictRetry) {
        syncInFlight = false;
        const fresh = await refreshSync(true);
        if (fresh.ok) return pushSyncNow(false);
      }
      return false;
    } finally {
      syncInFlight = false;
    }
  }

  function scheduleSync(delayMs = 1500) {
    if (!session?.token) return;
    clearTimeout(syncTimer);
    syncTimer = window.setTimeout(() => {
      syncTimer = 0;
      void pushSyncNow(true);
    }, delayMs);
  }

  async function signOut() {
    const oldToken = session?.token || null;
    clearSessionLocal();
    if (oldToken) {
      fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${oldToken}`, 'Content-Type': 'application/json' },
        body: '{}',
        credentials: 'omit',
      }).catch(() => {});
    }
  }

  // ── Shared Top-Navbar & Mobile Drawer Auth Controls ─────────────────────
  const USER_SVG = '<svg class="cwb-auth-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>';
  const SHIELD_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v6c0 5 3.5 8.5 7 9 3.5-.5 7-4 7-9V6l-7-3Z"/><path d="m9.5 12 1.8 1.8 3.6-3.8"/></svg>';
  const BOOKMARK_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
  const LOGOUT_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';

  let authPopoverEl = null;

  function safeAvatarUrl(user) {
    const raw = user?.avatarUrl;
    return typeof raw === 'string' && raw.startsWith(AVATAR_CDN_PREFIX) ? raw : null;
  }

  function closeAuthPopover(returnFocus = false) {
    if (!authPopoverEl || authPopoverEl.hidden) return;
    authPopoverEl.hidden = true;
    const anchor = document.getElementById('ebp-nav-auth');
    if (anchor) {
      anchor.setAttribute('aria-expanded', 'false');
      if (returnFocus) anchor.focus({ preventScroll: true });
    }
  }

  function positionAuthPopover(anchor) {
    if (!authPopoverEl || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const popW = 248;
    const left = Math.max(12, Math.min(window.innerWidth - popW - 12, rect.right - popW));
    const top = Math.min(window.innerHeight - 240, rect.bottom + 8);
    authPopoverEl.style.left = `${Math.round(left)}px`;
    authPopoverEl.style.top = `${Math.round(top)}px`;
  }

  function ensureAuthPopover() {
    if (authPopoverEl) return authPopoverEl;
    const pop = document.createElement('div');
    pop.id = 'ebp-auth-popover';
    pop.className = 'ebp-auth-popover';
    pop.setAttribute('role', 'menu');
    pop.hidden = true;
    document.body.appendChild(pop);
    authPopoverEl = pop;
    return pop;
  }

  function populateAuthPopover() {
    if (!authPopoverEl || !session?.user) return;
    const u = session.user;
    const t = NAV_TEXT[currentLang()] || NAV_TEXT.es;
    authPopoverEl.setAttribute('aria-label', t.menuLabel);
    authPopoverEl.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'ebp-auth-pop-head';
    const nameRow = document.createElement('div');
    nameRow.className = 'ebp-auth-pop-name-row';
    const strong = document.createElement('strong');
    strong.textContent = u.name || u.email || t.account;
    nameRow.appendChild(strong);
    if (u.role === 'admin') {
      const chip = document.createElement('span');
      chip.className = 'ebp-auth-role-chip';
      chip.textContent = t.adminBadge;
      nameRow.appendChild(chip);
    }
    const emailEl = document.createElement('small');
    emailEl.textContent = u.email || '';
    head.append(nameRow, emailEl);
    authPopoverEl.appendChild(head);

    const addItem = (tag, href, iconSvg, label, extraClass, onClick) => {
      const item = document.createElement(tag);
      item.className = `ebp-auth-pop-item${extraClass ? ' ' + extraClass : ''}`;
      item.setAttribute('role', 'menuitem');
      if (tag === 'a') item.href = href;
      else item.type = 'button';
      item.innerHTML = `${iconSvg}<span></span>`;
      item.querySelector('span').textContent = label;
      if (onClick) item.addEventListener('click', onClick);
      else item.addEventListener('click', () => closeAuthPopover(false));
      authPopoverEl.appendChild(item);
    };

    addItem('a', '/login', USER_SVG, t.account);
    addItem('a', '/favoritos', BOOKMARK_SVG, t.favorites);
    if (u.role === 'admin') {
      addItem('a', '/login#admin', SHIELD_SVG, t.adminPanel, 'is-admin');
    }
    const sep = document.createElement('div');
    sep.className = 'ebp-auth-pop-sep';
    authPopoverEl.appendChild(sep);
    addItem('button', null, LOGOUT_SVG, t.signOut, 'is-danger', () => {
      closeAuthPopover(false);
      void signOut();
    });
  }

  function renderNavAuth() {
    const t = NAV_TEXT[currentLang()] || NAV_TEXT.es;
    const isLoginRoute = /^\/login(?:\.html)?\/?$/i.test(location.pathname);

    // 1. Desktop navbar action
    const actions = document.querySelector('.cwb-desktop-actions');
    if (actions) {
      let existing = document.getElementById('ebp-nav-auth');
      if (existing) existing.remove();
      closeAuthPopover(false);

      const cta = actions.querySelector('.cwb-cta-desktop');
      if (session?.user) {
        const u = session.user;
        const btn = document.createElement('button');
        btn.id = 'ebp-nav-auth';
        btn.type = 'button';
        btn.className = 'cwb-auth-btn is-signed-in' + (isLoginRoute ? ' is-current' : '');
        btn.setAttribute('aria-haspopup', 'menu');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', `${t.account}: ${u.name || u.email}`);
        btn.title = u.name || u.email || t.account;

        const avatarSrc = safeAvatarUrl(u);
        const avatarWrap = document.createElement('span');
        avatarWrap.className = 'cwb-auth-avatar';
        if (avatarSrc) {
          const img = document.createElement('img');
          img.src = avatarSrc;
          img.alt = '';
          img.width = 36;
          img.height = 36;
          avatarWrap.appendChild(img);
        } else {
          avatarWrap.textContent = (u.initials || 'U').slice(0, 2).toUpperCase();
        }
        btn.append(avatarWrap);

        btn.addEventListener('click', e => {
          e.stopPropagation();
          const pop = ensureAuthPopover();
          if (!pop.hidden) {
            closeAuthPopover(false);
            return;
          }
          window.EBPLang?.closeMenu?.();
          populateAuthPopover();
          pop.hidden = false;
          positionAuthPopover(btn);
          btn.setAttribute('aria-expanded', 'true');
        });
        if (cta) actions.insertBefore(btn, cta);
        else actions.appendChild(btn);
      } else {
        const link = document.createElement('a');
        link.id = 'ebp-nav-auth';
        link.className = 'cwb-auth-btn' + (isLoginRoute ? ' is-current' : '');
        link.href = '/login';
        link.setAttribute('aria-label', t.drawerSignInTitle);
        link.title = t.drawerSignInTitle;
        link.innerHTML = USER_SVG;
        if (isLoginRoute) link.setAttribute('aria-current', 'page');
        if (cta) actions.insertBefore(link, cta);
        else actions.appendChild(link);
      }
    }

    // 1b. Reader simplified top-right account slot (#reader-auth-slot)
    const readerSlot = document.getElementById('reader-auth-slot');
    if (readerSlot) {
      readerSlot.replaceChildren();
      if (session?.user) {
        const u = session.user;
        const btn = document.createElement('button');
        btn.id = 'ebp-reader-auth';
        btn.type = 'button';
        btn.className = 'cwb-auth-btn is-signed-in';
        btn.setAttribute('aria-haspopup', 'menu');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', `${t.account}: ${u.name || u.email}`);
        btn.title = u.name || u.email || t.account;
        const avatarSrc = safeAvatarUrl(u);
        const avatarWrap = document.createElement('span');
        avatarWrap.className = 'cwb-auth-avatar';
        if (avatarSrc) {
          const img = document.createElement('img');
          img.src = avatarSrc;
          img.alt = '';
          img.width = 36;
          img.height = 36;
          avatarWrap.appendChild(img);
        } else {
          avatarWrap.textContent = (u.initials || 'U').slice(0, 2).toUpperCase();
        }
        btn.append(avatarWrap);
        btn.addEventListener('click', e => {
          e.stopPropagation();
          const pop = ensureAuthPopover();
          if (!pop.hidden) {
            closeAuthPopover(false);
            return;
          }
          window.EBPLang?.closeMenu?.();
          populateAuthPopover();
          pop.hidden = false;
          positionAuthPopover(btn);
          btn.setAttribute('aria-expanded', 'true');
        });
        readerSlot.appendChild(btn);
      } else {
        const link = document.createElement('a');
        link.id = 'ebp-reader-auth';
        link.className = 'cwb-auth-btn';
        link.href = `/login?next=${encodeURIComponent(location.pathname || '/himnos')}`;
        link.setAttribute('aria-label', t.drawerSignInTitle);
        link.title = t.drawerSignInTitle;
        link.innerHTML = USER_SVG;
        readerSlot.appendChild(link);
      }
    }

    // 2. Mobile Vaul drawer account item
    const drawerBody = document.querySelector('#cwb-drawer .cwb-drawer-body');
    if (drawerBody) {
      let group = document.getElementById('ebp-drawer-auth-group');
      if (!group) {
        group = document.createElement('div');
        group.id = 'ebp-drawer-auth-group';
        group.className = 'cwb-drawer-group';
        const groups = drawerBody.querySelectorAll('.cwb-drawer-group');
        const lastGroup = groups[groups.length - 1];
        if (lastGroup) drawerBody.insertBefore(group, lastGroup);
        else drawerBody.appendChild(group);
      }
      group.innerHTML = '';
      const heading = document.createElement('p');
      heading.className = 'cwb-drawer-label';
      heading.textContent = t.drawerGroup;
      group.appendChild(heading);

      if (session?.user) {
        const u = session.user;
        const accLink = document.createElement('a');
        accLink.className = 'cwb-drawer-item';
        accLink.href = '/login';
        accLink.innerHTML = `<span class="cwb-drawer-ico">${USER_SVG}</span><span><strong></strong><small></small></span>`;
        accLink.querySelector('strong').textContent = u.name || t.account;
        accLink.querySelector('small').textContent = u.role === 'admin' ? t.drawerAdminSub : t.drawerAccountSub;
        group.appendChild(accLink);

        if (u.role === 'admin') {
          const admLink = document.createElement('a');
          admLink.className = 'cwb-drawer-item';
          admLink.href = '/login#admin';
          admLink.innerHTML = `<span class="cwb-drawer-ico">${SHIELD_SVG}</span><span><strong></strong><small></small></span>`;
          admLink.querySelector('strong').textContent = t.adminPanel;
          admLink.querySelector('small').textContent = u.email || '';
          group.appendChild(admLink);
        }
      } else {
        const loginLink = document.createElement('a');
        loginLink.className = 'cwb-drawer-item';
        loginLink.href = '/login';
        loginLink.innerHTML = `<span class="cwb-drawer-ico">${USER_SVG}</span><span><strong></strong><small></small></span>`;
        loginLink.querySelector('strong').textContent = t.drawerSignInTitle;
        loginLink.querySelector('small').textContent = t.drawerSignInSub;
        group.appendChild(loginLink);
      }
    }
  }

  function bindGlobalListeners() {
    document.addEventListener('pointerdown', e => {
      if (!authPopoverEl || authPopoverEl.hidden) return;
      const anchor = document.getElementById('ebp-nav-auth');
      const readerAnchor = document.getElementById('ebp-reader-auth');
      if (authPopoverEl.contains(e.target) || anchor?.contains(e.target) || readerAnchor?.contains(e.target)) return;
      closeAuthPopover(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && authPopoverEl && !authPopoverEl.hidden) {
        e.preventDefault();
        closeAuthPopover(true);
      }
    });
    window.addEventListener('resize', () => closeAuthPopover(false), { passive: true });
    window.addEventListener('ebp:langchange', () => {
      renderNavAuth();
      if (authPopoverEl && !authPopoverEl.hidden) populateAuthPopover();
    });
    window.addEventListener('storage', e => {
      if (e.key === MEMBER_STORAGE_KEY || e.key === ADMIN_TRUSTED_STORAGE_KEY) {
        session = loadStoredSession();
        renderNavAuth();
        window.dispatchEvent(new CustomEvent('ebp:authchange', { detail: { session } }));
      }
    });
  }

  window.EBPAuth = {
    API_BASE,
    GOOGLE_CLIENT_ID,
    APPLE_CLIENT_ID,
    AVATAR_CDN_PREFIX,
    getSession: () => session,
    getUser: () => session?.user || null,
    getToken: () => session?.token || null,
    isSignedIn: () => Boolean(session?.token && session?.user),
    isAdmin: () => Boolean(session?.token && session?.user?.role === 'admin'),
    isTrustedAdminDevice: () => Boolean(session?.token && session?.user?.role === 'admin' && session?.trusted),
    detectDeviceDefaults,
    trustCurrentDevice,
    listTrustedDevices,
    renameTrustedDevice,
    revokeTrustedDevice,
    revokeOtherTrustedDevices,
    loginEmail,
    registerEmail,
    loginGoogle,
    loginApple,
    requestPasswordReset,
    resendVerification,
    acceptUgcTerms,
    updateProfile,
    refreshSync,
    scheduleSync,
    pushSyncNow,
    signOut,
    apiFetch,
    readLocalFavorites,
    readLocalPlaylists,
    renderNavAuth,
  };

  function boot() {
    bindGlobalListeners();
    renderNavAuth();
    // Only refresh cloud favorites/playlists if the user is ALREADY signed in (0 Worker calls for anonymous visitors!)
    if (session?.token) {
      void refreshSync(true);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
