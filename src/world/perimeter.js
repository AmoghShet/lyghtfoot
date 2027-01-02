import { wall, carve, stairs, flights as longStair, slopePlanes, valley, windingStairs, span, wallLantern, brazier, crate, paving, picture, shed, ASHLAR, SLAB, SLATE, PLANK, SOOT, CANDLE_LIGHT } from './kit.js';
import { barrel, banner, sacks, bench } from './props.js';
import { BLOCK_BACK, HOUSE_BACK, GATE_TOP } from './core.js';
import { PORTER, PORTER_LINING, buildPorter } from './porter.js';
import { west as WEST, east as EAST } from './plan.js';

// The city wall, built as a wall is.
//
//   lower walk   4 m wide at the height of the gatehouse top (11 m), open to the city,
//                one circuit of the whole town; stairs in the corner towers and a flight
//                up the north wall reach it from the street
//   curtain      the wall proper, behind the walk, 22 m high
//   gallery      a roofed walk along the top of the curtain, closed to the outside:
//                the high circuit. It is reached by the wall towers, which are hollow
//                and climbed by kicking from wall to wall, and from it anything in the
//                city can be dropped onto
//   mural stairs flights inside the thickness of the curtain, from the lower walk to the
//                gallery. Each is shut at the foot by an iron gate barred from within:
//                whoever has come round by the gallery can cut the bar, and after that
//                the stair is open to anyone
// The wall stands where the plan puts the outer edge of the quarters.
export const CITY = { west: WEST.x(-76), east: EAST.x(76), north: WEST.z(-106), south: 4 };
const WALK = 4;
const CURTAIN = 4;
const UPPER = 22;          // top of the curtain: floor of the gallery
const PARAPET = 25.4;      // top of the gallery's outer wall
const EAVE = 24.8;         // the gallery roof at its inner edge
const TOWER = 10;          // corner tower footprint
const TOWER_TOP = 16;
const STAIR = 1.7;         // width of the stair inside a corner tower
export const GUARDROOM = 6.05;   // a ledge a run-up reaches only out of a slide
export const WALL_TOWER = { half: 2.5, top: 28, t: 0.8 };
const FLIGHT = { run: 16.5, landing: 2, d0: 5.3, d1: 6.7, head: 2.8 };
// Gates cut through the wall to the ground outside it, where the wall has nothing of its
// own and no house stands against it inside: each is where along its side, by the side's
// own axis, with the passage's half width and its height. The north one goes through a
// bay of the arcade and is the size of that bay's arch. The south gate is the gatehouse,
// and beyond it the one through the end of the walls round the timber street.
export const GATES = {
  north: { at: -13, half: 2.2, top: 9.6 },
  east: { at: -130, half: 2, top: 5 },
  west: { at: -10, half: 2, top: 5 },
  street: { half: 2, top: 6 },
};
export const AQUEDUCT = EAST.x(62);   // the north turret it comes in by
// Where the wall's towers and turrets stand: which side, and how far along it. Outside,
// each has a foot standing out from the wall into the moat (ring/moat.js).
export const WALL_TOWERS = [['west', WEST.z(-26)], ['east', WEST.z(-62)], ['north', WEST.x(-34)], ['north', EAST.x(34)]];
export const WALL_TURRETS = [['west', WEST.z(-86)], ['west', WEST.z(-8)], ['east', WEST.z(-90)], ['east', WEST.z(-44)], ['north', WEST.x(-62)], ['north', AQUEDUCT],
  ['south', WEST.x(-48)], ['south', EAST.x(48)]];

const WALK_STYLE = { ...ASHLAR, faces: { top: { ...SLAB, tint: 0.85 } } };
const STONE = { tex: 'ashlarHoles', tile: 4, tint: 0.78 };
const OLD_STONE = { tex: 'ashlarHoles', tile: 4, tint: 0.66 };
const CURTAIN_STYLE = { ...STONE, faces: { top: { ...PLANK, tint: 0.62 } } };
const SEAM = 15;           // the curtain was raised from here at some later date: newer, paler stone above
// What the wall shows on its outer face: the old stone, the newer, where they meet, and
// the gallery's floor and the top of its outer wall, for whatever is built against it.
export const WALL_FACE = { old: OLD_STONE, raised: STONE, seam: SEAM, gallery: UPPER, parapet: PARAPET };
const TIMBER = { ...PLANK, tint: 0.5 };
const CEILING = { tex: 'rafters', tile: 2, tint: 0.8 };

