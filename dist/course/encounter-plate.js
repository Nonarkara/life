// Wire the existing hand-painted anime plates into key lived moments and decisions.
// Lazy-loads only when an encounter opens so landing/intake stay lightweight.
import {prepareStageArt,platePath} from './anime-assets.js';
import {regionIdFor} from './regions.js';

const HOME_STYLES = new Set(['slum','condo','villa','tower','tokyo','newengland','brick']);
const ABROAD_STYLES = new Set(['tokyo','newengland','brick','tower']);

// A painting is a claim about where a scene happens. Each one below was paired with its scene by
// reading both. Matching on words put a hospital ward beside a buffalo and a bicycle workshop beside
// a gold necklace. A scene that is not listed has no painting: the living town beside it is picture
// enough, and a wrong room is worse than no room.
const SCENES = {
  'home-day': 'child-roof buy-house house-travel empty-house parent-language w1_nanny w2_mother_in_law n1_kettle s_lost s_youngest family_exam',
  'home-night': 'th_vhs_modem b_divorce_papers r_cadet_3 n3_bite',
  'bedroom-day': 'take-in',
  'beat-room': 'h_1976_campus',
  'beat-lane': 'child-water-bike friend w2_car_block',
  'court': 'school-fall-climb',
  'shop': 'child-sponsor school-apprentice partner-business father-tools nephew',
  'site': 'school-leave',
  'school': 'college-cost girl-school gifted-child child-city w2_one_place b_south_teacher r_painter_1',
  'beat-classroom': 'w2_tutor th_bangkok_accounting',
  'stall': 'stall-paper stall-takeover w1_scale w2_stall_shift b_district_fee h_covid_stall n3_noodle',
  'work': 'promotion-away share-offer w1_envelope w2_checkup h_1992 d_boss r_scholarship_kid_4 r_singer_office_3 n3_whisper n3_award g_sign g_bond',
  'hospital': 'parent-ill treatment w1_driver w2_single_old north_ward b_thirty_baht d_loved s_fluke r_taxi_3 r_kharatchakan_3 r_rice_debt_2 r_rice_debt_5',
  'town': 'flood-move coast-boat',
  'abroad': 'year-abroad go-abroad r_scholarship_kid_3 r_tycoon_5',
  'beat-bridge': 'city-pay partner-choice w2_commute b_cheap_condo_flip i_condo',
  'street-day': 'h_transistor h_1976_names b_tv_window b_ice_cream b_street_clear b_cheap_shophouse r_win_motorsai_2',
  'street-dusk': 'r_win_motorsai_5',
  'street-night': 'b_drunk_keys',
  'beat-alley': 'd_temper',
};
const PLATE_OF = new Map(Object.entries(SCENES).flatMap(([plate, ids]) => ids.split(' ').map(id => [id, plate])));
export const paintedScenes = () => [...PLATE_OF.keys()];

// The ward was painted with a baby's cot at its right side. Only a scene about a baby shows that side.
const WITH_COT = new Set(['r_rice_debt_2']);

export function plateForEncounter(state, scene, manifest = null) {
  const plate = PLATE_OF.get(String(scene?.id ?? ''));
  if (!plate) return null;
  const has = key => !manifest?.plates || Object.hasOwn(manifest.plates, key);
  // The same room, painted for the place this life was born into.
  const style = regionIdFor(state?.birth) === 'khlong-toei' ? 'slum' : state?.birth?.style;
  const local = /^(home|bedroom)-/.test(plate) ? HOME_STYLES.has(style) : ABROAD_STYLES.has(style);
  return [...(local ? [`${plate}@${style}`] : []), plate].find(has) ?? null;
}

export function createEncounterBanner(state, scene, translate = s => s) {
  if (!plateForEncounter(state, scene)) return null;
  const figure = document.createElement('figure');
  figure.className = 'encounter-plate';
  figure.hidden = true;
  if (PLATE_OF.get(String(scene?.id ?? '')) === 'hospital' && !WITH_COT.has(scene.id)) figure.classList.add('beds-only');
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
