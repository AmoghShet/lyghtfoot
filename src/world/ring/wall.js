import { wall, slopePlanes, ASHLAR, SLATE, PLANK, SOOT } from '../kit.js';
import { GATES, AQUEDUCT } from '../perimeter.js';
import { RING, OUTER } from './plan.js';

// The outer wall: the edge of the world. A curtain 8 m thick and 27 m high with a roofed
// gallery along its top, like the old wall's: closed to the outside by its own wall, so
// that whoever found a way up onto it would find no way out of it. Square towers stand
// in its four corners. It has three gates. The north one is open and leads to the
// castle; the east and west ones, at the ends of the streets from the old wall's gates,
// are shut.
const CURTAIN = 27;        // top of the curtain: the gallery's floor
const PARAPET = 30.4;      // top of the gallery's outer wall
const EAVE = 29.2;         // the gallery roof at its inner edge
const TOWER_TOP = 34;
const GATE = { w: 4.4, h: 6.4, deep: 1.6 };
const TIMBER = { ...PLANK, tint: 0.5 };
const ROOF = { ...SLATE, faces: { slope: SLATE, bottom: { tex: 'rafters', tile: 2, tint: 0.8 } } };

// One side in its own terms: `a` runs along it, `d` is the distance in from its outer face.
function side(axis, outer, inward) {
  const box = (L, [a0, a1], [d0, d1], [y0, y1], style) => {
    const b0 = outer + inward * d0, b1 = outer + inward * d1;
    return axis === 'x' ? L.box([a0, y0, Math.min(b0, b1)], [a1, y1, Math.max(b0, b1)], style) : L.box([Math.min(b0, b1), y0, a0], [Math.max(b0, b1), y1, a1], style);
  };
  return { axis, outer, inward, box, d: (d) => outer + inward * d, outward: `${inward > 0 ? '-' : '+'}${axis === 'x' ? 'z' : 'x'}` };
}

function gallery(L, f, [a0, a1]) {
  f.box(L, [a0, a1], [0, 1], [CURTAIN, PARAPET], OUTER);
  const b0 = f.d(-0.3), b1 = f.d(8.3);
  const [min, max] = f.axis === 'x' ? [[a0, Math.min(b0, b1)], [a1, Math.max(b0, b1)]] : [[Math.min(b0, b1), a0], [Math.max(b0, b1), a1]];
  L.solid(slopePlanes({ min, max, low: EAVE, high: PARAPET + 0.3, rises: f.outward, thick: 0.3 }), ROOF);
  for (let a = a0 + 4; a < a1 - 1; a += 8) f.box(L, [a - 0.15, a + 0.15], [7.7, 8], [CURTAIN, EAVE - 0.26], TIMBER);
  // A course under the gallery, standing a hand's width proud of the face the town sees.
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

export function buildOuterWall(L) {
  const { x, n, s } = RING.wall, inner = RING.rowB;
  const N = side('x', n, 1), S = side('x', s, -1), W = side('z', -x, 1), E = side('z', x, -1);
  // The north curtain, with the gate to the castle and the way the aqueduct comes through.
  wall(L, { axis: 'x', at: (n + inner.n) / 2, from: -inner.x, to: inner.x, y0: -1, y1: CURTAIN, thick: 8, style: OUTER,
    openings: [{ at: GATES.north.at, w: 8, y0: 4, y1: 10, arch: true }, { at: AQUEDUCT, w: 4, y0: 22, y1: 26 }] });
  S.box(L, [-inner.x, inner.x], [0, 8], [-1, CURTAIN], OUTER);
  shutGate(L, W, [inner.n, inner.s], GATES.west.at);
  shutGate(L, E, [inner.n, inner.s], GATES.east.at);
  gallery(L, N, [-inner.x, inner.x]);
  gallery(L, S, [-inner.x, inner.x]);
  gallery(L, W, [inner.n, inner.s]);
  gallery(L, E, [inner.n, inner.s]);
  for (const sx of [-1, 1]) {
    for (const [z0, z1] of [[n, inner.n], [inner.s, s]]) {
      const x0 = sx > 0 ? inner.x : -x, x1 = sx > 0 ? x : -inner.x;
      L.box([x0, -1, z0], [x1, TOWER_TOP, z1], { ...OUTER, faces: { top: null } });
      L.pyramid([(x0 + x1) / 2, (z0 + z1) / 2], 4.3, TOWER_TOP, 6, SLATE);
    }
  }
}