// One side of the wall in its own terms: `a` runs along it, `d` is the distance out from
// the face the city sees (0 to 4 the lower walk, 4 to 8 the curtain).
function side(axis, face, out) {
  const at = (a, d, y) => (axis === 'z' ? [face + out * d, y, a] : [a, y, face + out * d]);
  const corners = ([a0, a1], [d0, d1], [y0, y1]) => {
    const p = at(a0, d0, y0), q = at(a1, d1, y1);
    return [[Math.min(p[0], q[0]), y0, Math.min(p[2], q[2])], [Math.max(p[0], q[0]), y1, Math.max(p[2], q[2])]];
  };
  return {
    axis, face, out, at, corners,
    across: axis === 'z' ? 'x' : 'z',
    outward: `${out > 0 ? '+' : '-'}${axis === 'z' ? 'x' : 'z'}`,
    along: `+${axis}`,
    d: (d) => face + out * d,
    box: (L, a, d, y, style) => L.box(...corners(a, d, y), style),
    trim: (L, a, d, y, style) => L.trimBox(...corners(a, d, y), style),
    // A lantern on a face at distance `d` out; `look` is -1 where that face looks toward
    // the city and 1 where it looks away from it.
    lantern: (L, a, d, y, options, look = -1) => {
      const [x, , z] = at(a, d, y);
      wallLantern(L, x, y, z, axis === 'z' ? look * out : 0, axis === 'z' ? 0 : look * out, options);
    },
  };
}

// The roofed gallery along the top of a run of curtain: an outer wall with loops, posts
// along the open inner edge, a roof that falls toward the city.
// `corners` says what each end of the roof does where the wall turns a corner there:
// { reach, cut }, how far the roof is carried and the valley it is cut on (see `valley`).
function gallery(L, f, [a0, a1], posts = [a0, a1], corners = [null, null]) {
  f.box(L, [a0, a1], [7, 8], [UPPER, PARAPET], STONE);
  const [min, max] = f.corners([corners[0] ? corners[0].reach : a0 - 0.3, corners[1] ? corners[1].reach : a1 + 0.3], [3.7, 8.3], [0, 1]);
  L.solid([...slopePlanes({ min: [min[0], min[2]], max: [max[0], max[2]], low: EAVE, high: 26.2, rises: f.outward, thick: 0.3 }), ...corners.filter(Boolean).map((c) => c.cut)],
    { ...SLATE, faces: { slope: SLATE, bottom: CEILING } });
  for (let a = Math.ceil((posts[0] + 2) / 6) * 6; a < posts[1] - 2; a += 6) f.box(L, [a - 0.15, a + 0.15], [4, 4.3], [UPPER, EAVE], TIMBER);
  for (let a = Math.ceil((a0 + 4) / 12) * 12; a < a1 - 4; a += 12) {
    picture(L, 'stoneSlit', { axis: f.axis, at: f.d(6.97), c: a, y0: UPPER, w: 3.4, h: 3.4, out: -f.out, tint: 0.74 });
  }
  for (let a = Math.ceil((a0 + 10) / 36) * 36; a < a1 - 6; a += 36) f.lantern(L, a + 5, 7, UPPER + 2, { radius: 8, color: CANDLE_LIGHT });
}

// A wall tower astride the walk and the curtain. The lower walk passes through it under
// two arches; above them it is one shaft, 3.4 m by 3.2 m, up to the gallery floor, where
// the tower's upper room opens onto the gallery on both sides and, by a window, onto
// the city.
function wallTower(L, f, c) {
  const { half, top, t } = WALL_TOWER;
  const stone = { ...ASHLAR, tint: 0.9, faces: { top: null } };
  const d = (v) => f.d(v), [in0, in1] = span(d(t), d(4)), [up0, up1] = span(d(t), d(8 - t));
  wall(L, { axis: f.axis, at: d(t / 2), from: c - half, to: c + half, y0: GATE_TOP, y1: top, thick: t, style: stone,
    openings: [{ at: c, w: 1.4, y0: UPPER + 1, y1: UPPER + 3.8, arch: true }] });
  for (const e of [c - half + t / 2, c + half - t / 2]) {
    wall(L, { axis: f.across, at: e, from: in0, to: in1, y0: GATE_TOP, y1: UPPER, thick: t, style: stone,
      openings: [{ at: d(2.4), w: 2.2, y0: GATE_TOP, y1: GATE_TOP + 3.4, arch: true }] });
    wall(L, { axis: f.across, at: e, from: up0, to: up1, y0: UPPER, y1: top, thick: t, style: stone,
      openings: [{ at: d(5.5), w: 2, y0: UPPER, y1: UPPER + 3.2, arch: true }] });
  }
  f.box(L, [c - half, c + half], [8 - t, 8], [UPPER, top], stone);
  f.box(L, [c - half, c + half], [0, 8], [top, top + 0.4], { ...ASHLAR, tint: 0.9, faces: { bottom: CEILING } });
  const [min, max] = f.corners([c - half - 0.3, c + half + 0.3], [-0.3, 8.3], [0, 1]);
  L.gable({ x0: min[0], x1: max[0], z0: min[2], z1: max[2], y0: top + 0.4, ridge: top + 4, axis: f.across },
    { ...SLATE, faces: { bottom: SOOT, north: stone, south: stone, east: stone, west: stone } });
  for (const y of [15.5, 19.5]) f.lantern(L, c, t, y, { radius: 7 }, 1);
  f.lantern(L, c + 1, t, UPPER + 2.4, { radius: 8, color: CANDLE_LIGHT }, 1);
  // The watch's things in the upper room.
  const [bx, , bz] = f.at(c - 1.2, 6.5, 0);
  barrel(L, bx, bz, UPPER);
  const [sx, , sz] = f.at(c + 1.1, 7, 0);
  sacks(L, sx, sz, 0.3, UPPER);
  // Lit windows and loops on the face the city sees.
  picture(L, 'stoneSlit', { axis: f.axis, at: d(-0.02), c, y0: 15, w: 3.4, h: 3.4, out: -f.out, tint: 0.9 });
}

