import { wall, slab, stairs, slopePlanes, ramp, windingStairs, scaffold, shed, octagon, octagonPlanes, post, brace, prop, paving, picture, lay, lampPost, wallLantern, candles, crate, along,
  ASHLAR, SLATE, PLANK, SLAB, SOOT, IRONWORK, CANDLE_LIGHT, EMBER_LIGHT, FLAME_HALO } from '../kit.js';
import { houses, front, chimney, oriel } from '../houses.js';
import { table, bench, barrel, sacks, cart, well, deadTree, bookcase, banner, clothesline, DARK_BOARD } from '../props.js';
import { mulberry32 } from '../../rng.js';

// The north side of the ring: the Lodge, after the masons' lodge. Stone and dark stone,
// and the works that were never finished.
//
//   z:  outer wall -215 | outer row -215..-200.2 | back street -199..-193
//       | inner row -191.8..-176.2 | ring street -175..-167 (not built on from here)
//   x:  hospital -168..-70 | houses -66..-22 | castle way -21..-5 | houses -4..16
//       | masons' yard 16..73 | aqueduct 74..84 | houses 85..134 | granary 134..168
//
// Every front stands SET back from the edge of its street, so that what is kept at the
// foot of a wall (counters, steps, casks) is on the house's own ground and the street is
// clear from edge to edge.
const WALL = -215, RING = -175, SET = 1.2;
const BACK = { n: -199, s: -193 };
const A = { n: BACK.s + SET, s: RING - SET };      // the inner row
const B = { n: WALL, s: BACK.n - SET };            // the outer row, its back against the wall
export const WAY = { x0: -21, x1: -5 };            // the castle way: another's, kept clear
export const DUCT = { x0: 74, x1: 84 };            // the aqueduct: another's, kept clear
const PITCH = 0.95;

// The hospital's halls have the same section: walls 8 m to a stone gutter, a roof of
// PITCH standing on the inside of the walls.
export const HALL = { x0: -124, x1: -70, z0: WALL, z1: -201, eave: 8, t: 0.8, bay: 6, beams: 6.4, gallery: 4 };
export const CHAPEL = { x0: -160, x1: -128, z0: WALL, z1: -201, eave: 8, t: 0.8 };
// The hall's two slopes stop at a ridge piece this wide, flat on top: a line to run.
const RIDGE = 0.3;
const SPAN = (HALL.z1 - HALL.z0) / 2 - HALL.t;
HALL.ridge = HALL.eave + (SPAN - RIDGE / 2) * PITCH;
CHAPEL.ridge = CHAPEL.eave + SPAN * PITCH;
export const TOWER = { x0: -160, x1: -152, z0: CHAPEL.z1 - CHAPEL.t, z1: CHAPEL.z1 - CHAPEL.t + 8, t: 0.8, stair: 1.5, rise: 2.5, belfry: 20, top: 26 };
export const ALMS = [{ x0: -124, x1: -99 }, { x0: -95, x1: -70 }].map((r) => ({ ...r, z0: A.s - 8, z1: A.s, eave: 8, ridge: 8 + 4 * PITCH }));
export const YARD = { x0: 16, x1: 73 };
export const LODGE = { x0: 18, x1: 36, z0: WALL, z1: -208.6, low: 3.2, high: 4.8 };
export const SCAFFOLD = { from: 38, bay: 5, depth: 3, stages: [3.2, 6.4, 9.6, 12.8, 16, 12.8, 9.6] };
export const TRACING = { x0: 16, x1: 25, z0: A.n, z1: -182, floor: 4, eave: 8, t: 0.6 };
export const SHELL = { x0: 6, x1: 16, z0: A.n, z1: A.s, t: 0.8, first: 4 };
export const KILN = { x: 64, z: -182, r: 3.2, top: 5.2 };
export const PIT = { x0: 40, x1: 47, z0: -189.4, z1: -186, h: 0.9 };
export const STACK_LINE = { z0: -183.2, z1: -180.8, h: 2.25, first: 27.8, step: 7.4, count: 5, w: 2.4 };
export const GRANARY = { x0: 134, x1: 168, z0: WALL, z1: -201.4, eave: 16, ridge: 22 };
// Where a buttress stands on the granary's front, and how it steps back: [top, depth].
GRANARY.buttresses = [1, 2, 3, 4].map((i) => GRANARY.x0 + (i * (GRANARY.x1 - GRANARY.x0)) / 5);
GRANARY.steps = [[3.6, 2.4], [7.2, 1.8], [10.8, 1.2], [14.4, 0.6]];

// The places on this side that are indoors, for whoever gives each part of the city its
// air (index.js): the hall to its ridge, the chapel, the tower, the drawing floor.
export const NORTH_ZONES = [
  { min: [HALL.x0, -1, HALL.z0], max: [HALL.x1, HALL.ridge, HALL.z1], name: 'hall' },
  { min: [CHAPEL.x0, -1, CHAPEL.z0], max: [CHAPEL.x1, CHAPEL.eave, CHAPEL.z1], name: 'hall' },
  { min: [TOWER.x0, -1, TOWER.z0], max: [TOWER.x1, TOWER.top, TOWER.z1], name: 'hall' },
  { min: [TRACING.x0, TRACING.floor, TRACING.z0], max: [TRACING.x1, TRACING.eave, TRACING.z1], name: 'hall' },
];

const STONE_IN = { ...ASHLAR, tint: 0.85 };
const TIMBER = { ...PLANK, tint: 0.5 };
const CEILING = { tex: 'rafters', tile: 2, tint: 0.7 };
const FLAGS = { ...SLAB, tint: 0.9 };
const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };
const DUST = [0.8, 0.78, 0.7];
const GRASS = 0.9;
const lancet = (at) => ({ at, w: 1.4, y0: 1.2, y1: 4.4, arch: true });

// A buttress against a face: it stands out by stages, each set back on the one below,
// and the top of each is a step.
function buttress(L, axis, c, at, out, stages, width = 1.2) {
  let y = 0;
  for (const [top, depth] of stages) {
    const b0 = Math.min(at, at + out * depth), b1 = Math.max(at, at + out * depth);
    L.box(...along(axis, c - width / 2, c + width / 2, b0, b1, y, top), { ...ASHLAR, tint: 1.04, faces: { top: FLAGS, bottom: null } });
    y = top;
  }
}

// The flank of a house on a lane too narrow for ledges: windows as on any front, and
// nothing at its foot. The lane is climbed by kicking from one flank to the other.
function flank(L, rng, kind, axis, at, out, from, to, top) {
  front(L, rng, kind, { axis, at: at + out * 0.02, from, to, out }, top, 0, 0.18, false);
}

// A line of flags down the middle of a way, for the water there once was.
function kennel(L, [x0, z0], [x1, z1]) {
  paving(L, 'slab', [x0, z0], [x1, z1], 3, 0.6, 0.024);
}

// Cut stone as it was left: blocks in courses on timber bearers.
function stoneStack(L, [x0, z0], [x1, z1], h, y = 0) {
  L.box([x0, y, z0], [x1, y + h, z1], { tex: 'ashlar', tile: 2.4, tint: 1.12, faces: { top: { ...SLAB, tint: 1.05 }, bottom: null } });
}

// A room built over the mouth of a lane, from one house to the next, level with the
// lower roof: the street's front is unbroken and the two roofs are one. It is carried as
// such a room is, on a beam across each mouth with joists between, all of it over the
// head of anyone running through.
function pend(L, x0, x1, z0, z1, stone) {
  const mid = (x0 + x1) / 2, beam = { ...PLANK, tint: 0.4 }, corbel = { ...ASHLAR, tint: 1.05 };
  L.box([x0, 4, z0], [x1, 8, z1], { ...stone, faces: { bottom: SOOT, top: SLATE } });
  picture(L, 'stoneBay', { axis: 'x', at: z1 + 0.02, c: mid, y0: 4, w: 4, h: 4, out: 1, tint: stone.tint ?? 1 });
  picture(L, 'stoneSlit', { axis: 'x', at: z0 - 0.02, c: mid, y0: 4, w: 4, h: 4, out: -1, tint: stone.tint ?? 1 });
  for (const [za, zb] of [[z0, z0 + 0.24], [z1 - 0.24, z1]]) {
    L.box([x0, 3.68, za], [x1, 4, zb], beam);
    for (const [xa, xb] of [[x0, x0 + 0.22], [x1 - 0.22, x1]]) L.trimBox([xa, 3.4, za - 0.03], [xb, 3.68, zb + 0.03], corbel);
  }
  for (let i = 1; i < 4; i++) L.trimBox([x0 + i - 0.08, 3.8, z0 + 0.24], [x0 + i + 0.08, 4, z1 - 0.24], { ...PLANK, tint: 0.5 });
  L.ways.push({ from: [mid, z1 + 1.1], to: [mid, z0 - 2.6] });
}

