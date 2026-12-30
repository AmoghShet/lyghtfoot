import { stairs, candles, wallLantern, picture, lay, ASHLAR, SLAB, SOOT, CANDLE_LIGHT } from './kit.js';
import { east } from './plan.js';
import { WELL } from './under.js';

// Under the street: a crypt beneath the north half of the nave, and a tunnel from it to
// the burial chapel in the graveyard. Nothing above ground shows that the two are joined.
//
//   stair down    from the north end of the cathedral's west aisle
//   crypt         x -6..6, z -97.5..-72, two rows of pillars
//   tunnel        east from the crypt along z -82.6 to under the chapel
//   stair up      inside the chapel, along its north wall
//
// The floor is 4.3 m down and the ceiling 3 m above it: room to run and slide, not to jump.
const FLOOR = -4.3;
const CEILING = -1.3;
const T = 0.4;                         // wall thickness
const DOWN = { x0: -9.6, x1: -8, z0: -95.5, z1: -89.5 };   // stair from the aisle
const MOUTH = { z0: -83.4, z1: -81.8 };                    // where the tunnel leaves the crypt
// The stair into the chapel keeps its size and stands against the chapel's north wall,
// wherever the plan has put the chapel; the tunnel turns north to reach it.
const UP = { x0: east.x(38), x1: east.x(38) + 6, z0: east.z(-83.4), z1: east.z(-83.4) + 1.6 };
const TURN = { x0: UP.x0 - 3.8, x1: UP.x0 - 2.2 };
const HALL = { x0: -6, x1: 6, z0: -97.5, z1: -72 };

// Holes the stairs need in the ground above, each widened by the walls beside the stair.
export const CRYPT_HOLES = {
  cathedral: [DOWN.x0 - 0.3, DOWN.z0, DOWN.x1 + 0.3, DOWN.z1],
  graveyard: [UP.x0, UP.z0 - 0.3, UP.x1, UP.z1 + 0.3],
};

const ROCK = { ...ASHLAR, tint: 0.62 };
const FLAGS = { ...SLAB, tint: 0.5, show: ['top'] };
const VAULT = { ...ASHLAR, tint: 0.45, show: ['bottom'] };

// One underground space: its floor and its ceiling. Walls are added separately, because
// neighbouring spaces share them.
function space(L, [x0, z0], [x1, z1]) {
  L.box([x0, FLOOR - 1, z0], [x1, FLOOR, z1], FLAGS);
  L.box([x0, CEILING, z0], [x1, -1, z1], VAULT);
}

