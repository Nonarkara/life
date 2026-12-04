// Art Direction for Life2.0 — centralized material roles and shared toon-light ramp
// Japanese-animation painted-background / cel-light separation + quiet console
// No bloom, no postprocessing, no borrowed art. Shared palette material roles.

import * as T from 'three';

// ========== MATERIAL ROLES ==========
// Every surface in the inhabited world gets one role. The role decides:
// - base colour family (from Wada chords)
// - light response (toon step, shadow behaviour)
// - texture hint (paper, plaster, wood, tile, cloth, metal)

export const MATERIAL_ROLES = {
  // Ground / floor
  'ground.paper': {base: '#f4f0e6', ramp: 'paper', shadow: 0.28, roughness: 0.95},
  'ground.plaster': {base: '#efe9e2', ramp: 'paper', shadow: 0.3, roughness: 0.9},
  'ground.tatami': {base: '#d8c8a0', ramp: 'paper', shadow: 0.25, roughness: 0.85},
  'ground.tile': {base: '#e8e4d8', ramp: 'tile', shadow: 0.22, roughness: 0.4},
  'ground.wood': {base: '#c9b28a', ramp: 'wood', shadow: 0.2, roughness: 0.6},
  'ground.earth': {base: '#b8a07a', ramp: 'paper', shadow: 0.3, roughness: 1.0},

  // Walls
  'wall.plaster': {base: '#efe9e2', ramp: 'paper', shadow: 0.3, roughness: 0.85},
  'wall.wood': {base: '#d8c8a6', ramp: 'wood', shadow: 0.25, roughness: 0.7},
  'wall.tile': {base: '#e2dccd', ramp: 'tile', shadow: 0.2, roughness: 0.35},
  'wall.concrete': {base: '#b9b6aa', ramp: 'concrete', shadow: 0.35, roughness: 0.8},
  'wall.shopfront': {base: '#f0e8d4', ramp: 'paper', shadow: 0.18, roughness: 0.6},

  // Roof / ceiling
  'roof.tile': {base: '#a15f49', ramp: 'tile', shadow: 0.4, roughness: 0.5},
  'roof.metal': {base: '#8d9290', ramp: 'metal', shadow: 0.45, roughness: 0.3},
  'roof.thatch': {base: '#8a7050', ramp: 'wood', shadow: 0.3, roughness: 0.9},
  'ceiling.plaster': {base: '#f2eee2', ramp: 'paper', shadow: 0.15, roughness: 0.85},
  'ceiling.wood': {base: '#c9b89a', ramp: 'wood', shadow: 0.2, roughness: 0.7},

  // Furniture / objects
  'furniture.wood': {base: '#7d6a52', ramp: 'wood', shadow: 0.3, roughness: 0.65},
  'furniture.lacquer': {base: '#a5312a', ramp: 'lacquer', shadow: 0.25, roughness: 0.2},
  'furniture.metal': {base: '#7a7f7e', ramp: 'metal', shadow: 0.35, roughness: 0.25},
  'furniture.cloth': {base: '#d9d4c6', ramp: 'cloth', shadow: 0.2, roughness: 0.9},
  'furniture.paper': {base: '#f2eee2', ramp: 'paper', shadow: 0.15, roughness: 0.95},

  // Fixtures
  'fixture.lamp': {base: '#d9d4c6', ramp: 'metal', shadow: 0.2, roughness: 0.3},
  'fixture.shutter': {base: '#5f4a38', ramp: 'wood', shadow: 0.4, roughness: 0.5},
  'fixture.shelf': {base: '#a99773', ramp: 'wood', shadow: 0.2, roughness: 0.6},
  'fixture.desk': {base: '#77684f', ramp: 'wood', shadow: 0.25, roughness: 0.6},

  // Personal items
  'item.school-case': {base: '#6d5a48', ramp: 'leather', shadow: 0.25, roughness: 0.4},
  'item.book': {base: '#8a5a3a', ramp: 'cloth', shadow: 0.2, roughness: 0.7},
  'item.futon': {base: '#f2eee2', ramp: 'cloth', shadow: 0.15, roughness: 0.95},
  'item.pillow': {base: '#efe9e2', ramp: 'cloth', shadow: 0.12, roughness: 0.9},

  // Character clothing (uses cast-wardrobe palette)
  'cloth.shirt': {base: null, ramp: 'cloth', shadow: 0.18, roughness: 0.8},
  'cloth.bottom': {base: null, ramp: 'cloth', shadow: 0.2, roughness: 0.75},
  'cloth.trim': {base: null, ramp: 'cloth', shadow: 0.15, roughness: 0.85},

  // Outdoor
  'street.asphalt': {base: '#c6bea9', ramp: 'concrete', shadow: 0.3, roughness: 0.7},
  'street.stone': {base: '#b4ae9e', ramp: 'stone', shadow: 0.35, roughness: 0.6},
  'canal.water': {base: '#5b7f80', ramp: 'water', shadow: 0.05, roughness: 0.02},
  'pond.water': {base: '#4f6d68', ramp: 'water', shadow: 0.08, roughness: 0.05},
  'plant.leaf': {base: '#55734f', ramp: 'leaf', shadow: 0.2, roughness: 0.85},
  'plant.trunk': {base: '#5f4a38', ramp: 'wood', shadow: 0.3, roughness: 0.7}
};

