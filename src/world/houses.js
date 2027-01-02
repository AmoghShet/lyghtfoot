import { GLASS_AT } from '../art/facades.js';
import { along, picture, slopePlanes, ASHLAR, BRICK, SLATE, PLANK, SOOT, IRONWORK } from './kit.js';
import { barrel } from './props.js';

// Houses that are not entered: masses with a front on every open side. What makes a row
// of them read as a street rather than as boxes is taken from real towns (see
// research/gothic-town-reference.md): unequal eaves, steep roofs, gables to the street,
// fronts that do not line up, and a band of clutter at the foot of every wall.

// The city's module, taken from the plaza: a storey is 4 m and a bay 4 m wide. Timber
// storeys, which stand on a stone ground floor, are 3.2 m, as in the timber street.
export const STOREY = 4;
export const TIMBER_STOREY = 3.2;
const JETTY = 0.45;

// What each kind of house is built of: the pictures its ground and upper bays are drawn
// from, the wall where it has no front, and the stone or timber of its eaves.
const STONE_GROUND = ['stoneShop', 'stoneBayG', 'stoneBricked', 'stoneBayG', 'stoneGate', 'stoneSlitG', 'stoneBayG', 'stoneNiche'];
const STONE_UPPER = ['stoneBay', 'stoneBay', 'stoneBay', 'stoneSlit', 'stoneBlocked'];
const PITCH = 0.95;          // roofs rise this much per metre of half-span: about 44 degrees
const KINDS = {
  stone: { ground: STONE_GROUND, upper: STONE_UPPER, wall: ASHLAR, tint: 1, eaves: { ...ASHLAR, tint: 1.12 } },
  dark: { ground: STONE_GROUND, upper: STONE_UPPER, wall: { ...ASHLAR, tint: 0.82 }, tint: 0.82, eaves: { ...ASHLAR, tint: 0.95 }, steps: true },
  brick: { ground: ['brickArch', 'brickBay', 'brickPlain', 'brickBay'], upper: ['brickBay', 'brickBay', 'brickPlain'], wall: BRICK, tint: 1, eaves: { ...ASHLAR, tint: 0.8 }, steps: true },
  // Timber framing, jettied out over a stone ground floor.
  plaster: { ground: STONE_GROUND, upper: ['timberWindow', 'timberWindow', 'timberBrace', 'timberPlain'], wall: ASHLAR, upperWall: { tex: 'timber', tile: TIMBER_STOREY }, tint: 0.95, eaves: { ...PLANK, tint: 0.45 }, timber: true },
};
const SIGNS = ['signBoot', 'signLoaf', 'signFish', 'signKey', 'signBottle'];

// How high a house of this kind stands to its eaves.
export function eaveOf(kind, storeys) {
  if (!KINDS[kind]) throw new Error(`No building kind "${kind}"`);
  return KINDS[kind].timber ? STOREY + TIMBER_STOREY * (storeys - 1) : STOREY * storeys;
}

// A trade sign hung out over the street from a bracket.
export function tradeSign(L, tex, { axis, at, c, y, out }) {
  const p = (a, b, yy) => (axis === 'x' ? [a, yy, b] : [b, yy, a]);
  const b0 = at + out * 0.7, b1 = at + out * 1.55;
  L.trimBox(p(c - 0.03, Math.min(at, b1), y + 0.9), p(c + 0.03, Math.max(at, b1), y + 0.96), IRONWORK);
  L.quad(tex, p(c, b0, y), p(c, b1, y), p(c, b1, y + 0.85), p(c, b0, y + 0.85));
}