// A smaller tower that stands on the curtain only: a room the gallery passes through,
// with a window over the city. These set the rhythm of the wall between the big towers.
function turret(L, f, c, door = false) {
  const half = 2.2, top = 27, t = 0.6;
  const stone = { ...ASHLAR, tint: 0.86, faces: { top: null } };
  const [d0, d1] = span(f.d(4), f.d(8));
  wall(L, { axis: f.axis, at: f.d(4 + t / 2), from: c - half, to: c + half, y0: UPPER, y1: top, thick: t, style: stone,
    openings: [{ at: c, w: 1.2, y0: UPPER + 1, y1: UPPER + 3.4, arch: true }] });
  for (const e of [c - half + t / 2, c + half - t / 2]) {
    wall(L, { axis: f.across, at: e, from: d0, to: d1, y0: UPPER, y1: top, thick: t, style: stone,
      openings: [{ at: f.d(5.6), w: 1.8, y0: UPPER, y1: UPPER + 3, arch: true }] });
  }
  if (door) {
    wall(L, { axis: f.axis, at: f.d(8 - t / 2), from: c - half, to: c + half, y0: UPPER, y1: top, thick: t, style: stone,
      openings: [{ at: c, w: 1.8, y0: UPPER, y1: UPPER + 3, arch: true }] });
  } else {
    f.box(L, [c - half, c + half], [8 - t, 8], [UPPER, top], stone);
  }
  f.box(L, [c - half, c + half], [4, 8], [top, top + 0.3], { ...ASHLAR, tint: 0.86, faces: { bottom: CEILING } });
  const [mx, , mz] = f.at(c, 6, 0);
  L.pyramid([mx, mz], half + 0.25, top + 0.3, 4.2, SLATE);
}

// The lower walk where a lane runs under it: carried on deep arches, as town walls
// often were. The recesses hold whatever the watch and the neighbours keep there.
function arcade(L, f, centres) {
  // The ground stops at the wall's face; under the arches the wall lays its own floor.
  f.box(L, [centres[0] - 3, centres[centres.length - 1] + 3], [0, 1.8], [-1, 0], { ...SLAB, tint: 0.7, show: ['top'] });
  wall(L, { axis: f.axis, at: f.d(0.9), from: centres[0] - 3, to: centres[centres.length - 1] + 3, y0: 0, y1: GATE_TOP, thick: 1.8,
    style: { ...ASHLAR, tint: 0.92, faces: { top: { ...SLAB, tint: 0.85 } } },
    openings: centres.map((a) => ({ at: a, w: 4.4, y0: 0, y1: 9.6, arch: true })) });
  centres.forEach((a, i) => {
    const [x, , z] = f.at(a, 0.9, 0);
    if (gateOn(f)?.at === a) return;
    if (i % 4 === 0) {
      barrel(L, x - 1.2, z, 0);
      barrel(L, x - 0.4, z + 0.1, 0);
      crate(L, x + 1, z, 1.0, 0.3);
    } else if (i % 8 === 5) {
      // Split wood, stacked against the wall for the watch's fires.
      L.breakable('wood', () => f.box(L, [a - 1.6, a + 1.6], [0.9, 1.75], [0, 1.2], { ...PLANK, tint: 0.42, faces: { top: { ...PLANK, tint: 0.5 } } }));
    } else if (i % 4 === 1) {
      // A doorway through the wall, walled up long ago.
      picture(L, 'stoneBricked', { axis: f.axis, at: f.d(1.77), c: a, y0: 0, w: 4, h: 4, out: -f.out, tint: 0.8 });
    } else if (i % 4 === 2) {
      // The watch's hut: boards, a bench, a lantern.
      f.box(L, [a - 1.9, a + 0.3], [0.2, 1.7], [0, 2.5], { ...PLANK, tint: 0.62, faces: { top: { ...PLANK, tint: 0.45 } } });
      const [bx0, , bz0] = f.at(a + 0.7, 0.3, 0), [bx1, , bz1] = f.at(a + 1.9, 0.8, 0);
      bench(L, [Math.min(bx0, bx1), Math.min(bz0, bz1)], [Math.max(bx0, bx1), Math.max(bz0, bz1)]);
      f.lantern(L, a + 1.2, 1.8, 3, { radius: 7 });
    } else {
      sacks(L, x - 0.8, z, 0.4);
      sacks(L, x + 0.9, z, 1.1);
      banner(L, { axis: f.axis, at: f.d(1.8), c: a, top: 7, w: 1.2, out: -f.out });
    }
  });
}

