// Run from the repository root: node --test scripts/test-android-playback.cjs
// Exercises the real TS controller/service adapter with native dependencies replaced in memory.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const appRequire = createRequire(path.resolve(__dirname, '../himnario/package.json'));
const ts = appRequire('typescript');

function loadTS(relative, dependencies = {}) {
  const filename = path.resolve(__dirname, '../himnario', relative);
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', source)(name => {
    if (Object.hasOwn(dependencies, name)) return dependencies[name];
    throw new Error(`Unexpected native dependency: ${name}`);
  }, mod, mod.exports);
  return mod.exports;
}

const core = loadTS('audio/android-playback-controller.ts');

function fixture() {
  let playing = false;
  const loads = [], errors = [];
  const driver = {
    prepare: async () => {},
    load: async id => { loads.push(id); await new Promise(resolve => setImmediate(resolve)); },
    play: async () => { playing = true; },
    pause: async () => { playing = false; },
    reset: async () => { playing = false; },
    seek: async () => {},
    getPlayWhenReady: async () => playing,
    setRepeatOne: async () => {},
    hasAudio: id => ['1', '2', '4', 'E1', 'E2'].includes(id),
    collection: id => id.startsWith('E') ? ['E1', 'E2'] : ['1', '2', '3', '4'],
    report: error => errors.push(error),
  };
  return { driver, loads, errors, player: core.createAndroidPlaybackController(driver) };
}

test('background skip works after the UI unsubscribes, and reopening does not restart audio', async () => {
  const { player, loads } = fixture();
  const unsubscribe = player.subscribe(() => {});
  await player.open('1'); unsubscribe();
  await player.next();
  assert.equal(player.getSnapshot().currentHymnId, '2');
  await player.open('2');
  assert.deepEqual(loads, ['1', '2']);
});

test('rapid skips coalesce to the final target and skip recordings that are unavailable', async () => {
  const { player, loads } = fixture();
  await player.open('1');
  const observedPlaying = [];
  const unsub = player.subscribe(() => { observedPlaying.push(player.getSnapshot().isPlaying); });
  await Promise.all([player.next(), player.next()]);
  // Transient Buffering and Ready events while playing must never flicker isPlaying false
  player.playbackState(false, true, false);
  player.playbackState(false, false, false);
  assert.ok(observedPlaying.every(p => p === true), 'skips & transient buffers must never flicker isPlaying to false');
  assert.equal(player.getSnapshot().isPlaying, true);
  // Explicit native pause (e.g. AirPods removed) still flips isPlaying false
  player.playbackState(false, false, true);
  assert.equal(player.getSnapshot().isPlaying, false);
  unsub();
  assert.deepEqual(loads, ['1', '4']);
  assert.equal(player.getSnapshot().currentHymnId, '4');
});

test('deterministic shuffle deck aligns prefetch/upcoming with actual next and previous tracks', async () => {
  const { player, driver } = fixture();
  const upcomingLog = [];
  const neighborBatches = [];
  driver.syncUpcoming = id => { upcomingLog.push(id); };
  driver.prefetchNeighbors = ids => { neighborBatches.push(ids); };

  await player.open('1');
  player.setShuffle(true);
  const predictedNext = upcomingLog.at(-1);
  assert.ok(predictedNext && predictedNext !== '1', 'shuffle should predict an upcoming track');
  assert.equal(neighborBatches.at(-1)[0], predictedNext, 'prefetch +1 must match upcoming track');

  await player.next();
  assert.equal(player.getSnapshot().currentHymnId, predictedNext, 'next() must play the exact prefetched shuffle track');
  await player.previous();
  assert.equal(player.getSnapshot().currentHymnId, '1', 'previous() in shuffle must step back to the prior track');
});

test('playlists wrap and E-prefixed collections remain separate', async () => {
  const { player } = fixture();
  await player.open('1', ['4', '3', '1']);
  await player.next();
  assert.equal(player.getSnapshot().currentHymnId, '4');
  await player.select('E1', null);
  await player.next();
  assert.equal(player.getSnapshot().currentHymnId, 'E2');
  await player.next();
  assert.equal(player.getSnapshot().currentHymnId, 'E2');
});

test('failed setup is visible and the same hymn can be retried', async () => {
  const { player, driver, errors } = fixture();
  let attempts = 0;
  driver.prepare = async () => { if (++attempts === 1) throw new Error('foreground setup failed'); };
  await player.open('1');
  assert.ok(player.getSnapshot().error);
  assert.equal(player.getSnapshot().isLoading, false);
  await player.open('1');
  assert.equal(attempts, 2);
  assert.equal(player.getSnapshot().error, null);
  assert.equal(player.getSnapshot().isPlaying, true);
  assert.equal(errors.length, 1);
});

