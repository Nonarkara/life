// Wire the existing hand-painted anime plates into key lived moments and decisions.
// Lazy-loads only when an encounter opens so landing/intake stay lightweight.
import {prepareStageArt,platePath} from './anime-assets.js';
import {regionIdFor} from './regions.js';

const HOME_STYLES = new Set(['slum','condo','villa','tower','tokyo','newengland','brick']);
const ABROAD_STYLES = new Set(['tokyo','newengland','brick','tower']);

// A painting is a claim about where a scene happens, so it has to be earned by the scene's own words.
// The first place the title or the prompt names is the place shown. A scene that names none has no
// painting: the living town beside it is picture enough, and a wrong room is worse than no room.
const NIGHT = /\b(midnight|at night|last bus|(one|two|three|four) in the morning|after dark)\b/i;
const PLACES = [
  ['hospital', /\b(hospital|clinic|the ward|operating room|health (centre|station|van))\b/i],
  ['school', /\b(classroom|exam (room|hall)|the walls of the school|at (the )?(school|university|college)|(school|university) (gate|yard|hall|library)|tutoring school|campus|blackboard)\b/i],
  ['site', /\b(building site|construction site)\b/i],
  ['stall', /\b(stall|noodle cart|food cart)\b/i],
  ['shop', /\b(gold shop|pawnshop|shophouse|the counter|rice shop)\b/i],
  ['work', /\b(the office|your office|at your desk|meeting room)\b/i],
  ['street', /\b(pavement|the soi|back road|the kerb|street corner|motorbike taxi)\b/i],
  ['home', /\b(kitchen|your (mother|father|parents|grandmother)'s house|at home|the back door|bedroom|living room|family table)\b/i]
];
export function placeNamed(scene) {
  const words = [scene.title, scene.prompt].filter(x => typeof x === 'string').join('. ');
  let first = null;
  for (const [place, pattern] of PLACES) { const at = words.search(pattern); if (at >= 0 && (!first || at < first.at)) first = {place, at}; }
  return first && {place: first.place, night: NIGHT.test(words)};
}
const isEncounter = scene => typeof scene?.prompt === 'string' && scene.station === undefined;
function plateForWords(state, scene, has) {
  const named = placeNamed(scene);
  if (!named) return null;
  const style = regionIdFor(state?.birth) === 'khlong-toei' ? 'slum' : state?.birth?.style, abroad = ABROAD_STYLES.has(style);
  const wanted = {street: [named.night ? 'street-night' : 'street-day'], home: [...(HOME_STYLES.has(style) ? [`home-${named.night ? 'night' : 'day'}@${style}`] : []), named.night ? 'home-night' : 'home-day'],
    school: [...(abroad ? [`school@${style}`] : []), 'school'], work: [...(abroad ? [`work@${style}`] : []), 'work']}[named.place] ?? [named.place];
  return wanted.find(has) ?? null;
}

export function plateForEncounter(state, scene, manifest = null) {
  if (!scene?.id) return null;
  // A pivot belongs to a station of life and keeps the painting chosen for it below.
  if (isEncounter(scene)) return plateForWords(state, scene, key => !manifest?.plates || Object.hasOwn(manifest.plates, key));
  const id = String(scene.id);
  const cat = String(scene.category ?? '');
  const age = Number(state?.age ?? 0);
  const abroadStyle = state?.birth?.style;
  const has = key => !manifest?.plates || Object.hasOwn(manifest.plates, key);
  const pick = (...keys) => keys.find(has) ?? keys[keys.length - 1] ?? null;

  // Major pivot & encounter mappings so every decision carries grounded Thai atmosphere.
  if (/(^lg-|sport|ball|league|football|swim|match)/i.test(id)) {
    return pick('beat-court', 'court');
  }
  if (/(child-sponsor|school-apprentice|partner-business|class_family_business)/i.test(id)) {
    return pick('shop', 'street-dusk');
  }
  if (/(love|date|dating|partner|marry|wedding|commitment|crush|heart)/i.test(id)) {
    return pick('beat-bridge', 'street-dusk');
  }
  if (/(fight|attack|bully|gang|brawl|scam|rob|assault)/i.test(id)) {
    return pick(/bully|school/i.test(id) ? 'beat-classroom' : 'beat-alley', 'street-night');
  }
  if (/(child-water-bike|bike|bicycle|lane|run)/i.test(id) && age < 25) {
    return pick('beat-lane', 'street-day');
  }
  if (/(^flood-repair$|school-leave|site|construct)/i.test(id)) {
    return pick('site', 'street-day');
  }
  if (/(flood)/i.test(id) && age < 25) {
    return pick('beat-lane', 'street-day');
  }
  if (/(hospital|clinic|organ|dialysis|dengue|tb|asthma|ill|sick|injury|doctor|treatment|death|funeral|stroke|cancer|health_rest)/i.test(id) || cat === 'health') {
    return pick('hospital', 'bedroom-night');
  }
  if (/(college-cost|school-fall-climb|family_exam|school|exam|college|study|teacher|tutor|university|scholarship|uniform|grad)/i.test(id) || cat === 'study') {
    const schoolStyle = ABROAD_STYLES.has(abroadStyle) ? `school@${abroadStyle}` : null;
    return pick(...(schoolStyle ? [schoolStyle] : []), 'school', 'beat-classroom');
  }
  if (/(year-abroad|geo_arbitrage|abroad|tokyo|london|boston|singapore|migration)/i.test(id)) {
    return pick('abroad', 'street-day');
  }
  if (/(child-sponsor|school-apprentice|partner-business|class_family_business|stall|market|shop|pawn|gold|loan|debt|deposit|bank|savings|top_up|customer)/i.test(id)) {
    return pick(age < 25 && !/(partner-business|class_family_business|child-sponsor|school-apprentice)/i.test(id) ? 'stall' : 'shop', 'street-dusk');
  }
  if (/(promotion-away|share-offer|city-pay|^job-|work|job|office|career|boss|promotion|salary|business|merger|company|factory|build|trade|driver|apprentice|craft)/i.test(id) || cat === 'work') {
    const workStyle = ABROAD_STYLES.has(abroadStyle) ? `work@${abroadStyle}` : null;
    return pick(...(workStyle ? [workStyle] : []), 'work', 'shop');
  }
  if (/(child-roof|empty-house|take-in|m_house|m_grandparent|home|family|mother|father|grand|parent|house|rent|remember|temple|monk|robe|merit)/i.test(id) || cat === 'family') {
    const style = regionIdFor(state?.birth) === 'khlong-toei' ? 'slum' : HOME_STYLES.has(abroadStyle) ? abroadStyle : null;
    const key = style ? `home-day@${style}` : 'home-day';
    return pick(key, 'home-day', 'bedroom-day');
  }
  if (/(three-roads|leave)/i.test(id)) {
    return pick('street-dusk', 'street-day');
  }
  if (age < 12) return pick('home-day', 'beat-lane');
  return pick('street-dusk', 'street-day');
}

export function createEncounterBanner(state, scene, translate = s => s) {
  if (isEncounter(scene) && !placeNamed(scene)) return null;
  const figure = document.createElement('figure');
  figure.className = 'encounter-plate';
  figure.hidden = true;
  const img = document.createElement('img');
  img.alt = '';
  img.decoding = 'async';
  img.loading = 'eager';
  figure.append(img);

  prepareStageArt().then(manifest => {
    if (!figure.isConnected) return;
    const key = plateForEncounter(state, scene, manifest);
    const rel = key ? platePath(key) : null;
    if (!rel) return;
    img.onload = () => {
      if (figure.isConnected) figure.hidden = false;
    };
    img.onerror = () => {
      figure.hidden = true;
    };
    img.src = new URL(rel, new URL('../course/anime/', import.meta.url)).href;
  }).catch(() => {
    figure.hidden = true;
  });

  return figure;
}
