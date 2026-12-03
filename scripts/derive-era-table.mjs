// Derive the era table from the repo's own sourced records.
//
// Nothing here invents a number. Every demographic observation comes from
// research/thailand-cohort-data.json, which was fetched from the World Bank
// API and carries its own source URL per point. Every era record comes from
// dist/course/thai-history.js, which cites its sources per era. The
// pre-modern definitions come from research/era-premodern.json.
//
// A year with no observation is null. A year between two observations carries
// the last observation together with the year it was actually observed in, so
// a consumer can say "as of 1970" instead of implying a measurement.
//
//   node scripts/derive-era-table.mjs          # rewrite both outputs
//   node scripts/derive-era-table.mjs --check  # fail if the outputs are stale
//
// Outputs:
//   research/era-table.json      the human-readable research record
//   dist/course/era-table-data.js the browser-safe runtime copy
import {readFileSync, writeFileSync} from 'node:fs';
import {THAI_ERAS} from '../dist/course/thai-history.js';

const CHECK = process.argv.includes('--check');

// The demographic indicators the era table carries, with the key they use in
// research/thailand-cohort-data.json. Each is an observation series, not a
// per-year estimate.
const INDICATORS = [
  {key: 'life_expectancy_at_birth', field: 'lifeExpectancyYears'},
  {key: 'infant_mortality_per_1000', field: 'infantMortalityPer1000'},
  {key: 'fertility_rate_births_per_woman', field: 'fertilityRate'},
  {key: 'urban_share_pct', field: 'urbanSharePct'},
  {key: 'gdp_per_capita_constant_usd', field: 'gdpPerCapitaConstantUsd'},
  {key: 'gdp_per_capita_growth_pct', field: 'gdpPerCapitaGrowthPct'},
  {key: 'primary_gross_enrolment_pct', field: 'primaryGrossEnrolmentPct'},
  {key: 'secondary_gross_enrolment_pct', field: 'secondaryGrossEnrolmentPct'},
  {key: 'tertiary_gross_enrolment_pct', field: 'tertiaryGrossEnrolmentPct'},
  {key: 'population_total', field: 'populationTotal'},
  {key: 'crude_birth_rate_per_1000', field: 'crudeBirthRatePer1000'}
];

const cohort = JSON.parse(readFileSync('research/thailand-cohort-data.json', 'utf8'));
const premodern = JSON.parse(readFileSync('research/era-premodern.json', 'utf8'));

// The pre-modern spans leave 1851-1854 uncovered: thao_phraya ends in 1850
// and the Bowring era begins in 1855. An uncovered year used to fall through
// to the newest era, so 1851 reported as 2020s Bangkok. The Bowring Treaty
// was signed in 1855, so the Rattanakosin period runs to 1854.
for (const era of premodern.eras) {
  if (era.id === 'thao_phraya') era.to = 1854;
}

// Technology availability is read from the repo's own era records rather than
// asserted here. Each flag names the era whose record states it, and the
// source is that record. The flags are the repo's authored, cited era
// material; they have not been re-verified against primary statistical
// sources, and meta.gaps says so.
const ERA_SOURCES = 'dist/course/thai-history.js (THAI_ERAS era record)';
const TECHNOLOGY = [
  {key: 'tv', from: 1949, era: 'canal-cinema', note: 'era record media: black-and-white television'},
  {key: 'colourTv', from: 1976, era: 'pre-skytrain-soi', note: 'era record media: CRT colour TV'},
  {key: 'vhs', from: 1976, era: 'pre-skytrain-soi', note: 'era record media: VHS rental stalls'},
  {key: 'phoneLine', from: 1976, era: 'pre-skytrain-soi', note: 'era record summary: one household landline'},
  {key: 'modem', from: 1987, era: 'boom-modem', note: 'era record summary: dial-up modem ties up the household telephone line'},
  {key: 'mobile', from: 1997, era: 'tom-yum-goong', note: 'era record media: early mobile phones'},
  {key: 'internetCafe', from: 1997, era: 'tom-yum-goong', note: 'era record media: internet cafés'},
  {key: 'skytrain', from: 1999, era: 'tom-yum-goong', note: 'era record milestone: December 1999 BTS Skytrain opening'},
  {key: 'smartphone', from: 2005, era: 'flood-smartphones', note: 'era record media: 3G smartphones'},
  {key: 'messagingApp', from: 2005, era: 'flood-smartphones', note: 'era record media: LINE family groups'},
  {key: 'mrts', from: 2005, era: 'flood-smartphones', note: 'era record transport: MRT subways'},
  {key: 'airportRailLink', from: 2005, era: 'flood-smartphones', note: 'era record transport: Airport Rail Link'},
  {key: 'curfew', from: 2014, era: 'flood-smartphones', note: 'THAI_ERAS era record and SCENE_ERAS th_curfew'}
];
const technology = TECHNOLOGY.map(entry => ({
  ...entry,
  source: ERA_SOURCES,
  tier: 'authored',
  sourceHref: THAI_ERAS.find(e => e.id === entry.era)?.sourceHref ?? null
}));

