import { wall, slopePlanes, picture, ASHLAR, SLATE, PLANK, SOOT } from '../kit.js';
import { GATES, AQUEDUCT } from '../perimeter.js';
import { RING, OUTER } from './plan.js';

// The outer wall: the edge of the world. A curtain 8 m thick and 27 m high with a closed
// stage on top of it under a roof, 34 m to the eaves: 7 m is what a run-up and a pull-up
// reach, and nothing that stands beside the wall comes within that of them. Square
// towers stand in its four corners, and a turret where the aqueduct comes through. It
// has three gates. The north one is open and leads to the castle; the east and west
// ones, at the ends of the streets from the old wall's gates, are shut.
const CURTAIN = 27;             // top of the curtain: the course under the stage
export const WALL_EAVES = 34;   // the roof at the face the town sees
const RIDGE = 35.5;             // and at the outer face
const TOWER_TOP = 40;
const TURRET = 5;               // half the width of the turret over the aqueduct
const GATE = { w: 4.4, h: 6.4, deep: 1.6 };
const ROOF = { ...SLATE, faces: { slope: SLATE, bottom: { tex: 'rafters', tile: 2, tint: 0.8 } } };

// One side in its own terms: `a` runs along it, `d` is the distance in from its outer face.
function side(axis, outer, inward) {
  const box = (L, [a0, a1], [d0, d1], [y0, y1], style) => {
    const b0 = outer + inward * d0, b1 = outer + inward * d1;
    return axis === 'x' ? L.box([a0, y0, Math.min(b0, b1)], [a1, y1, Math.max(b0, b1)], style) : L.box([Math.min(b0, b1), y0, a0], [Math.max(b0, b1), y1, a1], style);
  };
  return { axis, outer, inward, box, d: (d) => outer + inward * d, outward: `${inward > 0 ? '-' : '+'}${axis === 'x' ? 'z' : 'x'}` };
}

// The wall's top stage, on one stretch: closed stone with loops toward the town, under a
// roof that rises to the outer face. There is nothing on it to pull up onto below its
// eaves, and they are out of reach of anything that stands beside the wall (see
// test/ring-wall.test.js).
function stage(L, f, [a0, a1]) {
  f.box(L, [a0, a1], [0, 8], [CURTAIN, WALL_EAVES - 0.3], { ...OUTER, hide: ['bottom'] });
  // Its outer face is carried up under the roof's high edge.
  f.box(L, [a0, a1], [0, 1], [WALL_EAVES - 0.3, RIDGE - 0.6], { ...OUTER, hide: ['bottom'] });
  const b0 = f.d(-0.3), b1 = f.d(8.3);
  const [min, max] = f.axis === 'x' ? [[a0, Math.min(b0, b1)], [a1, Math.max(b0, b1)]] : [[Math.min(b0, b1), a0], [Math.max(b0, b1), a1]];
  L.solid(slopePlanes({ min, max, low: WALL_EAVES, high: RIDGE, rises: f.outward, thick: 0.3 }), ROOF);
  for (let a = Math.ceil((a0 + 4) / 12) * 12; a < a1 - 4; a += 12) {
    picture(L, 'stoneSlit', { axis: f.axis, at: f.d(8.03), c: a, y0: CURTAIN + 0.3, w: 3.4, h: 3.4, out: f.inward, tint: 0.74 });
  }
  // A course under it, standing a hand's width proud of the face the town sees.
  const c0 = f.d(8), c1 = f.d(8.12);
  const [lo, hi] = f.axis === 'x' ? [[a0, CURTAIN - 0.5, Math.min(c0, c1)], [a1, CURTAIN - 0.1, Math.max(c0, c1)]] : [[Math.min(c0, c1), CURTAIN - 0.5, a0], [Math.max(c0, c1), CURTAIN - 0.1, a1]];
  L.trimBox(lo, hi, { ...ASHLAR, tint: 0.85 });
}

