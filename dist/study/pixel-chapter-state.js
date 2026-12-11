import {balanced, begin, configureLife, live, newLife, rand, validate} from '../course/sim.js';
import {encounterById, resolveEncounter} from '../course/encounters.js';
import {choiceAvailable} from '../course/finance.js';

export const encounter = encounterById('r_no_buffer_2');
export const saveKey = 'life-pixel-chapter-v1';

function resolve(state, id) {
  return resolveEncounter(state, id, rand(state.seed, state.age, 'encounter-outcome'));
}

function chapterOpening() {
  // This cohort and seed reach No Buffer through the ordinary encounter queue.
  const intake = {class:'low_class', birthYear:1970, region:'nakhon-sawan', moves:null, attributes:balanced()};
  let life = begin(configureLife(newLife(4), intake));
  while (life.stage === 'review' && life.age <= encounter.max) {
    const pending = encounterById(life.story.pending?.id);
    if (pending === encounter && validate(life) && pending.options.every(option => choiceAvailable(life, option))) {
      return life;
    }
    const option = pending?.options.find(option => choiceAvailable(life, option));
    const next = option ? resolve(life, option.id) : live(life);
    if (next === life) break;
    life = next;
  }
  throw new Error('The pilot cohort no longer reaches both chapter options.');
}

export const opening = chapterOpening();
export function chapterResult(choice, advanced = false) {
  if (!encounter.options.some(option => option.id === choice)) return null;
  const resolved = resolve(opening, choice);
  if (resolved === opening || !validate(resolved)) return null;
  const record = resolved.story.seen.at(-1);
  const next = advanced ? live(resolved) : null;
  if (advanced && (next === resolved || !validate(next))) return null;
  return {record, next};
}
