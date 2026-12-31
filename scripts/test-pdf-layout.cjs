const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('../himnario/node_modules/typescript');

function loadTs(relPath, deps = {}) {
  const full = path.join(__dirname, '..', relPath);
  const compiled = ts.transpileModule(fs.readFileSync(full, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.React,
    },
  }).outputText;
  const mod = { exports: {} };
  const req = (name) => {
    if (Object.prototype.hasOwnProperty.call(deps, name)) return deps[name];
    if (name.startsWith('.')) {
      const resolved = path.resolve(path.dirname(full), name);
      for (const candidate of [resolved, `${resolved}.ts`]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile() && candidate.endsWith('.ts')) {
          return loadTs(path.relative(path.join(__dirname, '..'), candidate), deps);
        }
      }
      return require(resolved);
    }
    return require(path.join(__dirname, '../himnario/node_modules', name));
  };
  new Function('require', 'module', 'exports', compiled)(req, mod, mod.exports);
  return mod.exports;
}

const pdfLayout = loadTs('himnario/utils/pdfLayout.ts');
const deepLinks = loadTs('himnario/utils/deepLinks.ts');

const HYMN_1 = {
  id: '1',
  number: '1',
  title: 'He Aquí Que Tú Eres Hermoso',
  author: 'Anónimo',
  categories: ['Adoración'],
  lyrics: [
    'He aquí que tú eres hermoso,\nOh Redentor Jesús, mi bienhechor!\nTú me impartiste de tu amor,\nSacando a mi alma del error.\nMi amado es blanco y rubio,\nY señalado entre diez mil;\nY su cabeza cual fino oro,\nY su esplendor es como el sol.',
    'CORO\nCantar de los cantares,\nCanta tu pueblo;\nEres hermoso, santo Cordero.\nDentro de mi alma estás\nMarcado, en mi corazón;\nTu amor es dulce a mi ser.',
    'Mi Redentor, El es muy hermoso,\nY con su amor llena mi corazón;\nY en los brazos de Jesús\nToma placer mi corazón\nComo el pastor toma su oveja\nAsí Jesús mostró su amor;\nY ahora exclamó en altavoz:\n¡Vivo feliz en mi Jesús!',
    'Yo soy de Cristo y Cristo es mío,\nEl testimonio Cristo ya lo dio;\nPorque marcado está en mi ser\nY yo marcado estoy en El.\nPuedo decir que yo soy de mi amado,\nPues ya su sello puso en mí;\nY si yo vivo es para Cristo,\nY si yo muero es para El.',
  ].join('\n\n'),
};

test('PDF defaults enforce 1 column, Letter paper, and Title + Lyrics only (no eyebrow, divider, meta, or footer)', () => {
  const d = pdfLayout.PDF_DEFAULT_OPTIONS;
  assert.equal(d.format, 'single');
  assert.equal(d.columns, 1);
  assert.equal(d.paper, 'letter');
  assert.equal(d.fitOnePage, true);
  assert.equal(d.includeTitle, true);
  assert.equal(d.includeEyebrow, false);
  assert.equal(d.includeRule, false);
  assert.equal(d.includeMeta, false);
  assert.equal(d.includeFooter, false);
  // Long 31-line Hymn 1 must stay 1 column by default
  assert.equal(pdfLayout.defaultColumnsFor(HYMN_1), 1);

  const plan = pdfLayout.buildPdfPlan(HYMN_1, d);
  assert.equal(plan.colCount, 1);
  assert.equal(plan.pages.length, 1);

  const payload = pdfLayout.buildNativePdfPayload(HYMN_1, plan, d, 'es');
  assert.equal(payload.pageWidth, 612);
  assert.equal(payload.pageHeight, 792);
  const ops = payload.pages[0].ops;
  assert.equal(ops.filter((o) => o.kind === 'line').length, 0, 'Default Title + Lyrics sheet must have no divider line');
  assert.ok(ops.some((o) => o.kind === 'text' && o.text.includes('He Aquí Que Tú Eres Hermoso')));
  assert.ok(!ops.some((o) => o.kind === 'text' && o.text.includes('HIMNARIO EL BUEN PASTOR')));
  assert.ok(!ops.some((o) => o.kind === 'text' && o.text.includes('himnarioebp.com')));
});