test('interruption resumes only previously playing audio and permanent loss stays paused', async () => {
  const { player } = fixture();
  await player.open('1');
  await player.pause();
  await player.interrupt({ paused: true, permanent: false });
  await player.interrupt({ paused: false, permanent: false });
  assert.equal(player.getSnapshot().isPlaying, false);
  await player.play();
  await player.interrupt({ paused: true, permanent: false });
  await player.interrupt({ paused: false, permanent: false });
  assert.equal(player.getSnapshot().isPlaying, true);
  await player.interrupt({ paused: true, permanent: true });
  await player.interrupt({ paused: false, permanent: false });
  assert.equal(player.getSnapshot().isPlaying, false);
});

test('repeat-all advances the app collection instead of looping the single native queue item', async () => {
  const { player, driver } = fixture();
  const repeats = [];
  driver.setRepeatOne = async enabled => { repeats.push(enabled); };
  await player.open('4');
  await player.cycleRepeat(); // all
  await player.ended();
  assert.equal(player.getSnapshot().currentHymnId, '1');
  assert.ok(repeats.every(enabled => enabled === false));
  await player.cycleRepeat(); // one
  assert.equal(repeats.at(-1), true);
});

test('track end advances cleanly without deadlocking, and replaying at collection end seeks to 0', async () => {
  const { player, driver, loads } = fixture();
  const seeks = [];
  driver.seek = async pos => { seeks.push(pos); };
  await player.open('2');
  await player.ended();
  assert.equal(player.getSnapshot().currentHymnId, '4');
  assert.equal(player.getSnapshot().isPlaying, true);
  assert.equal(player.getSnapshot().isLoading, false);
  assert.deepEqual(loads, ['2', '4']);
  // End of collection ('4' has no next when repeatMode === 'off')
  await player.ended();
  assert.equal(player.getSnapshot().currentHymnId, '4');
  assert.equal(player.getSnapshot().isPlaying, false);
  // Tapping toggle/play after reaching end of last track must rewind to 0 and play
  await player.toggle();
  assert.deepEqual(seeks, [0]);
  assert.equal(player.getSnapshot().isPlaying, true);
});

test('clear during loading runs last and leaves no active hymn', async () => {
  const { player } = fixture();
  await Promise.all([player.open('1'), player.clear()]);
  assert.equal(player.getSnapshot().currentHymnId, null);
  assert.equal(player.getSnapshot().isPlaying, false);
});

