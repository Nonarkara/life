// The era table's two files are generated. If they drift, the browser loads
// something the research record does not say — and the research record is the
// thing that carries the citations.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

test('the era table outputs match their derivation', () => {
  const result = execFileSync(process.execPath, ['scripts/derive-era-table.mjs', '--check'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  assert.match(result, /match their derivation/);
});

test('the runtime module and the research record hold the same data', async () => {
  const {ERA_TABLE} = await import('../../dist/course/era-table-data.js');
  const {readFileSync} = await import('node:fs');
  const record = JSON.parse(readFileSync('research/era-table.json', 'utf8'));
  assert.deepEqual(ERA_TABLE, record, 'the browser copy must equal the research record');
});
