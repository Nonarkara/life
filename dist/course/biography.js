// Biography — pure, date-filtered possession/routine evidence, stable case ID
// Presentation reads elapsed records only. No new inventory or outcomes are saved.
// Stable case ID links a life's physical evidence across ages and moves.

import {residenceAt, recordedFinance, workplaceAt} from './locations.js';
import {monthlyFlow} from './finance.js';

// ========== STABLE CASE ID ==========
// Derived from life seed; never changes for a given life.
export function caseId(state) {
  const seed = state.seed || 1;
  return `life-${seed.toString(36).padStart(6, '0')}`;
}

// ========== ROOM RECORD ==========
// Date-filtered possession/routine evidence for a given age.
export function roomRecord(state, age = state.age) {
  const home = residenceAt(state, age);
  const seen = (state.story?.seen ?? []).filter(e => e.age <= age);
  const purchases = (state.finance?.purchases ?? []).filter(p => p.age <= age);
  const activity = (state.history ?? []).filter(r => (r.from ?? r.age) <= age).at(-1);
  const completed = state.history?.filter(row => row.age <= age).at(-1);

  // Possessions acquired at specific ages
  const possessions = [];
  if (age >= 6) possessions.push({id: 'school-case', acquiredAt: 6, home: home.id, type: 'personal'});
  if (age >= 10) possessions.push({id: 'desk', acquiredAt: 10, home: home.id, type: 'fixture'});
  if (age >= 12) possessions.push({id: 'floor-lamp', acquiredAt: 12, home: home.id, type: 'fixture'});
  if (age >= 15) possessions.push({id: 'pillow-2', acquiredAt: 15, home: home.id, type: 'personal'});
  if (age >= 18) possessions.push({id: 'reading-lamp', acquiredAt: 18, home: home.id, type: 'fixture'});

  // Books and comics from purchases
  const bookCount = purchases.filter(p => p.key === 'book').length;
  const comicCount = purchases.filter(p => p.key === 'comics').length;

  // Financial evidence
  const finance = recordedFinance(state, age);
  const netWorth = finance ? finance.netWorth : 0;
  const monthlyIncome = finance ? finance.monthlyIncome : 0;
  const monthlyExpense = finance ? finance.monthlyExpense : 0;

  // Workplace and commute
  const workplace = workplaceAt(state, age);
  const commute = age >= 20 && age < 60 && activity?.pathway
    ? monthlyFlow({...state, age, finance}, {pathway: activity.pathway, earnings: 0}).commute
    : null;

  return {
    caseId: caseId(state),
    age,
    stage: age < 6 ? 'infancy' : age < 20 ? 'school' : 'adult',
    home: {
      id: home.id,
      style: home.style,
      moved: home.id !== 'family',
      lift: home.lift ?? 0,
      rooms: home.rooms ?? []
    },
    possessions,
    possessionsByRoom: possessions.reduce((acc, p) => {
      const room = p.id === 'school-case' || p.id === 'desk' || p.id === 'floor-lamp' ? 'front-room' :
                    p.id === 'pillow-2' ? 'loft' : 'middle-room';
      if (!acc[room]) acc[room] = [];
      acc[room].push(p);
      return acc;
    }, {}),
    buyerNotes: seen.some(e => e.id === 'th_buyer_bill' || e.id === 'th_harvest_transport'),
    books: bookCount,
    comics: comicCount,
    workspace: age >= 20 && activity?.pathway === 'independent',
    remembered: seen.some(e => e.id === 'remember' || e.id === 'remember_mother'),
    recovering: completed?.event?.includes('health setback') ?? false,
    workplace,
    commute,
    netWorth,
    monthlyIncome,
    monthlyExpense,
    savingsRate: monthlyIncome > 0 ? (monthlyIncome - monthlyExpense) / monthlyIncome : 0
  };
}

// ========== COMMUTE ==========
// Recorded commute minutes per day (not simulated).
export function recordedCommute(state, age, pathway) {
  if (age < 20 || age >= 60 || !['work', 'vocational'].includes(pathway)) return null;
  const finance = recordedFinance(state, age);
  if (!finance) return null;
  return monthlyFlow({...state, age, finance}, {pathway, earnings: 0}).commute;
}

// ========== COMMUTE SCHEDULE ==========
// Symbolic 60-second day. Longer real-model commutes take more of both ends of the day;
// work retains its existing 16 units.
export function commuteSchedule(minutes) {
  const duration = minutes === null || minutes === undefined ? 12 : Math.max(7, Math.min(18, 7 + minutes / 12));
  return {depart: 20 - duration, arrive: 20, leave: 36, home: 36 + duration, duration};
}

// ========== ROUTINE EVIDENCE ==========
// Date-filtered daily routine evidence (for console/room record).
export function routineEvidence(state, age) {
  const home = residenceAt(state, age);
  const seen = (state.story?.seen ?? []).filter(e => e.age <= age);

  return {
    caseId: caseId(state),
    age,
    wake: age < 6 ? 'with mother' : age < 20 ? 'for school' : 'for work',
    breakfast: age < 6 ? 'mother\'s rice' : 'quick rice and egg',
    midday: age < 6 ? 'nap on rug' : age < 20 ? 'school lunch' : 'work canteen',
    evening: age < 6 ? 'father returns' : age < 20 ? 'homework by lamp' : 'dinner with family',
    sleep: age < 6 ? 'with mother' : 'own futon',
    moved: home.id !== 'family',
    hasCommute: recordedCommute(state, age, 'work') !== null
  };
}

// All functions exported inline above. This file has no default export.