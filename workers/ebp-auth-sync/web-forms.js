/**
 * Turnstile-protected public web forms on himnarioebp.com:
 *  - GET  /turnstile/config                    (returns public Turnstile site key)
 *  - POST /feedback                            (native website feedback -> D1 backup + ADMIN_EMAIL)
 *  - POST /churches/public-submit              (web church submission + optional compressed photos -> D1 pending + ADMIN_EMAIL)
 *  - POST /churches/:id/public-update-request  (verified church edit request + optional photos -> D1 church_update_requests + ADMIN_EMAIL)
 */
import { RequestError, parseJsonBody, checkRateLimit } from './security.js';
import { ADMIN_EMAIL } from './community.js';

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const AUDIO_PUBLIC_BASE = 'https://audio.himnarioebp.com/';
const ADMIN_REVIEW_URL = 'https://himnarioebp.com/account?admin=1';

export const MAX_PUBLIC_PHOTOS = 3;
export const MAX_PUBLIC_PHOTO_BYTES = 1_500_000; // 1.5 MB hard cap per photo
export const MAX_PUBLIC_PHOTOS_TOTAL_BYTES = 4_000_000; // 4 MB total photo cap per request
const MAX_MULTIPART_CONTENT_LENGTH = 4_800_000; // ~4.8 MB upper envelope incl. boundaries & fields
const MAX_PENDING_QUEUE_CAP = 30; // Circuit breaker so spam cannot accumulate unbounded pending R2 objects

const ALLOWED_WEB_ORIGINS = new Set([
  'https://himnarioebp.com',
  'https://www.himnarioebp.com',
  'https://security-auth.ebp-himnario.pages.dev',
]);

const ALLOWED_HOSTNAMES = new Set([
  'himnarioebp.com',
  'www.himnarioebp.com',
  'security-auth.ebp-himnario.pages.dev',
]);

const FEEDBACK_CATEGORIES = {
  audio: new Set(['lyrics_error', 'audio_error', 'missing_audio', 'submit_audio', 'other']),
  site: new Set(['suggestion', 'bug', 'projector', 'other']),
};

const FEEDBACK_CATEGORY_LABELS = {
  lyrics_error: 'Error en letra',
  audio_error: 'Error en audio',
  missing_audio: 'Falta grabación',
  submit_audio: 'Compartir grabación de audio',
  suggestion: 'Sugerencia',
  bug: 'Fallo / error técnico',
  projector: 'Proyector / presentación',
  other: 'Otro',
};

const ALLOWED_PLATFORMS = new Set(['', 'ios', 'ipad', 'android', 'web', 'projector']);
const ALLOWED_MOBILE_PLATFORMS = new Set(['ios', 'ipad', 'android']);
const ALLOWED_CHANGE_TYPES = new Set(['hours', 'pastor', 'address', 'contact', 'photos', 'other']);
const CHANGE_TYPE_LABELS = {
  hours: 'Horarios de culto',
  pastor: 'Encargado / Siervo',
  address: 'Dirección / Mapa',
  contact: 'Contacto público',
  photos: 'Fotografías',
  other: 'Otro detalle',
};
const ALLOWED_PHOTOS_MODES = new Set(['keep', 'add', 'replace']);

