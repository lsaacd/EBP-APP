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

const communityChat = loadTsModule('himnario/utils/communityChat.ts');
const communityRules = require(path.join(__dirname, '..', 'himnario', 'data', 'communityRules.js'));

function readRepo(relPath) {
  return fs.readFileSync(path.join(__dirname, '..', relPath), 'utf8');
}

test('exactly 3 focused chat channels match live Worker /verses/:verseId regex and handle legacy deep links', () => {
  const workerValidIdRe = /^[a-z0-9-]{3,40}$/;
  const ids = Array.from(communityChat.COMMUNITY_CHANNELS, (c) => c.id);
  assert.deepEqual(ids, ['church-testimonios', 'church-himnos', 'church-oracion']);

  for (const ch of communityChat.COMMUNITY_CHANNELS) {
    assert.match(ch.id, workerValidIdRe);
    assert.equal(ch.isChatChannel, true);
    assert.equal(communityChat.isChatChannelId(ch.id), true);
    assert.equal(communityChat.isCommunityTabKey(ch.id), true);
  }

  assert.equal(communityChat.isChatChannelId('church-gratitud'), false);
  assert.equal(communityChat.isChatChannelId('popular'), false);
  assert.equal(communityChat.resolveCommunityChannelId('church-gratitud'), 'church-testimonios');
  assert.equal(communityChat.resolveCommunityChannelId('church-oracion'), 'church-oracion');
  assert.equal(communityChat.resolveCommunityChannelId(undefined), 'church-testimonios');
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

test('Shared Playlists are retired across stores and screens', () => {
  const friendsStoreSrc = readRepo('himnario/utils/friendsStore.ts');
  const playlistDetailSrc = readRepo('himnario/components/screens/PlaylistDetailScreen.tsx');
  const friendsIosSrc = readRepo('himnario/components/screens/FriendsScreen.ios.tsx');
  const friendsPanelSrc = readRepo('himnario/components/FriendsPanel.tsx');
  const memberSrc = readRepo('himnario/app/member/[id].tsx');

  assert.doesNotMatch(friendsStoreSrc, /\/playlists\/shared/);
  assert.doesNotMatch(friendsStoreSrc, /sendPlaylist/);
  assert.doesNotMatch(playlistDetailSrc, /sendPlaylist|friendsSharePlaylist/);
  assert.doesNotMatch(friendsIosSrc, /sharedPlaylists|friendsSharedPlaylists/);
  assert.doesNotMatch(friendsPanelSrc, /sharedPlaylists|friendsSharedPlaylists/);
  assert.doesNotMatch(memberSrc, /sendPlaylist|profileSharePlaylist/);
});

test('3-channel Comunidad, Hymn bridge, Amistades QR/search, and Iglesia self-preview are wired cleanly', () => {
  const chatSrc = readRepo('himnario/app/community-chat.tsx');
  const cardSrc = readRepo('himnario/components/CommunityChatShowcaseCard.tsx');
  const svgSrc = readRepo('himnario/components/CommunityChannelArtwork.tsx');
  const hymnSrc = readRepo('himnario/app/hymn/[id].tsx');
  const playerSrc = readRepo('himnario/components/MusicPlayer.tsx');
  const hubSrc = readRepo('himnario/components/screens/CommunityHub.tsx');
  const memberSrc = readRepo('himnario/app/member/[id].tsx');
  const friendsIosSrc = readRepo('himnario/components/screens/FriendsScreen.ios.tsx');
  const friendsPanelSrc = readRepo('himnario/components/FriendsPanel.tsx');
  const qrSrc = readRepo('himnario/components/MyProfileQrModal.tsx');

  // 3-channel SVG illustrations + clean native chat chrome + hymnId pre-tag support
  assert.doesNotMatch(chatSrc, /expo-linear-gradient|useTopHymns|VerseDiscussionSheet/);
  assert.doesNotMatch(cardSrc, /expo-linear-gradient|useTopHymns/);
  assert.match(chatSrc, /CommunityChannelArtwork/);
  assert.match(chatSrc, /accessibilityRole="tablist"/);
  assert.match(chatSrc, /hymnId\?: string/);
  assert.match(cardSrc, /CommunityChannelArtwork/);
  assert.match(cardSrc, /accessibilityRole="tablist"/);
  assert.match(svgSrc, /useId\(/);

  // Per-hymn comments bridged to Comunidad -> Himnos (likes kept, empty sheet removed)
  assert.doesNotMatch(hymnSrc, /VerseDiscussionSheet/);
  assert.doesNotMatch(playerSrc, /VerseDiscussionSheet/);
  assert.match(hymnSrc, /channel: 'church-himnos'/);
  assert.match(hymnSrc, /readerCommentInCommunity/);
  assert.match(playerSrc, /channel: 'church-himnos'/);
  assert.match(playerSrc, /CommentIcon/);

  // Amistades 2 tabs + QR invite + congregation search
  assert.match(friendsIosSrc, /MyProfileQrModal/);
  assert.match(friendsIosSrc, /profileShareUrl/);
  assert.match(friendsIosSrc, /friendsSearchChurchPlaceholder/);
  assert.match(friendsPanelSrc, /MyProfileQrModal/);
  assert.match(friendsPanelSrc, /friendsSearchChurchPlaceholder/);
  assert.match(qrSrc, /buildQrPath/);

  // Iglesia clean Apple Maps card + unified Profile/Amistades card + native segmented self-preview
  assert.match(hubSrc, /openSelfPreview\('friend'\)/);
  assert.match(hubSrc, /t\.friendsTitle/);
  assert.match(hubSrc, /t\.notificationsTitle/);
  assert.doesNotMatch(hubSrc, /churchTabMapBadge|mapLiveDot|mapCountChip|mapOpenPill|profilePreviewSplitRow/);
  assert.match(memberSrc, /previewControlWrap/);
  assert.match(memberSrc, /profilePreviewAsFriend/);
  assert.match(memberSrc, /profilePreviewAsPublic/);
  assert.doesNotMatch(memberSrc, /selfPreviewBanner|profilePreviewEyebrow/);
});
