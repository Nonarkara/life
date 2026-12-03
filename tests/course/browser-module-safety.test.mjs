// Every file under dist/ is copied verbatim into the published tree by
// scripts/build.mjs. A module that imports a Node builtin cannot load in a
// browser: the import fails before any of its code runs.
//
// This guard exists because a loader once read its data with node:fs at
// import time. It passed every unit test — the tests ran in Node — and it
// would have broken the real browser build the moment a product module
// imported it. The constraint was never in the model, so the gate was green.
//
// This test must be seen red before it is trusted: add a node: import to any
// dist/ file and this must fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync, statSync} from 'node:fs';

const roots = ['dist'];
const files = [];
const walk = dir => {
  for (const entry of readdirSync(dir, {withFileTypes: true})) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith('.js')) files.push(path);
  }
};
for (const root of roots) {
  try {
    statSync(root);
  } catch {
    continue;
  }
  walk(root);
}

const NODE_BUILTIN = /(?:^|[^\w])(?:import|export)\s[^;]*?from\s*['"]node:|require\(\s*['"]node:|import\(\s*['"]node:/;
const NODE_GLOBALS = /\b(?:__dirname|__filename)\b/;

test('dist/ holds modules that a browser can actually load', () => {
  assert.ok(files.length > 20, `dist/ should hold published modules, found ${files.length}`);
  const offenders = [];
  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    const problems = [];
    if (NODE_BUILTIN.test(source)) problems.push('imports a node: builtin');
    if (NODE_GLOBALS.test(source)) problems.push('uses __dirname/__filename');
    if (problems.length) offenders.push(`${file}: ${problems.join('; ')}`);
  }
  assert.deepEqual(offenders, [], `dist/ modules must load in a browser:\n${offenders.join('\n')}`);
});

test('published course modules do not reach outside their own tree at runtime', () => {
  // A relative import that climbs out of dist/ resolves to a file the
  // published tree does not contain.
  const offenders = [];
  for (const file of files.filter(f => f.startsWith('dist/course/'))) {
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/from\s*['"](\.[^'"]+)['"]/g)) {
      const target = match[1];
      if (target.startsWith('../') && !target.startsWith('../course/') && !target.startsWith('../intake/')) {
        offenders.push(`${file}: ${target}`);
      }
    }
  }
  assert.deepEqual(offenders, [], `imports must stay inside the published tree:\n${offenders.join('\n')}`);
});