// A run of bay pictures along one face between two heights; a share of the windows are
// lit from inside, and shops get signs.
// What stands at the foot of a house wall, by what the bay is: a shop has its counter
// out under a lean-to roof, a doorway has steps, a cellar has a grating, and casks wait
// by gates. All of it is solid, and all of it is in the way.
function streetEdge(L, rng, tex, { axis, at, out }, c, bw) {
  const at2 = (a, d) => (axis === 'x' ? [a, at + out * d] : [at + out * d, a]);
  const box = (a0, a1, d0, d1, y0, y1, style) => L.box(...along(axis, a0, a1, Math.min(at + out * d0, at + out * d1), Math.max(at + out * d0, at + out * d1), y0, y1), style);
  const toWall = `${out > 0 ? '-' : '+'}${axis === 'x' ? 'z' : 'x'}`;
  const stone = { ...ASHLAR, tint: 1.05 };
  const roll = rng();
  if (tex === 'stoneShop') {
    const half = bw / 2 - 0.55;
    L.breakable('wood', () => {
      box(c - half, c + half, 0, 0.5, 0.72, 0.84, { ...PLANK, tint: 0.8, faces: { bottom: SOOT } });
      for (const a of [c - half + 0.2, c + half - 0.2]) box(a - 0.05, a + 0.05, 0.05, 0.45, 0, 0.72, { ...PLANK, tint: 0.5 });
    });
    const [lo, hi] = along(axis, c - half - 0.25, c + half + 0.25, Math.min(at, at + out * 1.1), Math.max(at, at + out * 1.1), 0, 1);
    L.solid(slopePlanes({ min: [lo[0], lo[2]], max: [hi[0], hi[2]], low: 2.7, high: 3.12, rises: toWall, thick: 0.1 }), SLATE);
  } else if (tex === 'stoneBricked') {
    box(c - 1.2, c + 1.2, 0, 0.75, 0, 0.18, stone);
    box(c - 0.95, c + 0.95, 0, 0.38, 0.18, 0.36, stone);
  } else if (tex === 'stoneSlitG' && roll < 0.35) {
    const [lo, hi] = along(axis, c - 0.7, c + 0.7, Math.min(at, at + out * 1.0), Math.max(at, at + out * 1.0), 0, 1);
    L.solid(slopePlanes({ min: [lo[0], lo[2]], max: [hi[0], hi[2]], low: 0.1, high: 0.35, rises: toWall, base: 0 }),
      { tex: 'ironGate', fit: true, tint: 0.8, faces: { north: stone, south: stone, east: stone, west: stone, bottom: null } });
  } else if ((tex === 'stoneGate' || tex === 'brickArch' || tex === 'brickPlain') && roll < 0.3) {
    const [x, z] = at2(c - bw / 2 + 0.6, 0.5);
    barrel(L, x, z, 0);
    if (roll < 0.12) {
      const [kx, kz] = at2(c - bw / 2 + 1.35, 0.42);
      barrel(L, kx, kz, 0, 0.26, 0.62);
    }
  }
}

// On a house that keeps no shop (a cloister's range), what would have been a shop front or
// a yard gate is drawn as a plain bay. The dice are thrown exactly as for any other
// house, so nothing else in the city changes with it.
const UNSHOPPED = { stoneShop: 'stoneBayG', stoneGate: 'stoneSlitG' };
function bays(L, rng, pictures, { axis, at, from, to, out }, y0, y1, width, tint, lit, edge = false, shops = true) {
  const count = Math.max(1, Math.round((to - from) / width)), bw = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const tex = pictures[(rng() * pictures.length) | 0];
    const c = from + (i + 0.5) * bw;
    picture(L, shops ? tex : UNSHOPPED[tex] ?? tex, { axis, at, c, y0, w: bw, h: y1 - y0, out, tint });
    const glass = GLASS_AT[tex];
    if (glass && rng() < lit) {
      const [u0, v0, u1, v1] = glass.at;
      picture(L, glass.glow, { axis, at: at + out * 0.02, c, y0: y0 + (1 - v1) * (y1 - y0), w: (u1 - u0) * bw, h: (v1 - v0) * (y1 - y0), out });
    }
    if (tex === 'stoneShop' && rng() < 0.75) {
      const sign = SIGNS[(rng() * SIGNS.length) | 0];
      if (shops) tradeSign(L, sign, { axis, at, c: c + bw * 0.4, y: 3.4, out });
    }
    if (edge) streetEdge(L, rng, tex, { axis, at, out }, c, bw);
  }
}

