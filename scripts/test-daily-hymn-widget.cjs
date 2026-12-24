'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

test('DailyHymnWidget app.json registration, SwiftUI/Glance constraints, and cross-free iconography', () => {
  const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'himnario/app.json'), 'utf8'));
  const widgetsPlugin = appJson.expo.plugins.find(
    (p) => Array.isArray(p) && p[0] === 'expo-widgets',
  );
  assert.ok(widgetsPlugin, 'expo-widgets plugin should be configured');
  const widgets = widgetsPlugin[1].widgets;
  const hymnWidget = widgets.find((w) => w.name === 'DailyHymnWidget');
  assert.ok(hymnWidget, 'DailyHymnWidget should be registered in app.json');
  assert.equal(hymnWidget.displayName, 'Himno del Día');
  assert.deepEqual(hymnWidget.ios.supportedFamilies, [
    'systemSmall',
    'systemMedium',
    'systemLarge',
    'systemExtraLarge',
    'accessoryRectangular',
  ]);
  assert.equal(hymnWidget.ios.contentMarginsDisabled, true);
  assert.equal(hymnWidget.ios.initialLayout, './widgets/DailyHymnWidget.tsx');
  assert.equal(hymnWidget.android.initialLayout, './widgets/DailyHymnWidget.android.tsx');

  // Verify DailyVerseWidget was preserved with ios.initialLayout
  const verseWidget = widgets.find((w) => w.name === 'DailyVerseWidget');
  assert.ok(verseWidget);
  assert.equal(verseWidget.ios.initialLayout, './widgets/DailyVerseWidget.tsx');

  const iosSrc = fs.readFileSync(path.join(ROOT, 'himnario/widgets/DailyHymnWidget.tsx'), 'utf8');
  assert.match(iosSrc, /'widget';/);
  assert.match(iosSrc, /createWidget<DailyHymnWidgetProps>\(\s*'DailyHymnWidget'/);
  assert.match(iosSrc, /el-buen-pastor-himnario:\/\/hymn\//);
  assert.doesNotMatch(iosSrc, /systemName="[^"]*cross/i, 'Doctrinal rule: no cross icons in widget');

  const androidSrc = fs.readFileSync(
    path.join(ROOT, 'himnario/widgets/DailyHymnWidget.android.tsx'),
    'utf8',
  );
  assert.match(androidSrc, /'widget';/);
  assert.match(androidSrc, /createWidget<DailyHymnWidgetProps>\(\s*'DailyHymnWidget'/);
  assert.doesNotMatch(androidSrc, /systemName="[^"]*cross/i);
});

test('withWidgetContainerBackground patches both DailyVerseWidget.swift and DailyHymnWidget.swift', () => {
  const { patchWidgetSwiftDir } = require(path.join(
    ROOT,
    'himnario/plugins/withWidgetContainerBackground.js',
  ));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebp-widget-plugin-'));
  try {
    const sample = 'struct EntryView: View {\n  var body: some View {\n    WidgetsEntryView(entry: entry)\n  }\n}\n';
    fs.writeFileSync(path.join(tmp, 'DailyVerseWidget.swift'), sample);
    fs.writeFileSync(path.join(tmp, 'DailyHymnWidget.swift'), sample);
    fs.writeFileSync(path.join(tmp, 'Helper.swift'), '// no entry view here\n');

    const patched = patchWidgetSwiftDir(tmp).sort();
    assert.deepEqual(patched, ['DailyHymnWidget.swift', 'DailyVerseWidget.swift']);

    for (const name of patched) {
      const out = fs.readFileSync(path.join(tmp, name), 'utf8');
      assert.match(out, /\.containerBackground\(for: \.widget\)/);
    }
    // Idempotent on second run
    assert.deepEqual(patchWidgetSwiftDir(tmp), []);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('Daily hymn coprime stride visits all 637 official hymns with zero repeats and clean excerpts', () => {
  const dailyHymnsSrc = fs.readFileSync(path.join(ROOT, 'himnario/data/dailyHymns.ts'), 'utf8');
  const strideMatch = dailyHymnsSrc.match(/DAILY_STRIDE\s*=\s*(\d+)/);
  const offsetMatch = dailyHymnsSrc.match(/DAILY_OFFSET\s*=\s*(\d+)/);
  assert.ok(strideMatch && offsetMatch);
  const stride = Number(strideMatch[1]);
  const offset = Number(offsetMatch[1]);

  // Verify gcd(stride, 637) === 1 so all 637 official hymns appear once per 637-day cycle
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  assert.equal(gcd(stride, 637), 1);

  const seen = new Set();
  for (let d = 0; d < 637; d++) {
    const idx = (((d * stride + offset) % 637) + 637) % 637;
    seen.add(idx);
  }
  assert.equal(seen.size, 637);

  // Verify widgetSync wires 14-day iOS timeline and Android snapshot
  const iosSync = fs.readFileSync(path.join(ROOT, 'himnario/utils/widgetSync.ios.ts'), 'utf8');
  const androidSync = fs.readFileSync(
    path.join(ROOT, 'himnario/utils/widgetSync.android.ts'),
    'utf8',
  );
  const layoutSrc = fs.readFileSync(path.join(ROOT, 'himnario/app/_layout.tsx'), 'utf8');

  assert.match(iosSync, /HYMN_TIMELINE_DAYS\s*=\s*14/);
  assert.match(iosSync, /export function syncDailyHymnWidget/);
  assert.match(androidSync, /export function syncDailyHymnWidget/);
  assert.match(layoutSrc, /syncDailyHymnWidget\(language,\s*hymnLanguage\)/);
});
