import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveWardrobeFromChord,
  getWardrobeAtAge,
  getFamilyFaceSeed,
  deriveFamilyAppearance,
  getFamilyAppearances,
  getAgeingParams,
  applyAgeing,
  getPersonaKit
} from '../../dist/course/persona-kit.js';

test('deriveWardrobeFromChord returns complete wardrobe object', () => {
  const chord = {seed: 123, birthYear: 1955, class: 'working_class', sex: 'female'};
  const wardrobe = deriveWardrobeFromChord(chord);
  assert.ok(wardrobe.top && typeof wardrobe.top === 'string');
  assert.ok(wardrobe.bottom && typeof wardrobe.bottom === 'string');
  assert.ok(wardrobe.trim && typeof wardrobe.trim === 'string');
  assert.ok(typeof wardrobe.pattern === 'number');
  assert.ok(typeof wardrobe.bottomPattern === 'number');
  assert.ok(wardrobe.seed === 123);
  assert.ok(wardrobe.eraLabel === '1950s');
  assert.ok(wardrobe.class === 'working_class');
  assert.ok(wardrobe.sex === 'female');
});

test('getWardrobeAtAge changes with era', () => {
  const chord = {seed: 1, birthYear: 1949, class: 'low_class', sex: 'male'};
  const wardrobe1955 = getWardrobeAtAge(chord, 6);   // 1955 -> 1950s era
  const wardrobe1995 = getWardrobeAtAge(chord, 46);  // 1995 -> 1990s era
  const wardrobe2020 = getWardrobeAtAge(chord, 71);  // 2020 -> 1990s era (default)

  // Pattern should change between eras
  assert.ok(wardrobe1955.pattern !== wardrobe1995.pattern || wardrobe1955.trim !== wardrobe1995.trim);
  // Personal colors should stay similar (blended)
  assert.ok(wardrobe1955.top.startsWith('#'));
  assert.ok(wardrobe1995.top.startsWith('#'));
});

test('getFamilyFaceSeed is deterministic per member', () => {
  const seed1 = getFamilyFaceSeed(42, 'father', 0);
  const seed2 = getFamilyFaceSeed(42, 'father', 0);
  const seed3 = getFamilyFaceSeed(42, 'mother', 0);
  assert.equal(seed1, seed2);
  assert.ok(seed1 !== seed3);
});

test('deriveFamilyAppearance is deterministic and differs by sex/elder', () => {
  const faceSeed = 999;
  const app1 = deriveFamilyAppearance(faceSeed, {sex: 'female', elder: false});
  const app2 = deriveFamilyAppearance(faceSeed, {sex: 'female', elder: false});
  const app3 = deriveFamilyAppearance(faceSeed, {sex: 'male', elder: false});
  const app4 = deriveFamilyAppearance(faceSeed, {sex: 'female', elder: true});

  assert.equal(app1.skin, app2.skin);
  assert.equal(app1.hairColor, app2.hairColor);
  assert.equal(app1.hairStyle, app2.hairStyle);
  assert.ok(app1.sex !== app3.sex || app1.hairColor !== app3.hairColor);
  assert.ok(app4.elder === true);
  assert.ok(app4.hairColor !== app1.hairColor); // elder has grey hair
});

test('getFamilyAppearances returns guardians with stable faces', () => {
  const life = {
    seed: 555,
    birth: {
      household: 'parents',
      birthYear: 1981,
      place: 'khlong-toei'
    }
  };
  const appearances = getFamilyAppearances(life);
  assert.ok(Array.isArray(appearances));
  assert.ok(appearances.length === 2); // father and mother
  for (const a of appearances) {
    assert.ok(a.type === 'father' || a.type === 'mother');
    assert.ok(a.name && typeof a.name === 'string');
    assert.ok(a.job && typeof a.job === 'string');
    assert.ok(a.appearance && typeof a.appearance === 'object');
    assert.ok(a.appearance.skin && a.appearance.hairColor);
  }
});

test('getAgeingParams progresses through life stages', () => {
  const age20 = getAgeingParams(20);
  const age45 = getAgeingParams(45);
  const age60 = getAgeingParams(60);
  const age80 = getAgeingParams(80);

  assert.equal(age20.hairColor, null);
  assert.equal(age20.stoop, 0);
  assert.equal(age20.glasses, false);

  assert.ok(age45.hairColor === '#b9b8b0');
  assert.ok(age45.stoop > 0);
  assert.equal(age45.glasses, true);

  assert.ok(age60.hairColor === '#8f8f88');
  assert.ok(age60.stoop > age45.stoop);

  assert.ok(age80.hairColor === '#d4d2c8');
  assert.ok(age80.stoop > age60.stoop);
  assert.ok(age80.wrinkles > age60.wrinkles);
});

test('applyAgeing mutates look object with age-appropriate values', () => {
  const look = {hairColor: '#1f2622', stoop: 0, headScale: 1, glasses: false, wrinkles: 0};
  applyAgeing(look, 20);
  assert.equal(look.hairColor, '#1f2622'); // unchanged at 20
  assert.equal(look.stoop, 0);
  assert.equal(look.glasses, false);

  const look2 = {hairColor: '#1f2622', stoop: 0, headScale: 1, glasses: false, wrinkles: 0};
  applyAgeing(look2, 60);
  assert.equal(look2.hairColor, '#8f8f88'); // grey at 60
  assert.ok(look2.stoop > 0);
  assert.equal(look2.glasses, true);
  assert.ok(look2.wrinkles > 0);
});

test('getPersonaKit returns complete kit for a life', () => {
  const life = {
    seed: 777,
    intake: {birthYear: 1949, class: 'working_class', sex: 'female', upbringing: 'middle'},
    birth: {birthYear: 1949, class: 'working_class', body: 'female', household: 'parents', place: 'isan-village'}
  };
  const kit = getPersonaKit(life, 10); // age 10 -> 1959
  assert.ok(kit.chord);
  assert.ok(kit.wardrobe);
  assert.ok(kit.familyAppearances);
  assert.ok(kit.ageing);
  assert.ok(typeof kit.applyAgeing === 'function');
  assert.equal(kit.chord.birthYear, 1949);
  assert.equal(kit.chord.class, 'working_class');
});

test('Same chord + same age = same wardrobe (deterministic)', () => {
  const chord = {seed: 888, birthYear: 1981, class: 'middle_class', sex: 'male'};
  const w1 = getWardrobeAtAge(chord, 20);
  const w2 = getWardrobeAtAge(chord, 20);
  assert.equal(w1.top, w2.top);
  assert.equal(w1.bottom, w2.bottom);
  assert.equal(w1.pattern, w2.pattern);
});

test('Different seeds = different personal colors (but same era base)', () => {
  const chord1 = {seed: 111, birthYear: 1981, class: 'middle_class', sex: 'male'};
  const chord2 = {seed: 222, birthYear: 1981, class: 'middle_class', sex: 'male'};
  const w1 = getWardrobeAtAge(chord1, 20);
  const w2 = getWardrobeAtAge(chord2, 20);
  // Era base (pattern, trim) should be same
  assert.equal(w1.pattern, w2.pattern);
  assert.equal(w1.trim, w2.trim);
  // Personal colors may differ
  // (not asserting they differ since blend could coincidentally match)
});