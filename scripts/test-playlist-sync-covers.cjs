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

const {
  stripLocalPlaylistCovers,
  preserveLocalPlaylistCovers,
} = loadTsModule('himnario/utils/playlistSyncMerge.ts');

test('stripLocalPlaylistCovers omits device-local coverUri so covers never upload or dirty cloud sync', () => {
  const local = [
    {
      id: 'pl-1',
      name: 'Domingo',
      hymnIds: ['1', '3', '178'],
      createdAt: 1700000000000,
      coverUri: 'file:///var/mobile/Documents/playlist-covers/cover_123.jpg',
    },
    {
      id: 'pl-2',
      name: 'Aleluya',
      hymnIds: ['10'],
      createdAt: 1700000001000,
    },
  ];
  const stripped = stripLocalPlaylistCovers(local);
  assert.deepEqual(stripped, [
    { id: 'pl-1', name: 'Domingo', hymnIds: ['1', '3', '178'], createdAt: 1700000000000 },
    { id: 'pl-2', name: 'Aleluya', hymnIds: ['10'], createdAt: 1700000001000 },
  ]);
  assert.equal('coverUri' in stripped[0], false);
});

test('preserveLocalPlaylistCovers retains on-device covers by playlist id across cloud sync pulls', () => {
  const existingLocal = [
    {
      id: 'pl-1',
      name: 'Domingo',
      hymnIds: ['1', '3'],
      createdAt: 1700000000000,
      coverUri: 'file:///var/mobile/Documents/playlist-covers/cover_123.jpg',
    },
    {
      id: 'pl-deleted',
      name: 'Old',
      hymnIds: [],
      createdAt: 1600000000000,
      coverUri: 'file:///var/mobile/Documents/playlist-covers/cover_old.jpg',
    },
  ];
  const incomingCloud = [
    { id: 'pl-1', name: 'Domingo (Updated)', hymnIds: ['1', '3', '178'], createdAt: 1700000000000 },
    { id: 'pl-new', name: 'Culto', hymnIds: ['44'], createdAt: 1700000009000 },
  ];

  const merged = preserveLocalPlaylistCovers(incomingCloud, existingLocal);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].name, 'Domingo (Updated)');
  assert.deepEqual(merged[0].hymnIds, ['1', '3', '178']);
  assert.equal(
    merged[0].coverUri,
    'file:///var/mobile/Documents/playlist-covers/cover_123.jpg',
  );
  assert.equal(merged[1].coverUri, undefined);
});