// The face of something that is not one of these houses (the back of a block, a long
// wall) dressed as their fronts are: ground bays to 4 m and upper bays above them, up to
// `top`. Nothing is added at its foot. `ledges` false leaves it without a house's ledges.
export function front(L, rng, kind, side, top, y0 = 0, lit = 0.22, ledges = true) {
  const k = KINDS[kind];
  // It has a house's ledges too, where relief.js gives a house any: one stretch with the
  // face beside it, if that is dressed the same way.
  const lines = [];
  for (let y = Math.max(y0, STOREY); ledges && y < top - 0.5; y += STOREY) lines.push(y);
  const [x0, z0] = side.axis === 'x' ? L.map(side.from, side.at) : L.map(side.at, side.from);
  const [x1, z1] = side.axis === 'x' ? L.map(side.to, side.at) : L.map(side.at, side.to);
  const face = { axis: side.axis, out: side.out, at: side.axis === 'x' ? z0 : x0, from: side.axis === 'x' ? x0 : z0, to: side.axis === 'x' ? x1 : z1, name: 'face' };
  const beside = L.fronts.find((other) => other.dressed === kind && other.lines.join() === lines.join() && other.faces[0].axis === face.axis && other.faces[0].out === face.out
    && Math.abs(other.faces[0].at - face.at) < 1e-6 && (Math.abs(other.faces[0].to - face.from) < 1e-6 || Math.abs(other.faces[0].from - face.to) < 1e-6));
  if (beside) {
    beside.faces[0].from = Math.min(beside.faces[0].from, face.from);
    beside.faces[0].to = Math.max(beside.faces[0].to, face.to);
  } else if (lines.length) {
    L.fronts.push({ faces: [face], tint: k.eaves.tint, lines, dressed: kind });
  }
  if (y0 < STOREY) bays(L, rng, k.ground, side, 0, STOREY, STOREY, k.tint, lit);
  for (let y = Math.max(y0, STOREY); y + STOREY <= top + 1e-6; y += STOREY) bays(L, rng, k.upper, side, y, y + STOREY, STOREY, k.tint, lit);
}

// A chimney stack: something to run round or stand on.
export function chimney(L, x, z, y0, y1) {
  L.box([x - 0.5, y0, z - 0.5], [x + 0.5, y1, z + 0.5], { ...BRICK, tint: 0.9, faces: { top: SOOT } });
  L.trimBox([x - 0.58, y1 - 0.25, z - 0.58], [x + 0.58, y1 - 0.1, z + 0.58], { ...ASHLAR, tint: 0.8 });
}

const SIDES = (x0, z0, x1, z1) => ({
  north: { axis: 'x', at: z0, from: x0, to: x1, out: -1 },
  south: { axis: 'x', at: z1, from: x0, to: x1, out: 1 },
  west: { axis: 'z', at: x0, from: z0, to: z1, out: -1 },
  east: { axis: 'z', at: x1, from: z0, to: z1, out: 1 },
});

// A building that is not entered: a mass, a roof, and a front on every open side.
//   storeys  how many; eaveOf() gives the height that makes
//   roof     'flat', or 'x' / 'z' for a ridge running along that axis
//   bare     faces left without a front (those against a neighbour)
//   jetty    faces on which a timber house's upper storeys hang out over the street; a
//            wall under a jetty cannot be run up, which is why sheds stand elsewhere
//   lit      share of windows with a light behind them
//   edge     false for a house with nothing standing at the foot of its walls
//   shops    false for a house that keeps no shop or yard gate (a cloister's range)
//   ledge    false for a house whose fronts are left flat whatever they look onto; left
//            out, relief.js gives it ledges where it stands on a wide way (see there)
// Brick and dark stone houses with a ridge have stepped gables: stairs from eave to
// ridge for anyone already on the roof.
// A house is built whole at the size the plan gives it: more bays on a longer front, the
// same doors, windows and wall thickness.
export function house(L, rng, spec) {
  const min = L.map(spec.min[0], spec.min[1]), max = L.map(spec.max[0], spec.max[1]);
  L.native(() => raise(L, rng, { ...spec, min, max }));
}

