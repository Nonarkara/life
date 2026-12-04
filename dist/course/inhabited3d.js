// Inhabited 3D — connected shophouse street vocabulary and persistent room props
// KMUTT Tirapas field survey: narrow/deep party-wall shophouse rows, occupied thresholds
// Practitioner renovation study: daylight at front, private interior
// Unpacking developer: objects persist across moves
// Adaptations are fictional, Bangkok-soi-inspired, not a surveyed exact birthplace.

import * as T from 'three';
import {createBatch,bake,m} from './diorama-kit.js';
import {createMaterialFromRole, MATERIAL_ROLES, lightRamp} from './art-direction.js';
import {INTERIORS} from './interior-layout.js';
import {lifeRandom} from './diorama-plan.js';

// ========== SHOPHOUSE ARCHITECTURE VOCABULARY ==========
// All dimensions in real metres (1 unit = 1.55 m in scene)
// Standard Bangkok shophouse: 4-5m wide, 12-20m deep, 2-3 storeys

export const SHOPHOUSE = {
  // Standard dimensions
  WIDTH: 4.2,        // ~6.5 units
  DEPTH: 16,         // ~25 units
  STOREY_HEIGHT: 3.2, // ~5 units
  LIFT: 0.6,         // ~0.9 units (ground floor on posts)

  // Structural grid
  BAY: 3.2,          // ~5 units (column spacing)
  WALL_THICK: 0.22,  // ~0.35 units (party wall)

  // Openings
  DOOR_W: 0.9,       // ~1.4 units
  DOOR_H: 2.1,       // ~3.2 units
  WINDOW_W: 1.2,     // ~1.85 units
  WINDOW_H: 1.4,     // ~2.2 units
  SHUTTER_D: 0.08    // ~0.12 units
};

// ========== ROOM TYPES ==========
// Each room type has persistent props that move with the player

export const ROOM_TYPES = {
  'front-room': {
    name: 'Front room (street)',
    depth: 4,         // ~6.2 units from front
    daylight: 'direct',
    props: ['fixture.shelf', 'fixture.desk', 'item.school-case'],
    flooring: 'ground.tile',
    wallFinish: 'wall.plaster'
  },
  'middle-room': {
    name: 'Middle room (air well)',
    depth: 6,         // ~9.3 units
    daylight: 'skylight',
    props: ['furniture.wood', 'item.futon', 'item.pillow'],
    flooring: 'ground.wood',
    wallFinish: 'wall.plaster'
  },
  'kitchen': {
    name: 'Kitchen (rear)',
    depth: 4,
    daylight: 'indirect',
    props: ['fixture.lamp', 'furniture.wood', 'furniture.cloth'],
    flooring: 'ground.tile',
    wallFinish: 'wall.tile'
  },
  'bathroom': {
    name: 'Bathroom (rear corner)',
    depth: 2.5,
    daylight: 'vent',
    props: [],
    flooring: 'ground.tile',
    wallFinish: 'wall.tile'
  },
  'loft': {
    name: 'Loft bedroom (2nd floor)',
    depth: 8,
    daylight: 'window',
    props: ['item.futon', 'item.pillow', 'item.book'],
    flooring: 'ground.wood',
    wallFinish: 'wall.wood'
  }
};

// ========== PERSISTENT ROOM PROPS ==========
// These objects have stable IDs and move with the player across houses/moves

export const ROOM_PROPS = [
  {id: 'school-case', role: 'item.school-case', room: 'front-room', acquiredAt: 6, size: [0.4, 0.15, 0.3], pos: [1.5, 0, 2.0]},
  {id: 'futon-main', role: 'item.futon', room: 'middle-room', acquiredAt: 0, size: [1.8, 0.08, 0.9], pos: [2.0, 0, 3.5]},
  {id: 'pillow-1', role: 'item.pillow', room: 'middle-room', acquiredAt: 0, size: [0.5, 0.15, 0.35], pos: [1.8, 0.08, 3.3]},
  {id: 'pillow-2', role: 'item.pillow', room: 'loft', acquiredAt: 15, size: [0.5, 0.15, 0.35], pos: [1.8, 0.08, 1.5]},
  {id: 'bookshelf', role: 'fixture.shelf', room: 'front-room', acquiredAt: 8, size: [1.2, 0.35, 1.8], pos: [0.2, 0, 3.0]},
  {id: 'desk', role: 'fixture.desk', room: 'front-room', acquiredAt: 10, size: [1.0, 0.6, 0.75], pos: [2.5, 0, 2.5]},
  {id: 'low-table', role: 'furniture.wood', room: 'middle-room', acquiredAt: 5, size: [0.9, 0.08, 0.5], pos: [2.5, 0, 4.0]},
  {id: 'kitchen-shelf', role: 'fixture.shelf', room: 'kitchen', acquiredAt: 3, size: [1.0, 0.3, 1.6], pos: [0.3, 0, 8.5]},
  {id: 'floor-lamp', role: 'fixture.lamp', room: 'middle-room', acquiredAt: 12, size: [0.25, 1.5, 0.25], pos: [3.2, 0, 4.5]},
  {id: 'reading-lamp', role: 'fixture.lamp', room: 'loft', acquiredAt: 18, size: [0.18, 0.5, 0.18], pos: [1.5, 0.5, 1.2]}
];

// ========== CREATE INHABITED ROOMS ==========
/**
 * Build the connected shophouse interior rooms with persistent props.
 * Called from scene3d.js buildWorld().
 */
