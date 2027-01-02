import { normalize, dot } from '../brush.js';
import { newTrace } from '../collision.js';
import { shadeOf } from '../level.js';

// Parts that buildings are assembled from. Everything here adds ordinary solids to a
// LevelBuilder; nothing has special rules.

export const span = (a, b) => [Math.min(a, b), Math.max(a, b)];

export const IRON = [0.09, 0.1, 0.08];
export const BLACK = [0.07, 0.08, 0.07];
export const LAMP_LIGHT = [0.6, 0.58, 0.46];
export const LAMP_HALO = [1.0, 0.98, 0.84];
export const FLAME_LIGHT = [0.5, 0.48, 0.36];
export const FLAME_HALO = [1.0, 0.95, 0.75];
export const EMBER_LIGHT = [0.5, 0.22, 0.05];
export const CANDLE_LIGHT = [0.52, 0.4, 0.2];

export const ASHLAR = { tex: 'ashlar', tile: 4 };
export const BACKDROP = { tex: 'ashlar', tile: 4, tint: 0.62 };
export const BRICK = { tex: 'brick', tile: 2 };
export const SLATE = { tex: 'roof', tile: 2 };
export const PLANK = { tex: 'plank', tile: 2 };
export const SLAB = { tex: 'slab', tile: 3 };
export const COBBLE = { tex: 'cobble', tile: 4 };
export const BASKET = { tex: 'basket', tile: 2 };
export const IRONWORK = { tex: 'flat', tile: 1, tint: IRON };
export const SOOT = { tex: 'flat', tile: 1, tint: BLACK };
export const DOOR = { tex: 'doorLeaf', fit: true, faces: { top: SOOT, bottom: SOOT } };

// The compass names of a wall's two faces, by the axis it runs along.
const FACES = { x: ['north', 'south'], z: ['west', 'east'] };

// A box given along a wall: `a0..a1` along its length, `b0..b1` through its thickness.
export function along(axis, a0, a1, b0, b1, y0, y1) {
  return axis === 'x' ? [[a0, y0, b0], [a1, y1, b1]] : [[b0, y0, a0], [b1, y1, a1]];
}

// A flat picture on an upright face. `axis` and `at` place the face as for wall(); `out`
// is +1 or -1, the way it faces; `c` is the picture's centre along the wall, `y0` its
// foot, `w` and `h` its size. It is shaded as a wall facing that way would be.
export function picture(L, tex, { axis, at, c, y0, w, h, out, tint = 1 }) {
  L.place(axis === 'x' ? c : at, axis === 'x' ? at : c, () => {
  const turn = axis === 'x' ? 1 : -1;
  const l = c - (out * turn * w) / 2, r = c + (out * turn * w) / 2;
  const p = (a, y) => (axis === 'x' ? [a, y, at] : [at, y, a]);
  const shade = shadeOf(axis === 'x' ? [0, 0, out] : [out, 0, 0]);
  const rgb = typeof tint === 'number' ? [tint, tint, tint] : tint;
  L.quad(tex, p(l, y0), p(r, y0), p(r, y0 + h), p(l, y0 + h), undefined, rgb.map((v) => v * shade));
  });
}

// A flat picture lying face up. `up` is the way the top of the picture points: '+x',
// '-x', '+z' or '-z'.
export function lay(L, tex, [x0, z0], [x1, z1], y, up, tint = 1) {
  const corners = {
    '-z': [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]],
    '+z': [[x1, y, z0], [x0, y, z0], [x0, y, z1], [x1, y, z1]],
    '+x': [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]],
    '-x': [[x1, y, z1], [x1, y, z0], [x0, y, z0], [x0, y, z1]],
  }[up];
  if (!corners) throw new Error(`No direction "${up}"`);
  L.quad(tex, ...corners, undefined, tint);
}

// An arch rises this share of its width above its spring line.
const ARCH_RISE = 0.6;