function cleanSingleLine(value, maxLen) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new RequestError(400, 'invalid_input');
  const cleaned = value
    .replace(/[\r\n\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;
  if (cleaned.length > maxLen) throw new RequestError(400, 'input_too_long');
  return cleaned;
}

function cleanMultiLine(value, minLen, maxLen) {
  if (typeof value !== 'string') throw new RequestError(400, 'invalid_message');
  const normalized = value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim();
  if (normalized.length < minLen) throw new RequestError(400, 'message_too_short');
  if (normalized.length > maxLen) throw new RequestError(400, 'message_too_long');
  return normalized;
}

function cleanOptionalPhone(value) {
  const s = cleanSingleLine(value, 32);
  if (!s) return null;
  if (!/^[+0-9()\s.-]{5,32}$/.test(s) || s.replace(/\D/g, '').length < 7) {
    throw new RequestError(400, 'invalid_church');
  }
  return s;
}

function cleanOptionalPublicWebsite(value) {
  const s = cleanSingleLine(value, 240);
  if (!s) return null;
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  let parsedUrl;
  try {
    parsedUrl = new URL(withProto);
  } catch {
    throw new RequestError(400, 'invalid_church');
  }
  if (
    (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') ||
    !parsedUrl.hostname ||
    !parsedUrl.hostname.includes('.')
  ) {
    throw new RequestError(400, 'invalid_church');
  }
  return parsedUrl.toString().slice(0, 240);
}

function cleanOptionalMultiLine(value, maxLen) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') throw new RequestError(400, 'invalid_input');
  const normalized = value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim();
  if (!normalized) return null;
  if (normalized.length > maxLen) throw new RequestError(400, 'input_too_long');
  return normalized;
}

function cleanOptionalEmail(value) {
  const email = cleanSingleLine(value, 120);
  if (!email) return null;
  if (!/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(email)) {
    throw new RequestError(400, 'invalid_email');
  }
  return email.toLowerCase();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function assertAllowedOrigin(request, env) {
  const origin = request.headers.get('Origin') || '';
  if (ALLOWED_WEB_ORIGINS.has(origin)) return;
  if (env.TURNSTILE_ALLOW_TEST === 'true' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return;
  }
  throw new RequestError(403, 'origin_not_allowed');
}

export function inspectImageBytes(bytes) {
  if (!bytes || bytes.byteLength < 12) {
    throw new RequestError(400, 'invalid_photo');
  }
  if (bytes.byteLength > MAX_PUBLIC_PHOTO_BYTES) {
    throw new RequestError(413, 'photo_too_large');
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  throw new RequestError(400, 'invalid_photo_format');
}

async function parseBodyAndPhotos(request) {
  const ct = (request.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('multipart/form-data')) {
    const cl = Number(request.headers.get('content-length'));
    if (Number.isFinite(cl) && cl > MAX_MULTIPART_CONTENT_LENGTH) {
      throw new RequestError(413, 'payload_too_large');
    }
    let formData;
    try {
      formData = await request.formData();
    } catch {
      throw new RequestError(400, 'invalid_form_data');
    }
    let body = {};
    const rawPayload = formData.get('payload');
    if (typeof rawPayload === 'string' && rawPayload.trim()) {
      if (rawPayload.length > 32768) throw new RequestError(413, 'payload_too_large');
      try {
        const parsed = JSON.parse(rawPayload);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new RequestError(400, 'invalid_json');
        }
        body = parsed;
      } catch (err) {
        if (err instanceof RequestError) throw err;
        throw new RequestError(400, 'invalid_json');
      }
    } else {
      for (const [key, val] of formData.entries()) {
        if (typeof val === 'string' && key !== 'payload') {
          body[key] = val;
        }
      }
    }

    const fileEntries = [];
    for (const [key, val] of formData.entries()) {
      if ((key === 'photos' || key === 'photo' || key === 'photos[]') && val && typeof val !== 'string') {
        if (typeof val.size === 'number' && val.size === 0) continue;
        fileEntries.push(val);
      }
    }
    if (fileEntries.length > MAX_PUBLIC_PHOTOS) {
      throw new RequestError(400, 'too_many_photos');
    }

    const validatedPhotos = [];
    let totalBytes = 0;
    for (const file of fileEntries) {
      if (typeof file.size === 'number' && file.size > MAX_PUBLIC_PHOTO_BYTES) {
        throw new RequestError(413, 'photo_too_large');
      }
      const ab = await file.arrayBuffer();
      const bytes = new Uint8Array(ab);
      const { ext, mime } = inspectImageBytes(bytes);
      totalBytes += bytes.byteLength;
      if (totalBytes > MAX_PUBLIC_PHOTOS_TOTAL_BYTES) {
        throw new RequestError(413, 'payload_too_large');
      }
      validatedPhotos.push({ bytes, ext, mime });
    }
    return { body, photos: validatedPhotos };
  }

  const { body } = await parseJsonBody(request);
  return { body, photos: [] };
}

async function assertPendingQueueWithinLimit(env) {
  if (!env?.DB) return;
  try {
    const pendingChurches = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM churches WHERE status = 'pending'",
    ).first();
    let pendingUpdatesCount = 0;
    try {
      const pendingUpdates = await env.DB.prepare(
        "SELECT COUNT(*) AS n FROM church_update_requests WHERE status = 'pending'",
      ).first();
      pendingUpdatesCount = Number(pendingUpdates?.n || 0);
    } catch {
      // Table may not exist in older unit-test mock fixtures
      pendingUpdatesCount = 0;
    }
    const totalPending = Number(pendingChurches?.n || 0) + pendingUpdatesCount;
    if (totalPending >= MAX_PENDING_QUEUE_CAP) {
      throw new RequestError(503, 'moderation_queue_full');
    }
  } catch (err) {
    if (err instanceof RequestError) throw err;
  }
}

async function uploadPendingPhotos(env, subPath, validatedPhotos) {
  if (!validatedPhotos.length) return [];
  if (!env?.MEDIA_BUCKET || typeof env.MEDIA_BUCKET.put !== 'function') {
    throw new RequestError(503, 'photo_storage_unavailable');
  }
  const uploadedKeys = [];
  const urls = [];
  try {
    for (const item of validatedPhotos) {
      const key = `church-photos/pending/${subPath}/${crypto.randomUUID()}.${item.ext}`;
      await env.MEDIA_BUCKET.put(key, item.bytes, {
        httpMetadata: {
          contentType: item.mime,
          cacheControl: 'public, max-age=31536000, immutable',
        },
      });
      uploadedKeys.push(key);
      urls.push(`${AUDIO_PUBLIC_BASE}${key}`);
    }
    return urls;
  } catch (err) {
    if (typeof env.MEDIA_BUCKET.delete === 'function') {
      for (const key of uploadedKeys) {
        try { await env.MEDIA_BUCKET.delete(key); } catch {}
      }
    }
    throw err;
  }
}

export async function verifyTurnstile(env, token, remoteIp, expectedAction, fetchImpl = fetch) {
  const secret = String(env?.TURNSTILE_SECRET || '').trim();
  if (!secret) {
    return { ok: false, status: 503, error: 'turnstile_not_configured' };
  }
  if (typeof token !== 'string' || !token.trim() || token.length > 2048) {
    return { ok: false, status: 400, error: 'turnstile_required' };
  }

  let res;
  try {
    res = await fetchImpl(SITEVERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret,
        response: token.trim(),
        remoteip: remoteIp || undefined,
        idempotency_key: crypto.randomUUID(),
      }),
    });
  } catch {
    return { ok: false, status: 502, error: 'turnstile_unreachable' };
  }

  if (!res || !res.ok) {
    return { ok: false, status: 502, error: 'turnstile_verify_failed' };
  }

  let data;
  try {
    data = await res.json();
  } catch {
    return { ok: false, status: 502, error: 'turnstile_verify_failed' };
  }

  if (!data || data.success !== true) {
    return { ok: false, status: 403, error: 'turnstile_failed' };
  }

  if (expectedAction && data.action && data.action !== expectedAction) {
    return { ok: false, status: 403, error: 'turnstile_action_mismatch' };
  }

  const host = String(data.hostname || '').toLowerCase();
  const hostOk =
    ALLOWED_HOSTNAMES.has(host) ||
    (env.TURNSTILE_ALLOW_TEST === 'true' &&
      (host === 'localhost' || host === '127.0.0.1' || host === 'example.com'));
  if (!hostOk) {
    return { ok: false, status: 403, error: 'turnstile_hostname_mismatch' };
  }

  return { ok: true };
}

