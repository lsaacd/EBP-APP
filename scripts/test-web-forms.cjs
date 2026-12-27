'use strict';

const assert = require('assert');
const path = require('path');
const { pathToFileURL } = require('url');

function createMockDb() {
  const rateLimits = new Map();
  const feedbackRows = [];
  const churchRows = [];
  const updateRequests = [];

  const db = {
    rateLimits,
    feedbackRows,
    churchRows,
    updateRequests,
    async batch(statements) {
      const results = [];
      for (const s of statements) {
        results.push(await s.run());
      }
      return results;
    },
    prepare(sql) {
      return {
        args: [],
        bind(...args) {
          this.args = args;
          return this;
        },
        async all() {
          if (sql.includes('FROM church_update_requests r')) {
            return {
              results: updateRequests.map((r) => {
                const c = churchRows.find((x) => x.id === r.church_id) || {};
                return {
                  ...r,
                  cur_name: c.name,
                  cur_pastor_name: c.pastor_name,
                  cur_address: c.address,
                  cur_city: c.city,
                  cur_state: c.state,
                  cur_country: c.country,
                  cur_postal_code: c.postal_code,
                  cur_lat: c.lat,
                  cur_lng: c.lng,
                  cur_service_times: c.service_times,
                  cur_public_phone: c.public_phone ?? null,
                  cur_public_whatsapp: c.public_whatsapp ?? null,
                  cur_public_email: c.public_email ?? null,
                  cur_public_website: c.public_website ?? null,
                  cur_photo_url: c.photo_url,
                  cur_photos_json: c.photos_json,
                };
              }),
            };
          }
          if (sql.includes('FROM web_feedback')) {
            return { results: [...feedbackRows].sort((a, b) => b.created_at - a.created_at) };
          }
          if (sql.includes("FROM churches WHERE status='approved' AND verified=1")) {
            return { results: churchRows.filter((c) => c.status === 'approved' && c.verified === 1) };
          }
          return { results: [] };
        },
        async first() {
          if (sql.includes('INSERT INTO rate_limits')) {
            const [key, now, cutoff] = this.args;
            const prev = rateLimits.get(key);
            let row;
            if (!prev || (prev.window_start <= cutoff && prev.blocked_until <= now)) {
              row = { attempts: 1, window_start: now, blocked_until: 0 };
            } else {
              row = { ...prev, attempts: prev.attempts + 1 };
            }
            rateLimits.set(key, row);
            return row;
          }
          if (sql.includes('FROM rate_limits')) {
            return rateLimits.get(this.args[0]) || null;
          }
          if (sql.includes("SELECT COUNT(*) AS n FROM churches WHERE status = 'pending'")) {
            return { n: churchRows.filter((c) => c.status === 'pending').length };
          }
          if (sql.includes("SELECT COUNT(*) AS n FROM church_update_requests WHERE status = 'pending'")) {
            return { n: updateRequests.filter((r) => r.status === 'pending').length };
          }
          if (sql.includes('FROM churches WHERE id=?1 AND verified=1')) {
            return churchRows.find((c) => c.id === this.args[0] && c.verified === 1 && c.status === 'approved') || null;
          }
          if (sql.includes('FROM churches WHERE id=?1')) {
            return churchRows.find((c) => c.id === this.args[0]) || null;
          }
          if (sql.includes('FROM church_update_requests WHERE id=?1')) {
            return updateRequests.find((r) => r.id === this.args[0]) || null;
          }
          return null;
        },
        async run() {
          if (sql.includes('UPDATE rate_limits')) {
            const [key, until] = this.args;
            const prev = rateLimits.get(key) || { attempts: 1, window_start: Date.now(), blocked_until: 0 };
            prev.blocked_until = Math.max(prev.blocked_until, until);
            rateLimits.set(key, prev);
            return { meta: { changes: 1 } };
          }
          if (sql.includes('INSERT INTO web_feedback')) {
            feedbackRows.push({
              id: this.args[0],
              form_type: this.args[1],
              category: this.args[2],
              hymn_ref: this.args[3],
              platform: this.args[4],
              message: this.args[5],
              contact_email: this.args[6],
              email_sent: this.args[7],
              created_at: this.args[8],
            });
            return { meta: { changes: 1 } };
          }
          if (sql.includes('INSERT INTO churches')) {
            churchRows.push({
              id: this.args[0],
              name: this.args[1],
              pastor_name: this.args[2],
              address: this.args[3],
              city: this.args[4],
              state: this.args[5],
              country: this.args[6],
              postal_code: this.args[7],
              lat: this.args[8],
              lng: this.args[9],
              service_times: this.args[10],
              contact_info: this.args[11],
              public_phone: this.args[12],
              public_whatsapp: this.args[13],
              public_email: this.args[14],
              public_website: this.args[15],
              photo_url: this.args[16],
              photos_json: this.args[17],
              verified: 0,
              status: 'pending',
              created_at: this.args[19] ?? this.args[18],
            });
            return { meta: { changes: 1 } };
          }
          if (sql.includes('INSERT INTO church_update_requests')) {
            updateRequests.push({
              id: this.args[0],
              church_id: this.args[1],
              change_types_json: this.args[2],
              proposed_json: this.args[3],
              photos_mode: this.args[4],
              proposed_photos_json: this.args[5],
              reason: this.args[6],
              submitter_name: this.args[7],
              submitter_contact: this.args[8],
              status: 'pending',
              created_at: this.args[9],
              reviewed_at: null,
            });
            return { meta: { changes: 1 } };
          }
          if (sql.includes("UPDATE churches SET verified=1,status='approved',verified_at=?2")) {
            const row = churchRows.find((c) => c.id === this.args[0]);
            if (row) {
              row.verified = 1;
              row.status = 'approved';
              row.verified_at = this.args[1];
            }
            return { meta: { changes: row ? 1 : 0 } };
          }
          if (sql.includes('UPDATE churches SET name=?2') && sql.includes('contact_info=?12')) {
            const row = churchRows.find((c) => c.id === this.args[0]);
            if (row) {
              row.name = this.args[1];
              row.pastor_name = this.args[2];
              row.address = this.args[3];
              row.city = this.args[4];
              row.state = this.args[5];
              row.country = this.args[6];
              row.postal_code = this.args[7];
              row.lat = this.args[8];
              row.lng = this.args[9];
              row.service_times = this.args[10];
              row.contact_info = this.args[11];
              row.public_phone = this.args[12];
              row.public_whatsapp = this.args[13];
              row.public_email = this.args[14];
              row.public_website = this.args[15];
              row.photo_url = this.args[16];
              row.photos_json = this.args[17];
              if (sql.includes("status='approved'")) {
                row.verified = 1;
                row.status = 'approved';
                row.verified_at = row.verified_at || this.args[18];
              }
            }
            return { meta: { changes: row ? 1 : 0 } };
          }
          if (sql.includes('UPDATE churches SET name=?2')) {
            const row = churchRows.find((c) => c.id === this.args[0]);
            if (row) {
              row.name = this.args[1];
              row.pastor_name = this.args[2];
              row.address = this.args[3];
              row.city = this.args[4];
              row.state = this.args[5];
              row.country = this.args[6];
              row.postal_code = this.args[7];
              row.lat = this.args[8];
              row.lng = this.args[9];
              row.service_times = this.args[10];
              row.public_phone = this.args[11];
              row.public_whatsapp = this.args[12];
              row.public_email = this.args[13];
              row.public_website = this.args[14];
              row.photo_url = this.args[15];
              row.photos_json = this.args[16];
            }
            return { meta: { changes: row ? 1 : 0 } };
          }
          if (sql.includes("UPDATE church_update_requests SET status='approved'")) {
            const row = updateRequests.find((r) => r.id === this.args[0]);
            if (row) {
              row.status = 'approved';
              row.reviewed_at = this.args[1];
            }
            return { meta: { changes: row ? 1 : 0 } };
          }
          if (sql.includes("UPDATE church_update_requests SET status='rejected'")) {
            const row = updateRequests.find((r) => r.id === this.args[0]);
            if (row) {
              row.status = 'rejected';
              row.reviewed_at = this.args[1];
            }
            return { meta: { changes: row ? 1 : 0 } };
          }
          if (sql.includes('DELETE FROM web_feedback WHERE id=?1')) {
            const idx = feedbackRows.findIndex((f) => f.id === this.args[0]);
            if (idx >= 0) {
              feedbackRows.splice(idx, 1);
              return { meta: { changes: 1 } };
            }
            return { meta: { changes: 0 } };
          }
          return { meta: { changes: 0 } };
        },
      };
    },
  };
  return db;
}