test('Paper dimensions notes include accurate inches and millimeters for Letter and A4 in 1-page and 2-up modes', () => {
  assert.equal(pdfLayout.paperDimensionsNote('letter', 'single', 'es'), '8.5 × 11 in (215.9 × 279.4 mm)');
  assert.equal(pdfLayout.paperDimensionsNote('a4', 'single', 'es'), '8.27 × 11.69 in (210 × 297 mm)');
  assert.match(pdfLayout.paperDimensionsNote('letter', 'two-up', 'es'), /11 × 8\.5 in.*5\.5 × 8\.5 in/);
  assert.match(pdfLayout.paperDimensionsNote('a4', 'two-up', 'en'), /11\.69 × 8\.27 in.*5\.85 × 8\.27 in/);

  const a4Single = pdfLayout.pageGeometry('single', 'a4');
  assert.equal(a4Single.w, 595.28);
  assert.equal(a4Single.h, 841.89);
  const a4TwoUp = pdfLayout.pageGeometry('two-up', 'a4');
  assert.equal(a4TwoUp.w, 841.89);
  assert.equal(a4TwoUp.h, 595.28);
});

test('Manual 2-column mode balances stanzas across both columns instead of leaving column 2 empty', () => {
  const opts = { ...pdfLayout.PDF_DEFAULT_OPTIONS, columns: 2 };
  const plan = pdfLayout.buildPdfPlan(HYMN_1, opts);
  assert.equal(plan.pages.length, 1);
  assert.equal(plan.pages[0].cols[0].length, 2);
  assert.equal(plan.pages[0].cols[1].length, 2);
});

test('Multi-page large print paginates cleanly when fitOnePage is unchecked and honors optional toggles + mono ink', () => {
  const opts = {
    ...pdfLayout.PDF_DEFAULT_OPTIONS,
    fitOnePage: false,
    fontSize: 24,
    leading: 1.8,
    ink: 'mono',
    includeEyebrow: true,
    includeRule: true,
    includeMeta: true,
    includeFooter: true,
  };
  const plan = pdfLayout.buildPdfPlan(HYMN_1, opts);
  assert.ok(plan.pages.length > 1, 'Expected multi-page layout at 24pt with fitOnePage disabled');
  assert.equal(plan.fontSize, 24);

  const payload = pdfLayout.buildNativePdfPayload(HYMN_1, plan, opts, 'es');
  assert.equal(payload.pages.length, plan.pages.length);
  const allOps = payload.pages.flatMap((p) => p.ops);
  assert.ok(allOps.some((o) => o.kind === 'line'), 'Expected divider line when includeRule is true');
  assert.ok(allOps.some((o) => o.kind === 'text' && o.text.includes('HIMNARIO EL BUEN PASTOR')));
  assert.ok(allOps.some((o) => o.kind === 'text' && o.text.includes('himnarioebp.com')));
  assert.ok(!allOps.some((o) => o.color === '#6e1619'), 'Monochrome ink must not emit burgundy colors');

  const svgs = pdfLayout.buildPdfPageSvgs(
    HYMN_1,
    plan,
    opts,
    { editorial: 'Georgia', classic: 'Georgia', modern: 'Helvetica', ui: 'Helvetica' },
    'es',
  );
  assert.equal(svgs.length, plan.pages.length);
  const html = pdfLayout.buildPdfHtml(svgs, plan);
  assert.ok(html.includes('page-break-after:always'));
});

