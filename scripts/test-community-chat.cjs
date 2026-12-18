'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require(path.join(__dirname, '..', 'himnario', 'node_modules', 'typescript'));

function loadTsModule(relPath, extraRequires = {}) {
  const fullPath = path.join(__dirname, '..', relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: fullPath,
  });
  const mod = { exports: {} };
  const sandbox = {
    module: mod,
    exports: mod.exports,
    require: (id) => {
      if (id in extraRequires) return extraRequires[id];
      throw new Error(`Unexpected runtime require in pure module: ${id}`);
    },
  };
  vm.runInNewContext(outputText, sandbox, { filename: fullPath });
  return mod.exports;
}

const hymnRanking = loadTsModule('himnario/utils/hymnRanking.ts');
const communityChat = loadTsModule('himnario/utils/communityChat.ts', {
  './hymnRanking': hymnRanking,
});
const communityRules = require(path.join(__dirname, '..', 'himnario', 'data', 'communityRules.js'));

test('all chat channel IDs match live Worker /verses/:verseId validation regex', () => {
  const workerValidIdRe = /^[a-z0-9-]{3,40}$/;
  const chatChannels = communityChat.COMMUNITY_CHANNELS.filter((c) => c.isChatChannel);
  assert.equal(chatChannels.length, 4);
  for (const ch of chatChannels) {
    assert.match(ch.id, workerValidIdRe);
    assert.ok(ch.id.startsWith('church-'), `Expected church- prefix on ${ch.id}`);
    assert.equal(communityChat.isChatChannelId(ch.id), true);
    assert.equal(communityChat.isCommunityTabKey(ch.id), true);
  }
  assert.equal(communityChat.isChatChannelId('popular'), false);
  assert.equal(communityChat.isCommunityTabKey('popular'), true);
  assert.equal(communityChat.isCommunityTabKey('invalid-tab'), false);
});

test('rankPopularHymns safely ranks raw hymn objects without crashing on Populares tab', () => {
  const rawHymns = [
    { id: '1', number: '1', title: 'He Aquí Que Tú Eres Hermoso' },
    { id: '315 A', number: '315 A', title: 'Canto de Gratitud' },
    { id: '364', number: '364', title: 'Firme Estaré' },
    { id: 'E12', number: 'E12', title: 'Alabad a Jehová' },
    null,
    {},
  ];
  const likes = {
    '364': 14,
    '315-a': 14,
    'e12': 27,
    '1': 3,
  };

  const ranked = communityChat.rankPopularHymns(rawHymns, likes, 3);
  assert.equal(ranked.length, 3);
  assert.equal(ranked[0].hymn.id, 'E12');
  assert.equal(ranked[0].slug, 'e12');
  assert.equal(ranked[0].likes, 27);
  // Ties preserve incoming hymnal order (315 A came before 364)
  assert.equal(ranked[1].hymn.id, '315 A');
  assert.equal(ranked[1].slug, '315-a');
  assert.equal(ranked[2].hymn.id, '364');

  // Empty / null inputs never throw
  assert.equal(communityChat.rankPopularHymns([], likes, 10).length, 0);
  assert.equal(communityChat.rankPopularHymns(rawHymns, null, 10).length, 0);
});

test('hymn tag prefix round-trips cleanly and passes Worker normalizeComment rules', () => {
  const hymnPost = communityChat.formatBodyWithHymnTag('364', 'Este himno me fortaleció hoy.');
  assert.equal(hymnPost, '[Himno #364] Este himno me fortaleció hoy.');
  assert.equal(communityRules.normalizeComment(hymnPost), hymnPost);

  const parsedHymn = communityChat.parseHymnTagFromBody(hymnPost);
  assert.equal(parsedHymn.hymnId, '364');
  assert.equal(parsedHymn.cleanBody, 'Este himno me fortaleció hoy.');

  const chorusPost = communityChat.formatBodyWithHymnTag('e12', 'Qué bendición.');
  assert.equal(chorusPost, '[Coro E12] Qué bendición.');
  assert.equal(communityRules.normalizeComment(chorusPost), chorusPost);

  const parsedChorus = communityChat.parseHymnTagFromBody(chorusPost);
  assert.equal(parsedChorus.hymnId, 'E12');
  assert.equal(parsedChorus.cleanBody, 'Qué bendición.');

  const splitVariant = communityChat.parseHymnTagFromBody('[Hymn #315 a] Praise the Lord');
  assert.equal(splitVariant.hymnId, '315 A');
  assert.equal(splitVariant.cleanBody, 'Praise the Lord');
});

test('formatShortRelativeTime handles normal and malformed timestamps safely', () => {
  const now = 1_760_000_000_000;
  assert.equal(communityChat.formatShortRelativeTime(now - 10_000, true, now), 'ahora');
  assert.equal(communityChat.formatShortRelativeTime(now - 10_000, false, now), 'now');
  assert.equal(communityChat.formatShortRelativeTime(now - 20 * 60_000, true, now), '20m');
  assert.equal(communityChat.formatShortRelativeTime(now - 3 * 3600_000, false, now), '3h');
  assert.equal(communityChat.formatShortRelativeTime(now - 2 * 86400_000, true, now), '2d');
  assert.equal(communityChat.formatShortRelativeTime(Number.NaN, true, now), '');
  assert.equal(communityChat.formatShortRelativeTime(0, false, now), '');
});

test('Community Chat screens use crash-free ranking, editorial SVGs, and aligned Customize preview', () => {
  const screenSrc = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/app/community-chat.tsx'),
    'utf8',
  );
  const cardSrc = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/components/CommunityChatShowcaseCard.tsx'),
    'utf8',
  );
  const svgSrc = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/components/CommunityChannelArtwork.tsx'),
    'utf8',
  );
  const customizeSrc = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/components/CustomizeReadingSheet.tsx'),
    'utf8',
  );

  // Regression guard: never pass raw hymns directly to rankByLikes
  assert.doesNotMatch(screenSrc, /rankByLikes\s*\(\s*ALL_RAW_HYMNS/);
  assert.doesNotMatch(cardSrc, /rankByLikes\s*\(\s*ALL_RAW_HYMNS/);
  assert.match(screenSrc, /rankPopularHymns\(/);
  assert.match(cardSrc, /rankPopularHymns\(/);

  // Editorial SVG artwork replaces AI gradient circles / pastel boxes
  assert.doesNotMatch(screenSrc, /expo-linear-gradient/);
  assert.doesNotMatch(cardSrc, /expo-linear-gradient/);
  assert.match(screenSrc, /CommunityChannelArtwork/);
  assert.match(cardSrc, /CommunityChannelArtwork/);

  // Unique SVG gradient IDs via React useId()
  assert.match(svgSrc, /useId\(/);

  // CustomizeReadingSheet preview aligns centered chorus to match app/hymn/[id].tsx
  assert.match(
    customizeSrc,
    /isCoroCentered\s*\|\|\s*stanzaTextAlign\s*===\s*'center'\s*\?\s*'center'\s*:\s*'flex-start'/,
  );
  assert.match(customizeSrc, /t\.readerChorusWord\.toUpperCase\(\)/);
});
