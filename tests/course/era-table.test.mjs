// The era table's honesty rules.
//
// A table can pass every shape test and still be made up. These tests check
// that each value came from an observation that exists in the repo's sourced
// record, so a hand-drawn series cannot be committed under a real citation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const table = JSON.parse(readFileSync('research/era-table.json', 'utf8'));
const cohort = JSON.parse(readFileSync('research/thailand-cohort-data.json', 'utf8'));

const INDICATOR_FIELDS = {
  lifeExpectancyYears: 'life_expectancy_at_birth',
  infantMortalityPer1000: 'infant_mortality_per_1000',
  fertilityRate: 'fertility_rate_births_per_woman',
  urbanSharePct: 'urban_share_pct',
  gdpPerCapitaConstantUsd: 'gdp_per_capita_constant_usd',
  gdpPerCapitaGrowthPct: 'gdp_per_capita_growth_pct',
  primaryGrossEnrolmentPct: 'primary_gross_enrolment_pct',
  secondaryGrossEnrolmentPct: 'secondary_gross_enrolment_pct',
  tertiaryGrossEnrolmentPct: 'tertiary_gross_enrolment_pct',
  populationTotal: 'population_total',
  crudeBirthRatePer1000: 'crude_birth_rate_per_1000'
};

test('the year spine is contiguous 1949–2026', () => {
  const years = table.modernEra.map(row => row.year);
  assert.equal(years.length, 78);
  assert.equal(years[0], 1949);
  assert.equal(years.at(-1), 2026);
  for (let i = 1; i < years.length; i++) assert.equal(years[i], years[i - 1] + 1, `no gap before ${years[i]}`);
});

test('every populated value names the year it was observed in and the source it came from', () => {
  for (const row of table.modernEra) {
    for (const [field, value] of Object.entries(row)) {
      if (field === 'year') continue;
      if (value === null) continue;
      assert.equal(typeof value, 'object', `${row.year} ${field} is an object or null`);
      assert.ok(typeof value.value === 'number', `${row.year} ${field} has a numeric value`);
      assert.ok(Number.isInteger(value.observedYear), `${row.year} ${field} names an observedYear`);
      assert.ok(value.observedYear <= row.year, `${row.year} ${field} observes no later than itself`);
      assert.ok(value.tier, `${row.year} ${field} names a tier`);
      assert.ok(value.source && value.source.length > 8, `${row.year} ${field} names a source`);
    }
  }
});

test('no value is invented: every one is the last observation on or before the year', () => {
  // This is the rule a hand-drawn series breaks. The observation years are
  // fixed by research/thailand-cohort-data.json; the table may only carry a
  // value from that set, and never a value that belongs to a different year.
  for (const [field, seriesKey] of Object.entries(INDICATOR_FIELDS)) {
    const observations = (cohort.series[seriesKey] ?? [])
      .filter(point => point.value !== null && point.value !== undefined)
      .map(point => ({year: point.year, value: point.value, source: point.source_url}));
    for (const row of table.modernEra) {
      const cell = row[field];
      if (cell === null) continue;
      const last = observations.filter(o => o.year <= row.year).at(-1);
      assert.ok(last, `${row.year} ${field}: no observation at or before this year`);
      assert.equal(cell.observedYear, last.year, `${row.year} ${field} observes the wrong year`);
      assert.equal(cell.value, last.value, `${row.year} ${field} does not match the observation`);
      assert.equal(cell.source, last.source, `${row.year} ${field} cites a different source`);
    }
  }
});

test('the table is no denser than the observations it is drawn from', () => {
  // A series with more distinct values than its source has observations was
  // drawn by hand, whatever it is called.
  for (const [field, seriesKey] of Object.entries(INDICATOR_FIELDS)) {
    const sourceYears = new Set((cohort.series[seriesKey] ?? []).filter(p => p.value !== null && p.value !== undefined).map(p => p.year));
    const tableYears = new Set(table.modernEra.map(row => row[field]).filter(cell => cell !== null).map(cell => cell.observedYear));
    for (const year of tableYears) assert.ok(sourceYears.has(year), `${field}: ${year} is not an observation year in the source record`);
    assert.ok(tableYears.size <= sourceYears.size, `${field}: ${tableYears.size} observed years from ${sourceYears.size} source observations`);
  }
});

test('a year with no observation is null, not a guess', () => {
  const pre1960 = table.modernEra.filter(row => row.year < 1960);
  assert.ok(pre1960.length >= 11);
  for (const row of pre1960) {
    assert.equal(row.lifeExpectancyYears, null, `${row.year} life expectancy must be null`);
    assert.equal(row.infantMortalityPer1000, null, `${row.year} infant mortality must be null`);
    assert.equal(row.fertilityRate, null, `${row.year} fertility must be null`);
  }
});

test('the gaps list is present and names the real limits', () => {
  assert.ok(Array.isArray(table.meta.gaps) && table.meta.gaps.length >= 5);
  const text = table.meta.gaps.join(' ').toLowerCase();
  assert.ok(text.includes('1960'), 'gaps must say the series start in 1960');
  assert.ok(text.includes('observed'), 'gaps must say values are carried forward');
});

test('every technology flag names its era record and source', () => {
  assert.ok(table.technology.length > 0);
  for (const entry of table.technology) {
    assert.ok(entry.key, 'flag has a key');
    assert.ok(Number.isInteger(entry.from), `${entry.key} names the year it starts`);
    assert.ok(entry.era, `${entry.key} names the era record that states it`);
    assert.ok(entry.source, `${entry.key} names a source`);
    assert.ok(entry.note, `${entry.key} explains what the record says`);
    assert.ok(['primary', 'secondary', 'tertiary', 'reconstructed', 'authored'].includes(entry.tier), `${entry.key} names a known tier`);
  }
});

test('events are not restated here: era-events.js is their single source of truth', () => {
  const rowsWithEvents = table.modernEra.filter(row => 'events' in row);
  assert.deepEqual(rowsWithEvents.map(row => row.year), [], 'the table must not carry a second event list');
});

test('the pre-modern eras leave no gap before the modern ones', () => {
  const eras = [...table.eras].sort((a, b) => a.from - b.from);
  for (let i = 1; i < eras.length; i++) {
    assert.ok(eras[i].from <= eras[i - 1].to + 1, `gap between ${eras[i - 1].id} and ${eras[i].id}`);
  }
  assert.ok(eras.at(-1).to >= 1948, 'the pre-modern eras must reach the first modern year');
  for (const era of eras) assert.ok(era.source, `${era.id} names its scholarly source`);
});