function raise(L, rng, { min: [x0, z0], max: [x1, z1], storeys, kind = 'stone', roof = 'flat', bare = [], jetty = [], lit = 0.22, stacks = true, edge = true, shops = true, ledge }) {
  const k = KINDS[kind];
  const eave = eaveOf(kind, storeys);
  const open = Object.keys(SIDES(0, 0, 0, 0)).filter((name) => !bare.includes(name));
  const hidden = Object.fromEntries(open.map((name) => [name, null]));

  // Ground storey, or the whole of a stone or brick house.
  const lowTop = k.timber ? STOREY : eave;
  L.box([x0, 0, z0], [x1, lowTop, z1], { ...k.wall, faces: { ...hidden, top: !k.timber && roof === 'flat' ? SLATE : null, bottom: null } });
  const low = SIDES(x0, z0, x1, z1);
  // A stone or brick house says which of its faces are open and where its storeys meet,
  // for relief.js. The head of the top storey is the eaves, which have their own course.
  if (!k.timber) {
    L.fronts.push({ faces: open.map((name) => ({ ...low[name], name })), tint: k.eaves.tint, ledge,
      lines: Array.from({ length: storeys - 1 }, (_, s) => (s + 1) * STOREY) });
  }
  for (const name of open) {
    bays(L, rng, k.ground, low[name], 0, STOREY, STOREY, k.tint, lit, edge, shops);
    for (let s = 1; !k.timber && s < storeys; s++) bays(L, rng, k.upper, low[name], s * STOREY, (s + 1) * STOREY, STOREY, k.tint, lit);
  }

  // Timber storeys, hung out over the street on the jettied sides.
  let [ux0, uz0, ux1, uz1] = [x0, z0, x1, z1];
  if (k.timber) {
    if (jetty.includes('west')) ux0 -= JETTY;
    if (jetty.includes('east')) ux1 += JETTY;
    if (jetty.includes('north')) uz0 -= JETTY;
    if (jetty.includes('south')) uz1 += JETTY;
    L.box([ux0, STOREY, uz0], [ux1, eave, uz1], { ...k.upperWall, faces: { ...hidden, top: roof === 'flat' ? SLATE : null, bottom: SOOT } });
    const up = SIDES(ux0, uz0, ux1, uz1);
    for (const name of open) {
      for (let s = 1; s < storeys; s++) {
        bays(L, rng, k.upper, up[name], STOREY + (s - 1) * TIMBER_STOREY, STOREY + s * TIMBER_STOREY, TIMBER_STOREY, 1, lit);
      }
    }
  }

  // Eaves: a course standing a hand's width proud along every open side.
  const top = SIDES(ux0, uz0, ux1, uz1);
  for (const name of open) {
    const side = top[name];
    const [lo, hi] = along(side.axis, side.from + 0.02, side.to - 0.02, Math.min(side.at + side.out * 0.01, side.at + side.out * 0.12), Math.max(side.at + side.out * 0.01, side.at + side.out * 0.12), eave - 0.3, eave - 0.02);
    L.trimBox(lo, hi, k.eaves);
  }

  const span = roof === 'x' ? uz1 - uz0 : ux1 - ux0;
  const ridge = roof === 'flat' ? eave : eave + (span / 2) * PITCH;
  const gableWall = k.upperWall ?? k.wall;
  if (roof !== 'flat') {
    L.gable({ x0: ux0, x1: ux1, z0: uz0, z1: uz1, y0: eave, ridge, axis: roof },
      { ...SLATE, faces: { bottom: null, east: gableWall, west: gableWall, north: gableWall, south: gableWall } });
    if (k.steps) crowSteps(L, [ux0, uz0], [ux1, uz1], eave, ridge, roof, k.wall);
    // A gable that faces a street has a loft hatch in it and a hoist beam over that.
    for (const name of roof === 'x' ? ['west', 'east'] : ['north', 'south']) {
      if (!open.includes(name) || ridge - eave < 3) continue;
      const g = top[name], mid = (g.from + g.to) / 2;
      picture(L, 'loftHatch', { axis: g.axis, at: g.at + g.out * 0.02, c: mid, y0: eave + 0.3, w: 1.1, h: 1.6, out: g.out });
      L.box(...along(g.axis, mid - 0.09, mid + 0.09, Math.min(g.at, g.at + g.out * 1.2), Math.max(g.at, g.at + g.out * 1.2), eave + 2.1, eave + 2.28), { ...PLANK, tint: 0.45 });
      L.trimBox(...along(g.axis, mid - 0.02, mid + 0.02, g.at + g.out * 1.0 - 0.02, g.at + g.out * 1.0 + 0.02, eave + 0.6, eave + 2.1), { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] });
    }
  }
  if (!stacks) return;
  // Chimneys: on the ridge of a pitched roof, at a back corner of a flat one.
  if (roof === 'x') chimney(L, ux0 + (ux1 - ux0) * (0.3 + 0.4 * Math.round(rng())), (uz0 + uz1) / 2, ridge - 0.8, ridge + 1.4);
  else if (roof === 'z') chimney(L, (ux0 + ux1) / 2, uz0 + (uz1 - uz0) * (0.3 + 0.4 * Math.round(rng())), ridge - 0.8, ridge + 1.4);
  else chimney(L, rng() < 0.5 ? ux0 + 1.4 : ux1 - 1.4, rng() < 0.5 ? uz0 + 1.4 : uz1 - 1.4, eave, eave + 1.8);
}

