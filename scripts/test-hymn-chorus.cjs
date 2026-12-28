#!/usr/bin/env node
/**
 * Parity & Regression Test Suite for `hymnChorus.ts` (mobile) and
 * `docs/js/customize-reading.js` (desktop web) across all 761 ES + 761 EN hymns.
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ts = require(path.join(__dirname, '..', 'himnario', 'node_modules', 'typescript'));

const ROOT = path.join(__dirname, '..');

function loadTsModule(relPath) {
  const absPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(absPath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
    fileName: absPath,
  });
  const mod = { exports: {} };
  const localRequire = (spec) => {
    if (spec.startsWith('.')) {
      const resolved = path.resolve(path.dirname(absPath), spec);
      for (const candidate of [resolved, `${resolved}.ts`, `${resolved}.js`]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          if (candidate.endsWith('.ts')) {
            return loadTsModule(path.relative(ROOT, candidate));
          }
          return require(candidate);
        }
      }
    }
    return require(spec);
  };
  const fn = new Function('exports', 'require', 'module', '__filename', '__dirname', transpiled.outputText);
  fn(mod.exports, localRequire, mod, absPath, path.dirname(absPath));
  return mod.exports;
}

function loadWebCustomizeReading() {
  const src = fs.readFileSync(path.join(ROOT, 'docs', 'js', 'customize-reading.js'), 'utf8');
  const win = {
    addEventListener: () => {},
    innerWidth: 1280,
    matchMedia: () => ({ matches: false }),
  };
  const ctx = {
    window: win,
    document: {
      documentElement: { lang: 'es' },
      body: { classList: { contains: () => false } },
    },
    localStorage: { getItem: () => null, setItem: () => {} },
    console,
    Object,
    String,
    Number,
    Boolean,
    Array,
    Math,
    RegExp,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
  };
  vm.runInNewContext(src, ctx, { filename: 'customize-reading.js' });
  return win.EBPCustomizeReading;
}

function loadAllEnglishHymns() {
  const enSrc = fs.readFileSync(path.join(ROOT, 'himnario', 'data', 'alabanzasEnglish.ts'), 'utf8');
  const startIdx = enSrc.indexOf('export const ALABANZAS_ENGLISH');
  const braceIdx = enSrc.indexOf('{', startIdx);
  const endIdx = enSrc.indexOf('\n};', braceIdx) + 2;
  return JSON.parse(enSrc.slice(braceIdx, endIdx));
}

const mobileChorus = loadTsModule('himnario/utils/hymnChorus.ts');
const feedbackComposer = loadTsModule('himnario/utils/feedbackComposer.ts');
const webCR = loadWebCustomizeReading();
const esData = require(path.join(ROOT, 'himnario', 'data', 'alabanzasPaginas.js'));
const allEs = [...(esData.hymnsData || []), ...(esData.estribillosData || [])];
const enById = loadAllEnglishHymns();

const esById = new Map(allEs.map((h) => [String(h.id), h]));

// ── Test 1: All 10 multi-chorus hymns parse BOTH choruses cleanly in ES & EN ─
const MULTI_CHORUS_EXPECTED = {
  '104': { es: ['1° CORO', '2° CORO'], en: ['1ST CHORUS', '2ND CHORUS'], verses: 3 },
  '174': { es: ['CORO', '2° CORO'], en: ['CHORUS', '2ND CHORUS'], verses: 4 },
  '178': { es: ['CORO', '2° CORO'], en: ['CHORUS', '2ND CHORUS'], verses: 3 },
  '182': { es: ['CORO', '2° CORO'], en: ['CHORUS', '2ND CHORUS'], verses: 3 },
  '185': { es: ['CORO', '2° CORO'], en: ['CHORUS', '2ND CHORUS'], verses: 3 },
  '439': { es: ['CORO', '2° CORO'], en: ['CHORUS', '2ND CHORUS'], verses: 2 },
  '450': { es: ['CORO', '2° CORO'], en: ['CHORUS', '2ND CHORUS'], verses: 3 },
  '546': { es: ['CORO', '2° CORO'], en: ['CHORUS', '2ND CHORUS'], verses: 4 },
  '552': { es: ['CORO', '2° CORO'], en: ['CHORUS', '2ND CHORUS'], verses: 3 },
  '608': { es: ['1° CORO', '2° CORO'], en: ['1ST CHORUS', '2ND CHORUS'], verses: 3 },
};

for (const [id, exp] of Object.entries(MULTI_CHORUS_EXPECTED)) {
  const esStanzas = mobileChorus.parseHymnStanzas(esById.get(id).lyrics, 'es');
  const enStanzas = mobileChorus.parseHymnStanzas(enById[id].lyrics, 'en');

  const esCoros = esStanzas.filter((s) => s.isCoro);
  const enCoros = enStanzas.filter((s) => s.isCoro);
  assert.deepStrictEqual(
    esCoros.map((s) => s.coroLabel),
    exp.es,
    `ES #${id} chorus labels mismatch`,
  );
  assert.deepStrictEqual(
    enCoros.map((s) => s.coroLabel),
    exp.en,
    `EN #${id} chorus labels mismatch`,
  );
  assert.strictEqual(
    esStanzas.filter((s) => !s.isCoro).length,
    exp.verses,
    `ES #${id} verse count mismatch`,
  );
  assert.strictEqual(
    enStanzas.filter((s) => !s.isCoro).length,
    exp.verses,
    `EN #${id} verse count mismatch`,
  );
  assert.strictEqual(esCoros[1].coroOrdinal, 2, `ES #${id} 2nd chorus ordinal should be 2`);
  assert.strictEqual(enCoros[1].coroOrdinal, 2, `EN #${id} 2nd chorus ordinal should be 2`);
  assert.ok(!/^[:(]/.test(esCoros[1].text), `ES #${id} 2nd chorus body leaked header punctuation: ${esCoros[1].text}`);
  assert.ok(!/^[:(]/.test(enCoros[1].text), `EN #${id} 2nd chorus body leaked header punctuation: ${enCoros[1].text}`);
}
console.log('PASS 1/5: All 10 multi-chorus hymns (ES & EN) format cleanly as 2° CORO / 2ND CHORUS');

// ── Test 2: Word-boundary safety (#217 "Coronados...") & no-space/no-colon ──
const st217 = mobileChorus.parseHymnStanzas(esById.get('217').lyrics, 'es');
assert.strictEqual(st217.filter((s) => s.isCoro).length, 1, 'ES #217 should have exactly 1 chorus');
const verse3_217 = st217.find((s) => !s.isCoro && s.verseNum === 3);
assert.ok(verse3_217 && verse3_217.text.startsWith('Coronados serán'), 'ES #217 Estrofa 3 must preserve "Coronados"');

const st99 = mobileChorus.parseHymnStanzas(esById.get('99').lyrics, 'es');
assert.strictEqual(st99[1].isCoro, true);
assert.ok(st99[1].text.startsWith('¡Oh ciudad!'), 'ES #99 CORO:¡Oh ciudad! must strip CORO:');

for (const id of ['33', '85', '88', '97', '101']) {
  const st = mobileChorus.parseHymnStanzas(esById.get(id).lyrics, 'es');
  assert.ok(st.some((s) => s.isCoro && s.coroLabel === 'CORO'), `ES #${id} no-colon CORO must parse`);
}
console.log('PASS 2/5: Word-boundary safety (#217 Coronados) & no-space/no-colon CORO headers verified');

// ── Test 3: 100% parity between Mobile TS and Desktop Web JS across 1,522 hymns ──
let checked = 0;
for (const h of allEs) {
  const id = String(h.id);
  const mEs = mobileChorus.parseHymnStanzas(h.lyrics, 'es');
  const wEs = webCR.parseHymnStanzas(h.lyrics, 'es');
  assert.strictEqual(mEs.length, wEs.length, `ES #${id} stanza count parity`);
  for (let i = 0; i < mEs.length; i++) {
    assert.strictEqual(mEs[i].isCoro, wEs[i].chorus, `ES #${id} block ${i} isCoro parity`);
    assert.strictEqual(
      mEs[i].isCoro ? mEs[i].coroLabel : String(mEs[i].verseNum),
      wEs[i].label,
      `ES #${id} block ${i} label parity`,
    );
    assert.strictEqual(mEs[i].text, wEs[i].text, `ES #${id} block ${i} text parity`);
    assert.ok(mEs[i].text.length > 0, `ES #${id} block ${i} non-empty`);
  }
  checked++;

  const en = enById[id];
  if (en) {
    const mEn = mobileChorus.parseHymnStanzas(en.lyrics, 'en');
    const wEn = webCR.parseHymnStanzas(en.lyrics, 'en');
    assert.strictEqual(mEn.length, wEn.length, `EN #${id} stanza count parity`);
    for (let i = 0; i < mEn.length; i++) {
      assert.strictEqual(mEn[i].isCoro, wEn[i].chorus, `EN #${id} block ${i} isCoro parity`);
      assert.strictEqual(
        mEn[i].isCoro ? mEn[i].coroLabel : String(mEn[i].verseNum),
        wEn[i].label,
        `EN #${id} block ${i} label parity`,
      );
      assert.strictEqual(mEn[i].text, wEn[i].text, `EN #${id} block ${i} text parity`);
      assert.ok(mEn[i].text.length > 0, `EN #${id} block ${i} non-empty`);
    }
    checked++;
  }
}
assert.strictEqual(checked, 1522, `Expected 1522 hymn versions checked, got ${checked}`);
console.log(`PASS 3/5: 100% mobile ↔ desktop parity verified across all ${checked} hymn versions`);

// ── Test 4: Feedback composer section tags & Projector chip helpers ─────────
const tags178Es = feedbackComposer.extractHymnSectionTags(esById.get('178').lyrics, 'es');
assert.deepStrictEqual(tags178Es, ['Título', 'Estrofa 1', 'Coro', 'Estrofa 2', 'Estrofa 3', '2° Coro']);
const tags178En = feedbackComposer.extractHymnSectionTags(enById['178'].lyrics, 'en');
assert.deepStrictEqual(tags178En, ['Title', 'Verse 1', 'Chorus', 'Verse 2', 'Verse 3', '2nd Chorus']);
assert.strictEqual(mobileChorus.formatChorusChipLabel(null), 'C');
assert.strictEqual(mobileChorus.formatChorusChipLabel(1), 'C1');
assert.strictEqual(mobileChorus.formatChorusChipLabel(2), 'C2');
console.log('PASS 4/5: Feedback section tags and Projector C/C1/C2 chip helpers verified');

// ── Test 5: Generated static HTML pages for #178, #450, #217 ────────────────
const body178 = fs.readFileSync(path.join(ROOT, 'docs', 'hymn', '178', 'index.html'), 'utf8').split('<body>')[1] || '';
assert.ok(body178.includes('<div class="hymn-share-stanza is-chorus">\n        <div class="hymn-share-stanza-lbl">2° CORO</div>'), 'Static #178 missing formatted 2° CORO stanza');
assert.ok(!body178.includes('2º CORO:'), 'Static #178 visible body still contains raw 2º CORO:');
const body450 = fs.readFileSync(path.join(ROOT, 'docs', 'hymn', '450', 'index.html'), 'utf8').split('<body>')[1] || '';
assert.ok(body450.includes('<div class="hymn-share-stanza is-chorus">\n        <div class="hymn-share-stanza-lbl">2° CORO</div>'), 'Static #450 missing formatted 2° CORO stanza');
assert.ok(!body450.includes('(2):'), 'Static #450 visible body leaked (2):');
const body217 = fs.readFileSync(path.join(ROOT, 'docs', 'hymn', '217', 'index.html'), 'utf8').split('<body>')[1] || '';
assert.ok(body217.includes('Coronados serán los fieles'), 'Static #217 must preserve "Coronados"');
console.log('PASS 5/5: Generated static SEO HTML pages (#178, #450, #217) verified');