// ========== RAMP DEFINITIONS ==========
// Each ramp is a 3-step toon threshold (no bloom, no gradient)
// step0: shadowed, step1: mid, step2: lit, step3: highlight

export const RAMPS = {
  paper: {
    steps: 3,
    shadow: 0.35,
    mid: 0.65,
    lit: 0.95,
    getColours: (base) => {
      const c = new T.Color(base);
      return {
        shadow: c.clone().multiplyScalar(0.45),
        mid: c.clone().multiplyScalar(0.85),
        lit: c.clone().multiplyScalar(1.15),
        highlight: c.clone().multiplyScalar(1.35)
      };
    }
  },
  wood: {
    steps: 3,
    shadow: 0.4,
    mid: 0.7,
    lit: 0.98,
    getColours: (base) => {
      const c = new T.Color(base);
      return {
        shadow: c.clone().multiplyScalar(0.4),
        mid: c.clone().multiplyScalar(0.8),
        lit: c.clone().multiplyScalar(1.1),
        highlight: c.clone().multiplyScalar(1.25)
      };
    }
  },
  tile: {
    steps: 3,
    shadow: 0.3,
    mid: 0.6,
    lit: 0.9,
    getColours: (base) => {
      const c = new T.Color(base);
      return {
        shadow: c.clone().multiplyScalar(0.35),
        mid: c.clone().multiplyScalar(0.75),
        lit: c.clone().multiplyScalar(1.0),
        highlight: c.clone().multiplyScalar(1.15)
      };
    }
  },
  metal: {
    steps: 3,
    shadow: 0.25,
    mid: 0.55,
    lit: 0.85,
    getColours: (base) => {
      const c = new T.Color(base);
      return {
        shadow: c.clone().multiplyScalar(0.3),
        mid: c.clone().multiplyScalar(0.65),
        lit: c.clone().multiplyScalar(0.95),
        highlight: c.clone().multiplyScalar(1.2)
      };
    }
  },
  cloth: {
    steps: 3,
    shadow: 0.3,
    mid: 0.6,
    lit: 0.92,
    getColours: (base) => {
      const c = new T.Color(base);
      return {
        shadow: c.clone().multiplyScalar(0.35),
        mid: c.clone().multiplyScalar(0.8),
        lit: c.clone().multiplyScalar(1.1),
        highlight: c.clone().multiplyScalar(1.25)
      };
    }
  },
  leather: {
    steps: 3,
    shadow: 0.35,
    mid: 0.65,
    lit: 0.9,
    getColours: (base) => {
      const c = new T.Color(base);
      return {
        shadow: c.clone().multiplyScalar(0.3),
        mid: c.clone().multiplyScalar(0.7),
        lit: c.clone().multiplyScalar(1.0),
        highlight: c.clone().multiplyScalar(1.15)
      };
    }
  },
  lacquer: {
    steps: 3,
    shadow: 0.2,
    mid: 0.5,
    lit: 0.8,
    getColours: (base) => {
      const c = new T.Color(base);
      return {
        shadow: c.clone().multiplyScalar(0.25),
        mid: c.clone().multiplyScalar(0.6),
        lit: c.clone().multiplyScalar(0.9),
        highlight: c.clone().multiplyScalar(1.3)
      };
    }
  },
  concrete: {
    steps: 3,
    shadow: 0.4,
    mid: 0.7,
    lit: 0.95,
    getColours: (base) => {
      const c = new T.Color(base);
      return {
        shadow: c.clone().multiplyScalar(0.35),
        mid: c.clone().multiplyScalar(0.75),
        lit: c.clone().multiplyScalar(1.05),
        highlight: c.clone().multiplyScalar(1.2)
      };
    }
  },
  stone: {
    steps: 3,
    shadow: 0.35,
    mid: 0.65,
    lit: 0.9,
    getColours: (base) => {
      const c = new T.Color(base);
      return {
        shadow: c.clone().multiplyScalar(0.3),
        mid: c.clone().multiplyScalar(0.7),
        lit: c.clone().multiplyScalar(0.95),
        highlight: c.clone().multiplyScalar(1.1)
      };
    }
  },
  leaf: {
    steps: 3,
    shadow: 0.25,
    mid: 0.55,
    lit: 0.85,
    getColours: (base) => {
      const c = new T.Color(base);
      return {
        shadow: c.clone().multiplyScalar(0.25),
        mid: c.clone().multiplyScalar(0.6),
        lit: c.clone().multiplyScalar(0.95),
        highlight: c.clone().multiplyScalar(1.15)
      };
    }
  },
  water: {
    steps: 3,
    shadow: 0.1,
    mid: 0.4,
    lit: 0.75,
    getColours: (base) => {
      const c = new T.Color(base);
      return {
        shadow: c.clone().multiplyScalar(0.15),
        mid: c.clone().multiplyScalar(0.5),
        lit: c.clone().multiplyScalar(0.8),
        highlight: c.clone().multiplyScalar(1.1)
      };
    }
  }
};

