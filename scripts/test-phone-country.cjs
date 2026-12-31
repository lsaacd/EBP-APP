const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require(path.join(__dirname, '..', 'himnario', 'node_modules', 'typescript'));

function loadTs(relPath) {
  const fullPath = path.join(__dirname, '..', relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
    fileName: fullPath,
  }).outputText;
  const mod = { exports: {} };
  const sandbox = {
    module: mod,
    exports: mod.exports,
    URL,
    require(id) {
      throw new Error(`Unexpected require in pure module: ${id}`);
    },
  };
  vm.runInNewContext(transpiled, sandbox, { filename: fullPath });
  return mod.exports;
}

const phoneMod = loadTs('himnario/data/countryCallingCodes.ts');

test('country lookup resolves Colombia (including "Columbia" spelling), USA, Mexico, Guatemala, Spain', () => {
  assert.equal(phoneMod.findCountryByName('Colombia')?.dial, '57');
  assert.equal(phoneMod.findCountryByName('Columbia')?.iso, 'CO');
  assert.equal(phoneMod.findCountryByName('Estados Unidos')?.dial, '1');
  assert.equal(phoneMod.findCountryByName('USA')?.iso, 'US');
  assert.equal(phoneMod.findCountryByName('Mexico')?.dial, '52');
  assert.equal(phoneMod.findCountryByName('México')?.iso, 'MX');
  assert.equal(phoneMod.findCountryByName('Guatemala')?.dial, '502');
  assert.equal(phoneMod.findCountryByName('España')?.dial, '34');
  assert.equal(phoneMod.findCountryByName('República Dominicana')?.iso, 'DO');
});

test('searchCountries supports accents, calling codes (+57, 502), and typo aliases (columbia)', () => {
  const byTypo = phoneMod.searchCountries('columbia', 'es');
  assert.equal(byTypo[0]?.iso, 'CO');
  assert.equal(byTypo[0]?.dial, '57');

  const byDial = phoneMod.searchCountries('+57', 'es');
  assert.equal(byDial[0]?.iso, 'CO');

  const byDialPlain = phoneMod.searchCountries('502', 'es');
  assert.equal(byDialPlain[0]?.iso, 'GT');

  const byNoAccent = phoneMod.searchCountries('mexico', 'es');
  assert.equal(byNoAccent[0]?.iso, 'MX');
});

test('live formatting and international composition produce Worker-valid E.164 strings', () => {
  const us = phoneMod.findCountryByIso('US');
  const co = phoneMod.findCountryByIso('CO');
  const mx = phoneMod.findCountryByIso('MX');
  const gt = phoneMod.findCountryByIso('GT');

  assert.equal(phoneMod.composeInternationalPhone(us, ''), '');
  assert.equal(phoneMod.composeInternationalPhone(co, ''), '');

  const usFull = phoneMod.composeInternationalPhone(us, '4083750157');
  assert.equal(usFull, '+1 (408) 375-0157');
  assert.equal(phoneMod.isValidOptionalChurchPhone(usFull), true);

  const coFull = phoneMod.composeInternationalPhone(co, '3005550140');
  assert.equal(coFull, '+57 300 555 0140');
  assert.equal(phoneMod.isValidOptionalChurchPhone(coFull), true);

  const mxCdmx = phoneMod.composeInternationalPhone(mx, '5512345678');
  assert.equal(mxCdmx, '+52 55 1234 5678');
  assert.equal(phoneMod.isValidOptionalChurchPhone(mxCdmx), true);

  const gtFull = phoneMod.composeInternationalPhone(gt, '55123456');
  assert.equal(gtFull, '+502 5512 3456');
  assert.equal(phoneMod.isValidOptionalChurchPhone(gtFull), true);

  // Worker cleanPhone regex parity: /^[+0-9()\s.-]{5,32}$/ with >= 7 digits
  for (const composed of [usFull, coFull, mxCdmx, gtFull]) {
    assert.match(composed, /^[+0-9()\s.-]{5,32}$/);
    assert.ok(composed.replace(/\D/g, '').length >= 7);
  }
});

test('parseStoredPhone detects pasted international prefixes, NANP regions, and local numbers', () => {
  const us = phoneMod.findCountryByIso('US');
  const co = phoneMod.findCountryByIso('CO');

  const pastedCo = phoneMod.parseStoredPhone('+57 310 555 1234', us);
  assert.equal(pastedCo.country.iso, 'CO');
  assert.equal(pastedCo.nationalDigits, '3105551234');
  assert.equal(pastedCo.formattedNational, '310 555 1234');

  const pastedGt = phoneMod.parseStoredPhone('+502 5512-3456', us);
  assert.equal(pastedGt.country.iso, 'GT');
  assert.equal(pastedGt.nationalDigits, '55123456');

  const pastedPr = phoneMod.parseStoredPhone('+1 (787) 555-0140', us);
  assert.equal(pastedPr.country.iso, 'PR');
  assert.equal(pastedPr.nationalDigits, '7875550140');

  const quickTypeUs = phoneMod.parseStoredPhone('(408) 375-0157', us);
  assert.equal(quickTypeUs.country.iso, 'US');
  assert.equal(quickTypeUs.nationalDigits, '4083750157');
  assert.equal(quickTypeUs.hadInternationalPrefix, false);

  const localCo = phoneMod.parseStoredPhone('3005550140', co);
  assert.equal(localCo.country.iso, 'CO');
  assert.equal(localCo.formattedNational, '300 555 0140');
});

test('optional church contact validators match Worker rules cleanly', () => {
  assert.equal(phoneMod.isValidOptionalChurchPhone(''), true);
  assert.equal(phoneMod.isValidOptionalChurchPhone('+57 300'), false);
  assert.equal(phoneMod.isValidOptionalChurchPhone('+57 300 555 0140'), true);

  assert.equal(phoneMod.isValidOptionalChurchEmail(''), true);
  assert.equal(phoneMod.isValidOptionalChurchEmail('iglesia@'), false);
  assert.equal(phoneMod.isValidOptionalChurchEmail('info@iglesia.org'), true);

  assert.equal(phoneMod.isValidOptionalChurchWebsite(''), true);
  assert.equal(phoneMod.isValidOptionalChurchWebsite('not-a-domain'), false);
  assert.equal(phoneMod.isValidOptionalChurchWebsite('himnarioebp.com'), true);
  assert.equal(phoneMod.isValidOptionalChurchWebsite('https://facebook.com/iglesia'), true);
});

test('buildCountryPickerSections pins preferred country first without duplicates', () => {
  const { suggested, all } = phoneMod.buildCountryPickerSections('es', 'FR');
  assert.equal(suggested[0]?.iso, 'FR');
  assert.equal(new Set(suggested.map((c) => c.iso)).size, suggested.length);
  assert.ok(all.length > 150);
  assert.equal(new Set(all.map((c) => c.iso)).size, all.length);
});
