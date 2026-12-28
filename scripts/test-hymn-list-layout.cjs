'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require(path.join(__dirname, '..', 'himnario', 'node_modules', 'typescript'));

function loadTsModule(relPath) {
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
  new Function('module', 'exports', outputText)(mod, mod.exports);
  return mod.exports;
}

const layout = loadTsModule('himnario/utils/hymnListLayout.ts');

test('computeHymnRowHeight returns fixed uniform height scaled safely for Dynamic Type', () => {
  assert.equal(layout.computeHymnRowHeight(1), 76);
  assert.equal(layout.computeHymnRowHeight(0.85), 76);
  assert.equal(layout.computeHymnRowHeight(1.25), 95);
  assert.equal(layout.computeHymnRowHeight(3.5), 152);
});

test('getHymnListItemLayout returns exact O(1) FlatList geometry matching the fixed header + uniform rows', () => {
  const rowHeight = layout.computeHymnRowHeight(1);
  assert.deepEqual(layout.getHymnListItemLayout(0, rowHeight), {
    length: 76,
    offset: 64,
    index: 0,
  });
  assert.deepEqual(layout.getHymnListItemLayout(435, rowHeight), {
    length: 76,
    offset: 64 + 435 * 76,
    index: 435,
  });
});

test('computeScrubTarget produces exact deterministic offsets across all 637 hymns', () => {
  const rowHeight = layout.computeHymnRowHeight(1);
  const start = layout.computeScrubTarget({
    fraction: 0,
    itemCount: 637,
    rowHeight,
    headerHeight: layout.HYMN_LIST_HEADER_HEIGHT,
    viewportHeight: 620,
  });
  assert.equal(start.index, 0);
  assert.equal(start.offset, 0);

  const mid = layout.computeScrubTarget({
    fraction: 435 / 636,
    itemCount: 637,
    rowHeight,
    headerHeight: layout.HYMN_LIST_HEADER_HEIGHT,
    viewportHeight: 620,
  });
  assert.equal(mid.index, 435);
  assert.equal(mid.offset, 64 + 435 * rowHeight);

  const end = layout.computeScrubTarget({
    fraction: 1,
    itemCount: 637,
    rowHeight,
    headerHeight: layout.HYMN_LIST_HEADER_HEIGHT,
    viewportHeight: 620,
  });
  assert.equal(end.index, 636);
  assert.equal(end.offset, 64 + 637 * rowHeight - 620);
});

test('computeScrollProgress maps contentOffset.y accurately back to [0..1] fraction and exact top row index', () => {
  const rowHeight = 76;
  const headerHeight = layout.HYMN_LIST_HEADER_HEIGHT;
  const footerHeight = 320;
  const viewportHeight = 620;
  const totalWithFooter = headerHeight + 637 * rowHeight + footerHeight;

  const atTop = layout.computeScrollProgress({
    offsetY: 0,
    itemCount: 637,
    rowHeight,
    headerHeight,
    viewportHeight,
    measuredContentHeight: totalWithFooter,
  });
  assert.equal(atTop.fraction, 0);
  assert.equal(atTop.index, 0);

  const atHymn436 = layout.computeScrollProgress({
    offsetY: headerHeight + 435 * rowHeight,
    itemCount: 637,
    rowHeight,
    headerHeight,
    viewportHeight,
    measuredContentHeight: totalWithFooter,
  });
  assert.equal(atHymn436.index, 435);

  const atBottom = layout.computeScrollProgress({
    offsetY: totalWithFooter - viewportHeight,
    itemCount: 637,
    rowHeight,
    headerHeight,
    viewportHeight,
    measuredContentHeight: totalWithFooter,
  });
  assert.equal(atBottom.fraction, 1);
  assert.equal(atBottom.index, 636);
});

test('hymns.tsx wires native Swift UITableView on iOS with safe FlatList + getItemLayout fallback (no FlashList velocity blackout)', () => {
  const src = fs.readFileSync(
    path.join(__dirname, '..', 'himnario', 'app', '(tabs)', 'hymns.tsx'),
    'utf8',
  );
  assert.match(src, /const HymnListRow = React\.memo/);
  assert.match(src, /numberOfLines=\{1\}[\s\S]*?adjustsFontSizeToFit[\s\S]*?minimumFontScale=\{0\.81\}/);
  assert.match(src, /scrollFractionSV = useSharedValue\(0\)/);
  assert.match(src, /getItemLayout=\{getHymnItemLayout\}/);
  assert.match(src, /removeClippedSubviews=\{false\}/);
  assert.match(src, /isNativeHymnListAvailable\(\)/);
  assert.match(src, /<NativeHymnList\b/);
  assert.doesNotMatch(src, /<FlashList\b/);
  assert.doesNotMatch(src, /<View key=\{hymn\.id\}>/);
  assert.doesNotMatch(src, /const \[scrollFraction, setScrollFraction\]/);
});

