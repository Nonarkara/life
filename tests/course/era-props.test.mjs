import test from 'node:test';
import assert from 'node:assert/strict';
import {ERA_PROPS, getEraPropsFor, getEraPropObjects, PROPS_1950s, PROPS_1990s, ERA_WARDROBE, getWardrobe, eraLabelForYear} from '../../dist/course/era-props.js';

test('ERA_PROPS array exists and has entries for 1950s and 1990s', () => {
  assert.ok(Array.isArray(ERA_PROPS));
  assert.ok(ERA_PROPS.length >= 12); // 6 for 1950s, 6 for 1990s, plus cross-era
  const keys = ERA_PROPS.map(p => p.key);
  assert.ok(keys.includes('oilLamp'));
  assert.ok(keys.includes('oxCart'));
  assert.ok(keys.includes('radioShelf'));
  assert.ok(keys.includes('spiritHouse'));
  assert.ok(keys.includes('samlorStand'));
  assert.ok(keys.includes('canalBoat'));
  assert.ok(keys.includes('vhsShelf'));
  assert.ok(keys.includes('wallPhone'));
  assert.ok(keys.includes('vcdPlayer'));
  assert.ok(keys.includes('hondaCub'));
  assert.ok(keys.includes('dialupModem'));
  assert.ok(keys.includes('skytrainPillar'));
  assert.ok(keys.includes('schoolUniform'));
  assert.ok(keys.includes('monkBowl'));
});

test('Every ERA_PROPS entry has required fields', () => {
  for (const p of ERA_PROPS) {
    assert.ok(p.key && typeof p.key === 'string');
    assert.ok(Number.isFinite(p.from));
    assert.ok(p.to === undefined || Number.isFinite(p.to));
    assert.ok(p.note && typeof p.note === 'string');
    assert.ok(p.source && typeof p.source === 'string');
    assert.ok(['primary','secondary','tertiary','reconstructed','authored'].includes(p.tier));
    if (p.regions) {
      assert.ok(Array.isArray(p.regions));
      for (const r of p.regions) assert.ok(typeof r === 'string');
    }
  }
});

test('getEraPropsFor returns correct keys for 1950s village', () => {
  const props1950 = getEraPropsFor(1955, 'village');
  assert.ok(props1950.includes('oilLamp'));
  assert.ok(props1950.includes('oxCart'));
  assert.ok(props1950.includes('radioShelf'));
  assert.ok(props1950.includes('spiritHouse'));
  assert.ok(props1950.includes('samlorStand'));
  assert.ok(props1950.includes('canalBoat'));
  assert.ok(props1950.includes('schoolUniform'));
  assert.ok(props1950.includes('monkBowl'));
  // 1990s props should not be present
  assert.ok(!props1950.includes('vhsShelf'));
  assert.ok(!props1950.includes('wallPhone'));
  assert.ok(!props1950.includes('dialupModem'));
  assert.ok(!props1950.includes('skytrainPillar'));
});

test('getEraPropsFor returns correct keys for 1990s condo', () => {
  const props1990 = getEraPropsFor(1995, 'condo');
  assert.ok(props1990.includes('vhsShelf'));
  assert.ok(props1990.includes('wallPhone'));
  assert.ok(props1990.includes('vcdPlayer'));
  assert.ok(props1990.includes('hondaCub'));
  assert.ok(props1990.includes('dialupModem'));
  assert.ok(props1990.includes('spiritHouse'));
  assert.ok(props1990.includes('schoolUniform'));
  assert.ok(props1990.includes('monkBowl'));
  // 1950s props should be gone
  assert.ok(!props1990.includes('oilLamp'));
  assert.ok(!props1990.includes('oxCart'));
  assert.ok(!props1990.includes('canalBoat'));
  assert.ok(!props1990.includes('samlorStand'));
  // skytrainPillar from 1999
  const props2000 = getEraPropsFor(2000, 'condo');
  assert.ok(props2000.includes('skytrainPillar'));
});

test('PROPS_1950s and PROPS_1990s subsets are correct', () => {
  assert.ok(PROPS_1950s.length >= 6);
  assert.ok(PROPS_1990s.length >= 6);
  const keys50 = PROPS_1950s.map(p => p.key);
  const keys90 = PROPS_1990s.map(p => p.key);
  assert.ok(keys50.includes('oilLamp'));
  assert.ok(keys50.includes('oxCart'));
  assert.ok(keys90.includes('vhsShelf'));
  assert.ok(keys90.includes('wallPhone'));
  assert.ok(keys90.includes('skytrainPillar'));
});

test('ERA_WARDROBE has 1950s and 1990s with four classes each', () => {
  assert.ok(ERA_WARDROBE['1950s']);
  assert.ok(ERA_WARDROBE['1990s']);
  for (const era of ['1950s','1990s']) {
    for (const cls of ['low_class','working_class','middle_class','bureaucratic_class']) {
      const w = ERA_WARDROBE[era][cls];
      assert.ok(w);
      assert.ok(w.top && typeof w.top === 'string');
      assert.ok(w.bottom && typeof w.bottom === 'string');
      assert.ok(w.trim && typeof w.trim === 'string');
      assert.ok(Number.isFinite(w.pattern));
      assert.ok(Number.isFinite(w.bottomPattern));
    }
  }
});

test('getWardrobe returns correct wardrobe for era and class', () => {
  const w1950 = getWardrobe('1950s', 'low_class');
  assert.ok(w1950);
  assert.equal(w1950.top, '#7a5a3a');
  assert.equal(w1950.bottom, '#3d3428');
  assert.equal(w1950.trim, '#d9c8a0');
  const w1990 = getWardrobe('1990s', 'middle_class');
  assert.ok(w1990);
  assert.equal(w1990.top, '#6a8a9a');
  assert.equal(w1990.bottom, '#3a2f3a');
  assert.equal(w1990.trim, '#f0e8d8');
});

test('eraLabelForYear maps years to correct era labels', () => {
  assert.equal(eraLabelForYear(1949), '1950s');
  assert.equal(eraLabelForYear(1955), '1950s');
  assert.equal(eraLabelForYear(1960), '1950s');
  assert.equal(eraLabelForYear(1987), '1990s');
  assert.equal(eraLabelForYear(1995), '1990s');
  assert.equal(eraLabelForYear(2000), '1990s');
  assert.equal(eraLabelForYear(2020), '1990s'); // default
  assert.equal(eraLabelForYear(1940), '1990s'); // default for pre-1949
});

test('getEraPropObjects returns full objects with source/tier', () => {
  const objs = getEraPropObjects(1955, 'village');
  assert.ok(objs.length > 0);
  for (const o of objs) {
    assert.ok(o.key);
    assert.ok(o.note);
    assert.ok(o.source);
    assert.ok(o.tier);
  }
});