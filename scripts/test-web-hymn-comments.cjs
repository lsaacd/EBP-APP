'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '..');

function makeD1(db) {
  return {
    prepare(sql) {
      let params = [];
      return {
        bind(...args) {
          params = args;
          return this;
        },
        async first() {
          return db.prepare(sql).get(...params) ?? null;
        },
        async all() {
          return { results: db.prepare(sql).all(...params) };
        },
        async run() {
          const info = db.prepare(sql).run(...params);
          return { success: true, meta: { changes: info.changes } };
        },
      };
    },
    async batch(statements) {
      const results = [];
      for (const s of statements) results.push(await s.run());
      return results;
    },
  };
}

function initDb() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  const schema = fs.readFileSync(path.join(ROOT, 'workers/ebp-auth-sync/schema.sql'), 'utf8');
  db.exec(schema);
  return db;
}

test('Web hymn likes, comments, replies, edits, deletes & UGC terms work end-to-end and require login', async () => {
  const workerMod = await import(pathToFileURL(path.join(ROOT, 'workers/ebp-auth-sync/index.js')).href);
  const worker = workerMod.default;
  const db = initDb();
  const env = {
    DB: makeD1(db),
    EMAIL_ENABLED: 'false',
    APPLE_CLIENT_IDS: 'com.elbuenpastor,com.elbuenpastor.web',
    GOOGLE_CLIENT_IDS: '242867050819-6o5j0qalrhv9db32vgon8ks4km19cnkj.apps.googleusercontent.com',
  };

  const call = async (method, urlPath, body, token) => {
    const headers = { 'CF-Connecting-IP': '203.0.113.42', Origin: 'https://himnarioebp.com' };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const req = new Request(`https://ebp-himnario-sync.himnario.workers.dev${urlPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const res = await worker.fetch(req, env, {});
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    return { status: res.status, data };
  };

  // 1. Logged-out mutations are strictly rejected (401)
  const anonLike = await call('POST', '/hymns/186/reaction', { reaction: 1 });
  assert.equal(anonLike.status, 401);
  const anonPost = await call('POST', '/verses/hymn-186/comments', {
    body: 'Prueba sin sesión',
    clientRequestId: 'web-anon-request-123456',
  });
  assert.equal(anonPost.status, 401);

  // 2. Register member + mark email verified (simulating verified email / OAuth login)
  const reg = await call('POST', '/auth/register', {
    name: 'María González',
    email: 'maria@example.com',
    password: 'StrongPassword123!',
    language: 'es',
  });
  assert.equal(reg.status, 200);
  const token = reg.data.token;
  assert.ok(token);
  assert.equal(reg.data.user.ugcTermsAccepted, false);

  db.prepare('UPDATE users SET email_verified_at = ?1 WHERE id = ?2').run(Date.now(), reg.data.user.id);

  // 3. UGC terms acceptance requires exact version '2026-11-17'
  const badUgc = await call('POST', '/auth/ugc-terms/accept', {}, token);
  assert.equal(badUgc.status, 400);
  const okUgc = await call('POST', '/auth/ugc-terms/accept', { version: '2026-11-17' }, token);
  assert.equal(okUgc.status, 200);
  assert.equal(okUgc.data.user.ugcTermsAccepted, true);

  // 4. Like and unlike hymn 186
  const likeRes = await call('POST', '/hymns/186/reaction', { reaction: 1 }, token);
  assert.equal(likeRes.status, 200);
  const sum1 = await call('GET', '/hymns/186/summary', undefined, token);
  assert.equal(sum1.status, 200);
  assert.equal(sum1.data.likesCount, 1);
  assert.equal(sum1.data.myReaction, 1);

  const unlikeRes = await call('POST', '/hymns/186/reaction', { reaction: 0 }, token);
  assert.equal(unlikeRes.status, 200);
  const sum2 = await call('GET', '/hymns/186/summary', undefined, token);
  assert.equal(sum2.data.likesCount, 0);
  assert.equal(sum2.data.myReaction, 0);

  // 5. Post comment, reply, like comment, edit comment, and delete comment
  const post1 = await call('POST', '/verses/hymn-186/comments', {
    body: 'Hermosa alabanza de bendición para nuestra iglesia.',
    clientRequestId: 'web-test-comment-12345678',
  }, token);
  assert.equal(post1.status, 201);
  const commentId = post1.data.id;
  assert.ok(commentId);

  const reply1 = await call('POST', '/verses/hymn-186/comments', {
    body: 'Amén, gloria a Dios.',
    parentId: commentId,
    clientRequestId: 'web-test-reply-1234567890',
  }, token);
  assert.equal(reply1.status, 201);

  const cLike = await call('POST', `/verse-comments/${commentId}/like`, { liked: true }, token);
  assert.equal(cLike.status, 200);
  assert.equal(cLike.data.liked, true);
  assert.equal(cLike.data.likesCount, 1);

  const edit1 = await call('PUT', `/verse-comments/${commentId}`, {
    body: 'Hermosa alabanza de gran bendición para toda la congregación.',
  }, token);
  assert.equal(edit1.status, 200);

  const list1 = await call('GET', '/verses/hymn-186/comments?sort=newest&limit=20', undefined, token);
  assert.equal(list1.status, 200);
  assert.equal(list1.data.comments.length, 1);
  assert.equal(list1.data.comments[0].body, 'Hermosa alabanza de gran bendición para toda la congregación.');
  assert.ok(list1.data.comments[0].editedAt);
  assert.equal(list1.data.comments[0].likesCount, 1);
  assert.equal(list1.data.comments[0].likedByMe, true);
  assert.equal(list1.data.comments[0].replies.length, 1);

  const del1 = await call('DELETE', `/verse-comments/${commentId}`, undefined, token);
  assert.equal(del1.status, 200);

  const list2 = await call('GET', '/verses/hymn-186/comments?sort=newest&limit=20', undefined, token);
  assert.equal(list2.status, 200);
  assert.equal(list2.data.comments.length, 0);

  // 6. Member profile update (Ministry, Choir, Location, Privacy)
  const profRes = await call('PUT', '/auth/profile', {
    name: 'María González',
    ministry: 'director_coro',
    choir: 'esmirna',
    location: 'Modesto, CA',
    showChurchLocation: true,
    shareFavoritesWithFriends: true,
  }, token);
  assert.equal(profRes.status, 200);
  assert.equal(profRes.data.user.ministry, 'director_coro');
  assert.equal(profRes.data.user.choir, 'esmirna');
  assert.equal(profRes.data.user.location, 'Modesto, CA');
  assert.equal(profRes.data.user.showChurchLocation, true);

  // 7. Non-admin cannot access /mod/users or /mod/overview (403)
  const nonAdm = await call('GET', '/mod/users', undefined, token);
  assert.equal(nonAdm.status, 403);

  // 8. Admin overview, accounts & active logins, and revoke-sessions
  const admReg = await call('POST', '/auth/register', {
    name: 'Admin User',
    email: 'isaacduran167@gmail.com',
    password: 'AdminStrongPassword123!',
    language: 'es',
  });
  assert.equal(admReg.status, 200);
  const adminToken = admReg.data.token;
  db.prepare("UPDATE users SET role='admin', email_verified_at=?1 WHERE id=?2").run(Date.now(), admReg.data.user.id);

  const ovRes = await call('GET', '/mod/overview', undefined, adminToken);
  assert.equal(ovRes.status, 200);
  assert.ok(ovRes.data.totalUsers >= 2);
  assert.ok(ovRes.data.activeSessions >= 2);
  assert.ok(ovRes.data.activeLoggedInUsers >= 2);
  assert.equal(typeof ovRes.data.pendingChurchUpdates, 'number');
  assert.equal(typeof ovRes.data.webFeedbackCount, 'number');

  const activeUsersRes = await call('GET', '/mod/users?filter=active_sessions', undefined, adminToken);
  assert.equal(activeUsersRes.status, 200);
  const maria = activeUsersRes.data.users.find(u => u.id === reg.data.user.id);
  assert.ok(maria);
  assert.equal(maria.activeSessions, 1);
  assert.ok(maria.lastLoginAt);
  assert.equal(maria.ministry, 'director_coro');
  assert.equal(maria.choir, 'esmirna');
  assert.equal(maria.hasPassword, true);
  assert.equal(maria.ugcTermsAccepted, true);

  // Admin cannot revoke own sessions via moderation route (400)
  const selfRev = await call('POST', `/mod/users/${admReg.data.user.id}/revoke-sessions`, {}, adminToken);
  assert.equal(selfRev.status, 400);

  // Admin revokes Maria's active sessions -> Maria's token is invalidated (401)
  const revRes = await call('POST', `/mod/users/${reg.data.user.id}/revoke-sessions`, {}, adminToken);
  assert.equal(revRes.status, 200);
  const syncAfterRev = await call('GET', '/sync', undefined, token);
  assert.equal(syncAfterRev.status, 401);
});

test('Web client bundles enforce login-only gating, UGC terms version, and Apple Web Client ID', () => {
  const webAuth = fs.readFileSync(path.join(ROOT, 'docs/js/web-auth.js'), 'utf8');
  const hymnComments = fs.readFileSync(path.join(ROOT, 'docs/js/hymn-comments.js'), 'utf8');
  const wrangler = fs.readFileSync(path.join(ROOT, 'workers/ebp-auth-sync/wrangler.jsonc'), 'utf8');

  assert.match(webAuth, /version:\s*'2026-11-17'/);
  assert.match(webAuth, /APPLE_CLIENT_ID\s*=\s*'com\.elbuenpastor\.web'/);
  assert.match(webAuth, /async function loginApple\(/);
  assert.match(wrangler, /com\.elbuenpastor\.web/);

  // Ensure hymn-comments strictly gates API calls & UI behind isSignedIn()
  assert.match(hymnComments, /async function fetchSummary\(slug\)\s*\{\s*if \(!isSignedIn\(\)\) return;/);
  assert.match(hymnComments, /async function fetchComments\(append = false\)\s*\{\s*if \(!activeSlug \|\| !isSignedIn\(\)\) return;/);
  assert.match(hymnComments, /async function handleToggleLike\(\)\s*\{\s*if \(!activeSlug \|\| !isSignedIn\(\) \|\| likeInFlight\) return;/);
  assert.match(hymnComments, /async function handlePostComment\([^)]*\)\s*\{\s*if \(!isSignedIn\(\)\) return;/);
  assert.match(hymnComments, /if \(guestGateEl\) guestGateEl\.hidden = signed;\s*if \(barEl\) barEl\.hidden = !signed;/);
});

test('Web friend requests and profile bundles enforce strict avatar allowlist, ID validation, redirect & header hardening', () => {
  const loginJs = fs.readFileSync(path.join(ROOT, 'docs/js/login.js'), 'utf8');
  const churchesJs = fs.readFileSync(path.join(ROOT, 'docs/js/churches-pro.js'), 'utf8');
  const memberHtml = fs.readFileSync(path.join(ROOT, 'docs/member/index.html'), 'utf8');
  const headersFile = fs.readFileSync(path.join(ROOT, 'docs/_headers'), 'utf8');

  // Strict R2 avatar origin allowlist + no-referrer (blocks external SSRF/IP-tracker images)
  assert.match(loginJs, /AVATAR_CDN_PREFIX[\s\S]*?referrerPolicy\s*=\s*'no-referrer'/);
  assert.match(churchesJs, /AVATAR_CDN_PREFIX[\s\S]*?referrerPolicy\s*=\s*'no-referrer'/);
  assert.doesNotMatch(churchesJs, /function safeAvatarUrl[\s\S]{0,160}\/\^https:\\\/\\\//);
  assert.match(memberHtml, /AVATAR_CDN_PREFIX\s*=\s*'https:\/\/audio\.himnarioebp\.com\/'/);
  assert.match(memberHtml, /im\.referrerPolicy\s*=\s*'no-referrer'/);

  // Strict UUID/ID regex validation before friend mutations
  assert.match(loginJs, /VALID_USER_ID_RE\s*=\s*\/\^\[a-z0-9-\]\{8,64\}\$\/i/);
  assert.match(churchesJs, /VALID_MEMBER_ID_RE\s*=\s*\/\^\[a-z0-9-\]\{8,64\}\$\/i/);
  assert.match(memberHtml, /VALID_ID_RE\s*=\s*\/\^\[a-z0-9-\]\{8,64\}\$\/i/);

  // Open-redirect hardening on /login ?next=
  assert.match(loginJs, /trimmed\.startsWith\('\/\\\\'\)/);
  assert.match(loginJs, /new URL\(trimmed,\s*location\.origin\)/);
  assert.match(loginJs, /resolved\.origin !== location\.origin/);

  // /member headers prevent search indexing & referrer UUID leaks
  assert.match(headersFile, /\/member\r?\n[\s\S]*?Referrer-Policy:\s*no-referrer[\s\S]*?X-Robots-Tag:\s*noindex/);

  // Zero duplicate in-page language toggles on unified-navbar pages
  for (const rel of [
    'docs/member/index.html',
    'docs/app/index.html',
    'docs/support.html',
    'docs/feedback.html',
    'docs/privacy.html',
    'docs/terms.html',
    'docs/identidad.html',
    'docs/churches/index.html',
    'docs/comunidad/index.html',
    'docs/login.html',
    'docs/index.html',
  ]) {
    const html = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.doesNotMatch(html, /class="lang-seg-pill"/, `${rel} must not contain duplicate .lang-seg-pill`);
  }
});

test('Web iOS v2.1 parity: Community Chat (3 channels), /comunidad/ hub, 4-pill Índice, and Favorites multi-select + Undo', () => {
  const hymnComments = fs.readFileSync(path.join(ROOT, 'docs/js/hymn-comments.js'), 'utf8');
  const communityJs = fs.readFileSync(path.join(ROOT, 'docs/js/community-web.js'), 'utf8');
  const communityHtml = fs.readFileSync(path.join(ROOT, 'docs/comunidad/index.html'), 'utf8');
  const libraryJs = fs.readFileSync(path.join(ROOT, 'docs/js/library.js'), 'utf8');
  const audioJs = fs.readFileSync(path.join(ROOT, 'docs/js/audio-player.js'), 'utf8');

  // 1. Both hymn-comments drawer & /comunidad/ hub use the exact 3 live church channels & hymn tag parser
  for (const [name, src] of [['hymn-comments.js', hymnComments], ['community-web.js', communityJs]]) {
    assert.ok(src.includes('church-testimonios'), `${name} must include church-testimonios`);
    assert.ok(src.includes('church-himnos'), `${name} must include church-himnos`);
    assert.ok(src.includes('church-oracion'), `${name} must include church-oracion`);
    assert.match(src, /AVATAR_(?:CDN_)?PREFIX[\s\S]*?https:\/\/audio\.himnarioebp\.com\//, `${name} must enforce R2 avatar allowlist`);
    assert.match(src, /referrerPolicy\s*=\s*'no-referrer'/, `${name} must set no-referrer on avatars`);
    assert.match(src, /isSignedIn\(\)/, `${name} must enforce login-only gating`);
    assert.ok(src.includes('Hymn|Coro|Chorus'), `${name} must parse [Himno #N]/[Coro EN] tags`);
  }

  // 2. /comunidad/ hub HTML cleanliness & doctrinal cross-free SVG artwork check
  assert.match(communityHtml, /<link\s+rel="canonical"\s+href="https:\/\/himnarioebp\.com\/comunidad\/"/);
  const badDivAria = [...communityHtml.matchAll(/<div\b(?![^>]*\brole=)[^>]*\baria-label=/gi)];
  assert.equal(badDivAria.length, 0, 'docs/comunidad/index.html must not have aria-label on role-less <div>');
  assert.doesNotMatch(communityJs, /crucifix|cross-icon/i, 'community-web.js must not contain cross imagery');

  // 3. Full player bridges straight into Community Chat (church-himnos)
  assert.match(audioJs, /openSheet\?\.\(\{\s*channel:\s*'church-himnos',\s*hymnId:\s*tid\s*\}\)/);
  assert.match(audioJs, /createListWithIds[\s\S]*deleteListById[\s\S]*addIdsToList[\s\S]*setListIds/);

  // 4. Web Índice 4-pill switcher (Todos default | Himnos | Estribillos 1-26 | Coritos 27+) & Favorites multi-select + Undo
  assert.match(libraryJs, /indiceSection='todos'/);
  assert.match(libraryJs, /id:'estribillos'[\s\S]*?id:'coritos'/);
  assert.match(libraryJs, /Number\(h\.number\)>=1&&Number\(h\.number\)<=26/);
  assert.match(libraryJs, /Number\(h\.number\)>26/);
  assert.match(libraryJs, /function enterFavoriteSelection\(/);
  assert.match(libraryJs, /function openBulkCreatePopover\(/);
  assert.match(libraryJs, /function openBulkPickPopover\(/);
  assert.match(libraryJs, /function handleBulkDelete\(/);
  assert.match(libraryJs, /function showUndoToast\(/);
});

test('Admin trusted devices enforce admin-only guard, 5-device cap, 90-day bind, rename, and instant remote session revocation', async () => {
  const workerMod = await import(pathToFileURL(path.join(ROOT, 'workers/ebp-auth-sync/index.js')).href);
  const worker = workerMod.default;
  const db = initDb();
  const env = { DB: makeD1(db), EMAIL_ENABLED: 'false' };

  const call = async (method, urlPath, body, token, extraHeaders = {}) => {
    const headers = {
      'CF-Connecting-IP': '198.51.100.77',
      Origin: 'https://himnarioebp.com',
      ...extraHeaders,
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const req = new Request(`https://ebp-himnario-sync.himnario.workers.dev${urlPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const res = await worker.fetch(req, env, {});
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    return { status: res.status, data };
  };

  // Register a normal member & verify email -> must be blocked with 403
  const memReg = await call('POST', '/auth/register', {
    name: 'Hermano Miembro',
    email: 'member-dev@example.com',
    password: 'StrongPassword123!',
    language: 'es',
  });
  assert.equal(memReg.status, 200);
  db.prepare('UPDATE users SET email_verified_at=?1 WHERE id=?2').run(Date.now(), memReg.data.user.id);
  assert.equal((await call('GET', '/mod/trusted-devices', undefined, memReg.data.token)).status, 403);
  assert.equal(
    (await call('POST', '/mod/trusted-devices', { label: 'PC', deviceType: 'desktop' }, memReg.data.token)).status,
    403,
  );

  // Register admin account + create 2 separate sessions (Desktop PC & iPhone)
  const admReg = await call('POST', '/auth/register', {
    name: 'Admin Isaac',
    email: 'isaacduran167@gmail.com',
    password: 'AdminPassword123!',
    language: 'es',
  });
  assert.equal(admReg.status, 200);
  db.prepare("UPDATE users SET role='admin', email_verified_at=?1 WHERE id=?2").run(Date.now(), admReg.data.user.id);

  const pcToken = admReg.data.token;
  const phoneLogin = await call('POST', '/auth/login', {
    email: 'isaacduran167@gmail.com',
    password: 'AdminPassword123!',
  });
  assert.equal(phoneLogin.status, 200);
  const phoneToken = phoneLogin.data.token;

  // Trust PC & Phone
  const trustPc = await call(
    'POST',
    '/mod/trusted-devices',
    { label: 'Mi PC · Edge', deviceType: 'desktop', browserHint: 'Edge · Windows' },
    pcToken,
  );
  assert.equal(trustPc.status, 201);
  assert.match(trustPc.data.deviceToken, /^[a-f0-9]{64}$/);
  assert.equal(trustPc.data.device.label, 'Mi PC · Edge');

  const trustPhone = await call(
    'POST',
    '/mod/trusted-devices',
    { label: 'Mi iPhone · Safari', deviceType: 'phone', browserHint: 'Safari · iOS' },
    phoneToken,
  );
  assert.equal(trustPhone.status, 201);

  // List devices from Phone -> shows 2 devices, Phone marked isCurrent
  const listRes = await call('GET', '/mod/trusted-devices', undefined, phoneToken, {
    'X-EBP-Device-Token': trustPhone.data.deviceToken,
  });
  assert.equal(listRes.status, 200);
  assert.equal(listRes.data.devices.length, 2);
  assert.equal(listRes.data.devices.find((d) => d.id === trustPhone.data.device.id).isCurrent, true);
  assert.equal(listRes.data.devices.find((d) => d.id === trustPc.data.device.id).isCurrent, false);

  // Rename PC device
  const renRes = await call(
    'PATCH',
    `/mod/trusted-devices/${trustPc.data.device.id}`,
    { label: 'Desktop Casa', deviceType: 'desktop' },
    phoneToken,
  );
  assert.equal(renRes.status, 200);
  assert.equal(renRes.data.device.label, 'Desktop Casa');

  // Re-bind PC device token on a fresh login -> succeeds and extends session to ~90 days
  const pcLogin2 = await call('POST', '/auth/login', {
    email: 'isaacduran167@gmail.com',
    password: 'AdminPassword123!',
  });
  const pcToken2 = pcLogin2.data.token;
  const bindRes = await call(
    'POST',
    '/mod/trusted-devices/bind',
    { deviceToken: trustPc.data.deviceToken, browserHint: 'Edge · Windows' },
    pcToken2,
  );
  assert.equal(bindRes.status, 200);
  assert.equal(bindRes.data.device.label, 'Desktop Casa');

  // Enforce 5-device cap (add 3 more -> 5 total; 6th rejected with 400 max_trusted_devices)
  for (let i = 3; i <= 5; i++) {
    const r = await call('POST', '/mod/trusted-devices', { label: `Laptop ${i}`, deviceType: 'laptop' }, phoneToken);
    assert.equal(r.status, 201);
  }
  const sixth = await call('POST', '/mod/trusted-devices', { label: 'Extra 6', deviceType: 'laptop' }, phoneToken);
  assert.equal(sixth.status, 400);
  assert.equal(sixth.data.error, 'max_trusted_devices');

  // Remote revoke PC from Phone -> kills pcToken2 session immediately (401) & blocks re-bind (403)
  const revPc = await call('DELETE', `/mod/trusted-devices/${trustPc.data.device.id}`, undefined, phoneToken);
  assert.equal(revPc.status, 200);
  assert.equal((await call('GET', '/sync', undefined, pcToken2)).status, 401);
  assert.equal(
    (await call('POST', '/mod/trusted-devices/bind', { deviceToken: trustPc.data.deviceToken }, phoneToken)).status,
    403,
  );

  // Revoke all OTHER devices from Phone -> keeps only Phone active
  const revOthers = await call('DELETE', '/mod/trusted-devices?keepCurrent=1', undefined, phoneToken, {
    'X-EBP-Device-Token': trustPhone.data.deviceToken,
  });
  assert.equal(revOthers.status, 200);
  assert.equal(revOthers.data.revokedCount, 3);
  const afterOthers = await call('GET', '/mod/trusted-devices', undefined, phoneToken, {
    'X-EBP-Device-Token': trustPhone.data.deviceToken,
  });
  assert.equal(afterOthers.data.devices.length, 1);
  assert.equal(afterOthers.data.devices[0].id, trustPhone.data.device.id);
});

test('Comunidad web page clears the fixed navbar and prevents horizontal overflow on mobile', () => {
  const css = fs.readFileSync(path.join(ROOT, 'docs/css/community-web.css'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'docs/comunidad/index.html'), 'utf8');
  assert.match(css, /\.cw-main\s*\{[\s\S]*?padding:\s*calc\(var\(--site-header-height/);
  assert.match(css, /\.cw-main\s*\{[\s\S]*?overflow-x:\s*clip/);
  assert.match(css, /@media\s*\(max-width:\s*1023px\)\s*\{[\s\S]*?var\(--site-header-height/);
  assert.match(css, /@media\s*\(max-width:\s*720px\)\s*\{[\s\S]*?var\(--site-header-height/);
  assert.match(html, /\/css\/community-web\.css\?v=20261224-v66/);
});

test('Community hymn tag chip close button centers cleanly and picker reads HYMNS_DB.hymns', () => {
  const css = fs.readFileSync(path.join(ROOT, 'docs/css/hymn-comments.css'), 'utf8');
  const drawerJs = fs.readFileSync(path.join(ROOT, 'docs/js/hymn-comments.js'), 'utf8');
  const pageJs = fs.readFileSync(path.join(ROOT, 'docs/js/community-web.js'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  const comHtml = fs.readFileSync(path.join(ROOT, 'docs/comunidad/index.html'), 'utf8');

  assert.match(css, /\.hc-tag-rm\s*\{[\s\S]*?padding:\s*0;[\s\S]*?align-items:\s*center;[\s\S]*?justify-content:\s*center;/);
  assert.match(css, /\.hc-picker-search:focus[\s\S]*?outline:\s*none;/);
  assert.match(drawerJs, /window\.HYMNS_DB\?\.hymns/);
  assert.match(pageJs, /window\.HYMNS_DB\?\.hymns/);
  assert.match(drawerJs, /hc-tag-rm[\s\S]*?<svg viewBox="0 0 12 12"/);
  assert.match(pageJs, /hc-tag-rm[\s\S]*?<svg viewBox="0 0 12 12"/);
  assert.match(indexHtml, /\/css\/hymn-comments\.css\?v=20261224-v67/);
  assert.match(indexHtml, /\/js\/hymn-comments\.js\?v=20261224-v67/);
  assert.match(comHtml, /\/css\/hymn-comments\.css\?v=20261224-v67/);
  assert.match(comHtml, /\/js\/community-web\.js\?v=20261224-v67/);
});
