/**
 * Apple MapKit JS v5 Token Minting Endpoint (`GET /mapkit/token`).
 *
 * - Zero D1 database reads (pure edge Web Crypto ES256 signing).
 * - Strictly restricted to approved `himnarioebp.com` web origins (both at the
 *   Worker `Origin` check and inside the JWT `origin` claim enforced by Apple).
 * - Signs short-lived 30-minute JWTs using `env.MAPKIT_PRIVATE_KEY` (PKCS#8
 *   `.p8` stored exclusively as a Cloudflare Worker secret), `env.MAPKIT_KEY_ID`,
 *   and `env.MAPKIT_TEAM_ID`.
 */

export const ALLOWED_MAPKIT_ORIGINS = [
  'https://himnarioebp.com',
  'https://www.himnarioebp.com',
  'https://security-auth.ebp-himnario.pages.dev',
];

const TOKEN_TTL_SECONDS = 1800; // 30 minutes (Apple recommends short-lived dynamic tokens)

let cachedKeyPem = null;
let cachedCryptoKey = null;

function base64UrlEncodeBytes(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlEncodeJson(obj) {
  return base64UrlEncodeBytes(new TextEncoder().encode(JSON.stringify(obj)));
}

function pemToPkcs8Bytes(pem) {
  const normalized = String(pem || '')
    .replace(/\\n/g, '\n')
    .replace(/-----[A-Z0-9 ]+-----/g, '')
    .replace(/\s+/g, '');
  if (!normalized) {
    throw new Error('empty_private_key');
  }
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importSigningKey(pem) {
  if (cachedCryptoKey && cachedKeyPem === pem) {
    return cachedCryptoKey;
  }
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToPkcs8Bytes(pem),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  cachedKeyPem = pem;
  cachedCryptoKey = key;
  return key;
}

export async function signMapKitToken({ privateKeyPem, keyId, teamId, origin, nowSeconds, ttlSeconds = TOKEN_TTL_SECONDS }) {
  const iat = Math.floor(typeof nowSeconds === 'number' ? nowSeconds : Date.now() / 1000);
  const exp = iat + ttlSeconds;

  const header = { alg: 'ES256', typ: 'JWT', kid: String(keyId).trim() };
  const payload = { iss: String(teamId).trim(), iat, exp };
  if (origin) payload.origin = String(origin).trim();

  const signingInput = `${base64UrlEncodeJson(header)}.${base64UrlEncodeJson(payload)}`;
  const key = await importSigningKey(privateKeyPem);
  const sigBuffer = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    new TextEncoder().encode(signingInput),
  );
  const signature = base64UrlEncodeBytes(new Uint8Array(sigBuffer));
  return {
    token: `${signingInput}.${signature}`,
    expiresAt: exp * 1000,
  };
}

export async function handleMapKitToken(request, env, { path, json }) {
  if (path !== '/mapkit/token' || request.method !== 'GET') {
    return null;
  }

  const origin = request.headers.get('Origin') || '';
  if (!ALLOWED_MAPKIT_ORIGINS.includes(origin)) {
    return json({ error: 'origin_not_allowed' }, 403, { 'Cache-Control': 'no-store' });
  }

  const privateKeyPem = env?.MAPKIT_PRIVATE_KEY;
  const keyId = env?.MAPKIT_KEY_ID;
  const teamId = env?.MAPKIT_TEAM_ID;
  if (!privateKeyPem || !keyId || !teamId) {
    return json({ error: 'mapkit_not_configured' }, 503, { 'Cache-Control': 'no-store' });
  }

  try {
    const result = await signMapKitToken({
      privateKeyPem,
      keyId,
      teamId,
      origin,
    });
    return json(result, 200, { 'Cache-Control': 'no-store' });
  } catch {
    return json({ error: 'mapkit_sign_failed' }, 503, { 'Cache-Control': 'no-store' });
  }
}
