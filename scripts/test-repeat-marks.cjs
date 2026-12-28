const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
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

function loadWebCustomizeReading() {
  const code = fs.readFileSync(path.join(ROOT, 'docs/js/customize-reading.js'), 'utf8');
  const sandbox = {
    window: {
      addEventListener() {},
      innerWidth: 1200,
    },
    document: {
      documentElement: { lang: 'es' },
      body: { classList: { contains: () => false }, appendChild() {} },
    },
  };
  vm.runInNewContext(code, sandbox);
  return sandbox.window.EBPCustomizeReading;
}

const mobile = loadTS('himnario/utils/repeatMarks.ts');
const web = loadWebCustomizeReading();

test('formatRepeatMarks converts all 2x repeat variants cleanly across all 3 styles', () => {
  const cases = [
    ['/:/Cristo el Salvador/:/', '//Cristo el Salvador//', '::Cristo el Salvador::'],
    ['//:Jesús Maestro\nTen misericordia: //', '//Jesús Maestro\nTen misericordia//', '::Jesús Maestro\nTen misericordia::'],
    ['/: Oh día feliz: /', '// Oh día feliz//', ':: Oh día feliz::'],
    ['“::Anda niégate a ti mismo::”', '“//Anda niégate a ti mismo//”', '“::Anda niégate a ti mismo::”'],
    ['CORO: /:/ No tienes excusa /:/', 'CORO: // No tienes excusa //', 'CORO: :: No tienes excusa ::'],
    ['CHORUS: //: Come to the light: //', 'CHORUS: // Come to the light//', 'CHORUS: :: Come to the light::'],
  ];

  for (const [input, expectedSlashes, expectedColons] of cases) {
    assert.equal(mobile.formatRepeatMarks(input, 'slashes'), expectedSlashes);
    assert.equal(web.formatRepeatMarks(input, 'slashes'), expectedSlashes);

    assert.equal(mobile.formatRepeatMarks(input, 'colons'), expectedColons);
    assert.equal(web.formatRepeatMarks(input, 'colons'), expectedColons);

    // Round-trip back to default /:/ matches identically between mobile & web
    const backMobile = mobile.formatRepeatMarks(expectedColons, 'slash-colon');
    const backWeb = web.formatRepeatMarks(expectedColons, 'slash-colon');
    assert.equal(backMobile, backWeb);
    assert.equal(mobile.formatRepeatMarks(backMobile, 'slashes'), expectedSlashes);
  }
});

test('formatRepeatMarks preserves URLs, 3x/4x repeat slashes, and CORO/CHORUS labels', () => {
  const sample =
    'CORO: ////Alabaré//// ///Amén///\nVer https://himnarioebp.com/hymn/32/';
  for (const style of ['slash-colon', 'slashes', 'colons']) {
    assert.equal(mobile.formatRepeatMarks(sample, style), sample);
    assert.equal(web.formatRepeatMarks(sample, style), sample);
  }
});

test('formatRepeatMarks handles every single hymn in Spanish & English cleanly with zero leftover fragments', () => {
  const esRaw = fs.readFileSync(path.join(ROOT, 'himnario/data/alabanzasPaginas.js'), 'utf8');
  let count = 0;
  for (const match of esRaw.matchAll(/`([\s\S]*?)`/g)) {
    const lyrics = match[1].replace(/\\n/g, '\n');
    count += 1;
    for (const style of ['slash-colon', 'slashes', 'colons']) {
      const mOut = mobile.formatRepeatMarks(lyrics, style);
      const wOut = web.formatRepeatMarks(lyrics, style);
      assert.equal(mOut, wOut, `Mobile/web mismatch on hymn #${count} (${style})`);
      assert.ok(
        !/(?:CORO|CHORUS)::|(?:CORO|CHORUS):\/|\/:(?!\/)|(?<!\/):\//i.test(mOut),
        `Broken repeat fragment on hymn #${count} (${style}): ${mOut.slice(0, 120)}`,
      );
    }
  }
  assert.ok(count >= 760, `Expected >= 760 lyrics blocks, scanned ${count}`);
});
