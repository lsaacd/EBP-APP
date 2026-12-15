const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('../himnario/node_modules/typescript');

function loadTsModule(relPath) {
  const fullPath = path.join(__dirname, '..', relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('exports', 'require', 'module', out);
  fn(mod.exports, require, mod);
  return mod.exports;
}

const recent = loadTsModule('himnario/utils/recentSearches.ts');

test('parseStoredRecentSearches migrates legacy string arrays cleanly', () => {
  const parsed = recent.parseStoredRecentSearches(
    JSON.stringify(['363', '  Vida Pere  ', '', '363', 'Un manan']),
  );
  assert.deepEqual(parsed, [
    { type: 'query', term: '363' },
    { type: 'query', term: 'Vida Pere' },
    { type: 'query', term: 'Un manan' },
  ]);
  assert.deepEqual(recent.parseStoredRecentSearches('not-json'), []);
  assert.deepEqual(recent.parseStoredRecentSearches(null), []);
});

test('recordRecentHymnEntry stores structured hymns, deduplicates, and drops raw number queries', () => {
  const initial = recent.parseStoredRecentSearches(JSON.stringify(['363', 'adoracion']));
  const after1 = recent.recordRecentHymnEntry(initial, {
    id: '363',
    number: 363,
    title: 'Vida Peregrina',
  });
  assert.deepEqual(after1, [
    { type: 'hymn', id: '363', number: '363', title: 'Vida Peregrina', isChorus: false },
    { type: 'query', term: 'adoracion' },
  ]);

  const afterChorus = recent.recordRecentHymnEntry(after1, {
    id: 'E12',
    number: 12,
    title: 'Alabad a Jehová',
  });
  assert.equal(afterChorus[0].type, 'hymn');
  assert.equal(afterChorus[0].isChorus, true);
  assert.equal(afterChorus[0].id, 'E12');

  // Re-opening hymn 363 promotes it to the top without duplicating
  const promoted = recent.recordRecentHymnEntry(afterChorus, {
    id: '363',
    number: 363,
    title: 'Vida Peregrina',
  });
  assert.equal(promoted.length, 3);
  assert.equal(promoted[0].id, '363');
});

test('recordRecentQueryEntry and removeRecentSearchEntry cap at 6 and remove by key', () => {
  let list = [];
  for (let i = 1; i <= 8; i += 1) {
    list = recent.recordRecentQueryEntry(list, `term ${i}`);
  }
  assert.equal(list.length, recent.MAX_RECENT_SEARCHES);
  assert.equal(list[0].term, 'term 8');
  assert.equal(list[5].term, 'term 3');

  const keyToDrop = recent.getRecentSearchKey(list[0]);
  const afterRemove = recent.removeRecentSearchEntry(list, keyToDrop);
  assert.equal(afterRemove.length, 5);
  assert.equal(afterRemove[0].term, 'term 7');
});

test('Índice long-press crash safeguards remain intact across HymnRowLink, hymns.tsx, and hymn/[id].tsx', () => {
  const rowLink = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/components/HymnRowLink.tsx'),
    'utf8',
  );
  const rowLinkCode = rowLink.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(
    rowLinkCode,
    /<Link\.Preview\b/,
    'Omit <Link.Preview> to prevent expo-router UIViewControllerHierarchyInconsistency on repeat long-press',
  );
  assert.match(rowLink, /<Link\.Trigger>/);
  assert.match(rowLink, /<Link\.Menu\b/);
  assert.doesNotMatch(rowLink, /useState\(false\)/, 'Avoid mid-long-press React state updates on trigger');

  const hymnsScreen = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/app/(tabs)/hymns.tsx'),
    'utf8',
  );
  assert.match(hymnsScreen, /const IndiceHymnRow = React\.memo/);
  assert.match(hymnsScreen, /windowSize=\{3\}/);
  assert.match(hymnsScreen, /const entry = indexLayouts\[index\]/);

  const hymnDetail = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/app/hymn/[id].tsx'),
    'utf8',
  );
  assert.match(hymnDetail, /if \(isPreview\)\s*\{\s*return <HymnPeekPreview/);
  assert.match(hymnDetail, /useHymnCommunity\(isFocused && !isPreview \? String\(id\) : undefined\)/);
});