// Where along side `f` a gate goes through it, if one does.
function gateOn(f) {
  return f.axis === 'x' ? (f.out < 0 ? GATES.north : undefined) : f.out > 0 ? GATES.east : GATES.west;
}

// A stretch of the wall's mass, left open where a gate goes through it: the passage, and
// the wall carried over it.
function pierced(L, f, [a0, a1], d, [y0, y1], style) {
  const g = gateOn(f);
  if (g === undefined || g.at - g.half <= a0 || g.at + g.half >= a1 || y0 >= g.top) return f.box(L, [a0, a1], d, [y0, y1], style);
  wall(L, { axis: f.axis, at: f.d((d[0] + d[1]) / 2), from: a0, to: a1, y0, y1, thick: d[1] - d[0], style,
    openings: [{ at: g.at, w: 2 * g.half, y0, y1: g.top, arch: true }] });
}

// Merlons along the open edge of the lower walk, the size and spacing of the gatehouse's:
// a metre wide, a metre apart, at every even metre. `gaps` are stretches of the edge
// with none: where a tower stands on it, and where a stair or a roof comes up to it,
// since a merlon there would put the walk out of reach of whoever climbs that way.
function battlement(L, f, [a0, a1], gaps = []) {
  for (let a = Math.ceil((a0 + 0.5) / 2) * 2; a <= a1 - 0.5; a += 2) {
    if (gaps.some(([g0, g1]) => a + 0.5 > g0 && a - 0.5 < g1)) continue;
    f.box(L, [a - 0.5, a + 0.5], [0, 0.5], [GATE_TOP, GATE_TOP + 0.8], ASHLAR);
  }
}

// A run of curtain with a stair inside its thickness: from a gated doorway on the lower
// walk at `a0`, up toward +a, to the gallery floor.
function muralStair(L, f, a0) {
  const { run, landing, d0, d1, head } = FLIGHT;
  const a1 = a0 + run, foot = a0 - landing;
  f.box(L, [foot, a1], [d1, 8], [0, UPPER], CURTAIN_STYLE);
  f.box(L, [a0, a1], [4, d0], [0, UPPER], CURTAIN_STYLE);
  f.box(L, [foot, a0], [4, d1], [0, GATE_TOP], { ...STONE, faces: { top: { ...SLAB, tint: 0.6 } } });
  f.box(L, [foot, a0], [4, d1], [GATE_TOP + head, UPPER], CURTAIN_STYLE);
  const [min, max] = f.corners([a0, a1], [d0, d1], [0, 1]);
  const flight = { min: [min[0], min[2]], max: [max[0], max[2]], rises: f.along };
  stairs(L, { ...flight, low: GATE_TOP, high: UPPER, base: 0, style: { ...ASHLAR, tint: 0.8 } });
  // The roof of the stair: everything above a line `head` over the treads, up to the
  // gallery floor. Past where that line meets the floor the stair is open to the gallery.
  const [incline, ...sides] = slopePlanes({ ...flight, low: GATE_TOP + head, high: UPPER + head, base: 0 }).slice(0, 5);
  L.solid([{ n: incline.n.map((v) => -v), d: -incline.d }, { n: [0, 1, 0], d: UPPER }, ...sides], CURTAIN_STYLE);

  // The gate on the walk, and the bar behind it.
  const [bMin, bMax] = f.corners([foot, a0], [4.7, 4.9], [GATE_TOP + 1.3, GATE_TOP + 1.6]);
  const bar = L.door(bMin, bMax, { ...PLANK, tint: 0.8 });
  const [gMin, gMax] = f.corners([foot, a0], [4.02, 4.16], [GATE_TOP, GATE_TOP + head]);
  L.gate(gMin, gMax, { tex: 'ironGate', fit: true }, bar, () => {
    // Open, its two leaves stand back against the sides of the doorway.
    for (const [a, turn] of [[foot + 0.04, 1], [a0 - 0.04, -1]]) {
      const p = (dd, y) => f.at(a, dd, y);
      const corners = turn * f.out > 0 ? [p(4.1, GATE_TOP), p(5.1, GATE_TOP), p(5.1, GATE_TOP + head), p(4.1, GATE_TOP + head)]
        : [p(5.1, GATE_TOP), p(4.1, GATE_TOP), p(4.1, GATE_TOP + head), p(5.1, GATE_TOP + head)];
      L.quad('ironGate', ...corners, undefined, 0.8);
    }
  });
  f.lantern(L, a0 + 1, d1, GATE_TOP + 2.2, { radius: 6, color: CANDLE_LIGHT });
  f.lantern(L, a0 + 9, d1, GATE_TOP + 8.2, { radius: 6, color: CANDLE_LIGHT });
}

