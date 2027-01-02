import { ASHLAR, BRICK, SLATE, PLANK, COBBLE } from '../kit.js';
import { CITY } from '../perimeter.js';

// The ground outside the old wall. From the old wall outward, on every side:
//   moat          dry, its bed 4 m down, the old wall rising from its inner edge; its
//                 outer corners are cut at 45 degrees
//   ring street   8 m
//   inner row     18 m of buildings
//   back street   6 m
//   outer row     16 m of buildings, against the wall
//   outer wall    8 m thick: the edge of the world
// The old wall stands whole. Three gates are cut through it (perimeter.js), each with a
// bridge over the moat; the fourth way out is through the end of the walls round the
// timber street, which stand in the moat with the moat running on beneath them.
// Each entry of RING is the outer edge of its band: +-x east and west, n north, s south.
export const FACE = { w: CITY.west - 8, e: CITY.east + 8, n: CITY.north - 8, s: CITY.south + 8 };
export const RING = {
  moat: { x: 120, n: -167, s: 26 },
  street: { x: 128, n: -175, s: 34 },
  rowA: { x: 146, n: -193, s: 52 },
  back: { x: 152, n: -199, s: 58 },
  rowB: { x: 168, n: -215, s: 74 },
  wall: { x: 176, n: -223, s: 82 },
};
export const BED = -4;
export const WALL_TOP = 30;
export const BARBICAN = 14;       // half the width of the walls round the timber street
export const BASIN = { x0: 120, x1: 146, z0: -66, z1: -22 };
// The moat's way out. A channel leaves its east arm by `mouth`, runs south under the
// ring street, lies open between `open`, and turns east into the mills' race, which
// runs from `head` between the mills to a sluice in the outer wall. Both are as deep as
// the moat; where they are covered, `top` is the underside of the cover.
export const LEAT = { x0: 122, x1: 125, z0: 8, mouth: [8, 11], open: [36, 52], top: -1.4 };
export const RACE = { head: 129, x1: 168, z0: 53, z1: 57 };
// Where the aqueduct's piers stand, as z; each is 4 m across the line and 2 m along it.
export const PIERS = [-262, -250, -240, -228, -202, -190, -177, -166];

export const STONE = { ...ASHLAR, tint: 0.8 };
export const OUTER = { tex: 'ashlarHoles', tile: 4, tint: 0.7 };
export const GROUND = { ...COBBLE, tint: 0.9, show: ['top'] };
export const MUD = { tex: 'earth', tile: 2, tint: [0.62, 0.66, 0.58], show: ['top'] };   // the canal's own mud
export const GRASS = { tex: 'grass', tile: 2, tint: 0.9 };
export const KINDS = {
  stone: { ...ASHLAR, tint: 0.92, faces: { top: SLATE } },
  brick: { ...BRICK, tint: 0.9, faces: { top: SLATE } },
  timber: { tex: 'timber', tile: 4, tint: 0.85, faces: { top: SLATE } },
  board: { ...PLANK, tint: 0.7, faces: { top: { ...SLATE, tint: 0.8 } } },
  hull: { ...PLANK, tint: 0.4 },
};
// A mass blocked out on the street: [x0, z0, x1, z1], its height, what it is made of.
export const mass = (L, [x0, z0, x1, z1], h, kind, y = 0) => L.box([x0, y, z0], [x1, y + h, z1], KINDS[kind]);