test('findMaxOnePageSize fits Hymn 1 onto 1 page and sanitizePdfOptions rejects untrusted inputs', () => {
  const best = pdfLayout.findMaxOnePageSize(HYMN_1, pdfLayout.PDF_DEFAULT_OPTIONS, 30);
  assert.ok(best >= 10 && best <= 30);
  const checkPlan = pdfLayout.buildPdfPlan(HYMN_1, { ...pdfLayout.PDF_DEFAULT_OPTIONS, fontSize: best });
  assert.equal(checkPlan.fitsOnePage, true);

  const clean = pdfLayout.sanitizePdfOptions({
    format: 'evil',
    columns: 9,
    paper: 'ledger',
    font: 'ComicSans',
    fontSize: 999,
    leading: -5,
    includeRule: 'yes',
  });
  assert.equal(clean.format, 'single');
  assert.equal(clean.columns, 1);
  assert.equal(clean.paper, 'letter');
  assert.equal(clean.font, 'editorial');
  assert.equal(clean.fontSize, pdfLayout.PDF_MAX_FONT);
  assert.equal(clean.leading, pdfLayout.PDF_MIN_LEADING);
  assert.equal(clean.includeRule, false);
});

test('Himnario, Bloque, repeat marks, bold text, letter spacing, and margins render accurately in PDF ops', () => {
  const HYMN_REPEAT = {
    ...HYMN_1,
    lyrics: '1\n/:/ Santo, Santo, Santo /: /\nEn la patria celestial\n\nCORO\n/:/ Gloria al Cordero /:/\nPor toda la eternidad',
  };

  // 1. Himnario layout: inline hymn number on title + hanging verse/CORO: gutter + :: repeat marks + bold
  const hymnalOpts = pdfLayout.sanitizePdfOptions({
    stanzaLayout: 'hymnal',
    align: 'left',
    verseNumberStyle: 'margin',
    chorusStyle: 'margin',
    repeatMarkStyle: 'colons',
    boldText: true,
    letterSpacingPct: 10,
    marginOffset: 6,
  });
  const hymnalPlan = pdfLayout.buildPdfPlan(HYMN_REPEAT, hymnalOpts);
  assert.equal(hymnalPlan.showInlineTitleNumber, true);
  assert.ok(hymnalPlan.gutterW > 0, 'Expected non-zero hanging gutter width in Himnario mode');
  assert.ok(hymnalPlan.page.padX > 44, 'Positive marginOffset should widen horizontal margins');
  const hymnalPayload = pdfLayout.buildNativePdfPayload(HYMN_REPEAT, hymnalPlan, hymnalOpts, 'es');
  const ops = hymnalPayload.pages[0].ops;
  assert.ok(
    ops.some((o) => o.kind === 'text' && o.text.startsWith('1\u00A0\u00A0He Aquí')),
    'Himnario title should include inline hymn number to the left',
  );
  assert.ok(
    ops.some((o) => o.kind === 'text' && o.text === 'CORO:' && o.align === 'right'),
    'Himnario chorus should render right-aligned hanging CORO: label',
  );
  assert.ok(
    ops.some((o) => o.kind === 'text' && o.text.includes('::') && o.bold === true),
    'Repeat marks should convert to :: and honor boldText',
  );

  // 2. Bloque layout with slashes (//) and centered chorus
  const blockOpts = pdfLayout.sanitizePdfOptions({
    stanzaLayout: 'block',
    align: 'left',
    verseNumberStyle: 'top',
    chorusStyle: 'center',
    repeatMarkStyle: 'slashes',
    marginOffset: -5,
  });
  const blockPlan = pdfLayout.buildPdfPlan(HYMN_REPEAT, blockOpts);
  assert.equal(blockPlan.useBlockCenter, true);
  assert.ok(blockPlan.blockOffsetX > 0, 'Bloque layout should optically center the stanza block');
  assert.ok(blockPlan.page.padX < 44, 'Negative marginOffset should tighten horizontal margins');
  const blockPayload = pdfLayout.buildNativePdfPayload(HYMN_REPEAT, blockPlan, blockOpts, 'es');
  const blockOps = blockPayload.pages[0].ops;
  assert.ok(
    blockOps.some((o) => o.kind === 'text' && o.text.includes('//') && o.italic === true && o.align === 'center'),
    'Centered chorus with slashes should emit centered italic // lines',
  );
});

