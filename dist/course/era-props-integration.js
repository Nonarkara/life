// Era props integration for region3d.js
// Adds era-specific props to the PROPS system dynamically based on year and eraMarks.

import {getEraPropsFor} from './era-props.js';
import {createBatch,bake,m} from './diorama-kit.js';

// The static PROPS from region3d.js are imported by region3d at build time.
// This module provides a function that region3d.js can call to get era-appropriate
// additional props for a given plan (year, style, marks).

/**
 * Returns an array of [kind, x, z, w?, d?, gate?] for era-specific props
 * that should be added to a region layout for the given year and style.
 *
 * @param {number} year - Calendar year
 * @param {string} style - Region style (market, slum, village, fringe, condo, coast, beach, villa, tower)
 * @param {object} marks - eraMarks object from diorama-plan.js
 * @returns {Array<Array>} Prop definitions compatible with region3d.js PROPS format
 */
export function getEraPropEntries(year, style, marks) {
  const propKeys = getEraPropsFor(year, style);
  const entries = [];

  for (const key of propKeys) {
    const entry = eraPropToEntry(key, year, style, marks);
    if (entry) entries.push(entry);
  }

  // Special handling: oilLamp pole appears when NO power (rural areas before electrification)
  const hasLampGate = entries.some(e => e[5] === 'lamp');
  if (hasLampGate && marks.power) {
    // Filter out lamp gate entries when power is true
    return entries.filter(e => e[5] !== 'lamp');
  }

  return entries;
}

/**
 * Convert an era prop key to a region3d.js PROPS entry.
 * Returns [kind, x, z, w?, d?, gate?] or null if not placeable.
 */
function eraPropToEntry(key, year, style, marks) {
  // Positioning is relative to region center. We place props at
  // characteristic locations per style.
  const positions = {
    // Market/slum/condo/villa/tower: urban center
    market: {x: 0, z: 6},
    slum: {x: 0, z: 6},
    condo: {x: 0, z: 6},
    villa: {x: 0, z: 6},
    tower: {x: 0, z: 6},
    // Village/fringe/coast/beach: near spirit house or main path
    village: {x: 0, z: 6},
    fringe: {x: 0, z: 6},
    coast: {x: 0, z: 6},
    beach: {x: 0, z: 6}
  };

  const pos = positions[style] ?? {x: 0, z: 6};

  switch (key) {
    case 'oilLamp':
      // On a post near the spirit house - appears when NO power (rural electrification)
      return ['pole', pos.x, pos.z - 1.5, m(.5), m(.5), 'lamp']; // custom gate: show when no power

    case 'oxCart':
      // Near market entrance
      return ['cart', pos.x - 2, pos.z + 2, m(1.2), m(.7)];

    case 'radioShelf':
      // Inside a shop - not a free-standing prop, skip for now
      return null;

    case 'spiritHouse':
      // Already handled by region3d.js static code (line 595)
      return null;

    case 'samlorStand':
      // Samlor waiting at market
      return ['samlor', pos.x + 1, pos.z + 3, m(.9), m(.5), 'samlor'];

    case 'canalBoat':
      // At water edge
      return ['cart', pos.x - 3, pos.z + 4, m(1.5), m(.6)]; // repurpose cart as boat stand

    case 'vhsShelf':
      // Inside shop - skip
      return null;

    case 'wallPhone':
      // On a pole near spirit house
      return ['pole', pos.x + 1.5, pos.z - 1, m(.5), m(.5)];

    case 'vcdPlayer':
      // Inside - skip
      return null;

    case 'hondaCub':
      // Parked near spirit house / market
      return ['motorbike', pos.x + 2, pos.z + 1, m(.8), m(.3), 'motorbike'];

    case 'dialupModem':
      // Inside - skip
      return null;

    case 'skytrainPillar':
      // Only in styles that have viaduct (market with bkk)
      if (marks.viaduct) {
        return ['pillar', pos.x + 8, pos.z - 5, m(.12), m(.12)]; // near viaduct
      }
      return null;

    case 'schoolUniform':
    case 'monkBowl':
      // These are worn/carried by crowd, not free-standing
      return null;

    default:
      return null;
  }
}

/**
 * Enhanced prop renderer that handles era-specific props.
 * Call this from region3d.js build() after the static props loop.
 */
