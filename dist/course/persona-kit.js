// Persona kit for Life2.0 — chord-driven wardrobe, stable family faces, ageing.
//
// Wardrobe by era and class: the silhouette changes (cloth wrap and blouse,
// then school uniform, then jeans, then street wear) while the three-colour
// rule stays constant. Every persona is drawn from a Wada colour chord, never
// from independent colour picks — that is how Famicom palettes stayed
// beautiful with thousands of sprites.
//
// Stable family faces: a seeded face per family member, so mother at 20 and
// at 60 is recognisably the same person; only ageing changes (grey hair,
// stoop, glasses).
//
// Sources: ERA_WARDROBE chords (Wada palette combinations), dist/course/
// thai-history.js (THAI_ERAS era records), dist/course/moment-plan.js
// (outfitFor, hairFor). Nothing here is interpolated.

import {outfitFor, hairFor} from './moment-plan.js';
import {visitorWardrobe} from './cast-wardrobe.js';
import {rand} from './rand.js';
import {THAI_ERAS} from './thai-history.js';

// ── Wada colour chords (from Palette data / era-props.js research)
// Each era has a chord of 2–4 colours. Wardrobe top/bottom/trim are drawn
// from the chord so every person in an era reads as belonging to it.
const ERA_CHORDS = {
  // 1949–1960: canal-cinema — post-war recovery, earthy and muted
  canal:   {top:['#c8a878','#b0472f','#f2e6cf'],bottom:['#2b2118','#3a3228','#4a4238'],trim:'#ddd7c6'},
  // 1961–1975: development-roads — highways and ledgers, warm earth
  roads:   {top:['#bfa578','#a35d00','#f1e8d6'],bottom:['#26231c','#3a3228','#4a4238'],trim:'#ddd7c6'},
  // 1976–1986: pre-skytrain-soi — landlines and VHS, brighter accent
  soi:     {top:['#8ea49e','#c0563f','#f3ede0'],bottom:['#1f2a28','#3a3228','#4a4238'],trim:'#ddd7c6'},
  // 1987–1996: boom-modem — double-digit boom, amber accent
  boom:    {top:['#7c9898','#d97706','#f4f0e6'],bottom:['#192e2c','#2a3238','#3a4238'],trim:'#ddd7c6'},
  // 1997–2004: tom-yum-goong — crisis and skytrain, cool plum accent
  tom:     {top:['#6d8791','#a32750','#eef1f0'],bottom:['#192b30','#2a3238','#3a4238'],trim:'#ddd7c6'},
  // 2005–2015: flood-smartphones — flood and 3G, sage accent
  flood:   {top:['#738f8c','#2b6cb0','#f2f4f0'],bottom:['#192e2c','#2a3238','#3a4238'],trim:'#ddd7c6'},
  // 2016–2026+: modern-aging — cashless and aging, amber accent
  modern:  {top:['#6f8783','#f59e0b','#f4f0e6'],bottom:['#192e2c','#2a3238','#3a4238'],trim:'#ddd7c6'},
};

// Era label → chord key. Maps calendar year ranges to chord keys.
const ERA_TO_CHORD = {
  'canal-cinema':'canal',
  'development-roads':'roads',
  'pre-skytrain-soi':'soi',
  'boom-modem':'boom',
  'tom-yum-goong':'tom',
  'flood-smartphones':'flood',
  'modern-aging':'modern',
};

/**
 * Map a calendar year to its era chord key.
 * @param {number} year - Calendar year
 * @returns {string|null} Chord key, or null if no era covers the year
 */
export function eraChordKey(year) {
  if (!Number.isFinite(year)) return null;
  const era = THAI_ERAS.find(e => year >= e.from && year <= e.to);
  return era ? ERA_TO_CHORD[era.id] : null;
}

/**
 * Pick a colour from a chord, deterministically seeded.
 * @param {number} seed - Random seed
 * @param {string} domain - Domain salt for the RNG
 * @param {string} chordKey - Chord key ('canal','roads','soi','boom','tom','flood','modern')
 * @param {string} role - 'top'|'bottom'|'trim'
 * @returns {string|null} Hex colour string, or null if chord not found
 */
export function chordColour(seed, domain, chordKey, role) {
  const chord = ERA_CHORDS[chordKey];
  if (!chord) return null;
  const r = k => rand(seed, 0, domain + ':' + k);
  const list = chord[role];
  if (!list || list.length === 0) return null;
  return list[Math.floor(r(role) * list.length)];
}

/**
 * Generate a persona wardrobe for a given era and class.
 * Combines era chord colours with outfitFor's silhouette logic.
 *
 * @param {number} seed - Life seed (for deterministic variation)
 * @param {number} year - Calendar year (determines era chord)
 * @param {string} cls - Social class ('low_class','working_class','middle_class','bureaucratic_class','high_class')
 * @param {string} sex - 'female'|'male'|'intersex'
 * @param {number} age - Person's age
 * @param {object} state - Full life state (passed to outfitFor)
 * @param {string} key - Outfit key (for outfitFor)
 * @returns {object} Wardrobe {top,bottom,trim,pattern,bottomPattern,era,chordKey}
 */
