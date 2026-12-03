// The era table loader's contract.
//
// The loader runs in the browser, so these tests import the same module the
// bundle imports. A loader that needs node:fs passes a Node test and breaks
// the page — tests/course/browser-module-safety.test.mjs is the other half of
// that pair.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getEraTable,
  getModernEraRows,
  getModernEraRow,
  getAllEras,
  getEraForYear,
  getEraProps,
  getEraEvents,
  getEraSnapshot,
  eraGate,
  getTimeGrain,
  conservationCheck
} from '../../dist/course/era-table.js';

test('the loader exposes the table it was generated from', () => {
  const table = getEraTable();
  assert.ok(table.meta);
  assert.ok(table.eras);
  assert.ok(table.technology);
  assert.ok(table.modernEra);
});

test('the per-year rows run 1949 to 2026 without a gap', () => {
  const rows = getModernEraRows();
  assert.equal(rows.length, 78);
  assert.equal(rows[0].year, 1949);
  assert.equal(rows.at(-1).year, 2026);
  for (let i = 1; i < rows.length; i++) assert.equal(rows[i].year, rows[i - 1].year + 1);
});

test('the table cannot be mutated through the loader', () => {
  assert.throws(() => {
    getEraTable().modernEra[0].year = 1900;
  }, 'the table must be frozen');
  assert.equal(getModernEraRow(1949).year, 1949);
});

test('a year outside the table has no row', () => {
  assert.equal(getModernEraRow(1948), undefined);
  assert.equal(getModernEraRow(2027), undefined);
  assert.equal(getModernEraRow('nineteen'), undefined);
});

test('every era definition carries a span', () => {
  const eras = getAllEras();
  assert.ok(eras.length >= 13, 'pre-modern research eras plus the seven authored eras');
  for (const era of eras) {
    assert.ok(typeof era.id === 'string' && era.id);
    assert.ok(Number.isFinite(era.from) && Number.isFinite(era.to));
    assert.ok(era.from <= era.to, `${era.id} spans forwards`);
  }
});

test('an uncovered year is null, not the newest era', () => {
  // 1851–1854 fell between the end of the Thao Phraya era and the start of the
  // Bowring era. The old fallback returned the newest era, so a year in that
  // gap reported as 2020s Bangkok. The gap is closed and the fallback is gone.
  assert.equal(getEraForYear(1852)?.id, 'thao_phraya');
  assert.equal(getEraForYear(1855)?.id, 'bowring_era');
  assert.equal(getEraForYear(1850)?.id, 'thao_phraya');
  assert.equal(getEraForYear(1960)?.id, 'canal-cinema');
  for (let year = 1800; year <= 1948; year++) {
    const era = getEraForYear(year);
    assert.ok(era, `${year} must be covered by an era`);
    assert.notEqual(era.id, 'modern-aging', `${year} must not report as the newest era`);
  }
});

test('a year outside every era has no era', () => {
  assert.equal(getEraForYear(-20000), null);
  assert.equal(getEraForYear('x'), null);
});

test('technology flags are read from the sourced records and never invented', () => {
  const before = getEraProps(1949);
  const after = getEraProps(2005);
  assert.equal(before.flags.tv, true);
  assert.equal(before.flags.smartphone, undefined, 'a flag that is not established is absent, not false');
  assert.equal(after.flags.smartphone, true);
  assert.equal(after.flags.mrts, true);
  assert.equal(after.flags.vhs, true);
  // The old loader answered true for a railway in 1500, a century before the
  // first line opened.
  assert.equal(getEraProps(1500).flags.rail, undefined);
});

test('the era record is carried with the flags', () => {
  const props = getEraProps(1998);
  assert.equal(props.era.id, 'tom-yum-goong');
  assert.ok(props.media.length > 0);
  assert.ok(props.transport.length > 0);
});

test('events come from the repo event record, keyed by year', () => {
  const events = getEraEvents(1997);
  assert.ok(events.length > 0);
  assert.ok(events.some(event => event.label.includes('baht')));
  assert.deepEqual(getEraEvents(1901), []);
});

test('a snapshot names the observation year for every value it carries', () => {
  const snapshot = getEraSnapshot(1971);
  assert.equal(snapshot.lifeExpectancyYears.value, 56.47);
  assert.equal(snapshot.lifeExpectancyYears.observedYear, 1970);
  assert.ok(snapshot.lifeExpectancyYears.source.includes('worldbank.org'));
  assert.equal(getEraSnapshot(1950).lifeExpectancyYears, null);
  assert.equal(getEraSnapshot(2027), null, 'a year outside the table has no snapshot');
});

test('eraGate accepts an open-ended span', () => {
  assert.equal(eraGate(1990, 1950, 2000), true);
  assert.equal(eraGate(1940, 1950, 2000), false);
  assert.equal(eraGate(1990, 1950, undefined), true);
  assert.equal(eraGate(1990, undefined, 1980), false);
  assert.equal(eraGate('x', 1950, 2000), true);
});

test('the time grain is seasonal only for a foraging era', () => {
  assert.equal(getTimeGrain(-5000), 'season');
  assert.equal(getTimeGrain(1990), 'year');
});

test('conservation rejects a cohort the game rejects', () => {
  assert.equal(conservationCheck({intake: {birthYear: 1949}, age: 20}, 1969), true);
  assert.equal(conservationCheck({intake: {birthYear: 1949}, age: 20}, 1970), false);
  assert.equal(conservationCheck({intake: {birthYear: 1950}, age: 20}, 1970), false, '1950 is not a cohort the game allows');
  assert.equal(conservationCheck({}, 1970), false);
});