function rows(L, rng) {
  houses(L, rng, [
    // Inner row, west of the castle way. (Fronts do not line up: each stands a little
    // behind or level with its neighbour.)
    [-66, A.n, -52, A.s, 3, 'dark', 'flat', { bare: ['west'] }],
    [-52, A.n + 0.3, -42, A.s - 0.3, 2, 'stone', 'flat', { bare: ['east'] }],
    [-38, A.n, WAY.x0 - SET, A.s, 2, 'stone', 'z', { bare: ['west'] }],
    // Outer row, west of the castle way. The last stands beside the ramp to the gate,
    // its eaves toward it: from the upper half of the ramp its roof is a run-up away.
    [-66, B.n, -54, B.s, 2, 'stone', 'flat', { bare: ['north', 'west'] }],
    [-54, B.n, -36, B.s - 0.3, 3, 'dark', 'flat', { bare: ['north'] }],
    [-36, B.n, WAY.x0 - SET, B.s, 2, 'dark', 'z', { bare: ['north'] }],
    // East of the castle way, as far as the masons' yard. The house by the yard was
    // never finished (see unfinished()), and its neighbour's flank is a party wall.
    [WAY.x1 + SET, A.n, SHELL.x0, A.s, 3, 'stone', 'flat', { bare: ['east'] }],
    [WAY.x1 + SET, B.n, 10, B.s, 2, 'dark', 'z', { bare: ['north'] }],
    [10, B.n, YARD.x0, B.s - 0.3, 3, 'stone', 'flat', { bare: ['north', 'east'] }],
    // East of the aqueduct. Nothing beside it stands higher than three storeys: the
    // channel is 22 m up, and is not to be had from a roof.
    [DUCT.x1 + SET, A.n, 98, A.s, 2, 'stone', 'flat'],
    [98, A.n + 0.3, 110, A.s - 0.3, 3, 'dark', 'flat', { bare: ['east'] }],
    [114, A.n, 128, A.s, 2, 'stone', 'z', { bare: ['west'] }],
    [128, A.n + 0.2, 146 - SET, A.s - 0.2, 3, 'stone', 'flat'],
    [DUCT.x1 + SET, B.n, 98, B.s, 3, 'dark', 'flat', { bare: ['north'], stacks: false }],
    [98, B.n, 110, B.s - 0.3, 2, 'stone', 'flat', { bare: ['north', 'east'] }],
    [114, B.n, 124, B.s, 2, 'stone', 'flat', { bare: ['north', 'west'] }],
    [124, B.n, GRANARY.x0, B.s - 0.2, 3, 'dark', 'flat', { bare: ['north', 'east'] }],
    // Beside the granary, across its forecourt, with their backs to the east wall.
    [152 + SET, A.n, 168, -184, 2, 'dark', 'x', { bare: ['east'] }],
    [152 + SET, -184, 168, A.s, 3, 'stone', 'flat', { bare: ['east'] }],
  ]);
  // The lanes between them, 4 m wide: flat flanks, a line of flags.
  flank(L, rng, 'dark', 'z', -66, -1, A.n, A.s, 12);
  flank(L, rng, 'stone', 'z', -66, -1, B.n, B.s, 8);
  flank(L, rng, 'stone', 'z', -42, 1, A.n + 0.3, A.s - 0.3, 8);
  flank(L, rng, 'stone', 'z', -38, -1, A.n, A.s, 8);
  flank(L, rng, 'dark', 'z', 110, 1, A.n + 0.3, A.s - 0.3, 12);
  flank(L, rng, 'stone', 'z', 114, -1, A.n, A.s, 8);
  flank(L, rng, 'stone', 'z', 110, 1, B.n, B.s - 0.3, 8);
  flank(L, rng, 'stone', 'z', 114, -1, B.n, B.s, 8);
  // (The last house before the masons' yard keeps no shop toward it.)
  flank(L, rng, 'stone', 'z', YARD.x0, 1, B.n, B.s - 0.3, 12);
  // The two lanes through the inner row have a room over their mouths on the ring street.
  pend(L, -42, -38, A.s - 0.3 - 2.4, A.s - 0.3, ASHLAR);
  pend(L, 110, 114, A.s - 0.3 - 2.4, A.s - 0.3, { ...ASHLAR, tint: 0.82 });
  // The house beside the aqueduct has its chimney at its street corner, not at the back:
  // along the town wall its roof is the start of a run across to the scaffold.
  chimney(L, 98 - 1.4, B.s - 1.4, 12, 13.8);
  // A bay window built out over the ring street from the middle of each three-storey
  // stone house on it: a perch under the roof for whoever gets onto it.
  for (const [x0, x1, at] of [[WAY.x1 + SET, SHELL.x0, A.s], [128, 146 - SET, A.s - 0.2], [152 + SET, 168, A.s]]) oriel(L, { axis: 'x', at, c: (x0 + x1) / 2, out: 1 });
  // Washing across them, tied to the walls that are there.
  for (const [x, z] of [[-68, -180.5], [-68, -207], [-40, -186], [112, -186], [112, -207]]) clothesline(L, [x, z], 'x', 6.4);
  // What gets left in a lane: casks and a crate or two, against a wall, out of the middle.
  barrel(L, -66.45, -187, 0);
  barrel(L, -66.5, -187.8, 0);
  crate(L, -41.3, -189.6, 1, 0.2);
  crate(L, 110.75, -189.4, 1, 0.4);
  barrel(L, 113.5, -205, 0);
  kennel(L, [-68.4, WALL + 2.4], [-67.6, RING]);
  kennel(L, [-40.4, BACK.s], [-39.6, RING]);
  kennel(L, [111.6, WALL + 2.4], [112.4, RING]);
  // A lean-to against the town wall closes each lane that ends there: the first step up.
  shed(L, [-70, WALL], [-66, WALL + 2.4]);
  shed(L, [110, WALL], [114, WALL + 2.4]);
  // The back street's own kennel, from the hospital to the granary, broken where the
  // castle way crosses it.
  kennel(L, [-146, -196.4], [WAY.x0, -195.6]);
  kennel(L, [WAY.x1, -196.4], [146, -195.6]);
}

// The hall's roof: two slopes standing on the inside of the walls, whose tops are left
// as gutters, a ridge piece between them, and a gable wall at each end carried up under
// them.
function openRoof(L, { x0, x1, z0, z1, eave, t, ridge }) {
  const zr = (z0 + z1) / 2, span = zr - z0 - t, drop = 0.35 * Math.hypot(1, PITCH), peak = eave + span * PITCH;
  // The slopes stop a finger short of the gable walls' faces, so the two are not one plane.
  L.solid(slopePlanes({ min: [x0 + 0.02, zr + RIDGE / 2], max: [x1 - 0.02, z1 - t], low: eave, high: ridge, rises: '-z', thick: 0.35 }), SLATE);
  L.solid(slopePlanes({ min: [x0 + 0.02, z0 + t], max: [x1 - 0.02, zr - RIDGE / 2], low: eave, high: ridge, rises: '+z', thick: 0.35 }), SLATE);
  L.box([x0 + 0.02, ridge - 0.6, zr - RIDGE / 2], [x1 - 0.02, ridge, zr + RIDGE / 2], { ...SLATE, tint: 0.75 });
  // Each gable wall goes a little way up into the roof, and starts where the roof's
  // underside leaves the wall head.
  const foot = (drop - 0.05) / PITCH;
  for (const [xa, xb, face] of [[x0, x0 + t, 'west'], [x1 - t, x1, 'east']]) {
    L.gable({ x0: xa, x1: xb, z0: z0 + t + foot, z1: z1 - t - foot, y0: eave, ridge: peak - drop + 0.05, axis: 'x' }, { ...STONE_IN, faces: { [face]: ASHLAR, bottom: null } });
  }
  // The rafters, seen from below: drawn a finger under each slope.
  const under = (s) => eave + PITCH * s - drop - 0.02, xa = x0 + t, xb = x1 - t, uv = [0, 0, (xb - xa) / 2, (span * Math.hypot(1, PITCH)) / 2];
  L.quad('rafters', [xb, under(0), z1 - t], [xa, under(0), z1 - t], [xa, under(span), zr], [xb, under(span), zr], uv, 0.62);
  L.quad('rafters', [xa, under(0), z0 + t], [xb, under(0), z0 + t], [xb, under(span), zr], [xa, under(span), zr], uv, 0.62);
}

