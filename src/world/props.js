import { turnedBoxPlanes } from '../brush.js';
import { newTrace } from '../collision.js';
import { octagon, octagonPlanes, slopePlanes, picture, lay, ASHLAR, PLANK, SOOT, IRONWORK, BLACK } from './kit.js';

// Furniture and street clutter. Everything that stands in the way is an ordinary solid;
// only what is too fine to touch (ropes, posts, hanging cloth) is drawn without one.

export const OAK = { tex: 'panel', tile: 1, tint: 0.95 };
export const BOARD = { ...PLANK, tint: 0.72 };
export const DARK_BOARD = { ...PLANK, tint: 0.5 };
const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };

// A church bench running along x; whoever sits on it faces north.
export function pew(L, x0, x1, z) {
  L.place((x0 + x1) / 2, z, () => L.breakable('wood', () => {
  L.box([x0, 0, z - 0.45], [x1, 0.45, z], { ...BOARD, faces: { north: OAK, east: OAK, west: OAK } });
  L.box([x0, 0, z], [x1, 1.0, z + 0.12], OAK);
  }));
}

// A long table: a top on board trestles. `goods` lays wares along it.
export function table(L, [x0, z0], [x1, z1], { h = 0.8, goods = [], y = 0 } = {}) {
  L.place((x0 + x1) / 2, (z0 + z1) / 2, () => L.breakable('wood', () => {
  const long = x1 - x0 >= z1 - z0;
  h += y;
  L.box([x0, h - 0.1, z0], [x1, h, z1], { ...BOARD, faces: { bottom: SOOT } });
  const len = long ? x1 - x0 : z1 - z0, count = Math.max(2, Math.round(len / 3) + 1);
  for (let i = 0; i < count; i++) {
    const a = (long ? x0 : z0) + 0.35 + ((len - 0.7) * i) / (count - 1);
    if (long) L.box([a - 0.06, y, z0 + 0.1], [a + 0.06, h - 0.1, z1 - 0.1], DARK_BOARD);
    else L.box([x0 + 0.1, y, a - 0.06], [x1 - 0.1, h - 0.1, a + 0.06], DARK_BOARD);
  }
  goods.forEach((tex, i) => {
    const a = (long ? x0 : z0) + 0.3 + ((len - 0.6) * (i + 0.5)) / goods.length;
    const w = Math.min(2, (len - 0.6) / goods.length) / 2;
    if (long) lay(L, tex, [a - w, z0 + 0.05], [a + w, z1 - 0.05], h + 0.01, '-z');
    else lay(L, tex, [x0 + 0.05, a - w], [x1 - 0.05, a + w], h + 0.01, '+x');
  });
  }));
}

export function bench(L, [x0, z0], [x1, z1], h = 0.45, y = 0) {
  L.place((x0 + x1) / 2, (z0 + z1) / 2, () => L.breakable('wood', () => {
  L.box([x0, y, z0], [x1, y + h, z1], BOARD);
  }));
}

// Shelves against a wall, of books unless `tex` says otherwise; `out` is the way they face.
export function bookcase(L, { axis, at, from, to, out, y = 0, h = 2.2, depth = 0.4, tex = 'books' }) {
  L.place(axis === 'x' ? (from + to) / 2 : at, axis === 'x' ? at : (from + to) / 2, () => {
  const b0 = Math.min(at, at + out * depth), b1 = Math.max(at, at + out * depth);
  const face = axis === 'x' ? (out > 0 ? 'south' : 'north') : (out > 0 ? 'east' : 'west');
  const min = axis === 'x' ? [from, y, b0] : [b0, y, from], max = axis === 'x' ? [to, y + h, b1] : [b1, y + h, to];
  L.box(min, max, { ...OAK, faces: { [face]: { tex, tile: 2, tint: 1 }, top: BOARD } });
  });
}

// A stone chest tomb with a carved figure on the lid. `head` is where the head lies.
export function tomb(L, x, z, head = '-z', h = 0.9) {
  L.place(x, z, () => {
  const alongZ = head[1] === 'z';
  const hx = alongZ ? 0.55 : 1.15, hz = alongZ ? 1.15 : 0.55;
  L.box([x - hx - 0.08, 0, z - hz - 0.08], [x + hx + 0.08, 0.14, z + hz + 0.08], { ...ASHLAR, tint: 0.9 });
  L.box([x - hx, 0.14, z - hz], [x + hx, h, z + hz], { tex: 'ashlar', tile: 2, tint: 1.06, faces: { top: null } });
  lay(L, 'effigy', [x - hx, z - hz], [x + hx, z + hz], h, head, 1.05);
  });
}