function parsePublicChurchInput(body) {
  const name = cleanSingleLine(body.name, 100);
  const pastorName = cleanSingleLine(body.pastorName, 80);
  const address = cleanSingleLine(body.address, 140);
  const city = cleanSingleLine(body.city, 80);
  const state = cleanSingleLine(body.state, 60);
  const country = cleanSingleLine(body.country, 60);
  const postalCode = cleanSingleLine(body.postalCode, 24);
  const serviceTimes = cleanSingleLine(body.serviceTimes, 240);
  const publicPhone = cleanOptionalPhone(body.publicPhone);
  const publicWhatsapp = cleanOptionalPhone(body.publicWhatsapp);
  const publicEmail = cleanOptionalEmail(body.publicEmail);
  const publicWebsite = cleanOptionalPublicWebsite(body.publicWebsite);
  const submitterName = cleanSingleLine(body.submitterName, 80);
  const submitterEmail = cleanOptionalEmail(body.submitterEmail);
  const notes = cleanSingleLine(body.notes, 160);
  const lat = Number(body.lat);
  const lng = Number(body.lng);

  if (
    !name ||
    !address ||
    !city ||
    !country ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw new RequestError(400, 'invalid_church');
  }

  const contactParts = [
    submitterName ? `Enviado por: ${submitterName}` : null,
    submitterEmail ? `Correo: ${submitterEmail}` : null,
    notes ? `Nota: ${notes}` : null,
  ].filter(Boolean);
  const contactInfo = contactParts.join(' · ').slice(0, 160) || null;

  return {
    name,
    pastorName,
    address,
    city,
    state,
    country,
    postalCode,
    lat,
    lng,
    serviceTimes,
    publicPhone,
    publicWhatsapp,
    publicEmail,
    publicWebsite,
    submitterName,
    submitterEmail,
    contactInfo,
  };
}

function parseChurchUpdateInput(body, live) {
  const rawChangeTypes = Array.isArray(body.changeTypes) ? body.changeTypes : [];
  const changeTypes = [...new Set(rawChangeTypes.filter((t) => typeof t === 'string' && ALLOWED_CHANGE_TYPES.has(t)))];

  const photosModeRaw = typeof body.photosMode === 'string' ? body.photosMode.trim().toLowerCase() : 'keep';
  if (!ALLOWED_PHOTOS_MODES.has(photosModeRaw)) {
    throw new RequestError(400, 'invalid_photos_mode');
  }

  const name = body.name !== undefined ? cleanSingleLine(body.name, 100) : live.name;
  const pastorName = body.pastorName !== undefined ? cleanSingleLine(body.pastorName, 80) : (live.pastor_name ?? null);
  const address = body.address !== undefined ? cleanSingleLine(body.address, 140) : live.address;
  const city = body.city !== undefined ? cleanSingleLine(body.city, 80) : live.city;
  const state = body.state !== undefined ? cleanSingleLine(body.state, 60) : (live.state ?? null);
  const country = body.country !== undefined ? cleanSingleLine(body.country, 60) : live.country;
  const postalCode = body.postalCode !== undefined ? cleanSingleLine(body.postalCode, 24) : (live.postal_code ?? null);
  const serviceTimes = body.serviceTimes !== undefined ? cleanSingleLine(body.serviceTimes, 240) : (live.service_times ?? null);
  const publicPhone = body.publicPhone !== undefined ? cleanOptionalPhone(body.publicPhone) : (live.public_phone ?? null);
  const publicWhatsapp = body.publicWhatsapp !== undefined ? cleanOptionalPhone(body.publicWhatsapp) : (live.public_whatsapp ?? null);
  const publicEmail = body.publicEmail !== undefined ? cleanOptionalEmail(body.publicEmail) : (live.public_email ?? null);
  const publicWebsite = body.publicWebsite !== undefined ? cleanOptionalPublicWebsite(body.publicWebsite) : (live.public_website ?? null);

  let lat = Number(live.lat);
  let lng = Number(live.lng);
  if (body.lat !== undefined && body.lat !== null && body.lat !== '') {
    lat = Number(body.lat);
  }
  if (body.lng !== undefined && body.lng !== null && body.lng !== '') {
    lng = Number(body.lng);
  }
  if (!name || !address || !city || !country || !Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    throw new RequestError(400, 'invalid_church');
  }

  const reason = cleanOptionalMultiLine(body.reason, 600);
  const submitterName = cleanSingleLine(body.submitterName, 80);
  const submitterContact = cleanSingleLine(body.submitterContact ?? body.submitterEmail, 120);

  const proposed = {};
  const diffs = [];
  const compareField = (key, label, oldVal, newVal) => {
    const a = oldVal === undefined || oldVal === null ? '' : String(oldVal).trim();
    const b = newVal === undefined || newVal === null ? '' : String(newVal).trim();
    if (a !== b) {
      proposed[key] = newVal ?? null;
      diffs.push({ key, label, before: a || '—', after: b || '—' });
    }
  };

  compareField('name', 'Nombre', live.name, name);
  compareField('pastorName', 'Encargado / Siervo', live.pastor_name, pastorName);
  compareField('address', 'Dirección', live.address, address);
  compareField('city', 'Ciudad', live.city, city);
  compareField('state', 'Estado / Región', live.state, state);
  compareField('postalCode', 'Código postal', live.postal_code, postalCode);
  compareField('country', 'País', live.country, country);
  compareField('serviceTimes', 'Horarios de culto', live.service_times, serviceTimes);
  compareField('publicPhone', 'Teléfono público', live.public_phone, publicPhone);
  compareField('publicWhatsapp', 'WhatsApp', live.public_whatsapp, publicWhatsapp);
  compareField('publicEmail', 'Correo público', live.public_email, publicEmail);
  compareField('publicWebsite', 'Sitio / Redes', live.public_website, publicWebsite);

  const latMoved = Math.abs(Number(live.lat) - lat) > 0.00005;
  const lngMoved = Math.abs(Number(live.lng) - lng) > 0.00005;
  if (latMoved || lngMoved) {
    proposed.lat = Number(lat.toFixed(6));
    proposed.lng = Number(lng.toFixed(6));
    diffs.push({
      key: 'coords',
      label: 'Ubicación en mapa',
      before: `${Number(live.lat).toFixed(5)}, ${Number(live.lng).toFixed(5)}`,
      after: `${proposed.lat.toFixed(5)}, ${proposed.lng.toFixed(5)}`,
    });
  }

  return {
    changeTypes,
    photosMode: photosModeRaw,
    proposed,
    diffs,
    reason,
    submitterName,
    submitterContact,
  };
}