// An empty bed: a board frame, its head against the wall at `zWall`; `into` is the way
// its foot points (+1 south, -1 north). It is loose timber, and breaks.
function bed(L, x, zWall, into) {
  const head = zWall + into * 0.05, foot = zWall + into * 2.05;
  L.breakable('wood', () => {
    L.box([x - 0.5, 0, Math.min(head, foot)], [x + 0.5, 0.5, Math.max(head, foot)], { ...DARK_BOARD, faces: { top: { ...PLANK, tint: 0.62 } } });
    L.trimBox([x - 0.5, 0.5, Math.min(head, head + into * 0.07)], [x + 0.5, 1.05, Math.max(head, head + into * 0.07)], DARK_BOARD);
    for (const sx of [-1, 1]) {
      L.trimBox([x + sx * 0.46 - 0.04, 0.5, Math.min(foot, foot - into * 0.08)], [x + sx * 0.46 + 0.04, 0.72, Math.max(foot, foot - into * 0.08)], DARK_BOARD);
    }
  });
}

// A lantern hung under a beam whose underside is at `y1`.
function hungLantern(L, x, z, y1, radius) {
  const y = y1 - 1;
  L.trimBox([x - 0.03, y + 0.2, z - 0.03], [x + 0.03, y1, z + 0.03], IRONWORK);
  L.trimBox([x - 0.14, y - 0.2, z - 0.14], [x + 0.14, y + 0.2, z + 0.14], { tex: 'lampGlass', fit: true });
  L.lamp(x, y, z, radius, CANDLE_LIGHT);
  L.halo(x, y, z, 1.8, FLAME_HALO);
}

// The hospital's hall: an aisled hall, as infirmaries were. Two rows of posts carry a
// plate each down its whole length, with a tie across at every pair; the beds stand in
// the aisles with their heads to the walls, and the middle is left clear from door to
// door. A gallery crosses the west end, from which a doorway opens half-way up the lane.
function hall(L) {
  const { x0, x1, z0, z1, eave, t, bay, beams, gallery, ridge } = HALL;
  const zr = (z0 + z1) / 2;
  const centres = Array.from({ length: 9 }, (_, i) => x0 + bay * (i + 0.5));
  const lines = Array.from({ length: 8 }, (_, i) => x0 + bay * (i + 1));
  const aisles = [z0 + t + 3.2, z1 - t - 3.2];
  const door = centres[4];
  // The south wall looks onto the court: a door in the middle bay and a window in every
  // other but the one the gallery crosses. Its top is the roof's gutter.
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: { ...STONE_IN, faces: { south: ASHLAR, east: ASHLAR, west: ASHLAR, top: FLAGS } },
    openings: [...centres.filter((x, i) => i !== 0 && i !== 4).map(lancet), { at: door, w: 2, y0: 0, y1: 3.6, door: true, arch: true }] });
  L.box([x0, 0, z0], [x1, eave, z0 + t], { ...STONE_IN, faces: { north: null, bottom: null, east: ASHLAR, west: ASHLAR, top: FLAGS } });
  const doorway = { at: zr, w: 2, y0: 0, y1: 3.6, door: true, arch: true };
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: { ...STONE_IN, faces: { west: ASHLAR, top: null } },
    openings: [doorway, { at: zr, w: 2, y0: gallery, y1: gallery + 3.2, arch: true }] });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: { ...STONE_IN, faces: { east: ASHLAR, top: null } }, openings: [doorway] });
  openRoof(L, HALL);
  paving(L, 'slab', [x0 + t, z0 + t], [x1 - t, z1 - t], 3, 0.72);

  // The frame. Posts, plates and ties are solid: the plates and ties are ways along the
  // hall and across it, 6.4 m up. Everything finer is drawn only, and all of it is above
  // the head of anyone jumping through.
  for (const z of aisles) L.box([x0 + t, beams - 0.5, z - 0.25], [x1 - t, beams, z + 0.25], TIMBER);
  for (const x of lines) {
    L.box([x - 0.25, beams - 0.5, z0 + t], [x + 0.25, beams, z1 - t], TIMBER);
    for (const z of aisles) {
      const toward = z < zr ? 1 : -1;
      L.box([x - 0.2, 0, z - 0.2], [x + 0.2, beams - 0.5, z + 0.2], TIMBER);
      L.trimBox([x - 0.3, 0, z - 0.3], [x + 0.3, 0.3, z + 0.3], { ...ASHLAR, tint: 0.8 });
      brace(L, [x, beams - 2.2, z + toward * 0.2], [x, beams - 0.5, z + toward * 1.6], TIMBER);
      for (const sx of [-1, 1]) brace(L, [x + sx * 0.2, beams - 2.2, z], [x + sx * 1.6, beams - 0.5, z], TIMBER);
    }
    // A crown post on every tie, strutted, up to a purlin under the ridge.
    post(L, x, zr, beams, ridge - 0.6, TIMBER);
    for (const sz of [-1, 1]) brace(L, [x, beams, zr + sz * 2.4], [x, beams + 2.6, zr], TIMBER);
  }
  L.trimBox([x0 + t, 9.6, zr - 0.07], [x1 - t, 9.76, zr + 0.07], TIMBER);

  // The gallery across the west end, on a beam and two posts, with its stair up the
  // north aisle. It stops short of the first tie, which is a jump and a pull-up from it.
  const edge = x0 + t + 4, stair = { head: edge, foot: edge + 8.8 };
  L.box([x0 + t, gallery - 0.3, z0 + t], [edge, gallery, z1 - t], { ...PLANK, tint: 0.7, faces: { bottom: SOOT } });
  L.trimBox([edge - 0.2, gallery - 0.6, z0 + t], [edge - 0.02, gallery - 0.3, z1 - t], TIMBER);
  for (const z of aisles) prop(L, edge - 0.11, z, 0, gallery - 0.6, [[0, 1], [0, -1]], TIMBER);
  stairs(L, { min: [stair.head, z0 + t], max: [stair.foot, z0 + t + 1.4], low: 0, high: gallery, rises: '-x', thick: 0.25, style: TIMBER, open: ['south'], on: 0 });
  bookcase(L, { axis: 'x', at: z0 + t, from: x0 + t + 0.4, to: x0 + t + 3, out: 1, y: gallery, h: 1.8, tex: 'stores' });
  // The gallery's doorway is how linen and stores came up: a hoist beam over it, out
  // over the lane, its rope hitched up short.
  L.box([x0 - 1.2, gallery + 3.5, zr - 0.09], [x0, gallery + 3.68, zr + 0.09], { ...PLANK, tint: 0.45 });
  L.trimBox([x0 - 1.02, gallery + 2.1, zr - 0.02], [x0 - 0.98, gallery + 3.5, zr + 0.02], ROPE);
  L.trimBox([x0 - 1.06, gallery + 1.9, zr - 0.06], [x0 - 0.94, gallery + 2.1, zr + 0.06], IRONWORK);

  // The hearth, in the north wall across from the door, and its stack above the gutter.
  L.box([door - 1.3, 0, z0 + t], [door + 1.3, 2.4, z0 + t + 0.6], { ...ASHLAR, tint: 1.05 });
  L.trimBox([door - 1.5, 2.4, z0 + t], [door + 1.5, 2.6, z0 + t + 0.75], { ...ASHLAR, tint: 1.15 });
  L.box([door - 0.7, 2.4, z0 + t], [door + 0.7, eave - 0.15, z0 + t + 0.4], { ...ASHLAR, tint: 0.95 });
  picture(L, 'furnace', { axis: 'x', at: z0 + t + 0.62, c: door, y0: 0.15, w: 1.6, h: 1.45, out: 1 });
  L.lamp(door, 1.1, z0 + t + 1.6, 7, EMBER_LIGHT);
  L.box([door - 0.6, eave, z0], [door + 0.6, ridge + 1.4, z0 + 1.2], { ...ASHLAR, tint: 0.9, faces: { top: SOOT, north: null, bottom: null } });
  L.trimBox([door - 0.68, ridge + 1.15, z0 + 0.02], [door + 0.68, ridge + 1.3, z0 + 1.28], { ...ASHLAR, tint: 1.05 });

  // The beds: two in every bay of each aisle, one either side of the window, none in
  // the bay of the door and the hearth, and none where the stair stands.
  centres.forEach((c, i) => {
    if (i === 4) return;
    for (const x of [c - 1.6, c + 1.6]) {
      bed(L, x, z1 - t, -1);
      if (x + 0.5 < stair.head - 0.3 || x - 0.5 > stair.foot + 0.3) bed(L, x, z0 + t, 1);
    }
  });
  for (const x of [lines[2], lines[5]]) hungLantern(L, x, zr, beams - 0.5, 11);
  // A hanging between the two beds of every bay of the north wall that has both; a
  // plinth and a sill course round the walls, broken at the doors; benches by the hearth.
  [3, 5, 6, 7, 8].forEach((i, k) => picture(L, k % 2 ? 'tapestryNight' : 'tapestry', { axis: 'x', at: z0 + t + 0.03, c: centres[i], y0: 1.3, w: 1.7, h: 2.55, out: 1 }));
  for (const [y0, y1, tint] of [[0, 0.36, 0.7], [1.06, 1.2, 1.08]]) {
    for (const [xa, xb] of [[x0 + t, door - 1], [door + 1, x1 - t]]) L.trimBox([xa, y0, z1 - t - 0.07], [xb, y1, z1 - t], { ...ASHLAR, tint });
    for (const [xa, xb] of [[edge + 8.8, door - 1.5], [door + 1.5, x1 - t]]) L.trimBox([xa, y0, z0 + t], [xb, y1, z0 + t + 0.07], { ...ASHLAR, tint });
  }
  for (const sx of [-1, 1]) bench(L, [door + sx * 2.5 - 0.7, z0 + t + 0.1], [door + sx * 2.5 + 0.7, z0 + t + 0.55]);
  picture(L, 'fresco', { axis: 'z', at: x1 - t - 0.03, c: zr, y0: 4.3, w: 6, h: 3, out: -1 });

  // Outside, to the court: a buttress on every line between two bays and at each end, in
  // two stages. From the street the set-off, from the set-off the head, from the head the
  // gutter: three pulls, at any of them.
  for (const x of [x0 + 0.6, ...lines, x1 - 0.6]) buttress(L, 'x', x, z1, 1, [[3.6, 1.2], [6.4, 0.6]]);
  centres.forEach((c, i) => {
    const [a, b] = [i === 0 ? c - 1.8 : c - 2.4, i === 8 ? c + 1.8 : c + 2.4];
    if (i !== 4) L.trimBox([a, 0, z1], [b, 0.5, z1 + 0.06], { ...ASHLAR, tint: 0.8 });
  });
  lampPost(L, lines[5] + 1.4, z1 + 0.65);
  // A stone bench either side of the door, between it and the buttress: where whoever
  // was brought here waited to be taken in.
  for (const sx of [-1, 1]) L.box([door + sx * 1.7 - 0.65, 0, z1], [door + sx * 1.7 + 0.65, 0.46, z1 + 0.45], { ...ASHLAR, tint: 0.9, faces: { top: { ...SLAB, tint: 0.8 } } });
}