// The pointed head of an arched opening: stepped blocks filling the corners of the square
// opening, and the carved stone drawn over them on both faces.
function archHead(L, axis, at, thick, cut, style) {
  const rise = ARCH_RISE * cut.w, spring = cut.y1 - rise;
  if (spring < cut.y0) throw new Error(`The opening at ${cut.at} is too low for an arch ${cut.w} m wide`);
  const c = (rise * rise - (cut.w * cut.w) / 4) / cut.w, R = cut.w / 2 + c;
  const closed = (h) => R - Math.sqrt(R * R - h * h);
  const b0 = at - thick / 2, b1 = at + thick / 2;
  for (const [ha, hb] of [[0.5, 0.75], [0.75, 0.9], [0.9, 1]]) {
    const d = closed(ha * rise);
    L.box(...along(axis, cut.a0, cut.a0 + d, b0, b1, spring + ha * rise, spring + hb * rise), style);
    L.box(...along(axis, cut.a1 - d, cut.a1, b0, b1, spring + ha * rise, spring + hb * rise), style);
  }
  for (const out of [-1, 1]) {
    const face = { ...style, ...((style.faces ?? {})[FACES[axis][out < 0 ? 0 : 1]] ?? {}) };
    picture(L, face.tex === 'brick' ? 'archBrick' : 'archStone',
      { axis, at: at + out * (thick / 2 + 0.02), c: cut.at, y0: spring, w: cut.w, h: rise, out, tint: face.tint ?? 1 });
  }
}

// The same head for an opening that no wall() made: a culvert's mouth, a channel under a
// street. `b` is the thickness it goes through, `a` its width, `y` its floor and head.
export function archOver(L, axis, [b0, b1], [a0, a1], [y0, y1], style) {
  archHead(L, axis, (b0 + b1) / 2, b1 - b0, { at: (a0 + a1) / 2, w: a1 - a0, a0, a1, y0, y1 }, style);
}

// A straight wall with openings cut through it.
//   axis      'x' or 'z': the direction the wall runs
//   at        where its centre line sits on the other axis
//   from, to  its ends along `axis`
//   y0, y1    foot and top
//   thick     thickness
//   openings  [{ at, w, y0, y1, door }]: centre along the wall, width, sill and head
//             heights. `door` puts a breakable door in the opening; `arch` gives it
//             a pointed head.
// The pieces left around the openings are solids like any other.
// Where the plan is scaled, a wall's line, its ends and its thickness scale with it, so
// that walls still meet at their corners. Its openings do not: a door stays a door's
// width, and openings that touch (the two leaves of a double door) stay together.
export function wall(L, spec) {
  const run = (a) => (spec.axis === 'x' ? L.map(a, spec.at)[0] : L.map(spec.at, a)[1]);
  const at = spec.axis === 'x' ? L.map(spec.from, spec.at)[1] : L.map(spec.at, spec.from)[0];
  const sorted = [...(spec.openings ?? [])].sort((p, q) => p.at - q.at);
  const openings = [];
  for (let i = 0; i < sorted.length;) {
    let j = i;
    while (j + 1 < sorted.length && Math.abs(sorted[j].at + sorted[j].w / 2 - (sorted[j + 1].at - sorted[j + 1].w / 2)) < 1e-6) j++;
    const mid = (sorted[i].at - sorted[i].w / 2 + sorted[j].at + sorted[j].w / 2) / 2, moved = run(mid);
    for (let k = i; k <= j; k++) openings.push({ ...sorted[k], at: moved + sorted[k].at - mid });
    i = j + 1;
  }
  const moved = { ...spec, at, from: run(spec.from), to: run(spec.to), thick: spec.thick * L.stretch(spec.axis === 'x' ? 'z' : 'x'), openings };
  L.native(() => raiseWall(L, moved));
}