// ========== SHARED TOON-LIGHT RAMP ==========
// One lightRamp texture used by ALL materials (characters, rooms, districts, props)
// No per-material bloom or postprocessing. Single 1D texture, 256px.

let _lightRampTexture = null;

export function lightRamp() {
  if (!_lightRampTexture) {
    const size = 256;
    const data = new Uint8Array(size * 4);
    for (let i = 0; i < size; i++) {
      const t = i / (size - 1);
      // Three-step toon: shadow -> mid -> lit -> highlight
      let val;
      if (t < 0.35) val = 0.3 + t * 1.2;        // shadow ramp
      else if (t < 0.65) val = 0.7 + (t - 0.35) * 0.8; // mid ramp
      else if (t < 0.95) val = 0.95 + (t - 0.65) * 1.2; // lit ramp
      else val = 1.0 + (t - 0.95) * 2.0;         // highlight
      val = Math.min(1, Math.max(0, val));
      data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = Math.round(val * 255);
      data[i * 4 + 3] = 255;
    }
    const tex = new T.DataTexture(data, size, 1, T.RGBAFormat, T.UnsignedByteType);
    tex.magFilter = T.NearestFilter;
    tex.minFilter = T.NearestFilter;
    tex.wrapS = T.ClampToEdgeWrapping;
    tex.wrapT = T.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    _lightRampTexture = tex;
  }
  return _lightRampTexture;
}

