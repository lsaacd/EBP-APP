const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const ts = require('../himnario/node_modules/typescript');

const workerBase = path.resolve(__dirname, '../workers/ebp-auth-sync');
const workerMod = import(pathToFileURL(path.join(workerBase, 'index.js'))).then((m) => m.default);
const appVersionMod = import(pathToFileURL(path.join(workerBase, 'app-version.js')));

function compileAppVersionCheck(overrides = {}) {
  const filePath = path.resolve(__dirname, '../himnario/utils/appVersionCheck.ts');
  const source = ts.transpileModule(fs.readFileSync(filePath, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;

  const storage = new Map();
  const openedUrls = [];
  const defaultDeps = {
    '@react-native-async-storage/async-storage': {
      default: {
        getItem: async (k) => (storage.has(k) ? storage.get(k) : null),
        setItem: async (k, v) => {
          storage.set(k, String(v));
        },
      },
    },
    'expo-constants': {
      default: { expoConfig: { version: '2.0.0' } },
    },
    'expo-updates': {
      runtimeVersion: '2.0.0-sdk58-1',
    },
    'react-native': {
      Platform: { OS: 'ios' },
      Linking: {
        openURL: async (url) => {
          openedUrls.push(url);
          if (overrides.failPrimaryScheme && url.startsWith('itms-apps://')) {
            throw new Error('scheme unavailable');
          }
        },
      },
    },
    '../context/AuthContext': {
      AUTH_SYNC_API_URL: 'https://ebp-himnario-sync.himnario.workers.dev',
    },
  };

  const deps = { ...defaultDeps, ...(overrides.deps || {}) };
  const mod = { exports: {} };
  const prevDev = global.__DEV__;
  global.__DEV__ = false;
  try {
    new Function('require', 'module', 'exports', source)(
      (name) => {
        if (!(name in deps)) throw new Error(`Unexpected dependency: ${name}`);
        return deps[name];
      },
      mod,
      mod.exports,
    );
  } finally {
    global.__DEV__ = prevDev;
  }
  return { exports: mod.exports, storage, openedUrls };
}

test('Worker GET /app/version returns cacheable public JSON with iOS soft policy and Android disabled', async () => {
  const worker = await workerMod;
  const env = { DB: { prepare() { throw new Error('GET /app/version must not touch D1'); } } };

  const res = await worker.fetch(new Request('https://example.test/app/version', { method: 'GET' }), env);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Cache-Control'), 'public, max-age=300');

  const body = await res.json();
  assert.equal(body.schemaVersion, 1);
  assert.equal(body.ios.mode, 'soft');
  assert.equal(body.ios.snoozeHours, 12);
  assert.equal(body.ios.latestVersion, '2.0.0');
  assert.equal(body.ios.latestRuntime, '2.0.0-sdk58-1');
  assert.ok(body.ios.deprecatedRuntimes.includes('1.0.0'));
  assert.ok(body.ios.deprecatedRuntimes.includes('1.1.0'));
  assert.ok(body.ios.deprecatedRuntimes.includes('2.0.0-release-5'));
  assert.equal(body.android.mode, 'none');

  // Doctrinal & privacy checks on policy payload
  const serialized = JSON.stringify(body).toLowerCase();
  assert.ok(!/\bcross\b/.test(serialized), 'Policy payload must not contain cross references');
  for (const lang of ['es', 'en']) {
    for (const item of body.ios.copy[lang].highlights) {
      assert.ok(!/cross/i.test(item.iosIcon), `Icon ${item.iosIcon} must be cross-free`);
      assert.ok(!/cross/i.test(item.androidIcon), `Icon ${item.androidIcon} must be cross-free`);
    }
  }
  assert.ok(!serialized.includes('isaac'), 'Policy payload must not contain admin personal name');

  // Authenticated requests and hostile web origins still respect security headers
  const authed = await worker.fetch(
    new Request('https://example.test/app/version', {
      method: 'GET',
      headers: { Authorization: 'Bearer ' + 'a'.repeat(64) },
    }),
    env,
  );
  assert.equal(authed.status, 200);
  assert.equal(authed.headers.get('Cache-Control'), 'no-store');

  const hostile = await worker.fetch(
    new Request('https://example.test/app/version', {
      method: 'GET',
      headers: { Origin: 'https://evil.example' },
    }),
    env,
  );
  assert.equal(hostile.status, 403);
});

test('compareSemver orders versions safely across edge cases', () => {
  const { compareSemver } = compileAppVersionCheck().exports;
  assert.equal(compareSemver('1.0.0', '2.0.0'), -1);
  assert.equal(compareSemver('1.1.0', '2.0.0'), -1);
  assert.equal(compareSemver('2.0.0', '2.0.0'), 0);
  assert.equal(compareSemver('2.0.1', '2.0.0'), 1);
  assert.equal(compareSemver('2.1.0', '2.0.9'), 1);
  assert.equal(compareSemver('v2.0.0-sdk58-1', '2.0.0'), 0);
});

test('evaluateUpdatePolicy targets 1.0.0, 1.1.0, and legacy SDK 54 2.0.0 while leaving live 2.0.0-sdk58-1 untouched', async () => {
  const { APP_VERSION_POLICY } = await appVersionMod;
  const { evaluateUpdatePolicy } = compileAppVersionCheck().exports;

  // Legacy store releases prompt softly on iOS
  for (const client of [
    { appVersion: '1.0.0', runtimeVersion: '1.0.0' },
    { appVersion: '1.1.0', runtimeVersion: '1.1.0' },
    { appVersion: '2.0.0', runtimeVersion: '2.0.0-release-5' },
  ]) {
    const res = evaluateUpdatePolicy(APP_VERSION_POLICY.ios, client);
    assert.ok(res, `Expected prompt for ${JSON.stringify(client)}`);
    assert.equal(res.action, 'soft');
    assert.equal(res.latestVersion, '2.0.0');
    assert.equal(res.storeUrl, 'itms-apps://apps.apple.com/app/id6794435414');
  }

  // Live SDK 58 2.0.0 Build #49 is up to date -> no prompt
  assert.equal(
    evaluateUpdatePolicy(APP_VERSION_POLICY.ios, {
      appVersion: '2.0.0',
      runtimeVersion: '2.0.0-sdk58-1',
    }),
    null,
  );

  // Android policy is explicitly disabled (`mode: "none"`)
  for (const client of [
    { appVersion: '1.0.0', runtimeVersion: '1.0.0' },
    { appVersion: '1.1.0', runtimeVersion: '1.1.0' },
    { appVersion: '2.0.0', runtimeVersion: '2.0.0-sdk58-1' },
  ]) {
    assert.equal(evaluateUpdatePolicy(APP_VERSION_POLICY.android, client), null);
  }

  // Future release (e.g. 2.1.0) automatically prompts live 2.0.0-sdk58-1 users
  const futurePolicy = {
    ...APP_VERSION_POLICY.ios,
    latestVersion: '2.1.0',
    latestRuntime: '2.1.0-sdk58-1',
  };
  const futureEval = evaluateUpdatePolicy(futurePolicy, {
    appVersion: '2.0.0',
    runtimeVersion: '2.0.0-sdk58-1',
  });
  assert.ok(futureEval);
  assert.equal(futureEval.action, 'soft');
  assert.equal(futureEval.latestVersion, '2.1.0');
});

test('force mode, forceRuntimes, snooze reset on new targetKey, and safe URL fallbacks', async () => {
  const {
    evaluateUpdatePolicy,
    shouldAutoPresentUpdate,
    openAppStoreUpdate,
    normalizeHighlights,
    DEFAULT_IOS_STORE_URL,
  } = compileAppVersionCheck({ failPrimaryScheme: true }).exports;

  const forceRuntimeEval = evaluateUpdatePolicy(
    {
      mode: 'soft',
      latestVersion: '2.0.0',
      latestRuntime: '2.0.0-sdk58-1',
      forceRuntimes: ['1.0.0'],
      storeUrl: 'javascript:alert(1)',
    },
    { appVersion: '1.0.0', runtimeVersion: '1.0.0' },
  );
  assert.equal(forceRuntimeEval.action, 'force');
  assert.equal(forceRuntimeEval.storeUrl, DEFAULT_IOS_STORE_URL);

  const softEval = evaluateUpdatePolicy(
    {
      mode: 'soft',
      latestVersion: '2.0.0',
      latestRuntime: '2.0.0-sdk58-1',
      deprecatedRuntimes: ['1.1.0'],
      snoozeHours: 48,
    },
    { appVersion: '1.1.0', runtimeVersion: '1.1.0' },
  );
  const now = 1_700_000_000_000;
  assert.equal(shouldAutoPresentUpdate(softEval, null, now), true);
  assert.equal(
    shouldAutoPresentUpdate(
      softEval,
      { targetKey: softEval.targetKey, snoozedUntil: now + 10_000 },
      now,
    ),
    false,
  );
  // Expired snooze re-shows prompt
  assert.equal(
    shouldAutoPresentUpdate(
      softEval,
      { targetKey: softEval.targetKey, snoozedUntil: now - 1 },
      now,
    ),
    true,
  );
  // Shortening server snoozeHours (e.g. 48h -> 12h) retroactively unlocks a saved snooze when snoozedAt is stored
  const shortSnoozeEval = { ...softEval, snoozeHours: 12 };
  const fourteenHoursAgo = now - 14 * 60 * 60 * 1000;
  assert.equal(
    shouldAutoPresentUpdate(
      shortSnoozeEval,
      {
        targetKey: softEval.targetKey,
        snoozedAt: fourteenHoursAgo,
        snoozedUntil: fourteenHoursAgo + 48 * 60 * 60 * 1000,
      },
      now,
    ),
    true,
  );
  // Newer targetKey immediately breaks an older snooze
  assert.equal(
    shouldAutoPresentUpdate(
      softEval,
      { targetKey: '1.9.0|1.9.0-old', snoozedUntil: now + 999_999 },
      now,
    ),
    true,
  );
  // Force always presents regardless of snooze
  assert.equal(
    shouldAutoPresentUpdate(
      forceRuntimeEval,
      { targetKey: forceRuntimeEval.targetKey, snoozedUntil: now + 999_999 },
      now,
    ),
    true,
  );

  // Store URL scheme failure falls back to HTTPS App Store URL
  const { exports: modWithFallback, openedUrls } = compileAppVersionCheck({
    failPrimaryScheme: true,
  });
  const ok = await modWithFallback.openAppStoreUpdate(
    'itms-apps://apps.apple.com/app/id6794435414',
    'https://apps.apple.com/app/id6794435414',
  );
  assert.equal(ok, true);
  assert.deepEqual(openedUrls, [
    'itms-apps://apps.apple.com/app/id6794435414',
    'https://apps.apple.com/app/id6794435414',
  ]);

  // Highlights normalizer supports both plain strings and structured objects
  const highlights = normalizeHighlights([
    'Plain bullet',
    { id: 'w', iosIcon: 'sparkles', androidIcon: 'auto-awesome', title: 'Rich', body: 'Detail' },
  ]);
  assert.equal(highlights.length, 2);
  assert.equal(highlights[0].title, 'Plain bullet');
  assert.equal(highlights[1].iosIcon, 'sparkles');
});
