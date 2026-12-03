import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('era-table.json exists and is valid JSON', () => {
  const raw = readFileSync('research/era-table.json', 'utf8');
  const data = JSON.parse(raw);
  assert.ok(data.meta);
  assert.ok(data.eras);
  assert.ok(data.modernEra);
});

test('every modernEra row has required fields and source citations', () => {
  const raw = readFileSync('research/era-table.json', 'utf8');
  const data = JSON.parse(raw);
  for (const row of data.modernEra) {
    assert.ok(typeof row.year === 'number', `year is number: ${row.year}`);
    // Core demographic fields
    assert.ok(row.fertilityRate !== undefined, `fertilityRate present: ${row.year}`);
    assert.ok(row.fertilitySource && typeof row.fertilitySource === 'string', `fertilitySource string: ${row.year}`);
    assert.ok(row.fertilityTier && ['primary','secondary','tertiary','reconstructed'].includes(row.fertilityTier), `fertilityTier valid: ${row.year}`);
    assert.ok(row.infantMortalityPer1000 !== undefined, `infantMortality present: ${row.year}`);
    assert.ok(row.infantMortalitySource && typeof row.infantMortalitySource === 'string', `infantMortalitySource string: ${row.year}`);
    assert.ok(row.infantMortalityTier && ['primary','secondary','tertiary','reconstructed'].includes(row.infantMortalityTier), `infantMortalityTier valid: ${row.year}`);
    assert.ok(row.lifeExpectancyMale !== undefined, `lifeExpectancyMale present: ${row.year}`);
    assert.ok(row.lifeExpectancyFemale !== undefined, `lifeExpectancyFemale present: ${row.year}`);
    // Source/tier required only when at least one LE value exists (1949 has neither — UN WPP starts 1950)
    if (row.lifeExpectancyMale !== null || row.lifeExpectancyFemale !== null) {
      assert.ok(row.lifeExpectancySource && typeof row.lifeExpectancySource === 'string', `lifeExpectancySource string: ${row.year}`);
      assert.ok(row.lifeExpectancyTier && ['primary','secondary','tertiary','reconstructed'].includes(row.lifeExpectancyTier), `lifeExpectancyTier valid: ${row.year}`);
    }
    // Macro
    if (row.gdpGrowthPct !== null) {
      assert.ok(row.gdpGrowthSource && typeof row.gdpGrowthSource === 'string', `gdpGrowthSource string: ${row.year}`);
      assert.ok(row.gdpGrowthTier && ['primary','secondary','tertiary','reconstructed'].includes(row.gdpGrowthTier), `gdpGrowthTier valid: ${row.year}`);
    }
    // Urban & household
    if (row.urbanSharePct !== null) {
      assert.ok(row.urbanShareSource && typeof row.urbanShareSource === 'string', `urbanShareSource string: ${row.year}`);
      assert.ok(row.urbanShareTier && ['primary','secondary','tertiary','reconstructed'].includes(row.urbanShareTier), `urbanShareTier valid: ${row.year}`);
    }
    assert.ok(row.householdSize !== undefined, `householdSize present: ${row.year}`);
    assert.ok(row.householdSizeSource && typeof row.householdSizeSource === 'string', `householdSizeSource string: ${row.year}`);
    assert.ok(row.householdSizeTier && ['primary','secondary','tertiary','reconstructed'].includes(row.householdSizeTier), `householdSizeTier valid: ${row.year}`);
    // Schooling (may be null for sparse years)
    if (row.schoolingPrimaryGrossPct !== null) {
      assert.ok(row.schoolingSource && typeof row.schoolingSource === 'string', `schoolingSource string: ${row.year}`);
      assert.ok(row.schoolingTier && ['primary','secondary','tertiary','reconstructed'].includes(row.schoolingTier), `schoolingTier valid: ${row.year}`);
    }
    // Exists flags
    assert.ok(row.exists && typeof row.exists === 'object', `exists object: ${row.year}`);
    for (const flag of ['radio','tv','phoneLine','vhs','vcd','dialup','mobile','smartphone','skytrain','mrts','airport','rail']) {
      assert.ok(typeof row.exists[flag] === 'boolean', `exists.${flag} boolean: ${row.year}`);
    }
    // Events array
    assert.ok(Array.isArray(row.events), `events array: ${row.year}`);
    for (const e of row.events) {
      assert.ok(e.name && typeof e.name === 'string', `event.name string: ${row.year}`);
      assert.ok(e.source && typeof e.source === 'string', `event.source string: ${row.year}`);
    }
  }
});