// The chapel: one room, a boarded ceiling, the altar at the east end under its glass.
// It is entered through the foot of the tower and left by any of its south windows.
function chapel(L) {
  const { x0, x1, z0, z1, eave, t, ridge } = CHAPEL;
  const zr = (z0 + z1) / 2, windows = [-148, -140, -132];
  wall(L, { axis: 'x', at: z1 - t / 2, from: TOWER.x1, to: x1, y0: 0, y1: eave, thick: t, style: { ...STONE_IN, faces: { south: ASHLAR, east: ASHLAR, top: FLAGS } }, openings: windows.map(lancet) });
  L.box([x0, 0, z0], [x1, eave, z0 + t], { ...STONE_IN, faces: { north: null, bottom: null, east: ASHLAR, west: ASHLAR, top: FLAGS } });
  L.box([x0, 0, z0 + t], [x0 + t, eave, z1 - t], { ...STONE_IN, faces: { west: ASHLAR, top: null, bottom: null } });
  L.box([x1 - t, 0, z0 + t], [x1, eave, z1 - t], { ...STONE_IN, faces: { east: ASHLAR, top: null, bottom: null } });
  L.gable({ x0, x1, z0: z0 + t, z1: z1 - t, y0: eave, ridge, axis: 'x' }, { ...SLATE, faces: { bottom: CEILING, east: ASHLAR, west: ASHLAR } });
  paving(L, 'tile', [x0 + t, z0 + t], [x1 - t, z1 - t], 2, 0.78);

  // Beams across it, and one lamp under the middle one.
  for (const x of [-150, -142, -134]) L.box([x - 0.25, 5.4, z0 + t], [x + 0.25, 5.9, z1 - t], TIMBER);
  hungLantern(L, -142, zr, 5.4, 10);
  // The altar on its step, the painting behind it, the glass above.
  const east = x1 - t;
  L.box([east - 4.4, 0, zr - 3.4], [east, 0.3, zr + 3.4], { ...SLAB, tint: 0.85 });
  L.box([east - 1.5, 0.3, zr - 1.3], [east - 0.6, 1.4, zr + 1.3], { ...ASHLAR, tint: 1.12, faces: { top: { tex: 'flat', tile: 1, tint: [0.78, 0.76, 0.66] } } });
  picture(L, 'altarCloth', { axis: 'z', at: east - 1.52, c: zr, y0: 0.38, w: 2.5, h: 1, out: -1 });
  picture(L, 'reredos', { axis: 'z', at: east - 0.03, c: zr, y0: 1.5, w: 3.6, h: 3, out: -1 });
  picture(L, 'glassRed', { axis: 'z', at: east - 0.04, c: zr, y0: 4.9, w: 1.5, h: 2.6, out: -1 });
  // The same three lights from the lane, whose wall is otherwise left flat.
  for (const [dz, w] of [[0, 1.5], [-2.3, 1.1], [2.3, 1.1]]) picture(L, 'glassRed', { axis: 'z', at: x1 + 0.03, c: zr + dz, y0: 4.9, w, h: w * 1.75, out: 1 });
  picture(L, 'rose', { axis: 'z', at: x0 - 0.03, c: zr, y0: 8.7, w: 2.6, h: 2.6, out: -1 });
  // Benches facing the altar in two blocks, an aisle down the middle and one along each
  // wall. Whoever sits on one faces east.
  for (let x = -149.5; x < east - 5; x += 2.4) {
    for (const [za, zb] of [[z0 + t + 1.1, zr - 1.4], [zr + 1.4, z1 - t - 1.1]]) {
      L.breakable('wood', () => {
        L.box([x, 0, za], [x + 0.45, 0.45, zb], { ...DARK_BOARD, tint: 0.72 });
        L.box([x - 0.12, 0, za], [x, 1, zb], { tex: 'panel', tile: 1, tint: 0.95 });
      });
    }
  }
  // The font by the door, the dead of the house on the north wall.
  octagon(L, [-154.4, zr - 2.6], 0.55, 0, 1, { ...ASHLAR, tint: 1.1, faces: { top: SOOT } });
  L.trim(octagonPlanes(-154.4, zr - 2.6, 0.7, 0, 0.16), { ...ASHLAR, tint: 0.9 });
  for (const x of [-146, -138]) picture(L, 'ledger', { axis: 'x', at: z0 + t + 0.03, c: x, y0: 0.6, w: 1, h: 2, out: 1 });
  banner(L, { axis: 'z', at: x0 + t, c: zr, top: 6.4, w: 1, out: 1 });

  // Outside: the hall's buttresses again, between its windows and at its corner.
  for (const x of [-144, -136, x1 - 0.6]) buttress(L, 'x', x, z1, 1, [[3.6, 1.2], [6.4, 0.6]]);
  for (const c of windows) L.trimBox([c - (c === windows[0] ? 4 : 3.4), 0, z1], [c + (c === windows[2] ? 2.8 : 3.4), 0.5, z1 + 0.06], { ...ASHLAR, tint: 0.8 });
  lampPost(L, -142.2, z1 + 0.65);
}

