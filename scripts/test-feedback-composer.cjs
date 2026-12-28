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
      if (id.startsWith('.')) {
        const resolved = path.resolve(path.dirname(fullPath), id);
        for (const candidate of [resolved, `${resolved}.ts`]) {
          if (fs.existsSync(candidate) && fs.statSync(candidate).isFile() && candidate.endsWith('.ts')) {
            return loadTsModule(path.relative(path.join(__dirname, '..'), candidate));
          }
        }
      }
      throw new Error(`Unexpected runtime require in pure module: ${id}`);
    },
  };
  vm.runInNewContext(outputText, sandbox, { filename: fullPath });
  return mod.exports;
}

const composer = loadTsModule('himnario/utils/feedbackComposer.ts');

test('extractHymnSectionTags extracts Title, Verses, and deduplicated Chorus in ES and EN', () => {
  const lyrics = [
    '1. Cristianos todos marchemos\nCon valor y gran fe.',
    'Coro:\nAdelante con Cristo el Señor.',
    '2. Del pesado yugo opresor\nÉl nos vino a librar.',
    'Coro:\nAdelante con Cristo el Señor.',
    '3. Conducid aquellos que tientan\nVan buscando un Dios material.',
  ].join('\n\n');

  assert.deepEqual([...composer.extractHymnSectionTags(lyrics, 'es')], [
    'Título',
    'Estrofa 1',
    'Coro',
    'Estrofa 2',
    'Estrofa 3',
  ]);
  assert.deepEqual([...composer.extractHymnSectionTags(lyrics, 'en')], [
    'Title',
    'Verse 1',
    'Chorus',
    'Verse 2',
    'Verse 3',
  ]);
  assert.deepEqual([...composer.extractHymnSectionTags(undefined, 'es')], ['Título']);
});

test('composeFeedbackSubmission supports 1-tap audio presets and maps missing_audio category', () => {
  const missing = composer.composeFeedbackSubmission({
    baseCategory: 'audio_error',
    audioTagId: 'missing_audio',
    audioTagLabel: 'Falta audio',
    userMessage: '',
    hymnBanner: '#471 · Cristianos Todos Marchemos',
    lang: 'es',
  });
  assert.equal(missing.category, 'missing_audio');
  assert.equal(missing.isReady, true);
  assert.equal(missing.charsRemaining, 0);
  assert.match(missing.message, /Falta audio.*#471/);

  const customAudio = composer.composeFeedbackSubmission({
    baseCategory: 'audio_error',
    audioTagId: 'cuts_out',
    audioTagLabel: 'Se corta',
    userMessage: 'en el minuto 1:15',
    hymnBanner: '#471 · Cristianos Todos Marchemos',
    lang: 'es',
  });
  assert.equal(customAudio.category, 'audio_error');
  assert.equal(customAudio.isReady, true);
  assert.equal(customAudio.message, '[Se corta] en el minuto 1:15');
});

test('composeFeedbackSubmission prefixes lyrics section tag and enforces 10-char minimum', () => {
  const tooShort = composer.composeFeedbackSubmission({
    baseCategory: 'lyrics_error',
    sectionTag: 'Estrofa 3',
    userMessage: 'falta',
    lang: 'es',
  });
  assert.equal(tooShort.isReady, false);
  assert.equal(tooShort.charsRemaining, 5);

  const ready = composer.composeFeedbackSubmission({
    baseCategory: 'lyrics_error',
    sectionTag: 'Estrofa 3',
    userMessage: 'Dice tientan y debe decir intentan',
    lang: 'es',
  });
  assert.equal(ready.category, 'lyrics_error');
  assert.equal(ready.isReady, true);
  assert.equal(ready.charsRemaining, 0);
  assert.equal(ready.message, '[Estrofa 3] Dice tientan y debe decir intentan');
});

test('feedback-sheet wires dual iOS 26 Stack.Toolbar, segmented control, and dynamic quick tags', () => {
  const src = fs.readFileSync(
    path.join(__dirname, '..', 'himnario/app/feedback-sheet.tsx'),
    'utf8',
  );
  assert.match(src, /<Stack\.Toolbar placement="left">/);
  assert.match(src, /<Stack\.Toolbar placement="right">/);
  assert.match(src, /extractHymnSectionTags/);
  assert.match(src, /composeFeedbackSubmission/);
  assert.match(src, /segmentedTrack/);
  assert.match(src, /composerCard/);
});