function raiseWall(L, { axis, at, from, to, y0, y1, thick, style, openings = [] }) {
  const b0 = at - thick / 2, b1 = at + thick / 2;
  const cuts = openings.map((o) => ({ ...o, a0: o.at - o.w / 2, a1: o.at + o.w / 2 })).sort((p, q) => p.a0 - q.a0);
  for (const cut of cuts) {
    if (cut.a0 < from - 1e-6 || cut.a1 > to + 1e-6 || cut.y0 < y0 - 1e-6 || cut.y1 > y1 + 1e-6) {
      throw new Error(`Opening at ${cut.at} (${cut.y0}..${cut.y1}) does not fit in the wall ${from}..${to}, ${y0}..${y1}`);
    }
    if (cut.door) {
      const leaf = Math.min(0.2, thick * 0.5);
      L.door(...along(axis, cut.a0, cut.a1, at - leaf / 2, at + leaf / 2, cut.y0, cut.y1), DOOR);
    }
    if (cut.arch) archHead(L, axis, at, thick, cut, style);
    L.openings.push({ axis, at, thick, a0: cut.a0, a1: cut.a1, y0: cut.y0, y1: cut.y1, door: !!cut.door });
  }
  // Work upward in bands between the heights where any opening starts or stops; in each
  // band the wall is whatever lies between the openings that pass through it.
  const levels = [...new Set([y0, y1, ...cuts.flatMap((c) => [c.y0, c.y1])])].sort((p, q) => p - q);
  // A wall's top is often left undrawn because nothing looks down on it. Below the top
  // the same face is the sill of whatever opening lies over it, and is seen.
  const sills = style && style.faces && style.faces.top === null;
  const under = sills ? { ...style, faces: { ...style.faces, top: {} } } : style;
  let pending = null;
  const flush = () => {
    if (!pending) return;
    const drawn = pending.y1 < y1 - 1e-6 ? under : style;
    let cursor = from;
    for (const cut of pending.cuts) {
      if (cut.a0 - cursor > 1e-6) L.box(...along(axis, cursor, cut.a0, b0, b1, pending.y0, pending.y1), drawn);
      cursor = Math.max(cursor, cut.a1);
    }
    if (to - cursor > 1e-6) L.box(...along(axis, cursor, to, b0, b1, pending.y0, pending.y1), drawn);
    pending = null;
  };
  for (let i = 0; i < levels.length - 1; i++) {
    const ya = levels[i], yb = levels[i + 1];
    const through = cuts.filter((c) => c.y0 <= ya + 1e-6 && c.y1 >= yb - 1e-6);
    if (pending && pending.cuts.length === through.length && pending.cuts.every((c, k) => c === through[k])) {
      pending.y1 = yb;
    } else {
      flush();
      pending = { y0: ya, y1: yb, cuts: through };
    }
  }
  flush();
}

// A box with a box-shaped hollow cut out of it: a passage through a mass, or a room in
// one. What is left are solids like any other. The faces that look into the hollow are
// drawn with `lining`: { wall, floor, ceiling }.
export function carve(L, min, max, hole, style, lining) {
  const lo = hole.min.map((v, k) => Math.max(v, min[k])), hi = hole.max.map((v, k) => Math.min(v, max[k]));
  if (lo.some((v, k) => v >= hi[k])) throw new Error('The hollow lies outside the box it is cut from');
  const piece = (a, b, face, with_) => {
    if (a.some((v, k) => b[k] - v < 1e-6)) return;
    L.box(a, b, { ...style, faces: { ...(style.faces ?? {}), [face]: with_ } });
  };
  piece(min, [lo[0], max[1], max[2]], 'east', lining.wall);
  piece([hi[0], min[1], min[2]], max, 'west', lining.wall);
  piece([lo[0], min[1], min[2]], [hi[0], max[1], lo[2]], 'south', lining.wall);
  piece([lo[0], min[1], hi[2]], [hi[0], max[1], max[2]], 'north', lining.wall);
  piece([lo[0], min[1], lo[2]], [hi[0], lo[1], hi[2]], 'top', lining.floor);
  piece([lo[0], hi[1], lo[2]], [hi[0], max[1], hi[2]], 'bottom', lining.ceiling);
}

// The style for a wall whose two faces differ: `outside` on the face named, `inside` on
// the other and on the cut edges of openings.
export function faced(axis, outsideFace, outside, inside) {
  if (!FACES[axis].includes(outsideFace)) throw new Error(`A wall along ${axis} has no ${outsideFace} face`);
  return { ...inside, faces: { [outsideFace]: outside } };
}

// A flat slab min..max (x, z) between y0 and y1 with rectangular holes [x0, z0, x1, z1].
export function slab(L, [x0, z0], [x1, z1], y0, y1, style, holes = []) {
  const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[2]])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    const xa = xs[i], xb = xs[i + 1];
    const blocked = holes.filter((h) => h[0] < xb - 1e-6 && h[2] > xa + 1e-6).map((h) => [h[1], h[3]]).sort((a, b) => a[0] - b[0]);
    let z = z0;
    for (const [ha, hb] of blocked) {
      if (ha - z > 1e-6) L.box([xa, y0, z], [xb, y1, ha], style);
      z = Math.max(z, hb);
    }
    if (z1 - z > 1e-6) L.box([xa, y0, z], [xb, y1, z1], style);
  }
}

