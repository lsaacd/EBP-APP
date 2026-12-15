'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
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
  const sandbox = {
    module: mod,
    exports: mod.exports,
    require: (id) => {
      throw new Error(`Unexpected runtime require in pure module: ${id}`);
    },
  };
  vm.runInNewContext(outputText, sandbox, { filename: fullPath });
  return mod.exports;
}

const fit = loadTsModule('himnario/utils/readerLayoutFit.ts');

test('findWidestCandidateLines picks top unique widest lines across verses and choruses', () => {
  const lines = [
    { text: 'La libertad.', isCoro: false },
    { text: '   ', isCoro: false },
    { text: 'Cuando de este mundo tengamos que partir/:/', isCoro: false },
    { text: 'Cuando de este mundo tengamos que partir/:/', isCoro: false }, // duplicate
    { text: 'En el tercer cielo cantan miles de almas', isCoro: true },
    { text: 'Cantad, cantad con el entendimiento,', isCoro: false },
    { text: 'Y tributad loores al Rey;', isCoro: false },
  ];

  const top3 = fit.findWidestCandidateLines(lines, 3);
  assert.equal(top3.length, 3);
  assert.equal(top3[0].text, 'Cuando de este mundo tengamos que partir/:/');
  assert.equal(top3[0].isCoro, false);
  assert.equal(top3[1].text, 'En el tercer cielo cantan miles de almas');
  assert.equal(top3[1].isCoro, true);
  assert.equal(top3[2].text, 'Cantad, cantad con el entendimiento,');
});

test('estimateLineWidthUnits accounts for wide vs narrow glyphs, letter spacing, and word spacing', () => {
  const narrow = fit.estimateLineWidthUnits('iiiiiiiiii');
  const wide = fit.estimateLineWidthUnits('WWWWWWWWWW');
  assert.ok(wide > narrow * 2, 'wide glyphs should weigh significantly more than narrow glyphs');

  const base = fit.estimateLineWidthUnits('Cantad con el entendimiento', 0, 0);
  const tighterLetters = fit.estimateLineWidthUnits('Cantad con el entendimiento', -10, 0);
  const widerLetters = fit.estimateLineWidthUnits('Cantad con el entendimiento', 15, 0);
  const widerWords = fit.estimateLineWidthUnits('Cantad con el entendimiento', 0, 20);
  assert.ok(tighterLetters < base);
  assert.ok(widerLetters > base);
  assert.ok(widerWords > base);
});

test('estimateAutoFitFontSize scales down for long lines, scales up cleanly to cap, and respects bold/margins', () => {
  const longLines = ['Cuando de este mundo tengamos que partir con nuestro buen Salvador'];
  const mediumLines = ['Cantad, cantad con el entendimiento,'];
  const shortLines = ['Santo, santo, santo'];

  const longPx = fit.estimateAutoFitFontSize({
    lines: longLines,
    availableWidth: 345,
    fontStyle: 'serif',
    boldText: false,
  });
  const medPx = fit.estimateAutoFitFontSize({
    lines: mediumLines,
    availableWidth: 345,
    fontStyle: 'serif',
    boldText: false,
  });
  const shortPx = fit.estimateAutoFitFontSize({
    lines: shortLines,
    availableWidth: 345,
    fontStyle: 'serif',
    boldText: false,
  });

  assert.ok(longPx >= fit.MIN_AUTO_FIT_FONT_PX && longPx < medPx, `expected ${longPx} < ${medPx}`);
  assert.ok(medPx < shortPx && shortPx <= fit.MAX_AUTO_FIT_PHONE_PX, `expected ${medPx} < ${shortPx} <= ${fit.MAX_AUTO_FIT_PHONE_PX}`);

  const boldMedPx = fit.estimateAutoFitFontSize({
    lines: mediumLines,
    availableWidth: 345,
    fontStyle: 'serif',
    boldText: true,
  });
  assert.ok(boldMedPx <= medPx, 'bold text should never compute a larger fit size than regular');

  const narrowerWidthPx = fit.estimateAutoFitFontSize({
    lines: mediumLines,
    availableWidth: 280,
    fontStyle: 'serif',
    boldText: false,
  });
  assert.ok(narrowerWidthPx < medPx, 'larger margins / narrower available width should yield smaller font');
});