// A set of houses, some sharing walls. Each is [x0, z0, x1, z1, storeys, kind, roof,
// options]; a face that lies against another house of the set gets no front.
export function houses(L, rng, list) {
  const touches = (a, b, face) => {
    const overlap = (p0, p1, q0, q1) => Math.min(p1, q1) - Math.max(p0, q0) > 0.5;
    if (face === 'west') return Math.abs(a[0] - b[2]) < 0.01 && overlap(a[1], a[3], b[1], b[3]);
    if (face === 'east') return Math.abs(a[2] - b[0]) < 0.01 && overlap(a[1], a[3], b[1], b[3]);
    if (face === 'north') return Math.abs(a[1] - b[3]) < 0.01 && overlap(a[0], a[2], b[0], b[2]);
    return Math.abs(a[3] - b[1]) < 0.01 && overlap(a[0], a[2], b[0], b[2]);
  };
  for (const h of list) {
    const [x0, z0, x1, z1, storeys, kind, roof, options = {}] = h;
    const bare = [...(options.bare ?? [])];
    for (const face of ['north', 'south', 'west', 'east']) {
      if (!bare.includes(face) && list.some((other) => other !== h && touches(h, other, face))) bare.push(face);
    }
    house(L, rng, { min: [x0, z0], max: [x1, z1], storeys, kind, roof, ...options, bare });
  }
}

// Stepped gables: at each end of the ridge the wall rises above the roof in steps.
function crowSteps(L, [x0, z0], [x1, z1], eave, ridge, axis, style) {
  const T = 0.5, RISE = 0.9;
  const count = Math.ceil((ridge - eave) / RISE);
  const [a0, a1] = axis === 'x' ? [z0, z1] : [x0, x1], mid = (a0 + a1) / 2, half = (a1 - a0) / 2;
  const ends = axis === 'x' ? [[x0, x0 + T], [x1 - T, x1]] : [[z0, z0 + T], [z1 - T, z1]];
  for (let i = 0; i < count; i++) {
    const y0 = eave + i * RISE, y1 = Math.min(ridge + 0.5, y0 + RISE + 0.02);
    const w = Math.max(0.5, half * (1 - (i * RISE) / (ridge - eave)) + 0.02);
    for (const [e0, e1] of ends) {
      const lo = axis === 'x' ? [e0, y0, mid - w] : [mid - w, y0, e0], hi = axis === 'x' ? [e1, y1, mid + w] : [mid + w, y1, e1];
      // A step stands a finger's width proud of the wall under it, so its underside shows.
      L.box(lo, hi, { ...style, faces: { top: { ...ASHLAR, tint: 0.9 } } });
    }
  }
}

// An oriel: a bay window built out from an upper storey on corbels. Its top is a perch
// for anyone who can get to it; the wall under it cannot be run up.
export function oriel(L, { axis, at, c, out, y0 = 4.4, tint = 1 }) {
  L.place(axis === 'x' ? c : at, axis === 'x' ? at : c, () => {
  const w = 2.6, depth = 0.8, h = 3.2;
  const b0 = Math.min(at, at + out * depth), b1 = Math.max(at, at + out * depth);
  const face = axis === 'x' ? (out > 0 ? 'south' : 'north') : (out > 0 ? 'east' : 'west');
  L.box(...along(axis, c - w / 2, c + w / 2, b0, b1, y0, y0 + h),
    { ...ASHLAR, tint, faces: { [face]: { tex: 'stoneBay', fit: true, tint }, top: SLATE, bottom: SOOT } });
  for (const a of [c - w / 2 + 0.3, c + w / 2 - 0.3]) {
    L.trimBox(...along(axis, a - 0.15, a + 0.15, Math.min(at, at + out * 0.5), Math.max(at, at + out * 0.5), y0 - 0.5, y0), { ...ASHLAR, tint: tint * 0.9 });
  }
  });
}