test('Mobile security hardening enforces trusted R2 avatar allowlist and safe deep-link IDs', () => {
  const avatarSrc = fs.readFileSync(path.join(__dirname, '../himnario/components/UserAvatar.tsx'), 'utf8');
  assert.ok(avatarSrc.includes("https://audio.himnarioebp.com/"), 'UserAvatar must allowlist R2 CDN origin');
  assert.ok(avatarSrc.includes('sanitizeTrustedAvatarUri'), 'UserAvatar must use sanitizeTrustedAvatarUri');

  assert.equal(deepLinks.resolveDeepLinkPath('https://himnarioebp.com/member/?id=abc-12345678'), '/member/abc-12345678');
  assert.equal(deepLinks.resolveDeepLinkPath('https://himnarioebp.com/member/?id=bad..%2Fprobe'), '/(tabs)/home');
  assert.equal(deepLinks.resolveDeepLinkPath('https://himnarioebp.com/churches/bad..%2Fprobe'), '/churches');
  assert.equal(deepLinks.resolveDeepLinkPath('https://himnarioebp.com/churches/?id=church-riverbank-ca'), '/churches?id=church-riverbank-ca');
});

test('All local iOS Swift Expo modules exist with valid autolinking metadata and are included by .easignore', () => {
  const modules = [
    { dir: 'apple-look-around', pod: 'AppleLookAround.podspec', swift: 'AppleLookAroundModule.swift', modName: 'AppleLookAroundModule' },
    { dir: 'native-pdf-kit', pod: 'NativePdfKit.podspec', swift: 'NativePdfKitModule.swift', modName: 'NativePdfKitModule' },
    { dir: 'external-projector', pod: 'ExternalProjector.podspec', swift: 'ExternalProjectorModule.swift', modName: 'ExternalProjectorModule' },
    { dir: 'reader-orientation', pod: 'ReaderOrientation.podspec', swift: 'ReaderOrientationModule.swift', modName: 'ReaderOrientationModule' },
    { dir: 'native-hymn-list', pod: 'NativeHymnList.podspec', swift: 'NativeHymnListModule.swift', modName: 'NativeHymnListModule' },
    { dir: 'airplay-route-picker', pod: 'AirplayRoutePicker.podspec', swift: 'AirplayRoutePickerModule.swift', modName: 'AirplayRoutePickerModule' },
    { dir: 'home-quick-actions', pod: 'HomeQuickActions.podspec', swift: 'HomeQuickActionsModule.swift', modName: 'HomeQuickActionsModule' },
  ];
  for (const m of modules) {
    const base = path.join(__dirname, '../himnario/modules', m.dir);
    assert.ok(fs.existsSync(path.join(base, 'package.json')), `${m.dir} missing package.json`);
    assert.ok(fs.existsSync(path.join(base, 'index.ts')), `${m.dir} missing index.ts`);
    assert.ok(fs.existsSync(path.join(base, 'ios', m.pod)), `${m.dir} missing ${m.pod}`);
    assert.ok(fs.existsSync(path.join(base, 'ios', m.swift)), `${m.dir} missing ${m.swift}`);
    const cfg = JSON.parse(fs.readFileSync(path.join(base, 'expo-module.config.json'), 'utf8'));
    const iosCfg = cfg.ios || cfg.apple;
    assert.ok(iosCfg && iosCfg.modules.includes(m.modName), `${m.dir} config must export ${m.modName}`);
  }
  const easignore = fs.readFileSync(path.join(__dirname, '../.easignore'), 'utf8');
  assert.ok(easignore.includes('/ios/'), '.easignore /ios/ rule must remain anchored');
  assert.ok(easignore.includes('/himnario/ios/'), '.easignore /himnario/ios/ rule must remain anchored');
});