test('native adapter registers each notification handler once, retries failed setup, and uses low-latency sliding queue', async () => {
  const events = new Map();
  let attempts = 0, resets = 0, skipsToNext = 0, skipsToPrev = 0, inPlaceLoads = 0, playing = false;
  let setupOptions = null;
  let queue = [];
  let activeIndex = -1;
  const seeks = [];
  const constants = Object.fromEntries(['RemotePlay', 'RemotePause', 'RemoteStop', 'RemoteNext', 'RemotePrevious', 'RemoteSeek', 'RemoteDuck', 'PlaybackQueueEnded', 'PlaybackError', 'PlaybackState', 'PlaybackActiveTrackChanged'].map(name => [name, name]));
  const native = {
    async setupPlayer(opts) {
      setupOptions = opts;
      if (++attempts === 1) throw { code: 'android_cannot_setup_player_in_background' };
    },
    updateOptions: async () => {},
    async reset() { resets++; queue = []; activeIndex = -1; playing = false; },
    async add(track) {
      const list = Array.isArray(track) ? track : [track];
      queue.push(...list);
      if (activeIndex < 0 && queue.length) activeIndex = 0;
    },
    async load(track) {
      inPlaceLoads++;
      if (activeIndex >= 0 && activeIndex < queue.length) queue[activeIndex] = track;
      else { queue = [track]; activeIndex = 0; }
    },
    async getQueue() { return [...queue]; },
    async getActiveTrackIndex() { return activeIndex >= 0 ? activeIndex : undefined; },
    async removeUpcomingTracks() {
      if (activeIndex >= 0) queue = queue.slice(0, activeIndex + 1);
    },
    async remove(indexes) {
      const set = new Set(Array.isArray(indexes) ? indexes : [indexes]);
      let removedBefore = 0;
      for (const idx of set) if (idx < activeIndex) removedBefore++;
      queue = queue.filter((_, i) => !set.has(i));
      activeIndex = queue.length ? Math.max(0, activeIndex - removedBefore) : -1;
    },
    async skipToNext(initPos) {
      skipsToNext++;
      if (activeIndex + 1 < queue.length) activeIndex += 1;
      if (initPos >= 0) seeks.push(initPos);
    },
    async skipToPrevious(initPos) {
      skipsToPrev++;
      if (activeIndex > 0) activeIndex -= 1;
      if (initPos >= 0) seeks.push(initPos);
    },
    async skip(index, initPos) {
      activeIndex = index;
      if (initPos >= 0) seeks.push(initPos);
    },
    async play() { playing = true; }, async pause() { playing = false; },
    async seekTo(pos) { seeks.push(pos); },
    async getProgress() { return { position: seeks.at(-1) ?? 0, duration: 120, buffered: 60 }; },
    getPlayWhenReady: async () => playing, setRepeatMode: async () => {},
    addEventListener(event, handler) {
      assert.ok(!events.has(event), `Duplicate handler: ${event}`);
      events.set(event, handler);
    },
  };
  const adapter = loadTS('audio/native-player.ts', {
    'react-native-track-player': { default: native, __esModule: true, Event: constants, Capability: {}, RepeatMode: {}, AppKilledPlaybackBehavior: {}, State: { Playing: 'playing', Loading: 'loading', Buffering: 'buffering', Ready: 'ready', Error: 'error' } },
    'expo-asset': { Asset: { fromModule: () => ({ localUri: 'file:///audio.m4a' }) } },
    '../data/alabanzasPaginas': { hymnsData: [{ id: '1' }, { id: '2' }, { id: '3' }], estribillosData: [] },
    '../data/audioRegistry': { getHymnAudio: () => 1, hasHymnAudio: () => true },
    './android-playback-controller': core,
    './offline-audio': {
      resolvePlaybackUri: async id => `https://audio.example/hymn_${id}.m4a`,
      peekPlaybackUri: async id => ({ uri: `https://audio.example/hymn_${id}.m4a`, isLocal: false }),
      cancelDeferredAudioSaves: () => {},
    },
    '../assets/images/EBP_HYMN_COVER.png': 1,
  });
  adapter.registerPlaybackService(); adapter.registerAndroidPlaybackService();
  await adapter.nativePlayer.open('1');
  assert.ok(adapter.nativePlayer.getSnapshot().error);
  await adapter.nativePlayer.open('1');
  assert.equal(attempts, 2);
  assert.equal(setupOptions.waitForBuffer, false, 'iOS stall-wait must be disabled');
  assert.equal(setupOptions.playBuffer, 0.5, 'Android playBuffer should be 0.5s');
  // Wait a microtask tick for async syncUpcoming to append track '2'
  await new Promise(r => setImmediate(r));
  assert.equal(queue[activeIndex]?.id, '1');
  assert.equal(queue[activeIndex + 1]?.id, '2', 'upcoming track 2 should be pre-queued natively');

  await events.get('RemotePause')(); assert.equal(playing, false);
  await events.get('RemotePlay')(); assert.equal(playing, true);
  await events.get('RemoteNext')();
  assert.equal(queue[activeIndex]?.id, '2');
  assert.equal(skipsToNext, 1, 'Next should use zero-teardown TrackPlayer.skipToNext()');
  assert.equal(resets, 0, 'Warm skip should never call TrackPlayer.reset()');

  await events.get('RemotePrevious')();
  assert.equal(queue[activeIndex]?.id, '1');
  assert.equal(skipsToPrev, 1, 'Previous should use zero-teardown TrackPlayer.skipToPrevious()');
  assert.equal(resets, 0, 'Warm previous should never call TrackPlayer.reset()');

  // Jumping straight to non-adjacent track '3' uses in-place TrackPlayer.load() with zero reset()
  await adapter.nativePlayer.select('3');
  assert.equal(queue[activeIndex]?.id, '3');
  assert.equal(inPlaceLoads, 1);
  assert.equal(resets, 0);

  await events.get('RemoteStop')();
  assert.equal(activeIndex, -1);
  assert.equal(resets, 1, 'Only explicit Stop/clear should reset and deactivate audio session');
});

