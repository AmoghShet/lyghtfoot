import { boxPlanes } from '../brush.js';
import { wall, slab, octagon, scaffold, ASHLAR, BRICK, SLATE, PLANK, SLAB, COBBLE } from './kit.js';
import { CITY, GATES, AQUEDUCT } from './perimeter.js';

// The ground outside the old wall, blocked out: every mass at its size and height, none
// of it dressed. From the old wall outward, on every side:
//   moat          dry, its bed 4 m down, the old wall rising from its inner edge; its
//                 outer corners are cut at 45 degrees
//   ring street   8 m
//   inner row     18 m of buildings
//   back street   6 m
//   outer row     16 m of buildings, against the wall
//   outer wall    8 m thick, 30 m high: the edge of the world
// The old wall stands whole. Three gates are cut through it (perimeter.js), each with a
// bridge over the moat; the fourth way out is through the end of the walls round the
// timber street, which stand in the moat with the moat running on beneath them.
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
const CHAMFER = 12;
const BARBICAN = 14;       // half the width of the walls round the timber street
const BASIN = { x0: 120, x1: 146, z0: -66, z1: -22 };

export const STONE = { ...ASHLAR, tint: 0.8 };
export const OUTER = { tex: 'ashlarHoles', tile: 4, tint: 0.7 };
export const GROUND = { ...COBBLE, tint: 0.9, show: ['top'] };
export const MUD = { tex: 'flat', tile: 1, tint: [0.25, 0.22, 0.17], show: ['top'] };
export const GRASS = { tex: 'flat', tile: 1, tint: [0.2, 0.25, 0.16] };
const KINDS = {
  stone: { ...ASHLAR, tint: 0.92, faces: { top: SLATE } },
  brick: { ...BRICK, tint: 0.9, faces: { top: SLATE } },
  timber: { tex: 'timber', tile: 4, tint: 0.85, faces: { top: SLATE } },
  board: { ...PLANK, tint: 0.7, faces: { top: { ...SLATE, tint: 0.8 } } },
  hull: { ...PLANK, tint: 0.4 },
};
// A mass standing on the street: [x0, z0, x1, z1], its height, what it is made of.
export const mass = (L, [x0, z0, x1, z1], h, kind, y = 0) => L.box([x0, y, z0], [x1, y + h, z1], KINDS[kind]);

// Fills the corner (cx, cz) of a rectangle, out to `c` metres along each of its two
// sides: what is left of the corner is cut at 45 degrees.
function wedge(L, cx, cz, sx, sz, c, y0, y1, style) {
  const k = Math.SQRT1_2;
  L.solid([
    ...boxPlanes([Math.min(cx, cx - sx * c), y0, Math.min(cz, cz - sz * c)], [Math.max(cx, cx - sx * c), y1, Math.max(cz, cz - sz * c)]),
    { n: [-sx * k, 0, -sz * k], d: -(sx * cx + sz * cz - c) * k },
  ], style);
}

function moat(L) {
  const { x, n, s } = RING.moat;
  slab(L, [-x, n], [x, s], BED - 1, BED, MUD, [[FACE.w + 1, FACE.n + 1, FACE.e - 1, FACE.s - 1]]);
  // The old wall's masonry carried down to the bed.
  L.box([FACE.w, BED, FACE.n], [FACE.w + 1, 0, FACE.s], STONE);
  L.box([FACE.e - 1, BED, FACE.n], [FACE.e, 0, FACE.s], STONE);
  L.box([FACE.w, BED, FACE.n], [FACE.e, 0, FACE.n + 1], STONE);
  // On the south side it stops short under the timber street, which has its own floor.
  L.box([FACE.w, BED, FACE.s - 1], [-3.5, 0, FACE.s], STONE);
  L.box([-3.5, BED, FACE.s - 1], [3.5, -1, FACE.s], STONE);
  L.box([3.5, BED, FACE.s - 1], [FACE.e, 0, FACE.s], STONE);
  // The outer bank: a wall a metre thick with its top at the street.
  L.box([-x - 1, BED - 1, n - 1], [-x, 0, s + 1], STONE);
  L.box([x, BED - 1, n - 1], [x + 1, 0, BASIN.z0 - 1], STONE);
  L.box([x, BED - 1, BASIN.z1 + 1], [x + 1, 0, s + 1], STONE);
  L.box([-x, BED - 1, n - 1], [x, 0, n], STONE);
  L.box([-x, BED - 1, s], [-BARBICAN, 0, s + 1], STONE);
  L.box([-BARBICAN, BED - 1, s], [BARBICAN, -1.3, s + 1], STONE);
  L.box([BARBICAN, BED - 1, s], [x, 0, s + 1], STONE);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) wedge(L, sx * x, sz > 0 ? s : n, sx, sz, CHAMFER, BED - 1, 0, STONE);
  // The moat runs on under the walls round the timber street.
  L.box([-BARBICAN, -1.3, FACE.s], [BARBICAN, -1, s], { ...STONE, hide: ['top'] });
  // The basin: the moat widened into a dock on the east side.
  L.box([BASIN.x0, BED - 1, BASIN.z0], [BASIN.x1, BED, BASIN.z1], MUD);
  L.box([BASIN.x0, BED - 1, BASIN.z0 - 1], [BASIN.x1 + 1, 0, BASIN.z0], STONE);
  L.box([BASIN.x0, BED - 1, BASIN.z1], [BASIN.x1 + 1, 0, BASIN.z1 + 1], STONE);
  L.box([BASIN.x1, BED - 1, BASIN.z0], [BASIN.x1 + 1, 0, BASIN.z1], STONE);
  for (const [x0, z0, x1, z1] of [[124, -62, 128.5, -46], [132, -60, 136.5, -44], [138, -36, 142.5, -24], [126, -34, 130.5, -24], [107, -10, 111.5, 6], [-111.5, -120, -107, -104]]) {
    mass(L, [x0, z0, x1, z1], 1.6, 'hull', BED);
  }
}

