const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const workerBase = path.resolve(__dirname, '../workers/ebp-auth-sync');
const workerMod = import(pathToFileURL(path.join(workerBase, 'index.js'))).then((m) => m.default);

function decodeBase64UrlJson(segment) {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((segment.length + 3) % 4);
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
}

function base64UrlToBytes(segment) {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((segment.length + 3) % 4);
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

async function generateEphemeralP256Pair() {
  const pair = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify'],
  );
  const pkcs8 = Buffer.from(await crypto.subtle.exportKey('pkcs8', pair.privateKey)).toString('base64');
  const lines = pkcs8.match(/.{1,64}/g).join('\n');
  const armor = ['-----', 'BEGIN ', 'PRIVATE KEY-----'].join('');
  const footer = ['-----', 'END ', 'PRIVATE KEY-----'].join('');
  const privateKeyPem = `${armor}\n${lines}\n${footer}`;
  return { privateKeyPem, publicKey: pair.publicKey };
}

test('GET /mapkit/token rejects missing or unapproved Origin with 403 and no-store', async () => {
  const worker = await workerMod;
  const { privateKeyPem } = await generateEphemeralP256Pair();
  const env = {
    DB: { prepare() { throw new Error('GET /mapkit/token must not touch D1'); } },
    MAPKIT_PRIVATE_KEY: privateKeyPem,
    MAPKIT_KEY_ID: 'TESTKEY123',
    MAPKIT_TEAM_ID: 'VV6BQ35L5N',
  };

  const noOrigin = await worker.fetch(new Request('https://example.test/mapkit/token', { method: 'GET' }), env);
  assert.equal(noOrigin.status, 403);
  assert.equal(noOrigin.headers.get('Cache-Control'), 'no-store');
  assert.equal((await noOrigin.json()).error, 'origin_not_allowed');

  const hostileOrigin = await worker.fetch(
    new Request('https://example.test/mapkit/token', {
      method: 'GET',
      headers: { Origin: 'https://evil.example' },
    }),
    env,
  );
  assert.equal(hostileOrigin.status, 403);
  assert.equal(hostileOrigin.headers.get('Access-Control-Allow-Origin'), null);
});

test('GET /mapkit/token returns 503 when MAPKIT_PRIVATE_KEY secret is missing', async () => {
  const worker = await workerMod;
  const env = {
    DB: { prepare() { throw new Error('GET /mapkit/token must not touch D1'); } },
    MAPKIT_KEY_ID: 'TESTKEY123',
    MAPKIT_TEAM_ID: 'VV6BQ35L5N',
  };

  const res = await worker.fetch(
    new Request('https://example.test/mapkit/token', {
      method: 'GET',
      headers: { Origin: 'https://himnarioebp.com' },
    }),
    env,
  );
  assert.equal(res.status, 503);
  assert.equal(res.headers.get('Cache-Control'), 'no-store');
  assert.equal((await res.json()).error, 'mapkit_not_configured');
});

test('GET /mapkit/token mints cryptographically valid ES256 JWT locked to requested allowed origin', async () => {
  const worker = await workerMod;
  const { privateKeyPem, publicKey } = await generateEphemeralP256Pair();
  const env = {
    DB: { prepare() { throw new Error('GET /mapkit/token must not touch D1'); } },
    MAPKIT_PRIVATE_KEY: privateKeyPem,
    MAPKIT_KEY_ID: 'M6TFB983YL',
    MAPKIT_TEAM_ID: 'VV6BQ35L5N',
  };

  const res = await worker.fetch(
    new Request('https://example.test/mapkit/token', {
      method: 'GET',
      headers: { Origin: 'https://himnarioebp.com' },
    }),
    env,
  );
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://himnarioebp.com');
  assert.equal(res.headers.get('Cache-Control'), 'no-store');

  const body = await res.json();
  assert.equal(typeof body.token, 'string');
  assert.equal(typeof body.expiresAt, 'number');

  const parts = body.token.split('.');
  assert.equal(parts.length, 3);
  const header = decodeBase64UrlJson(parts[0]);
  const payload = decodeBase64UrlJson(parts[1]);
  assert.deepEqual(header, { alg: 'ES256', typ: 'JWT', kid: 'M6TFB983YL' });
  assert.equal(payload.iss, 'VV6BQ35L5N');
  assert.equal(payload.origin, 'https://himnarioebp.com');
  assert.equal(payload.exp - payload.iat, 1800);
  assert.equal(body.expiresAt, payload.exp * 1000);

  // Cryptographically verify raw IEEE P1363 ES256 signature against matching P-256 public key
  const sigBytes = base64UrlToBytes(parts[2]);
  assert.equal(sigBytes.length, 64, 'ES256 JWS signature must be 64-byte IEEE P1363 (r || s)');
  const valid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    publicKey,
    sigBytes,
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
  );
  assert.equal(valid, true, 'ES256 signature must verify cleanly');
});
