const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('../himnario/node_modules/typescript');

const filename = path.join(__dirname, '../himnario/utils/gestureMotion.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const loaded = { exports: {} };
new Function('module', 'exports', compiled)(loaded, loaded.exports);
const {
  tabReleaseTarget,
  shouldCollapsePlayer,
  sheetDismissDurationMs,
  miniPlayerFrame,
  clampMiniPlayerDrag,
  miniPlayerSwipeDirection,
  clampArtworkDrag,
  artworkSwipeDirection,
} = loaded.exports;

test('slow partial swipes cancel; completed drags select either neighbor', () => {
  assert.equal(tabReleaseTarget(1.35, 0, 1, 4), 1);
  assert.equal(tabReleaseTarget(1.65, 0, 1, 4), 2);
  assert.equal(tabReleaseTarget(0.35, 0, 1, 4), 0);
});
test('flicks advance, direction reversal returns to the original tab', () => {
  assert.equal(tabReleaseTarget(1.25, 2, 1, 4), 2);
  assert.equal(tabReleaseTarget(1.6, -2, 1, 4), 1);
});
test('large velocity cannot skip tabs or escape the first/last page', () => {
  assert.equal(tabReleaseTarget(1.1, 100, 1, 4), 2);
  assert.equal(tabReleaseTarget(1.1, -100, 1, 4), 0);
  assert.equal(tabReleaseTarget(0, -100, 0, 4), 0);
  assert.equal(tabReleaseTarget(3, 100, 3, 4), 3);
});
test('player short drags and accidental velocity without movement do not dismiss', () => {
  assert.equal(shouldCollapsePlayer(70, 0, 700), false);
  assert.equal(shouldCollapsePlayer(4, 1600, 700), false);
});
test('player long drags or deliberate flicks minimize; upward reversal cancels', () => {
  assert.equal(shouldCollapsePlayer(220, 0, 700), true);
  assert.equal(shouldCollapsePlayer(40, 1000, 700), true);
  assert.equal(shouldCollapsePlayer(350, -900, 700), false);
});
test('collapse threshold scales to a smaller phone', () => {
  assert.equal(shouldCollapsePlayer(150, 0, 500), true);
  assert.equal(shouldCollapsePlayer(150, 0, 850), false);
});
test('iOS endpoint rests directly above the 49pt bar and home indicator', () => {
  const frame = miniPlayerFrame(390, 844, 49 + 34, false);
  assert.equal(frame.x, 20);
  assert.equal(frame.width, 350);
  assert.equal(frame.y + frame.height, 844 - 83);
});
test('landscape iOS endpoint caps capsule width and honors Dynamic Island / Duo safe-area insets', () => {
  const frame = miniPlayerFrame(874, 402, 65, false, 54, 59, 59);
  assert.equal(frame.width, 480);
  assert.equal(frame.x, (874 - 480) / 2);
  assert.ok(frame.x >= 59 + 20);
  assert.equal(frame.y + frame.height, 402 - 65);
  // Asymmetric iPhone Duo vertical rail clamps cleanly inside trailing safe inset
  const duo = miniPlayerFrame(560, 402, 65, false, 54, 12, 84);
  assert.ok(duo.x >= 12 + 20);
  assert.ok(duo.x + duo.width <= 560 - 84 - 20);
});
test('Android endpoint honors its larger cover, edge bar and gesture inset', () => {
  const frame = miniPlayerFrame(412, 915, 64 + 24, true);
  assert.equal(frame.x, 12);
  assert.equal(frame.height, 74);
  assert.equal(frame.y + frame.height, 915 - 88);
  assert.equal(miniPlayerFrame(412, 915, 220, true).y + frame.height, 695);
});
test('mini-player horizontal track swipe commits past distance or velocity threshold and cancels on reversal', () => {
  // Partial drag without flick cancels (0)
  assert.equal(miniPlayerSwipeDirection(-40, 0, 210, true, true), 0);
  assert.equal(miniPlayerSwipeDirection(40, 0, 210, true, true), 0);
  // Long drag left commits next (+1); long drag right commits previous (-1)
  assert.equal(miniPlayerSwipeDirection(-70, 0, 210, true, true), 1);
  assert.equal(miniPlayerSwipeDirection(70, 0, 210, true, true), -1);
  // Deliberate flick left or right commits
  assert.equal(miniPlayerSwipeDirection(-25, -700, 210, true, true), 1);
  assert.equal(miniPlayerSwipeDirection(25, 700, 210, true, true), -1);
  // Direction reversal cancels even after a long drag
  assert.equal(miniPlayerSwipeDirection(-95, 500, 210, true, true), 0);
  assert.equal(miniPlayerSwipeDirection(95, -500, 210, true, true), 0);
});
test('mini-player horizontal track swipe respects first/last boundaries and rubber-bands', () => {
  // Cannot swipe right to previous when hasPrev is false
  assert.equal(miniPlayerSwipeDirection(100, 900, 210, false, true), 0);
  // Cannot swipe left to next when hasNext is false
  assert.equal(miniPlayerSwipeDirection(-100, -900, 210, true, false), 0);
  // Rubber-band resistance at boundaries vs full slot range when neighbor exists
  assert.equal(clampMiniPlayerDrag(100, 200, false, true), 25);
  assert.equal(clampMiniPlayerDrag(-100, 200, true, false), -25);
  assert.equal(clampMiniPlayerDrag(-250, 200, true, true), -200);
  assert.equal(clampMiniPlayerDrag(250, 200, true, true), 200);
});
test('expanded player artwork swipe commits past 25% distance or fast flick and rubber-bands at edges', () => {
  // Partial drag without flick cancels
  assert.equal(artworkSwipeDirection(-50, 0, 320, true, true), 0);
  assert.equal(artworkSwipeDirection(50, 0, 320, true, true), 0);
  // Long drag commits next (+1) or previous (-1)
  assert.equal(artworkSwipeDirection(-95, 0, 320, true, true), 1);
  assert.equal(artworkSwipeDirection(95, 0, 320, true, true), -1);
  // Deliberate fast flick commits
  assert.equal(artworkSwipeDirection(-30, -680, 320, true, true), 1);
  assert.equal(artworkSwipeDirection(30, 680, 320, true, true), -1);
  // Opposite velocity cancels
  assert.equal(artworkSwipeDirection(-120, 420, 320, true, true), 0);
  assert.equal(artworkSwipeDirection(120, -420, 320, true, true), 0);
  // Respects boundary flags & rubber-bands
  assert.equal(artworkSwipeDirection(140, 800, 320, false, true), 0);
  assert.equal(artworkSwipeDirection(-140, -800, 320, true, false), 0);
  assert.equal(clampArtworkDrag(100, 300, false, true), 22);
  assert.equal(clampArtworkDrag(-100, 300, true, false), -22);
  assert.equal(clampArtworkDrag(-400, 300, true, true), -300);
  assert.equal(clampArtworkDrag(400, 300, true, true), 300);
});
test('sheet dismiss duration is instant at bottom, smooth on flicks, and capped for tap-outside', () => {
  // Dragged all the way to bottom edge -> 0 ms instant unmount (no settling hang)
  assert.equal(sheetDismissDurationMs(0.94, 360, 0), 0);
  assert.equal(sheetDismissDurationMs(1, 360, 2400), 0);
  // Fast flick from mid-drag glides smoothly (clamped >= 150 ms)
  const fastFlick = sheetDismissDurationMs(0.5, 480, 2400);
  assert.ok(fastFlick >= 150 && fastFlick <= 180, `expected 150..180ms, got ${fastFlick}`);
  // Gentle drop from 30% down glides calmly without lingering
  const gentleDrop = sheetDismissDurationMs(0.3, 420, 300);
  assert.ok(gentleDrop >= 210 && gentleDrop <= 255, `expected 210..255ms, got ${gentleDrop}`);
  // Tap-outside on a tall sheet stays capped at 255 ms
  assert.equal(sheetDismissDurationMs(0, 760, 0), 255);
});

test('evaluateExternalRouteId ignores stale out-of-order setParams echoes after 3-forward/1-backward flips', () => {
  const syncFile = path.join(__dirname, '../himnario/utils/hymnRouteSync.ts');
  const syncCompiled = ts.transpileModule(fs.readFileSync(syncFile, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const syncMod = { exports: {} };
  new Function('module', 'exports', syncCompiled)(syncMod, syncMod.exports);
  const { evaluateExternalRouteId } = syncMod.exports;

  // User flipped 1 -> 2 -> 3 -> 4 (emitted setParams('4')), then immediately flipped back to 3.
  // When the delayed '4' echo arrives from React Navigation, activeId ('3') must NOT snap back to '4'.
  const own = new Set(['4']);
  const staleEcho = evaluateExternalRouteId({
    routeId: '4',
    prevRouteId: '1',
    activeId: '3',
    ownEmittedIds: own,
  });
  assert.deepEqual(staleEcho, { adopt: false, consumeOwnEcho: true });

  // When the settled '3' echo arrives matching activeId, do not re-adopt, just consume echo.
  const settledEcho = evaluateExternalRouteId({
    routeId: '3',
    prevRouteId: '4',
    activeId: '3',
    ownEmittedIds: new Set(['3']),
  });
  assert.deepEqual(settledEcho, { adopt: false, consumeOwnEcho: true });

  // Genuine external navigation (e.g. MusicPlayer "Ver letra" -> hymn 250) MUST be adopted.
  const externalPush = evaluateExternalRouteId({
    routeId: '250',
    prevRouteId: '3',
    activeId: '3',
    ownEmittedIds: new Set(),
  });
  assert.deepEqual(externalPush, { adopt: true, consumeOwnEcho: false });

  // Unchanged routeId is always ignored.
  assert.deepEqual(
    evaluateExternalRouteId({
      routeId: '3',
      prevRouteId: '3',
      activeId: '4',
      ownEmittedIds: new Set(),
    }),
    { adopt: false, consumeOwnEcho: false },
  );
});

test('pageFlipHandoff enforces strict 3-phase ordering (paint cover -> commit behind cover -> unmask)', () => {
  const handoffFile = path.join(__dirname, '../himnario/utils/pageFlipHandoff.ts');
  const handoffCompiled = ts.transpileModule(fs.readFileSync(handoffFile, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const handoffMod = { exports: {} };
  new Function('module', 'exports', handoffCompiled)(handoffMod, handoffMod.exports);
  const handoff = handoffMod.exports;
  let state = handoff.INITIAL_HANDOFF_STATE;

  // Phase 1: curl ends on hymn '1' flipping forward -> 'painting' (curl stays frozen!)
  state = handoff.beginHandoff(state, 'right', '1');
  assert.equal(state.phase, 'painting');
  assert.equal(state.dir, 'right');
  assert.equal(state.fromPageKey, '1');
  const seq1 = state.seq;

  // Stale sequence numbers cannot advance Phase 2
  const stale = handoff.advanceCoverPainted(state, seq1 - 1);
  assert.equal(stale.shouldDispatchCommit, false);
  assert.equal(stale.next.phase, 'painting');

  // Phase 2: cover is painted on GPU -> transitions to 'committing' and dispatches commit ONCE
  const phase2 = handoff.advanceCoverPainted(state, seq1);
  assert.equal(phase2.shouldDispatchCommit, true);
  assert.equal(phase2.next.phase, 'committing');
  state = phase2.next;

  // Repeated RAF call never double-dispatches
  const duplicate = handoff.advanceCoverPainted(state, seq1);
  assert.equal(duplicate.shouldDispatchCommit, false);

  // Same pageKey does NOT trigger unmask prematurely
  const sameKey = handoff.handlePageKeyCommitted(state, '1');
  assert.equal(sameKey.action, 'none');

  // Phase 3: parent commits new pageKey '2' -> enters 'unmasking'
  const phase3 = handoff.handlePageKeyCommitted(state, '2');
  assert.equal(phase3.action, 'schedule_unmask');
  assert.equal(phase3.next.phase, 'unmasking');
  state = phase3.next;

  // Final unmask clears back to idle with bumped seq
  const done = handoff.finishUnmask(state, seq1);
  assert.equal(done.phase, 'idle');
  assert.ok(done.seq > seq1);

  // External pageKey jump while still in Phase 1 'painting' clears cover immediately (never masks external target)
  const paintingAgain = handoff.beginHandoff(done, 'left', '2');
  const external = handoff.handlePageKeyCommitted(paintingAgain, '99');
  assert.equal(external.action, 'clear_now');
  assert.equal(external.next.phase, 'idle');

  // Cancelling mid-Phase 1 invalidates the pending RAF so stale commits never fire
  const cancelled = handoff.cancelHandoff(paintingAgain);
  assert.equal(cancelled.phase, 'idle');
  assert.equal(handoff.advanceCoverPainted(cancelled, paintingAgain.seq).shouldDispatchCommit, false);

  // Structural guard: PageFlipTransition.tsx must NEVER call `svActive.set(0)` inside `notifyFlipComplete`
  const src = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/components/PageFlipTransition.tsx'),
    'utf8',
  );
  const notifyBlock = src.slice(
    src.indexOf('const notifyFlipComplete = useCallback('),
    src.indexOf('// Imperative programmatic page-curl turn'),
  );
  assert.match(notifyBlock, /beginHandoff\(/);
  assert.doesNotMatch(
    notifyBlock,
    /svActive\.set\(0\)/,
    'notifyFlipComplete must keep svActive=1 frozen while Phase 1 paints the cover',
  );
});