async function deliverFeedback(
  env,
  {
    source,
    formType,
    category,
    hymnRef,
    platform,
    appVersion = null,
    message,
    contactEmail,
    senderName = null,
  },
) {
  const id = crypto.randomUUID();
  const now = Date.now();
  const categoryLabel = FEEDBACK_CATEGORY_LABELS[category] || category;
  const typeLabel = formType === 'audio' ? 'Alabanzas y audio' : 'Sitio web, app y proyector';
  const badgePrefix = source === 'app' ? 'App Feedback' : 'Web Feedback';
  const subjectParts = [
    `[${badgePrefix}] ${categoryLabel}`,
    hymnRef ? `— ${hymnRef}` : null,
  ].filter(Boolean);
  const subject = subjectParts.join(' ').replace(/[\r\n]+/g, ' ').slice(0, 140);

  const platformLine = platform
    ? appVersion
      ? `${platform} (v${appVersion})`
      : platform
    : null;

  const textLines = [
    `Origen: ${source === 'app' ? 'App móvil' : 'Sitio web'}`,
    `Tipo: ${typeLabel}`,
    `Categoría: ${categoryLabel}`,
    hymnRef ? `Alabanza: ${hymnRef}` : null,
    platformLine ? `Plataforma: ${platformLine}` : null,
    senderName ? `Usuario: ${senderName}` : null,
    contactEmail ? `Correo de contacto: ${contactEmail}` : 'Correo de contacto: (no proporcionado)',
    `ID: ${id}`,
    '',
    'Mensaje:',
    message,
  ].filter((line) => line !== null);

  const htmlBody = `<!doctype html><html lang="es"><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#fcf9f2;color:#171211;padding:24px;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e6dfd5;border-radius:16px;padding:24px;">
        <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#6e1619;">HIMNARIO EL BUEN PASTOR · ${escapeHtml(badgePrefix.toUpperCase())}</p>
        <h2 style="margin:0 0 14px;font-size:20px;">${escapeHtml(categoryLabel)}${hymnRef ? ` · ${escapeHtml(hymnRef)}` : ''}</h2>
        <p style="margin:0 0 6px;font-size:14px;color:#5f5650;"><strong>Sección:</strong> ${escapeHtml(typeLabel)}</p>
        ${platformLine ? `<p style="margin:0 0 6px;font-size:14px;color:#5f5650;"><strong>Plataforma:</strong> ${escapeHtml(platformLine)}</p>` : ''}
        ${senderName ? `<p style="margin:0 0 6px;font-size:14px;color:#5f5650;"><strong>Usuario:</strong> ${escapeHtml(senderName)}</p>` : ''}
        <p style="margin:0 0 16px;font-size:14px;color:#5f5650;"><strong>Contacto:</strong> ${contactEmail ? escapeHtml(contactEmail) : 'No proporcionado'}</p>
        <div style="padding:16px;border-radius:12px;background:#f5efe6;white-space:pre-wrap;font-size:15px;line-height:1.6;">${escapeHtml(message)}</div>
        <p style="margin:16px 0 0;font-size:12px;color:#8a7f76;">ID de registro: ${escapeHtml(id)}</p>
      </div>
    </body></html>`;

  let emailSent = 0;
  if (env.EMAIL_ENABLED === 'true' && typeof env.EMAIL?.send === 'function') {
    try {
      await env.EMAIL.send({
        to: ADMIN_EMAIL,
        from: env.EMAIL_FROM,
        subject,
        text: textLines.join('\n'),
        html: htmlBody,
      });
      emailSent = 1;
    } catch {
      emailSent = 0;
    }
  }

  let dbSaved = false;
  if (env.DB) {
    try {
      await env.DB.prepare(
        `INSERT INTO web_feedback (id, form_type, category, hymn_ref, platform, message, contact_email, email_sent, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
      )
        .bind(id, formType, category, hymnRef, platformLine || null, message, contactEmail, emailSent, now)
        .run();
      dbSaved = true;
    } catch {
      dbSaved = false;
    }
  }

  if (!emailSent && !dbSaved) {
    throw new RequestError(503, 'feedback_delivery_unavailable');
  }

  return { ok: true, id, saved: dbSaved, notified: emailSent === 1 };
}

export async function handleWebForms(
  request,
  env,
  ctx,
  { path, json, getClientIp, rateLimitResponse, authenticate = null, fetchImpl = fetch },
) {
  if (path === '/turnstile/config' && request.method === 'GET') {
    const siteKey = String(env?.TURNSTILE_SITE_KEY || '').trim() || null;
    const configured = Boolean(siteKey && String(env?.TURNSTILE_SECRET || '').trim());
    return json({ configured, siteKey }, 200);
  }

  if (path === '/app/feedback' && request.method === 'POST') {
    // Reject browser-origin requests so web clients stay behind Turnstile on POST /feedback
    if (request.headers.get('Origin')) {
      throw new RequestError(403, 'origin_not_allowed');
    }
    const clientHeader = String(request.headers.get('X-EBP-Client') || '').trim().toLowerCase();
    if (!clientHeader || !/^(ios|ipad|android|ebp-mobile)/i.test(clientHeader)) {
      throw new RequestError(400, 'invalid_client');
    }

    const { body } = await parseJsonBody(request);

    if (
      (typeof body.website === 'string' && body.website.trim().length > 0) ||
      (typeof body.company === 'string' && body.company.trim().length > 0)
    ) {
      return json({ ok: true, id: 'accepted' }, 200);
    }

    if (typeof body.elapsedMs === 'number' && Number.isFinite(body.elapsedMs) && body.elapsedMs < 1200) {
      throw new RequestError(400, 'submitted_too_fast');
    }

    let authUser = null;
    if (typeof authenticate === 'function' && request.headers.get('Authorization')) {
      authUser = await authenticate(request, env);
      if (authUser && authUser.suspended_at != null) {
        throw new RequestError(403, 'account_suspended');
      }
    }

    const clientIp = getClientIp(request);
    const hourQuota = await checkRateLimit(env, `app-feedback-hr:${clientIp}`, {
      windowMs: 60 * 60 * 1000,
      maxAttempts: 5,
      blockDurationMs: 30 * 60 * 1000,
      increment: true,
    });
    if (!hourQuota.allowed) return rateLimitResponse(hourQuota.retryAfterSeconds);

    const dayQuota = await checkRateLimit(env, `app-feedback-day:${clientIp}`, {
      windowMs: 24 * 60 * 60 * 1000,
      maxAttempts: 15,
      blockDurationMs: 2 * 60 * 60 * 1000,
      increment: true,
    });
    if (!dayQuota.allowed) return rateLimitResponse(dayQuota.retryAfterSeconds);

    if (authUser) {
      const userQuota = await checkRateLimit(env, `app-feedback-user-hr:${authUser.id}`, {
        windowMs: 60 * 60 * 1000,
        maxAttempts: 5,
        blockDurationMs: 30 * 60 * 1000,
        increment: true,
      });
      if (!userQuota.allowed) return rateLimitResponse(userQuota.retryAfterSeconds);
    }

    const formType = body.formType === 'audio' ? 'audio' : body.formType === 'site' ? 'site' : null;
    if (!formType) throw new RequestError(400, 'invalid_form_type');

    const category = typeof body.category === 'string' ? body.category.trim() : '';
    if (!FEEDBACK_CATEGORIES[formType].has(category)) {
      throw new RequestError(400, 'invalid_category');
    }

    const hymnRef = cleanSingleLine(body.hymnRef, 120);
    const platformRaw = typeof body.platform === 'string' ? body.platform.trim().toLowerCase() : '';
    const platform = ALLOWED_MOBILE_PLATFORMS.has(platformRaw) ? platformRaw : '';
    if (!platform) {
      throw new RequestError(400, 'invalid_platform');
    }
    const appVersion = cleanSingleLine(body.appVersion, 32);
    const message = cleanMultiLine(body.message, 10, 2000);
    const contactEmail = cleanOptionalEmail(body.contactEmail) || (authUser?.email ? String(authUser.email).toLowerCase() : null);
    const senderName = authUser?.name ? cleanSingleLine(String(authUser.name), 80) : null;

    const result = await deliverFeedback(env, {
      source: 'app',
      formType,
      category,
      hymnRef,
      platform,
      appVersion,
      message,
      contactEmail,
      senderName,
    });
    return json(result, 201);
  }

  if (path === '/feedback' && request.method === 'POST') {
    assertAllowedOrigin(request, env);
    const { body } = await parseJsonBody(request);

    // Silent honeypot sink for naive bots
    if (
      (typeof body.website === 'string' && body.website.trim().length > 0) ||
      (typeof body.company === 'string' && body.company.trim().length > 0)
    ) {
      return json({ ok: true, id: 'accepted' }, 200);
    }

    if (typeof body.elapsedMs === 'number' && Number.isFinite(body.elapsedMs) && body.elapsedMs < 1500) {
      throw new RequestError(400, 'submitted_too_fast');
    }

    const clientIp = getClientIp(request);
    const hourQuota = await checkRateLimit(env, `web-feedback-hr:${clientIp}`, {
      windowMs: 60 * 60 * 1000,
      maxAttempts: 5,
      blockDurationMs: 30 * 60 * 1000,
      increment: true,
    });
    if (!hourQuota.allowed) return rateLimitResponse(hourQuota.retryAfterSeconds);

    const dayQuota = await checkRateLimit(env, `web-feedback-day:${clientIp}`, {
      windowMs: 24 * 60 * 60 * 1000,
      maxAttempts: 15,
      blockDurationMs: 2 * 60 * 60 * 1000,
      increment: true,
    });
    if (!dayQuota.allowed) return rateLimitResponse(dayQuota.retryAfterSeconds);

    const verification = await verifyTurnstile(
      env,
      body.turnstileToken,
      clientIp,
      'web_feedback',
      fetchImpl,
    );
    if (!verification.ok) {
      return json({ error: verification.error }, verification.status);
    }

    const formType = body.formType === 'audio' ? 'audio' : body.formType === 'site' ? 'site' : null;
    if (!formType) throw new RequestError(400, 'invalid_form_type');

    const category = typeof body.category === 'string' ? body.category.trim() : '';
    if (!FEEDBACK_CATEGORIES[formType].has(category)) {
      throw new RequestError(400, 'invalid_category');
    }

    const hymnRef = cleanSingleLine(body.hymnRef, 80);
    const platform = typeof body.platform === 'string' ? body.platform.trim().toLowerCase() : '';
    if (!ALLOWED_PLATFORMS.has(platform)) {
      throw new RequestError(400, 'invalid_platform');
    }
    const message = cleanMultiLine(body.message, 10, 2000);
    const contactEmail = cleanOptionalEmail(body.contactEmail);

    const result = await deliverFeedback(env, {
      source: 'web',
      formType,
      category,
      hymnRef,
      platform,
      message,
      contactEmail,
    });
    return json(result, 201);
  }

  if (path === '/churches/public-submit' && request.method === 'POST') {
    assertAllowedOrigin(request, env);
    const { body, photos } = await parseBodyAndPhotos(request);

    if (
      (typeof body.website === 'string' && body.website.trim().length > 0) ||
      (typeof body.company === 'string' && body.company.trim().length > 0)
    ) {
      return json({ ok: true, id: 'accepted', status: 'pending' }, 200);
    }

    const elapsedMs = Number(body.elapsedMs);
    if (Number.isFinite(elapsedMs) && elapsedMs < 1500) {
      throw new RequestError(400, 'submitted_too_fast');
    }

    const clientIp = getClientIp(request);
    const dayQuota = await checkRateLimit(env, `church-public-submit-ip:${clientIp}`, {
      windowMs: 24 * 60 * 60 * 1000,
      maxAttempts: 3,
      blockDurationMs: 24 * 60 * 60 * 1000,
      increment: true,
    });
    if (!dayQuota.allowed) return rateLimitResponse(dayQuota.retryAfterSeconds);

    await assertPendingQueueWithinLimit(env);

    const verification = await verifyTurnstile(
      env,
      body.turnstileToken,
      clientIp,
      'church_submit',
      fetchImpl,
    );
    if (!verification.ok) {
      return json({ error: verification.error }, verification.status);
    }

    const parsed = parsePublicChurchInput(body);
    const id = crypto.randomUUID();
    const now = Date.now();

    // Only write bytes to Cloudflare R2 AFTER Turnstile + quota + field validation all succeed!
    const photoUrls = await uploadPendingPhotos(env, `submissions/${id}`, photos);
    const photoUrl = photoUrls[0] || null;
    const photosJson = JSON.stringify(photoUrls);

    await env.DB.prepare(
      `INSERT INTO churches(id,name,pastor_name,address,city,state,country,postal_code,lat,lng,service_times,contact_info,public_phone,public_whatsapp,public_email,public_website,photo_url,photos_json,verified,status,submitted_by,created_at,verified_at)
       VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,0,'pending',NULL,?19,NULL)`,
    )
      .bind(
        id,
        parsed.name,
        parsed.pastorName,
        parsed.address,
        parsed.city,
        parsed.state,
        parsed.country,
        parsed.postalCode,
        parsed.lat,
        parsed.lng,
        parsed.serviceTimes,
        parsed.contactInfo,
        parsed.publicPhone,
        parsed.publicWhatsapp,
        parsed.publicEmail,
        parsed.publicWebsite,
        photoUrl,
        photosJson,
        now,
      )
      .run();

    if (env.EMAIL_ENABLED === 'true' && typeof env.EMAIL?.send === 'function') {
      const subject = `Nueva iglesia enviada desde la web (pendiente): ${parsed.name}`
        .replace(/[\r\n]+/g, ' ')
        .slice(0, 140);
      const addrLine = `${parsed.address}, ${parsed.city}, ${parsed.state || ''} ${parsed.postalCode || ''} ${parsed.country}`
        .replace(/\s+/g, ' ')
        .trim();
      const text = [
        `Iglesia: ${parsed.name}`,
        `Dirección: ${addrLine}`,
        `Coordenadas: ${parsed.lat}, ${parsed.lng}`,
        `Apple Maps: https://maps.apple.com/?ll=${parsed.lat},${parsed.lng}&q=${encodeURIComponent(parsed.name)}`,
        `Google Maps: https://www.google.com/maps/search/?api=1&query=${parsed.lat},${parsed.lng}`,
        `Encargado / Siervo: ${parsed.pastorName || '—'}`,
        `Horarios de culto: ${parsed.serviceTimes || '—'}`,
        `Fotos adjuntas (${photoUrls.length}): ${photoUrls.length ? photoUrls.join('\n  ') : 'Ninguna'}`,
        `Enviado por: ${parsed.submitterName || 'Visitante web'} (${parsed.submitterEmail || 'sin correo'})`,
        `Contacto / notas: ${parsed.contactInfo || '—'}`,
        '',
        `Revisar y aprobar en la web: ${ADMIN_REVIEW_URL}`,
        'Esta congregación quedó en estado PENDIENTE (verified = 0) y NO es visible públicamente hasta que la apruebes.',
      ].join('\n');

      const photosHtml = photoUrls.length
        ? `<div style="margin:14px 0;"><p style="margin:0 0 8px;font-size:13px;font-weight:600;color:#171211;">Fotos adjuntas (${photoUrls.length}):</p>${photoUrls
            .map(
              (u, i) =>
                `<p style="margin:4px 0;font-size:13px;"><a href="${escapeHtml(u)}" style="color:#6e1619;">Ver foto ${i + 1} ↗</a></p>`,
            )
            .join('')}</div>`
        : '';

      const html = `<!doctype html><html lang="es"><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#fcf9f2;color:#171211;padding:24px;">
        <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e6dfd5;border-radius:16px;padding:24px;">
          <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#6e1619;">DIRECTORIO DE IGLESIAS · PENDIENTE DE VERIFICACIÓN</p>
          <h2 style="margin:0 0 12px;font-size:21px;">${escapeHtml(parsed.name)}</h2>
          <p style="margin:0 0 6px;font-size:14px;color:#5f5650;"><strong>Dirección:</strong> ${escapeHtml(addrLine)}</p>
          <p style="margin:0 0 6px;font-size:14px;color:#5f5650;"><strong>Encargado / Siervo:</strong> ${escapeHtml(parsed.pastorName || '—')}</p>
          <p style="margin:0 0 6px;font-size:14px;color:#5f5650;"><strong>Horarios:</strong> ${escapeHtml(parsed.serviceTimes || '—')}</p>
          <p style="margin:0 0 6px;font-size:14px;color:#5f5650;"><strong>Enviado por:</strong> ${escapeHtml(parsed.submitterName || 'Visitante web')} (${escapeHtml(parsed.submitterEmail || 'sin correo')})</p>
          ${photosHtml}
          <p style="margin:18px 0 0;"><a href="${ADMIN_REVIEW_URL}" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#6e1619;color:#fcf9f2;font-weight:600;text-decoration:none;font-size:14px;">Revisar y aprobar en Administración →</a></p>
        </div>
      </body></html>`;

      const notify = env.EMAIL.send({
        to: ADMIN_EMAIL,
        from: env.EMAIL_FROM,
        subject,
        text,
        html,
      }).catch(() => {});
      if (ctx?.waitUntil) ctx.waitUntil(notify);
      else await notify;
    }

    return json({ ok: true, id, status: 'pending', photoCount: photoUrls.length }, 201);
  }

  const updateMatch = path.match(/^\/churches\/([a-z0-9-]+)\/public-update-request$/i);
  if (updateMatch && request.method === 'POST') {
    const churchId = updateMatch[1];
    assertAllowedOrigin(request, env);
    const { body, photos } = await parseBodyAndPhotos(request);

    if (
      (typeof body.website === 'string' && body.website.trim().length > 0) ||
      (typeof body.company === 'string' && body.company.trim().length > 0)
    ) {
      return json({ ok: true, id: 'accepted', status: 'pending' }, 200);
    }

    const elapsedMs = Number(body.elapsedMs);
    if (Number.isFinite(elapsedMs) && elapsedMs < 1500) {
      throw new RequestError(400, 'submitted_too_fast');
    }

    const clientIp = getClientIp(request);
    const dayQuota = await checkRateLimit(env, `church-update-ip:${clientIp}`, {
      windowMs: 24 * 60 * 60 * 1000,
      maxAttempts: 5,
      blockDurationMs: 24 * 60 * 60 * 1000,
      increment: true,
    });
    if (!dayQuota.allowed) return rateLimitResponse(dayQuota.retryAfterSeconds);

    await assertPendingQueueWithinLimit(env);

    const verification = await verifyTurnstile(
      env,
      body.turnstileToken,
      clientIp,
      'church_update',
      fetchImpl,
    );
    if (!verification.ok) {
      return json({ error: verification.error }, verification.status);
    }

    const live = await env.DB.prepare(
      "SELECT id,name,pastor_name,address,city,state,country,postal_code,lat,lng,service_times,public_phone,public_whatsapp,public_email,public_website,photo_url,photos_json FROM churches WHERE id=?1 AND verified=1 AND status='approved'",
    )
      .bind(churchId)
      .first();
    if (!live) {
      throw new RequestError(404, 'church_not_found');
    }

    const parsed = parseChurchUpdateInput(body, live);
    if (parsed.photosMode !== 'keep' && photos.length === 0) {
      throw new RequestError(400, 'photos_required_for_mode');
    }
    if (!parsed.diffs.length && !photos.length && !parsed.reason) {
      throw new RequestError(400, 'no_changes_provided');
    }

    const effectivePhotosMode = photos.length > 0 ? (parsed.photosMode === 'keep' ? 'add' : parsed.photosMode) : 'keep';
    const reqId = crypto.randomUUID();
    const now = Date.now();
    const photoUrls = await uploadPendingPhotos(env, `updates/${reqId}`, photos);

    await env.DB.prepare(
      `INSERT INTO church_update_requests (
        id, church_id, change_types_json, proposed_json, photos_mode, proposed_photos_json,
        reason, submitter_name, submitter_contact, status, created_at, reviewed_at
      ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'pending', ?10, NULL)`,
    )
      .bind(
        reqId,
        live.id,
        JSON.stringify(parsed.changeTypes),
        JSON.stringify(parsed.proposed),
        effectivePhotosMode,
        JSON.stringify(photoUrls),
        parsed.reason,
        parsed.submitterName,
        parsed.submitterContact,
        now,
      )
      .run();

    if (env.EMAIL_ENABLED === 'true' && typeof env.EMAIL?.send === 'function') {
      const subject = `Actualización sugerida para iglesia: ${live.name}`
        .replace(/[\r\n]+/g, ' ')
        .slice(0, 140);
      const changeList = parsed.changeTypes.map((c) => CHANGE_TYPE_LABELS[c] || c).join(', ') || 'Actualización general';
      const photosModeLabel =
        effectivePhotosMode === 'replace'
          ? 'Reemplazar fotos existentes'
          : effectivePhotosMode === 'add'
            ? 'Agregar a fotos existentes'
            : 'Sin cambios en fotos';

      const diffText = parsed.diffs.length
        ? parsed.diffs.map((d) => `• ${d.label}:\n    Actual:    ${d.before}\n    Propuesto: ${d.after}`).join('\n')
        : '• (Sin cambios en campos de texto)';

      const text = [
        `Iglesia verificada: ${live.name} (${live.city}, ${live.country})`,
        `Tipo de cambio: ${changeList}`,
        `ID de solicitud: ${reqId}`,
        '',
        'CAMBIOS PROPUESTOS:',
        diffText,
        '',
        `Fotos (${photosModeLabel}): ${photoUrls.length ? photoUrls.join('\n  ') : 'Ninguna adjunta'}`,
        `Nota / motivo: ${parsed.reason || '—'}`,
        `Enviado por: ${parsed.submitterName || 'Visitante web'} (${parsed.submitterContact || 'sin contacto'})`,
        '',
        `Revisar y aprobar en un clic: ${ADMIN_REVIEW_URL}`,
        'Ningún dato público ha sido modificado todavía.',
      ].join('\n');

      const diffRowsHtml = parsed.diffs
        .map(
          (d) => `<tr>
            <td style="padding:8px 10px;border-bottom:1px solid #ece5db;font-weight:600;vertical-align:top;">${escapeHtml(d.label)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #ece5db;color:#786f68;vertical-align:top;">${escapeHtml(d.before)}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #ece5db;color:#6e1619;font-weight:600;vertical-align:top;">${escapeHtml(d.after)}</td>
          </tr>`,
        )
        .join('');

      const photoLinksHtml = photoUrls.length
        ? `<div style="margin:14px 0;"><p style="margin:0 0 6px;font-size:13px;font-weight:600;">Fotos propuestas (${escapeHtml(photosModeLabel)}):</p>${photoUrls
            .map(
              (u, i) =>
                `<p style="margin:4px 0;font-size:13px;"><a href="${escapeHtml(u)}" style="color:#6e1619;">Ver foto propuesta ${i + 1} ↗</a></p>`,
            )
            .join('')}</div>`
        : '';

      const html = `<!doctype html><html lang="es"><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#fcf9f2;color:#171211;padding:24px;">
        <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e6dfd5;border-radius:16px;padding:24px;">
          <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#6e1619;">ACTUALIZACIÓN SUGERIDA · VERIFICACIÓN REQUERIDA</p>
          <h2 style="margin:0 0 6px;font-size:21px;">${escapeHtml(live.name)}</h2>
          <p style="margin:0 0 16px;font-size:13px;color:#5f5650;">${escapeHtml(live.city)}, ${escapeHtml(live.country)} · ${escapeHtml(changeList)}</p>
          ${
            diffRowsHtml
              ? `<table style="width:100%;border-collapse:collapse;font-size:13px;margin:0 0 14px;">
                  <thead><tr style="background:#f5efe6;text-align:left;">
                    <th style="padding:8px 10px;">Campo</th>
                    <th style="padding:8px 10px;">Actual</th>
                    <th style="padding:8px 10px;">Propuesto</th>
                  </tr></thead>
                  <tbody>${diffRowsHtml}</tbody>
                </table>`
              : ''
          }
          ${photoLinksHtml}
          ${parsed.reason ? `<div style="padding:12px 14px;border-radius:12px;background:#f5efe6;font-size:14px;margin:12px 0;"><strong>Nota:</strong> ${escapeHtml(parsed.reason)}</div>` : ''}
          <p style="margin:8px 0 0;font-size:13px;color:#5f5650;"><strong>Enviado por:</strong> ${escapeHtml(parsed.submitterName || 'Visitante web')} (${escapeHtml(parsed.submitterContact || 'sin contacto')})</p>
          <p style="margin:18px 0 0;"><a href="${ADMIN_REVIEW_URL}" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#6e1619;color:#fcf9f2;font-weight:600;text-decoration:none;font-size:14px;">Revisar cambios y aprobar →</a></p>
        </div>
      </body></html>`;

      const notify = env.EMAIL.send({
        to: ADMIN_EMAIL,
        from: env.EMAIL_FROM,
        subject,
        text,
        html,
      }).catch(() => {});
      if (ctx?.waitUntil) ctx.waitUntil(notify);
      else await notify;
    }

    return json({ ok: true, id: reqId, status: 'pending', photoCount: photoUrls.length }, 201);
  }

  return null;
}
