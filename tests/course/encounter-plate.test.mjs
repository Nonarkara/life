import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {paintedScenes, plateForEncounter} from '../../dist/course/encounter-plate.js';
import {PIVOTS} from '../../dist/course/pivots.js';
import {encounterById} from '../../dist/course/encounters.js';

const manifest = JSON.parse(readFileSync('dist/course/anime/manifest.json', 'utf8'));
const plates = Object.keys(manifest.plates);

test('every painted scene exists and its painting is in the manifest', () => {
  const pivots = new Set(PIVOTS.map(p => p.id));
  for (const id of paintedScenes()) {
    assert.ok(pivots.has(id) || encounterById(id), `no scene is called ${id}`);
    assert.ok(plates.includes(plateForEncounter({age: 30}, {id}, manifest)), `no painting for ${id}`);
  }
});

test('paintings match what their scenes describe', () => {
  for (const [id, plate] of [['father-tools', 'shop'], ['college-cost', 'school'], ['coast-boat', 'town'], ['d_temper', 'beat-alley'], ['stall-takeover', 'stall'], ['year-abroad', 'abroad']])
    assert.equal(plateForEncounter({age: 30}, {id}, manifest), plate);
  assert.equal(plateForEncounter({age: 30, birth: {style: 'tokyo'}}, {id: 'college-cost'}, manifest), 'school@tokyo');
});

test('plateForEncounter returns null when scene is missing', () => {
  assert.equal(plateForEncounter({age: 20}, null, manifest), null);
});
