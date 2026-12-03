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

test('era-table.js loads and exposes all exports', () => {
  const table = getEraTable();
  assert.ok(table.meta);
  assert.ok(table.eras);
  assert.ok(table.modernEra);
});

test('getModernEraRows returns per-year array 1949–2026', () => {
  const rows = getModernEraRows();
  assert.ok(Array.isArray(rows));
  assert.equal(rows[0].year, 1949);
  assert.equal(rows.at(-1).year, 2026);
  assert.equal(rows.length, 78); // 2026 - 1949 + 1
});

test('getModernEraRow finds exact year and returns undefined out of range', () => {
  const row1981 = getModernEraRow(1981);
  assert.ok(row1981);
  assert.equal(row1981.year, 1981);
  assert.ok(row1981.exists);
  assert.ok(Array.isArray(row1981.events));
  assert.equal(getModernEraRow(1948), undefined);
  assert.equal(getModernEraRow(2027), undefined);
});

test('getAllEras merges pre-modern eras with THAI_ERAS', () => {
  const all = getAllEras();
  assert.ok(all.length >= 13); // 6 pre-modern + 7 THAI_ERAS
  const ids = all.map(e => e.id);
  assert.ok(ids.includes('prehistory'));
  assert.ok(ids.includes('revolution_1932'));
  assert.ok(ids.includes('canal-cinema'));
  assert.ok(ids.includes('modern-aging'));
});

test('getEraForYear finds correct era for calendar years', () => {
  // Pre-modern - note: 1000 falls in prehistory (-10000 to 1300) AND early_kingdoms (600 to 1350)
  // find returns first match (prehistory). Use non-overlapping years for exact era testing.
  assert.equal(getEraForYear(500).id, 'prehistory'); // only prehistory covers this
  assert.equal(getEraForYear(1500).id, 'ayutthaya');
  assert.equal(getEraForYear(1800).id, 'thao_phraya');
  assert.equal(getEraForYear(1900).id, 'bowring_era');
  assert.equal(getEraForYear(1940).id, 'revolution_1932');
  // Modern (THAI_ERAS)
  assert.equal(getEraForYear(1955).id, 'canal-cinema');
  assert.equal(getEraForYear(1970).id, 'development-roads');
  assert.equal(getEraForYear(1985).id, 'pre-skytrain-soi');
  assert.equal(getEraForYear(1995).id, 'boom-modem');
  assert.equal(getEraForYear(2000).id, 'tom-yum-goong');
  assert.equal(getEraForYear(2010).id, 'flood-smartphones');
  assert.equal(getEraForYear(2020).id, 'modern-aging');
  assert.equal(getEraForYear(2100).id, 'modern-aging'); // falls back to latest
});

test('getEraProps returns exists flags for modern years', () => {
  const props1981 = getEraProps(1981);
  assert.ok(props1981.radio === true);
  assert.ok(props1981.tv === true);
  assert.ok(props1981.mobile === false); // 1981 pre-mobile
  assert.ok(props1981.smartphone === false);
  const props2020 = getEraProps(2020);
  assert.ok(props2020.smartphone === true);
  assert.ok(props2020.skytrain === true);
  // Pre-modern fallback
  const props1900 = getEraProps(1900);
  assert.ok(typeof props1900.radio === 'boolean');
});

test('getEraEvents returns events array from modernEra row', () => {
  const events1981 = getEraEvents(1981);
  assert.ok(Array.isArray(events1981));
  assert.ok(events1981.length >= 2); // data has at least 2 events
  for (const e of events1981) {
    assert.ok(e.name && typeof e.name === 'string');
    assert.ok(e.source && typeof e.source === 'string');
  }
  assert.deepEqual(getEraEvents(1948), []); // pre-modern returns empty
});

test('getEraSnapshot returns demographic/economic data without events/exists', () => {
  const snap = getEraSnapshot(1981);
  assert.ok(snap);
  assert.equal(snap.year, 1981);
  assert.ok(snap.fertilityRate !== undefined);
  assert.ok(snap.infantMortalityPer1000 !== undefined);
  assert.ok(snap.lifeExpectancyMale !== undefined);
  assert.ok(!snap.events);
  assert.ok(!snap.exists);
});

test('eraGate checks calendarYear within [from, to]', () => {
  assert.ok(eraGate(1981, 1976, 1986));
  assert.ok(eraGate(1981, 1976));
  assert.ok(eraGate(1981, undefined, 1986));
  assert.ok(!eraGate(1975, 1976, 1986));
  assert.ok(!eraGate(1987, 1976, 1986));
  assert.ok(eraGate(null, 1976, 1986)); // non-finite returns true (no gate)
});

test('getTimeGrain returns era timeGrain', () => {
  // Pre-modern eras
  assert.equal(getTimeGrain(500), 'season'); // prehistory
  assert.equal(getTimeGrain(1000), 'season'); // prehistory (first match)
  assert.equal(getTimeGrain(1500), 'year'); // ayutthaya
  // Modern THAI_ERAS all use 'year'
  assert.equal(getTimeGrain(1955), 'year'); // canal-cinema
  assert.equal(getTimeGrain(1985), 'year'); // pre-skytrain-soi
  assert.equal(getTimeGrain(2020), 'year'); // modern-aging
});

test('conservationCheck validates age + birthYear === calendarYear', () => {
  const state = {intake: {birthYear: 1981}, age: 10};
  assert.ok(conservationCheck(state, 1991));
  assert.ok(!conservationCheck(state, 1990));
  assert.ok(!conservationCheck(state, 1992));
  // Missing birthYear returns false
  assert.ok(!conservationCheck({age: 10}, 1991));
  assert.ok(!conservationCheck({intake: {}}, 1991));
});