function offlineFixture({ failIds = [], platformOS = 'android' } = {}) {
  const files = new Map(); // path -> size
  const downloads = [];
  const fsMock = {
    documentDirectory: 'file:///docs/',
    cacheDirectory: 'file:///caches/',
    async makeDirectoryAsync() {},
    async getInfoAsync(path) {
      if (path.endsWith('/')) return { exists: true, isDirectory: true };
      return files.has(path) ? { exists: true, isDirectory: false, size: files.get(path) } : { exists: false };
    },
    async downloadAsync(url, path) {
      downloads.push(url);
      await new Promise(resolve => setImmediate(resolve));
      if (failIds.some(id => url.endsWith(`hymn_${id}.m4a`))) throw new Error('offline');
      files.set(path, 1000);
      return { status: 200 };
    },
    async deleteAsync(path) {
      for (const key of [...files.keys()]) if (key === path || (path.endsWith('/') && key.startsWith(path))) files.delete(key);
    },
    async moveAsync({ from, to }) { files.set(to, files.get(from)); files.delete(from); },
    async writeAsStringAsync(path, text) { files.set(path, text.length); },
    async readDirectoryAsync(dir) {
      return [...files.keys()].filter(key => key.startsWith(dir)).map(key => key.slice(dir.length));
    },
  };
  const ids = ['1', '2', '3', 'E1'];
  const offline = loadTS('audio/offline-audio.ts', {
    'react-native': { Platform: { OS: platformOS } },
    'expo-file-system/legacy': fsMock,
    '../data/audioRegistry.native': {
      getAllAudioIds: () => ids,
      getHymnAudio: id => (ids.includes(id) ? `https://audio.example/hymn_${id}.m4a` : null),
      getHymnAudioRevision: () => 1,
    },
  });
  return { offline, files, downloads };
}

test('first play streams and saves; later plays use the saved file', async () => {
  const { offline, files } = offlineFixture();
  assert.equal(await offline.resolvePlaybackUri('1'), 'https://audio.example/hymn_1.m4a');
  await offline.saveHymnAudio('1'); // joins the background save
  assert.equal(await offline.resolvePlaybackUri('1'), 'file:///docs/hymn-audio/hymn_1.m4a');
  assert.equal(offline.isHymnAudioSaved('1'), true);
  assert.ok(![...files.keys()].some(key => key.endsWith('.part')));
  await assert.rejects(offline.resolvePlaybackUri('999'));
});

test('iOS stores recordings in cacheDirectory (excluded from iCloud backup) and recovers if OS clears cache', async () => {
  const { offline, files } = offlineFixture({ platformOS: 'ios' });
  await offline.saveHymnAudio('1');
  assert.equal(await offline.resolvePlaybackUri('1'), 'file:///caches/hymn-audio/hymn_1.m4a');
  assert.equal(offline.isHymnAudioSaved('1'), true);
  // Simulate iOS reclaiming cache storage
  files.clear();
  assert.equal(await offline.resolvePlaybackUri('1'), 'https://audio.example/hymn_1.m4a');
});

test('a failed save leaves no partial file and playback still streams', async () => {
  const { offline, files } = offlineFixture({ failIds: ['2'] });
  assert.equal(await offline.saveHymnAudio('2'), false);
  assert.equal(files.size, 0);
  assert.equal(await offline.resolvePlaybackUri('2'), 'https://audio.example/hymn_2.m4a');
});

test('captive-portal HTML or truncated downloads are rejected and never cached', async () => {
  const files = new Map();
  let mode = 'html';
  const fsMock = {
    documentDirectory: 'file:///docs/',
    cacheDirectory: 'file:///caches/',
    async makeDirectoryAsync() {},
    async getInfoAsync(p) {
      if (p.endsWith('/')) return { exists: true, isDirectory: true };
      return files.has(p) ? { exists: true, isDirectory: false, size: files.get(p) } : { exists: false };
    },
    async downloadAsync(_url, p) {
      if (mode === 'html') {
        files.set(p, 12000);
        return { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } };
      }
      files.set(p, 128);
      return { status: 200, headers: { 'Content-Type': 'audio/mp4' } };
    },
    async deleteAsync(p) { files.delete(p); },
    async moveAsync({ from, to }) { files.set(to, files.get(from)); files.delete(from); },
    async writeAsStringAsync(p, text) { files.set(p, text.length); },
    async readDirectoryAsync(dir) {
      return [...files.keys()].filter(k => k.startsWith(dir)).map(k => k.slice(dir.length));
    },
  };
  const offline = loadTS('audio/offline-audio.ts', {
    'react-native': { Platform: { OS: 'ios' } },
    'expo-file-system/legacy': fsMock,
    '../data/audioRegistry.native': {
      getAllAudioIds: () => ['18'],
      getHymnAudio: id => (id === '18' ? 'https://audio.example/hymn_18.m4a' : null),
      getHymnAudioRevision: () => 1,
    },
  });
  assert.equal(await offline.saveHymnAudio('18'), false);
  assert.equal(files.size, 0);
  mode = 'tiny';
  assert.equal(await offline.saveHymnAudio('18'), false);
  assert.equal(files.size, 0);
});