export function createInhabitedRooms({scene, box, round, palette}) {
  const r = lifeRandom(42, 'inhabited-rooms'); // deterministic seed for room layout
  const batches = new Map();
  const batchOf = (parent = scene) => {
    if (!batches.has(parent)) batches.set(parent, createBatch());
    return batches.get(parent);
  };

  // Room layout along depth axis (z from front to back)
  // Front at z=0, back at z=DEPTH
  const rooms = [
    {type: 'front-room', zStart: 0, zEnd: 4},
    {type: 'middle-room', zStart: 4, zEnd: 10},
    {type: 'kitchen', zStart: 10, zEnd: 14},
    {type: 'bathroom', zStart: 13.5, zEnd: 16},
    {type: 'loft', zStart: 4, zEnd: 12, level: 1} // 2nd floor
  ];

  for (const room of rooms) {
    const spec = ROOM_TYPES[room.type];
    if (!spec) continue;

    const zMid = (room.zStart + room.zEnd) / 2;
    const w = SHOPHOUSE.WIDTH;
    const d = room.zEnd - room.zStart;
    const floorY = (room.level || 0) * SHOPHOUSE.STOREY_HEIGHT;
    const wallH = SHOPHOUSE.STOREY_HEIGHT;

    // Floor
    const floorMat = createMaterialFromRole(spec.flooring);
    const floorBatch = batchOf(scene);
    floorBatch.box(0, room.zStart, floorY - 0.01, w, d, 0.02, floorMat.color);

    // Ceiling
    const ceilMat = createMaterialFromRole(spec.wallFinish === 'wall.wood' ? 'ceiling.wood' : 'ceiling.plaster');
    const ceilBatch = batchOf(scene);
    ceilBatch.box(0, room.zStart, floorY + wallH, w, d, 0.02, ceilMat.color);

    // Party walls (left/right) - only for ground floor
    if (!room.level) {
      const wallMat = createMaterialFromRole(spec.wallFinish);
      // Left wall
      const leftBatch = batchOf(scene);
      leftBatch.box(-SHOPHOUSE.WALL_THICK/2, room.zStart, floorY, SHOPHOUSE.WALL_THICK, d, wallH, wallMat.color);
      // Right wall
      const rightBatch = batchOf(scene);
      rightBatch.box(w, room.zStart, floorY, SHOPHOUSE.WALL_THICK, d, wallH, wallMat.color);
    }

    // Front facade (only for front-room at z=0)
    if (room.type === 'front-room') {
      buildFacade({scene, batchOf, room, spec, floorY, w, wallH, palette});
    }

    // Rear openings (kitchen/bathroom)
    if (room.type === 'kitchen' || room.type === 'bathroom') {
      buildRearOpenings({scene, batchOf, room, spec, floorY, w, wallH, palette});
    }

    // Place persistent props for this room
    placeRoomProps({scene, batchOf, room, spec, floorY, palette});
  }

  // Bake all batches
  for (const [parent, batch] of batches) {
    bake(batch, parent);
  }
}

function buildFacade({scene, batchOf, room, spec, floorY, w, wallH, palette}) {
  // Front facade: shopfront with shutters, doorway, windows above
  const acc = palette.accent;
  const frontBatch = batchOf(scene);

  // Shopfront base
  frontBatch.box(0, 0, floorY, w, 0.15, 0.05, acc);

  // Doorway (centered)
  const doorX = (w - SHOPHOUSE.DOOR_W) / 2;
  frontBatch.box(doorX, -0.08, floorY, SHOPHOUSE.DOOR_W, 0.16, SHOPHOUSE.DOOR_H, '#000000');

  // Shutters (folded up at top)
  const shutterMat = createMaterialFromRole('fixture.shutter');
  frontBatch.box(0, -0.05, floorY + SHOPHOUSE.DOOR_H, w, 0.1, SHOPHOUSE.SHUTTER_D, shutterMat.color);

  // Upper windows (2nd floor front)
  const winMat = createMaterialFromRole('wall.shopfront');
  const winY = floorY + SHOPHOUSE.STOREY_HEIGHT + 0.5;
  for (let i = 0; i < 3; i++) {
    const wx = 0.6 + i * 1.3;
    frontBatch.box(wx, -0.08, winY, SHOPHOUSE.WINDOW_W, 0.16, SHOPHOUSE.WINDOW_H, winMat.color);
  }
}

function buildRearOpenings({scene, batchOf, room, spec, floorY, w, wallH, palette}) {
  // Back wall openings for kitchen/bathroom
  const rearBatch = batchOf(scene);
  const backZ = room.zEnd;

  if (room.type === 'kitchen') {
    // Kitchen window + back door
    rearBatch.box(0.5, backZ - 0.08, floorY + 0.5, 1.0, 0.16, 1.0, '#88aaaa');
    rearBatch.box(w - 1.0, backZ - 0.08, floorY, 1.0, 0.16, SHOPHOUSE.DOOR_H, '#000000');
  } else if (room.type === 'bathroom') {
    // High ventilation window
    rearBatch.box(w/2 - 0.4, backZ - 0.08, floorY + 1.2, 0.8, 0.16, 0.6, '#88aaaa');
  }
}

function placeRoomProps({scene, batchOf, room, spec, floorY, palette}) {
  // Place persistent props that belong to this room
  const roomProps = ROOM_PROPS.filter(p => p.room === room.type);
  for (const prop of roomProps) {
    const roleSpec = MATERIAL_ROLES[prop.role];
    if (!roleSpec) continue;

    const mat = createMaterialFromRole(prop.role);
    const propBatch = batchOf(scene);

    // Convert local room coordinates to world
    const worldX = prop.pos[0];
    const worldZ = room.zStart + prop.pos[1];
    const worldY = floorY + prop.pos[2];

    const [w, h, d] = prop.size;
    propBatch.box(worldX - w/2, worldZ - d/2, worldY, w, d, h, mat.color);
  }
}

// ========== EXPORTS ==========
// All functions/constants exported inline above. This file has no default export.