export function personaWardrobe(seed, year, cls, sex, age, state, key = 'player') {
  const chordKey = eraChordKey(year);
  const chord = chordKey ? ERA_CHORDS[chordKey] : ERA_CHORDS.modern;

  // Get the base outfit from outfitFor (handles silhouette by age/class/year)
  const outfit = outfitFor(state, key, sex, age, year, { player: key === 'player', cls });

  // Derive top/bottom/trim colours from the era chord, deterministically varied
  const r = k => rand(seed, 0, 'wardrobe:' + key + ':' + k);
  const top = chordColour(seed, 'wardrobe-top:' + key, chordKey, 'top') || outfit.top || '#e8ddc4';
  const bottom = chordColour(seed, 'wardrobe-bottom:' + key, chordKey, 'bottom') || outfit.bottom || '#3f3a34';
  const trim = chordColour(seed, 'wardrobe-trim:' + key, chordKey, 'trim') || outfit.trim || '#ddd7c6';

  // Determine pattern and bottomPattern from outfit details
  let pattern = 0;
  let bottomPattern = 0;
  if (outfit.stripe || outfit.pattern) pattern = 1;
  if (outfit.scarf || outfit.band) bottomPattern = 1;
  if (outfit.mohom) pattern = 2;
  if (outfit.blouseNeck) pattern = 3;

  return {
    top,
    bottom,
    trim,
    pattern,
    bottomPattern,
    era: chordKey,
    chordKey,
    seed,
    ...(outfit.sleeve ? { sleeve: outfit.sleeve } : {}),
    ...(outfit.robe ? { robe: true } : {}),
    ...(outfit.mohom ? { mohom: true } : {}),
    ...(outfit.apron ? { apron: outfit.apron } : {}),
    ...(outfit.hat ? { hat: outfit.hat, hatColor: outfit.hatColor } : {}),
  };
}

/**
 * Stable face seed for a family member. Same person = same face seed across
 * all ages; only ageing changes (grey hair, stoop, glasses).
 *
 * @param {number} lifeSeed - The life's seed
 * @param {string} role - Family role ('father','mother','child','grandparent',etc.)
 * @param {number} index - Index among same-role members (0 for first father, etc.)
 * @returns {number} Deterministic face seed
 */
export function familyFaceSeed(lifeSeed, role, index = 0) {
  return lifeSeed * 2654435761 + [...String(role + ':' + index)].reduce(
    (n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619), 2166136261
  ) >>> 0;
}

/**
 * Derive stable physical appearance for a family member from face seed.
 * Returns hair colour, style, build, height — stable across all ages.
 *
 * @param {number} faceSeed - Deterministic face seed
 * @param {string} sex - 'female'|'male'|'intersex'
 * @param {boolean} elder - Whether the person is elderly
 * @returns {object} {hairColor,hairStyle,build,height,sex,elder}
 */
export function familyAppearance(faceSeed, sex = 'female', elder = false) {
  const r = k => rand(faceSeed, 0, 'face:' + k);
  const hairHues = ['#1f1c19','#26211c','#2e2720','#191715','#3a2f26'];
  const elderHair = ['#b9b8b0','#9a9a93','#d4d2c8'];
  const hairColor = elder
    ? elderHair[Math.floor(r('hair') * elderHair.length)]
    : hairHues[Math.floor(r('hair') * hairHues.length)];
  const hairStyle = elder
    ? ['perm','bun','bob','short','crop'][Math.floor(r('style') * 5)]
    : sex === 'female' || (sex !== 'male' && r('pres') < 0.5)
      ? ['long','bob','ponytail','bun','fringe','perm','side'][Math.floor(r('style') * 7)]
      : ['short','crop','bald','side'][Math.floor(r('style') * 4)];
  const build = 0.9 + r('build') * 0.25;
  const height = (sex === 'male' ? 1.02 : 0.96) + r('height') * 0.06 - (elder ? 0.04 : 0);
  return { sex, hairColor, hairStyle, build, height, elder };
}

/**
 * Ageing parameters for a given age.
 *
 * @param {number} age - Person's age
 * @returns {object} {hairColor,stoop,headScale,glasses,wrinkles}
 *   hairColor: null (no grey), or a grey hex string
 *   stoop: radians of forward fold (0 = upright)
 *   headScale: relative head size (1 = normal)
 *   glasses: boolean
 *   wrinkles: 0–1 wrinkle intensity
 */
export function ageingParams(age) {
  if (age < 40) {
    return { hairColor: null, stoop: 0, headScale: 1, glasses: false, wrinkles: 0 };
  } else if (age < 55) {
    return { hairColor: '#b9b8b0', stoop: 0.02, headScale: 1, glasses: age >= 45, wrinkles: 0.1 };
  } else if (age < 70) {
    return { hairColor: '#9a9a93', stoop: 0.08, headScale: 1.02, glasses: true, wrinkles: 0.3 };
  } else {
    return { hairColor: '#d4d2c8', stoop: 0.15, headScale: 1.04, glasses: true, wrinkles: 0.5 };
  }
}

/**
 * Generate a complete persona kit for a life at a given age.
 * Combines wardrobe, family faces, and ageing.
 *
 * @param {object} state - Full life state
 * @param {number} age - Person's age
 * @param {string} key - Outfit key ('player' or encounter key)
 * @returns {object} {wardrobe,face,ageing,chordKey}
 */
export function personaKit(state, age, key = 'player') {
  const { seed } = state;
  const birthYear = state.birth?.birthYear ?? state.intake?.birthYear ?? 1981;
  const cls = state.intake?.class ?? state.birth?.class ?? 'working_class';
  const sex = state.intake?.sex ?? state.birth?.body ?? 'female';
  const year = birthYear + Math.floor(age);

  const wardrobe = personaWardrobe(seed, year, cls, sex, age, state, key);
  const role = key === 'player' ? (state.intake?.sex === 'male' ? 'father' : 'mother') : key;
  const faceSeed = familyFaceSeed(seed, role, 0);
  const face = familyAppearance(faceSeed, sex, age >= 60);
  const ageing = ageingParams(age);

  return {
    wardrobe,
    face: { ...face, seed: faceSeed },
    ageing,
    chordKey: wardrobe.era,
    year,
  };
}

export default { personaWardrobe, eraChordKey, chordColour, familyFaceSeed, familyAppearance, ageingParams, personaKit, ERA_CHORDS };