// The bell tower, at the chapel's south-west corner, closing the back street's west end.
// Its foot is the chapel's porch; a stair winds up the inside of its walls, past a door
// onto the chapel roof, to the belfry.
function tower(L) {
  const { x0, x1, z0, z1, t, stair, rise, belfry, top } = TOWER;
  const xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
  const stone = { ...STONE_IN, faces: { top: null } };
  const bell = (at) => ({ at, w: 2.4, y0: belfry, y1: belfry + 4, arch: true });
  // Its north wall is the chapel's south wall as far up as the chapel's eaves: the door
  // between them is there. Above them it has the door onto the roof, at a landing.
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: 0, y1: CHAPEL.eave, thick: t, style: { ...stone, faces: { west: ASHLAR, top: null } },
    openings: [{ at: xc, w: 2, y0: 0, y1: 3.6, door: true, arch: true }] });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: CHAPEL.eave, y1: top, thick: t, style: { ...stone, faces: { north: ASHLAR, east: ASHLAR, west: ASHLAR, top: null } },
    openings: [{ at: x0 + t + stair / 2, w: stair, y0: 4 * rise, y1: 4 * rise + 2.6, arch: true }] });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: top, thick: t, style: { ...stone, faces: { south: ASHLAR, east: ASHLAR, west: ASHLAR, top: null } }, openings: [bell(xc)] });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: top, thick: t, style: { ...stone, faces: { west: ASHLAR, top: null } }, openings: [bell(zc)] });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: top, thick: t, style: { ...stone, faces: { east: ASHLAR, top: null } },
    openings: [{ at: zc, w: 2.4, y0: 0, y1: 4.4, arch: true }, bell(zc)] });
  paving(L, 'slab', [x0 + t, z0 + t], [x1 - t, z1 - t], 3, 0.7);
  // The stair begins in the north-west corner and goes up the west wall first, so that
  // the flights over the porch's arch and the chapel's door are the third and the fourth:
  // both are well over the head of whoever comes in.
  const inside = { min: [x0 + t, z0 + t], max: [x1 - t, z1 - t] };
  windingStairs(L, { ...inside, y0: 0, y1: belfry, width: stair, rise, start: 3, style: { ...ASHLAR, tint: 0.9 } });
  slab(L, inside.min, inside.max, belfry - 0.25, belfry, { ...PLANK, tint: 0.6, faces: { bottom: CEILING } }, [[x0 + t, z0 + t, x1 - t - stair, z0 + t + stair]]);
  // The bell, on its beam under the cap, and its rope down the well of the stair.
  L.box([x0 + t, top - 0.4, z0 + t], [x1 - t, top, z1 - t], { ...ASHLAR, tint: 0.9, faces: { bottom: CEILING, top: null } });
  L.box([x0 + t, top - 0.9, zc - 0.2], [x1 - t, top - 0.4, zc + 0.2], DARK_BOARD);
  octagon(L, [xc, zc], 0.85, top - 2.4, top - 0.9, { tex: 'bell', fit: true, faces: { bottom: SOOT } });
  L.trimBox([xc - 0.02, 1.2, zc - 0.02], [xc + 0.02, top - 2.4, zc + 0.02], ROPE);
  L.pyramid([xc, zc], (x1 - x0) / 2 + 0.3, top, 10, SLATE);
  wallLantern(L, x1 - t - 0.8, 3.2, z0 + t, 0, 1, { radius: 7 });
  banner(L, { axis: 'z', at: x1, c: zc, top: 7.6, w: 0.9, out: 1 });
  // Slits to the stair, and a plinth.
  for (const y of [6.5, 13]) {
    picture(L, 'stoneSlit', { axis: 'x', at: z1 + 0.02, c: xc, y0: y, w: 3.4, h: 3.4, out: 1 });
    picture(L, 'stoneSlit', { axis: 'z', at: x0 - 0.02, c: zc, y0: y, w: 3.4, h: 3.4, out: -1 });
    picture(L, 'stoneSlit', { axis: 'z', at: x1 + 0.02, c: zc, y0: y + 1.5, w: 3.4, h: 3.4, out: 1 });
  }
  L.trimBox([x0 - 0.06, 0, z1], [x1 + 0.06, 0.5, z1 + 0.06], { ...ASHLAR, tint: 0.8 });
  L.trimBox([x0 - 0.06, 0, z0 + t], [x0, 0.5, z1], { ...ASHLAR, tint: 0.8 });
}

// The almshouses: two ranges on the ring street, four dwellings each, with the way into
// the court between them. One chimney to a dwelling, on the court's side of the ridge,
// which is left clear to run.
function almshouses(L, rng) {
  houses(L, rng, ALMS.map(({ x0, x1, z0, z1 }, i) => [x0, z0, x1, z1, 2, 'stone', 'x', { stacks: false, edge: false, shops: false, bare: [i === 0 ? 'east' : 'west', ...(i === 1 ? ['east'] : [])] }]));
  for (const { x0, x1, z0, z1, ridge } of ALMS) {
    const zr = (z0 + z1) / 2;
    for (let i = 0; i < 4; i++) chimney(L, x0 + ((x1 - x0) * (i + 0.5)) / 4, zr - 1.8, ridge - 2.4, ridge + 1.4);
    // Stone benches against the wall on the court's side, one to each pair of dwellings.
    for (const c of [(3 * x0 + x1) / 4, (x0 + 3 * x1) / 4]) L.box([c - 1.8, 0, z0 - 0.45], [c + 1.8, 0.46, z0], { ...ASHLAR, tint: 0.9, faces: { top: { ...SLAB, tint: 0.8 } } });
  }
  // The gable ends on the way between them, and the east range's end on the lane, are flat.
  flank(L, rng, 'stone', 'z', ALMS[0].x1, 1, ALMS[0].z0, ALMS[0].z1, 8);
  flank(L, rng, 'stone', 'z', ALMS[1].x0, -1, ALMS[1].z0, ALMS[1].z1, 8);
  flank(L, rng, 'stone', 'z', ALMS[1].x1, 1, ALMS[1].z0, ALMS[1].z1, 8);
  lampPost(L, ALMS[1].x0 + 12.5, ALMS[1].z1 + 0.65);
}

// The court between the hall and the almshouses: the back street along the hall's front,
// and the garden south of it, with the well the hospital drew from. The way from the
// ring street to the hall's door runs straight across, and nothing stands in it.
function garden(L) {
  const z0 = BACK.s, z1 = ALMS[0].z0, way = [ALMS[0].x1, ALMS[1].x0];
  paving(L, 'grass', [HALL.x0, z0], [way[0], z1], 2, GRASS);
  paving(L, 'grass', [way[1], z0], [HALL.x1, z1], 2, GRASS);
  paving(L, 'slab', [way[0], z0], [way[1], RING], 3, 0.8);
  const wx = (HALL.x0 + way[0]) / 2, wz = (z0 + z1) / 2;
  well(L, wx, wz);
  paving(L, 'slab', [wx - 0.8, z0], [wx + 0.8, wz - 1.2], 3, 0.8, 0.03);
  // Beds edged with boards, a step high: four round the well, four east of the way.
  const beds = [[0.42, 0.5, 0.34], [0.5, 0.42, 0.3]];
  const plots = [[HALL.x0 + 2, wx - 5], [wx + 5, way[0] - 2], [way[1] + 2, way[1] + 11], [HALL.x1 - 11, HALL.x1 - 2]];
  plots.forEach(([xa, xb], i) => {
    for (const [za, zb] of [[z0 + 1.6, z0 + 3.8], [z1 - 3.4, z1 - 1.2]]) {
      L.box([xa, 0, za], [xb, 0.3, zb], { ...DARK_BOARD, faces: { top: { tex: 'earth', tile: 2, tint: beds[i % 2] } } });
    }
    // Bean poles in the northern bed of every other plot.
    if (i % 2 === 1) for (let x = xa + 0.6; x < xb - 0.3; x += 1.04) L.trimBox([x - 0.025, 0.3, z0 + 2.67], [x + 0.025, 2, z0 + 2.73], TIMBER);
  });
  // A kerb along the street, open where the paths meet it.
  for (const [xa, xb] of [[HALL.x0, wx - 0.8], [wx + 0.8, way[0]], [way[1], HALL.x1]]) L.box([xa, 0, z0], [xb, 0.25, z0 + 0.4], { ...ASHLAR, tint: 0.95 });
  deadTree(L, (way[1] + HALL.x1) / 2, wz, 7);
  barrel(L, ALMS[1].x1 - 0.7, z1 - 0.6, 0);
  barrel(L, ALMS[0].x0 + 0.7, z1 - 0.6, 0);
  // The lane between the chapel and the hall, and on past the burial ground.
  kennel(L, [-126.4, WALL], [-125.6, RING]);
}

