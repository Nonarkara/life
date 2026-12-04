// Persona Kit for Life2.0 — chord-driven wardrobe, stable family faces, ageing
// Works with cast-wardrobe.js, family-record.js, character-anime.js

import {visitorWardrobe} from './cast-wardrobe.js';
import {ERA_WARDROBE, getWardrobe, eraLabelForYear} from './era-props.js';
import {rand} from './rand.js';
import {familyGuardians} from './family-record.js';

// ========== CHORD-DRIVEN WARDROBE ==========
// A "chord" is the set of starting conditions that determines a persona's look:
// {seed, birthYear, class, sex, household, region, upbringing}
// From this chord, we deterministically derive wardrobe, face seed, and ageing path.

/**
 * Derive a persona's base wardrobe from their life chord.
 * Combines era-appropriate wardrobe with personal variation from seed.
 */
export function deriveWardrobeFromChord(chord) {
  const {seed = 1, birthYear = 1981, class: cls = 'working_class', sex = 'female'} = chord;
  const eraLabel = eraLabelForYear(birthYear);
  const eraWardrobe = getWardrobe(eraLabel, cls);

  if (!eraWardrobe) {
    // Fallback: use cast-wardrobe's deterministic generator
    return visitorWardrobe(seed, true);
  }

  // Add personal variation from seed (deterministic but unique per life)
  const r1 = rand(seed, 0, 'wardrobe-var-top');
  const r2 = rand(seed, 0, 'wardrobe-var-bottom');
  const tops = ['#bd8334', '#3c6353', '#a25946', '#48697a', '#ddd7c6', '#6c5277', '#455165', '#7b7151'];
  const bottoms = ['#303e4c', '#78664e', '#425546', '#66535e', '#686c70', '#384450', '#8a7059', '#4c5867'];

  const personalTop = tops[Math.floor(r1 * tops.length)];
  const personalBottom = bottoms[Math.floor(r2 * bottoms.length)];

  // Blend era base with personal variation (era dominates for coherence)
  const blend = (eraColor, personalColor, weight = 0.7) => {
    const era = parseInt(eraColor.slice(1), 16);
    const pers = parseInt(personalColor.slice(1), 16);
    const er = (era >> 16) & 255, eg = (era >> 8) & 255, eb = era & 255;
    const pr = (pers >> 16) & 255, pg = (pers >> 8) & 255, pb = pers & 255;
    const rr = Math.round(er * weight + pr * (1 - weight));
    const rg = Math.round(eg * weight + pg * (1 - weight));
    const rb = Math.round(eb * weight + pb * (1 - weight));
    return '#' + ((rr << 16) | (rg << 8) | rb).toString(16).padStart(6, '0');
  };

  return {
    top: blend(eraWardrobe.top, personalTop),
    bottom: blend(eraWardrobe.bottom, personalBottom),
    trim: eraWardrobe.trim,
    pattern: eraWardrobe.pattern,
    bottomPattern: eraWardrobe.bottomPattern,
    seed,
    eraLabel,
    class: cls,
    sex
  };
}

/**
 * Get the wardrobe for a specific age (era-appropriate for that calendar year).
 * A person born in 1949 wears 1950s clothes in 1960, 1990s clothes in 2000, etc.
 */
export function getWardrobeAtAge(chord, age) {
  const birthYear = chord.birthYear ?? 1981;
  const calendarYear = birthYear + Math.floor(age);
  const eraLabel = eraLabelForYear(calendarYear);
  const cls = chord.class ?? 'working_class';
  const eraWardrobe = getWardrobe(eraLabel, cls);

  if (!eraWardrobe) return deriveWardrobeFromChord(chord);

  // Keep personal top/bottom colors but update pattern/trim for era
  const base = deriveWardrobeFromChord(chord);
  return {
    ...base,
    pattern: eraWardrobe.pattern,
    bottomPattern: eraWardrobe.bottomPattern,
    trim: eraWardrobe.trim
  };
}

// ========== STABLE FAMILY FACES ==========
// Each family member gets a stable face seed so mother at 20 and 60 is recognizable.

const FACE_SEED_SALTS = {
  father: 'fam-face-f',
  mother: 'fam-face-m',
  sibling: 'fam-face-s'
};

/**
 * Get deterministic face seed for a family member.
 * Same person = same face seed across all ages.
 */
export function getFamilyFaceSeed(lifeSeed, memberType, memberIndex = 0) {
  const salt = FACE_SEED_SALTS[memberType] ?? 'fam-face-x';
  return lifeSeed * 2654435761 + [...String(salt + memberIndex)].reduce(
    (n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619), 2166136261
  ) >>> 0;
}

