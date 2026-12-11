// The backlog classifier must be able to be wrong in the direction that
// matters: if a design-law finding ever lands on a shipped byte, this has to
// say so. A classifier that can only ever answer "nothing ships" is a
// decoration.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readShippedPaths, classifyBacklog, describeBacklog } from '../../scripts/lib/backlog-scope.mjs';

const tree = () => {
  const dir = mkdtempSync(join(tmpdir(), 'backlog-scope-'));
  mkdirSync(join(dir, 'course', 'art'), { recursive: true });
  writeFileSync(join(dir, 'index.html'), 'x');
  writeFileSync(join(dir, 'course', 'index.html'), 'x');
  writeFileSync(join(dir, 'course', 'art', 'hero.webp'), 'x');
  return dir;
};

test('a path is shipped only when the built tree holds that path', () => {
  const dir = tree();
  try {
    const shipped = readShippedPaths(dir);
    assert.ok(shipped.has('index.html'));
    assert.ok(shipped.has('course/art/hero.webp'));
    assert.ok(!shipped.has('art/sources/sheet.png'), 'a source sheet is not a shipped path');
    assert.ok(!shipped.has('review/msh-geometry/en/landing-1440.png'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('an unread tree is not an empty tree', () => {
  assert.equal(readShippedPaths(join(tmpdir(), 'no-such-tree-' + process.pid)), null);
  const result = classifyBacklog([{ file: 'index.html' }], null);
  assert.equal(result.known, false, 'a missing out/ must not be read as "nothing ships"');
  assert.match(describeBacklog(result)[0], /could not be read/);
});

test('a finding on a shipped byte is reported as shipped', () => {
  const dir = tree();
  try {
    const result = classifyBacklog([
      { file: 'course/index.html', rule: 'heavy-image' },
      { file: 'review/x.png', rule: 'heavy-image' },
      { file: 'art/sources/sheet.png', rule: 'heavy-image' },
      { file: 'scripts/scale-lab.html', rule: 'viewport' },
      { file: 'nowhere/at/all.txt', rule: 'whatever' }
    ], readShippedPaths(dir));
    assert.equal(result.known, true);
    assert.equal(result.total, 5);
    assert.deepEqual(result.shipped.map(e => e.file), ['course/index.html']);
    assert.equal(result.groups.shipped.count, 1);
    assert.equal(result.groups.evidence.count, 1);
    assert.equal(result.groups['source art'].count, 1);
    assert.equal(result.groups['dev tools'].count, 1);
    assert.equal(result.groups.other.count, 1);
    const sum = Object.values(result.groups).reduce((n, g) => n + g.count, 0);
    assert.equal(sum, result.total, 'every entry is accounted for exactly once');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the description names a shipped finding first', () => {
  const dir = tree();
  try {
    const lines = describeBacklog(classifyBacklog([{ file: 'index.html' }], readShippedPaths(dir)));
    assert.match(lines[0], /\*\*1\*\* on shipped/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('an empty backlog says so rather than printing nothing', () => {
  const dir = tree();
  try {
    assert.deepEqual(describeBacklog(classifyBacklog([], readShippedPaths(dir))), ['The backlog is empty.']);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