// ========== HELPER: CREATE MATERIAL FROM ROLE ==========
export function createMaterialFromRole(roleName, customBase = null) {
  const role = MATERIAL_ROLES[roleName];
  if (!role) {
    console.warn(`Unknown material role: ${roleName}`);
    return new T.MeshToonMaterial({color: customBase || '#888888', gradientMap: lightRamp()});
  }
  const base = customBase || role.base;
  const ramp = RAMPS[role.ramp] || RAMPS.paper;
  const colors = ramp.getColours(base);

  const mat = new T.MeshToonMaterial({
    color: base,
    gradientMap: lightRamp(),
    transparent: false,
    side: T.DoubleSide
  });
  mat.userData.role = roleName;
  mat.userData.ramp = ramp;
  mat.userData.colors = colors;
  return mat;
}

// ========== PALETTE MATERIAL ROLES (Wada chords) ==========
// Chord 241: Red Orange, Dark Medici Blue, Pale Lemon Yellow, Isabella Color
// These are the held-pose palette roles for scene-study fixtures

export const PALETTE_ROLES = {
  'wada.red-orange': {base: '#c0563f', ramp: 'lacquer'},
  'wada.dark-medici-blue': {base: '#2b3f5a', ramp: 'metal'},
  'wada.pale-lemon-yellow': {base: '#f5e8a0', ramp: 'paper'},
  'wada.isabella-color': {base: '#c4a3bf', ramp: 'cloth'}
};

// ========== LEGACY COMPATIBILITY (for character3d.js, district3d.js) ==========
// Original art-direction.js exports preserved for backward compatibility.

// Palette/data/colors.json plate241: Red Orange / Dark Medici Blue /
// Pale Lemon Yellow / Isabella Color. These are screen reconstructions, not ink.
export const SOI_CHORD = {plaster: '#d9c9a6', light: '#f5e4b4', shutter: '#55777c', wood: '#a38354', case: '#bd5038', ink: '#30494e'};
const roles = new Map([
  ['#c3b79e', SOI_CHORD.plaster], ['#e5d9b9', SOI_CHORD.plaster], ['#d7caab', '#b8bca9'],
  ['#657974', SOI_CHORD.shutter], ['#566f6b', SOI_CHORD.shutter], ['#6c7d77', SOI_CHORD.shutter],
  ['#78918a', '#73918d'], ['#829a92', '#73918d'], ['#985c46', SOI_CHORD.case],
  ['#a99773', SOI_CHORD.wood], ['#dbcfad', SOI_CHORD.plaster], ['#c8bda1', SOI_CHORD.plaster],
  ['#e7dfcc', SOI_CHORD.light], ['#eee7d6', SOI_CHORD.light], ['#8f8f7c', '#839494']
]);

