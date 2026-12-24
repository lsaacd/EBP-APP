'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('../himnario/node_modules/typescript');

const ROOT = path.resolve(__dirname, '..');

function loadReorderByMove() {
  const src = fs.readFileSync(
    path.join(ROOT, 'himnario/components/ReorderPlaylistModal.tsx'),
    'utf8',
  );
  const start = src.indexOf('export function reorderByMove');
  const end = src.indexOf('\nexport default function ReorderPlaylistModal');
  assert.ok(start >= 0 && end > start, 'reorderByMove helper must exist');
  const snippet = src.slice(start, end);
  const js = ts.transpileModule(snippet, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  new Function('exports', 'module', js)(mod.exports, mod);
  return mod.exports.reorderByMove;
}

test('reorderByMove follows SwiftUI IndexSet move(fromOffsets:toOffset:) semantics', () => {
  const reorderByMove = loadReorderByMove();
  const base = ['a', 'b', 'c', 'd', 'e'];

  // Move single item down (a -> after c, SwiftUI destination = 3)
  assert.deepEqual(reorderByMove(base, [0], 3), ['b', 'c', 'a', 'd', 'e']);
  // Move single item up (e -> top, destination = 0)
  assert.deepEqual(reorderByMove(base, [4], 0), ['e', 'a', 'b', 'c', 'd']);
  // Move single item to very end (b -> end, destination = 5)
  assert.deepEqual(reorderByMove(base, [1], 5), ['a', 'c', 'd', 'e', 'b']);
  // Move multiple items together down ([a, b] -> destination = 4)
  assert.deepEqual(reorderByMove(base, [0, 1], 4), ['c', 'd', 'a', 'b', 'e']);
  // No-op when sourceIndices is empty
  assert.deepEqual(reorderByMove(base, [], 2), base);
});