const FROM = 1949;
const TO = 2026;

// The last observation on or before a year, labelled with the year it was
// actually observed in. No interpolation, no invented per-year values.
const lastObservation = (points, year) => {
  let best = null;
  for (const point of points) {
    if (point.year > year) break;
    if (point.value === null || point.value === undefined) continue;
    if (!best || point.year > best.year) best = point;
  }
  if (!best) return null;
  return {value: best.value, observedYear: best.year, source: best.source_url};
};

const modernEra = [];
for (let year = FROM; year <= TO; year++) {
  const row = {year};
  for (const indicator of INDICATORS) {
    const points = cohort.series[indicator.key] ?? [];
    const observation = lastObservation(points, year);
    if (observation) {
      row[indicator.field] = {
        value: observation.value,
        observedYear: observation.observedYear,
        tier: 'secondary',
        source: observation.source
      };
    } else {
      row[indicator.field] = null;
    }
  }
  modernEra.push(row);
}

const table = {
  meta: {
    description: 'Thailand era table for Life2.0. Observations carry the year they were observed in; a year without an observation is null.',
    sourceRule: 'We do not write history from memory. Every dated fact carries the source it came from. This file is derived by scripts/derive-era-table.mjs from research/thailand-cohort-data.json (World Bank API), research/era-premodern.json and dist/course/thai-history.js. Nothing is interpolated.',
    derivedBy: 'scripts/derive-era-table.mjs',
    tiers: {
      primary: 'Official statistical release (NSO, NESDC, Bank of Thailand, Ministry of Public Health)',
      secondary: 'World Bank / UN WPP / WHO / ILO modelled estimates with methodology published',
      tertiary: 'Wikipedia citing official sources; secondary source, verify against primary',
      reconstructed: 'Published anthropology/archaeology studies for pre-1960; uncertainty shown beside number',
      authored: 'The repo\'s own curated era record (dist/course/thai-history.js), which cites its own source per era'
    },
    retrieved: cohort.notes?.[0] ?? null,
    gaps: [
      'Pre-1960 demographics are null. The World Bank series start in 1960 and UN WPP was not fetched; the 1949-1959 rows carry no macro observation.',
      'Demographic values are carried forward from the last observation and name that observation year. A consumer must read observedYear before presenting the number as a value for that year.',
      'Household size is not in this table. research/thailand-cohort-data.json holds only 1970 and 2010 from census; every other year is null there too.',
      'Regional population shares, causes of death and workforce by sector before 1991 are not retrieved.',
      'Schooling is gross enrolment, which can exceed 100. It is not attainment, and there is no lower/upper secondary split.',
      'Technology flags are read from the repo\'s own era records in dist/course/thai-history.js, which cite Wikipedia and the Bangkok Post. They have not been re-verified against primary sources and are tier "authored".',
      'Pre-modern era boundaries are scholarly reconstructions. thao_phraya was extended to 1854 so the Rattanakosin period has no gap before the Bowring Treaty of 1855.',
      'Events live in dist/course/era-events.js, which is their single source of truth. This table does not restate them.',
      'Religion by era is not in this table. research/thailand-cohort-data.json holds 2015/2018/2023 snapshots only.'
    ]
  },
  eras: premodern.eras,
  technology,
  modernEra
};

const json = JSON.stringify(table, null, 2) + '\n';
const module = `// Generated by scripts/derive-era-table.mjs — do not edit by hand.
// The research record is research/era-table.json; tests/course/era-table.test.mjs
// fails if these two disagree.
export const ERA_TABLE = Object.freeze(${JSON.stringify(table, null, 2)});
`;

const outputs = [
  ['research/era-table.json', json],
  ['dist/course/era-table-data.js', module]
];

if (CHECK) {
  let stale = false;
  for (const [path, content] of outputs) {
    let current = null;
    try {
      current = readFileSync(path, 'utf8');
    } catch {
      current = null;
    }
    if (current !== content) {
      console.error(`STALE: ${path} differs from the derived output. Run: node scripts/derive-era-table.mjs`);
      stale = true;
    }
  }
  if (stale) process.exit(1);
  console.log('Era table outputs match their derivation.');
} else {
  for (const [path, content] of outputs) writeFileSync(path, content);
  console.log('Era table derived: research/era-table.json + dist/course/era-table-data.js');
  console.log(`  ${modernEra.length} year rows ${FROM}-${TO}, ${technology.length} technology flags, ${premodern.eras.length} pre-modern eras.`);
}