// An altar: a stone table with a cloth down its south front.
export function altar(L, [x0, z0], [x1, z1], h = 1.1, y = 0) {
  L.place((x0 + x1) / 2, (z0 + z1) / 2, () => {
  L.box([x0, y, z0], [x1, y + h, z1], { ...ASHLAR, tint: 1.12, faces: { top: { tex: 'flat', tile: 1, tint: [0.78, 0.76, 0.66] } } });
  picture(L, 'altarCloth', { axis: 'x', at: z1 + 0.02, c: (x0 + x1) / 2, y0: y + 0.08, w: x1 - x0 - 0.1, h: h - 0.08, out: 1 });
  for (const x of [x0 + 0.35, x1 - 0.35]) {
    L.trimBox([x - 0.04, y + h, (z0 + z1) / 2 - 0.04], [x + 0.04, y + h + 0.5, (z0 + z1) / 2 + 0.04], { tex: 'flat', tile: 1, tint: [0.6, 0.55, 0.36] });
  }
  });
}

export function barrel(L, x, z, y = 0, r = 0.36, h = 0.95) {
  L.place(x, z, () => L.breakable('wood', () => {
  octagon(L, [x, z], r, y, y + h, { tex: 'barrelSide', fit: true, faces: { top: { tex: 'barrelTop', fit: true } } });
  }));
}

// A heap of sacks.
export function sacks(L, x, z, yaw = 0, y = 0) {
  L.place(x, z, () => L.breakable('cloth', () => {
  const style = { tex: 'sack', fit: true };
  // Each sack is a step high: a runner goes over the pile, not into it.
  L.turnedBox([x, z], [0.55, 0.36], y, y + 0.34, yaw, style);
  L.turnedBox([x + 0.05, z + 0.02], [0.4, 0.3], y + 0.34, y + 0.68, yaw + 0.5, style);
  }));
}

// A two-wheeled handcart, its shafts resting on the ground.
export function cart(L, x, z, yaw, load) {
  L.place(x, z, () => L.breakable('wood', () => {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (lx, y, lz) => [x + lx * c + lz * s, y, z - lx * s + lz * c];
  const part = ([lx0, y0, lz0], [lx1, y1, lz1]) => {
    const [cx, , cz] = at((lx0 + lx1) / 2, 0, (lz0 + lz1) / 2);
    return turnedBoxPlanes([cx, cz], [(lx1 - lx0) / 2, (lz1 - lz0) / 2], y0, y1, yaw);
  };
  L.solid(part([-0.6, 0.55, -1.0], [0.6, 0.72, 1.0]), { ...BOARD, faces: { bottom: SOOT } });
  for (const sx of [-1, 1]) {
    L.solid(part([sx * 0.6 - 0.04, 0.72, -1.0], [sx * 0.6 + 0.04, 1.05, 1.0]), DARK_BOARD);
    L.trim(part([sx * 0.45 - 0.04, 0.5, 1.0], [sx * 0.45 + 0.04, 0.58, 2.3]), DARK_BOARD);
    L.quad('wheel', at(sx * 0.72, 0, -0.55), at(sx * 0.72, 0, 0.55), at(sx * 0.72, 1.1, 0.55), at(sx * 0.72, 1.1, -0.55));
  }
  L.solid(part([-0.6, 0.72, -1.04], [0.6, 1.05, -0.96]), DARK_BOARD);
  if (load === 'barrels') {
    const [bx, , bz] = at(0, 0, -0.45);
    barrel(L, bx, bz, 0.72, 0.32, 0.8);
  } else if (load === 'sacks') {
    const [sx, , sz] = at(0, 0, -0.2);
    sacks(L, sx, sz, yaw, 0.72);
  }
  }));
}

