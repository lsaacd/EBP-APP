/**
 * Regression guard: ensures no platform-suffixed module (`*.ios.ts(x)` or
 * `*.android.ts(x)`) re-exports or imports its own base filename (`./Foo`),
 * which Metro resolves back to the platform file itself causing a circular
 * undefined export and an instant native crash in production Hermes.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', 'himnario');
const PLATFORM_RE = /^(.+)\.(ios|android)\.(ts|tsx|js|jsx)$/;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.expo' || entry.name === 'dist' || entry.name === 'ios' || entry.name === 'android') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (PLATFORM_RE.test(entry.name)) out.push(full);
  }
  return out;
}

const platformFiles = walk(ROOT);
const violations = [];

for (const file of platformFiles) {
  const name = path.basename(file);
  const match = name.match(PLATFORM_RE);
  if (!match) continue;
  const baseName = match[1];
  const src = fs.readFileSync(file, 'utf8');
  // Strip single-line `import type ...` and `export type ...` statements (erased at runtime)
  const runtimeSrc = src
    .split(/\r?\n/)
    .filter((line) => !/^\s*(?:import|export)\s+type\b/.test(line))
    .join('\n');
  // Match runtime import/export `from './BaseName'` or `require('./BaseName')` (without explicit extension)
  const selfImportRe = new RegExp(
    `(?:from\\s+|require\\s*\\(\\s*)['"]\\.\\/${baseName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]`,
    'g',
  );
  if (selfImportRe.test(runtimeSrc)) {
    violations.push(path.relative(ROOT, file));
  }
}

assert.deepStrictEqual(
  violations,
  [],
  `Found circular platform self-imports (Metro resolves './BaseName' back to itself!): ${violations.join(', ')}`,
);

console.log(`PASS test-platform-self-imports (${platformFiles.length} platform files checked, 0 circular self-imports)`);
