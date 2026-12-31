import { CollisionWorld, newTrace } from '../collision.js';
import { along, ASHLAR, SLAB, SOOT } from './kit.js';
import { TUNING as T } from '../tuning.js';

// Relief: what stands out from a wall far enough to be stood on, pulled up onto and run
// along. No picture of a house front draws a course: where a storey has one it is built,
// and it is a ledge. A front has all of its ledges or none.
//
// A ledge is a thin slab carried on corbels, as deep as the plaza's (a pull-up needs half
// a metre to stand on). It is caught by its face, and a jump from the street brings the
// head level with a face half a metre deep and no higher (measured: a thin slab at
// 3.75 m is never caught, a half-metre face is from a metre or more out). So slab and
// corbels together are half a metre, and the corbels stand closer together than a body
// is wide: to anyone meeting them they are one face, and they are collided with as one.
// The wall under a ledge cannot be run up, and a ledge straight overhead cannot be
// pulled up onto: one ledge leads to the next by a run along it into the side of
// something taller.
export const LEDGE = { depth: 0.6, drop: 0.25, thick: 0.5, slab: 0.2, corbel: 0.34, apart: 0.9 };
if (LEDGE.apart - LEDGE.corbel >= 2 * T.hullHalf) throw new Error('A body would fit between two corbels of a ledge');
// A way narrower than this is climbed by kicking from one wall to the other, and its
// walls are run along from side to side: they stay flat.
const WIDE = 5.5;
const SHORTEST = 2;

const across = (axis, a, b) => (axis === 'x' ? [a, b] : [b, a]);

// How far it is from a face to whatever stands opposite, at one height: the middle one
// of readings taken every two metres along it.
function openWidth(world, probe, { axis, at, from, to, out }, y) {
  const reach = 16, found = [];
  for (let a = Math.min(from + 1, (from + to) / 2); a <= to - 1 + 1e-6 || !found.length; a += 2) {
    const [x, z] = across(axis, a, at + out * 0.2), [x1, z1] = across(axis, a, at + out * (0.2 + reach));
    world.trace(x, y, z, x1, y, z1, 0.05, 0.05, 0.05, probe);
    found.push(0.2 + probe.fraction * reach);
  }
  found.sort((p, q) => p - q);
  return found[found.length >> 1];
}
// A face looks onto a wide way if it is wide both at head height and above the first
// ledge: a roofed walk or a row of sheds in front of it makes it a narrow one.
const wide = (world, probe, face) => Math.min(openWidth(world, probe, face, 2.2), openWidth(world, probe, face, 5.4)) >= WIDE;

// The stretches of a face, metre by metre, where nothing already stands in a ledge's
// place and no lantern hangs.
function freeRuns(world, probe, hung, { axis, at, from, to, out }, top) {
  const { depth, thick } = LEDGE;
  const lit = hung.filter((lamp) => Math.abs(lamp.y - top) < 1.2 && Math.abs((axis === 'x' ? lamp.z : lamp.x) - at) < 1.5).map((lamp) => (axis === 'x' ? lamp.x : lamp.z));
  const y = top - thick / 2, b = at + out * (0.04 + depth / 2), runs = [];
  const [hx, hz] = across(axis, 0.03, depth / 2 - 0.03);
  const cells = Math.max(1, Math.round(to - from)), step = (to - from) / cells;
  let start = null;
  for (let i = 0; i <= cells; i++) {
    let free = i < cells;
    if (free) {
      const [x, z] = across(axis, from + i * step + 0.05, b), [x1, z1] = across(axis, from + (i + 1) * step - 0.05, b);
      world.trace(x, y, z, x1, y, z1, hx, thick / 2 - 0.02, hz, probe);
      free = probe.fraction === 1 && !lit.some((a) => a > from + i * step - 0.6 && a < from + (i + 1) * step + 0.6);
    }
    if (free && start === null) start = from + i * step;
    if (!free && start !== null) {
      runs.push([start, from + i * step]);
      start = null;
    }
  }
  return runs.filter(([a0, a1]) => a1 - a0 >= SHORTEST);
}