// Where two lean-to roofs meet at a corner they meet in a valley: on the line from the
// inner corner, where both eaves are, to the outer one, where both are highest. Each
// roof is carried to the outer corner and cut on that line. This is the cut for the roof
// that climbs along `axis` ('x' or 'z'): a plane to add to its slab's.
export function valley(axis, [ix, iz], [ox, oz]) {
  const dx = ox - ix, dz = oz - iz, l = Math.hypot(dx, dz), s = Math.sign(dx * dz) * (axis === 'z' ? 1 : -1);
  return { n: [(s * dz) / l, 0, (-s * dx) / l], d: (s * (dz * ix - dx * iz)) / l };
}

// Planes of a slab whose top climbs from `low` to `high` across the rectangle, in the
// direction `rises` ('+x', '-x', '+z' or '-z'). With `thick` the underside is parallel to
// the top; without it the solid is filled down to `base`.
export function slopePlanes({ min: [x0, z0], max: [x1, z1], low, high, rises, thick, base }) {
  const axis = rises[1] === 'x' ? 0 : 2;
  const sign = rises[0] === '+' ? 1 : -1;
  const run = axis === 0 ? x1 - x0 : z1 - z0;
  const up = [0, run, 0];
  up[axis] = -sign * (high - low);
  const n = normalize(up);
  const foot = [x0, low, z0];
  if (sign < 0) foot[axis] = axis === 0 ? x1 : z1;
  const planes = [
    { n, d: dot(n, foot) },
    { n: [1, 0, 0], d: x1 }, { n: [-1, 0, 0], d: -x0 },
    { n: [0, 0, 1], d: z1 }, { n: [0, 0, -1], d: -z0 },
  ];
  if (thick !== undefined) planes.push({ n: n.map((c) => -c), d: -dot(n, foot) + thick * n[1] });
  else planes.push({ n: [0, -1, 0], d: -base });
  return planes;
}

// What carries a timber stair, landing or walkway: posts, and braces raking up from them
// or from a wall. Drawn only, like the poles of a scaffold.
const PROP = 0.14;
export function post(L, x, z, y0, y1, style) {
  L.trimBox([x - PROP / 2, y0, z - PROP / 2], [x + PROP / 2, y1, z + PROP / 2], style);
}

// A raking timber from one point to another. It runs along x or along z, whichever the
// two points differ in.
export function brace(L, [xa, ya, za], [xb, yb, zb], style) {
  const alongX = Math.abs(xb - xa) > Math.abs(zb - za), h = 0.05;
  const [la, lb] = alongX ? [xa, xb] : [za, zb];
  const upward = lb > la === yb > ya;
  L.trim(slopePlanes({
    min: alongX ? [Math.min(xa, xb), za - h] : [xa - h, Math.min(za, zb)],
    max: alongX ? [Math.max(xa, xb), za + h] : [xa + h, Math.max(za, zb)],
    low: Math.min(ya, yb) - PROP, high: Math.max(ya, yb), rises: `${upward ? '+' : '-'}${alongX ? 'x' : 'z'}`, thick: PROP,
  }), style);
}

// A post under a deck whose underside is at `y1`, with a knee brace toward each of
// `toward` ([dx, dz] unit steps along x or z).
export function prop(L, x, z, y0, y1, toward, style) {
  post(L, x, z, y0, y1, style);
  for (const [dx, dz] of toward) brace(L, [x, y1 - 0.75, z], [x + dx * 0.75, y1, z + dz * 0.75], style);
}