export function buildCrypt(L) {
  const h = HALL;

  // Stair down from the aisle, between two walls that end flush with the aisle floor.
  stairs(L, { min: [DOWN.x0, DOWN.z0], max: [DOWN.x1, DOWN.z1], low: FLOOR, high: 0, rises: '+z', base: FLOOR - 1, style: { ...ASHLAR, tint: 0.8 } });
  L.box([DOWN.x0 - 0.3, FLOOR - 1, DOWN.z0], [DOWN.x0, 0, DOWN.z1], ROCK);
  L.box([DOWN.x1, FLOOR - 1, DOWN.z0], [DOWN.x1 + 0.3, 0, DOWN.z1], ROCK);
  L.box([DOWN.x0, CEILING, DOWN.z0 - 0.3], [DOWN.x1, 0, DOWN.z0], { ...ROCK, show: ['south'] });

  // Landing at its foot, and the way through into the crypt.
  space(L, [DOWN.x0, h.z0], [h.x0, DOWN.z0]);
  L.box([DOWN.x0 - T, FLOOR, h.z0], [DOWN.x0, -1, DOWN.z0], ROCK);
  L.box([DOWN.x1, FLOOR, DOWN.z0], [h.x0, -1, DOWN.z0 + T], ROCK);

  // The crypt.
  space(L, [h.x0, h.z0], [h.x1, h.z1]);
  L.box([DOWN.x0 - T, FLOOR, h.z0 - T], [h.x1 + T, -1, h.z0], ROCK);
  // The west wall, with the mouth of the passage from the cloister well (under.js).
  L.box([h.x0 - T, FLOOR, DOWN.z0], [h.x0, -1, WELL.z - WELL.half], ROCK);
  L.box([h.x0 - T, FLOOR, WELL.z + WELL.half], [h.x0, -1, h.z1], ROCK);
  L.box([h.x0 - T, WELL.head, WELL.z - WELL.half], [h.x0, -1, WELL.z + WELL.half], ROCK);
  L.box([h.x0 - T, FLOOR - 1, WELL.z - WELL.half], [h.x0, FLOOR, WELL.z + WELL.half], FLAGS);
  L.box([h.x1, FLOOR, h.z0], [h.x1 + T, -1, MOUTH.z0], ROCK);
  L.box([h.x1, FLOOR, MOUTH.z1], [h.x1 + T, -1, h.z1], ROCK);
  L.box([h.x0 - T, FLOOR, h.z1], [h.x1 + T, -1, h.z1 + T], ROCK);
  for (const x of [-2.4, 1.6]) {
    for (let z = -94; z <= -74; z += 4) {
      if (x > 0 && z === -82) continue; // leave the line to the tunnel mouth clear
      L.box([x, FLOOR, z - 0.4], [x + 0.8, CEILING, z + 0.4], { ...ASHLAR, tint: 0.8 });
    }
  }
  for (const [x, z] of [[-5.6, -91], [-5.6, -80.4], [4.6, -91], [4.6, -77]]) {
    L.box([x, FLOOR, z - 1.1], [x + 1, FLOOR + 0.9, z + 1.1], { ...ASHLAR, tint: 0.95, faces: { top: null } });
    lay(L, 'effigy', [x, z - 1.1], [x + 1, z + 1.1], FLOOR + 0.9, '-z');
  }
  // The older dead, stacked in the walls.
  for (const z of [-95, -86.5, -74.5]) picture(L, 'ossuary', { axis: 'z', at: h.x0 + 0.03, c: z, y0: FLOOR + 0.4, w: 2, h: 2, out: 1 });
  for (const z of [-94.5, -86, -74.5]) picture(L, 'ossuary', { axis: 'z', at: h.x1 - 0.03, c: z, y0: FLOOR + 0.4, w: 2, h: 2, out: -1 });
  for (const x of [-3.5, 3.5]) picture(L, 'ossuary', { axis: 'x', at: h.z1 - 0.03, c: x, y0: FLOOR + 0.4, w: 2, h: 2, out: -1 });
  for (const x of [12, 23, 34]) picture(L, 'ossuary', { axis: 'x', at: MOUTH.z0 + 0.03, c: x, y0: FLOOR + 0.5, w: 1.4, h: 1.4, out: 1, tint: 0.8 });
  candles(L, 0, -92, FLOOR, 7);
  candles(L, 0, -76, FLOOR, 7);
  wallLantern(L, h.x0, FLOOR + 2, -84, 1, 0, { radius: 7, color: CANDLE_LIGHT });

  // The tunnel: east under the lane, north under the graveyard, and east again to the
  // foot of the stair up into the chapel.
  space(L, [h.x1, MOUTH.z0], [TURN.x1, MOUTH.z1]);
  L.box([h.x1 + T, FLOOR, MOUTH.z0 - T], [TURN.x0, -1, MOUTH.z0], ROCK);
  L.box([h.x1 + T, FLOOR, MOUTH.z1], [TURN.x1 + T, -1, MOUTH.z1 + T], ROCK);
  space(L, [TURN.x0, UP.z0], [TURN.x1, MOUTH.z0]);
  L.box([TURN.x0 - T, FLOOR, UP.z0 - T], [TURN.x0, -1, MOUTH.z0], ROCK);
  L.box([TURN.x1, FLOOR, UP.z1], [TURN.x1 + T, -1, MOUTH.z1], ROCK);
  L.box([TURN.x0, FLOOR, UP.z0 - T], [UP.x0, -1, UP.z0], ROCK);
  space(L, [TURN.x1, UP.z0], [UP.x0, UP.z1]);
  L.box([TURN.x1, FLOOR, UP.z1], [UP.x0, -1, UP.z1 + T], ROCK);
  wallLantern(L, 17, FLOOR + 2, MOUTH.z0, 0, 1, { radius: 6, color: CANDLE_LIGHT });
  wallLantern(L, 32, FLOOR + 2, MOUTH.z1, 0, -1, { radius: 6, color: CANDLE_LIGHT });
  wallLantern(L, TURN.x0, FLOOR + 2, (MOUTH.z0 + UP.z1) / 2, 1, 0, { radius: 6, color: CANDLE_LIGHT });
  stairs(L, { min: [UP.x0, UP.z0], max: [UP.x1, UP.z1], low: FLOOR, high: 0, rises: '+x', base: FLOOR - 1, style: { ...ASHLAR, tint: 0.8 } });
  L.box([UP.x0, FLOOR - 1, UP.z0 - 0.3], [UP.x1, 0, UP.z0], ROCK);
  L.box([UP.x0, FLOOR - 1, UP.z1], [UP.x1, 0, UP.z1 + 0.3], ROCK);
  L.box([UP.x0 - 0.3, CEILING, UP.z0], [UP.x0, 0, UP.z1], { ...ROCK, show: ['east'] });
}

// Where the tunnel goes, for the tests that walk it.
export const TUNNEL = { mouth: (MOUTH.z0 + MOUTH.z1) / 2, turn: (TURN.x0 + TURN.x1) / 2, stair: UP };

export const CRYPT_ZONES = [
  { min: [DOWN.x0 - 1, -8, HALL.z0 - 1], max: [TURN.x1 + 1, -1.2, HALL.z1 + 1], name: 'crypt' },
  { min: [TURN.x0 - 1, -8, UP.z0 - 1], max: [UP.x1, -1.2, MOUTH.z1 + 1], name: 'crypt' },
];
