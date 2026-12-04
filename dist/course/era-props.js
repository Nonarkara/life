// Era props for Life2.0 — free-standing objects that appear/disappear by year.
// Works with region3d.js PROPS system and diorama-plan.js eraMarks.
// Each prop: {key, from, to?, regions?, kinds?, note, source, tier}
//
// Tiers: "primary" (official), "secondary" (World Bank/UN), "tertiary" (Wikipedia),
// "reconstructed" (archaeology), "authored" (repo's curated era record).

export const ERA_PROPS = [
  // ========== 1950s pack (canal-cinema era, 1949–1960) ==========
  {
    key: 'oilLamp',
    from: 1949,
    to: 1970,
    regions: ['village', 'fringe', 'slum', 'coast', 'beach'],
    note: 'Kerosene lamp on a post; mains electricity reaches most villages only late 1970s',
    source: 'NESDC National Development Plan History; UN WPP 2024 (urban share 1960: 11.8%)',
    tier: 'authored'
  },
  {
    key: 'oxCart',
    from: 1949,
    to: 1975,
    regions: ['village', 'fringe', 'coast', 'beach'],
    note: 'Ox-drawn cart for rice and goods; pickup trucks appear in provinces from 1970s',
    source: 'Baker & Pasuk (2005) A History of Thailand; World Bank motorization data',
    tier: 'authored'
  },
  {
    key: 'radioShelf',
    from: 1949,
    to: 1976,
    regions: ['market', 'slum', 'village', 'fringe', 'condo', 'coast', 'beach', 'villa'],
    note: 'AM transistor radio on a shelf; TV begins Bangkok 1955, provinces 1960s',
    source: 'THAI_ERAS canal-cinema era record (media: AM transistor radio)',
    tier: 'authored'
  },
  {
    key: 'spiritHouse',
    from: 1949,
    to: 2026,
    regions: ['market', 'slum', 'village', 'fringe', 'condo', 'coast', 'beach', 'villa', 'tower'],
    note: 'San phra phum at every property entrance; perennially present',
    source: 'Thai folk religion ethnography (Swearer 2010); THAI_ERAS all eras',
    tier: 'authored'
  },
  {
    key: 'samlorStand',
    from: 1949,
    to: 1970,
    regions: ['market', 'slum', 'village', 'fringe', 'coast', 'beach'],
    note: 'Pedal samlor queue at market; banned in Bangkok 1960, persists in provinces',
    source: 'THAI_ERAS canal-cinema era (transport: samlor pedicabs); eraMarks samlor gate',
    tier: 'authored'
  },
  {
    key: 'canalBoat',
    from: 1949,
    to: 1965,
    regions: ['village', 'fringe', 'coast'],
    note: 'Small canal boat for daily transport; canals filled for roads from 1960s',
    source: 'NESDC Plan History (canals as rice arteries); THAI_ERAS canal-cinema era',
    tier: 'authored'
  },

  // ========== 1990s pack (boom-modem + tom-yum-goong eras, 1987–2004) ==========
  {
    key: 'vhsShelf',
    from: 1976,
    to: 2005,
    regions: ['market', 'slum', 'village', 'fringe', 'condo', 'coast', 'beach', 'villa', 'tower'],
    note: 'VHS rental stall or shelf; VCDs from 1990s, DVDs from 2000s',
    source: 'THAI_ERAS pre-skytrain-soi (media: VHS rental stalls); boom-modem (VCDs)',
    tier: 'authored'
  },
  {
    key: 'wallPhone',
    from: 1976,
    to: 2005,
    regions: ['market', 'slum', 'village', 'fringe', 'condo', 'coast', 'beach', 'villa', 'tower'],
    note: 'One rotary landline per household; mobile from 1997, smartphones from 2005',
    source: 'THAI_ERAS pre-skytrain-soi (summary: one household landline); eraMarks',
    tier: 'authored'
  },
  {
    key: 'vcdPlayer',
    from: 1990,
    to: 2010,
    regions: ['market', 'slum', 'village', 'fringe', 'condo', 'coast', 'beach', 'villa', 'tower'],
    note: 'VCD player under TV; peaks 1990s, replaced by DVD then streaming',
    source: 'THAI_ERAS boom-modem (media: VCDs); Wikipedia: VCD in Thailand',
    tier: 'authored'
  },
  {
    key: 'hondaCub',
    from: 1987,
    to: 2026,
    regions: ['market', 'slum', 'village', 'fringe', 'condo', 'coast', 'beach', 'villa', 'tower'],
    note: 'Honda Cub/C100 — the ubiquitous work motorcycle; 3M+ sold by 2000',
    source: 'Thai Honda sales data; World Bank motorization; THAI_ERAS motorbike gate',
    tier: 'authored'
  },
  {
    key: 'dialupModem',
    from: 1987,
    to: 2005,
    regions: ['condo', 'villa', 'tower', 'market'],
    note: 'US Robotics 14.4k/28.8k modem tying up the landline; broadband from 2000s',
    source: 'THAI_ERAS boom-modem (summary: dial-up modem); eraMarks modem gate',
    tier: 'authored'
  },
  {
    key: 'skytrainPillar',
    from: 1999,
    to: 2026,
    regions: ['market', 'condo', 'villa', 'tower'],
    note: 'BTS Skytrain viaduct pillar with logo; first line Dec 1999',
    source: 'BTS official history; THAI_ERAS tom-yum-goong milestone (Dec 1999 BTS)',
    tier: 'authored'
  },

  // ========== Cross-era persistent ==========
  {
    key: 'schoolUniform',
    from: 1949,
    to: 2026,
    regions: ['market', 'slum', 'village', 'fringe', 'condo', 'coast', 'beach', 'villa', 'tower'],
    note: 'White shirt, navy shorts/skirt; collar style changes by decade',
    source: 'Thai MOE uniform regulations; THAI_ERAS all eras',
    tier: 'authored'
  },
  {
    key: 'monkBowl',
    from: 1949,
    to: 2026,
    regions: ['market', 'slum', 'village', 'fringe', 'condo', 'coast', 'beach', 'villa'],
    note: 'Alms bowl on morning pindabat; daily sight in every Thai community',
    source: 'Thai Buddhist practice; THAI_ERAS all eras',
    tier: 'authored'
  }
];

