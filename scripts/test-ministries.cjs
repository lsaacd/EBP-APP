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

test('Ministries API supports seeded list, single-name submit, moderation, profile validation, and protects built-ins', async () => {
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
    const headers = { 'CF-Connecting-IP': '203.0.113.55' };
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

  // Seeded canonical ministries are returned publicly
  const list0 = await call('GET', '/ministries');
  assert.equal(list0.status, 200);
  assert.equal(list0.data.ministries.length, 16);

  // Register member and admin
  const memReg = await call('POST', '/auth/register', {
    name: 'Brother Test',
    email: 'member@example.com',
    password: 'StrongPassword123!',
    language: 'es',
  });
  db.prepare('UPDATE users SET email_verified_at=?1 WHERE id=?2').run(Date.now(), memReg.data.user.id);
  const memToken = memReg.data.token;

  const admReg = await call('POST', '/auth/register', {
    name: 'Admin Isaac',
    email: 'isaacduran167@gmail.com',
    password: 'AdminPassword123!',
    language: 'es',
  });
  db.prepare("UPDATE users SET role='admin', email_verified_at=?1 WHERE id=?2").run(Date.now(), admReg.data.user.id);
  const admToken = admReg.data.token;

  // Reserved / built-in slugs are rejected
  assert.equal((await call('POST', '/ministries/submit', { name: 'Obispo' }, admToken)).status, 400);
  assert.equal((await call('POST', '/ministries/submit', { name: 'admin' }, admToken)).status, 400);
  assert.equal((await call('DELETE', '/mod/ministries/obispo', undefined, admToken)).status, 400);

  // Member suggestion stays pending until admin approves (and cannot be selected yet)
  const memSub = await call('POST', '/ministries/submit', { name: 'Ujier' }, memToken);
  assert.equal(memSub.status, 200);
  assert.equal(memSub.data.status, 'pending');
  assert.equal((await call('PUT', '/auth/profile', { name: 'Brother Test', ministry: 'ujier' }, memToken)).status, 400);
  assert.equal((await call('POST', '/ministries/submit', { name: 'Ujier' }, memToken)).status, 409);

  // Admin approves Ujier -> now selectable and returned publicly
  const approve = await call('POST', '/mod/ministries/ujier/approve', {}, admToken);
  assert.equal(approve.status, 200);
  const setProf = await call('PUT', '/auth/profile', { name: 'Brother Test', ministry: 'ujier' }, memToken);
  assert.equal(setProf.status, 200);
  assert.equal(setProf.data.user.ministry, 'ujier');

  // Admin direct add publishes immediately
  const admSub = await call('POST', '/ministries/submit', { name: 'Multimedia' }, admToken);
  assert.equal(admSub.status, 200);
  assert.equal(admSub.data.status, 'approved');
  const list1 = await call('GET', '/ministries');
  assert.equal(list1.data.ministries.length, 18);

  // Admin delete removes custom ministry & clears users holding it
  const del = await call('DELETE', '/mod/ministries/ujier', undefined, admToken);
  assert.equal(del.status, 200);
  const userRow = db.prepare('SELECT ministry FROM users WHERE id=?1').get(memReg.data.user.id);
  assert.equal(userRow.ministry, null);
});