// Where the south curtain's gallery meets the gallery of the walls round the timber
// street: [the corner where both roofs' eaves are, the corner where both are highest].
// The two roofs fall toward different sides here, so they meet in a hip: each is cut on
// the same line as a valley would be, but keeps the other side of it.
const ELBOW = {
  west: [[-HOUSE_BACK - 0.7, CITY.south + 3.7], [-BLOCK_BACK - 0.3, CITY.south + 8.3]],
  east: [[HOUSE_BACK + 0.7, CITY.south + 3.7], [BLOCK_BACK + 0.3, CITY.south + 8.3]],
};

// The walls round the timber street, outside the gate: city wall like the rest, 5 m
// thick behind the houses and 4 m across the street's end, with the same gallery along
// the top. Their galleries join the south curtain's at either side of the gatehouse,
// which makes the high circuit whole.
function barbican(L) {
  const z0 = CITY.south + 4, z1 = 34, end = 30;
  const sides = [[side('z', -HOUSE_BACK + 3, -1), -1], [side('z', HOUSE_BACK - 3, 1), 1]];
  const across = side('x', end - 4, 1);
  // `seen` is the stretch of the face that shows: its courses stop where it does.
  const face = (f, a, d0, seen = a, gate = false) => {
    if (gate) {
      const g = GATES.street;
      wall(L, { axis: f.axis, at: f.d((d0 + 8) / 2), from: a[0], to: a[1], y0: 0, y1: SEAM, thick: 8 - d0, style: OLD_STONE,
        openings: [{ at: 0, w: 2 * g.half, y0: 0, y1: g.top, arch: true }] });
      f.box(L, [-g.half, g.half], [d0, 8], [-1, 0], { ...SLAB, tint: 0.7, show: ['top'] });
      L.ways.push({ from: [0, end - 3], to: [0, z1 + 3] });
    } else {
      f.box(L, a, [d0, 8], [0, SEAM], OLD_STONE);
    }
    f.box(L, a, [d0, 8], [SEAM, UPPER], CURTAIN_STYLE);
    f.trim(L, seen, [d0 - 0.1, d0], [SEAM - 0.12, SEAM + 0.12], { ...ASHLAR, tint: 0.95 });
    f.trim(L, seen, [d0 - 0.12, d0], [UPPER - 0.9, UPPER - 0.5], { ...ASHLAR, tint: 0.95 });
  };
  for (const [f, sx] of sides) {
    face(f, [z0, z1], 3, [z0, end]);
    for (const a of [15, 25]) picture(L, 'stoneSlit', { axis: 'z', at: f.d(2.97), c: a, y0: 15, w: 3.4, h: 3.4, out: -f.out, tint: 0.74 });
    const elbow = sx < 0 ? ELBOW.west : ELBOW.east;
    const corner = [[sx * (HOUSE_BACK + 0.7), end - 0.3], [sx * (BLOCK_BACK + 0.3), z1 + 0.3]];
    gallery(L, f, [z0 + 3, z1 - 1], [z0 + 4, end], [{ reach: elbow[0][1], cut: valley('z', ...elbow) }, { reach: corner[1][1], cut: valley('x', ...corner) }]);
  }
  face(across, [-HOUSE_BACK, HOUSE_BACK], 4, undefined, true);
  gallery(L, across, [-BLOCK_BACK, BLOCK_BACK], [-HOUSE_BACK + 1, HOUSE_BACK - 1], [-1, 1].map((sx) => {
    const corner = [[sx * (HOUSE_BACK + 0.7), end - 0.3], [sx * (BLOCK_BACK + 0.3), z1 + 0.3]];
    return { reach: corner[1][0], cut: valley('z', ...corner) };
  }));
}

