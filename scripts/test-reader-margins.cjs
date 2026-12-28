const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('../himnario/node_modules/typescript');

const ROOT = path.resolve(__dirname, '..');

function loadTS(relPath) {
  const full = path.join(ROOT, relPath);
  const src = fs.readFileSync(full, 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', outputText);
  fn(require, mod, mod.exports);
  return mod.exports;
}

const margins = loadTS('himnario/utils/readerMargins.ts');

test('margin scale is symmetric (-10% to +10%) with 0% dead center', () => {
  assert.equal(margins.MIN_READER_MARGIN_OFFSET, -10);
  assert.equal(margins.MAX_READER_MARGIN_OFFSET, 10);
  assert.equal(margins.DEFAULT_READER_MARGIN_OFFSET, 0);
  assert.equal(
    (margins.MIN_READER_MARGIN_OFFSET + margins.MAX_READER_MARGIN_OFFSET) / 2,
    margins.DEFAULT_READER_MARGIN_OFFSET,
  );
});

test('reader horizontal padding increases monotonically from -10% (edge-to-edge) to +10% (deep Apple Books margins)', () => {
  for (const width of [375, 390, 430, 780]) {
    const neg10 = margins.computeReaderHorizontalPadding(width, -10, true);
    const zero = margins.computeReaderHorizontalPadding(width, 0, true);
    const pos5 = margins.computeReaderHorizontalPadding(width, 5, true);
    const pos10 = margins.computeReaderHorizontalPadding(width, 10, true);

    assert.equal(neg10, 10, `expected 10pt edge-to-edge at -10% for width ${width}`);
    assert.ok(zero > neg10, `0% (${zero}) should exceed -10% (${neg10})`);
    assert.ok(pos5 > zero, `+5% (${pos5}) should exceed 0% (${zero})`);
    assert.ok(pos10 > pos5, `+10% (${pos10}) should exceed +5% (${pos5})`);
    // Deep margins at +10% should be visibly substantial (~20%+ of screen width per side on phone)
    assert.ok(pos10 >= Math.round(width * 0.2), `+10% (${pos10}) should be >= 20% of width ${width}`);
    // Always leave at least 176pt readable text column
    assert.ok(width - pos10 * 2 >= 176, `text column too narrow at width ${width}`);
  }
});

test('customLayout=false always falls back to balanced 0% base padding', () => {
  assert.equal(
    margins.computeReaderHorizontalPadding(390, 10, false),
    margins.computeReaderHorizontalPadding(390, 0, true),
  );
  assert.equal(
    margins.computeReaderHorizontalPadding(390, -10, false),
    margins.computeReaderHorizontalPadding(390, 0, true),
  );
});

test('normalizeStoredMarginOffset migrates legacy -50..+80 values proportionally into [-10, +10]', () => {
  assert.equal(margins.normalizeStoredMarginOffset(0), 0);
  assert.equal(margins.normalizeStoredMarginOffset(-50), -10);
  assert.equal(margins.normalizeStoredMarginOffset(-25), -5);
  assert.equal(margins.normalizeStoredMarginOffset(80), 10);
  assert.equal(margins.normalizeStoredMarginOffset(40), 5);
  assert.equal(margins.normalizeStoredMarginOffset(-7), -7);
  assert.equal(margins.normalizeStoredMarginOffset(6), 6);
});
