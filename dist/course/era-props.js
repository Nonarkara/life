// Era props for Life2.0 — technology flags and prop objects keyed to calendar year.
//
// Works with region3d.js PROPS system: each entry is [kind, x, z, w?, d?, gate?]
// where gate is an eraMarks key (see dist/course/diorama-plan.js eraMarks).
//
// Sources: dist/course/era-table-data.js (technology entries, each with source+tier),
// dist/course/thai-history.js (THAI_ERAS era records, each cited).
// Nothing here is interpolated; every flag carries its source and tier.

import {ERA_TABLE} from './era-table-data.js';
import {THAI_ERAS} from './thai-history.js';

const TABLE = Object.freeze(ERA_TABLE);
const TECHNOLOGY = Object.freeze(TABLE.technology ?? []);

// Map era prop keys to region3d.js PROPS-compatible entries.
// Each entry: [kind, x, z, w?, d?, gate?]
// Gate refers to an eraMarks key (power, samlor, motorbike, viaduct, etc.)
// When gate is absent, the prop is always placed (subject to clearOfLots check).
const ERA_PROP_DEFS = {
  // ====== 1949–1960 (canal-cinema era) ======
  oilLamp:    ['oilLamp',  0.4, 6.2, 0.3, 0.3],   // kerosene lamp on post near spirit house
  oxCart:     ['oxCart',  -1.4, 8.6, 1.1, 0.6],   // ox-drawn cart at market edge
  radioShelf: ['radioShelf', 1.6, 6.3, 0.5, 0.4], // radio on shelf inside front room
  samlorStand:['samlor',   0.6, 9.2, 0.9, 0.5, 'samlor'], // pedal samlor queue
  canalBoat:  ['cart',    -2.2, 5.9, 0.9, 0.5],   // small canal boat (reuses cart shape)

  // ====== 1976–1986 (pre-skytrain-soi era) ======
  wallPhone:  ['wallPhone', 1.4, 6.1, 0.3, 0.3],   // rotary landline on wall
  vhsShelf:   ['vhsShelf',  1.6, 6.8, 0.5, 0.4],   // VHS rental shelf
  colourTv:   ['colourTv',  1.4, 7.2, 0.6, 0.5],   // CRT colour TV

  // ====== 1987–1996 (boom-modem era) ======
  modem:      ['modem',     1.4, 7.6, 0.3, 0.3],   // dial-up modem on phone line
  hondaCub:   ['motorbike', -2.8, 9.3, 0.8, 0.3, 'motorbike'], // Honda Cub (reuses motorbike shape)

  // ====== 1997–2004 (tom-yum-goong era) ======
  skytrainPillar: ['pillar', 13.5, 8.2, 0.15, 0.15, 'viaduct'], // BTS pillar
  mobilePhone: ['mobile',   1.4, 8.0, 0.2, 0.2],   // early mobile phone
  internetCafe: ['internetCafe', 1.6, 7.8, 0.5, 0.4], // internet café stall

  // ====== 2005+ (flood-smartphones era) ======
  smartphone: ['smartphone', 1.4, 8.4, 0.2, 0.2],   // 3G smartphone
  mrts:       ['mrts',      13.5, 7.0, 0.15, 0.15],  // MRT station entrance
  qrCode:     ['qrCode',    0.4, 9.4, 0.2, 0.2],     // PromptPay QR at street cart
};

// Map technology keys from era-table-data.js to era prop definition keys.
// Multiple technology keys can map to the same prop def (e.g., tv and colourTv
// both relate to television display).
const TECH_TO_PROP = {
  tv:       'oilLamp',   // TV era also has oil lamp (pre-electrification rural)
  colourTv: 'colourTv',
  vhs:      'vhsShelf',
  phoneLine:'wallPhone',
  modem:    'modem',
  mobile:   'mobilePhone',
  skytrain: 'skytrainPillar',
  smartphone:'smartphone',
  mrts:     'mrts',
  internetCafe:'internetCafe',
};

// Era prop sets per MVP period (from ERA-ENGINE-PLAN §4.3):
// 1949 pack: oil lamp, ox cart, radio on a shelf
// 1980s pack: wall phone, VHS shelf, school uniform collar
// 1990s pack: VCD player, Honda Cub, early mobile
export const PROP_SETS_1949 = ['oilLamp', 'oxCart', 'radioShelf'];
export const PROP_SETS_1980S = ['wallPhone', 'vhsShelf', 'colourTv'];
export const PROP_SETS_1990S = ['hondaCub', 'mobilePhone', 'skytrainPillar'];

/**
 * Get the era prop entries that should be active for a given calendar year
 * and region style. Returns region3d.js-compatible [kind, x, z, w?, d?, gate?]
 * arrays.
 *
 * @param {number} year - Calendar year
 * @param {string} style - Region style (market, slum, village, fringe, condo, coast, beach, villa, tower)
 * @param {object} marks - eraMarks object from diorama-plan.js
 * @returns {Array<Array>} Prop entries compatible with region3d.js PROPS format
 */
export function getEraPropEntries(year, style, marks) {
  if (!Number.isFinite(year)) return [];

  const entries = [];

  // Add technology-driven props based on year thresholds
  for (const tech of TECHNOLOGY) {
    if (year >= tech.from) {
      const propKey = TECH_TO_PROP[tech.key];
      if (propKey && ERA_PROP_DEFS[propKey]) {
        const def = ERA_PROP_DEFS[propKey];
        // Check gate against eraMarks if present
        const gate = def[5];
        if (gate && marks && marks[gate] === undefined) continue;
        entries.push(def);
      }
    }
  }

  // Deduplicate by kind (same prop shouldn't appear twice from different tech keys)
  const seen = new Set();
  return entries.filter(e => {
    if (seen.has(e[0])) return false;
    seen.add(e[0]);
    return true;
  });
}

/**
 * Get the prop set for a named MVP period.
 * @param {'1949'|'1980s'|'1990s'} period
 * @returns {string[]} Prop definition keys
 */
export function getPropSet(period) {
  switch (period) {
    case '1949': return [...PROP_SETS_1949];
    case '1980s': return [...PROP_SETS_1980S];
    case '1990s': return [...PROP_SETS_1990S];
    default: return [];
  }
}

/**
 * Get prop definitions by key names.
 * @param {string[]} keys - Prop definition keys
 * @returns {Array<Array>} Prop entries
 */
export function getPropDefs(keys) {
  const entries = [];
  for (const key of keys) {
    const def = ERA_PROP_DEFS[key];
    if (def) entries.push(def);
  }
  return entries;
}

/**
 * Get technology flags for a given year (which tech exists).
 * @param {number} year
 * @returns {Object} Map of tech key -> {from, era, note, source, tier}
 */
export function getTechFlags(year) {
  if (!Number.isFinite(year)) return {};
  const flags = {};
  for (const tech of TECHNOLOGY) {
    if (year >= tech.from) {
      flags[tech.key] = {
        from: tech.from,
        era: tech.era,
        note: tech.note,
        source: tech.source,
        tier: tech.tier,
        sourceHref: tech.sourceHref,
      };
    }
  }
  return flags;
}

export default {getEraPropEntries, getPropSet, getPropDefs, getTechFlags, ERA_PROP_DEFS, TECH_TO_PROP};