export function buildPerimeter(L) {
  const { west, east, north, south } = CITY;
  const W = side('z', west, -1), E = side('z', east, 1), N = side('x', north, -1), S = side('x', south, 1);
  // Towers, turrets and stairs stand where the plan puts the streets they answer to.
  const wz = WEST.z, wx = WEST.x, ex = EAST.x, on = { west: W, east: E, north: N, south: S };
  const towers = WALL_TOWERS.map(([name, a]) => [on[name], a]);
  const turrets = WALL_TURRETS.map(([name, a]) => [on[name], a]);
  // Arches under the lower walk, 6 m apart, from beside the middle out toward each corner tower.
  const bays = (first, limit) => {
    const centres = [];
    for (let a = first; Math.abs(a) <= limit; a += Math.sign(first) * 6) centres.push(a);
    return centres.sort((p, q) => p - q);
  };
  const reach = east - 15;
  const arcades = [[N, bays(-13, reach)], [N, bays(13, reach)], [S, bays(-19, reach)], [S, bays(19, reach)]];
  const flights = [[W, wz(-60)], [E, wz(-28)]];
  const runs = [
    [W, [north - 8, south + 4], [north, south]], [E, [north - 8, south + 4], [north, south]],
    [N, [west - 4, east + 4], [west - 4, east + 4]],
    [S, [west - 8, -BLOCK_BACK], [west - 4, -BLOCK_BACK]], [S, [BLOCK_BACK, east + 8], [BLOCK_BACK, east + 4]],
  ];

  // A stretch of the walk's mass, from `d0` out from its face to the curtain. The south
  // walk west of the gatehouse has the porter's passage through it (porter.js), with a
  // door from it at the back of the watch's recess.
  const mass = (f, [a0, a1], d0, style) => {
    if (f !== S || a1 <= PORTER.x0 || a0 >= 0) return pierced(L, f, [a0, a1], [d0, WALK], [0, GATE_TOP], style);
    const lined = (face) => ({ ...style, faces: { ...style.faces, [face]: PORTER_LINING.wall } });
    if (a0 < PORTER.x0) L.box([a0, 0, south + d0], [PORTER.x0, GATE_TOP, south + WALK], lined('east'));
    const from = Math.max(a0, PORTER.x0), north = south + d0;
    if (PORTER.niche > from && PORTER.niche < a1) {
      wall(L, { axis: 'x', at: (north + PORTER.z0) / 2, from, to: a1, y0: 0, y1: GATE_TOP, thick: PORTER.z0 - north, style: lined('south'),
        openings: [{ at: PORTER.niche, w: 1.2, y0: 0, y1: 2.4, door: true }] });
    } else {
      L.box([from, 0, north], [a1, GATE_TOP, PORTER.z0], lined('south'));
    }
    carve(L, [from, 0, PORTER.z0], [a1, GATE_TOP, south + WALK], { min: [from, 0, PORTER.z0], max: [a1, PORTER.top, PORTER.z1] }, style, PORTER_LINING);
  };
  for (const [f, curtain, walk] of runs) {
    // The lower walk: solid, except where it stands on arches over a lane.
    const arched = arcades.filter(([g, centres]) => g === f && centres[0] > walk[0] && centres[0] < walk[1])
      .map(([, centres]) => [centres[0] - 3, centres[centres.length - 1] + 3]);
    let solid = walk[0];
    for (const [r0, r1] of arched) {
      mass(f, [solid, r0], 0, WALK_STYLE);
      mass(f, [r0, r1], 1.8, { ...WALK_STYLE, tint: 0.8 });
      solid = r1;
    }
    mass(f, [solid, walk[1]], 0, WALK_STYLE);
    // The curtain, in stretches between the mural stairs; the gallery, between the towers.
    const stairsHere = flights.filter(([g]) => g === f).map(([, a0]) => [a0 - FLIGHT.landing, a0 + FLIGHT.run]).sort((p, q) => p[0] - q[0]);
    let from = curtain[0];
    for (const [s0, s1] of [...stairsHere, [curtain[1], curtain[1]]]) {
      pierced(L, f, [from, s0], [WALK, WALK + CURTAIN], [0, SEAM], OLD_STONE);
      f.box(L, [from, s0], [WALK, WALK + CURTAIN], [SEAM, UPPER], CURTAIN_STYLE);
      f.trim(L, [Math.max(from, walk[0]), Math.min(s0, walk[1])], [3.9, 4], [SEAM - 0.12, SEAM + 0.12], { ...ASHLAR, tint: 0.95 });
      from = s1;
    }
    const here = ([g, c]) => g === f && c > curtain[0] && c < curtain[1];
    const towersHere = [
      ...towers.filter(here).map(([, c]) => [c, WALL_TOWER.half]),
      ...turrets.filter(here).map(([, c]) => [c, 2.2]),
    ].sort((p, q) => p[0] - q[0]);
    // Where the wall turns a corner the roofs of the two runs meet in a valley.
    const corner = (sx, sz) => {
      const X = sx > 0 ? east : west, Z = sz > 0 ? south : north;
      const inner = [X + sx * 3.7, Z + sz * 3.7], outer = [X + sx * 8.3, Z + sz * 8.3];
      return f.axis === 'x' ? { reach: outer[0], cut: valley('z', inner, outer) } : { reach: outer[1], cut: valley('x', inner, outer) };
    };
    // The south curtain ends at the walls round the timber street, and its gallery
    // turns the corner into theirs: there the two roofs meet in a hip (see below).
    const westOfGate = f === S && curtain[0] < 0, eastOfGate = f === S && curtain[0] > 0;
    const [first, last] = f === W ? [corner(-1, -1), corner(-1, 1)] : f === E ? [corner(1, -1), corner(1, 1)]
      : f === N ? [corner(-1, -1), corner(1, -1)]
        : westOfGate ? [corner(-1, 1), { reach: ELBOW.west[0][0], cut: valley('x', ...ELBOW.west) }]
          : [{ reach: ELBOW.east[0][0], cut: valley('x', ...ELBOW.east) }, corner(1, 1)];
    from = curtain[0];
    const firstPost = eastOfGate ? HOUSE_BACK + 1 : Math.max(from, walk[0]);
    for (const [c, half] of towersHere) {
      gallery(L, f, [from, c - half], [from === curtain[0] ? firstPost : from, c - half], [from === curtain[0] ? first : null, null]);
      from = c + half;
    }
    gallery(L, f, [from, curtain[1]], [from === curtain[0] ? firstPost : from, westOfGate ? -HOUSE_BACK - 1 : Math.min(curtain[1], walk[1])], [from === curtain[0] ? first : null, last]);
    // A course under the gallery, and loops in the curtain's face.
    f.trim(L, [walk[0], walk[1]], [3.88, 4], [UPPER - 0.9, UPPER - 0.5], { ...ASHLAR, tint: 0.95 });
    for (let a = Math.ceil((walk[0] + 6) / 16) * 16; a < walk[1] - 6; a += 16) {
      if (towersHere.some(([c]) => Math.abs(c - a) < 5) || stairsHere.some(([s0]) => a > s0 - 2 && a < s0 + 4)) continue;
      picture(L, 'stoneSlit', { axis: f.axis, at: f.d(3.97), c: a, y0: 15, w: 3.4, h: 3.4, out: -f.out, tint: 0.74 });
    }
  }
  // The parapet: on every side, from corner tower to corner tower. The gatehouse has
  // its own, in the same rhythm.
  const HEAD = [7.9, 10.4];   // where the north flight comes up
  const towerGaps = (f) => towers.filter(([g]) => g === f).map(([, c]) => [c - WALL_TOWER.half, c + WALL_TOWER.half]);
  battlement(L, W, [north + TOWER, south - TOWER], towerGaps(W));
  battlement(L, E, [north + TOWER, south - TOWER], towerGaps(E));
  battlement(L, N, [west + TOWER, east - TOWER], [...towerGaps(N), HEAD]);
  battlement(L, S, [west + TOWER, -BLOCK_BACK], [...towerGaps(S), [-16.4, -BLOCK_BACK]]);   // the guardroom's roof
  battlement(L, S, [BLOCK_BACK, east - TOWER], towerGaps(S));
  buildPorter(L);
  barbican(L);
  for (const [f, c] of towers) wallTower(L, f, c);
  for (const [f, c] of turrets) turret(L, f, c, f === N && c === AQUEDUCT);
  // The floor of each gate's passage, and the way through it from the town to the bridge.
  for (const f of [N, E, W]) {
    const g = gateOn(f), inside = f === N ? 1.8 : 0;
    // The last metre of the passage is the top of the wall's own footing in the moat.
    f.box(L, [g.at - g.half, g.at + g.half], [inside, WALK + CURTAIN - 1], [-1, 0], { ...SLAB, tint: 0.7, show: ['top'] });
    const [x0, , z0] = f.at(g.at, -3, 0), [x1, , z1] = f.at(g.at, WALK + CURTAIN + 3, 0);
    L.ways.push({ from: [x0, z0], to: [x1, z1] });
  }
  for (const [f, centres] of arcades) arcade(L, f, centres);
  for (const [f, a0] of flights) muralStair(L, f, a0);
  // The gallery's outer wall carried round the corners.
  for (const x of [[west - 8, west - 4], [east + 4, east + 8]]) {
    L.box([x[0], UPPER, north - 8], [x[1], PARAPET, north - 7], STONE);
  }
  L.box([west - 8, UPPER, south + 4], [west - 7, PARAPET, south + 8], STONE);
  L.box([east + 7, UPPER, south + 4], [east + 8, PARAPET, south + 8], STONE);

  // The hoist: a timber stage run out from the north gallery over the lower walk, where
  // stores are swung up from the lane. It points at the cathedral's north end.
  N.box(L, [1.8, 4.2], [-2.4, 4], [UPPER - 0.3, UPPER], { ...TIMBER, faces: { top: { ...PLANK, tint: 0.7 }, bottom: CEILING } });
  for (const a of [1.9, 4.1]) N.trim(L, [a - 0.08, a + 0.08], [-2.3, -2.14], [UPPER, UPPER + 2.6], TIMBER);
  N.trim(L, [1.9, 4.1], [-2.3, -2.14], [UPPER + 2.44, UPPER + 2.6], TIMBER);
  N.trim(L, [2.97, 3.03], [-2.25, -2.19], [GATE_TOP + 2, UPPER + 2.44], { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] });
  crate(L, 3, north + 2.2, 0.9, 0.3, GATE_TOP + 1.1);

  // An open flight up the north wall from the lane behind the cathedral.
  // Three flights with a landing between each, and a parapet down the open side.
  longStair(L, { min: [-8.9, north], max: [9.9, north + 2], low: 0, high: GATE_TOP, rises: '+x', count: 3, landing: 1.4, base: 0, style: { ...ASHLAR, tint: 0.92 }, open: ['south'] });

  // The guardroom in the corner where the south lane ends against the gatehouse: 6.05 m
  // to its roof, which a run-up reaches only out of a slide; the shed beside it is the slow way.
  // From its roof the lower walk is one more run-up.
  L.box([-16.4, 0, 0.6], [-BLOCK_BACK, GUARDROOM, south], { ...ASHLAR, tint: 0.95, faces: { top: { ...SLAB, tint: 0.7 } } });
  picture(L, 'stoneGate', { axis: 'z', at: -16.42, c: 2.3, y0: 0, w: 3.2, h: 4, out: -1, tint: 0.95 });
  L.trimBox([-16.52, GUARDROOM - 0.3, 0.6], [-16.41, GUARDROOM - 0.02, south], { ...ASHLAR, tint: 1.12 });
  shed(L, [-16.4, -2.2], [-BLOCK_BACK, 0.6]);
  // A firing step along the wall: from it the walk is within a standing run-up.
  L.box([-16.4, GUARDROOM, south - 0.6], [-BLOCK_BACK, GUARDROOM + 0.3, south], { ...ASHLAR, tint: 0.9, faces: { top: { ...SLAB, tint: 0.75 } } });
  brazier(L, -14.6, 2.2, GUARDROOM);

  // The watch's fires along the lower walk, and their stores.
  for (const z of [-22, -52, -82]) {
    brazier(L, west - 3.5, wz(z + 8), GATE_TOP);
    brazier(L, east + 3.5, wz(z + 14), GATE_TOP);
  }
  for (const x of [wx(-56), wx(-16), ex(16), ex(56)]) brazier(L, x, north - 3.5, GATE_TOP);
  crate(L, west - 3.3, wz(-36), 1.0, 0.2, GATE_TOP);
  barrel(L, west - 3.4, wz(-36) - 1.4, GATE_TOP);
  crate(L, east + 3.3, wz(-50), 1.0, 0.4, GATE_TOP);
  barrel(L, 24, north - 3.4, GATE_TOP);
  barrel(L, 24.9, north - 3.3, GATE_TOP);
  crate(L, -24, north - 3.3, 1.0, 0.1, GATE_TOP);

  // Corner towers: hollow, with stairs winding from the street up to the lower walk.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const [x0, x1] = span(sx > 0 ? east : west, (sx > 0 ? east : west) - sx * TOWER);
      const [z0, z1] = sz > 0 ? [south - TOWER, south] : [north, north + TOWER];
      const t = 0.6;
      const inX = sx > 0 ? x0 + t / 2 : x1 - t / 2;      // the wall facing into the city, running along z
      const inZ = sz > 0 ? z0 + t / 2 : z1 - t / 2;      // the wall facing into the city, running along x
      const xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
      const stone = { ...ASHLAR, faces: { top: null } };
      wall(L, { axis: 'z', at: inX, from: z0, to: z1, y0: 0, y1: TOWER_TOP, thick: t, style: stone,
        openings: [{ at: zc, w: 1.8, y0: 0, y1: 3.4, arch: true }] });
      wall(L, { axis: 'x', at: inZ, from: x0, to: x1, y0: 0, y1: TOWER_TOP, thick: t, style: stone,
        openings: [{ at: xc, w: 1.8, y0: 0, y1: 3.4, arch: true }] });
      // The walls that back onto the walks, each with a doorway at the top of the stair,
      // which ends in the corner where the two walks meet.
      const outX = sx > 0 ? x1 - t / 2 : x0 + t / 2, outZ = sz > 0 ? z1 - t / 2 : z0 + t / 2;
      const landX = sx > 0 ? x1 - t - STAIR / 2 : x0 + t + STAIR / 2, landZ = sz > 0 ? z1 - t - STAIR / 2 : z0 + t + STAIR / 2;
      wall(L, { axis: 'z', at: outX, from: z0, to: z1, y0: 0, y1: TOWER_TOP, thick: t, style: stone,
        openings: [{ at: landZ, w: STAIR - 0.1, y0: GATE_TOP, y1: GATE_TOP + 2.6, arch: true }] });
      wall(L, { axis: 'x', at: outZ, from: x0, to: x1, y0: 0, y1: TOWER_TOP, thick: t, style: stone,
        openings: [{ at: landX, w: STAIR - 0.1, y0: GATE_TOP, y1: GATE_TOP + 2.6, arch: true }] });
      L.box([x0, TOWER_TOP - 0.4, z0], [x1, TOWER_TOP, z1], { ...ASHLAR, faces: { bottom: SOOT, top: null } });
      L.pyramid([xc, zc], TOWER / 2 + 0.3, TOWER_TOP, 7, SLATE);
      paving(L, 'slab', [x0 + t, z0 + t], [x1 - t, z1 - t], 3, 0.7);
      const start = sz > 0 ? (sx < 0 ? 0 : 1) : (sx > 0 ? 2 : 3);
      windingStairs(L, { min: [x0 + t, z0 + t], max: [x1 - t, z1 - t], y0: 0, y1: GATE_TOP, width: STAIR, rise: GATE_TOP / 4, start, style: { ...ASHLAR, tint: 0.9 } });
      wallLantern(L, xc, 3, sz > 0 ? z1 - t : z0 + t, 0, -sz, { radius: 9 });
      wallLantern(L, sx > 0 ? x1 - t : x0 + t, 8.5, zc, -sx, 0, { radius: 9 });
    }
  }
}
