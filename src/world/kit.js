import { normalize, dot } from '../brush.js';
import { shadeOf } from '../level.js';
import { GLASS_AT } from '../art/facades.js';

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

// A flat picture on an upright face. `axis` and `at` place the face as for wall(); `out`
// is +1 or -1, the way it faces; `c` is the picture's centre along the wall, `y0` its
// foot, `w` and `h` its size. It is shaded as a wall facing that way would be.
export function picture(L, tex, { axis, at, c, y0, w, h, out, tint = 1 }) {
  const turn = axis === 'x' ? 1 : -1;
  const l = c - (out * turn * w) / 2, r = c + (out * turn * w) / 2;
  const p = (a, y) => (axis === 'x' ? [a, y, at] : [at, y, a]);
  const shade = shadeOf(axis === 'x' ? [0, 0, out] : [out, 0, 0]);
  const rgb = typeof tint === 'number' ? [tint, tint, tint] : tint;
  L.quad(tex, p(l, y0), p(r, y0), p(r, y0 + h), p(l, y0 + h), undefined, rgb.map((v) => v * shade));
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
    if (cut.arch) archHead(L, axis, at, thick, cut, style);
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

// What each kind of house is built of: the pictures its ground and upper bays are drawn
// from, the wall where it has no front, and the stone or timber of its eaves.
const STONE_FRONT = {
  ground: ['stoneShop', 'stoneBayG', 'stoneBricked', 'stoneBayG', 'stoneSlitG'],
  upper: ['stoneBay', 'stoneBay', 'stoneBay', 'stoneSlit'],
};
const KINDS = {
  stone: { ...STONE_FRONT, wall: ASHLAR, tint: 1, eaves: { ...ASHLAR, tint: 1.12 } },
  dark: { ...STONE_FRONT, wall: { ...ASHLAR, tint: 0.82 }, tint: 0.82, eaves: { ...ASHLAR, tint: 0.95 } },
  brick: { ground: ['brickArch', 'brickBay', 'brickPlain', 'brickBay'], upper: ['brickBay', 'brickBay', 'brickPlain'], wall: BRICK, tint: 1, eaves: { ...ASHLAR, tint: 0.8 } },
  // Timber framing over a stone ground floor.
  plaster: { ground: STONE_FRONT.ground, upper: ['timberWindow', 'timberWindow', 'timberBrace', 'timberPlain'], wall: { tex: 'timber', tile: 3.2 }, tint: 1, eaves: { ...PLANK, tint: 0.45 } },
};
const SIGNS = ['signBoot', 'signLoaf', 'signFish', 'signKey', 'signBottle'];

// A trade sign hung out over the street from a bracket.
export function tradeSign(L, tex, { axis, at, c, y, out }) {
  const p = (a, b, yy) => (axis === 'x' ? [a, yy, b] : [b, yy, a]);
  const b0 = at + out * 0.2, b1 = at + out * 0.9;
  L.trimBox(p(c - 0.03, Math.min(at, b1), y + 0.72), p(c + 0.03, Math.max(at, b1), y + 0.78), IRONWORK);
  L.quad(tex, p(c, b0, y), p(c, b1, y), p(c, b1, y + 0.7), p(c, b0, y + 0.7));
}

// One front of a house: a picture for every bay of every storey, a share of the windows
// lit from inside, and signs over the shops.
function front(L, rng, kind, { axis, at, from, to, out }, eave, lit) {
  const bays = Math.max(1, Math.round((to - from) / 3)), storeys = Math.max(1, Math.round(eave / 3));
  const bw = (to - from) / bays, sh = eave / storeys;
  for (let s = 0; s < storeys; s++) {
    const pictures = s === 0 ? kind.ground : kind.upper;
    for (let i = 0; i < bays; i++) {
      const tex = pictures[(rng() * pictures.length) | 0];
      const c = from + (i + 0.5) * bw;
      picture(L, tex, { axis, at, c, y0: s * sh, w: bw, h: sh, out, tint: kind.tint });
      const glass = GLASS_AT[tex];
      if (glass && rng() < lit) {
        const [u0, v0, u1, v1] = glass.at;
        picture(L, glass.glow, { axis, at: at + out * 0.02, c, y0: s * sh + (1 - v1) * sh, w: (u1 - u0) * bw, h: (v1 - v0) * sh, out });
      }
      if (tex === 'stoneShop' && rng() < 0.7) tradeSign(L, SIGNS[(rng() * SIGNS.length) | 0], { axis, at, c: c + bw * 0.38, y: 2.7, out });
    }
  }
}

// A chimney stack: something to run round or stand on.
export function chimney(L, x, z, y0, y1) {
  L.box([x - 0.45, y0, z - 0.45], [x + 0.45, y1, z + 0.45], { ...BRICK, tint: 0.9, faces: { top: SOOT } });
  L.trimBox([x - 0.52, y1 - 0.2, z - 0.52], [x + 0.52, y1 - 0.08, z + 0.52], { ...ASHLAR, tint: 0.8 });
}

// A building that is not entered: one mass, a roof, and a front on every open side. Its
// walls are flush from street to roof edge, so any of them can be climbed where the
// height allows.
//   roof  'flat', or 'x' / 'z' for a ridge running along that axis at a 33 degree pitch
//   bare  faces left without a front (those against a neighbour)
//   lit   share of windows with a light behind them
export function house(L, rng, { min: [x0, z0], max: [x1, z1], eave, kind = 'stone', roof = 'flat', bare = [], lit = 0.22, stacks = true }) {
  const k = KINDS[kind];
  if (!k) throw new Error(`No building kind "${kind}"`);
  const sides = {
    north: { axis: 'x', at: z0, from: x0, to: x1, out: -1 },
    south: { axis: 'x', at: z1, from: x0, to: x1, out: 1 },
    west: { axis: 'z', at: x0, from: z0, to: z1, out: -1 },
    east: { axis: 'z', at: x1, from: z0, to: z1, out: 1 },
  };
  const faces = { top: roof === 'flat' ? SLATE : null, bottom: null };
  for (const name of Object.keys(sides)) if (!bare.includes(name)) faces[name] = null;
  L.box([x0, 0, z0], [x1, eave, z1], { ...k.wall, faces });
  for (const [name, side] of Object.entries(sides)) {
    if (bare.includes(name)) continue;
    front(L, rng, k, side, eave, lit);
    const [lo, hi] = along(side.axis, side.from - 0.1, side.to + 0.1, Math.min(side.at, side.at + side.out * 0.1), Math.max(side.at, side.at + side.out * 0.1), eave - 0.24, eave);
    L.trimBox(lo, hi, k.eaves);
  }
  const ridge = roof === 'flat' ? eave : eave + ((roof === 'x' ? z1 - z0 : x1 - x0) / 2) * 0.65;
  if (roof !== 'flat') {
    L.gable({ x0, x1, z0, z1, y0: eave, ridge, axis: roof },
      { ...SLATE, faces: { bottom: null, east: k.wall, west: k.wall, north: k.wall, south: k.wall } });
  }
  if (!stacks) return;
  // Chimneys: on the ridge of a pitched roof, at the back corners of a flat one.
  if (roof === 'x') chimney(L, x0 + (x1 - x0) * (0.25 + 0.5 * Math.round(rng())), (z0 + z1) / 2, ridge - 0.7, ridge + 1.2);
  else if (roof === 'z') chimney(L, (x0 + x1) / 2, z0 + (z1 - z0) * (0.25 + 0.5 * Math.round(rng())), ridge - 0.7, ridge + 1.2);
  else chimney(L, rng() < 0.5 ? x0 + 1.2 : x1 - 1.2, rng() < 0.5 ? z0 + 1.2 : z1 - 1.2, eave, eave + 1.5);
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