test('Top-left official EBP crest & logo emblems place cleanly without overlapping title, work in 2-up, and wire PNG export', () => {
  const assets = {
    crestUri: 'file:///bundle/EBP-LOGO1.png',
    logoUri: 'file:///bundle/ebp-logo-emblem.png',
    logoMonoUri: 'file:///bundle/ebp-logo-emblem-mono.png',
  };

  // Default emblem is none
  assert.equal(pdfLayout.PDF_DEFAULT_OPTIONS.emblem, 'none');
  const cleanNone = pdfLayout.sanitizePdfOptions({ emblem: 'invalid' });
  assert.equal(cleanNone.emblem, 'none');

  // Crest in top-left of single page: small proportion (~34.8x50pt), centered title clears it horizontally
  const crestOpts = pdfLayout.sanitizePdfOptions({ emblem: 'crest', ink: 'classic' });
  const crestPlan = pdfLayout.buildPdfPlan(HYMN_1, crestOpts);
  assert.ok(crestPlan.emblemRect, 'Expected emblemRect for crest');
  assert.equal(crestPlan.emblemRect.x, crestPlan.page.padX);
  assert.ok(crestPlan.emblemRect.height <= 52 && crestPlan.emblemRect.width <= 38, 'Crest must stay small and refined');
  assert.ok(crestPlan.headerX > crestPlan.emblemRect.x + crestPlan.emblemRect.width, 'Header text must clear top-left crest');
  assert.ok(crestPlan.headerBottomY > crestPlan.emblemRect.y + crestPlan.emblemRect.height, 'Stanzas must start cleanly below crest');

  const crestPayload = pdfLayout.buildNativePdfPayload(HYMN_1, crestPlan, crestOpts, 'es', assets);
  const crestImgOps = crestPayload.pages[0].ops.filter((o) => o.kind === 'image');
  assert.equal(crestImgOps.length, 1);
  assert.equal(crestImgOps[0].uri, assets.crestUri);
  assert.equal(crestImgOps[0].grayscale, undefined);

  // Two-up with EBP Logo in monochrome ink emits 2 image ops using mono logo asset
  const logoTwoUpOpts = pdfLayout.sanitizePdfOptions({ emblem: 'logo', format: 'two-up', ink: 'mono' });
  const logoTwoUpPlan = pdfLayout.buildPdfPlan(HYMN_1, logoTwoUpOpts);
  const logoPayload = pdfLayout.buildNativePdfPayload(HYMN_1, logoTwoUpPlan, logoTwoUpOpts, 'es', assets);
  const logoImgOps = logoPayload.pages[0].ops.filter((o) => o.kind === 'image');
  assert.equal(logoImgOps.length, 2, 'Two-up mode must place emblem on both left and right half-sheet copies');
  assert.equal(logoImgOps[0].uri, assets.logoMonoUri);
  assert.ok(logoImgOps[1].x > logoTwoUpPlan.page.copyW, 'Second copy emblem must be offset into right half-sheet');

  // SVG fallback emits <image> tags
  const svgs = pdfLayout.buildPdfPageSvgs(
    HYMN_1,
    crestPlan,
    crestOpts,
    { editorial: 'Georgia', classic: 'Georgia', modern: 'Helvetica', ui: 'Helvetica' },
    'es',
    assets,
  );
  assert.ok(svgs[0].includes('<image '), 'SVG fallback must render <image> op for emblem');

  // NativePdfKitModule supports image draw ops, PNG rendering, and multi-file Share Sheet
  const swiftSrc = fs.readFileSync(path.join(__dirname, '../himnario/modules/native-pdf-kit/ios/NativePdfKitModule.swift'), 'utf8');
  assert.match(swiftSrc, /AsyncFunction\("renderPdfToPngs"\)/);
  assert.match(swiftSrc, /AsyncFunction\("shareFiles"\)/);
  assert.match(swiftSrc, /if kind == "image"/);
  assert.match(swiftSrc, /CIColorControls/);

  // Official trimmed PNG assets exist
  assert.ok(fs.existsSync(path.join(__dirname, '../himnario/assets/images/EBP-LOGO1.png')));
  assert.ok(fs.existsSync(path.join(__dirname, '../himnario/assets/images/ebp-logo-emblem.png')));
  assert.ok(fs.existsSync(path.join(__dirname, '../himnario/assets/images/ebp-logo-emblem-mono.png')));

  // ShareSheet label shows PDF / PNG
  const langSrc = fs.readFileSync(path.join(__dirname, '../himnario/context/LanguageContext.tsx'), 'utf8');
  assert.match(langSrc, /shareSheetCreatePdf:\s*"Crear PDF \/ PNG"/);
  assert.match(langSrc, /shareSheetCreatePdf:\s*"Create PDF \/ PNG"/);
});
