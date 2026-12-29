import { normalize, dot } from '../brush.js';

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
function along(axis, a0, a1, b0, b1, y0, y1) {
  return axis === 'x' ? [[a0, y0, b0], [a1, y1, b1]] : [[b0, y0, a0], [b1, y1, a1]];
}

// A straight wall with openings cut through it.
//   axis      'x' or 'z': the direction the wall runs
//   at        where its centre line sits on the other axis
//   from, to  its ends along `axis`
//   y0, y1    foot and top
//   thick     thickness
//   openings  [{ at, w, y0, y1, door }]: centre along the wall, width, sill and head
//             heights. `door` puts a breakable door in the opening.
// The pieces left around the openings are solids like any other.
export function wall(L, { axis, at, from, to, y0, y1, thick, style, openings = [] }) {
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
  }
  // Work upward in bands between the heights where any opening starts or stops; in each
  // band the wall is whatever lies between the openings that pass through it.
  const levels = [...new Set([y0, y1, ...cuts.flatMap((c) => [c.y0, c.y1])])].sort((p, q) => p - q);
  let pending = null;
  const flush = () => {
    if (!pending) return;
    let cursor = from;
    for (const cut of pending.cuts) {
      if (cut.a0 - cursor > 1e-6) L.box(...along(axis, cursor, cut.a0, b0, b1, pending.y0, pending.y1), style);
      cursor = Math.max(cursor, cut.a1);
    }
    if (to - cursor > 1e-6) L.box(...along(axis, cursor, to, b0, b1, pending.y0, pending.y1), style);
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

// A flight of stairs: collided with as one smooth incline, drawn as steps. `min`/`max`
// are its footprint; it climbs from `low` to `high` in the direction `rises`. Open
// underneath when `thick` is given, otherwise filled down to `base`.
export function stairs(L, { min, max, low, high, rises, thick, base, style }) {
  L.solid(slopePlanes({ min, max, low, high, rises, thick, base }), null);
  const axis = rises[1] === 'x' ? 0 : 2;
  const sign = rises[0] === '+' ? 1 : -1;
  const run = axis === 0 ? max[0] - min[0] : max[1] - min[1];
  const steps = Math.max(1, Math.round((high - low) / 0.24));
  const tread = run / steps, riser = (high - low) / steps;
  for (let i = 0; i < steps; i++) {
    const a0 = sign > 0 ? (axis === 0 ? min[0] : min[1]) + i * tread : (axis === 0 ? max[0] : max[1]) - (i + 1) * tread;
    const top = low + (i + 0.5) * riser;
    const bottom = thick !== undefined ? top - riser - thick : base;
    const lo = axis === 0 ? [a0, bottom, min[1]] : [min[0], bottom, a0];
    const hi = axis === 0 ? [a0 + tread, top, max[1]] : [max[0], top, a0 + tread];
    L.trimBox(lo, hi, style);
  }
}

// A plain incline, drawn as it is collided with.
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
    { landing: [[x0, z1 - width], [x0 + width, z1]], flight: { min: [x0 + width, z1 - width], max: [x1 - width, z1], rises: '+x' } },
    { landing: [[x1 - width, z1 - width], [x1, z1]], flight: { min: [x1 - width, z0 + width], max: [x1, z1 - width], rises: '-z' } },
    { landing: [[x1 - width, z0], [x1, z0 + width]], flight: { min: [x0 + width, z0], max: [x1 - width, z0 + width], rises: '-x' } },
    { landing: [[x0, z0], [x0 + width, z0 + width]], flight: { min: [x0, z0 + width], max: [x0 + width, z1 - width], rises: '+z' } },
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
  L.fitting(() => {
    L.box([x - 0.16, y, z - 0.16], [x + 0.16, y + 0.35, z + 0.16], IRONWORK);
    L.box([x - 0.06, y + 0.35, z - 0.06], [x + 0.06, y + 3.3, z + 0.06], IRONWORK);
    L.box([x - 0.17, y + 3.3, z - 0.17], [x + 0.17, y + 3.85, z + 0.17], { tex: 'lampGlass', fit: true });
    L.pyramid([x, z], 0.25, y + 3.85, 0.3, IRONWORK);
  });
  L.trimBox([x - 0.3, y + 3.02, z - 0.03], [x + 0.3, y + 3.08, z + 0.03], IRONWORK);
  L.lamp(x, y + 3.6, z, 10, LAMP_LIGHT);
  L.halo(x, y + 3.58, z, 2.6, LAMP_HALO);
}

export function brazier(L, x, z, y = 0) {
  L.fitting(() => {
    L.box([x - 0.22, y, z - 0.22], [x + 0.22, y + 0.12, z + 0.22], IRONWORK);
    L.box([x - 0.05, y + 0.12, z - 0.05], [x + 0.05, y + 1.05, z + 0.05], IRONWORK);
    L.box([x - 0.32, y + 1.05, z - 0.32], [x + 0.32, y + 1.22, z + 0.32], IRONWORK);
  });
  L.lamp(x, y + 1.6, z, 7, FLAME_LIGHT);
  L.halo(x, y + 1.42, z, 1.1, FLAME_HALO);
}