function createMockBucket() {
  const objects = new Map();
  const deleted = [];
  return {
    objects,
    deleted,
    async put(key, bytes, opts) {
      objects.set(key, { bytes, opts });
    },
    async delete(key) {
      deleted.push(key);
      objects.delete(key);
    },
  };
}

function makeFakeJpeg(size = 64) {
  const b = new Uint8Array(size);
  b[0] = 0xff;
  b[1] = 0xd8;
  b[2] = 0xff;
  b[3] = 0xe0;
  return b;
}

function makeFakeWebp(size = 64) {
  const b = new Uint8Array(size);
  b.set([0x52, 0x49, 0x46, 0x46, 0x20, 0, 0, 0, 0x57, 0x45, 0x42, 0x50], 0);
  return b;
}

function makeJsonRes(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...extra },
  });
}

async function run() {
  const webFormsUrl = pathToFileURL(path.resolve(__dirname, '../workers/ebp-auth-sync/web-forms.js')).href;
  const communityUrl = pathToFileURL(path.resolve(__dirname, '../workers/ebp-auth-sync/community.js')).href;
  const { handleWebForms, verifyTurnstile, inspectImageBytes } = await import(webFormsUrl);
  const { handleCommunity } = await import(communityUrl);

  let passed = 0;

  // 1. verifyTurnstile rejects missing config / token / action mismatch / hostname mismatch
  {
    const noCfg = await verifyTurnstile({}, 'tok', '1.2.3.4', 'web_feedback');
    assert.strictEqual(noCfg.ok, false);
    assert.strictEqual(noCfg.status, 503);

    const noTok = await verifyTurnstile({ TURNSTILE_SECRET: 'dummy-unit-secret' }, '', '1.2.3.4', 'web_feedback');
    assert.strictEqual(noTok.ok, false);
    assert.strictEqual(noTok.status, 400);

    const wrongAction = await verifyTurnstile(
      { TURNSTILE_SECRET: 'dummy-unit-secret' },
      'valid-token-value',
      '1.2.3.4',
      'web_feedback',
      async () => makeJsonRes({ success: true, action: 'church_submit', hostname: 'himnarioebp.com' }),
    );
    assert.strictEqual(wrongAction.ok, false);
    assert.strictEqual(wrongAction.error, 'turnstile_action_mismatch');

    const wrongHost = await verifyTurnstile(
      { TURNSTILE_SECRET: 'dummy-unit-secret' },
      'valid-token-value',
      '1.2.3.4',
      'web_feedback',
      async () => makeJsonRes({ success: true, action: 'web_feedback', hostname: 'evil.example' }),
    );
    assert.strictEqual(wrongHost.ok, false);
    assert.strictEqual(wrongHost.error, 'turnstile_hostname_mismatch');

    const good = await verifyTurnstile(
      { TURNSTILE_SECRET: 'dummy-unit-secret' },
      'valid-token-value',
      '1.2.3.4',
      'web_feedback',
      async () => makeJsonRes({ success: true, action: 'web_feedback', hostname: 'himnarioebp.com' }),
    );
    assert.strictEqual(good.ok, true);
    passed++;
  }

  // 2. GET /turnstile/config
  {
    const res = await handleWebForms(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/turnstile/config', { method: 'GET' }),
      { TURNSTILE_SITE_KEY: '0x4AAAAAA_PUBLIC_TEST', TURNSTILE_SECRET: 'dummy-unit-secret' },
      null,
      { path: '/turnstile/config', json: makeJsonRes, getClientIp: () => '1.2.3.4', rateLimitResponse: () => makeJsonRes({}, 429) },
    );
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.configured, true);
    assert.strictEqual(data.siteKey, '0x4AAAAAA_PUBLIC_TEST');
    passed++;
  }

  // 3. POST /feedback happy path -> saves D1 web_feedback + sends email to isaacduran167@gmail.com
  {
    const db = createMockDb();
    const sentEmails = [];
    const env = {
      DB: db,
      EMAIL_ENABLED: 'true',
      EMAIL_FROM: 'Himnario El Buen Pastor <cuenta@auth.himnarioebp.com>',
      EMAIL: { send: async (msg) => { sentEmails.push(msg); } },
      TURNSTILE_SECRET: 'dummy-unit-secret',
    };

    const req = new Request('https://ebp-himnario-sync.himnario.workers.dev/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://himnarioebp.com' },
      body: JSON.stringify({
        formType: 'audio',
        category: 'lyrics_error',
        hymnRef: 'Himno 186\r\nBcc: spoof@evil.com',
        message: 'En la segunda estrofa falta una coma para mayor claridad.',
        contactEmail: 'hermano@example.com',
        elapsedMs: 4200,
        turnstileToken: 'mock-valid-token',
      }),
    });

    const res = await handleWebForms(req, env, null, {
      path: '/feedback',
      json: makeJsonRes,
      getClientIp: () => '203.0.113.10',
      rateLimitResponse: (s) => makeJsonRes({ error: 'rate_limited', retryAfterSeconds: s }, 429),
      fetchImpl: async () => makeJsonRes({ success: true, action: 'web_feedback', hostname: 'himnarioebp.com' }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assert.strictEqual(data.ok, true);
    assert.strictEqual(data.saved, true);
    assert.strictEqual(data.notified, true);
    assert.strictEqual(db.feedbackRows.length, 1);
    assert.strictEqual(sentEmails.length, 1);
    assert.strictEqual(sentEmails[0].to, 'isaacduran167@gmail.com');
    assert.ok(!sentEmails[0].subject.includes('\r') && !sentEmails[0].subject.includes('\n'), 'CRLF stripped from subject');
    passed++;
  }

  // 4. POST /feedback honeypot triggers silent accept without DB write or email
  {
    const db = createMockDb();
    const sentEmails = [];
    const env = {
      DB: db,
      EMAIL_ENABLED: 'true',
      EMAIL_FROM: 'cuenta@auth.himnarioebp.com',
      EMAIL: { send: async (msg) => { sentEmails.push(msg); } },
      TURNSTILE_SECRET: 'dummy-unit-secret',
    };
    const req = new Request('https://ebp-himnario-sync.himnario.workers.dev/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://himnarioebp.com' },
      body: JSON.stringify({ website: 'http://spam.example', formType: 'site', category: 'bug', message: 'spam spam spam spam' }),
    });
    const res = await handleWebForms(req, env, null, {
      path: '/feedback',
      json: makeJsonRes,
      getClientIp: () => '203.0.113.11',
      rateLimitResponse: () => makeJsonRes({}, 429),
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(db.feedbackRows.length, 0);
    assert.strictEqual(sentEmails.length, 0);
    passed++;
  }

  // 5. POST /churches/public-submit saves pending (verified=0) + enforces 3/24h rate limit
  {
    const db = createMockDb();
    const sentEmails = [];
    const env = {
      DB: db,
      EMAIL_ENABLED: 'true',
      EMAIL_FROM: 'cuenta@auth.himnarioebp.com',
      EMAIL: { send: async (msg) => { sentEmails.push(msg); } },
      TURNSTILE_SECRET: 'dummy-unit-secret',
    };

    const submitOnce = () => handleWebForms(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/churches/public-submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://himnarioebp.com' },
        body: JSON.stringify({
          name: 'Modesto',
          pastorName: 'Juan Pérez',
          address: '123 Main St',
          city: 'Modesto',
          state: 'CA',
          country: 'United States',
          postalCode: '95354',
          lat: 37.6391,
          lng: -120.9969,
          serviceTimes: 'Domingo 10:00 AM - 12:00 PM · Miércoles 7:00 PM - 8:30 PM',
          submitterName: 'Hno Carlos',
          submitterEmail: 'carlos@example.com',
          elapsedMs: 6500,
          turnstileToken: 'mock-valid-token',
        }),
      }),
      env,
      null,
      {
        path: '/churches/public-submit',
        json: makeJsonRes,
        getClientIp: () => '203.0.113.22',
        rateLimitResponse: (s) => makeJsonRes({ error: 'rate_limited', retryAfterSeconds: s }, 429),
        fetchImpl: async () => makeJsonRes({ success: true, action: 'church_submit', hostname: 'himnarioebp.com' }),
      },
    );

    const r1 = await submitOnce();
    assert.strictEqual(r1.status, 201);
    const d1 = await r1.json();
    assert.strictEqual(d1.status, 'pending');
    assert.strictEqual(db.churchRows.length, 1);
    assert.strictEqual(db.churchRows[0].verified, 0);
    assert.strictEqual(db.churchRows[0].status, 'pending');
    assert.strictEqual(sentEmails.length, 1);
    assert.strictEqual(sentEmails[0].to, 'isaacduran167@gmail.com');
    assert.ok(sentEmails[0].text.includes('Apple Maps:'));

    assert.strictEqual((await submitOnce()).status, 201);
    assert.strictEqual((await submitOnce()).status, 201);
    const r4 = await submitOnce();
    assert.strictEqual(r4.status, 429, '4th submission in 24h must be rate limited');
    passed++;
  }

  // 6. Multipart photo uploads: magic-byte validation, Turnstile gating before R2 write, and happy path
  {
    assert.deepStrictEqual(inspectImageBytes(makeFakeJpeg()), { ext: 'jpg', mime: 'image/jpeg' });
    assert.deepStrictEqual(inspectImageBytes(makeFakeWebp()), { ext: 'webp', mime: 'image/webp' });
    assert.throws(() => inspectImageBytes(new TextEncoder().encode('<svg>not allowed</svg>')), (e) => e.code === 'invalid_photo_format');
    assert.throws(() => inspectImageBytes(makeFakeJpeg(1_600_000)), (e) => e.status === 413);

    const db = createMockDb();
    const bucket = createMockBucket();
    const sentEmails = [];
    const env = {
      DB: db,
      MEDIA_BUCKET: bucket,
      EMAIL_ENABLED: 'true',
      EMAIL_FROM: 'cuenta@auth.himnarioebp.com',
      EMAIL: { send: async (msg) => { sentEmails.push(msg); } },
      TURNSTILE_SECRET: 'dummy-unit-secret',
    };

    const makeMultipartReq = (files) => {
      const fd = new FormData();
      fd.append('payload', JSON.stringify({
        name: 'Fresno',
        pastorName: 'Siervo Demo',
        address: '456 Olive Ave',
        city: 'Fresno',
        state: 'CA',
        country: 'United States',
        lat: 36.7378,
        lng: -119.7871,
        serviceTimes: 'Domingo 10:00 AM - 12:00 PM',
        elapsedMs: 5000,
        turnstileToken: 'mock-valid-token',
      }));
      files.forEach((f, i) => fd.append('photos', new Blob([f.bytes], { type: f.mime }), `p${i}.${f.ext}`));
      return new Request('https://ebp-himnario-sync.himnario.workers.dev/churches/public-submit', {
        method: 'POST',
        headers: { Origin: 'https://himnarioebp.com' },
        body: fd,
      });
    };

    // Failed Turnstile must write ZERO objects to R2
    const blockedRes = await handleWebForms(
      makeMultipartReq([{ bytes: makeFakeJpeg(), mime: 'image/jpeg', ext: 'jpg' }]),
      env,
      null,
      {
        path: '/churches/public-submit',
        json: makeJsonRes,
        getClientIp: () => '203.0.113.30',
        rateLimitResponse: () => makeJsonRes({}, 429),
        fetchImpl: async () => makeJsonRes({ success: false }),
      },
    );
    assert.strictEqual(blockedRes.status, 403);
    assert.strictEqual(bucket.objects.size, 0, 'R2 must stay untouched when Turnstile fails');

    // Too many photos (>3) must fail before R2 write
    await assert.rejects(
      () =>
        handleWebForms(
          makeMultipartReq([
            { bytes: makeFakeJpeg(), mime: 'image/jpeg', ext: 'jpg' },
            { bytes: makeFakeJpeg(), mime: 'image/jpeg', ext: 'jpg' },
            { bytes: makeFakeJpeg(), mime: 'image/jpeg', ext: 'jpg' },
            { bytes: makeFakeJpeg(), mime: 'image/jpeg', ext: 'jpg' },
          ]),
          env,
          null,
          {
            path: '/churches/public-submit',
            json: makeJsonRes,
            getClientIp: () => '203.0.113.31',
            rateLimitResponse: () => makeJsonRes({}, 429),
            fetchImpl: async () => makeJsonRes({ success: true, action: 'church_submit', hostname: 'himnarioebp.com' }),
          },
        ),
      (err) => err.code === 'too_many_photos',
    );
    assert.strictEqual(bucket.objects.size, 0);

    // Valid 2-photo multipart submission stores pending R2 objects + saves URLs in DB
    const okRes = await handleWebForms(
      makeMultipartReq([
        { bytes: makeFakeJpeg(), mime: 'image/jpeg', ext: 'jpg' },
        { bytes: makeFakeWebp(), mime: 'image/webp', ext: 'webp' },
      ]),
      env,
      null,
      {
        path: '/churches/public-submit',
        json: makeJsonRes,
        getClientIp: () => '203.0.113.32',
        rateLimitResponse: () => makeJsonRes({}, 429),
        fetchImpl: async () => makeJsonRes({ success: true, action: 'church_submit', hostname: 'himnarioebp.com' }),
      },
    );
    assert.strictEqual(okRes.status, 201);
    const okData = await okRes.json();
    assert.strictEqual(okData.photoCount, 2);
    assert.strictEqual(bucket.objects.size, 2);
    const savedPhotos = JSON.parse(db.churchRows[0].photos_json);
    assert.strictEqual(savedPhotos.length, 2);
    assert.ok(savedPhotos[0].startsWith('https://audio.himnarioebp.com/church-photos/pending/submissions/'));
    assert.ok(sentEmails[0].html.includes('https://himnarioebp.com/account?admin=1'));
    passed++;
  }

  // 7. Public church update request + admin approve (merges & deletes replaced R2) + admin reject (purges pending R2)
  {
    const db = createMockDb();
    const bucket = createMockBucket();
    const sentEmails = [];
    const oldPhotoUrl = 'https://audio.himnarioebp.com/church-photos/uploads/old-sanctuary.jpg';
    await bucket.put('church-photos/uploads/old-sanctuary.jpg', makeFakeJpeg(), {});

    db.churchRows.push({
      id: 'riverbank-1',
      name: 'Riverbank',
      pastor_name: 'Azael Tapia',
      address: '3109 Santa Fe St',
      city: 'Riverbank',
      state: 'CA',
      country: 'United States',
      postal_code: '95367',
      lat: 37.7361,
      lng: -120.9355,
      service_times: 'Martes 7:00 PM - 8:30 PM',
      contact_info: null,
      photo_url: oldPhotoUrl,
      photos_json: JSON.stringify([oldPhotoUrl]),
      verified: 1,
      status: 'approved',
      created_at: Date.now() - 10000,
    });

    const env = {
      DB: db,
      MEDIA_BUCKET: bucket,
      EMAIL_ENABLED: 'true',
      EMAIL_FROM: 'cuenta@auth.himnarioebp.com',
      EMAIL: { send: async (msg) => { sentEmails.push(msg); } },
      TURNSTILE_SECRET: 'dummy-unit-secret',
    };

    const fd1 = new FormData();
    fd1.append('payload', JSON.stringify({
      changeTypes: ['hours', 'photos'],
      photosMode: 'replace',
      serviceTimes: 'Miércoles 7:30 PM - 9:00 PM',
      reason: 'Cambiamos el culto de oración a los miércoles.',
      submitterName: 'Secretario local',
      submitterContact: 'sec@example.com',
      elapsedMs: 4000,
      turnstileToken: 'mock-valid-token',
    }));
    fd1.append('photos', new Blob([makeFakeWebp()], { type: 'image/webp' }), 'new.webp');

    const uRes = await handleWebForms(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/churches/riverbank-1/public-update-request', {
        method: 'POST',
        headers: { Origin: 'https://himnarioebp.com' },
        body: fd1,
      }),
      env,
      null,
      {
        path: '/churches/riverbank-1/public-update-request',
        json: makeJsonRes,
        getClientIp: () => '203.0.113.40',
        rateLimitResponse: () => makeJsonRes({}, 429),
        fetchImpl: async () => makeJsonRes({ success: true, action: 'church_update', hostname: 'himnarioebp.com' }),
      },
    );
    assert.strictEqual(uRes.status, 201);
    const uData = await uRes.json();
    assert.strictEqual(uData.status, 'pending');
    assert.strictEqual(db.churchRows[0].service_times, 'Martes 7:00 PM - 8:30 PM', 'Live church MUST NOT mutate before approval');
    assert.strictEqual(db.updateRequests.length, 1);
    assert.strictEqual(sentEmails.length, 1);
    assert.ok(sentEmails[0].text.includes('Martes 7:00 PM - 8:30 PM'));
    assert.ok(sentEmails[0].text.includes('Miércoles 7:30 PM - 9:00 PM'));

    // Admin list & approve via community.js
    const adminUser = {
      id: 'admin-1',
      email: 'isaacduran167@gmail.com',
      name: 'Admin',
      role: 'admin',
      email_verified_at: Date.now() - 5000,
      suspended_at: null,
    };
    const listRes = await handleCommunity(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/mod/church-updates', { method: 'GET' }),
      env,
      null,
      { path: '/mod/church-updates', authenticate: async () => adminUser, serializeUser: (u) => u, json: makeJsonRes },
    );
    assert.strictEqual(listRes.status, 200);
    const listJson = await listRes.json();
    assert.strictEqual(listJson.updates.length, 1);
    assert.strictEqual(listJson.updates[0].current.name, 'Riverbank');

    const approveRes = await handleCommunity(
      new Request(`https://ebp-himnario-sync.himnario.workers.dev/mod/church-updates/${uData.id}/approve`, { method: 'POST' }),
      env,
      null,
      { path: `/mod/church-updates/${uData.id}/approve`, authenticate: async () => adminUser, serializeUser: (u) => u, json: makeJsonRes },
    );
    assert.strictEqual(approveRes.status, 200);
    assert.strictEqual(db.churchRows[0].service_times, 'Miércoles 7:30 PM - 9:00 PM');
    assert.ok(bucket.deleted.includes('church-photos/uploads/old-sanctuary.jpg'), 'Replaced old R2 photo deleted on approve');

    // Submit a 2nd update request with a pending photo and REJECT it -> pending R2 photo purged immediately
    const fd2 = new FormData();
    fd2.append('payload', JSON.stringify({
      changeTypes: ['photos'],
      photosMode: 'add',
      reason: 'Foto de prueba para rechazar',
      elapsedMs: 4000,
      turnstileToken: 'mock-valid-token',
    }));
    fd2.append('photos', new Blob([makeFakeJpeg()], { type: 'image/jpeg' }), 'reject.jpg');
    const uRes2 = await handleWebForms(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/churches/riverbank-1/public-update-request', {
        method: 'POST',
        headers: { Origin: 'https://himnarioebp.com' },
        body: fd2,
      }),
      env,
      null,
      {
        path: '/churches/riverbank-1/public-update-request',
        json: makeJsonRes,
        getClientIp: () => '203.0.113.41',
        rateLimitResponse: () => makeJsonRes({}, 429),
        fetchImpl: async () => makeJsonRes({ success: true, action: 'church_update', hostname: 'himnarioebp.com' }),
      },
    );
    const uData2 = await uRes2.json();
    const pendingKey = JSON.parse(db.updateRequests[1].proposed_photos_json)[0].slice('https://audio.himnarioebp.com/'.length);
    assert.ok(bucket.objects.has(pendingKey));

    const rejectRes = await handleCommunity(
      new Request(`https://ebp-himnario-sync.himnario.workers.dev/mod/church-updates/${uData2.id}/reject`, { method: 'POST' }),
      env,
      null,
      { path: `/mod/church-updates/${uData2.id}/reject`, authenticate: async () => adminUser, serializeUser: (u) => u, json: makeJsonRes },
    );
    assert.strictEqual(rejectRes.status, 200);
    assert.ok(!bucket.objects.has(pendingKey), 'Rejected pending R2 photo purged immediately');
    passed++;
  }

  // 8. Admin web feedback inbox: GET /mod/feedback & DELETE /mod/feedback/:id (blocks non-admin with 403)
  {
    const db = createMockDb();
    db.feedbackRows.push({
      id: 'fb-test-001',
      form_type: 'site',
      category: 'suggestion',
      hymn_ref: 'Himno 186',
      platform: 'web',
      message: 'Excelente sitio, sugerencia de prueba.',
      contact_email: 'member@example.com',
      email_sent: 1,
      created_at: Date.now(),
    });
    const env = { DB: db };
    const memberUser = { id: 'mem-1', email: 'member@example.com', name: 'Miembro', role: 'member', email_verified_at: Date.now() - 5000, suspended_at: null };
    const adminUser = { id: 'admin-1', email: 'isaacduran167@gmail.com', name: 'Admin', role: 'admin', email_verified_at: Date.now() - 5000, suspended_at: null };

    // Non-admin blocked with 403
    let memberDenied = false;
    try {
      await handleCommunity(
        new Request('https://ebp-himnario-sync.himnario.workers.dev/mod/feedback', { method: 'GET' }),
        env,
        null,
        { path: '/mod/feedback', authenticate: async () => memberUser, serializeUser: (u) => u, json: makeJsonRes },
      );
    } catch (e) {
      memberDenied = e?.status === 403;
    }
    assert.ok(memberDenied, 'Non-admin MUST be blocked from /mod/feedback');

    // Admin fetches list
    const listRes = await handleCommunity(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/mod/feedback', { method: 'GET' }),
      env,
      null,
      { path: '/mod/feedback', authenticate: async () => adminUser, serializeUser: (u) => u, json: makeJsonRes },
    );
    assert.strictEqual(listRes.status, 200);
    const listData = await listRes.json();
    assert.strictEqual(listData.feedback.length, 1);
    assert.strictEqual(listData.feedback[0].id, 'fb-test-001');
    assert.strictEqual(listData.feedback[0].hymnRef, 'Himno 186');

    // Admin deletes handled feedback
    const delRes = await handleCommunity(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/mod/feedback/fb-test-001', { method: 'DELETE' }),
      env,
      null,
      { path: '/mod/feedback/fb-test-001', authenticate: async () => adminUser, serializeUser: (u) => u, json: makeJsonRes },
    );
    assert.strictEqual(delRes.status, 200);
    assert.strictEqual(db.feedbackRows.length, 0);

    // Deleting missing feedback returns 404
    let notFound = false;
    try {
      await handleCommunity(
        new Request('https://ebp-himnario-sync.himnario.workers.dev/mod/feedback/fb-test-001', { method: 'DELETE' }),
        env,
        null,
        { path: '/mod/feedback/fb-test-001', authenticate: async () => adminUser, serializeUser: (u) => u, json: makeJsonRes },
      );
    } catch (e) {
      notFound = e?.status === 404;
    }
    assert.ok(notFound, 'Missing feedback id MUST return 404');
    passed++;
  }

  // ── Test 9: Native mobile POST /app/feedback (D1 + email + guards) ────────
  {
    const db = createMockDb();
    const sentEmails = [];
    const env = {
      DB: db,
      EMAIL_ENABLED: 'true',
      EMAIL_FROM: 'noreply@himnarioebp.com',
      EMAIL: {
        async send(msg) {
          sentEmails.push(msg);
        },
      },
    };
    const deps = (authUser = null) => ({
      path: '/app/feedback',
      json: makeJsonRes,
      getClientIp: () => '198.51.100.42',
      rateLimitResponse: (s) => makeJsonRes({ error: 'rate_limited', retryAfterSeconds: s }, 429),
      authenticate: async () => authUser,
    });

    // Browser Origin must be blocked (web clients must use Turnstile /feedback)
    let originBlocked = false;
    try {
      await handleWebForms(
        new Request('https://ebp-himnario-sync.himnario.workers.dev/app/feedback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://himnarioebp.com',
            'X-EBP-Client': 'ebp-mobile-ios',
          },
          body: JSON.stringify({
            formType: 'audio',
            category: 'lyrics_error',
            platform: 'ios',
            message: 'Error de prueba desde navegador.',
            elapsedMs: 3000,
          }),
        }),
        env,
        null,
        deps(),
      );
    } catch (e) {
      originBlocked = e?.status === 403 && e?.code === 'origin_not_allowed';
    }
    assert.ok(originBlocked, 'Browser Origin MUST be rejected on /app/feedback');

    // Missing X-EBP-Client must be rejected
    let clientBlocked = false;
    try {
      await handleWebForms(
        new Request('https://ebp-himnario-sync.himnario.workers.dev/app/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            formType: 'audio',
            category: 'lyrics_error',
            platform: 'ios',
            message: 'Mensaje sin encabezado de cliente.',
            elapsedMs: 3000,
          }),
        }),
        env,
        null,
        deps(),
      );
    } catch (e) {
      clientBlocked = e?.status === 400 && e?.code === 'invalid_client';
    }
    assert.ok(clientBlocked, 'Missing X-EBP-Client MUST be rejected on /app/feedback');

    // Short / blank message must be rejected (< 10 chars)
    let shortBlocked = false;
    try {
      await handleWebForms(
        new Request('https://ebp-himnario-sync.himnario.workers.dev/app/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-EBP-Client': 'ebp-mobile-ios' },
          body: JSON.stringify({
            formType: 'audio',
            category: 'audio_error',
            platform: 'ios',
            hymnRef: '#364 · ¿Saber Quieres Por Qué Canto Tan Gozoso?',
            message: '   corto ',
            elapsedMs: 3000,
          }),
        }),
        env,
        null,
        deps(),
      );
    } catch (e) {
      shortBlocked = e?.status === 400 && e?.code === 'message_too_short';
    }
    assert.ok(shortBlocked, 'Message shorter than 10 chars MUST be rejected');

    // Valid authenticated iOS hymn report stores to D1 and sends admin email
    const authUser = {
      id: 'usr-app-1',
      email: 'hermano@example.com',
      name: 'Hermano Prueba',
      suspended_at: null,
    };
    const okRes = await handleWebForms(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/app/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-EBP-Client': 'ebp-mobile-ios',
          Authorization: 'Bearer ' + 'a'.repeat(64),
        },
        body: JSON.stringify({
          formType: 'audio',
          category: 'audio_error',
          platform: 'ios',
          appVersion: '2.1.0',
          hymnRef: '#364 · ¿Saber Quieres Por Qué Canto Tan Gozoso?',
          message: 'El título aparecía repetido arriba de la primera estrofa.',
          elapsedMs: 4200,
        }),
      }),
      env,
      null,
      deps(authUser),
    );
    assert.strictEqual(okRes.status, 201);
    const okData = await okRes.json();
    assert.strictEqual(okData.ok, true);
    assert.strictEqual(okData.saved, true);
    assert.strictEqual(okData.notified, true);
    assert.strictEqual(db.feedbackRows.length, 1);
    assert.strictEqual(db.feedbackRows[0].category, 'audio_error');
    assert.strictEqual(db.feedbackRows[0].contact_email, 'hermano@example.com');
    assert.strictEqual(db.feedbackRows[0].platform, 'ios (v2.1.0)');
    assert.strictEqual(sentEmails.length, 1);
    assert.ok(sentEmails[0].subject.includes('[App Feedback]'));
    passed++;
  }

  // ── Test 10: Legacy v2.0.0 church submit promotes phone & admin PUT preserves contact_info ──
  {
    const db = createMockDb();
    const env = { DB: db };
    const memberUser = {
      id: 'usr-member-1',
      email: 'miembro@example.com',
      name: 'Jahdiel',
      role: 'member',
      email_verified_at: Date.now() - 1000,
      suspended_at: null,
    };
    const adminUser = {
      id: 'usr-admin-1',
      email: 'isaacduran167@gmail.com',
      name: 'Isaac',
      role: 'admin',
      email_verified_at: Date.now() - 1000,
      suspended_at: null,
    };
    const baseChurch = {
      name: 'Santa Clara',
      pastorName: 'Juan Padilla',
      address: '1566 McKee Rd',
      city: 'San Jose',
      state: 'CA',
      country: 'United States',
      postalCode: '95116',
      lat: 37.3596,
      lng: -121.8559,
      serviceTimes: 'Martes 7:00 PM–9:00 PM',
    };

    // (a) Legacy v2.0.0 client omits publicPhone and sends phone in contactInfo -> auto-promotes to public_phone
    const legacyRes = await handleCommunity(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/churches/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...baseChurch, contactInfo: '+1 (408) 590-7466' }),
      }),
      env,
      null,
      { path: '/churches/submit', authenticate: async () => memberUser, serializeUser: (u) => u, json: makeJsonRes, getClientIp: () => '198.51.100.70' },
    );
    assert.strictEqual(legacyRes.status, 201);
    const legacyId = (await legacyRes.json()).id;
    assert.strictEqual(db.churchRows[0].public_phone, '+1 (408) 590-7466');
    assert.strictEqual(db.churchRows[0].contact_info, '+1 (408) 590-7466');

    // Approve and verify GET /churches exposes publicPhone
    const appRes = await handleCommunity(
      new Request(`https://ebp-himnario-sync.himnario.workers.dev/mod/churches/${legacyId}/approve`, { method: 'POST', body: '{}' }),
      env,
      null,
      { path: `/mod/churches/${legacyId}/approve`, authenticate: async () => adminUser, serializeUser: (u) => u, json: makeJsonRes, getClientIp: () => '198.51.100.70' },
    );
    assert.strictEqual(appRes.status, 200);
    const listRes = await handleCommunity(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/churches', { method: 'GET' }),
      env,
      null,
      { path: '/churches', authenticate: async () => null, serializeUser: (u) => u, json: makeJsonRes, getClientIp: () => '198.51.100.70' },
    );
    const listData = await listRes.json();
    assert.strictEqual(listData.churches.length, 1);
    assert.strictEqual(listData.churches[0].publicPhone, '+1 (408) 590-7466');

    // (b) Legacy v2.0.0 client sending email in contactInfo must NOT leak into public_phone
    const emailRes = await handleCommunity(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/churches/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...baseChurch, name: 'Fresno', contactInfo: 'pastor@example.com' }),
      }),
      env,
      null,
      { path: '/churches/submit', authenticate: async () => memberUser, serializeUser: (u) => u, json: makeJsonRes, getClientIp: () => '198.51.100.71' },
    );
    assert.strictEqual(emailRes.status, 201);
    assert.strictEqual(db.churchRows[1].public_phone, null);
    assert.strictEqual(db.churchRows[1].contact_info, 'pastor@example.com');

    // (c) Modern v2.1.0 client explicitly sends publicPhone: null + private contactInfo -> stays private
    const modernRes = await handleCommunity(
      new Request('https://ebp-himnario-sync.himnario.workers.dev/churches/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...baseChurch, name: 'Modesto', publicPhone: null, contactInfo: '+1 (209) 555-0199' }),
      }),
      env,
      null,
      { path: '/churches/submit', authenticate: async () => memberUser, serializeUser: (u) => u, json: makeJsonRes, getClientIp: () => '198.51.100.72' },
    );
    assert.strictEqual(modernRes.status, 201);
    const modernId = (await modernRes.json()).id;
    assert.strictEqual(db.churchRows[2].public_phone, null);
    assert.strictEqual(db.churchRows[2].contact_info, '+1 (209) 555-0199');

    // (d) Admin PUT /mod/churches/:id omitting contactInfo preserves existing contact_info
    const putRes = await handleCommunity(
      new Request(`https://ebp-himnario-sync.himnario.workers.dev/mod/churches/${modernId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...baseChurch, name: 'Modesto Norte', publicPhone: '+1 (209) 555-0199', approve: true }),
      }),
      env,
      null,
      { path: `/mod/churches/${modernId}`, authenticate: async () => adminUser, serializeUser: (u) => u, json: makeJsonRes, getClientIp: () => '198.51.100.72' },
    );
    assert.strictEqual(putRes.status, 200);
    assert.strictEqual(db.churchRows[2].name, 'Modesto Norte');
    assert.strictEqual(db.churchRows[2].public_phone, '+1 (209) 555-0199');
    assert.strictEqual(db.churchRows[2].contact_info, '+1 (209) 555-0199');
    passed++;
  }

  console.log(`PASS: ${passed}/10 web-forms & church-updates unit tests passed`);
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