// The north-west corner, round the chapel: the hospital's burial ground. The dead of a
// hospital lie under flat slabs, so it is lawn to run over, with a cross in the middle
// of it; west of the street, a few old trees, a store, and the bone house against the
// town wall. The street that turns the corner here is left clear at its full width.
function churchyard(L) {
  const street = { x0: -152, x1: -146 };
  const lawn = { x0: street.x1, x1: -128, z0: BACK.s, z1: RING };
  const kerb = { ...ASHLAR, tint: 0.95 };
  paving(L, 'grass', [lawn.x0, lawn.z0], [lawn.x1, lawn.z1], 2, GRASS);
  L.box([lawn.x0, 0, lawn.z0], [lawn.x1, 0.25, lawn.z0 + 0.4], kerb);
  L.box([lawn.x0, 0, lawn.z1 - 0.4], [lawn.x1, 0.25, lawn.z1], kerb);
  L.box([lawn.x0, 0, lawn.z0 + 0.4], [lawn.x0 + 0.4, 0.25, lawn.z1 - 0.4], kerb);
  L.box([lawn.x1 - 0.4, 0, lawn.z0 + 0.4], [lawn.x1, 0.25, lawn.z1 - 0.4], kerb);
  // The cross: three steps and a shaft.
  const cx = (lawn.x0 + lawn.x1) / 2, cz = (lawn.z0 + lawn.z1) / 2;
  [[1.5, 0, 0.25, 0.92], [1.15, 0.25, 0.5, 1], [0.8, 0.5, 0.75, 1.06]].forEach(([r, y0, y1, tint]) => octagon(L, [cx, cz], r, y0, y1, { ...ASHLAR, tint }));
  octagon(L, [cx, cz], 0.26, 0.75, 3.6, { tex: 'ashlar', tile: 2.4 });
  L.trimBox([cx - 0.07, 3.6, cz - 0.07], [cx + 0.07, 4.7, cz + 0.07], { ...ASHLAR, tint: 1.08 });
  L.trimBox([cx - 0.45, 4.1, cz - 0.07], [cx + 0.45, 4.24, cz + 0.07], { ...ASHLAR, tint: 1.08 });
  // The graves, in rows either side of it.
  for (const z of [lawn.z0 + 3, lawn.z0 + 6, lawn.z1 - 6, lawn.z1 - 3]) {
    for (let x = lawn.x0 + 2; x < lawn.x1 - 1.5; x += 2.4) lay(L, 'ledger', [x - 0.5, z - 1], [x + 0.5, z + 1], 0.03, '-z', 0.9);
  }
  deadTree(L, lawn.x0 + 2.6, cz, 7.5);
  deadTree(L, lawn.x1 - 2.6, cz, 6.5);

  // West of the street.
  const west = { x0: -168, x1: street.x0, z1: RING };
  paving(L, 'grass', [west.x0, TOWER.z1], [west.x1, west.z1], 2, GRASS);
  paving(L, 'grass', [west.x0, WALL], [CHAPEL.x0, TOWER.z1], 2, GRASS);
  L.box([west.x1 - 0.4, 0, BACK.s], [west.x1, 0.25, west.z1], kerb);
  L.box([west.x0, 0, west.z1 - 0.4], [west.x1 - 0.4, 0.25, west.z1], kerb);
  for (const z of [-189, -183.5, -178]) {
    for (const x of [-164.5, -157]) if (!(x < -160 && z === -183.5)) deadTree(L, x, z, z === -183.5 ? 7.5 : 6.5);
  }
  shed(L, [west.x0, -185.5], [west.x0 + 2.4, -181.5]);
  barrel(L, west.x0 + 2.9, -185, 0);
  // The bone house: what the ground gave up when it was dug again.
  L.box([west.x0, 0, WALL], [west.x0 + 3.6, 3, WALL + 5.6], { ...ASHLAR, tint: 0.88, faces: { top: SLATE, bottom: null } });
  picture(L, 'ossuary', { axis: 'z', at: west.x0 + 3.62, c: WALL + 2.8, y0: 0.5, w: 2, h: 2, out: 1 });
  // The street's kennel, round the corner.
  kennel(L, [-149.4, -195.6], [-148.6, RING]);
  kennel(L, [-149.4, -196.4], [-146, -195.6]);
}

function hospital(L, rng) {
  hall(L);
  chapel(L);
  tower(L);
  almshouses(L, rng);
  garden(L);
  churchyard(L);
}

// A tub for mortar or lime: small, loose and of wood, so it breaks.
function tub(L, x, z) {
  L.breakable('wood', () => octagon(L, [x, z], 0.45, 0, 0.5, { tex: 'barrelSide', fit: true, faces: { top: { tex: 'flat', tile: 1, tint: [0.7, 0.68, 0.6] } } }));
}

// The lodge the side is named for: an open-fronted shed against the town wall, where
// the masons cut stone out of the weather. Its roof is pulled up onto over either end
// wall; the open front is an eave, and is not.
function lodge(L) {
  const { x0, x1, z0, z1, low, high } = LODGE;
  const thick = 0.25, drop = thick * Math.hypot(1, (high - low) / (z1 - z0));
  L.solid(slopePlanes({ min: [x0 + 0.02, z0], max: [x1 - 0.02, z1], low, high, rises: '-z', thick }), SLATE);
  for (const xa of [x0, x1 - 0.4]) {
    L.solid(slopePlanes({ min: [xa, z0], max: [xa + 0.4, z1], low: low - drop + 0.04, high: high - drop + 0.04, rises: '-z', base: 0 }), { ...ASHLAR, tint: 0.9, faces: { bottom: null, north: null } });
  }
  // Posts and a plate along the front, drawn only: nothing to catch on.
  L.trimBox([x0 + 0.4, low - drop - 0.2, z1 - 0.26], [x1 - 0.4, low - drop + 0.02, z1 - 0.04], TIMBER);
  for (const x of [x0 + 4.5, x0 + 9, x0 + 13.5]) prop(L, x, z1 - 0.15, 0, low - drop - 0.2, [[1, 0], [-1, 0]], TIMBER);
  // Inside: three bankers, a stone left half cut on each, the tools on the wall.
  for (const x of [x0 + 3.2, x0 + 8.2, x0 + 13.2]) {
    L.box([x, 0, z0 + 1.4], [x + 1.6, 0.8, z0 + 2.5], { tex: 'ashlar', tile: 2, tint: 1.1 });
    L.box([x + 0.35, 0.8, z0 + 1.55], [x + 1.25, 1.25, z0 + 2.35], { tex: 'ashlar', tile: 2.4, tint: 1.16, faces: { bottom: null } });
  }
  for (const c of [x0 + 5.5, x0 + 12.5]) picture(L, 'toolRack', { axis: 'x', at: z0 + 0.03, c, y0: 1.3, w: 2, h: 1, out: 1 });
  bench(L, [x1 - 0.95, z0 + 0.6], [x1 - 0.45, z0 + 3.4]);
  wallLantern(L, x0 + 9, 2.6, z0, 0, 1, { radius: 8 });
}

// The scaffold on the town wall, which was being raised when the work stopped: stages
// each a pull-up above the last, five up from the lodge's end and two down again toward
// the aqueduct, and at the top the hoist the stone went up by. Its east end is as near
// the houses beyond the aqueduct as a run along the town wall carries: that is the one
// way from their roofs into the yard without coming down to the street.
function wallScaffold(L) {
  const { from, bay, depth, stages } = SCAFFOLD, front = WALL + depth, dark = { ...PLANK, tint: 0.45 };
  const top = Math.max(...stages), lifts = [...new Set(stages)];
  scaffold(L, { axis: 'x', at: WALL, from, out: 1, stages, bay, depth });
  stages.forEach((stage, i) => {
    const a0 = from + i * bay, a1 = a0 + bay;
    // Ledgers at every lift, a brace across each face, the ends of the putlogs.
    for (const lift of lifts.filter((h) => h < stage)) L.trimBox([a0, lift - 0.06, front + 0.02], [a1, lift + 0.06, front + 0.1], dark);
    brace(L, [a0 + 0.3, Math.max(0.3, stage - 3), front + 0.07], [a1 - 0.3, stage - 0.25, front + 0.07], dark);
    for (let a = a0 + 0.8; a < a1 - 0.3; a += 1.7) L.trimBox([a - 0.05, stage - 0.22, front], [a + 0.05, stage - 0.12, front + 0.28], dark);
  });
  // The hoist: a post on the top stage and a jib run out over the yard, its rope down to
  // the block that was next to go up. The jib is a beam like any other.
  const hx = from + (stages.indexOf(top) + 0.5) * bay, end = WALL + 8;
  L.box([hx - 0.2, top, front - 0.8], [hx + 0.2, top + 2.2, front - 0.4], TIMBER);
  L.box([hx - 0.2, top + 2.2, WALL], [hx + 0.2, top + 2.6, end], TIMBER);
  brace(L, [hx, top + 0.9, front - 0.4], [hx, top + 2.2, front + 1.2], TIMBER);
  brace(L, [hx, top + 0.9, front - 0.8], [hx, top + 2.2, WALL + 0.4], TIMBER);
  stoneStack(L, [hx - 0.8, end - 1.2], [hx + 0.8, end + 0.4], 0.75);
  L.trimBox([hx - 0.02, 1.05, end - 0.42], [hx + 0.02, top + 2.2, end - 0.38], ROPE);
  L.trimBox([hx - 0.1, 0.75, end - 0.5], [hx + 0.1, 1.05, end - 0.3], IRONWORK);
  // Stone waiting at its foot, stacked as it came off the carts: a step, two, three.
  [0.75, 1.5, 2.25].forEach((h, i) => stoneStack(L, [from + 0.2 + i * 2.4, front], [from + 2.6 + i * 2.4, front + 2.4], h));
  tub(L, from + 9, front + 1.6);
  // Timber for it at the other end: baulks on bearers, three courses. (The stack stands
  // 1.38 m: a top a hair over 1.4 m is neither vaulted nor refused, and stops the game.)
  const b0 = from + stages.length * bay - 7, b1 = b0 + 6;
  for (const x of [b0 + 0.8, b0 + 3, b0 + 5.2]) L.box([x - 0.12, 0, front + 0.1], [x + 0.12, 0.18, front + 3.1], DARK_BOARD);
  for (let k = 0; k < 3; k++) {
    L.box([b0, 0.18 + k * 0.4, front], [b1, 0.18 + (k + 1) * 0.4, front + 3.2], { ...PLANK, tint: 0.6 - k * 0.05, faces: { east: DARK_BOARD, west: DARK_BOARD } });
  }
}

