// The checker's self-test.
//
// A guard that has never failed is not a guard. This test plants one defect per
// rule the checker claims to measure and asserts each one is found, and then
// runs the checker against a clean page and asserts it finds nothing. A checker
// that flags everything is as useless as one that flags nothing.
//
//   node --test tools/slop-check.test.mjs
//
// It needs a browser: npm ci && npx playwright install chromium.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, rmSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const FIXTURES = path.join(import.meta.dirname, '__fixtures__');
const CHECKER = path.join(import.meta.dirname, 'slop-check.mjs');

const run = (fixture, out) => {
  try {
    execFileSync(process.execPath, [CHECKER, '--serve', FIXTURES, '--path', `/${fixture}`, '--out', out], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });
  } catch (error) {
    // A non-zero exit is the normal outcome for a page with findings.
    if (!error.stdout && !error.stderr) throw error;
  }
  return JSON.parse(readFileSync(path.join(out, 'geometry.json'), 'utf8'));
};

// The defect fixture plants one of each. Every entry must be found.
const PLANTED = ['AX-04', 'AX-06', 'AX-07', 'SP-01', 'SP-03', 'SP-12', 'TH-01', 'TH-02', 'TH-03', 'FM-01', 'FM-02', 'FM-03', 'MO-07', 'PR-01', 'PR-02'];

test('the checker finds every planted defect', () => {
  const out = mkdtempSync(path.join(tmpdir(), 'slop-fixture-'));
  try {
    const report = run('slop-fixture.html', out);
    const found = new Set(report.findings.map(finding => finding.pattern));
    for (const pattern of PLANTED) {
      assert.ok(found.has(pattern), `${pattern} must be found; found: ${[...found].join(', ')}`);
    }
    for (const finding of report.findings) {
      assert.ok(finding.selector, `${finding.pattern} must name a selector`);
      assert.ok(finding.evidence && Object.keys(finding.evidence).length, `${finding.pattern} must carry a measurement`);
      assert.ok(finding.fix, `${finding.pattern} must carry a repair`);
      assert.ok(['S0', 'S1', 'S2'].includes(finding.severity), `${finding.pattern} must carry a severity`);
    }
  } finally {
    rmSync(out, {recursive: true, force: true});
  }
});

test('the checker finds nothing on the clean control', () => {
  const out = mkdtempSync(path.join(tmpdir(), 'slop-clean-'));
  try {
    const report = run('slop-clean.html', out);
    const found = report.findings.map(finding => `${finding.pattern} @${finding.viewport} ${finding.selector} ${JSON.stringify(finding.evidence)}`);
    assert.deepEqual(found, [], `the control page must be clean; found:\n${found.join('\n')}`);
  } finally {
    rmSync(out, {recursive: true, force: true});
  }
});

test('the checker measures all three widths the law names', () => {
  const out = mkdtempSync(path.join(tmpdir(), 'slop-widths-'));
  try {
    const report = run('slop-clean.html', out);
    assert.deepEqual(report.widths, [390, 1024, 1440], 'THE-BOOK requires 390, 1024 and 1440');
  } finally {
    rmSync(out, {recursive: true, force: true});
  }
});