// A market booth: a counter under a pitched cloth roof on four posts, a board wall
// behind. The roof falls toward the customers and is a surface like any other: it can
// be landed on and run across. `open` is the side customers stand at; `top` is the
// height of the roof's middle.
export function booth(L, [x0, z0], [x1, z1], open, goods, top = 2.7) {
  L.place((x0 + x1) / 2, (z0 + z1) / 2, () => L.breakable('wood', () => {
  const low = top - 0.3, high = top + 0.3, d = 0.55, t = 0.1;
  const sides = {
    east: { rises: '-x', back: [[x0, 0, z0], [x0 + t, high - 0.2, z1]], counter: [[x1 - d, z0 + 0.1], [x1, z1 - 0.1]], up: '-x', flap: { axis: 'z', at: x1, c: (z0 + z1) / 2, w: z1 - z0, out: 1 }, front: [[x1 - 0.1, z0], [x1 - 0.1, z1 - 0.1]] },
    west: { rises: '+x', back: [[x1 - t, 0, z0], [x1, high - 0.2, z1]], counter: [[x0, z0 + 0.1], [x0 + d, z1 - 0.1]], up: '+x', flap: { axis: 'z', at: x0, c: (z0 + z1) / 2, w: z1 - z0, out: -1 }, front: [[x0, z0], [x0, z1 - 0.1]] },
    south: { rises: '-z', back: [[x0, 0, z0], [x1, high - 0.2, z0 + t]], counter: [[x0 + 0.1, z1 - d], [x1 - 0.1, z1]], up: '-z', flap: { axis: 'x', at: z1, c: (x0 + x1) / 2, w: x1 - x0, out: 1 }, front: [[x0, z1 - 0.1], [x1 - 0.1, z1 - 0.1]] },
    north: { rises: '+z', back: [[x0, 0, z1 - t], [x1, high - 0.2, z1]], counter: [[x0 + 0.1, z0], [x1 - 0.1, z0 + d]], up: '+z', flap: { axis: 'x', at: z0, c: (x0 + x1) / 2, w: x1 - x0, out: -1 }, front: [[x0, z0], [x1 - 0.1, z0]] },
  }[open];
  if (!sides) throw new Error(`A booth cannot open "${open}"`);
  L.solid(slopePlanes({ min: [x0, z0], max: [x1, z1], low, high, rises: sides.rises, thick: 0.14 }),
    { tex: 'awning', tile: 1, faces: { bottom: { ...PLANK, tint: 0.4 } } });
  L.box(...sides.back, DARK_BOARD);
  const [[cx0, cz0], [cx1, cz1]] = sides.counter;
  L.box([cx0, 0, cz0], [cx1, 0.9, cz1], { ...BOARD, faces: { top: null } });
  lay(L, goods, [cx0, cz0], [cx1, cz1], 0.9, sides.up);
  for (const [px, pz] of sides.front) L.trimBox([px, 0, pz], [px + 0.1, low - 0.14, pz + 0.1], DARK_BOARD);
  // The cloth hangs a little below the roof on the open side.
  const f = sides.flap;
  L.quad('awning', ...flapCorners(f, low - 0.5, low - 0.1), [0, 0, f.w, 0.4]);
  }));
}

function flapCorners({ axis, at, c, w, out }, y0, y1) {
  const b = at + out * 0.01, turn = axis === 'x' ? 1 : -1;
  const l = c - (out * turn * w) / 2, r = c + (out * turn * w) / 2;
  const p = (a, y) => (axis === 'x' ? [a, y, b] : [b, y, a]);
  return [p(l, y0), p(r, y0), p(r, y1), p(l, y1)];
}

// A well: a stone drum with a windlass over it.
export function well(L, x, z) {
  L.place(x, z, () => {
  octagon(L, [x, z], 0.95, 0, 0.9, { ...ASHLAR, tint: 1.05 });
  octagon(L, [x, z], 1.2, 0, 0.14, { ...ASHLAR, tint: 0.9 });
  L.trim(octagonPlanes(x, z, 0.62, 0.9, 0.91), SOOT);
  for (const sx of [-0.8, 0.8]) L.trimBox([x + sx - 0.07, 0.9, z - 0.07], [x + sx + 0.07, 2.5, z + 0.07], DARK_BOARD);
  L.trimBox([x - 0.95, 2.36, z - 0.06], [x + 0.95, 2.5, z + 0.06], DARK_BOARD);
  L.trimBox([x - 0.02, 1.3, z - 0.02], [x + 0.02, 2.36, z + 0.02], ROPE);
  L.trimBox([x - 0.14, 1.0, z - 0.14], [x + 0.14, 1.3, z + 0.14], DARK_BOARD);
  });
}

// A bare tree: a trunk to run into, branches drawn above it.
export function deadTree(L, x, z, h = 7) {
  L.place(x, z, () => {
  octagon(L, [x, z], 0.24, 0, h * 0.3, { ...PLANK, tint: 0.34 });
  const w = h * 0.4;
  L.quad('deadTree', [x - w, 0, z], [x + w, 0, z], [x + w, h, z], [x - w, h, z], undefined, 0.9);
  L.quad('deadTree', [x, 0, z + w], [x, 0, z - w], [x, h, z - w], [x, h, z + w], undefined, 0.8);
  });
}

// An upright gravestone facing north and south.
export function headstone(L, x, z, h = 1.0, old = false) {
  L.place(x, z, () => {
  const face = { tex: old ? 'headstoneOld' : 'headstone', fit: true };
  L.box([x - 0.34, 0, z - 0.09], [x + 0.34, h, z + 0.09], { tex: 'ashlar', tile: 2, tint: 0.9, faces: { north: face, south: face } });
  });
}

