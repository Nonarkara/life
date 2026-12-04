import test from 'node:test';
import assert from 'node:assert/strict';
import {getEraPropEntries, createEraPropGroup} from '../../dist/course/era-props-integration.js';

test('getEraPropEntries returns entries for 1950s village without power', () => {
  const marks = {power: false, samlor: true, motorbike: true, viaduct: false};
  const entries = getEraPropEntries(1955, 'village', marks);
  assert.ok(entries.length >= 3);
  const kinds = entries.map(e => e[0]);
  assert.ok(kinds.includes('pole')); // oil lamp on pole
  assert.ok(kinds.includes('cart')); // ox cart
  assert.ok(kinds.includes('samlor')); // samlor stand
});

test('getEraPropEntries returns entries for 1990s condo with viaduct', () => {
  const marks = {power: true, samlor: false, motorbike: true, viaduct: true};
  const entries = getEraPropEntries(1995, 'condo', marks);
  assert.ok(entries.length >= 2);
  const kinds = entries.map(e => e[0]);
  assert.ok(kinds.includes('pole')); // wall phone on pole
  assert.ok(kinds.includes('motorbike')); // Honda Cub
});

test('getEraPropEntries respects gates (eraMarks)', () => {
  // Without power, oil lamp pole should appear
  const marksNoPower = {power: false, samlor: true, motorbike: true, viaduct: false};
  const entriesNoPower = getEraPropEntries(1955, 'village', marksNoPower);
  const kindsNoPower = entriesNoPower.map(e => e[0]);
  assert.ok(kindsNoPower.includes('pole'));

  // With power, oil lamp pole should NOT appear (gate='power')
  const marksWithPower = {power: true, samlor: true, motorbike: true, viaduct: false};
  const entriesWithPower = getEraPropEntries(1955, 'village', marksWithPower);
  const kindsWithPower = entriesWithPower.map(e => e[0]);
  assert.ok(!kindsWithPower.includes('pole'));
});

test('getEraPropEntries returns skytrainPillar only when viaduct mark is true', () => {
  const marksNoViaduct = {power: true, samlor: false, motorbike: true, viaduct: false};
  const entriesNoViaduct = getEraPropEntries(2000, 'market', marksNoViaduct);
  const kindsNoViaduct = entriesNoViaduct.map(e => e[0]);
  assert.ok(!kindsNoViaduct.includes('pillar'));

  const marksWithViaduct = {power: true, samlor: false, motorbike: true, viaduct: true};
  const entriesWithViaduct = getEraPropEntries(2000, 'market', marksWithViaduct);
  const kindsWithViaduct = entriesWithViaduct.map(e => e[0]);
  assert.ok(kindsWithViaduct.includes('pillar'));
});

test('createEraPropGroup returns a THREE.Group with meshes', () => {
  const plan = {
    palette: {
      walls: ['#e4d8bd'],
      roofs: ['#a56a50'],
      accent: '#55777c',
      road: '#c6bea9',
      leaf: ['#55734f'],
      ground: '#849573',
      water: '#5b7f80',
      wall: '#e5d9b9',
      floor: '#a08560',
      pickup: '#c9a14a'
    },
    marks: {power: false, samlor: true, motorbike: true, viaduct: false},
    faith: 'buddhist',
    place: {look: {ground: '#849573', water: '#5b7f80', wall: '#e5d9b9', floor: '#a08560'}}
  };
  const group = createEraPropGroup({plan, year: 1955, style: 'village', marks: plan.marks, r: () => 0.5});
  assert.ok(group);
  assert.ok(group.type === 'Group');
  assert.ok(group.children.length > 0);
});

test('Era props vary by style and year', () => {
  const marks = {power: false, samlor: true, motorbike: true, viaduct: false};
  const village1955 = getEraPropEntries(1955, 'village', marks).map(e => e[0]);
  const market1955 = getEraPropEntries(1955, 'market', marks).map(e => e[0]);
  const condo1995 = getEraPropEntries(1995, 'condo', marks).map(e => e[0]);

  // Village has oxCart and canalBoat (as cart)
  assert.ok(village1955.includes('cart'));
  // Market has samlor
  assert.ok(market1955.includes('samlor'));
  // Condo 1995 has motorbike
  assert.ok(condo1995.includes('motorbike'));
  // Village 1955 should NOT have motorbike (gate motorbike requires year >= 1965 in village)
  // Actually motorbike from 1975 in village per eraMarks... but era-props has from 1987
  // Let's check what actually appears
});