test('computeExactFitFontSize converts native measured width to exact single-line integer font size', () => {
  // If a line measures 360px at 18pt, it needs <= 337px usable (345 - 8) -> floor(337/360 * 18) = 16pt
  const exact = fit.computeExactFitFontSize({
    measuredWidth: 360,
    probeFontSize: 18,
    availableWidth: 345,
    safetyPx: 8,
  });
  assert.equal(exact, 16);

  // Extremely wide line clamps cleanly to MIN_AUTO_FIT_FONT_PX
  const minClamped = fit.computeExactFitFontSize({
    measuredWidth: 900,
    probeFontSize: 18,
    availableWidth: 300,
  });
  assert.equal(minClamped, fit.MIN_AUTO_FIT_FONT_PX);

  // Very short line clamps cleanly to MAX_AUTO_FIT_PHONE_PX
  const maxClamped = fit.computeExactFitFontSize({
    measuredWidth: 80,
    probeFontSize: 18,
    availableWidth: 345,
  });
  assert.equal(maxClamped, fit.MAX_AUTO_FIT_PHONE_PX);

  // Invalid measurement returns safe fallback
  const fallback = fit.computeExactFitFontSize({
    measuredWidth: 0,
    availableWidth: 345,
  });
  assert.equal(fallback, 22);
});

test('buildAutoFitProbeKey invalidates when hymn lines, font, bold, or spacing changes', () => {
  const c1 = [{ text: 'Señor, mi Dios', isCoro: false }];
  const kBase = fit.buildAutoFitProbeKey({
    candidates: c1,
    fontStyle: 'serif',
    boldText: false,
    letterSpacingPct: 0,
    wordSpacingPct: 0,
  });
  const kBold = fit.buildAutoFitProbeKey({
    candidates: c1,
    fontStyle: 'serif',
    boldText: true,
    letterSpacingPct: 0,
    wordSpacingPct: 0,
  });
  const kFont = fit.buildAutoFitProbeKey({
    candidates: c1,
    fontStyle: 'georgia',
    boldText: false,
    letterSpacingPct: 0,
    wordSpacingPct: 0,
  });
  const kSpacing = fit.buildAutoFitProbeKey({
    candidates: c1,
    fontStyle: 'serif',
    boldText: false,
    letterSpacingPct: -4,
    wordSpacingPct: -16,
  });
  assert.notEqual(kBase, kBold);
  assert.notEqual(kBase, kFont);
  assert.notEqual(kBase, kSpacing);
});

test('ThemeContext, CustomizeReadingSheet, TextSizeSheet, and Hymn Reader wire both layout modes', () => {
  const themeSrc = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/theme/ThemeContext.tsx'),
    'utf8',
  );
  assert.match(themeSrc, /readerAutoFitWidth/);
  assert.match(themeSrc, /readerCenterBlock/);
  assert.match(themeSrc, /setReaderAutoFitWidthState\(DEFAULT_READER_AUTO_FIT_WIDTH\)/);
  assert.match(themeSrc, /setReaderCenterBlockState\(DEFAULT_READER_CENTER_BLOCK\)/);

  const sheetSrc = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/components/CustomizeReadingSheet.tsx'),
    'utf8',
  );
  assert.match(sheetSrc, /customizeAutoFitRow/);
  assert.match(sheetSrc, /customizeCenterBlockRow/);
  assert.match(sheetSrc, /AutoFitMeasureProbe/);
  assert.match(sheetSrc, /previewLinesWrapCentered/);

  const readerSrc = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/app/hymn/[id].tsx'),
    'utf8',
  );
  assert.match(readerSrc, /AutoFitMeasureProbe/);
  assert.match(readerSrc, /centeredLyricsColumn/);
  assert.match(readerSrc, /allHymnLines=\{allHymnLineCandidates\}/);
});