test('download all saves each recording once, reports failures, and delete clears everything', async () => {
  const { offline, downloads } = offlineFixture({ failIds: ['3'] });
  await offline.saveHymnAudio('1');
  await offline.downloadAllHymnAudio();
  let snap = offline.offlineAudio.getSnapshot();
  assert.equal(snap.status, 'error');
  assert.equal(snap.failed, 1);
  assert.equal(snap.saved, 3);
  assert.equal(downloads.filter(url => url.endsWith('hymn_1.m4a')).length, 1);
  await offline.deleteSavedHymnAudio();
  snap = offline.offlineAudio.getSnapshot();
  assert.equal(snap.saved, 0);
  await offline.refreshOfflineAudio();
  assert.equal(offline.offlineAudio.getSnapshot().saved, 0);
});

test('cancelling download all stops before every recording is saved', async () => {
  const { offline } = offlineFixture();
  const run = offline.downloadAllHymnAudio();
  offline.cancelDownloadAll();
  await run;
  const snap = offline.offlineAudio.getSnapshot();
  assert.equal(snap.status, 'idle');
  assert.ok(snap.saved < 4);
});

test('the resume label appears only after a full download was started, and resets on delete', async () => {
  const { offline } = offlineFixture();
  await offline.saveHymnAudio('1');
  await offline.refreshOfflineAudio();
  assert.equal(offline.offlineAudio.getSnapshot().started, false);
  const run = offline.downloadAllHymnAudio();
  offline.cancelDownloadAll();
  await run;
  await offline.refreshOfflineAudio();
  assert.equal(offline.offlineAudio.getSnapshot().started, true);
  await offline.deleteSavedHymnAudio();
  await offline.refreshOfflineAudio();
  assert.equal(offline.offlineAudio.getSnapshot().started, false);
});

test('smart search engine matches numbers, accents, typos, lyric snippets, and highlight ranges', () => {
  const vm = require('node:vm');
  const engine = loadTS('utils/search-engine.ts');
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../docs/data/hymns-data.js'), 'utf8'), ctx);
  const data = ctx.window.HYMNS_DB.hymns;
  const search = engine.create(data);

  assert.equal(search('he aqui')[0].hymn.id, '1');
  assert.equal(search('HE AQUÍ!!!')[0].hymn.id, '1');
  assert.equal(search('he   aqui')[0].hymn.id, '1');
  assert.equal(search('himno 001')[0].hymn.id, '1');
  assert.equal(search('#1')[0].hymn.id, '1');
  assert.equal(search('E124')[0].hymn.id, 'E124');
  assert.equal(search('estribillo 124')[0].hymn.id, 'E124');
  assert.equal(search('he aqui hermso')[0].hymn.id, '1');
  assert.equal(search('he aqui heromso')[0].hymn.id, '1');
  assert.equal(search('hermoso aqui')[0].hymn.id, '1');

  const line = data.find(h => h.id === '1').lyrics.split('\n').find(l => l.includes('Redentor'));
  assert(search(line, { field: 'lyrics' }).some(r => r.hymn.id === '1' && r.snippet));
  assert(!search(line, { field: 'title' }).some(r => r.hymn.id === '1'));
  assert.equal(search('zzzzqqqqxxxx').length, 0);
  assert.equal(search('<img src=x onerror=alert(1)>').length, 0);
  assert.deepEqual(engine.ranges('He Aquí Que Tú Eres Hermoso', 'aqui'), [[3, 7]]);
  assert.deepEqual(engine.segmentTextByRanges('He Aquí Que Tú Eres Hermoso', 'aqui'), [
    { text: 'He ', highlight: false },
    { text: 'Aquí', highlight: true },
    { text: ' Que Tú Eres Hermoso', highlight: false },
  ]);
  assert(search('10').findIndex(r => r.hymn.id === '10') < search('10').findIndex(r => r.hymn.id === '100'));

  // Lazy-snippet fast path (`includeSnippets: false`) + on-demand `extractLyricSnippet` + `findDidYouMean`
  const t0 = performance.now();
  const fastHits = search('a', { field: 'all', includeSnippets: false });
  const elapsedMs = performance.now() - t0;
  assert(fastHits.length > 100, 'single-letter query should return hits quickly');
  assert(fastHits.every(r => r.snippet === ''), 'includeSnippets:false must defer snippet extraction');
  assert(elapsedMs < 80, `lazy-snippet single-letter search should stay fast (got ${elapsedMs.toFixed(1)}ms)`);

  const lyricFastHits = search(line, { field: 'lyrics', includeSnippets: false });
  const firstLyricHit = lyricFastHits.find(r => r.hymn.id === '1');
  assert(firstLyricHit && firstLyricHit.matchedInLyrics === true && firstLyricHit.snippet === '');
  const lazySnippet = engine.extractLyricSnippet(firstLyricHit.hymn.lyrics, line);
  assert(lazySnippet.toLowerCase().includes('redentor'));

  const suggestions = engine.findDidYouMean(data, 'aleluyaa', 3);
  assert(suggestions.length > 0, 'findDidYouMean should return relaxed typo suggestions');
});