/**
 * Derive stable physical traits for a family member from face seed.
 * Returns: {skin, hairColor, hairStyle, build, height, sex, elder}
 */
export function deriveFamilyAppearance(faceSeed, {sex = 'female', elder = false} = {}) {
  const r = (() => {
    let h = faceSeed;
    return () => { h = (h + 0x6d2b79f5) >>> 0; let t = h; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  })();

  const skins = ['#d9b48f', '#e6c3a0', '#c9a07a', '#f0d5bd', '#8f7a6a', '#a8907a'];
  const hairColors = elder
    ? ['#b9b8b0', '#8f8f88', '#d4d2c8', '#c9c7c0', '#e8e6e0']
    : ['#1f2622', '#2a2620', '#3a2c22', '#4a3a2c', '#5a4030'];
  const hairStyles = ['short bob', 'long straight', 'wavy shoulder', 'pixie cut', 'tied back', 'curly crop'];

  return {
    sex,
    skin: skins[Math.floor(r() * skins.length)],
    hairColor: hairColors[Math.floor(r() * hairColors.length)],
    hairStyle: hairStyles[Math.floor(r() * hairStyles.length)],
    build: 0.9 + r() * 0.25,
    height: (sex === 'male' ? 1.02 : 0.96) + r() * 0.06 - (elder ? 0.04 : 0),
    elder
  };
}

/**
 * Get all family members' stable appearances for a life.
 * Returns array of {type, index, name, job, appearance}
 */
export function getFamilyAppearances(life) {
  if (!life?.birth) return [];
  const seed = life.seed || 1;
  const guardians = familyGuardians(life);
  const appearances = [];

  guardians.forEach((g, i) => {
    const type = g.role === 'father' || g.role === 'grandfather' ? 'father' : 'mother';
    const faceSeed = getFamilyFaceSeed(seed, type, i);
    const appearance = deriveFamilyAppearance(faceSeed, {sex: g.sex, elder: g.elder});
    appearances.push({type, index: i, name: g.name, job: g.job, role: g.role, appearance});
  });

  // Siblings (if needed for stable faces)
  // Note: siblings don't have persistent names in current system, but we could add them
  return appearances;
}

// ========== AGEING ==========
// Ageing effects: grey hair, stoop, glasses, head scale

/**
 * Get ageing parameters for a given age.
 * Returns: {hairColor, stoop, headScale, glasses, wrinkles}
 */
export function getAgeingParams(age) {
  if (age < 40) {
    return {hairColor: null, stoop: 0, headScale: 1, glasses: false, wrinkles: 0};
  } else if (age < 55) {
    // Early greying, slight posture change
    return {hairColor: '#b9b8b0', stoop: 0.02, headScale: 1, glasses: age >= 45, wrinkles: 0.1};
  } else if (age < 70) {
    // Grey/white hair, noticeable stoop
    return {hairColor: '#8f8f88', stoop: 0.08, headScale: 1.02, glasses: true, wrinkles: 0.3};
  } else {
    // White hair, pronounced stoop
    return {hairColor: '#d4d2c8', stoop: 0.15, headScale: 1.04, glasses: true, wrinkles: 0.5};
  }
}

/**
 * Apply ageing to a character's look object (used by character-anime.js).
 * Modifies look in place: {hairColor, stoop, headScale, glasses, wrinkles}
 */
export function applyAgeing(look, age) {
  const ageing = getAgeingParams(age);
  if (ageing.hairColor) look.hairColor = ageing.hairColor;
  look.stoop = ageing.stoop;
  look.headScale = ageing.headScale;
  look.glasses = ageing.glasses;
  look.wrinkles = ageing.wrinkles;
  return look;
}

/**
 * Get the complete persona kit for a life at a specific age.
 * Returns: {wardrobe, familyAppearances, ageing, chord}
 */
export function getPersonaKit(life, age) {
  const chord = {
    seed: life.seed || 1,
    birthYear: life.birth?.birthYear ?? life.intake?.birthYear ?? 1981,
    class: life.intake?.class ?? life.birth?.class ?? 'working_class',
    sex: life.intake?.sex ?? life.birth?.body ?? 'female',
    household: life.birth?.household,
    region: life.birth?.place,
    upbringing: life.intake?.upbringing
  };

  return {
    chord,
    wardrobe: getWardrobeAtAge(chord, age),
    familyAppearances: getFamilyAppearances(life),
    ageing: getAgeingParams(age),
    applyAgeing: (look) => applyAgeing(look, age)
  };
}

export default {
  deriveWardrobeFromChord,
  getWardrobeAtAge,
  getFamilyFaceSeed,
  deriveFamilyAppearance,
  getFamilyAppearances,
  getAgeingParams,
  applyAgeing,
  getPersonaKit
};