let _paintGrain = null;
export function paintGrain() {
  if (_paintGrain || typeof document === 'undefined') return _paintGrain;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { const x = r() * 128, y = r() * 128, l = 6 + r() * 16, a = -0.5 + r() * 0.3; g.strokeStyle = `rgba(40,40,40,${0.035 + r() * 0.05})`; g.lineWidth = 1 + r() * 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  _paintGrain = new T.CanvasTexture(c); _paintGrain.wrapS = _paintGrain.wrapT = T.RepeatWrapping; _paintGrain.repeat.set(2, 2); _paintGrain.colorSpace = T.SRGBColorSpace; return _paintGrain;
}

// Wada combination 300 (Palette data): Grenadine Pink, Cream Yellow, Turquoise Green,
// Calamine Blue. The world is pulled toward it, so it reads light and whimsical and
// stays quieter than the drawn people moving through it.
export const WORLD_CHORD = ['#f48067', '#fdbf68', '#b5decc', '#78cdd0'].map(h => new T.Color(h));
const PAPER = new T.Color('#efe7d2');
export function tint(color, amount = 0.32) { const hsl = {}; color.getHSL(hsl); let best = WORLD_CHORD[0], d = 1e9; for (const c of WORLD_CHORD) { const o = {}; c.getHSL(o); const dh = Math.min(Math.abs(o.h - hsl.h), 1 - Math.abs(o.h - hsl.h)); const k = dh * 3 + Math.abs(o.l - hsl.l); if (k < d) { d = k; best = c; } } color.lerp(best, hsl.s < 0.08 ? amount * 0.35 : amount).lerp(PAPER, 0.12); return color; }

export function illustratedMaterial(color, {character = false} = {}) {
  const chosen = roles.get(color) ?? color;
  if (character) return new T.MeshToonMaterial({color: chosen, gradientMap: lightRamp(), map: paintGrain() ?? null});
  const m = new T.MeshLambertMaterial({color: chosen}); tint(m.color); return m;
}

// An ink line around a drawn figure: the back faces of each part, pushed out along
// their normals and filled flat. It reads as a 2D outline at any camera angle.
const INK = new T.MeshBasicMaterial({color: '#2a2622', side: T.BackSide});
INK.onBeforeCompile = shader => { shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normal * 0.03;'); };
export function inkOutline(root) {
  const parts = []; root.traverse(o => { if (o.isMesh && !o.userData.ink) parts.push(o); });
  for (const o of parts) { const line = new T.Mesh(o.geometry, INK); line.userData.ink = true; line.castShadow = false; line.receiveShadow = false; o.add(line); }
}

// Drawn faces, painted onto the head itself: a wrap-around texture whose front (u=0.25 on a
// three.js sphere) carries the features, so a face still reads in profile. White ground,
// so the skin colour multiplies through untouched. One texture per expression.
const faces = new Map();
export function faceTexture(expression = 'calm', {lashes = false, elder = false} = {}) {
  const key = [expression, lashes, elder].join('/'); if (faces.has(key)) return faces.get(key); if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 256); g.lineCap = 'round'; g.lineJoin = 'round';
  const X = 128, ink = '#2a2622';
  g.fillStyle = 'rgba(244,128,103,.42)'; for (const dx of [-40, 40]) { g.beginPath(); g.ellipse(X + dx, 146, 13, 8, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = ink; g.strokeStyle = ink;
  for (const dx of [-22, 22]) { const x = X + dx;
    if (expression === 'closed') { g.lineWidth = 5; g.beginPath(); g.arc(x, 118, 9, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
    else { g.beginPath(); g.ellipse(x, 118, 6.5, expression === 'smile' ? 7 : 9, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 2.2, 114.5, 2.2, 0, Math.PI * 2); g.fill(); g.fillStyle = ink; }
    if (lashes && expression !== 'closed') { g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + (dx < 0 ? -6 : 6), 111); g.lineTo(x + (dx < 0 ? -11 : 11), 106); g.stroke(); }
    g.lineWidth = 5; g.beginPath(); const tilt = expression === 'focus' ? (dx < 0 ? 3 : -3) : 0; g.moveTo(x - 9, 103 - tilt); g.quadraticCurveTo(x, 96, x + 9, 103 + tilt); g.stroke(); }
  g.lineWidth = 3; g.beginPath(); g.moveTo(X, 126); g.lineTo(X - 4, 136); g.lineTo(X + 1, 137); g.stroke();
  g.lineWidth = 5; g.beginPath();
  if (expression === 'smile') g.arc(X, 142, 11, Math.PI * 0.15, Math.PI * 0.85); else if (expression === 'focus') { g.moveTo(X - 7, 152); g.lineTo(X + 7, 151); } else if (expression === 'closed') g.arc(X, 148, 6, Math.PI * 0.2, Math.PI * 0.8); else { g.moveTo(X - 8, 150); g.quadraticCurveTo(X, 155, X + 8, 150); }
  g.stroke();
  if (elder) { g.lineWidth = 2; for (const dx of [-34, 34]) { g.beginPath(); g.moveTo(X + dx, 112); g.lineTo(X + dx + (dx < 0 ? -5 : 5), 118); g.stroke(); } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; faces.set(key, t); return t;
}

// ========== EXPORTS ==========
// All functions/constants exported inline above. This file has no default export.