// Washing hung on a line between two points on the same east-west or north-south line.
export function washing(L, [x0, z0], [x1, z1], y) {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const len = alongX ? x1 - x0 : z1 - z0, pieces = Math.max(1, Math.round(Math.abs(len) / 4.5));
  for (let i = 0; i < pieces; i++) {
    const a = (alongX ? x0 : z0) + (len * i) / pieces, b = (alongX ? x0 : z0) + (len * (i + 1)) / pieces;
    if (alongX) L.quad('laundry', [a, y - 1.25, z0], [b, y - 1.25, z0], [b, y, z0], [a, y, z0]);
    else L.quad('laundry', [x0, y - 1.25, a], [x0, y - 1.25, b], [x0, y, b], [x0, y, a]);
  }
}

// A washing line across a lane: through (x, z), along `axis`, at height `y`. It is tied
// to the walls that are really there on either side, and refuses to hang from nothing.
export function clothesline(L, [x, z], axis, y, reach = 9) {
  const [X, Z] = L.map(x, z);
  L.afterSolids((world) => L.native(() => {
    const [a0, a1] = [-1, 1].map((side) => {
      const ex = axis === 'x' ? X + side * reach : X, ez = axis === 'x' ? Z : Z + side * reach;
      const hit = world.trace(X, y - 0.05, Z, ex, y - 0.05, ez, 0.02, 0.02, 0.02, newTrace());
      if (hit.startSolid || hit.fraction === 1) throw new Error(`The washing line at ${X.toFixed(2)}, ${y}, ${Z.toFixed(2)} has no wall to be tied to on one side`);
      return (axis === 'x' ? X : Z) + side * (reach * hit.fraction + 0.02);
    });
    const pieces = Math.max(1, Math.round((a1 - a0) / 4.5));
    for (let i = 0; i < pieces; i++) {
      const a = a0 + ((a1 - a0) * i) / pieces, b = a0 + ((a1 - a0) * (i + 1)) / pieces;
      if (axis === 'x') L.quad('laundry', [a, y - 1.25, Z], [b, y - 1.25, Z], [b, y, Z], [a, y, Z]);
      else L.quad('laundry', [X, y - 1.25, a], [X, y - 1.25, b], [X, y, b], [X, y, a]);
    }
  }));
}

// Iron railings along a line, standing on `y`.
// They are solid, like anything drawn as a rail; light passes between the bars.
export function railings(L, { axis, at, from, to, y = 0, h = 1.25 }) {
  const count = Math.max(1, Math.round((to - from) / 2));
  const [end0, end1] = axis === 'x' ? ['west', 'east'] : ['north', 'south'];
  const iron = { tex: 'railing', fit: true, faces: { top: IRONWORK, bottom: IRONWORK, [end0]: IRONWORK, [end1]: IRONWORK } };
  L.fitting(() => {
    for (let i = 0; i < count; i++) {
      const a = from + ((to - from) * i) / count, b = from + ((to - from) * (i + 1)) / count;
      if (axis === 'x') L.box([a, y, at - 0.03], [b, y + h, at + 0.03], iron);
      else L.box([at - 0.03, y, a], [at + 0.03, y + h, b], iron);
    }
  });
}

// A mooring post.
export function bollard(L, x, z, y = 0) {
  L.place(x, z, () => {
  octagon(L, [x, z], 0.2, y, y + 0.75, { ...ASHLAR, tint: 0.7 });
  L.trim(octagonPlanes(x, z, 0.26, y + 0.6, y + 0.7), IRONWORK);
  });
}

// An anvil on its stump.
export function anvil(L, x, z) {
  L.place(x, z, () => {
  octagon(L, [x, z], 0.3, 0, 0.55, { ...PLANK, tint: 0.45 });
  L.box([x - 0.42, 0.55, z - 0.14], [x + 0.3, 0.85, z + 0.14], { tex: 'flat', tile: 1, tint: [0.16, 0.17, 0.16] });
  L.trimBox([x + 0.3, 0.72, z - 0.07], [x + 0.55, 0.85, z + 0.07], { tex: 'flat', tile: 1, tint: BLACK });
  });
}

// A banner hung flat against a wall, three times as long as it is wide.
export function banner(L, { axis, at, c, top, w, out }) {
  picture(L, 'banner', { axis, at: at + out * 0.05, c, y0: top - w * 3, w, h: w * 3, out });
}

// A strip of carpet on a floor, running north-south between z0 and z1.
export function runner(L, x, z0, z1, w = 2, y = 0.02) {
  L.quad('carpet', [x - w / 2, y, z1], [x + w / 2, y, z1], [x + w / 2, y, z0], [x - w / 2, y, z0], [0, 0, 1, z1 - z0]);
}
