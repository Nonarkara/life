// The instrument manifest must be true of the code.
//
// A driver that says it is a gate but cannot fail is worse than no gate, and
// a gate that claims to run in the release path but does not is a gate that
// does not exist. Both are checked here, from the source, so
// `scripts/instruments.json` cannot drift away from what the scripts do.
//
// The rules:
//   1. Every driver in scripts/ is classified. An unclassified driver is a
//      driver nobody has decided about.
//   2. A driver declared a GATE contains a failure path.
//   3. A RELEASE RECORD either proves the build id of the capture it reads,
//      or declares that it is superseded.
//   4. A gate that claims to run in the release path is actually called by
//      `npm run verify`, and the release path calls the two audit instruments.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = new URL('../../', import.meta.url);
const manifest = JSON.parse(fs.readFileSync(new URL('scripts/instruments.json', root), 'utf8'));
const pkg = JSON.parse(fs.readFileSync(new URL('package.json', root), 'utf8'));
const source = file => fs.readFileSync(new URL('scripts/' + file, root), 'utf8');

test('every driver in scripts/ is classified, and the classification is real', () => {
  const files = fs.readdirSync(new URL('scripts/', root), { withFileTypes: true })
    .filter(d => d.isFile())
    .map(d => d.name)
    .filter(n => /\.(mjs|py|sh|html)$/.test(n));
  const known = new Map(manifest.instruments.map(i => [i.file, i]));
  const unclassified = files.filter(f => !known.has(f));
  assert.deepEqual(unclassified, [], 'unclassified drivers: ' + unclassified.join(', '));
  for (const i of manifest.instruments) {
    assert.ok(files.includes(i.file), i.file + ' is in the manifest but not in scripts/');
    assert.ok(['gate', 'release-record', 'reporter', 'tool'].includes(i.role), i.file + ' has no valid role');
  }
});

test('a driver declared a gate can actually fail', () => {
  // Python's bare `assert x, message` at the start of a statement,
  // JavaScript's `assert.x` / `assert(`, an explicit exit, a raise, a throw.
  const canFail = /(^|\n)\s*assert\b|\bassert\.[a-z]|\bassert\(|\bprocess\.exit\b|\bsys\.exit\b|raise SystemExit|raise AssertionError|\bthrow\b/;
  for (const i of manifest.instruments.filter(x => x.role === 'gate')) {
    assert.ok(canFail.test(source(i.file)), i.file + ' is declared a gate but contains no failure path');
  }
});

test('a release record says which of the three kinds it is', () => {
  for (const i of manifest.instruments.filter(x => x.role === 'release-record')) {
    if (i.supersededBy) {
      assert.ok(i.supersededBy.length > 20, i.file + ' must name what supersedes it');
      continue;
    }
    if (i.historical) {
      assert.ok(i.reason && i.reason.length > 20, i.file + ' is marked historical and must say why');
      continue;
    }
    assert.ok(/build/.test(source(i.file)), i.file + ' is a release record but never checks the build id of the capture it reads');
  }
});

test('a gate that claims to run in the release path is really called by npm run verify', () => {
  const verify = pkg.scripts.verify;
  for (const i of manifest.instruments.filter(x => x.role === 'gate' && x.inVerify)) {
    const called = verify.includes(i.file) || (i.cmd && verify.includes(i.cmd));
    assert.ok(called, i.file + ' claims to run in verify, but npm run verify does not call it: ' + verify);
  }
});

test('the release path is one path and it walks the page', () => {
  const verify = pkg.scripts.verify;
  assert.ok(/audit-product\.mjs/.test(verify), 'npm run verify does not run the product audit');
  assert.ok(/msh-audit\.mjs/.test(verify), 'npm run verify does not run the MSH audit');
  assert.ok(/probes\.mjs/.test(verify), 'npm run verify does not run the browser probes');
  assert.ok(!/check-class-geometry/.test(verify), 'npm run verify still gates on a capture with no build id');
});

test('the two audit instruments share one law, not two', () => {
  for (const file of ['audit-product.mjs', 'msh-audit.mjs']) {
    const src = source(file);
    assert.ok(/from '\.\/lib\/gate-budgets\.mjs'/.test(src), file + ' does not read the shared budgets');
    assert.ok(/from '\.\/lib\/page-measure\.mjs'/.test(src), file + ' does not read the shared measurement');
    assert.ok(/from '\.\/lib\/gate-rules\.mjs'/.test(src), file + ' does not read the shared rules');
  }
});

test('a generator writes only the file it owns', () => {
  // The derived readiness document was pointed at RELEASE-READINESS.md, which
  // held the hand-kept release history, and overwrote 415 lines of it. The
  // history now lives in RELEASE-HISTORY.md; this rule stops the next
  // generator from taking that file too.
  const src = source('release-readiness.mjs');
  const written = [...src.matchAll(/writeFileSync\(\s*([A-Za-z_$][\w$]*|'[^']+'|"[^"]+")/g)].map(m => m[1]);
  assert.ok(written.length > 0, 'the readiness script must write something');
  for (const target of written) {
    assert.ok(target === 'OUT' || /RELEASE-READINESS\.md/.test(target),
      'release-readiness.mjs writes ' + target + ' — it may only write the file it owns');
  }
});

test('the hand-kept release history is not written by any script', () => {
  const files = fs.readdirSync(new URL('scripts/', root), { withFileTypes: true })
    .filter(d => d.isFile())
    .map(d => d.name)
    .filter(n => /\.(mjs|py|sh)$/.test(n));
  for (const file of files) {
    const src = source(file);
    if (!/RELEASE-HISTORY/.test(src)) continue;
    // The only mention allowed is a guard that refuses to write it.
    const writes = [...src.matchAll(/writeFileSync\([^)]*RELEASE-HISTORY[^)]*\)/g)];
    assert.equal(writes.length, 0, file + ' writes the hand-kept release history');
  }
});


test('a stale deploy receipt cannot close the report as current', () => {
  const cwd=fs.mkdtempSync(join(tmpdir(),'life-readiness-'));
  try {
    fs.mkdirSync(join(cwd,'out'));
    fs.mkdirSync(join(cwd,'review'));
    fs.writeFileSync(join(cwd,'out','build.json'),JSON.stringify({build:'new'}));
    const report=local=>{
      fs.writeFileSync(join(cwd,'review','deploy-receipt.json'),
        JSON.stringify({state:'current',local,remote:local,when:'2026-12-13T00:00:00Z'}));
      execFileSync(process.execPath,[fileURLToPath(new URL('scripts/release-readiness.mjs',root))],{cwd});
      return fs.readFileSync(join(cwd,'RELEASE-READINESS.md'),'utf8');
    };
    const stale=report('old');
    assert.match(stale,/deploy receipt is \*\*STALE\*\*/);
    assert.doesNotMatch(stale,/The gates above and the host agree/);
    assert.match(report('new'),/The gates above and the host agree/);
  }finally{
    fs.rmSync(cwd,{recursive:true,force:true});
  }
});