// A lantern hung on a wall bracket; (nx, nz) points out of the wall. Drawn only: a
// fitting this small would just catch a player moving along the wall.
export function wallLantern(L, x, y, z, nx, nz, { radius = 8, color = LAMP_LIGHT } = {}) {
  const lx = x + nx * 0.45, lz = z + nz * 0.45;
  L.trimBox([Math.min(x, lx) - 0.03, y + 0.3, Math.min(z, lz) - 0.03], [Math.max(x, lx) + 0.03, y + 0.36, Math.max(z, lz) + 0.03], IRONWORK);
  L.trimBox([lx - 0.14, y - 0.2, lz - 0.14], [lx + 0.14, y + 0.3, lz + 0.14], { tex: 'lampGlass', fit: true });
  L.lamp(lx, y + 0.05, lz, radius, color);
  L.halo(lx, y + 0.05, lz, radius * 0.24, LAMP_HALO);
}

// A cluster of candles on a stand: a small warm light for indoors.
export function candles(L, x, z, y = 0, radius = 6) {
  L.fitting(() => {
    L.box([x - 0.12, y, z - 0.12], [x + 0.12, y + 0.08, z + 0.12], IRONWORK);
    L.box([x - 0.03, y + 0.08, z - 0.03], [x + 0.03, y + 1.3, z + 0.03], IRONWORK);
    L.box([x - 0.2, y + 1.3, z - 0.2], [x + 0.2, y + 1.36, z + 0.2], IRONWORK);
  });
  L.lamp(x, y + 1.7, z, radius, CANDLE_LIGHT);
  L.halo(x, y + 1.55, z, 0.8, FLAME_HALO);
}

export function crate(L, x, z, size, yaw, y = 0) {
  L.turnedBox([x, z], [size / 2, size / 2], y, y + size, yaw, { tex: 'crate', fit: true });
}

// Windows painted onto a wall face: a grid of bays and storeys, some lit from inside.
// `axis` and `at` place the face as for wall(); `out` is +1 or -1, the side it faces.
export function windows(L, rng, { axis, at, from, to, y0, y1, out, lit = 0.12, fill = 0.7 }) {
  const bays = Math.max(1, Math.round((to - from) / 3)), storeys = Math.max(1, Math.round((y1 - y0) / 3));
  const bayW = (to - from) / bays, storeyH = (y1 - y0) / storeys;
  const b = at + out * 0.03;
  for (let s = 0; s < storeys; s++) {
    for (let i = 0; i < bays; i++) {
      if (rng() > fill) continue;
      const c = from + (i + 0.5) * bayW, sill = y0 + s * storeyH + 1;
      // Corners run bottom-left to top-left as seen from outside.
      const turn = axis === 'x' ? 1 : -1;
      const l = c - out * 0.55 * turn, r = c + out * 0.55 * turn;
      const p = (a, y) => (axis === 'x' ? [a, y, b] : [b, y, a]);
      L.quad(rng() < lit ? 'windowLit' : 'windowDark', p(l, sill), p(r, sill), p(r, sill + 1.6), p(l, sill + 1.6));
    }
  }
}

const WALLS = {
  stone: ASHLAR,
  dark: { ...ASHLAR, tint: 0.82 },
  brick: BRICK,
  plaster: { tex: 'timberPlain', tile: 3 },
};

// A building that is not entered: one mass, a roof, and painted windows. Its walls are
// flush from street to roof edge, so any of them can be climbed where the height allows.
//   roof  'flat', or 'x' / 'z' for a ridge running along that axis at a 33 degree pitch
//   bare  faces left without windows (those against a neighbour)
export function house(L, rng, { min: [x0, z0], max: [x1, z1], eave, kind = 'stone', roof = 'flat', bare = [], lit }) {
  const style = WALLS[kind];
  if (!style) throw new Error(`No building kind "${kind}"`);
  L.box([x0, 0, z0], [x1, eave, z1], { ...style, faces: { top: roof === 'flat' ? SLATE : null, bottom: null } });
  if (roof !== 'flat') {
    const half = (roof === 'x' ? z1 - z0 : x1 - x0) / 2;
    L.gable({ x0, x1, z0, z1, y0: eave, ridge: eave + half * 0.65, axis: roof },
      { ...SLATE, faces: { bottom: null, east: style, west: style, north: style, south: style } });
  }
  const sides = {
    north: { axis: 'x', at: z0, from: x0, to: x1, out: -1 },
    south: { axis: 'x', at: z1, from: x0, to: x1, out: 1 },
    west: { axis: 'z', at: x0, from: z0, to: z1, out: -1 },
    east: { axis: 'z', at: x1, from: z0, to: z1, out: 1 },
  };
  for (const [name, side] of Object.entries(sides)) {
    if (!bare.includes(name)) windows(L, rng, { ...side, y0: 0, y1: eave, lit });
  }
}

// A flat picture laid on the ground: paving, grass. Not collided with; the ground under
// it is. The texture repeats every `tile` metres.
export function paving(L, tex, [x0, z0], [x1, z1], tile, tint = 1, y = 0.02) {
  L.quad(tex, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [x0 / tile, -z1 / tile, x1 / tile, -z0 / tile], tint);
}

// A lean-to shed against a wall: the first step up from the street.
export function shed(L, [x0, z0], [x1, z1], height = 3) {
  L.box([x0, 0, z0], [x1, height, z1], { ...PLANK, tint: 0.8 });
}