// A bridge from a gate in the old wall across the moat: `a` is where along that side,
// `w` its width.
function bridge(L, side, a, w) {
  const deck = { ...STONE, faces: { top: { ...SLAB, tint: 0.8 } } };
  if (side === 'north') L.box([a - w / 2, -0.6, RING.moat.n], [a + w / 2, 0, FACE.n], deck);
  else if (side === 'east') L.box([FACE.e, -0.6, a - w / 2], [RING.moat.x, 0, a + w / 2], deck);
  else L.box([-RING.moat.x, -0.6, a - w / 2], [FACE.w, 0, a + w / 2], deck);
}

function ground(L) {
  const { x, n, s } = RING.rowB, m = RING.moat;
  // The walls round the timber street stand on their own floor, out as far as the ring street's outer edge.
  slab(L, [-x, n], [x, s], -1, 0, GROUND, [[-m.x - 1, m.n - 1, m.x + 1, m.s + 1], [m.x + 1, BASIN.z0 - 1, BASIN.x1 + 1, BASIN.z1 + 1], [-BARBICAN, m.s + 1, BARBICAN, RING.street.s]]);
  wall(L, { axis: 'x', at: (RING.rowB.n + RING.wall.n) / 2, from: -RING.wall.x, to: RING.wall.x, y0: -1, y1: WALL_TOP, thick: RING.rowB.n - RING.wall.n, style: OUTER,
    openings: [{ at: GATES.north.at, w: 8, y0: 4, y1: 10 }, { at: AQUEDUCT, w: 4, y0: 22, y1: 26 }] });
  L.box([-RING.wall.x, -1, s], [RING.wall.x, WALL_TOP, RING.wall.s], OUTER);
  L.box([-RING.wall.x, -1, n], [-x, WALL_TOP, s], OUTER);
  L.box([x, -1, n], [RING.wall.x, WALL_TOP, s], OUTER);
}

// ---- the four sides ----

function north(L) {
  // The hospital by the cloister: a chapel in the corner, the hall, almshouses.
  L.box([-168, 0, -215], [-128, 0.05, -175], GRASS);
  mass(L, [-162, -213, -140, -197], 14, 'stone');
  mass(L, [-162, -213, -154, -205], 26, 'stone');
  mass(L, [-124, -215, -70, -201], 12, 'stone');
  mass(L, [-124, -193, -104, -175], 7, 'brick');
  for (const [x0, z0, x1, z1, h] of [[-70, -193, -48, -175, 8], [-64, -215, -48, -199, 8], [-42, -193, -24, -175, 9], [-42, -215, -24, -199, 9], [-2, -193, 12, -175, 8], [-2, -215, 12, -199, 8]]) {
    mass(L, [x0, z0, x1, z1], h, 'timber');
  }
  // The masons' yard behind the cathedral: the lodge, the tracing house, stone as it was
  // left, a scaffold against the wall, a kiln.
  mass(L, [18, -215, 32, -205], 4.5, 'board');
  mass(L, [18, -201, 27, -193], 6, 'stone');
  for (const [x0, z0, size, h] of [[36, -212, 4, 2], [42, -206, 3, 1.2], [31, -189, 4, 3], [38, -182, 3, 1.5], [46, -190, 4, 2.4], [53, -183, 3, 1], [22, -182, 2.5, 0.9]]) {
    mass(L, [x0, z0, x0 + size, z0 + size], h, 'stone');
  }
  scaffold(L, { axis: 'x', at: -215, from: 46, out: 1, stages: [3.2, 6.4, 9.6, 6.4, 3.2], bay: 5, depth: 4 });
  octagon(L, [66, -182], 3, 0, 5, KINDS.brick);
  mass(L, [86, -193, 122, -175], 9, 'timber');
  mass(L, [86, -215, 122, -199], 9, 'timber');
  // The granary in the north-east corner.
  mass(L, [134, -215, 168, -201], 16, 'stone');
  mass(L, [134, -193, 146, -175], 8, 'timber');
  mass(L, [152, -193, 168, -179], 8, 'timber');
}

