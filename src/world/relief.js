import { CollisionWorld, newTrace } from '../collision.js';
import { along, ASHLAR, SLAB, SOOT } from './kit.js';

// Relief: what stands out from a wall far enough to be stood on, pulled up onto and run
// along. A house front draws a string course at the head of its ground storey; here that
// course is built, on the fronts where it is of use and nowhere else.
//
// A ledge is as deep as the plaza's (a pull-up needs half a metre to stand on). It is
// caught by its face, so it is half a metre thick: a jump from the street brings the
// head level with a course that deep and no higher (measured: a thin slab at 3.75 m is
// never caught, this one is from a metre or more out). The wall under a ledge cannot
// be run up, and a ledge straight overhead cannot be pulled up onto: one ledge leads
// to the next by a run along it into the side of something taller.
export const LEDGE = { depth: 0.6, top: 3.75, thick: 0.5 };
// A way narrower than this is climbed by kicking from one wall to the other, and its
// walls are run along from side to side: they stay flat.
const WIDE = 5.5;
// Not every front that could have a ledge has one.
const SHARE = 0.62;
const SHORTEST = 2;

const dice = (...values) => {
  let h = 2166136261;
  for (const v of values) h = Math.imul(h ^ Math.round(v * 8), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};
const across = (axis, a, b) => (axis === 'x' ? [a, b] : [b, a]);

// How far it is from a face to whatever stands opposite, at one height: the middle one
// of readings taken every two metres along it.
function openWidth(world, probe, { axis, at, from, to, out }, y) {
  const reach = 16, found = [];
  for (let a = from + 1; a <= to - 1 + 1e-6; a += 2) {
    const [x, z] = across(axis, a, at + out * 0.2), [x1, z1] = across(axis, a, at + out * (0.2 + reach));
    world.trace(x, y, z, x1, y, z1, 0.05, 0.05, 0.05, probe);
    found.push(0.2 + probe.fraction * reach);
  }
  found.sort((p, q) => p - q);
  return found.length ? found[found.length >> 1] : 0;
}
// A face looks onto a wide way if it is wide both at head height and above the ledge:
// a roofed walk or a row of sheds in front of it makes it a narrow one.
const wide = (world, probe, face) => Math.min(openWidth(world, probe, face, 2.2), openWidth(world, probe, face, 5.4)) >= WIDE;

// The stretches of a face, metre by metre, where nothing already stands in a ledge's
// place and no lantern hangs.
function freeRuns(world, probe, hung, { axis, at, from, to, out }, { depth, top, thick }) {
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

// One stretch of ledge on a face: `side` as houses give it, from `a0` to `a1` along it.
export function ledge(L, { axis, at, out }, a0, a1, { depth = LEDGE.depth, top = LEDGE.top, thick = LEDGE.thick, tint = 1.1 } = {}) {
  const back = axis === 'x' ? (out > 0 ? 'north' : 'south') : (out > 0 ? 'west' : 'east');
  L.box(...along(axis, a0, a1, Math.min(at, at + out * depth), Math.max(at, at + out * depth), top - thick, top),
    { ...ASHLAR, tint, faces: { top: { ...SLAB, tint: 0.82 }, bottom: SOOT, [back]: null } });
}

// The last thing built: every house has said which of its faces are open (L.fronts), and
// everything they could face is standing.
export function ledges(L) {
  const world = new CollisionWorld(L.brushes), probe = newTrace();
  const corners = [];
  for (const { faces, tint, ledge: asked } of L.fronts) {
    if (asked === false) continue;
    const chosen = faces.filter((face) => face.to - face.from >= 6 && (asked ? asked.includes(face.name) : dice(face.at, face.from, face.to) < SHARE) && wide(world, probe, face));
    const ends = new Map();
    for (const face of chosen) {
      const runs = freeRuns(world, probe, L.hung, face, LEDGE);
      for (const [a0, a1] of runs) ledge(L, face, a0, a1, { tint });
      ends.set(face, [runs.some(([a0]) => a0 === face.from), runs.some(([, a1]) => a1 === face.to)]);
    }
    // Where two ledged faces of a house meet, the ledge goes on round the corner.
    for (const along of chosen.filter((face) => face.axis === 'x')) {
      for (const up of chosen.filter((face) => face.axis === 'z')) {
        const first = Math.abs(up.at - along.from) < 1e-6, last = Math.abs(up.at - along.to) < 1e-6;
        if (!first && !last) continue;
        const near = Math.abs(up.from - along.at) < 1e-6;
        if (!ends.get(along)[first ? 0 : 1] || !ends.get(up)[near ? 0 : 1]) continue;
        const x = first ? along.from - LEDGE.depth : along.to, z = along.out > 0 ? along.at : along.at - LEDGE.depth;
        corners.push({ min: [x, LEDGE.top - LEDGE.thick, z], max: [x + LEDGE.depth, LEDGE.top, z + LEDGE.depth], tint });
      }
    }
  }
  for (const { min, max, tint } of corners) {
    world.trace(min[0] + 0.05, LEDGE.top - LEDGE.thick / 2, min[2] + 0.3, max[0] - 0.05, LEDGE.top - LEDGE.thick / 2, min[2] + 0.3, 0.02, 0.08, 0.25, probe);
    if (probe.fraction === 1) L.box(min, max, { ...ASHLAR, tint, faces: { top: { ...SLAB, tint: 0.82 }, bottom: SOOT } });
  }
}