// A gate that is shut: an arched recess in the face the town sees, and two leaves of
// oak across the back of it.
function shutGate(L, f, [a0, a1], c) {
  wall(L, { axis: f.axis, at: f.d(8 - GATE.deep / 2), from: a0, to: a1, y0: -1, y1: CURTAIN, thick: GATE.deep, style: OUTER,
    openings: [{ at: c, w: GATE.w, y0: 0, y1: GATE.h, arch: true }] });
  f.box(L, [a0, a1], [0, 8 - GATE.deep], [-1, CURTAIN], OUTER);
  f.box(L, [c - GATE.w / 2, c + GATE.w / 2], [8 - GATE.deep, 8 - GATE.deep + 0.25], [0, GATE.h], { ...PLANK, tint: 0.42, faces: { top: SOOT } });
}

// Where open ground lies before the wall, with nothing built or standing against it,
// the wall has buttresses every 12 m: the north half of the tenter ground, and the two
// walls behind the windmill's mound. Each is as tall as the curtain and has no top to
// stand on short of the course.
const OPEN_GROUND = [['west', [-56, -14]], ['west', [34, 70]], ['south', [-164, -128]]];
function buttresses(L, sides) {
  for (const [name, [a0, a1]] of OPEN_GROUND) {
    const f = sides[name];
    for (let a = Math.ceil(a0 / 12) * 12; a <= a1; a += 12) f.box(L, [a - 0.8, a + 0.8], [8, 9.2], [0, CURTAIN - 0.5], { ...OUTER, tint: 0.62, hide: ['bottom'] });
  }
}

export function buildOuterWall(L) {
  const { x, n, s } = RING.wall, inner = RING.rowB;
  const N = side('x', n, 1), S = side('x', s, -1), W = side('z', -x, 1), E = side('z', x, -1);
  // The north curtain, with the gate to the castle and the way the aqueduct comes through.
  wall(L, { axis: 'x', at: (n + inner.n) / 2, from: -inner.x, to: inner.x, y0: -1, y1: CURTAIN, thick: 8, style: OUTER,
    openings: [{ at: GATES.north.at, w: 8, y0: 4, y1: 10, arch: true }, { at: AQUEDUCT, w: 4, y0: 22, y1: 26, arch: true }] });
  S.box(L, [-inner.x, inner.x], [0, 8], [-1, CURTAIN], OUTER);
  shutGate(L, W, [inner.n, inner.s], GATES.west.at);
  shutGate(L, E, [inner.n, inner.s], GATES.east.at);
  // Where the aqueduct comes through, a turret stands astride the wall, as one does on
  // the old wall where it arrives.
  const t0 = AQUEDUCT - TURRET, t1 = AQUEDUCT + TURRET;
  N.box(L, [t0, t1], [0, 8], [CURTAIN, TOWER_TOP], { ...OUTER, hide: ['top', 'bottom'] });
  L.gable({ x0: t0 - 0.3, x1: t1 + 0.3, z0: n - 0.3, z1: inner.n + 0.3, y0: TOWER_TOP, ridge: TOWER_TOP + 6, axis: 'z' }, { ...SLATE, faces: { bottom: SOOT, north: OUTER, south: OUTER } });
  picture(L, 'stoneSlit', { axis: 'x', at: inner.n + 0.03, c: AQUEDUCT, y0: WALL_EAVES + 0.8, w: 3.4, h: 3.4, out: 1, tint: 0.74 });
  stage(L, N, [-inner.x, t0]);
  stage(L, N, [t1, inner.x]);
  stage(L, S, [-inner.x, inner.x]);
  stage(L, W, [inner.n, inner.s]);
  stage(L, E, [inner.n, inner.s]);
  buttresses(L, { north: N, south: S, west: W, east: E });
  for (const sx of [-1, 1]) {
    for (const [z0, z1] of [[n, inner.n], [inner.s, s]]) {
      const x0 = sx > 0 ? inner.x : -x, x1 = sx > 0 ? x : -inner.x;
      L.box([x0, -1, z0], [x1, TOWER_TOP, z1], { ...OUTER, faces: { top: null } });
      L.pyramid([(x0 + x1) / 2, (z0 + z1) / 2], 4.3, TOWER_TOP, 6, SLATE);
    }
  }
}