// The tracing house, where the master drew each stone at its full size on a floor of
// plaster. The drawing floor is upstairs, reached by a stone stair up the side; below it
// is a store, shut. Its flat roof is a pull-up above the stair's head.
function tracingHouse(L) {
  const { x0, x1, z0, z1, floor, eave, t } = TRACING;
  const stone = { ...STONE_IN, faces: { top: null } }, head = eave - 0.3;
  L.box([x0, 0, z0], [x1, floor, z1], { ...ASHLAR, faces: { top: { tex: 'plaster', tile: 2, tint: 1.05 }, bottom: null } });
  // To the back street the store shows a slit and its gate.
  picture(L, 'stoneSlitG', { axis: 'x', at: z0 - 0.02, c: x0 + 2.25, y0: 0, w: 4.5, h: floor, out: -1 });
  picture(L, 'stoneGate', { axis: 'x', at: z0 - 0.02, c: x1 - 2.25, y0: 0, w: 4.5, h: floor, out: -1 });
  // (Its windows are tall: whoever comes in over a sill comes in standing.)
  const light = (at) => ({ at, w: 1.4, y0: floor + 1, y1: floor + 3.5, arch: true });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: floor, y1: head, thick: t, style: { ...stone, faces: { ...stone.faces, north: ASHLAR, east: ASHLAR, west: ASHLAR } }, openings: [light((x0 + x1) / 2)] });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: floor, y1: head, thick: t, style: { ...stone, faces: { ...stone.faces, south: ASHLAR, east: ASHLAR, west: ASHLAR } }, openings: [light(x0 + 1.5)] });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0 + t, to: z1 - t, y0: floor, y1: head, thick: t, style: { ...stone, faces: { ...stone.faces, east: ASHLAR } },
    openings: [{ at: z1 - 1.8, w: 1.6, y0: floor, y1: floor + 2.8, door: true, arch: true }] });
  L.box([x0, floor, z0 + t], [x0 + t, head, z1 - t], { ...stone, faces: { ...stone.faces, west: ASHLAR, bottom: null } });
  L.box([x0, head, z0], [x1, eave, z1], { ...ASHLAR, faces: { top: SLATE, bottom: CEILING } });
  // The stair: a stone flight up the east side to a landing at the door.
  const sx = x1 + 1.4, landing = z1 - 3, step = { ...ASHLAR, tint: 0.9 }, rail = { ...ASHLAR, tint: 0.95 };
  stairs(L, { min: [x1, z0 + 0.4], max: [sx, landing], low: 0, high: floor, rises: '+z', base: 0, style: step, open: ['east'] });
  L.box([x1, 0, landing], [sx, floor, z1], { ...step, faces: { top: FLAGS, bottom: null } });
  L.box([sx - 0.2, floor, landing], [sx + 0.02, floor + 0.8, z1 + 0.02], rail);
  L.box([x1, floor, z1 - 0.2], [sx - 0.2, floor + 0.8, z1 + 0.02], rail);
  // What the room is for: the trestle the templates were cut on, the shelves they were
  // kept on, squares and compasses on the wall, a light.
  table(L, [x0 + 2.4, z0 + 2.4], [x0 + 6, z0 + 3.6], { h: 0.85, y: floor });
  bookcase(L, { axis: 'x', at: z0 + t, from: x0 + t + 0.2, to: x0 + 3.2, out: 1, y: floor, h: 2.2, tex: 'stores' });
  picture(L, 'toolRack', { axis: 'z', at: x0 + t + 0.03, c: (z0 + z1) / 2, y0: floor + 1.3, w: 2, h: 1, out: 1 });
  candles(L, x1 - t - 0.7, z0 + t + 0.8, floor, 6);
  // Stone stacked against its south wall, highest under the window: steps up to the sill.
  [3, 2.25, 1.5, 0.75].forEach((h, i) => stoneStack(L, [x0 + i * 2.4, z1], [x0 + (i + 1) * 2.4, z1 + 2.4], h));
}

// The house beside the yard, which the masons were building for themselves and left at
// its first floor. Its walls stop where each day's work stopped, in steps: along the
// east wall up to the tracing house's roof, along the street front up to the roof of the
// house it was to be joined to. A barrow ramp goes up inside to the wall head.
function unfinished(L) {
  const { x0, x1, z0, z1, t, first } = SHELL;
  const raw = { ...ASHLAR, tint: 1.08, faces: { top: { ...SLAB, tint: 1.02 } } };
  const doorway = { at: (x0 + x1) / 2, w: 2, y0: 0, y1: 3.6, arch: true };
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: first, thick: t, style: raw, openings: [doorway] });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: 0, y1: first, thick: t, style: raw, openings: [doorway] });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: first, thick: t, style: raw, openings: [{ at: z1 - 2.2, w: 1.4, y0: 1.2, y1: 3.4, arch: true }] });
  // The lifts above the first floor, each 0.8 m and shorter than the one below.
  const lift = 0.8;
  const end = TRACING.z1 - 1;
  [end - z0, 6, 3.5, 1.5].forEach((len, i) => L.box([x1 - t, first + i * lift, end - len], [x1, first + (i + 1) * lift, end], raw));
  [4, 3.2, 2.4, 1.6, 0.8].forEach((len, i) => L.box([x0, first + i * lift, z1 - t], [x0 + len, first + (i + 1) * lift, z1], raw));
  L.box([x1 - t - 2.7, first, z0], [x1 - t, first + lift, z0 + t], raw);
  // Two joists of the floor that was to come, on posts at their free ends.
  for (const z of [z0 + 4.8, z0 + 9.8]) {
    L.box([x0 + 1.6, first - 0.4, z - 0.2], [x1 - t, first, z + 0.2], TIMBER);
    prop(L, x0 + 1.7, z, 0, first - 0.4, [[1, 0]], TIMBER);
  }
  // The ramp: boards with cleats across them, on trestles, up the party wall.
  const foot = z1 - t - 1.5, top = z0 + t, slope = first / (foot - top), boards = { ...PLANK, tint: 0.62 };
  L.solid(slopePlanes({ min: [x0, top], max: [x0 + 1.3, foot], low: 0, high: first, rises: '-z', thick: 0.12 }), boards);
  for (let z = foot - 0.5; z > top + 0.2; z -= 0.5) {
    const y = (foot - z) * slope;
    L.trimBox([x0 + 0.04, y - 0.01, z - 0.03], [x0 + 1.26, y + 0.04, z + 0.03], { ...PLANK, tint: 0.45 });
  }
  for (let z = foot - 3.5; z > top + 0.5; z -= 3) prop(L, x0 + 1.22, z, 0, (foot - z) * slope - 0.13, [[0, 1], [0, -1]], TIMBER);
  // Scaffold poles along the street front, with a ledger across them above the doorway
  // and a putlog from each into the wall. Poles only, drawn only: there is no stage.
  const pole = { ...PLANK, tint: 0.45 }, out = z1 + 0.5;
  for (const x of [x0 + 0.7, x0 + 3.4, x0 + 6.6, x0 + 9.3]) {
    L.trimBox([x - 0.06, 0, out - 0.06], [x + 0.06, first + 2.6, out + 0.06], pole);
    L.trimBox([x - 0.05, first + 0.25, z1], [x + 0.05, first + 0.35, out + 0.1], pole);
  }
  L.trimBox([x0 + 0.5, first + 0.14, out - 0.05], [x0 + 9.5, first + 0.24, out + 0.05], pole);
  // What was in use the last day: sand, a mortar tub, stone brought in for the next lift.
  paving(L, 'earth', [x0, z0 + t], [x1 - t, z1 - t], 2, DUST);
  L.pyramid([x1 - t - 1.6, z0 + 7.4], 1.5, 0, 0.9, { tex: 'earth', tile: 2, tint: DUST });
  tub(L, x0 + 3.4, z1 - t - 2.6);
  stoneStack(L, [x1 - t - 2, z0 + t], [x1 - t, z0 + t + 1.4], 0.75);
}

