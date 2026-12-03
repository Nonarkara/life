// Era table loader + era gating for Life2.0
// Loads research/era-table.json at build time and provides per-year lookups.
// Works with thai-history.js THAI_ERAS for 1949+ and adds pre-1949 era definitions.

import {readFileSync} from 'node:fs';
import {THAI_ERAS} from './thai-history.js';

let _eraTable = null;

function loadEraTable() {
  if (_eraTable) return _eraTable;
  const raw = readFileSync('research/era-table.json', 'utf8');
  _eraTable = JSON.parse(raw);
  return _eraTable;
}

/** Return the full era table (meta, eras, modernEra). */
export function getEraTable() {
  return loadEraTable();
}

/** Return the modernEra array (per-year rows 1949–2026). */
export function getModernEraRows() {
  return loadEraTable().modernEra;
}

/** Find the modernEra row for a calendar year (1949–2026). Returns undefined if out of range. */
export function getModernEraRow(year) {
  if (!Number.isFinite(year)) return undefined;
  return getModernEraRows().find(r => r.year === year);
}

/** Return all era definitions (prehistory through revolution_1932 + THAI_ERAS 1949+). */
export function getAllEras() {
  const table = loadEraTable();
  const preModern = table.eras.map(e => ({
    id: e.id,
    name: e.name,
    from: e.from,
    to: e.to,
    timeGrain: e.timeGrain,
    verbs: e.verbs,
    grade: e.grade,
    source: e.source,
    note: e.note
  }));
  return [...preModern, ...THAI_ERAS];
}

/** Find the era definition covering a calendar year. Falls back to latest era. */
export function getEraForYear(year) {
  if (!Number.isFinite(year)) return null;
  const all = getAllEras();
  return all.find(e => year >= e.from && year <= e.to) ?? all.at(-1);
}

/** Get era props (flags for what technology/media exists in a given year). */
export function getEraProps(year) {
  const row = getModernEraRow(year);
  if (row?.exists) return row.exists;
  // Pre-1949: derive from pre-modern era definitions
  const era = getEraForYear(year);
  if (!era) return {};
  // Minimal defaults for pre-modern
  return {
    radio: false,
    tv: false,
    phoneLine: false,
    vhs: false,
    vcd: false,
    dialup: false,
    mobile: false,
    smartphone: false,
    skytrain: false,
    mrts: false,
    airport: false,
    rail: era.id !== 'prehistory' && era.id !== 'early_kingdoms'
  };
}

/** Get era events for a calendar year (from modernEra row). */
export function getEraEvents(year) {
  const row = getModernEraRow(year);
  return row?.events ?? [];
}

/** Get demographic/economic snapshot for a calendar year. */
export function getEraSnapshot(year) {
  const row = getModernEraRow(year);
  if (!row) return null;
  const {events, exists, ...snapshot} = row;
  return snapshot;
}

/** Gate a scene/pivot by era: true if calendarYear is within [from, to]. */
export function eraGate(calendarYear, from, to) {
  if (!Number.isFinite(calendarYear)) return true;
  const okFrom = from === undefined || calendarYear >= from;
  const okTo = to === undefined || calendarYear <= to;
  return okFrom && okTo;
}

/** Return the timeGrain for a calendar year ('year' or 'season'). */
export function getTimeGrain(year) {
  const era = getEraForYear(year);
  return era?.timeGrain ?? 'year';
}

/** Conservation check: age + birthYear === calendarYear */
export function conservationCheck(state, calendarYear) {
  const by = state?.intake?.birthYear ?? state?.birth?.birthYear;
  if (!Number.isFinite(by)) return false;
  const age = state?.age ?? 0;
  return by + Math.floor(age) === calendarYear;
}

export {THAI_ERAS} from './thai-history.js';