// A flight of stairs. It is walked on as one smooth incline (so nothing catches a foot),
// and drawn the way it would be built. `min`/`max` are its footprint; it climbs from
// `low` to `high` in the direction `rises`.
//   base   a flight of solid masonry: each step a block standing on `base`
//   thick  a flight that is open underneath, `thick` deep. In timber it is treads
//          between two stringers; in stone it is steps on a raking slab
//   open   the sides with no wall beside them ('north', 'south', 'east', 'west'). A
//          timber flight has a handrail on posts there, a stone one a low parapet.
//          Both are solid: a rail that is drawn holds whoever leans on it
//   on     for a timber flight open underneath: the height of the floor below it. Its
//          stringer on each open side then stands on posts, braced, no more than 2.4 m
//          apart. Without it the flight hangs between whatever its two ends rest on
// Risers are as near 0.19 m as divides the climb evenly.
const RISER = 0.19, RAIL = 0.95, PARAPET = 0.8;
export function stairs(L, { min, max, low, high, rises, thick, base, style, open = [], on }) {
  L.solid(slopePlanes({ min, max, low, high, rises, thick, base }), null);
  L.flights.push({ min: L.map(...min), max: L.map(...max), low, high, rises });
  const alongX = rises[1] === 'x', up = rises[0] === '+';
  const [a0, a1] = alongX ? [min[0], max[0]] : [min[1], max[1]];
  const [b0, b1] = alongX ? [min[1], max[1]] : [min[0], max[0]];
  // A box given by its extent along the climb, across it, and in height.
  const box = (aa, ab, ba, bb, ya, yb) => (alongX ? [[aa, ya, ba], [ab, yb, bb]] : [[ba, ya, aa], [bb, yb, ab]]);
  // A strip across part of the flight's width, parallel to the incline and `lift` above it.
  // `short` holds it back that far from each end of the flight.
  const strip = (ba, bb, lift, deep, short = 0) => {
    const drop = (short * (high - low)) / (a1 - a0);
    return slopePlanes({
      min: alongX ? [a0 + short, ba] : [ba, a0 + short], max: alongX ? [a1 - short, bb] : [bb, a1 - short],
      low: low + lift + drop, high: high + lift - drop, rises, thick: deep,
    });
  };
  const climb = high - low, steps = Math.max(1, Math.round(climb / RISER));
  const tread = (a1 - a0) / steps, riser = climb / steps;
  const timber = style.tex === 'plank';
  const dark = { ...style, tint: (typeof style.tint === 'number' ? style.tint : 1) * 0.72 };
  const inset = timber && thick !== undefined ? 0.07 : 0;
  for (let i = 0; i < steps; i++) {
    const s0 = up ? a0 + i * tread : a1 - (i + 1) * tread, top = low + (i + 0.5) * riser;
    if (timber && thick !== undefined) L.trimBox(...box(s0 - 0.015, s0 + tread + 0.015, b0 + inset, b1 - inset, top - 0.05, top), style);
    else L.trimBox(...box(s0, s0 + tread, b0, b1, thick !== undefined ? top - riser : base, top), style);
  }
  if (timber && thick !== undefined) {
    for (const [ba, bb] of [[b0, b0 + inset], [b1 - inset, b1]]) L.trim(strip(ba, bb, 0.1, 0.34), dark);
  } else if (thick !== undefined) {
    L.trim(strip(b0 + 0.03, b1 - 0.03, -riser / 2, Math.max(0.12, thick - riser / 2), 0.03), dark);
  }
  for (const side of open) {
    const edge = { north: alongX && b0, south: alongX && b1, west: !alongX && b0, east: !alongX && b1 }[side];
    if (edge === false || edge === undefined) throw new Error(`A flight rising ${rises} has no ${side} side`);
    const inward = edge === b0 ? 1 : -1;
    if (timber && thick !== undefined && on !== undefined) {
      const length = a1 - a0, count = Math.ceil(length / 2.4), c = edge + inward * PROP / 2;
      const point = (a, y) => (alongX ? [a, y, c] : [c, y, a]);
      // The stringer's underside, `down` metres along the flight from its head.
      const under = (down) => high - (down / length) * climb - 0.2;
      for (let k = 0; k < count; k++) {
        const down = 0.12 + (k * length) / count, a = up ? a1 - down : a0 + down;
        if (under(down) - on < 0.9) continue;
        L.trimBox(...box(a - PROP / 2, a + PROP / 2, c - PROP / 2, c + PROP / 2, on, under(down)), dark);
        for (const step of k === 0 ? [0.7] : [0.7, -0.7]) {
          if (down + step > length) continue;
          brace(L, point(a, under(down) - 0.85), point(up ? a - step : a + step, under(down + step)), dark);
        }
      }
    }
    if (timber) {
      // The rail is solid; its posts, flush with it, are drawn only. As a fitting it
      // casts no shadow of its own.
      const [ra, rb] = [edge, edge + inward * 0.06].sort((p, q) => p - q);
      L.fitting(() => L.solid(strip(ra, rb, RAIL, 0.07), dark));
      const posts = Math.max(2, Math.round((a1 - a0) / 1.3) + 1);
      for (let k = 0; k < posts; k++) {
        const a = a0 + 0.05 + ((a1 - a0 - 0.1) * k) / (posts - 1);
        const y = low + ((up ? a - a0 : a1 - a) / (a1 - a0)) * climb;
        const w = k === 0 || k === posts - 1 ? 0.05 : 0.025;
        L.trimBox(...box(a - w, a + w, Math.min(edge, edge + inward * 0.06), Math.max(edge, edge + inward * 0.06), y - 0.1, y + RAIL + (w > 0.03 ? 0.08 : 0)), dark);
      }
    } else {
      // It stands a finger's width proud of the steps, so that its face and theirs are not one plane.
      const [pa, pb] = [edge - inward * 0.02, edge + inward * 0.2].sort((p, q) => p - q);
      L.solid(strip(pa, pb, PARAPET, PARAPET + 0.2, 0.02), { ...style, tint: (typeof style.tint === 'number' ? style.tint : 1) * 1.06 });
    }
  }
}