/**
 * Get era props for a specific year and region style.
 * Returns array of prop keys that exist in that year/region.
 */
export function getEraPropsFor(year, regionStyle) {
  if (!Number.isFinite(year)) return [];
  return ERA_PROPS
    .filter(p => year >= p.from && (p.to === undefined || year <= p.to))
    .filter(p => !p.regions || p.regions.includes(regionStyle))
    .map(p => p.key);
}

/**
 * Get full era prop objects for a year and region (for rendering).
 */
export function getEraPropObjects(year, regionStyle) {
  if (!Number.isFinite(year)) return [];
  return ERA_PROPS
    .filter(p => year >= p.from && (p.to === undefined || year <= p.to))
    .filter(p => !p.regions || p.regions.includes(regionStyle));
}

/**
 * Era prop definitions for the 1950s pack (MVP).
 */
export const PROPS_1950s = ERA_PROPS.filter(p => p.from <= 1960 && (p.to === undefined || p.to >= 1949));

/**
 * Era prop definitions for the 1990s pack (MVP).
 */
export const PROPS_1990s = ERA_PROPS.filter(p => p.from <= 2004 && (p.to === undefined || p.to >= 1987));

/**
 * Wardrobe colour sets by era and class.
 * Three-colour rule: top, bottom, trim. Pattern/bottomPattern for variety.
 */
export const ERA_WARDROBE = {
  // 1950s (canal-cinema era)
  '1950s': {
    low_class:       {top: '#7a5a3a', bottom: '#3d3428', trim: '#d9c8a0', pattern: 0, bottomPattern: 0}, // cotton wrap, faded shorts
    working_class:   {top: '#6d5a4a', bottom: '#2f2b25', trim: '#c9b89a', pattern: 0, bottomPattern: 0}, // work shirt, dark trousers
    middle_class:    {top: '#8a7a6a', bottom: '#3a3630', trim: '#e8dcc8', pattern: 1, bottomPattern: 0}, // pressed shirt, tailored pants
    bureaucratic_class: {top: '#5a5248', bottom: '#1f1d1b', trim: '#c9b090', pattern: 2, bottomPattern: 1}  // civil service uniform
  },
  // 1990s (boom-modem + tom-yum-goong eras)
  '1990s': {
    low_class:       {top: '#c97a4a', bottom: '#2a3a4a', trim: '#e8dcc8', pattern: 1, bottomPattern: 0}, // bright polo, jeans
    working_class:   {top: '#a86a3a', bottom: '#2f3a4a', trim: '#d8c8a0', pattern: 0, bottomPattern: 1}, // factory uniform, dark denim
    middle_class:    {top: '#6a8a9a', bottom: '#3a2f3a', trim: '#f0e8d8', pattern: 2, bottomPattern: 0}, // office shirt, chinos
    bureaucratic_class: {top: '#4a5a6a', bottom: '#2a2a3a', trim: '#c8c8b8', pattern: 1, bottomPattern: 1}  // updated civil service
  }
};

/**
 * Get wardrobe for an era label and class.
 * Era labels: '1950s', '1990s', or any THAI_ERAS id.
 */
export function getWardrobe(eraLabel, className) {
  const era = ERA_WARDROBE[eraLabel];
  if (!era) return null;
  const wardrobe = era[className];
  if (!wardrobe) return null;
  return {...wardrobe};
}

/**
 * Map calendar year to era label for wardrobe lookup.
 */
export function eraLabelForYear(year) {
  if (year >= 1949 && year <= 1960) return '1950s';
  if (year >= 1987 && year <= 2004) return '1990s';
  return '1990s'; // default to modern
}

// All functions/constants exported inline above. This file has no default export.