function east(L) {
  for (const [x0, z0, x1, z1, h] of [
    [128, -167, 146, -138, 13], [152, -171, 168, -138, 13], [128, -122, 146, -96, 13], [152, -122, 168, -94, 13], [128, -92, 146, -70, 12], [152, -90, 168, -70, 12],
    [152, -66, 168, -46, 14], [152, -42, 168, -22, 14], [128, -14, 146, 6, 12], [128, 10, 146, 30, 10], [152, -14, 168, 6, 12], [152, 10, 168, 30, 10],
  ]) mass(L, [x0, z0, x1, z1], h, 'brick');
  mass(L, [142, -50, 151, -41], 25, 'timber');      // the crane
  // Houses on the east gate's bridge.
  mass(L, [108, -136, 119, -133], 7, 'timber');
  mass(L, [108, -127, 119, -124], 7, 'timber');
}

function south(L) {
  // The inn: four ranges round a yard, a way in from the ring street, a gallery round
  // the yard at the first floor.
  mass(L, [36, 34, 50, 52], 8, 'timber');
  mass(L, [64, 34, 78, 52], 8, 'timber');
  mass(L, [50, 48, 64, 52], 8, 'timber');
  wall(L, { axis: 'x', at: 36, from: 50, to: 64, y0: 0, y1: 8, thick: 4, style: KINDS.timber, openings: [{ at: 57, w: 4, y0: 0, y1: 4 }] });
  const boards = { ...PLANK, tint: 0.7 };
  L.box([50, 3.8, 38], [64, 4, 39.5], boards);
  L.box([50, 3.8, 46.5], [64, 4, 48], boards);
  L.box([50, 3.8, 39.5], [51.5, 4, 46.5], boards);
  L.box([62.5, 3.8, 39.5], [64, 4, 46.5], boards);
  mass(L, [84, 34, 118, 52], 6, 'board');           // stables and cart sheds
  // The Shambles: short rows with lanes between, open at both ends.
  for (let i = 0; i < 7; i++) mass(L, [36 + i * 12.2, 58, 44.2 + i * 12.2, 66], 8, 'timber');
  // The tanners: sheds, a yard of pits, drying sheds.
  mass(L, [-124, 34, -98, 52], 6, 'board');
  for (const x of [-91, -84, -77, -70, -64.5]) for (const z of [39, 47]) octagon(L, [x, z], 2.2, 0, 0.9, KINDS.stone);
  mass(L, [-58, 34, -36, 52], 7, 'board');
  for (const [x0, x1] of [[-124, -96], [-92, -62], [-58, -36]]) mass(L, [x0, 58, x1, 66], 8, 'timber');
  // The ropewalk: one long shed against the south wall, open at both ends, with doors
  // to the lane along it.
  wall(L, { axis: 'x', at: 68.25, from: -124, to: 122, y0: 0, y1: 4.6, thick: 0.5, style: KINDS.board,
    openings: Array.from({ length: 7 }, (_, i) => ({ at: -105 + i * 35, w: 3, y0: 0, y1: 3 })) });
  L.box([-124, 4.6, 68], [122, 5, 74], KINDS.board);
  // The mills in the south-east corner, the windmill on its mound in the south-west.
  mass(L, [133, 36, 149, 52], 12, 'stone');
  mass(L, [133, 58, 149, 72], 9, 'stone');
  L.box([-168, 0, 34], [-128, 0.05, 74], GRASS);
  L.pyramid([-148, 54], 12, 0, 5, GRASS);
  octagon(L, [-148, 54], 3.5, 0, 14, KINDS.stone);
}

function west(L) {
  mass(L, [-146, -167, -128, -138], 8, 'brick');    // the dye house
  for (const x of [-141, -133]) for (const z of [-129, -120, -111]) octagon(L, [x, z], 2.4, 0, 1, KINDS.stone);
  mass(L, [-146, -102, -128, -80], 9, 'board');     // the drying loft
  for (const [z0, z1] of [[-171, -138], [-134, -108], [-104, -80]]) mass(L, [-168, z0, -152, z1], 8, 'timber');
  mass(L, [-146, -76, -128, -60], 8, 'timber');
  mass(L, [-168, -76, -152, -60], 8, 'timber');
  // The tenter ground: rails in rows for cloth to be stretched on, with the way out of
  // the west gate kept clear through them.
  L.box([-168, 0, -56], [-128, 0.05, 30], GRASS);
  const rail = { ...PLANK, tint: 0.55 };
  for (let x = -165; x <= -131; x += 4.25) {
    for (const [z0, z1] of [[-52, -18], [-2, 26]]) {
      L.box([x - 0.06, 1.62, z0], [x + 0.06, 1.78, z1], rail);
      for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 5) L.box([x - 0.08, 0, z - 0.08], [x + 0.08, 1.62, z + 0.08], rail);
    }
  }
}

export function buildRing(L) {
  L.roughly(() => ring(L));
}

function ring(L) {
  moat(L);
  ground(L);
  bridge(L, 'north', GATES.north.at, 6);
  bridge(L, 'east', GATES.east.at, 12);
  bridge(L, 'west', GATES.west.at, 6);
  north(L);
  east(L);
  south(L);
  west(L);
}