// A long climb broken into `count` flights with a landing after each but the last, as
// stairs are built: nobody lays forty steps in a row. The footprint is the whole stair's.
export function flights(L, { min, max, low, high, rises, count, landing = 1.3, thick, base, style, open = [], on }) {
  const alongX = rises[1] === 'x', up = rises[0] === '+';
  const [a0, a1] = alongX ? [min[0], max[0]] : [min[1], max[1]];
  const [b0, b1] = alongX ? [min[1], max[1]] : [min[0], max[0]];
  const run = (a1 - a0 - landing * (count - 1)) / count, rise = (high - low) / count;
  if (run <= 0) throw new Error('The landings leave no room for the flights');
  const part = (pa, pb) => (alongX ? { min: [pa, b0], max: [pb, b1] } : { min: [b0, pa], max: [b1, pb] });
  for (let i = 0; i < count; i++) {
    const from = up ? a0 + i * (run + landing) : a1 - i * (run + landing) - run, y = low + i * rise;
    stairs(L, { ...part(from, from + run), low: y, high: y + rise, rises, thick, base, style, open, on });
    if (i === count - 1) continue;
    const l0 = up ? from + run : from - landing, top = y + rise;
    const { min: lmin, max: lmax } = part(l0, l0 + landing);
    L.box([lmin[0], thick !== undefined ? top - thick : base, lmin[1]], [lmax[0], top, lmax[1]], style);
    for (const side of open) {
      if (style.tex === 'plank') continue;
      const edge = { north: b0, south: b1, west: b0, east: b1 }[side], inward = edge === b0 ? 1 : -1;
      const [pa, pb] = [edge - inward * 0.02, edge + inward * 0.2].sort((p, q) => p - q);
      const { min: pmin, max: pmax } = alongX ? { min: [l0, pa], max: [l0 + landing, pb] } : { min: [pa, l0], max: [pb, l0 + landing] };
      L.box([pmin[0], top, pmin[1]], [pmax[0], top + PARAPET, pmax[1]], { ...style, tint: (typeof style.tint === 'number' ? style.tint : 1) * 1.06 });
    }
  }
}

export function ramp(L, spec, style) {
  return L.solid(slopePlanes(spec), style);
}

// Stairs winding up the inside of a square shaft, one flight per side, with a landing in
// each corner. `min`/`max` are the inside of the shaft; `width` the width of the stair;
// each flight climbs `rise`. `start` picks the corner the stair begins in: 0 south-west,
// 1 south-east, 2 north-east, 3 north-west; it winds anticlockwise seen from above.
// Returns the height reached.
export function windingStairs(L, { min: [x0, z0], max: [x1, z1], y0, y1, width, rise, start = 0, style }) {
  const corners = [
    { landing: [[x0, z1 - width], [x0 + width, z1]], flight: { min: [x0 + width, z1 - width], max: [x1 - width, z1], rises: '+x', open: ['north'] } },
    { landing: [[x1 - width, z1 - width], [x1, z1]], flight: { min: [x1 - width, z0 + width], max: [x1, z1 - width], rises: '-z', open: ['west'] } },
    { landing: [[x1 - width, z0], [x1, z0 + width]], flight: { min: [x0 + width, z0], max: [x1 - width, z0 + width], rises: '-x', open: ['south'] } },
    { landing: [[x0, z0], [x0 + width, z0 + width]], flight: { min: [x0, z0 + width], max: [x0 + width, z1 - width], rises: '+z', open: ['east'] } },
  ];
  let y = y0, i = start;
  while (y < y1 - 1e-6) {
    const { landing, flight } = corners[i % 4];
    if (i > start) L.box([landing[0][0], y - 0.25, landing[0][1]], [landing[1][0], y, landing[1][1]], style);
    const high = Math.min(y1, y + rise);
    stairs(L, { ...flight, low: y, high, thick: 0.25, style });
    y = high;
    i++;
  }
  const last = corners[i % 4].landing;
  L.box([last[0][0], y - 0.25, last[0][1]], [last[1][0], y, last[1][1]], style);
  return y;
}