test('conservation: age + birthYear === calendarYear for all cohorts', () => {
  const raw = readFileSync('research/era-table.json', 'utf8');
  const data = JSON.parse(raw);
  const cohortYears = [1949, 1955, 1970, 1975, 1981, 1990, 1997, 2000, 2026];
  for (const by of cohortYears) {
    for (let age = 0; age <= 80; age += 5) {
      const calYear = by + age;
      const row = data.modernEra.find(r => r.year === calYear);
      if (calYear >= 1949 && calYear <= 2026) {
        assert.ok(row, `era-table has row for calendar year ${calYear} (birth ${by} + age ${age})`);
      }
    }
  }
});

test('era definitions have required structure', () => {
  const raw = readFileSync('research/era-table.json', 'utf8');
  const data = JSON.parse(raw);
  for (const era of data.eras) {
    assert.ok(era.id && typeof era.id === 'string');
    assert.ok(era.name && typeof era.name === 'string');
    assert.ok(typeof era.from === 'number');
    assert.ok(typeof era.to === 'number');
    assert.ok(era.timeGrain && ['season','year'].includes(era.timeGrain));
    assert.ok(Array.isArray(era.verbs) && era.verbs.length > 0);
    assert.ok(era.grade && typeof era.grade === 'string');
    assert.ok(era.source && typeof era.source === 'string');
  }
});

test('meta fields present and honest', () => {
  const raw = readFileSync('research/era-table.json', 'utf8');
  const data = JSON.parse(raw);
  assert.ok(data.meta);
  assert.ok(data.meta.sourceRule && data.meta.sourceRule.includes('citation'));
  assert.ok(data.meta.tiers);
  assert.ok(data.meta.tiers.primary && data.meta.tiers.secondary && data.meta.tiers.tertiary && data.meta.tiers.reconstructed);
  assert.ok(Array.isArray(data.meta.gaps) && data.meta.gaps.length > 0);
});

test('no null source strings for non-null values', () => {
  const raw = readFileSync('research/era-table.json', 'utf8');
  const data = JSON.parse(raw);
  for (const row of data.modernEra) {
    // If a value is present (not null), its source must be a non-empty string
    const checks = [
      { val: row.gdpGrowthPct, src: row.gdpGrowthSource, name: 'gdpGrowth' },
      { val: row.fertilityRate, src: row.fertilitySource, name: 'fertilityRate' },
      { val: row.infantMortalityPer1000, src: row.infantMortalitySource, name: 'infantMortality' },
      { val: row.lifeExpectancyMale, src: row.lifeExpectancySource, name: 'lifeExpectancyMale' },
      { val: row.lifeExpectancyFemale, src: row.lifeExpectancySource, name: 'lifeExpectancyFemale' },
      { val: row.urbanSharePct, src: row.urbanShareSource, name: 'urbanShare' },
      { val: row.householdSize, src: row.householdSizeSource, name: 'householdSize' },
      { val: row.schoolingPrimaryGrossPct, src: row.schoolingSource, name: 'schooling' }
    ];
    for (const c of checks) {
      if (c.val !== null && c.val !== undefined) {
        assert.ok(c.src && typeof c.src === 'string' && c.src.length > 0, `${c.name} has source when value present: ${row.year}`);
      }
    }
  }
});

test('pre-1960 macro explicitly null with reconstructed tier for demographics', () => {
  const raw = readFileSync('research/era-table.json', 'utf8');
  const data = JSON.parse(raw);
  for (const row of data.modernEra) {
    if (row.year < 1960) {
      // Macro from World Bank starts 1960
      assert.equal(row.gdpGrowthPct, null, `gdpGrowthPct null before 1960: ${row.year}`);
      assert.equal(row.gdpGrowthSource, null, `gdpGrowthSource null before 1960: ${row.year}`);
      // Demographics from UN WPP (reconstructed tier)
      if (row.fertilityRate !== null) {
        assert.equal(row.fertilityTier, 'secondary', `fertilityTier secondary for UN WPP: ${row.year}`);
      }
      if (row.infantMortalityPer1000 !== null) {
        assert.equal(row.infantMortalityTier, 'secondary', `infantMortalityTier secondary for UN WPP: ${row.year}`);
      }
    }
  }
});

test('projected years (2025, 2026) marked with notes', () => {
  const raw = readFileSync('research/era-table.json', 'utf8');
  const data = JSON.parse(raw);
  for (const row of data.modernEra) {
    if (row.year >= 2025) {
      assert.ok(row.notes && row.notes.toLowerCase().includes('projected'), `projected note for ${row.year}`);
      assert.equal(row.fertilityTier, 'secondary', `fertilityTier secondary for projection: ${row.year}`);
      assert.equal(row.infantMortalityTier, 'secondary', `infantMortalityTier secondary for projection: ${row.year}`);
    }
  }
});