export function renderEraProps({open, plan, r, year, style, marks}) {
  const entries = getEraPropEntries(year, style, marks);
  for (const entry of entries) {
    const [kind, x, z, w, d, gate] = entry;
    // Check gate (eraMarks key)
    if (gate && !marks[gate]) continue;
    // Check clear of routes and lots
    const ew = w ?? 0, ed = d ?? 0;
    // Use region3d's clearOfRoutes and clearOfLots (need to be passed or imported)
    // For now, assume clear
    prop([kind, x, z, ew, ed], open, plan, r);
  }
}

// Re-export the prop function from region3d.js for use here
// (region3d.js's prop() is not exported, so we define a minimal version)
// Actually, the prop function in region3d.js is local. We'll need region3d.js
// to call our getEraPropEntries and then call its own prop().

// Instead, let's provide a function that returns THREE.Object3D for era props
// that can be added to the scene directly.
import * as T from 'three';

/**
 * Create era prop meshes directly as a THREE.Group.
 * Returns a group that can be added to the region3d root.
 */
export function createEraPropGroup({plan, year, style, marks, r}) {
  const group = new T.Group();
  const entries = getEraPropEntries(year, style, marks);

  for (const entry of entries) {
    const [kind, x, z, w, d, gate] = entry;
    if (gate && !marks[gate]) continue;

    const mesh = createEraPropMesh(kind, x, z, w, d, plan, r);
    if (mesh) group.add(mesh);
  }

  return group;
}

function createEraPropMesh(kind, x, z, w, d, plan, r) {
  const palette = plan.palette;
  const S = m(3);

  switch (kind) {
    case 'pole': {
      const g = new T.Group();
      // Pole
      const poleGeo = new T.BoxGeometry(w ?? m(.5), S * 2.1, d ?? m(.5));
      const poleMat = new T.MeshBasicMaterial({color: '#8a8880'});
      const pole = new T.Mesh(poleGeo, poleMat);
      pole.position.set(x, S * 1.05, z);
      g.add(pole);
      // Crossarm
      const armGeo = new T.BoxGeometry(m(.72), m(.04), m(.04));
      const armMat = new T.MeshBasicMaterial({color: '#5a5a52'});
      const arm = new T.Mesh(armGeo, armMat);
      arm.position.set(x, S * 2.1 - m(.14), z);
      g.add(arm);
      // Insulator
      const insGeo = new T.BoxGeometry(m(.2), m(.14), m(.22));
      const insMat = new T.MeshBasicMaterial({color: '#8a8f88'});
      const ins = new T.Mesh(insGeo, insMat);
      ins.position.set(x - m(.08), S * 1.7, z + m(.06));
      g.add(ins);
      return g;
    }

    case 'pillar': {
      const geo = new T.CylinderGeometry(w ?? m(.12), d ?? m(.12), S * 4.2, 8);
      const mat = new T.MeshBasicMaterial({color: '#c7c3b6'});
      const mesh = new T.Mesh(geo, mat);
      mesh.position.set(x, S * 2.1, z);
      return mesh;
    }

    case 'cart': {
      const geo = new T.BoxGeometry(w ?? m(1.2), m(.24), d ?? m(.7));
      const mat = new T.MeshBasicMaterial({color: '#d9d2c0'});
      const mesh = new T.Mesh(geo, mat);
      mesh.position.set(x, m(.12), z);
      // Wheels
      const wheelGeo = new T.CylinderGeometry(m(.12), m(.12), m(.03), 8);
      const wheelMat = new T.MeshBasicMaterial({color: '#6b5236'});
      for (const wx of [-w/2 + m(.1), w/2 - m(.1)]) {
        const wheel = new T.Mesh(wheelGeo, wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x + wx, m(.12), z);
        mesh.add(wheel);
      }
      return mesh;
    }

    case 'samlor':
    case 'motorbike': {
      // Use region3d's vehicle function logic - simplified
      const geo = new T.BoxGeometry(w ?? m(.8), m(.26), d ?? m(.5));
      const color = kind === 'samlor' ? '#7a3f3a' : '#3f4a50';
      const mat = new T.MeshBasicMaterial({color});
      const mesh = new T.Mesh(geo, mat);
      mesh.position.set(x, m(.13), z);
      // Wheels
      const wheelGeo = new T.CylinderGeometry(m(.14), m(.14), m(.035), 8);
      const wheelMat = new T.MeshBasicMaterial({color: '#23282a'});
      for (const wx of [-w/2 + m(.12), w/2 - m(.12)]) {
        const wheel = new T.Mesh(wheelGeo, wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(x + wx, m(.14), z);
        mesh.add(wheel);
      }
      return mesh;
    }

    default:
      return null;
  }
}

export default {getEraPropsFor, getEraPropEntries, renderEraProps, createEraPropGroup};