// A street lamp on a post. The fitting casts no shadow of its own.
export function lampPost(L, x, z, y = 0) {
  L.stood.push({ at: L.map(x, z), y });
  L.place(x, z, () => {
  L.fitting(() => {
    L.box([x - 0.16, y, z - 0.16], [x + 0.16, y + 0.35, z + 0.16], IRONWORK);
    L.box([x - 0.06, y + 0.35, z - 0.06], [x + 0.06, y + 3.3, z + 0.06], IRONWORK);
    L.box([x - 0.17, y + 3.3, z - 0.17], [x + 0.17, y + 3.85, z + 0.17], { tex: 'lampGlass', fit: true });
    L.pyramid([x, z], 0.25, y + 3.85, 0.3, IRONWORK);
  });
  L.trimBox([x - 0.3, y + 3.02, z - 0.03], [x + 0.3, y + 3.08, z + 0.03], IRONWORK);
  L.lamp(x, y + 3.6, z, 10, LAMP_LIGHT);
  L.halo(x, y + 3.58, z, 2.6, LAMP_HALO);
  });
}

export function brazier(L, x, z, y = 0) {
  L.stood.push({ at: L.map(x, z), y });
  L.place(x, z, () => {
  L.fitting(() => {
    L.box([x - 0.22, y, z - 0.22], [x + 0.22, y + 0.12, z + 0.22], IRONWORK);
    L.box([x - 0.05, y + 0.12, z - 0.05], [x + 0.05, y + 1.05, z + 0.05], IRONWORK);
    L.box([x - 0.32, y + 1.05, z - 0.32], [x + 0.32, y + 1.22, z + 0.32], IRONWORK);
  });
  L.lamp(x, y + 1.6, z, 7, FLAME_LIGHT);
  L.halo(x, y + 1.42, z, 1.1, FLAME_HALO);
  });
}

// A lantern hung on a wall bracket; (nx, nz) points out of the wall. Drawn only: a
// fitting this small would just catch a player moving along the wall.
// A lantern on an iron bracket. (x, y, z) is where the plan puts the wall's face and
// (nx, nz) the way that face looks. It hangs on the wall that is really there, which may
// stand a little forward of that or back from it, and refuses to hang on nothing.
export function wallLantern(L, x, y, z, nx, nz, { radius = 8, color = LAMP_LIGHT } = {}) {
  const [X, Z] = L.map(x, z);
  L.hung.push({ x: X, y, z: Z });
  L.afterSolids((world) => L.native(() => {
    const hit = world.trace(X + nx * 0.6, y, Z + nz * 0.6, X - nx * 0.9, y, Z - nz * 0.9, 0.02, 0.02, 0.02, newTrace());
    if (hit.startSolid || hit.fraction === 1) throw new Error(`The lantern at ${X.toFixed(2)}, ${y}, ${Z.toFixed(2)} has no wall behind it to hang on`);
    const out = 0.6 - 1.5 * hit.fraction - 0.02;
    const wx = X + nx * out, wz = Z + nz * out, lx = wx + nx * 0.45, lz = wz + nz * 0.45;
    L.trimBox([Math.min(wx, lx) - 0.03, y + 0.3, Math.min(wz, lz) - 0.03], [Math.max(wx, lx) + 0.03, y + 0.36, Math.max(wz, lz) + 0.03], IRONWORK);
    L.trimBox([lx - 0.14, y - 0.2, lz - 0.14], [lx + 0.14, y + 0.3, lz + 0.14], { tex: 'lampGlass', fit: true });
    L.lamp(lx, y + 0.05, lz, radius, color);
    L.halo(lx, y + 0.05, lz, radius * 0.24, LAMP_HALO);
  }));
}

