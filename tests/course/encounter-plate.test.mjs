import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plateForEncounter} from '../../dist/course/encounter-plate.js';

const manifest = JSON.parse(readFileSync('dist/course/anime/manifest.json', 'utf8'));
const plates = Object.keys(manifest.plates);

test('plateForEncounter maps key life scenes to real manifest plates', () => {
  const cases = [
    [{age: 18}, {id: 'first_love', category: 'relationships'}, 'beat-bridge'],
    [{age: 16}, {id: 'bully', category: 'school'}, 'beat-classroom'],
    [{age: 28}, {id: 'd_attack', category: 'safety'}, 'beat-alley'],
    [{age: 14}, {id: 'child-water-bike', category: 'childhood'}, 'beat-lane'],
    [{age: 22}, {id: 'football_match', category: 'sport'}, 'beat-court'],
    [{age: 45}, {id: 'd_organ', category: 'health'}, 'hospital'],
    [{age: 20}, {id: 'college-cost', category: 'study'}, 'school'],
    [{age: 35}, {id: 'share-offer', category: 'work'}, 'work'],
    [{age: 25}, {id: 'h_1997_closed', category: 'money'}, 'street-dusk'],
    [{age: 25}, {id: 'gold_pawn', category: 'money'}, 'shop'],
    [{age: 30}, {id: 'flood-repair', category: 'money'}, 'site'],
    [{age: 50}, {id: 'remember_mother', category: 'family'}, 'home-day'],
    [{age: 28}, {id: 'year-abroad', category: 'work'}, 'abroad'],
  ];
  for (const [state, scene, expected] of cases) {
    const key = plateForEncounter(state, scene, manifest);
    assert.ok(plates.includes(key), `plate ${key} for ${scene.id} missing in manifest`);
    assert.equal(key, expected, `unexpected plate for ${scene.id}`);
  }
});

test('plateForEncounter returns null when scene is missing', () => {
  assert.equal(plateForEncounter({age: 20}, null, manifest), null);
});