// A kiln for the lime: a stone drum with its draw hole to the yard and its top open.
// The heap of stone for burning, against its south side, is the way onto it.
function kiln(L) {
  const { x, z, r, top } = KILN;
  octagon(L, [x, z], r, 0, top, { tex: 'ashlar', tile: 4, tint: 0.78, faces: { top: { ...SLAB, tint: 0.6 }, bottom: null } });
  for (const y of [1.9, 3.7]) L.trim(octagonPlanes(x, z, r + 0.05, y, y + 0.12), IRONWORK);
  L.trim(octagonPlanes(x, z, 1.2, top, top + 0.012), SOOT);
  picture(L, 'furnace', { axis: 'x', at: z - r - 0.02, c: x, y0: 0.2, w: 1.5, h: 1.4, out: -1 });
  L.lamp(x, 1, z - r - 0.7, 6, EMBER_LIGHT);
  ramp(L, { min: [x - 1.3, z + r - 0.1], max: [x + 1.3, z + r + 2.5], low: 0, high: 1.8, rises: '-z', base: -1 }, { tex: 'earth', tile: 2, tint: DUST });
}

// The saw pit. The ground here could not be dug, so it is walled: a stone trough a
// sawyer stood in, dry like everything else, and across it the block that was being
// cut, the saw still in it.
function sawPit(L) {
  const { x0, x1, z0, z1, h } = PIT, w = 0.4, lining = { ...ASHLAR, tint: 0.9, faces: { top: FLAGS, bottom: null } };
  L.box([x0, 0, z0], [x1, h, z0 + w], lining);
  L.box([x0, 0, z1 - w], [x1, h, z1], lining);
  L.box([x0, 0, z0 + w], [x0 + w, h, z1 - w], lining);
  L.box([x1 - w, 0, z0 + w], [x1, h, z1 - w], lining);
  paving(L, 'earth', [x0 + w, z0 + w], [x1 - w, z1 - w], 2, [0.3, 0.29, 0.26], 0.03);
  const bx = (x0 + x1) / 2;
  L.box([bx - 1.6, h, z0], [bx + 1.2, h + 0.75, z1], { tex: 'ashlar', tile: 2.4, tint: 1.12, faces: { top: { ...SLAB, tint: 1.05 } } });
  L.trimBox([bx - 0.32, h + 0.2, z0 + 0.5], [bx - 0.28, h + 1.7, z1 - 0.5], IRONWORK);
  for (const zz of [z0 + 0.5, z1 - 0.5]) L.trimBox([bx - 0.36, h + 0.75, zz - 0.05], [bx - 0.24, h + 1.9, zz + 0.05], TIMBER);
  L.trimBox([bx - 0.36, h + 1.8, z0 + 0.5], [bx - 0.24, h + 1.9, z1 - 0.5], TIMBER);
}

// The masons' yard: open ground behind the cathedral it was building, with the back
// street running through the middle of it.
function works(L) {
  paving(L, 'earth', [YARD.x0, WALL], [YARD.x1, BACK.n], 2, DUST);
  paving(L, 'earth', [YARD.x0, BACK.s], [YARD.x1, RING], 2, DUST);
  lodge(L);
  wallScaffold(L);
  tracingHouse(L);
  unfinished(L);
  kiln(L);
  sawPit(L);
  // Cut stone left along the street side for carting, in stacks a running jump apart,
  // from the tracing house to the kiln.
  const { z0, z1, h, first, step, count, w } = STACK_LINE;
  for (let i = 0; i < count; i++) stoneStack(L, [first + i * step, z0], [first + i * step + w, z1], h);
  cart(L, 52, -204.6, 0.4, 'sacks');
  barrel(L, 37, -214.3, 0);
  sacks(L, 60.5, -188.6, 0.3);
}

// The granary, in the corner: the tallest thing on the north side after the tower. It
// is not entered. Its front has what a great barn has, buttresses that step back as
// they rise, and each step is a pull-up above the last, from the street to the roof.
function granary(L) {
  const { x0, x1, z0, z1, eave, ridge, buttresses, steps } = GRANARY;
  const stone = { ...ASHLAR, tint: 0.92 }, bay = (x1 - x0) / 5, mid = (x0 + x1) / 2;
  L.box([x0, 0, z0], [x1, eave, z1], { ...stone, faces: { top: null, bottom: null, north: null, east: null } });
  L.gable({ x0, x1, z0, z1, y0: eave, ridge, axis: 'x' }, { ...SLATE, faces: { bottom: null, west: stone, east: null } });
  for (const x of buttresses) buttress(L, 'x', x, z1, 1, steps, 1.4);
  // Slits to air the grain in every bay of every floor; in the middle bay the cart door
  // and a hatch over it at each floor, under the hoist.
  for (let i = 0; i < 5; i++) {
    const c = x0 + bay * (i + 0.5);
    for (let s = 0; s < 4; s++) {
      if (i !== 2) picture(L, s === 0 ? 'stoneSlitG' : 'stoneSlit', { axis: 'x', at: z1 + 0.02, c, y0: s * 4, w: 4, h: 4, out: 1, tint: 0.92 });
      else if (s === 0) picture(L, 'stoneGate', { axis: 'x', at: z1 + 0.02, c, y0: 0, w: 4, h: 4, out: 1, tint: 0.92 });
      else picture(L, 'loftHatch', { axis: 'x', at: z1 + 0.02, c, y0: s * 4 + 0.5, w: 1.1, h: 1.6, out: 1 });
    }
    L.trimBox([c - bay / 2 + 0.7, 0, z1], [c + bay / 2 - 0.7, 0.5, z1 + 0.06], { ...ASHLAR, tint: 0.74 });
  }
  L.box([mid - 0.1, eave - 0.9, z1], [mid + 0.1, eave - 0.7, z1 + 1.8], TIMBER);
  brace(L, [mid, eave - 2, z1 + 0.05], [mid, eave - 0.9, z1 + 1.2], TIMBER);
  L.trimBox([mid - 0.02, eave - 2.6, z1 + 1.48], [mid + 0.02, eave - 0.9, z1 + 1.52], ROPE);
  L.trimBox([mid - 0.08, eave - 2.9, z1 + 1.42], [mid + 0.08, eave - 2.6, z1 + 1.58], IRONWORK);
  picture(L, 'loftHatch', { axis: 'z', at: x0 - 0.02, c: (z0 + z1) / 2, y0: eave + 0.8, w: 1.1, h: 1.6, out: -1 });
  lampPost(L, buttresses[0] + 1.1, z1 + 0.65);
  // What was last brought: a cart between two buttresses, sacks between two more.
  cart(L, x1 - 3.4, z1 + 1.2, Math.PI / 2, 'sacks');
  sacks(L, x0 + 2.4, z1 + 0.9, 0.3);
  sacks(L, x0 + 4.3, z1 + 0.8, 1.2);
}

// Lanterns on two house fronts, each where two bays meet, which is clear of whatever
// stands at the foot of either.
function lights(L) {
  wallLantern(L, -59, 3.3, A.s, 0, 1);
  wallLantern(L, DUCT.x1 + SET + (2 * (98 - DUCT.x1 - SET)) / 3, 3.3, B.s, 0, 1);
}

// Refuses anything of this side's that stands in a way which is to be kept clear: the
// ring street, the back street and the street round each of its corners, the castle way
// and the aqueduct's strip. (A spire's eaves 26 m up are over a street, not in it.)
function keepClear(solids) {
  const ways = [
    ['the ring street', -168, 168, RING, RING + 8],
    ['the castle way', WAY.x0, WAY.x1, WALL, RING],
    ["the aqueduct's strip", DUCT.x0, DUCT.x1, WALL, RING],
    ['the back street', -146, 168, BACK.n, BACK.s],
    ['the street round the corner by the chapel', -152, -146, BACK.n, RING],
    ['the street round the corner by the granary', 146, 152, BACK.n, RING],
  ];
  for (const { min, max } of solids) {
    for (const [name, x0, x1, z0, z1] of ways) {
      if (max[1] > 0.05 && min[1] < 12 && Math.min(max[0], x1) - Math.max(min[0], x0) > 0.02 && Math.min(max[2], z1) - Math.max(min[2], z0) > 0.02) {
        throw new Error(`Something on the north side stands in ${name}: ${min.map((v) => v.toFixed(2))} to ${max.map((v) => v.toFixed(2))}`);
      }
    }
  }
}

export function buildNorth(L) {
  const rng = mulberry32(21), solids = L.brushes.length, loose = L.breakables.length;
  rows(L, rng);
  hospital(L, rng);
  works(L);
  granary(L);
  lights(L);
  keepClear([...L.brushes.slice(solids), ...L.breakables.slice(loose).flatMap((thing) => thing.brushes)]);
}