// A cluster of candles on a stand: a small warm light for indoors.
export function candles(L, x, z, y = 0, radius = 6) {
  L.stood.push({ at: L.map(x, z), y });
  L.place(x, z, () => {
  L.fitting(() => {
    L.box([x - 0.12, y, z - 0.12], [x + 0.12, y + 0.08, z + 0.12], IRONWORK);
    L.box([x - 0.03, y + 0.08, z - 0.03], [x + 0.03, y + 1.3, z + 0.03], IRONWORK);
    L.box([x - 0.2, y + 1.3, z - 0.2], [x + 0.2, y + 1.36, z + 0.2], IRONWORK);
  });
  L.lamp(x, y + 1.7, z, radius, CANDLE_LIGHT);
  L.halo(x, y + 1.55, z, 0.8, FLAME_HALO);
  });
}

export function crate(L, x, z, size, yaw, y = 0) {
  L.place(x, z, () => L.breakable('wood', () => {
  L.turnedBox([x, z], [size / 2, size / 2], y, y + size, yaw, { tex: 'crate', fit: true });
  }));
}

// The planes of an eight-sided post or drum.
export function octagonPlanes(cx, cz, r, y0, y1) {
  const planes = [{ n: [0, 1, 0], d: y1 }, { n: [0, -1, 0], d: -y0 }];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const n = [Math.round(Math.cos(a) * 1e6) / 1e6, 0, Math.round(Math.sin(a) * 1e6) / 1e6];
    planes.push({ n, d: n[0] * cx + n[2] * cz + r });
  }
  return planes;
}

export function octagon(L, [cx, cz], r, y0, y1, style) {
  return L.solid(octagonPlanes(cx, cz, r, y0, y1), style);
}

// A flat picture laid on the ground: paving, grass. Not collided with; the ground under
// it is. The texture repeats every `tile` metres.
export function paving(L, tex, [x0, z0], [x1, z1], tile, tint = 1, y = 0.02) {
  const [a0, c0] = L.map(x0, z0), [a1, c1] = L.map(x1, z1);
  L.native(() => L.quad(tex, [a0, y, c1], [a1, y, c1], [a1, y, c0], [a0, y, c0], [a0 / tile, -c1 / tile, a1 / tile, -c0 / tile], tint));
}

// Scaffolding against a wall, boarded in, rising in stages along it: each stage is a
// flush-faced step to pull up onto, as the scaffolds in the plaza are. `stages` are the
// heights, lowest first; each is `bay` long; `out` is the way the scaffold stands off
// the wall.
export function scaffold(L, spec) {
  const [mx, mz] = spec.axis === 'x' ? L.map(spec.from, spec.at) : L.map(spec.at, spec.from);
  L.native(() => erect(L, { ...spec, at: spec.axis === 'x' ? mz : mx, from: spec.axis === 'x' ? mx : mz }));
}

function erect(L, { axis, at, from, out, stages, bay = 2.8, depth = 1.6 }) {
  const b0 = Math.min(at, at + out * depth), b1 = Math.max(at, at + out * depth);
  stages.forEach((top, i) => {
    const a0 = from + i * bay, a1 = a0 + bay;
    L.box(...along(axis, a0, a1, b0, b1, 0, top), { ...PLANK, tint: i % 2 ? 0.78 : 0.86, faces: { top: { ...PLANK, tint: 0.95 } } });
    // Poles at the outer corners, standing a little above the boards. There is no rail
    // between them: a scaffold holds nobody in, and nothing is drawn that says it does.
    const edge = out > 0 ? b1 : b0;
    for (const a of [a0, a1]) {
      L.trimBox(...along(axis, a - 0.06, a + 0.06, edge - 0.06, edge + 0.06, 0, top + 1.1), { ...PLANK, tint: 0.5 });
    }
  });
}

// A lean-to shed against a wall: the first step up from the street.
export function shed(L, [x0, z0], [x1, z1], height = 3.2) {
  L.box([x0, 0, z0], [x1, height, z1], { ...PLANK, tint: 0.8, faces: { top: { ...SLATE, tint: 0.7 } } });
}