test('native-hymn-list Swift module uses UITableView cell recycling, synchronous scrubber, lazy crash-safe UIMenu, and cross-free symbols', () => {
  const modDir = path.join(__dirname, '..', 'himnario', 'modules', 'native-hymn-list');
  const modSwift = fs.readFileSync(path.join(modDir, 'ios', 'NativeHymnListModule.swift'), 'utf8');
  const viewSwift = fs.readFileSync(path.join(modDir, 'ios', 'NativeHymnListView.swift'), 'utf8');
  const indexTs = fs.readFileSync(path.join(modDir, 'index.ts'), 'utf8');

  assert.match(modSwift, /Name\("NativeHymnList"\)/);
  assert.match(modSwift, /View\(NativeHymnListView\.self\)/);
  assert.match(modSwift, /Prop\("mode"\)/);
  assert.match(modSwift, /AsyncFunction\("scrollToTop"\)/);

  assert.match(viewSwift, /UITableView\(/);
  assert.match(viewSwift, /dequeueReusableCell\(withIdentifier:/);
  assert.match(viewSwift, /IndiceMainHeaderCell/);
  assert.match(viewSwift, /IndiceLetterHeaderCell/);
  assert.match(viewSwift, /IndiceHymnTableViewCell/);
  assert.match(viewSwift, /DottedLeaderView/);
  assert.match(viewSwift, /handleAlphabetScrub/);
  assert.match(viewSwift, /alphabetCurrentPillContainer/);
  assert.match(viewSwift, /syncCurrentIndexLetter/);
  assert.match(viewSwift, /contextMenuConfigurationForRowAt/);
  assert.match(viewSwift, /previewProvider:\s*nil/);
  assert.match(viewSwift, /tableView\.setContentOffset\(CGPoint\(x:\s*0,\s*y:\s*targetY\),\s*animated:\s*false\)/);
  assert.doesNotMatch(viewSwift, /systemName:\s*"[^"]*cross[^"]*"/i);

  assert.match(indexTs, /requireOptionalNativeModule\('NativeHymnList'\)/);
  assert.match(indexTs, /requireNativeView<NativeHymnListInternalProps>\('NativeHymnList',\s*'NativeHymnListView'\)/);

  const hymnsSrc = fs.readFileSync(
    path.join(__dirname, '..', 'himnario', 'app', '(tabs)', 'hymns.tsx'),
    'utf8',
  );
  assert.match(hymnsSrc, /mode="index"/);
  assert.match(hymnsSrc, /nativeIndiceListRef/);
});

test('airplay-route-picker Swift module wraps AVRoutePickerView (audio-first) and integrates safely in MusicPlayer', () => {
  const modDir = path.join(__dirname, '..', 'himnario', 'modules', 'airplay-route-picker');
  const viewSwift = fs.readFileSync(path.join(modDir, 'ios', 'AirplayRoutePickerView.swift'), 'utf8');
  const podspec = fs.readFileSync(path.join(modDir, 'ios', 'AirplayRoutePicker.podspec'), 'utf8');
  const indexTs = fs.readFileSync(path.join(modDir, 'index.ts'), 'utf8');
  const playerSrc = fs.readFileSync(
    path.join(__dirname, '..', 'himnario', 'components', 'MusicPlayer.tsx'),
    'utf8',
  );

  assert.match(podspec, /AVKit/);
  assert.match(viewSwift, /AVRoutePickerView/);
  assert.match(viewSwift, /prioritizesVideoDevices\s*=\s*false/);
  assert.match(indexTs, /requireOptionalNativeModule\('AirplayRoutePicker'\)/);
  assert.match(playerSrc, /isAirplayRoutePickerAvailable\(\)/);
  assert.match(playerSrc, /<AirplayRoutePicker\b/);
});

test('home-quick-actions Swift module hooks AppDelegate cold & warm launch, stays cross-free, and coordinates with splash handoff', () => {
  const modDir = path.join(__dirname, '..', 'himnario', 'modules', 'home-quick-actions');
  const appDelegateSwift = fs.readFileSync(
    path.join(modDir, 'ios', 'HomeQuickActionsAppDelegate.swift'),
    'utf8',
  );
  const modSwift = fs.readFileSync(path.join(modDir, 'ios', 'HomeQuickActionsModule.swift'), 'utf8');
  const cfg = JSON.parse(fs.readFileSync(path.join(modDir, 'expo-module.config.json'), 'utf8'));
  const handlerSrc = fs.readFileSync(
    path.join(__dirname, '..', 'himnario', 'components', 'AppIntentHandler.tsx'),
    'utf8',
  );
  const indexSrc = fs.readFileSync(
    path.join(__dirname, '..', 'himnario', 'app', 'index.tsx'),
    'utf8',
  );

  assert.ok(cfg.apple.appDelegateSubscribers.includes('HomeQuickActionsAppDelegate'));
  assert.match(appDelegateSwift, /didFinishLaunchingWithOptions/);
  assert.match(appDelegateSwift, /performActionFor\s+shortcutItem:/);
  assert.match(appDelegateSwift, /UIApplicationShortcutIcon\(systemImageName:/);
  assert.doesNotMatch(appDelegateSwift, /systemImageName:\s*"[^"]*cross[^"]*"/i);
  assert.match(modSwift, /Events\("onQuickAction"\)/);
  assert.match(modSwift, /Function\("consumePendingAction"\)/);
  assert.match(modSwift, /AsyncFunction\("setShortcutItems"\)/);
  assert.match(handlerSrc, /isHomeQuickActionsAvailable\(\)/);
  assert.match(handlerSrc, /consumePendingHomeQuickAction\(\)/);
  assert.match(handlerSrc, /requestDismissLaunchSplash\(\{ skipDefaultHomeRedirect: true \}\)/);
  assert.doesNotMatch(handlerSrc, /symbolName:\s*'[^']*cross[^']*'/i);
  assert.match(indexSrc, /isLaunchRedirectHandled\(\)/);
});