test('audioRegistry.native.ts and audioRegistry.android.ts never import ./audioRegistry (prevents Metro circular self-import crash on iOS/Android)', () => {
  const nativeSrc = fs.readFileSync(path.resolve(__dirname, '../himnario/data/audioRegistry.native.ts'), 'utf8');
  const androidSrc = fs.readFileSync(path.resolve(__dirname, '../himnario/data/audioRegistry.android.ts'), 'utf8');
  assert(!/from\s+['"]\.\/audioRegistry['"]/.test(nativeSrc), 'audioRegistry.native.ts must not import ./audioRegistry');
  assert(!/from\s+['"]\.\/audioRegistry['"]/.test(androidSrc), 'audioRegistry.android.ts must not import ./audioRegistry');
  const reg = loadTS('data/audioRegistry.native.ts');
  assert.equal(reg.getHymnAudioRevision('1'), 2);
  assert.equal(reg.getHymnAudio('1'), 'https://audio.himnarioebp.com/hymn_1.m4a?v=2');
  assert(reg.getAllAudioIds().length > 500);
});

test('stale revision auto-refresh deletes old v1 files and throttles v2 re-downloads to at most 2 concurrent workers', async () => {
  const files = new Map([
    ['file:///docs/hymn-audio/hymn_1.m4a', 1000],
    ['file:///docs/hymn-audio/hymn_2.m4a', 1000],
    ['file:///docs/hymn-audio/hymn_3.m4a', 1000],
    ['file:///docs/hymn-audio/hymn_E1.m4a', 1000],
  ]);
  let active = 0;
  let maxConcurrent = 0;
  const fsMock = {
    documentDirectory: 'file:///docs/',
    cacheDirectory: 'file:///caches/',
    async makeDirectoryAsync() {},
    async getInfoAsync(p) {
      if (p.endsWith('/')) return { exists: true, isDirectory: true };
      return files.has(p) ? { exists: true, isDirectory: false, size: files.get(p) } : { exists: false };
    },
    async downloadAsync(_url, p) {
      active += 1;
      if (active > maxConcurrent) maxConcurrent = active;
      await new Promise(resolve => setTimeout(resolve, 15));
      files.set(p, 900);
      active -= 1;
      return { status: 200 };
    },
    async deleteAsync(p) { files.delete(p); },
    async moveAsync({ from, to }) { files.set(to, files.get(from)); files.delete(from); },
    async writeAsStringAsync(p, text) { files.set(p, text.length); },
    async readDirectoryAsync(dir) {
      return [...files.keys()].filter(k => k.startsWith(dir)).map(k => k.slice(dir.length));
    },
  };
  const ids = ['1', '2', '3', 'E1'];
  const offline = loadTS('audio/offline-audio.ts', {
    'react-native': { Platform: { OS: 'android' } },
    'expo-file-system/legacy': fsMock,
    '../data/audioRegistry.native': {
      getAllAudioIds: () => ids,
      getHymnAudio: id => `https://audio.example/hymn_${id}.m4a?v=2`,
      getHymnAudioRevision: () => 2,
    },
  });
  await offline.refreshOfflineAudio();
  // Wait for throttled background queue to finish all 4 upgrades
  for (let i = 0; i < 40 && offline.offlineAudio.getSnapshot().saved < 4; i++) {
    await new Promise(resolve => setTimeout(resolve, 15));
  }
  assert.equal(offline.offlineAudio.getSnapshot().saved, 4);
  assert.ok(maxConcurrent <= 2, `Expected max 2 concurrent background refreshes, got ${maxConcurrent}`);
  assert.ok(files.has('file:///docs/hymn-audio/hymn_1_v2.m4a'));
  assert.ok(!files.has('file:///docs/hymn-audio/hymn_1.m4a'));
});

test('favorites custom queue skips directly to the next favorite and setShuffle sets mode deterministically', async () => {
  const { createAndroidPlaybackController } = loadTS('audio/android-playback-controller.ts');
  const loaded = [];
  const controller = createAndroidPlaybackController({
    prepare: async () => {},
    load: async (id) => { loaded.push(id); },
    play: async () => {},
    pause: async () => {},
    reset: async () => {},
    seek: async () => {},
    getPlayWhenReady: async () => true,
    setRepeatOne: async () => {},
    hasAudio: (id) => ['1', '2', '3', '186', '187', '409', '439'].includes(id),
    collection: () => ['1', '2', '3', '186', '187', '409', '439'],
    report: () => {},
  });
  await controller.open('186', ['186', '409', '439']);
  await controller.next();
  assert.equal(controller.getSnapshot().currentHymnId, '409');
  // Switching sort order in Favorites (e.g. from Recently Added to By Number) updates live queue without restarting track
  controller.setQueue(['1', '186', '409', '439']);
  await controller.previous();
  assert.equal(controller.getSnapshot().currentHymnId, '186');
  await controller.previous();
  assert.equal(controller.getSnapshot().currentHymnId, '1');
  await controller.next();
  assert.equal(controller.getSnapshot().currentHymnId, '186');
  await controller.next();
  assert.equal(controller.getSnapshot().currentHymnId, '409');
  await controller.next();
  assert.equal(controller.getSnapshot().currentHymnId, '439');
  await controller.next();
  assert.equal(controller.getSnapshot().currentHymnId, '1');
  controller.setShuffle(true);
  assert.equal(controller.getSnapshot().isShuffled, true);
  controller.setShuffle(true);
  assert.equal(controller.getSnapshot().isShuffled, true);
  controller.setShuffle(false);
  assert.equal(controller.getSnapshot().isShuffled, false);
});

test('pausing flips isPlaying immediately and transient AVPlayer buffering never flashes isLoading', async () => {
  const { player } = fixture();
  await player.open('1');
  assert.equal(player.getSnapshot().isPlaying, true);
  assert.equal(player.getSnapshot().isLoading, false);

  // Tapping toggle() to pause updates UI state synchronously before awaiting native driver
  const pausePromise = player.toggle();
  assert.equal(player.getSnapshot().isPlaying, false);
  assert.equal(player.getSnapshot().isLoading, false);

  // Transient native Buffering event during/after pause must NEVER trigger loading spinner
  player.playbackState(false, true, false);
  assert.equal(player.getSnapshot().isPlaying, false);
  assert.equal(player.getSnapshot().isLoading, false);
  await pausePromise;
  assert.equal(player.getSnapshot().isPlaying, false);
  assert.equal(player.getSnapshot().isLoading, false);

  // Tapping toggle() to resume flips synchronously with zero spinner
  const resumePromise = player.toggle();
  assert.equal(player.getSnapshot().isPlaying, true);
  assert.equal(player.getSnapshot().isLoading, false);
  player.playbackState(false, true, false);
  assert.equal(player.getSnapshot().isPlaying, true);
  assert.equal(player.getSnapshot().isLoading, false);
  await resumePromise;
});

test('setLockScreenArtworkUri updates Lock Screen & queued tracks live on iOS and avoids active replaceItem on Android', async () => {
  let queue = [];
  let activeIndex = -1;
  let playing = false;
  const nowPlayingUpdates = [];
  const trackMetadataUpdates = [];
  const constants = Object.fromEntries(['RemotePlay', 'RemotePause', 'RemoteStop', 'RemoteNext', 'RemotePrevious', 'RemoteSeek', 'RemoteDuck', 'PlaybackQueueEnded', 'PlaybackError', 'PlaybackState', 'PlaybackActiveTrackChanged'].map(name => [name, name]));
  const native = {
    setupPlayer: async () => {},
    updateOptions: async () => {},
    async reset() { queue = []; activeIndex = -1; playing = false; },
    async add(track) {
      const list = Array.isArray(track) ? track : [track];
      queue.push(...list);
      if (activeIndex < 0 && queue.length) activeIndex = 0;
    },
    async load(track) {
      if (activeIndex >= 0 && activeIndex < queue.length) queue[activeIndex] = track;
      else { queue = [track]; activeIndex = 0; }
    },
    async getQueue() { return [...queue]; },
    async getActiveTrackIndex() { return activeIndex >= 0 ? activeIndex : undefined; },
    async removeUpcomingTracks() {
      if (activeIndex >= 0) queue = queue.slice(0, activeIndex + 1);
    },
    async remove() {},
    async skipToNext() { if (activeIndex + 1 < queue.length) activeIndex += 1; },
    async skipToPrevious() { if (activeIndex > 0) activeIndex -= 1; },
    async skip(index) { activeIndex = index; },
    async updateMetadataForTrack(idx, meta) {
      trackMetadataUpdates.push({ idx, meta });
      if (queue[idx]) queue[idx] = { ...queue[idx], ...meta };
    },
    async updateNowPlayingMetadata(meta) {
      nowPlayingUpdates.push(meta);
    },
    async play() { playing = true; },
    async pause() { playing = false; },
    async seekTo() {},
    async getProgress() { return { position: 0, duration: 120, buffered: 60 }; },
    getPlayWhenReady: async () => playing,
    setRepeatMode: async () => {},
    addEventListener() {},
  };
  const adapter = loadTS('audio/native-player.ts', {
    'react-native-track-player': { default: native, __esModule: true, Event: constants, Capability: {}, RepeatMode: {}, AppKilledPlaybackBehavior: {}, State: { Playing: 'playing', Loading: 'loading', Buffering: 'buffering', Ready: 'ready', Error: 'error' } },
    'expo-asset': { Asset: { fromModule: () => ({ localUri: 'file:///default-emblem.png' }) } },
    '../data/alabanzasPaginas': { hymnsData: [{ id: '1', title: 'Himno 1' }, { id: '2', title: 'Himno 2' }, { id: '3', title: 'Himno 3' }], estribillosData: [] },
    '../data/audioRegistry': { getHymnAudio: () => 1, hasHymnAudio: () => true },
    './android-playback-controller': core,
    './offline-audio': {
      resolvePlaybackUri: async id => `https://audio.example/hymn_${id}.m4a`,
      peekPlaybackUri: async id => ({ uri: `https://audio.example/hymn_${id}.m4a`, isLocal: false }),
      cancelDeferredAudioSaves: () => {},
    },
    '../assets/images/EBP_HYMN_COVER.png': 1,
  });

  // 1. Pre-play cover override is picked up immediately on initial open() and pre-queued upcoming track
  adapter.setLockScreenArtworkUri('file:///burgundy-leather.jpg', { updateActiveTrackInQueue: true });
  await adapter.nativePlayer.open('1');
  await new Promise(r => setImmediate(r));
  assert.equal(queue[0]?.artwork, 'file:///burgundy-leather.jpg');
  assert.equal(queue[1]?.artwork, 'file:///burgundy-leather.jpg');

  // 2. iOS live cover switch updates BOTH active track (updating MPNowPlayingInfoCenter) AND pre-queued upcoming track
  adapter.setLockScreenArtworkUri('https://audio.himnarioebp.com/hymn-covers/emblem-burgundy-square.png', {
    updateActiveTrackInQueue: true,
  });
  await new Promise(r => setImmediate(r));
  await new Promise(r => setImmediate(r));
  assert.equal(queue[0]?.artwork, 'https://audio.himnarioebp.com/hymn-covers/emblem-burgundy-square.png');
  assert.equal(queue[1]?.artwork, 'https://audio.himnarioebp.com/hymn-covers/emblem-burgundy-square.png');
  assert.equal(nowPlayingUpdates.length, 0, 'iOS updates MPNowPlayingInfoCenter via updateMetadataForTrack(activeIdx) in one shot');

  // 3. Android live cover switch updates notification via updateNowPlayingMetadata (zero ExoPlayer replaceItem on activeIdx)
  //    while still updating non-active pre-queued neighbor track (idx 1)
  trackMetadataUpdates.length = 0;
  adapter.setLockScreenArtworkUri('file:///emblem-black-square.png', {
    updateActiveTrackInQueue: false,
  });
  await new Promise(r => setImmediate(r));
  await new Promise(r => setImmediate(r));
  assert.equal(nowPlayingUpdates.at(-1)?.artwork, 'file:///emblem-black-square.png');
  assert.deepEqual(
    trackMetadataUpdates.map(u => u.idx),
    [1],
    'Android must never call updateMetadataForTrack on activeIdx (0) so ExoPlayer playback never glitches',
  );
  assert.equal(queue[1]?.artwork, 'file:///emblem-black-square.png');
});