// One stretch of ledge on a face: `side` as houses give it, from `a0` to `a1` along it,
// its top at `top`. What is collided with is one block; what is drawn is the slab and
// the corbels under it.
export function ledge(L, { axis, at, out }, a0, a1, top, tint = 1.1) {
  const { depth, thick, slab, corbel, apart } = LEDGE;
  const b0 = Math.min(at, at + out * depth), b1 = Math.max(at, at + out * depth);
  const back = axis === 'x' ? (out > 0 ? 'north' : 'south') : (out > 0 ? 'west' : 'east');
  L.box(...along(axis, a0, a1, b0, b1, top - thick, top), null);
  L.trimBox(...along(axis, a0, a1, b0, b1, top - slab, top), { ...ASHLAR, tint, faces: { top: { ...SLAB, tint: 0.82 }, bottom: SOOT, [back]: null } });
  const count = Math.max(2, Math.ceil((a1 - a0 - corbel) / apart) + 1), step = (a1 - a0 - corbel) / (count - 1);
  for (let i = 0; i < count; i++) {
    const c0 = a0 + i * step;
    L.trimBox(...along(axis, c0, c0 + corbel, b0, b1, top - thick, top - slab), { ...ASHLAR, tint: tint * 0.86, faces: { top: null, bottom: SOOT, [back]: null } });
  }
}

// The last thing built: every house front has said which of its faces are open and where
// its storeys meet (L.fronts), and everything they could face is standing. Every face
// that looks onto a wide way has a ledge at every one of those heights.
export function ledges(L) {
  const world = new CollisionWorld(L.brushes), probe = newTrace();
  const corners = [];
  for (const { faces, tint, ledge: asked, lines } of L.fronts) {
    if (asked === false) continue;
    const chosen = faces.filter((face) => face.to - face.from >= SHORTEST && wide(world, probe, face));
    for (const line of lines) {
      const top = line - LEDGE.drop, ends = new Map();
      for (const face of chosen) {
        const runs = freeRuns(world, probe, L.hung, face, top);
        for (const [a0, a1] of runs) ledge(L, face, a0, a1, top, tint);
        ends.set(face, [runs.some(([a0]) => a0 === face.from), runs.some(([, a1]) => a1 === face.to)]);
      }
      // Where two ledged faces of a house meet, the ledge goes on round the corner.
      for (const run of chosen.filter((face) => face.axis === 'x')) {
        for (const up of chosen.filter((face) => face.axis === 'z')) {
          const first = Math.abs(up.at - run.from) < 1e-6, last = Math.abs(up.at - run.to) < 1e-6;
          if (!first && !last) continue;
          const near = Math.abs(up.from - run.at) < 1e-6, far = Math.abs(up.to - run.at) < 1e-6;
          if (!near && !far) continue;
          if (!ends.get(run)[first ? 0 : 1] || !ends.get(up)[near ? 0 : 1]) continue;
          const x = first ? run.from - LEDGE.depth : run.to, z = run.out > 0 ? run.at : run.at - LEDGE.depth;
          corners.push({ x, z, top, tint });
        }
      }
    }
  }
  for (const { x, z, top, tint } of corners) {
    const { depth, thick, slab } = LEDGE;
    world.trace(x + 0.05, top - thick / 2, z + depth / 2, x + depth - 0.05, top - thick / 2, z + depth / 2, 0.02, thick / 2 - 0.02, depth / 2 - 0.05, probe);
    if (probe.fraction < 1) continue;
    L.box([x, top - thick, z], [x + depth, top, z + depth], null);
    L.trimBox([x, top - slab, z], [x + depth, top, z + depth], { ...ASHLAR, tint, faces: { top: { ...SLAB, tint: 0.82 }, bottom: SOOT } });
    L.trimBox([x + 0.13, top - thick, z + 0.13], [x + depth - 0.13, top - slab, z + depth - 0.13], { ...ASHLAR, tint: tint * 0.86, faces: { top: null, bottom: SOOT } });
  }
}
