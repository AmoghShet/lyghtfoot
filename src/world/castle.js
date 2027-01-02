import { normalize, dot } from '../brush.js';
import { shadeOf } from '../level.js';
import { wall, slab, ramp, stairs, flights, slopePlanes, octagon, octagonPlanes, picture, lay, paving, post, brace, wallLantern, candles, brazier, crate,
  ASHLAR, SLAB, SLATE, PLANK, COBBLE, BRICK, SOOT, IRONWORK, CANDLE_LIGHT, EMBER_LIGHT, FLAME_HALO } from './kit.js';
import { table, bench, barrel, sacks, banner, runner, bookcase, OAK, BOARD, DARK_BOARD } from './props.js';
import { GATES, AQUEDUCT } from './perimeter.js';
import { RING, FACE, BED, PIERS, WALL_TOP } from './ring/plan.js';

// The castle, north of the ring on the line of the old wall's north gate.
//
//   ditch        dry, between the ring's wall and the castle: 6 m of flat bed, then a
//                stone slope at 45 degrees up to a berm at the foot of the front curtain
//   outer ward   4 m above the town: gatehouse, stables, barracks, smithy, stores, a dry
//                well, the water tower and its cistern
//   inner ward   10 m above the town, on a sheer revetment: the keep, the great hall,
//                the chapel
//   the way      from the inner ward down through the inner gate, across the outer ward,
//                out by the gatehouse and the bridge, through the ring's wall and down
//                to the ring street: 10 m of fall
//   aqueduct     from the water tower in the outer ward, at the height of the old
//                wall's gallery, over the ditch, the ring and the moat to the turret on
//                the old north wall: it brought the water the canal and the moat held
//
// The castle's outer faces are the edge of the world. What keeps them so:
//   - every outer curtain stands 26 m above the ground inside it, flat, with a lane at
//     least 6 m wide left clear along its foot;
//   - under the head of every one of them is an overhang. Where two walls meet at an
//     inside corner, square or not, whoever runs up one, kicks off it onto the other and
//     runs up that can go on doing it for as long as the walls go on; and every
//     enclosure has inside corners. What stops a climb is something over its head. So
//     each curtain's wall walk is a timber gallery carried 4 m out over the ward on
//     brackets, and where two curtains meet their galleries meet over the corner. A
//     kick carries a body 2.4 m out from a wall while it rises and 2.9 m before it can
//     turn back, so one made from under 4 m of gallery is still under it, and falling,
//     when it comes out;
//   - the keep stands clear of the curtains, and outside it is a plain square: it has
//     no inside corner to climb. Its roof is sunk a storey inside its walls, as a keep's
//     was, under a wall head corbelled in over it as far as the galleries are; the one
//     way out of the roof is a window in the side that looks down the castle's own line.
const AXIS = GATES.north.at;
const WARD = 4, HIGH = 10;
const T = 6;                    // thickness of an outer curtain
const OUTER_TOP = 30, INNER_TOP = 36;
export const CASTLE = {
  // The open ditch; its end walls are as thick as the ring's wall, which they join.
  ditch: { x0: -64, x1: 88, z0: -237, z1: RING.wall.n, foot: -229 },
  outer: { x0: -70, x1: 94, z0: -291, z1: -237 },
  inner: { x0: -41, x1: 66, z0: -341, z1: -285 },
  keep: { x0: AXIS - 16, x1: AXIS + 16, z0: -329, z1: -297, top: 52 },
};
// The front curtain, toward the town: 4 m thick with a walk on top, and a berm 2 m wide
// between its foot and the head of the ditch's slope.
const FRONT = { z0: -243, z1: -239, top: WARD + 8 };
const GATE = { x0: AXIS - 11, x1: AXIS + 11, z0: -249, z1: -229, half: 3, head: 10.5, floor: 12, ceiling: 17, top: 22 };
const INNER_GATE = { x0: AXIS - 9, x1: AXIS + 9, z0: -289, z1: -273, half: 3, head: -287, foot: -267, top: 19 };
const TOWER = 5.5;              // a corner tower: the radius of its eight sides
const JETTY = 4;                // how far a gallery, or the keep's wall head, stands out over the wall below it
const WATER = { x0: AQUEDUCT - 2.7, x1: AQUEDUCT + 2.7, z0: -279, z1: -273.6, t: 0.8, sill: 22, ceiling: 27, top: 31 };
const CHANNEL = { half: 2, floor: 22, crown: 20.4 };

const k = Math.SQRT1_2;
const span = (a, b) => [Math.min(a, b), Math.max(a, b)];

// ---- stone, timber and slate ----
const CURTAIN = { tex: 'ashlarHoles', tile: 4, tint: 0.74, hide: ['bottom'] };
const OLD = { tex: 'ashlarHoles', tile: 4, tint: 0.64, hide: ['bottom'] };
const STONE = { ...ASHLAR, tint: 0.86 };
const PALE = { ...ASHLAR, tint: 1.02 };
const DARK = { ...ASHLAR, tint: 0.7 };
const FLAGS = { ...SLAB, tint: 0.8 };
const YARD = { ...COBBLE, tint: 0.9 };
const MUD = { tex: 'earth', tile: 2, tint: [0.62, 0.66, 0.58] };
const TIMBER = { ...PLANK, tint: 0.5 };
const CEILING = { tex: 'rafters', tile: 2, tint: 0.7 };
const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };
const GRILLE = { tex: 'ironGate', fit: true, tint: 0.85 };

// ---- parts ----

// The planes of an eight-sided spire standing on an octagon of radius `r`.
function spirePlanes(cx, cz, r, y0, height) {
  const planes = [{ n: [0, -1, 0], d: -y0 }];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, c = Math.round(Math.cos(a) * 1e6) / 1e6, s = Math.round(Math.sin(a) * 1e6) / 1e6;
    const n = normalize([c * height, r, s * height]);
    planes.push({ n, d: dot(n, [cx + c * r, y0, cz + s * r]) });
  }
  return planes;
}

// The planes of a hipped roof on a rectangle: four slopes of one pitch, eaves at `y0`.
function hipPlanes([x0, z0], [x1, z1], y0, pitch) {
  const planes = [{ n: [0, -1, 0], d: -y0 }];
  for (const [sx, sz, x, z] of [[1, 0, x1, 0], [-1, 0, x0, 0], [0, 1, 0, z1], [0, -1, 0, z0]]) {
    const n = normalize([sx * pitch, 1, sz * pitch]);
    planes.push({ n, d: dot(n, [x, y0, z]) });
  }
  return planes;
}

// What fills the corner (cx, cz) of a rectangle out to `c` metres along each of its two
// sides, cut at 45 degrees: (sx, sz) say which way the corner points.
function splay(L, cx, cz, sx, sz, c, y0, y1, style) {
  const [x0, x1] = span(cx, cx - sx * c), [z0, z1] = span(cz, cz - sz * c);
  return L.solid([
    { n: [1, 0, 0], d: x1 }, { n: [-1, 0, 0], d: -x0 }, { n: [0, 1, 0], d: y1 }, { n: [0, -1, 0], d: -y0 }, { n: [0, 0, 1], d: z1 }, { n: [0, 0, -1], d: -z0 },
    { n: [-sx * k, 0, -sz * k], d: -(sx * cx + sz * cz - c) * k },
  ], style);
}

// A box given along a wall: `a0..a1` along it, `b0..b1` through it.
const along = (axis, a0, a1, b0, b1, y0, y1) => (axis === 'x' ? [[a0, y0, b0], [a1, y1, b1]] : [[b0, y0, a0], [b1, y1, a1]]);

// The pointed head of a great arch, as kit.js builds a doorway's: stepped blocks in the
// corners of the square opening `a0..a1` under `y1`, through the whole thickness, and the
// carved stone drawn over them on both faces. It is for arches that are not doorways (a
// bridge's, an aqueduct's) or whose floor is not level (the inner gate's), which the
// checks on doorways would not know how to look through.
function archHead(L, axis, b0, b1, a0, a1, y1, style, tint = style.tint ?? 1) {
  const w = a1 - a0, rise = 0.6 * w, spring = y1 - rise, block = { ...style, hide: undefined, show: undefined };
  const c = (rise * rise - (w * w) / 4) / w, R = w / 2 + c;
  const closed = (h) => R - Math.sqrt(R * R - h * h);
  for (const [ha, hb] of [[0.5, 0.75], [0.75, 0.9], [0.9, 1]]) {
    const d = closed(ha * rise);
    L.box(...along(axis, a0, a0 + d, b0, b1, spring + ha * rise, spring + hb * rise), block);
    L.box(...along(axis, a1 - d, a1, b0, b1, spring + ha * rise, spring + hb * rise), block);
  }
  for (const [at, out] of [[b0 - 0.02, -1], [b1 + 0.02, 1]]) picture(L, 'archStone', { axis, at, c: (a0 + a1) / 2, y0: spring, w, h: rise, out, tint });
}

// Merlons along an edge, the size and spacing of the old city's: a metre wide, a metre
// apart, at every even metre, 0.8 m high. `edge` is the outer face they stand flush with
// and `out` the way that face looks; `gaps` are stretches with none.
function merlons(L, axis, edge, out, [a0, a1], y, gaps = []) {
  const [b0, b1] = span(edge, edge - out * 0.5);
  for (let a = Math.ceil((a0 + 0.5) / 2) * 2; a <= a1 - 0.5; a += 2) {
    if (gaps.some(([g0, g1]) => a + 0.5 > g0 && a - 0.5 < g1)) continue;
    L.box(...along(axis, a - 0.5, a + 0.5, b0, b1, y, y + 0.8), ASHLAR);
  }
}

// A flat picture on an upright face that is not square to the compass: centred on
// `[x, z]`, which lies in the face, looking along `n`.
function plaque(L, tex, [x, z], n, y0, w, h, tint = 1) {
  const r = [n[1] * (w / 2), -n[0] * (w / 2)], at = [x + n[0] * 0.03, z + n[1] * 0.03];
  const shade = shadeOf([n[0], 0, n[1]]);
  L.quad(tex, [at[0] - r[0], y0, at[1] - r[1]], [at[0] + r[0], y0, at[1] + r[1]], [at[0] + r[0], y0 + h, at[1] + r[1]], [at[0] - r[0], y0 + h, at[1] - r[1]], undefined, tint * shade);
}

// ---- the ground ----

function ditch(L) {
  const { x0, x1, z0, z1, foot } = CASTLE.ditch;
  L.box([x0, BED - 1, foot], [x1, BED, z1], { ...MUD, show: ['top'] });
  // The slope is clean from end to end: it is there to be slid down and run up.
  ramp(L, { min: [x0, z0], max: [x1, foot], low: BED, high: WARD, rises: '-z', base: BED - 1 }, { ...STONE, show: ['slope'], faces: { slope: { ...SLAB, tint: 0.74 } } });
  // The ring's wall stands on a footing a metre proud of its face: a ledge 3 m above the bed.
  L.box([x0, BED, z1 - 1], [x1, -1, z1], { ...OLD, show: ['top', 'north'], faces: { top: { ...SLAB, tint: 0.7 } } });
  // The ditch's two ends are the ring's wall turned north, as thick as it is. Where each
  // meets the ring's wall the corner is cut at 45 degrees.
  for (const [xa, xb, sx] of [[x0 - 8, x0, -1], [x1, x1 + 8, 1]]) {
    curtain(L, [xa, z0], [xb, z1], OUTER_TOP, -sx);
    splay(L, sx < 0 ? x0 : x1, z1, sx, 1, 6, BED - 1, OUTER_TOP - 3, { ...CURTAIN, show: ['side'] });
    splay(L, sx < 0 ? x0 : x1, z1, sx, 1, 6 + JETTY / k, OUTER_TOP - 3, OUTER_TOP + 2.4, { ...CURTAIN, hide: undefined, show: ['side', 'top', 'bottom'], faces: { top: { ...SLAB, tint: 0.6 }, bottom: SOOT } });
    // Its back stands against the ring's gallery and the end wall's own; what shows of it
    // over the ring's roof, between the two, is drawn as a skin.
    const [b0, b1] = span(sx < 0 ? x0 + JETTY : x1 - JETTY, (sx < 0 ? x0 : x1) - sx * (6 + JETTY / k));
    L.trimBox([b0, WALL_TOP + 0.7, z1 - 0.02], [b1, OUTER_TOP + 2.4, z1], { ...CURTAIN, hide: undefined, show: ['south'] });
  }
}

function wards(L) {
  const o = CASTLE.outer, i = CASTLE.inner, g = INNER_GATE;
  // Each ward's ground lies inside its curtains, which stand on their own footings.
  L.box([o.x0 + T, BED - 1, o.z0 + T], [o.x1 - T, WARD, o.z1], { ...YARD, show: ['top'] });
  // The inner ward stands on a revetment 6 m high: sheer, flush and without a parapet.
  // A run-up from the outer ward reaches its edge only out of a slide; the way up through
  // the inner gate is the slow way beside it. The gate tower stands in a gap in it.
  slab(L, [i.x0 + T, i.z0 + T], [i.x1 - T, i.z1], BED - 1, HIGH, { ...STONE, show: ['top', 'south'], faces: { top: YARD } }, [[g.x0, g.z0, g.x1, i.z1]]);
  L.trimBox([i.x0 + T, HIGH - 0.3, i.z1], [g.x0, HIGH - 0.02, i.z1 + 0.1], PALE);
  L.trimBox([g.x1, HIGH - 0.3, i.z1], [i.x1 - T, HIGH - 0.02, i.z1 + 0.1], PALE);
}

// ---- curtains and towers ----

// A stretch of outer curtain between two corners of its plan; `into` is the side the
// ward is on, +1 or -1 across it. Old stone to three fifths of its height and paler
// stone above, where it was raised; a course at the seam; and along its head a boarded
// gallery under a slate roof, jettied out over the ward on brackets. Nothing leads to
// the gallery, and nothing gets past the underside of it. `ends` carries the gallery
// that much further at either end, round the end of a wall that stops in the open.
function curtain(L, [x0, z0], [x1, z1], top, into, ends = [0, 0]) {
  const seam = Math.round(top * 0.6), axis = x1 - x0 > z1 - z0 ? 'x' : 'z', board = { ...PLANK, tint: 0.42 };
  L.box([x0, BED - 1, z0], [x1, seam, z1], { ...OLD, hide: ['bottom', 'top'] });
  L.box([x0, seam, z0], [x1, top, z1], { ...CURTAIN, hide: ['bottom', 'top'] });
  const [a0, a1] = axis === 'x' ? [x0, x1] : [z0, z1], [b0, b1] = axis === 'x' ? [z0, z1] : [x0, x1];
  const g0 = b0 - (into < 0 ? JETTY : 0.35), g1 = b1 + (into > 0 ? JETTY : 0.35);
  L.box(...along(axis, a0 - ends[0], a1 + ends[1], g0, g1, top, top + 2.4), { ...board, faces: { bottom: SOOT, top: null } });
  const [r0, r1] = along(axis, a0 - ends[0] - 0.3, a1 + ends[1] + 0.3, g0 - 0.3, g1 + 0.3, 0, 0);
  L.gable({ x0: r0[0], x1: r1[0], z0: r0[2], z1: r1[2], y0: top + 2.4, ridge: top + 6.4, axis }, { ...SLATE, faces: { bottom: SOOT, north: board, south: board, east: board, west: board } });
  const face = into > 0 ? b1 : b0, [c0, c1] = span(face, face + into * 0.12);
  L.trimBox(...along(axis, a0 + 0.02, a1 - 0.02, c0, c1, seam - 0.15, seam + 0.15), { ...ASHLAR, tint: 0.92 });
  // The brackets the gallery stands on, 4 m apart; and a loop in the old wall every 16 m.
  for (let a = Math.ceil((a0 + 1) / 4) * 4; a < a1 - 1; a += 4) {
    brace(L, axis === 'x' ? [a, top - JETTY, face] : [face, top - JETTY, a], axis === 'x' ? [a, top, face + into * JETTY] : [face + into * JETTY, top, a], board);
  }
  for (let a = Math.ceil((a0 + 10) / 16) * 16; a < a1 - 10; a += 16) picture(L, 'stoneSlit', { axis, at: face + into * 0.03, c: a, y0: seam - 5, w: 3.4, h: 3.4, out: into, tint: 0.64 });
}

// A corner tower: eight-sided, standing on the middle of the corner it closes, so that
// one side of it looks into the ward across the ward's corner; `into` is the way that
// side looks. It rises 8 m above its curtains (`top`) under a slate spire. The two
// curtains' galleries meet in front of it.
function cornerTower(L, cx, cz, top, into, ground = WARD) {
  L.solid(octagonPlanes(cx, cz, TOWER, BED - 1, top + 8), { ...CURTAIN, hide: ['bottom', 'top'] });
  L.solid(spirePlanes(cx, cz, TOWER + 0.5, top + 8, 11), { ...SLATE, faces: { bottom: SOOT } });
  for (const [y, out, tint] of [[top + 7.2, 0.22, 1], [top + 6.7, 0.12, 0.9], [ground + 1.2, 0.1, 0.7]]) L.trim(octagonPlanes(cx, cz, TOWER + out, y, y + 0.45), { ...ASHLAR, tint });
  // Loops up the side that looks into the ward, a storey apart.
  const n = [into[0] * k, into[1] * k], mid = [cx + n[0] * TOWER, cz + n[1] * TOWER];
  for (let y = ground + 5; y < top - 6; y += 8) plaque(L, 'stoneSlit', mid, n, y, 3.4, 3.4, 0.74);
}

function curtains(L) {
  const o = CASTLE.outer, i = CASTLE.inner;
  // The outer ward: west, east, and north on either side of the inner ward.
  curtain(L, [o.x0, o.z0], [o.x0 + T, o.z1], OUTER_TOP, 1);
  curtain(L, [o.x1 - T, o.z0], [o.x1, o.z1], OUTER_TOP, -1);
  curtain(L, [o.x0 + T, o.z0], [i.x0, o.z0 + T], OUTER_TOP, 1);
  curtain(L, [i.x1, o.z0], [o.x1 - T, o.z0 + T], OUTER_TOP, 1);
  // The inner ward: west, north, east. The two sides run on to the outer ward's north
  // curtain, so that nobody on the inner ward stands beside a lower wall than its own.
  curtain(L, [i.x0, i.z0], [i.x0 + T, i.z1], INNER_TOP, 1, [0, JETTY]);
  curtain(L, [i.x1 - T, i.z0], [i.x1, i.z1], INNER_TOP, -1, [0, JETTY]);
  curtain(L, [i.x0 + T, i.z0], [i.x1 - T, i.z0 + T], INNER_TOP, 1);
  const h = T / 2;
  cornerTower(L, o.x0 + h, FRONT.z0 + h, OUTER_TOP, [1, -1]);
  cornerTower(L, o.x1 - h, FRONT.z0 + h, OUTER_TOP, [-1, -1]);
  cornerTower(L, o.x0 + h, o.z0 + h, OUTER_TOP, [1, 1]);
  cornerTower(L, o.x1 - h, o.z0 + h, OUTER_TOP, [-1, 1]);
  cornerTower(L, i.x0 + h, i.z0 + h, INNER_TOP, [1, 1], HIGH);
  cornerTower(L, i.x1 - h, i.z0 + h, INNER_TOP, [-1, 1], HIGH);
}

// The front curtain, toward the town and the ditch: not an edge of the world, so it is
// low and carries a walk. Merlons stand along its outer edge; the inner edge is open, as
// a wall walk's was. Each stretch has a postern in its middle, onto the berm at the head
// of the slope, and a flight up from the ward beside the gatehouse; the long stretch has
// a second flight at its far end.
function front(L) {
  const { z0, z1, top } = FRONT, { x0, x1 } = CASTLE.ditch, mid = (z0 + z1) / 2;
  const style = { tex: 'ashlarHoles', tile: 4, tint: 0.64, faces: { top: { ...SLAB, tint: 0.85 } } };
  const step = { ...ASHLAR, tint: 0.9 };
  const stretches = [
    { from: x0, to: GATE.x0, seen: [CASTLE.outer.x0 + T / 2 + TOWER, GATE.x0], flights: [[GATE.x0 - 1.5, -1]] },
    { from: GATE.x1, to: x1, seen: [GATE.x1, CASTLE.outer.x1 - T / 2 - TOWER], flights: [[GATE.x1 + 1.5, 1], [AQUEDUCT - CHANNEL.half - 1.5, -1]] },
  ];
  for (const { from, to, seen, flights: ups } of stretches) {
    const postern = (from + to) / 2;
    wall(L, { axis: 'x', at: mid, from, to, y0: WARD, y1: top, thick: z1 - z0, style, openings: [{ at: postern, w: 2, y0: WARD, y1: WARD + 3.6, arch: true, door: true }] });
    paving(L, 'slab', [postern - 1, z0], [postern + 1, z1], 3, 0.6, WARD + 0.02);
    merlons(L, 'x', z1, 1, seen, top, [[AQUEDUCT - CHANNEL.half, AQUEDUCT + CHANNEL.half]]);
    // A course under the walk on both faces, and loops between.
    L.trimBox([seen[0], top - 0.5, z1], [seen[1], top - 0.2, z1 + 0.12], { ...ASHLAR, tint: 0.95 });
    L.trimBox([seen[0], top - 0.5, z0 - 0.12], [seen[1], top - 0.2, z0], { ...ASHLAR, tint: 0.95 });
    for (let x = Math.ceil((seen[0] + 6) / 12) * 12; x < seen[1] - 4; x += 12) {
      if (Math.abs(x - postern) < 4 || Math.abs(x - AQUEDUCT) < 4) continue;
      picture(L, 'stoneSlit', { axis: 'x', at: z1 + 0.03, c: x, y0: WARD + 3.6, w: 3.4, h: 3.4, out: 1, tint: 0.64 });
    }
    // Each flight is two, with a landing between, in solid masonry against the curtain's
    // inner face; `head` is where it reaches the walk and `way` the way it goes down from there.
    for (const [head, way] of ups) {
      const [a0, a1] = span(head, head + way * 13.3);
      flights(L, { min: [a0, z0 - 2], max: [a1, z0], low: WARD, high: top, rises: way > 0 ? '-x' : '+x', count: 2, landing: 1.3, base: WARD, style: step, open: ['north'] });
      const [l0, l1] = span(head, head - way * 1.5);
      L.box([l0, WARD, z0 - 2], [l1, top, z0], { ...step, faces: { top: { ...SLAB, tint: 0.85 } } });
      L.box([l0, top, z0 - 2.02], [l1, top + 0.8, z0 - 1.8], { ...step, tint: 0.95 });
    }
  }
}

// ---- the gatehouse and the bridge ----

// Two towers with the passage between them, standing out into the ditch as far as the
// foot of the slope. Over the passage is the chamber the portcullis was worked from, with
// the portcullis standing in it, drawn up for good; the front curtain's walk goes through
// that chamber from one side to the other.
function gatehouse(L) {
  const { x0, x1, z0, z1, half, head, floor, ceiling, top } = GATE, a0 = AXIS - half, a1 = AXIS + half;
  const face = z1 - 4, slot = face - 1.9;      // the gate's own front, between the towers; the portcullis's slot
  const stone = { ...STONE, hide: ['bottom'] }, paved = { ...stone, faces: { top: FLAGS, east: DARK, west: DARK } };
  // The foot, down to the bed, and the two towers to the chamber's floor.
  L.box([x0, BED - 1, CASTLE.ditch.z0], [x1, WARD, z1], { ...stone, faces: { top: FLAGS } });
  for (const [xa, xb] of [[x0, a0], [a1, x1]]) L.box([xa, WARD, z0], [xb, floor, z1], paved);
  // The passage: an arch at each end, and between them a flat stone ceiling with the
  // holes the gate was defended through.
  for (const z of [z0 + 0.75, face - 0.75]) {
    wall(L, { axis: 'x', at: z, from: a0, to: a1, y0: WARD, y1: floor, thick: 1.5, style: { ...STONE, faces: { top: FLAGS } }, openings: [{ at: AXIS, w: 2 * half, y0: WARD, y1: head, arch: true }] });
  }
  L.box([a0, head, z0 + 1.5], [a1, floor, slot], { ...DARK, faces: { top: FLAGS } });
  for (const z of [-245, -241, -237]) lay(L, 'ironGate', [AXIS - 0.5, z - 0.5], [AXIS + 0.5, z + 0.5], head - 0.015, '-z', 0.55);
  paving(L, 'slab', [a0, z0 - 2], [a1, CASTLE.ditch.z0], 3, 0.7, WARD + 0.02);
  // The drawbridge lies where it was last let down, between the towers; its chains go up
  // to the slots they were wound through.
  paving(L, 'plank', [a0, face], [a1, z1], 2, 0.6, WARD + 0.02);
  for (const x of [a0 + 0.3, a1 - 0.3]) brace(L, [x, WARD + 0.2, z1 - 0.2], [x, floor - 0.4, face], IRONWORK);
  // The portcullis hangs behind the outer arch, its foot above the head of anyone
  // jumping, and stands up through its slot into the chamber.
  L.box([a0, 8.3, slot + 0.1], [a1, floor + 2.8, slot + 0.25], GRILLE);
  wallLantern(L, a1, 7.4, -241, -1, 0, { radius: 9 });

  // The chamber: one room from tower to tower behind the gate's front, with a doorway
  // onto the walk at either side and a window over the ward.
  const inner = { ...DARK, faces: { top: null } };
  for (const [x, out] of [[x0 + 0.5, 'west'], [x1 - 0.5, 'east']]) {
    wall(L, { axis: 'z', at: x, from: z0, to: face, y0: floor, y1: ceiling, thick: 1, style: { ...inner, faces: { [out]: STONE, top: null } },
      openings: [{ at: (FRONT.z0 + FRONT.z1) / 2, w: 2, y0: floor, y1: floor + 3.4, arch: true }] });
  }
  wall(L, { axis: 'x', at: z0 + 0.5, from: x0 + 1, to: x1 - 1, y0: floor, y1: ceiling, thick: 1, style: { ...inner, faces: { north: STONE, top: null } },
    openings: [{ at: AXIS, w: 1.6, y0: floor + 1, y1: floor + 3.6, arch: true }] });
  L.box([x0 + 1, floor, face - 1], [x1 - 1, ceiling, face], { ...inner, faces: { south: STONE, top: null } });
  L.box([x0, ceiling, z0], [x1, ceiling + 0.5, face], { ...STONE, hide: ['top'], faces: { bottom: CEILING } });
  // The windlass over the portcullis: a drum on two posts, and the ropes down from it.
  for (const x of [a0 - 0.5, a1 + 0.1]) L.box([x, floor, slot - 0.05], [x + 0.4, floor + 3.6, slot + 0.4], TIMBER);
  L.box([a0 - 0.1, floor + 3.1, slot], [a1 + 0.1, floor + 3.5, slot + 0.35], { ...PLANK, tint: 0.62 });
  for (const x of [a0 + 1, a1 - 1]) L.trimBox([x - 0.03, floor + 2.8, slot + 0.14], [x + 0.03, floor + 3.1, slot + 0.2], ROPE);
  // What the watch kept there.
  bench(L, [x0 + 2, z0 + 1.1], [x0 + 6, z0 + 1.5], 0.45, floor);
  barrel(L, x1 - 1.7, z0 + 1.7, floor);
  barrel(L, x1 - 1.7, face - 1.7, floor);
  crate(L, x0 + 1.8, face - 1.8, 1.0, 0.2, floor);
  for (const x of [x0 + 4, x1 - 4]) picture(L, 'toolRack', { axis: 'x', at: face - 1.03, c: x, y0: floor + 1.4, w: 2, h: 1, out: -1 });
  wallLantern(L, x1 - 5, floor + 2.6, z0 + 1, 0, 1, { radius: 9, color: CANDLE_LIGHT });
  // The towers above the chamber, each under its own roof, and a lower roof between.
  for (const [xa, xb] of [[x0, a0], [a1, x1]]) {
    L.box([xa, floor, face], [xb, top, z1], { ...stone, hide: ['bottom', 'top'] });
    L.box([xa, ceiling + 0.5, z0], [xb, top, face], { ...stone, hide: ['bottom', 'top'] });
    // Hipped, so that its ridge stops short of the tower's front: from a gable's end the
    // head of the ring's wall, across the ditch, would be a jump and a run-up away.
    L.solid(hipPlanes([xa - 0.3, z0 - 0.3], [xb + 0.3, z1 + 0.3], top, 0.8), { ...SLATE, faces: { bottom: SOOT } });
    L.trimBox([xa - 0.12, top - 0.5, z0 - 0.12], [xb + 0.12, top - 0.1, z1 + 0.12], PALE);
  }
  L.gable({ x0: a0, x1: a1, z0: z0 + 0.02, z1: face - 0.02, y0: ceiling + 0.5, ridge: ceiling + 2.6, axis: 'z' }, { ...SLATE, faces: { bottom: SOOT, north: STONE, south: STONE } });
  // Loops in the towers' fronts and flanks; the castle's banners either side of the gate.
  for (const x of [(x0 + a0) / 2, (a1 + x1) / 2]) {
    for (const y of [WARD + 1.5, floor + 0.4, ceiling + 0.9]) picture(L, 'stoneSlit', { axis: 'x', at: z1 + 0.02, c: x, y0: y, w: 3.4, h: 3.4, out: 1, tint: 0.86 });
    picture(L, 'stoneSlit', { axis: 'x', at: z0 - 0.02, c: x, y0: ceiling + 0.9, w: 3.4, h: 3.4, out: -1, tint: 0.86 });
    banner(L, { axis: 'x', at: z1 + 0.03, c: x + (x < AXIS ? 2.6 : -2.6), top: floor - 0.6, w: 1.1, out: 1 });
  }
  for (const [x, out] of [[x0 - 0.02, -1], [x1 + 0.02, 1]]) {
    for (const z of [z0 + 3, face + 2]) picture(L, 'stoneSlit', { axis: 'z', at: x, c: z, y0: ceiling + 0.9, w: 3.4, h: 3.4, out, tint: 0.86 });
  }
  L.trimBox([x0 - 0.1, floor - 0.3, z0 - 0.1], [x1 + 0.1, floor - 0.02, z1 + 0.1], PALE);
}

// The bridge from the gate in the ring's wall: one arch over the bed of the ditch, with
// a parapet either side.
function bridge(L) {
  const z0 = GATE.z1, z1 = CASTLE.ditch.z1, x0 = AXIS - 4, x1 = AXIS + 4, stone = { ...STONE, tint: 0.8 };
  L.box([x0, WARD - 0.6, z0], [x1, WARD, z1], { ...stone, faces: { top: FLAGS, bottom: SOOT } });
  archHead(L, 'z', x0, x1, z0, z1, WARD - 0.6, stone);
  for (const [xa, xb] of [[x0 - 0.02, x0 + 0.4], [x1 - 0.4, x1 + 0.02]]) L.box([xa, WARD, z0], [xb, WARD + 0.9, z1], { ...ASHLAR, tint: 1.02 });
  // The road goes on through the gate in the ring's wall.
  paving(L, 'slab', [x0, z1], [x1, RING.rowB.n], 3, 0.7, WARD + 0.02);
}

// The way down to the town, from the gate in the ring's wall to the ring's back street:
// a causeway ramp with a low wall either side, its middle clear.
function way(L) {
  const x0 = AXIS - 6, x1 = AXIS + 6, z0 = RING.rowB.n, z1 = RING.back.n;
  ramp(L, { min: [x0, z0], max: [x1, z1], low: 0, high: WARD, rises: '-z', base: -1 }, { ...STONE, tint: 0.8, hide: ['bottom'], faces: { slope: YARD } });
  for (const [xa, xb] of [[x0 - 0.02, x0 + 0.4], [x1 - 0.4, x1 + 0.02]]) {
    L.solid(slopePlanes({ min: [xa, z0 + 0.02], max: [xb, z1], low: 0.9, high: WARD + 0.9, rises: '-z', base: -1 }), { ...ASHLAR, tint: 1.02, hide: ['bottom'] });
  }
}

// ---- the inner gate ----

// Two towers on the edge of the inner ward with the way up between them: a ramp, 6 m of
// rise in 20 m, which begins in the outer ward and ends level with the inner one, under
// the gate's arch. Between the towers the ramp is open to the sky, as a gate's approach
// was, to be shot down into: so whoever leaps from the keep's window, which looks straight
// down this line, comes down on the ramp and not on a roof.
function innerGate(L) {
  const { x0, x1, z0, z1, half, head, foot, top } = INNER_GATE, a0 = AXIS - half, a1 = AXIS + half, crown = 15.5;
  const stone = { ...STONE, hide: ['bottom'] };
  ramp(L, { min: [a0, head], max: [a1, foot], low: WARD, high: HIGH, rises: '-z', base: BED - 1 }, { ...stone, faces: { slope: FLAGS } });
  L.box([a0, BED - 1, z0], [a1, HIGH, head], { ...FLAGS, show: ['top'] });
  for (const [xa, xb, lip] of [[x0, a0, [0.3, 0]], [a1, x1, [0, 0.3]]]) {
    L.box([xa, BED - 1, z0], [xb, top, z1], { ...stone, hide: ['bottom', 'top'], faces: { east: DARK, west: DARK } });
    // Each tower's roof is flush with its face over the ramp: nothing overhangs the way.
    L.gable({ x0: xa - lip[0], x1: xb + lip[1], z0: z0 - 0.3, z1: z1 + 0.3, y0: top, ridge: top + 3.2, axis: 'z' }, { ...SLATE, faces: { bottom: SOOT, north: STONE, south: STONE } });
    L.trimBox([xa - (lip[0] ? 0.12 : -0.02), top - 0.5, z0 - 0.12], [xb + (lip[1] ? 0.12 : -0.02), top - 0.1, z1 + 0.12], PALE);
  }
  wall(L, { axis: 'x', at: z0 + 0.75, from: a0, to: a1, y0: HIGH, y1: top - 1, thick: 1.5, style: { ...STONE, faces: { top: FLAGS } }, openings: [{ at: AXIS, w: 2 * half, y0: HIGH, y1: crown, arch: true }] });
  wallLantern(L, a0, 12.6, -280, 1, 0, { radius: 9 });
  for (const x of [(x0 + a0) / 2, (a1 + x1) / 2]) {
    for (const y of [WARD + 1.5, HIGH + 2]) picture(L, 'stoneSlit', { axis: 'x', at: z1 + 0.02, c: x, y0: y, w: 3.4, h: 3.4, out: 1, tint: 0.86 });
    banner(L, { axis: 'x', at: z1 + 0.03, c: x, top: top - 1, w: 1.1, out: 1 });
    picture(L, 'stoneSlit', { axis: 'x', at: z0 - 0.02, c: x, y0: HIGH + 2.5, w: 3.4, h: 3.4, out: -1, tint: 0.86 });
  }
}

// ---- the keep ----

// The keep: 32 m square on the castle's line, its walls 3 m thick. Below the first floor
// it is solid. It is entered at the first floor by a stair up its east face, and a stair
// goes up round the inside of its north, west and east walls, a flight and a gallery at
// a time, through two tall halls to the roof.
//   f1, f2    the floors of the two halls;  g1, g2  the galleries half-way up each
//   roof      the roof, sunk a storey inside the walls: a keep's roof was, so that the
//             walls stood up round it. The walls' head is corbelled in over it (`corbel`
//             is the underside), and the head, its parapet and the turrets on the
//             corners are out of reach. The one way out is the great window in the south
//             wall, over the castle's own line. It is 2 m wide in a wall 3 m thick: a
//             body can leave it no more than 25 degrees off the line south, which at
//             any speed a run on the roof gives comes down short of the west curtain
// Outside, the keep is four flat faces and four square corners, with nothing standing
// out from them that is solid: a wall to run along, and no corner to climb.
const KEEP = { ...CASTLE.keep, t: 3, f1: 16, g1: 22, f2: 29, g2: 35, roof: 42, corbel: 47.5, head: 51, turret: 3.2, stair: 2, door: -320.5 };

// A handrail along an open edge, standing on `y`: solid, as anything drawn as a rail is.
// Its posts are drawn only.
function rail(L, axis, at, [a0, a1], y, style = { ...PLANK, tint: 0.4 }) {
  L.fitting(() => L.box(...along(axis, a0, a1, at - 0.03, at + 0.03, y + 0.88, y + 0.95), style));
  const posts = Math.max(2, Math.round((a1 - a0) / 1.3) + 1);
  for (let i = 0; i < posts; i++) {
    const a = a0 + 0.04 + ((a1 - a0 - 0.08) * i) / (posts - 1);
    L.trimBox(...along(axis, a - 0.03, a + 0.03, at - 0.03, at + 0.03, y, y + 0.88), style);
  }
}

function keep(L) {
  const { x0, x1, z0, z1, t, f1, g1, f2, g2, roof, corbel, head, turret, stair, door } = KEEP;
  const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t, mid = (z0 + z1) / 2;
  const inside = { ...ASHLAR, tint: 0.72 }, walk = { ...SLAB, tint: 0.7 };
  const faced = (...out) => ({ ...inside, faces: { ...Object.fromEntries(out.map((name) => [name, STONE])), top: walk } });
  const window = (at, floor, w = 1.4) => ({ at, w, y0: floor + 1.2, y1: floor + 4.6, arch: true });

  // The four walls. The north and west ones, which look out of the castle, have no
  // opening in them; the south one has the halls' windows and the great window of the
  // roof; the east one the door and the upper hall's windows.
  L.box([x0, HIGH, z0], [x1, head, iz0], { ...faced('north', 'west', 'east'), hide: ['bottom'] });
  L.box([x0, HIGH, iz0], [ix0, head, iz1], { ...faced('west'), hide: ['bottom'] });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: HIGH, y1: head, thick: t, style: faced('south', 'west', 'east'),
    openings: [window(AXIS - 6, f1), window(AXIS + 6, f1), window(AXIS - 6, f2), window(AXIS + 6, f2), { at: AXIS, w: 2, y0: roof + 0.9, y1: corbel - 0.2, arch: true }] });
  wall(L, { axis: 'z', at: x1 - t / 2, from: iz0, to: iz1, y0: HIGH, y1: head, thick: t, style: faced('east'),
    openings: [{ at: door, w: 2, y0: f1, y1: f1 + 3.6, arch: true, door: true }, window(mid - 5.3, f2), window(mid + 5.3, f2)] });
  // The walls' head is corbelled in over the roof, on a row of corbels. On it a parapet
  // of merlons of a keep's own size, and on each corner a turret, corbelled out.
  const j = JETTY, ledge = { ...STONE, faces: { bottom: { ...ASHLAR, tint: 0.5 }, top: walk } };
  L.box([ix0, corbel, iz0], [ix1, head, iz0 + j], ledge);
  L.box([ix0, corbel, iz1 - j], [ix1, head, iz1], ledge);
  L.box([ix0, corbel, iz0 + j], [ix0 + j, head, iz1 - j], ledge);
  L.box([ix1 - j, corbel, iz0 + j], [ix1, head, iz1 - j], ledge);
  // The walk on it has a low wall along its inner edge.
  for (const z of [iz0 + j - 0.5, iz1 - j]) L.box([ix0 + j - 0.5, head, z], [ix1 - j + 0.5, head + 1, z + 0.5], STONE);
  for (const x of [ix0 + j - 0.5, ix1 - j]) L.box([x, head, iz0 + j], [x + 0.5, head + 1, iz1 - j], STONE);
  for (let a = -10.5; a <= 10.5; a += 3) {
    if (Math.abs(a) > 2) L.trimBox([AXIS + a - 0.25, corbel - 0.9, iz1 - 1.2], [AXIS + a + 0.25, corbel, iz1], { ...ASHLAR, tint: 0.8 });
    L.trimBox([AXIS + a - 0.25, corbel - 0.9, iz0], [AXIS + a + 0.25, corbel, iz0 + 1.2], { ...ASHLAR, tint: 0.8 });
    for (const [xa, xb] of [[ix0, ix0 + 1.2], [ix1 - 1.2, ix1]]) L.trimBox([xa, corbel - 0.9, mid + a - 0.25], [xb, corbel, mid + a + 0.25], { ...ASHLAR, tint: 0.8 });
  }
  for (let i = 0; i < 8; i++) {
    const a = -11.5 + 3 * i;
    for (const z of [z0, z1 - 0.6]) L.box([AXIS + a, head, z], [AXIS + a + 2, head + 1.6, z + 0.6], STONE);
    for (const x of [x0, x1 - 0.6]) L.box([x, head, mid + a], [x + 0.6, head + 1.6, mid + a + 2], STONE);
  }
  for (const cx of [x0, x1]) {
    for (const cz of [z0, z1]) {
      L.solid(octagonPlanes(cx, cz, turret, corbel, head + 4), { ...STONE, tint: 0.9, hide: ['top'], faces: { bottom: { ...ASHLAR, tint: 0.5 } } });
      L.solid(spirePlanes(cx, cz, turret + 0.35, head + 4, 7), { ...SLATE, faces: { bottom: SOOT } });
      L.trim(octagonPlanes(cx, cz, turret + 0.16, head + 3.3, head + 3.7), PALE);
      // What carries it: three courses, each standing further out than the one below.
      for (const [r, y] of [[turret * 0.75, corbel - 0.5], [turret * 0.5, corbel - 1], [turret * 0.25, corbel - 1.5]]) L.trim(octagonPlanes(cx, cz, r, y, y + 0.5), { ...ASHLAR, tint: 0.8 });
    }
  }

  // Floors: the solid foot, the upper hall's floor and the roof, the last two with the
  // well of the flight that comes up through them.
  const up = mid + 1.1, well = [up - 5.2, up];          // where a flight along the west or east wall ends, and the hole over its head
  const boards = { ...PLANK, tint: 0.66, faces: { bottom: CEILING } };
  L.box([ix0, HIGH, iz0], [ix1, f1, iz1], { ...FLAGS, show: ['top'] });
  slab(L, [ix0, iz0], [ix1, iz1], f2 - 0.5, f2, boards, [[ix0, well[0], ix0 + stair, well[1]]]);
  slab(L, [ix0, iz0], [ix1, iz1], roof - 0.5, roof, { ...SLAB, tint: 0.58, faces: { bottom: CEILING } }, [[ix1 - stair, well[0], ix1, well[1]]]);

  // The stair. In each hall: a flight along the north wall to a gallery in a corner,
  // and a flight from the gallery along a side wall to the floor above.
  const timber = { ...PLANK, tint: 0.55 };
  const flight = (min, max, low, high, rises, open, on) => flights(L, { min, max, low, high, rises, count: 2, landing: 1.3, thick: 0.3, style: timber, open: [open], on });
  const deck = (xa, xb, y) => {
    L.box([xa, y - 0.3, iz0], [xb, y, iz0 + stair], { ...PLANK, tint: 0.66, faces: { bottom: SOOT } });
    for (let x = xa + 1; x < xb; x += 2.5) brace(L, [x, y - 1.5, iz0], [x, y - 0.3, iz0 + 1.2], { ...PLANK, tint: 0.4 });
  };
  flight([ix0 + 10.5, iz0], [ix1 - 5, iz0 + stair], f1, g1, '-x', 'south', f1);
  deck(ix0, ix0 + 10.5, g1);
  rail(L, 'x', iz0 + stair - 0.03, [ix0 + stair, ix0 + 10.5], g1);
  flight([ix0, iz0 + stair], [ix0 + stair, up], g1, f2, '+z', 'east', f1);
  rail(L, 'z', ix0 + stair + 0.03, well, f2);
  rail(L, 'x', well[0] - 0.03, [ix0, ix0 + stair], f2);
  flight([ix0 + 4.5, iz0], [ix0 + 15, iz0 + stair], f2, g2, '+x', 'south', f2);
  deck(ix0 + 15, ix1, g2);
  rail(L, 'x', iz0 + stair - 0.03, [ix0 + 15, ix1 - stair], g2);
  flight([ix1 - stair, iz0 + stair], [ix1, up], g2, roof, '+z', 'west', f2);
  // On the roof the well has a low stone parapet on its two open sides.
  L.box([ix1 - stair - 0.2, roof, well[0] - 0.2], [ix1 - stair, roof + 0.8, well[1]], { ...ASHLAR, tint: 0.95 });
  L.box([ix1 - stair, roof, well[0] - 0.2], [ix1, roof + 0.8, well[0]], { ...ASHLAR, tint: 0.95 });

  // What carries the floors: in the lower hall two stone piers under a great beam, in
  // the upper one two posts under another.
  for (const z of [mid - 4.7, mid + 4.7]) {
    L.box([AXIS - 0.7, f1, z - 0.7], [AXIS + 0.7, f2 - 1.3, z + 0.7], { ...ASHLAR, tint: 0.8 });
    for (const [y, h, tint] of [[f1, 0.5, 0.66], [f2 - 1.85, 0.5, 0.95]]) L.trimBox([AXIS - 0.82, y, z - 0.82], [AXIS + 0.82, y + h, z + 0.82], { ...ASHLAR, tint });
    L.box([AXIS - 0.3, f2, z - 0.3], [AXIS + 0.3, roof - 1.2, z + 0.3], TIMBER);
    for (const dz of [-1, 1]) brace(L, [AXIS, roof - 2.6, z + dz * 0.3], [AXIS, roof - 1.2, z + dz * 1.7], TIMBER);
  }
  L.box([AXIS - 0.4, f2 - 1.3, iz0], [AXIS + 0.4, f2 - 0.5, iz1], TIMBER);
  L.box([AXIS - 0.35, roof - 1.2, iz0], [AXIS + 0.35, roof - 0.5, iz1], TIMBER);

  // The way in: a stone stair up the east face from the court, in two flights, to a
  // landing before the door, under a penthouse roof. The door is north of the middle,
  // so that whoever comes in by it runs between the piers and not into one.
  const step = { ...ASHLAR, tint: 0.92 };
  flights(L, { min: [x1, door + 2], max: [x1 + 2.4, door + 16], low: HIGH, high: f1, rises: '-z', count: 2, landing: 1.3, base: HIGH, style: step, open: ['east'] });
  L.box([x1, HIGH, door - 2], [x1 + 2.4, f1, door + 2], { ...step, faces: { top: FLAGS } });
  L.box([x1 + 2.2, f1, door - 2], [x1 + 2.42, f1 + 0.8, door + 2], { ...step, tint: 0.98 });
  L.box([x1, f1, door - 2.02], [x1 + 2.2, f1 + 0.8, door - 1.8], { ...step, tint: 0.98 });
  L.solid(slopePlanes({ min: [x1, door - 2.4], max: [x1 + 2.9, door + 2.4], low: f1 + 4.1, high: f1 + 5.2, rises: '-x', thick: 0.2 }), { ...SLATE, faces: { bottom: CEILING } });
  for (const z of [door - 1.9, door + 1.9]) post(L, x1 + 2.31, z, f1 + 0.8, f1 + 4.15, TIMBER);
  wallLantern(L, x1, HIGH + 3, door + 17.2, 1, 0, { radius: 9 });

  // The lower hall was the guard's: a table and its benches, arms on the walls, stores
  // under the stair. Each hall has its hearth in the east wall, the one wall with no
  // stair against it at that height, one over the other.
  const hearth = (floor) => {
    L.box([ix1 - 0.6, floor, mid - 1.6], [ix1, floor + 2.5, mid + 1.6], { ...ASHLAR, tint: 1.0 });
    L.trimBox([ix1 - 0.8, floor + 2.5, mid - 1.8], [ix1, floor + 2.72, mid + 1.8], { ...ASHLAR, tint: 1.12 });
    L.quad('furnace', [ix1 - 0.62, floor + 0.15, mid - 0.9], [ix1 - 0.62, floor + 0.15, mid + 0.9], [ix1 - 0.62, floor + 1.6, mid + 0.9], [ix1 - 0.62, floor + 1.6, mid - 0.9]);
    L.lamp(ix1 - 1.8, floor + 1.2, mid, 10, EMBER_LIGHT);
  };
  hearth(f1);
  table(L, [-22, iz1 - 6.5], [-16, iz1 - 5.5], { goods: ['goodsFood', 'goodsWares'], y: f1 });
  bench(L, [-21.7, iz1 - 7.2], [-16.3, iz1 - 6.85], 0.45, f1);
  bench(L, [-21.7, iz1 - 5.15], [-16.3, iz1 - 4.8], 0.45, f1);
  for (const x of [AXIS - 11, AXIS, AXIS + 11]) picture(L, 'toolRack', { axis: 'x', at: iz1 - 0.03, c: x, y0: f1 + 1.4, w: 2, h: 1, out: -1 });
  for (const z of [mid + 3, mid + 8]) picture(L, z < mid + 5 ? 'tapestry' : 'tapestryNight', { axis: 'z', at: ix0 + 0.03, c: z, y0: f1 + 1.4, w: 2.4, h: 3.6, out: 1 });
  for (const z of [mid - 4.7, mid + 4.7]) {
    banner(L, { axis: 'z', at: AXIS + 0.7, c: z, top: f1 + 9, w: 0.9, out: 1 });
    banner(L, { axis: 'z', at: AXIS - 0.7, c: z, top: f1 + 9, w: 0.9, out: -1 });
  }
  barrel(L, ix0 + 12.2, iz0 + 0.6, f1);
  barrel(L, ix0 + 13, iz0 + 0.7, f1);
  crate(L, ix0 + 14.2, iz0 + 0.7, 1.0, 0.2, f1);
  sacks(L, ix1 - 0.9, iz1 - 0.8, 0.5, f1);
  crate(L, ix1 - 0.8, iz1 - 2.2, 0.9, 0.3, f1);
  wallLantern(L, ix0, f1 + 2.8, mid - 4, 1, 0, { radius: 9, color: CANDLE_LIGHT });
  table(L, [-10, iz1 - 6.5], [-4, iz1 - 5.5], { goods: ['goodsFood'], y: f1 });
  bench(L, [-9.7, iz1 - 7.2], [-4.3, iz1 - 6.85], 0.45, f1);
  // Cots along the west wall, south of the stair, and two stands of arms by the door.
  for (const z of [iz1 - 9.4, iz1 - 7.2, iz1 - 5, iz1 - 2.8]) bench(L, [ix0 + 0.2, z], [ix0 + 2.2, z + 0.9], 0.5, f1);
  for (const z of [door - 4.4, door + 2.6]) {
    L.breakable('wood', () => L.box([ix1 - 0.5, f1, z], [ix1 - 0.1, f1 + 1.5, z + 1.8], { ...PLANK, tint: 0.5, faces: { west: { tex: 'toolRack', fit: true } } }));
  }
  // The upper hall was the lord's chamber: the bed against the south wall between the
  // windows, a table by the books on the west wall, the hearth over the one below.
  hearth(f2);
  L.breakable('wood', () => {
    L.box([AXIS - 1.3, f2, iz1 - 2.7], [AXIS + 1.3, f2 + 0.6, iz1 - 0.15], { ...OAK, faces: { top: { tex: 'carpet', tile: 2, tint: 0.9 } } });
    L.box([AXIS - 1.4, f2, iz1 - 0.15], [AXIS + 1.4, f2 + 1.9, iz1], OAK);
  });
  L.quad('carpet', [AXIS - 2.2, f2 + 0.02, iz1 - 6.5], [AXIS + 2.2, f2 + 0.02, iz1 - 6.5], [AXIS + 2.2, f2 + 0.02, iz1 - 2.9], [AXIS - 2.2, f2 + 0.02, iz1 - 2.9], [0, 0, 2, 2]);
  candles(L, AXIS + 2.1, iz1 - 0.6, f2, 8);
  table(L, [ix0 + 2.6, iz1 - 8.6], [ix0 + 3.6, iz1 - 4.6], { goods: ['goodsWares'], y: f2 });
  bench(L, [ix0 + 4.2, iz1 - 8.2], [ix0 + 4.6, iz1 - 5], 0.45, f2);
  for (const [za, zb] of [[iz1 - 9, iz1 - 5.5], [iz1 - 4.5, iz1 - 1]]) bookcase(L, { axis: 'z', at: ix0, from: za, to: zb, out: 1, y: f2 });
  crate(L, AXIS - 3.2, iz1 - 0.7, 0.9, 0.1, f2);
  for (const x of [ix1 - 8, ix1 - 4]) picture(L, x < ix1 - 6 ? 'tapestryNight' : 'tapestry', { axis: 'x', at: iz0 + 0.03, c: x, y0: f2 + 1.2, w: 2.4, h: 3.6, out: 1 });
  picture(L, 'fresco', { axis: 'x', at: iz1 - 0.03, c: AXIS, y0: f2 + 5.2, w: 8, h: 4, out: -1 });
  table(L, [AXIS + 3.5, mid - 2.5], [AXIS + 4.5, mid + 2.5], { goods: ['goodsFood', 'goodsWares'], y: f2 });
  bench(L, [AXIS + 2.7, mid - 2.2], [AXIS + 3.05, mid + 2.2], 0.45, f2);
  bench(L, [AXIS + 4.95, mid - 2.2], [AXIS + 5.3, mid + 2.2], 0.45, f2);
  bookcase(L, { axis: 'x', at: iz0, from: ix1 - 9, to: ix1 - 5, out: 1, y: f2 });
  crate(L, ix1 - 3.6, iz0 + 0.7, 1.0, 0.15, f2);
  crate(L, AXIS + 3.2, iz1 - 0.7, 0.9, -0.2, f2);
  // On the roof, what the watch left by the window.
  barrel(L, AXIS - 4.2, iz1 - 0.6, roof);
  crate(L, AXIS + 4.4, iz1 - 0.7, 0.9, 0.3, roof);
  bench(L, [AXIS + 6, iz1 - 0.6], [AXIS + 9, iz1 - 0.2], 0.45, roof);

  // Outside: a plinth, a course at each floor, a flat buttress at each corner and in the
  // middle of each face, as such a keep has, all of it a hand's width deep and drawn
  // only; loops in the two faces that have no windows.
  for (const [y, h, out, tint] of [[HIGH, 1.3, 0.12, 0.7], [f1 - 0.3, 0.3, 0.08, 1], [f2 - 0.3, 0.3, 0.08, 1], [roof - 0.3, 0.3, 0.08, 1], [corbel - 0.4, 0.4, 0.12, 1]]) {
    const style = { ...ASHLAR, tint };
    L.trimBox([x0 + 0.02, y, z0 - out], [x1 - 0.02, y + h, z0], style);
    L.trimBox([x0 - out, y, z0 + 0.02], [x0, y + h, z1 - 0.02], style);
    L.trimBox([x0 + 0.02, y, z1], [x1 - 0.02, y + h, z1 + out], style);
    // The east face's plinth and first course are behind the stair.
    if (y > f1) L.trimBox([x1, y, z0 + 0.02], [x1 + out, y + h, z1 - 0.02], style);
  }
  const strip = { ...ASHLAR, tint: 0.93 };
  for (const a of [-14.5, 0, 14.5]) {
    const w = a === 0 ? 1.2 : 1.5;
    L.trimBox([AXIS + a - w, HIGH + 1.3, z0 - 0.1], [AXIS + a + w, corbel - 0.4, z0], strip);
    L.trimBox([x0 - 0.1, HIGH + 1.3, mid + a - w], [x0, corbel - 0.4, mid + a + w], strip);
    if (a !== 0) L.trimBox([AXIS + a - w, HIGH + 1.3, z1], [AXIS + a + w, corbel - 0.4, z1 + 0.1], strip);
    if (a !== 0) L.trimBox([x1, f1 + 6, mid + a - w], [x1 + 0.1, corbel - 0.4, mid + a + w], strip);
  }
  for (const floor of [f1, f2, roof - 1.2]) {
    for (const a of [-7, 7]) {
      picture(L, 'stoneSlit', { axis: 'x', at: z0 - 0.02, c: AXIS + a, y0: floor + 0.4, w: 3.4, h: 3.4, out: -1, tint: 0.86 });
      picture(L, 'stoneSlit', { axis: 'z', at: x0 - 0.02, c: mid + a, y0: floor + 0.4, w: 3.4, h: 3.4, out: -1, tint: 0.86 });
    }
  }
}

// ---- the great hall ----

// One open hall under a timber roof, 44 m by 16 m. At its low (west) end a passage runs
// across it from the south door to the north one, behind a screen, with a gallery over
// it; at its high (east) end is the dais, with a door of its own toward the chapel. The
// roof is framed as such a roof was: a tie beam across the hall at every bay, a crown
// post on each, and a purlin from post to post down the hall's length. The gallery is
// within a pull-up of the first tie, and the ties of the purlin: the long way down the
// hall, 11 m up.
const HALL = { x0: 10, x1: 54, z0: -328, z1: -312, t: 1, eave: 18, gallery: 14, tie: 17.75, purlin: 21.5 };
const TIES = [15.3, 21.75, 28.2, 34.65, 41.1, 47.55];

function hall(L) {
  const { x0, x1, z0, z1, t, eave, gallery, tie, purlin } = HALL;
  const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t, zm = (z0 + z1) / 2, pitch = 0.95;
  const inside = { ...ASHLAR, tint: 0.76 }, gutter = { ...SLAB, tint: 0.72 };
  const faced = (...out) => ({ ...inside, faces: { ...Object.fromEntries(out.map((name) => [name, STONE])), top: gutter } });
  const doorway = (at) => ({ at, w: 2, y0: HIGH, y1: HIGH + 3.6, arch: true, door: true });
  const window = (at) => ({ at, w: 1.4, y0: HIGH + 1.2, y1: HIGH + 4.6, arch: true });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: HIGH, y1: eave, thick: t, style: faced('south', 'east', 'west'), openings: [doorway(14), window(26), window(38), doorway(50)] });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: HIGH, y1: eave, thick: t, style: faced('north', 'east', 'west'), openings: [doorway(14)] });
  L.box([x0, HIGH, iz0], [ix0, eave, iz1], { ...faced('west'), hide: ['bottom', 'top'] });
  L.box([ix1, HIGH, iz0], [x1, eave, iz1], { ...faced('east'), hide: ['bottom', 'top'] });
  // The roof stands on the inner half of the walls: the outer half of each long wall's
  // top is a stone gutter, a ledge the length of the hall. The gables stand above the slates.
  const ridge = eave + (zm - z0 - 0.65) * pitch, slate = { ...SLATE, faces: { slope: SLATE, bottom: CEILING } };
  L.solid(slopePlanes({ min: [x0 + 0.02, z0 + 0.5], max: [x1 - 0.02, zm - 0.15], low: eave, high: ridge, rises: '+z', thick: 0.35 }), slate);
  L.solid(slopePlanes({ min: [x0 + 0.02, zm + 0.15], max: [x1 - 0.02, z1 - 0.5], low: eave, high: ridge, rises: '-z', thick: 0.35 }), slate);
  L.box([ix0, ridge - 0.35, zm - 0.15], [ix1, ridge + 0.06, zm + 0.15], { tex: 'flat', tile: 1, tint: [0.2, 0.22, 0.2], faces: { bottom: CEILING } });
  for (const [xa, xb, out] of [[x0, ix0, 'west'], [ix1, x1, 'east']]) {
    L.gable({ x0: xa, x1: xb, z0, z1, y0: eave, ridge: eave + (zm - z0) * pitch, axis: 'x' }, { ...inside, faces: { [out]: STONE, slope: gutter, bottom: null } });
  }
  L.box([31, eave, z0 + 0.6], [33, eave + 10, z0 + 2], { ...STONE, tint: 0.8, faces: { top: SOOT } });
  L.trimBox([30.9, eave + 9.6, z0 + 0.5], [33.1, eave + 9.85, z0 + 2.1], PALE);
  paving(L, 'tile', [ix0, iz0], [44.5, iz1], 2, 0.8, HIGH + 0.02);

  // The frame of the roof.
  for (const x of TIES) {
    L.box([x - 0.3, tie - 0.6, iz0], [x + 0.3, tie, iz1], TIMBER);
    L.box([x - 0.25, tie, zm - 0.25], [x + 0.25, purlin - 0.5, zm + 0.25], { ...TIMBER, hide: ['bottom', 'top'] });
    for (const dz of [-1, 1]) {
      brace(L, [x - 0.26, purlin - 1.9, zm + dz * 0.25], [x - 0.26, purlin - 0.45, zm + dz * 1.7], TIMBER);
      brace(L, [x, tie - 2, zm + dz * 6.95], [x, tie - 0.6, zm + dz * 5.5], TIMBER);
    }
  }
  L.box([ix0, purlin - 0.5, zm - 0.25], [ix1, purlin, zm + 0.25], TIMBER);

  // The low end: the screen, the gallery over the passage behind it, and the gallery's stair.
  const boards = { ...PLANK, tint: 0.66, faces: { bottom: CEILING } }, timber = { ...PLANK, tint: 0.55 };
  const edge = 15, sx = ix0 + 1.4, hole = [-322.5, -317.5];
  slab(L, [ix0, iz0], [edge, iz1], gallery - 0.3, gallery, boards, [[ix0, hole[0], sx, hole[1]]]);
  stairs(L, { min: [ix0, hole[0]], max: [sx, hole[0] + 8], low: HIGH, high: gallery, rises: '-z', thick: 0.25, style: timber, open: ['east'], on: HIGH });
  rail(L, 'z', edge - 0.03, [iz0, iz1], gallery);
  rail(L, 'z', sx + 0.03, hole, gallery);
  rail(L, 'x', hole[1] + 0.03, [ix0, sx], gallery);
  for (const [za, zb] of [[iz0, zm - 4.5], [zm - 1.5, zm + 1.5], [zm + 4.5, iz1]]) {
    L.box([edge - 0.1, HIGH, za], [edge + 0.1, HIGH + 2.6, zb], OAK);
    for (const z of [za + 0.07, zb - 0.07]) post(L, edge, z, HIGH + 2.6, gallery - 0.3, { ...PLANK, tint: 0.4 });
  }

  // The high end: the dais, the high table across it, the painting behind.
  L.box([44.5, HIGH, iz0], [ix1, HIGH + 0.3, iz1], { ...PLANK, tint: 0.62 });
  runner(L, 47, iz0 + 0.6, iz1 - 0.6, 3, HIGH + 0.32);
  table(L, [47.6, zm - 3.4], [48.6, zm + 3.4], { goods: ['goodsFood', 'goodsWares', 'goodsFood'], y: HIGH + 0.3 });
  bench(L, [49.4, zm - 3], [49.8, zm + 3], 0.45, HIGH + 0.3);
  picture(L, 'fresco', { axis: 'z', at: ix1 - 0.03, c: zm, y0: HIGH + 2.2, w: 8, h: 4, out: -1 });
  // The hearth, in the north wall under its stack.
  L.box([30.6, HIGH, iz0], [33.4, HIGH + 2.4, iz0 + 0.6], { ...ASHLAR, tint: 1.02 });
  L.trimBox([30.4, HIGH + 2.4, iz0], [33.6, HIGH + 2.62, iz0 + 0.75], { ...ASHLAR, tint: 1.14 });
  L.quad('furnace', [31.2, HIGH + 0.15, iz0 + 0.62], [32.8, HIGH + 0.15, iz0 + 0.62], [32.8, HIGH + 1.6, iz0 + 0.62], [31.2, HIGH + 1.6, iz0 + 0.62]);
  L.lamp(32, HIGH + 1.2, iz0 + 1.7, 9, EMBER_LIGHT);
  // Tables down both sides, the middle of the hall left clear from the screen to the
  // dais. Two benches have gone.
  const boardAt = (xa, xb, z, benches) => {
    table(L, [xa, z - 0.5], [xb, z + 0.5], { goods: ['goodsFood', 'goodsWares'], y: HIGH });
    for (const dz of benches) bench(L, [xa + 0.3, z + dz - 0.18], [xb - 0.3, z + dz + 0.18], 0.45, HIGH);
  };
  boardAt(18.5, 24.5, iz0 + 2.3, [-1, 1]);
  boardAt(35.5, 41.5, iz0 + 2.3, [1]);
  boardAt(18.5, 24.5, iz1 - 2.3, [-1, 1]);
  boardAt(27, 33, iz1 - 2.3, [-1]);
  boardAt(35.5, 41.5, iz1 - 2.3, [-1, 1]);
  // Two rings of candles hung from the ties.
  for (const x of [TIES[2], TIES[4]]) {
    L.fitting(() => L.box([x - 0.9, 15, zm - 0.9], [x + 0.9, 15.12, zm + 0.9], IRONWORK));
    L.trimBox([x - 0.03, 15.12, zm - 0.03], [x + 0.03, tie - 0.6, zm + 0.03], IRONWORK);
    L.lamp(x, 15.7, zm, 13, [0.62, 0.5, 0.28]);
    L.halo(x, 15.45, zm, 2, FLAME_HALO);
  }
  for (const x of [22, 30, 42]) picture(L, x === 30 ? 'tapestryNight' : 'tapestry', { axis: 'x', at: iz1 - 0.03, c: x, y0: HIGH + 1.6, w: 2.2, h: 3.3, out: -1 });
  for (const x of [21.75, 41.1]) banner(L, { axis: 'x', at: iz0 + 0.03, c: x, top: HIGH + 6.6, w: 1.1, out: 1 });
  barrel(L, ix0 + 0.6, iz1 - 0.6, HIGH);
  barrel(L, ix0 + 0.6, iz0 + 0.6, HIGH);
  sacks(L, 12.6, iz0 + 0.7, 0.2, gallery);
  crate(L, 11.7, iz1 - 0.8, 0.9, 0.2, gallery);

  // Outside, toward the court: a buttress between the bays, each with a foot, which
  // are the steps to the gutter; lancets in the gables; a lantern by the door.
  for (const x of [20, 32, 44]) {
    L.box([x - 0.6, HIGH, z1], [x + 0.6, eave - 1, z1 + 1.2], { ...ASHLAR, tint: 0.92, hide: ['bottom'], faces: { top: gutter } });
    L.box([x - 0.6, HIGH, z1 + 1.2], [x + 0.6, HIGH + 3.5, z1 + 1.8], { ...ASHLAR, tint: 0.92, hide: ['bottom'], faces: { top: gutter } });
  }
  for (const [at, out] of [[x0 - 0.03, -1], [ix0 + 0.03, 1], [x1 + 0.03, 1]]) {
    L.quad('glassRed', ...(out < 0 ? [[at, eave + 0.6, zm - 0.9], [at, eave + 0.6, zm + 0.9]] : [[at, eave + 0.6, zm + 0.9], [at, eave + 0.6, zm - 0.9]]),
      ...(out < 0 ? [[at, eave + 4.6, zm + 0.9], [at, eave + 4.6, zm - 0.9]] : [[at, eave + 4.6, zm - 0.9], [at, eave + 4.6, zm + 0.9]]));
  }
  L.trimBox([x0, HIGH, z1], [x1, HIGH + 0.5, z1 + 0.08], { ...ASHLAR, tint: 0.7 });
  for (const x of [22, 26.5, 38, 42.5, 47]) {
    for (const [at, out] of [[z0 - 0.03, -1], [iz0 + 0.03, 1]]) L.quad('glassRed', [x - out * 0.6, HIGH + 3.2, at], [x + out * 0.6, HIGH + 3.2, at], [x + out * 0.6, HIGH + 6.4, at], [x - out * 0.6, HIGH + 6.4, at]);
  }
  wallLantern(L, 16.4, HIGH + 2.9, z1, 0, 1, { radius: 9 });
  wallLantern(L, 47.6, HIGH + 2.9, z1, 0, 1, { radius: 9 });
}

// ---- the chapel ----

// The castle's chapel: 22 m by 10 m, its altar at the east end, a door in the west end
// toward the keep and another in the north side toward the hall's dais. Its eaves are
// 6.5 m up, out of reach of the court; the vestry against its north side is the step.
const CHAPEL = { x0: 26, x1: 48, z0: -305, z1: -295, t: 0.8, eave: 16.5 };

// A bench with a back, running north and south; whoever sits on it faces east.
function pew(L, x, z0, z1, y) {
  L.breakable('wood', () => {
    L.box([x, y, z0], [x + 0.45, y + 0.45, z1], { ...BOARD, faces: { east: OAK, north: OAK, south: OAK } });
    L.box([x - 0.12, y, z0], [x, y + 1.0, z1], OAK);
  });
}

function chapel(L) {
  const { x0, x1, z0, z1, t, eave } = CHAPEL;
  const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t, zm = (z0 + z1) / 2;
  const inside = { ...ASHLAR, tint: 0.78 };
  const faced = (...out) => ({ ...inside, faces: { ...Object.fromEntries(out.map((name) => [name, STONE])), top: null } });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0, to: z1, y0: HIGH, y1: eave, thick: t, style: faced('west', 'north', 'south'), openings: [{ at: zm, w: 2, y0: HIGH, y1: HIGH + 3.6, arch: true, door: true }] });
  wall(L, { axis: 'x', at: z0 + t / 2, from: ix0, to: x1, y0: HIGH, y1: eave, thick: t, style: faced('north', 'east'), openings: [{ at: 43, w: 2, y0: HIGH, y1: HIGH + 3.6, arch: true, door: true }] });
  L.box([ix0, HIGH, iz1], [x1, eave, z1], { ...faced('south', 'east'), hide: ['bottom'] });
  L.box([ix1, HIGH, iz0], [x1, eave, iz1], { ...faced('east'), hide: ['bottom'] });
  L.gable({ x0, x1, z0, z1, y0: eave, ridge: eave + (zm - z0) * 0.95, axis: 'x' }, { ...SLATE, faces: { bottom: CEILING, east: STONE, west: STONE } });
  paving(L, 'tile', [ix0, iz0], [ix1, iz1], 2, 0.75, HIGH + 0.02);
  L.quad('carpet', [ix0, HIGH + 0.03, zm - 0.8], [ix0, HIGH + 0.03, zm + 0.8], [44.6, HIGH + 0.03, zm + 0.8], [44.6, HIGH + 0.03, zm - 0.8], [0, 0, 1, 44.6 - ix0]);
  // The vestry, a lean-to against the north side.
  L.box([35, HIGH, z0 - 3], [41, HIGH + 3.3, z0], { ...STONE, tint: 0.9, hide: ['bottom'], faces: { top: { ...SLAB, tint: 0.7 } } });
  picture(L, 'stoneSlitG', { axis: 'x', at: z0 - 3.02, c: 38, y0: HIGH, w: 4, h: 3.3, out: -1, tint: 0.9 });
  L.trimBox([34.9, HIGH + 3, z0 - 3.1], [41.1, HIGH + 3.28, z0 - 3], PALE);
  // A bellcote on the west gable.
  const top = eave + (zm - z0) * 0.95;
  L.box([x0 - 0.02, top - 0.5, zm - 0.7], [x0 + 0.78, top + 1.9, zm + 0.7], { ...ASHLAR, tint: 0.95, faces: { west: { tex: 'bell', fit: true, tint: 0.8 } } });
  L.gable({ x0: x0 - 0.12, x1: x0 + 0.88, z0: zm - 0.85, z1: zm + 0.85, y0: top + 1.9, ridge: top + 2.8, axis: 'x' }, { ...SLATE, faces: { bottom: SOOT, east: STONE, west: STONE } });

  // Inside: the altar on its step under a painted panel, pews either side of the middle
  // (two have gone), beams overhead.
  L.box([44.6, HIGH, iz0], [ix1, HIGH + 0.3, iz1], { ...SLAB, tint: 0.85 });
  L.box([45.9, HIGH + 0.3, zm - 1.3], [46.8, HIGH + 1.4, zm + 1.3], { ...ASHLAR, tint: 1.12, faces: { top: { tex: 'flat', tile: 1, tint: [0.78, 0.76, 0.66] } } });
  picture(L, 'altarCloth', { axis: 'z', at: 45.88, c: zm, y0: HIGH + 0.38, w: 2.5, h: 1.02, out: -1 });
  picture(L, 'reredos', { axis: 'z', at: ix1 - 0.03, c: zm, y0: HIGH + 1.7, w: 3.6, h: 3, out: -1 });
  candles(L, 46.5, iz0 + 0.6, HIGH + 0.3, 8);
  candles(L, 46.5, iz1 - 0.6, HIGH + 0.3, 8);
  for (let row = 0; row < 6; row++) {
    const x = 30 + row * 1.9;
    if (row !== 2) pew(L, x, iz0 + 0.5, zm - 1.2, HIGH);
    if (row !== 4) pew(L, x, zm + 1.2, iz1 - 0.5, HIGH);
  }
  for (const x of [33, 40]) L.box([x - 0.2, eave - 0.55, iz0], [x + 0.2, eave, iz1], { ...TIMBER, hide: ['top'] });
  for (const x of [31, 37]) {
    for (const [at, out] of [[iz1 - 0.03, -1], [z1 + 0.03, 1], [iz0 + 0.03, 1], [z0 - 0.03, -1]]) {
      if (x === 37 && at < z0) continue;       // the vestry stands against this one
      L.quad('glassRed', [x - out * 0.7, HIGH + 2, at], [x + out * 0.7, HIGH + 2, at], [x + out * 0.7, HIGH + 5.2, at], [x - out * 0.7, HIGH + 5.2, at]);
    }
  }
  picture(L, 'rose', { axis: 'z', at: x1 + 0.03, c: zm, y0: HIGH + 4.2, w: 3, h: 3, out: 1 });
  banner(L, { axis: 'x', at: iz0 + 0.03, c: 40, top: HIGH + 5.4, w: 0.9, out: 1 });
  bench(L, [ix0 + 0.1, iz0 + 0.2], [ix0 + 0.5, iz0 + 2.4], 0.45, HIGH);
}

// ---- the outer ward ----

// What stands in the outer ward keeps 7 m clear of the curtains round it, so that a lane
// runs along the foot of every wall, and leaves the ward's long middle to run in: the
// street from end to end between the two rows, and the castle's line across it.
const STABLES = { x0: -57, x1: -27, z0: -278, z1: -270, eave: WARD + 3.2, back: WARD + 5.6, stall: 5 };
const BARRACKS = { x0: -57, x1: -30, z0: -259, z1: -250, t: 0.8, eave: 12, loft: 8 };
const SMITHY = { x0: 8, x1: 30, z0: -259, z1: -250, t: 0.8, eave: 9 };
const STORES = { x0: 36, x1: 58, z0: -278, z1: -270, eave: 11.5 };
// Indoors: the keep below its roof, the great hall, the chapel and the barracks.
export const CASTLE_ZONES = [
  { min: [KEEP.x0, HIGH - 1, KEEP.z0], max: [KEEP.x1, KEEP.roof - 0.5, KEEP.z1], name: 'hall' },
  { min: [HALL.x0, HIGH - 1, HALL.z0], max: [HALL.x1, HALL.purlin + 4, HALL.z1], name: 'hall' },
  { min: [CHAPEL.x0, HIGH - 1, CHAPEL.z0], max: [CHAPEL.x1, CHAPEL.eave, CHAPEL.z1], name: 'hall' },
  { min: [BARRACKS.x0, WARD - 1, BARRACKS.z0], max: [BARRACKS.x1, BARRACKS.eave, BARRACKS.z1], name: 'hall' },
];

// The stables: a long shed of boards, open to the ward along its front, its roof rising
// to the back. Six stalls, empty; the boards between them are loose enough to go through.
// The beam over the front is caught at a run like a ledge, and from the high back edge of
// the roof the inner ward's revetment is a running jump away.
function stables(L) {
  const { x0, x1, z0, z1, eave, back, stall } = STABLES, board = { ...PLANK, tint: 0.5 }, dark = { ...PLANK, tint: 0.38 };
  L.box([x0, WARD, z0], [x1, back - 0.3, z0 + 0.3], { ...board, hide: ['bottom'] });
  for (const x of [x0, x1 - 0.3]) L.solid(slopePlanes({ min: [x, z0 + 0.3], max: [x + 0.3, z1], low: eave - 0.3, high: back - 0.31, rises: '-z', base: WARD }), { ...board, hide: ['bottom'] });
  L.solid(slopePlanes({ min: [x0 - 0.1, z0], max: [x1 + 0.1, z1], low: eave, high: back, rises: '-z', thick: 0.25 }), { ...SLATE, faces: { slope: { ...SLATE, tint: 0.8 }, bottom: CEILING } });
  L.box([x0 + 0.3, eave - 0.85, z1 - 0.3], [x1 - 0.3, eave - 0.27, z1], dark);
  for (let x = x0 + stall; x < x1 - 1; x += stall) {
    L.box([x - 0.15, WARD, z1 - 0.3], [x + 0.15, eave - 0.85, z1], dark);
    L.breakable('wood', () => L.box([x - 0.06, WARD, z0 + 0.3], [x + 0.06, WARD + 1.4, z0 + 4.8], { ...PLANK, tint: 0.6 }));
    brace(L, [x, eave - 1.9, z1 - 0.15], [x - 1, eave - 0.85, z1 - 0.15], dark);
    brace(L, [x, eave - 1.9, z1 - 0.15], [x + 1, eave - 0.85, z1 - 0.15], dark);
  }
  // A manger along the back wall, a rack over it, and what was left: sacks, a pail, a cask.
  L.box([x0 + 0.3, WARD + 0.7, z0 + 0.3], [x1 - 0.3, WARD + 1.1, z0 + 0.85], { ...PLANK, tint: 0.55, faces: { top: { tex: 'basket', tile: 2, tint: 0.7 } } });
  L.trimBox([x0 + 0.3, WARD + 1.9, z0 + 0.3], [x1 - 0.3, WARD + 2, z0 + 0.42], dark);
  paving(L, 'earth', [x0 + 0.3, z0 + 0.3], [x1 - 0.3, z1], 2, [0.62, 0.58, 0.46], WARD + 0.02);
  for (const i of [0, 2, 5]) picture(L, 'toolRack', { axis: 'x', at: z0 + 0.33, c: x0 + (i + 0.5) * stall, y0: WARD + 2.1, w: 2, h: 1, out: 1 });
  sacks(L, x0 + 1.5, z0 + 2, 0.3, WARD);
  sacks(L, x0 + 3 * stall + 1.6, z0 + 1.9, 1.2, WARD);
  barrel(L, x0 + 2 * stall + 0.7, z1 - 0.9, WARD);
  barrel(L, x1 - 1, z0 + 1.6, WARD);
  wallLantern(L, x0 + 3 * stall + 2.5, WARD + 2.5, z0 + 0.3, 0, 1, { radius: 9, color: CANDLE_LIGHT });
  // A stone trough before the stalls, at the shed's end.
  L.box([x1 + 1, WARD, z1 - 3.4], [x1 + 2, WARD + 0.7, z1 - 0.6], { ...ASHLAR, tint: 0.95, faces: { top: SOOT } });
}

// The barracks: two storeys of stone under one roof. Inside it is one room to the
// roof, with a loft over its east half where the cots are, a stair up to the loft, and
// a hearth in the west end. A door to the ward's street and another in the east end.
// Its roof is a running jump from the front curtain's walk, and the walk from it.
function barracks(L) {
  const { x0, x1, z0, z1, t, eave, loft } = BARRACKS;
  const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t, zm = (z0 + z1) / 2, edge = -43;
  const inside = { ...ASHLAR, tint: 0.74 }, timber = { ...PLANK, tint: 0.55 };
  const faced = (...out) => ({ ...inside, faces: { ...Object.fromEntries(out.map((name) => [name, STONE])), top: null } });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: WARD, y1: eave, thick: t, style: faced('north', 'east', 'west'),
    openings: [{ at: -49, w: 2, y0: WARD, y1: WARD + 3.6, arch: true, door: true }, ...[-54, -38, -33].map((at) => ({ at, w: 1.4, y0: WARD + 1.2, y1: WARD + 3.4, arch: true }))] });
  wall(L, { axis: 'z', at: x1 - t / 2, from: iz0, to: z1, y0: WARD, y1: eave, thick: t, style: faced('east', 'south'), openings: [{ at: zm, w: 2, y0: WARD, y1: WARD + 3.6, arch: true, door: true }] });
  L.box([x0, WARD, iz1], [ix1, eave, z1], { ...faced('south', 'west'), hide: ['bottom'] });
  L.box([x0, WARD, iz0], [ix0, eave, iz1], { ...faced('west'), hide: ['bottom'] });
  L.gable({ x0, x1, z0, z1, y0: eave, ridge: eave + (zm - z0) * 0.8, axis: 'x' }, { ...SLATE, faces: { bottom: CEILING, east: STONE, west: STONE } });
  paving(L, 'plank', [ix0, iz0], [ix1, iz1], 2, 0.55, WARD + 0.02);
  L.trimBox([x0, WARD, z0 - 0.08], [-50, WARD + 0.5, z0], { ...ASHLAR, tint: 0.7 });
  L.trimBox([-48, WARD, z0 - 0.08], [x1, WARD + 0.5, z0], { ...ASHLAR, tint: 0.7 });
  for (const x of [-54, -38, -33]) picture(L, 'stoneBay', { axis: 'x', at: z0 - 0.02, c: x, y0: loft, w: 4, h: 4, out: -1, tint: 0.86 });
  picture(L, 'stoneSlit', { axis: 'x', at: z0 - 0.02, c: -45, y0: loft, w: 4, h: 4, out: -1, tint: 0.86 });
  wallLantern(L, -46.6, WARD + 2.9, z0, 0, -1, { radius: 9 });
  bays(L, { axis: 'x', at: z1, from: x0, to: x1, out: 1 }, WARD, [['stoneSlitG', 'stoneBayG', 'stoneSlitG', 'stoneBricked'], ['stoneSlit', 'stoneBay', 'stoneBlocked']], 0.86);
  bays(L, { axis: 'z', at: x0, from: z0, to: z1, out: -1 }, WARD, [['stoneSlitG'], ['stoneBay']], 0.86);
  // The loft, on two beams, with the stair up to its edge along the south wall.
  L.box([edge, loft - 0.3, iz0], [ix1, loft, iz1], { ...PLANK, tint: 0.66, faces: { bottom: CEILING } });
  for (const x of [edge + 0.2, -36.5]) L.box([x - 0.2, loft - 0.7, iz0], [x + 0.2, loft - 0.3, iz1], TIMBER);
  stairs(L, { min: [edge - 6, iz1 - 1.4], max: [edge, iz1], low: WARD, high: loft, rises: '+x', thick: 0.25, style: timber, open: ['north'], on: WARD });
  rail(L, 'z', edge + 0.03, [iz0, iz1 - 1.4], loft);
  for (const x of [-41.5, -39, -36.5, -34]) bench(L, [x, iz0 + 0.2], [x + 0.9, iz0 + 2.2], 0.5, loft);
  crate(L, ix1 - 0.8, iz1 - 0.8, 0.9, 0.2, loft);
  sacks(L, ix1 - 0.9, iz0 + 3.2, 0.4, loft);
  // Below: a table and its benches, the hearth, arms on the wall.
  table(L, [-55, zm - 0.5], [-49.6, zm + 0.5], { goods: ['goodsFood', 'goodsWares'], y: WARD });
  bench(L, [-54.7, zm - 1.2], [-49.9, zm - 0.85], 0.45, WARD);
  bench(L, [-54.7, zm + 0.85], [-49.9, zm + 1.2], 0.45, WARD);
  L.box([ix0, WARD, zm - 1.4], [ix0 + 0.6, WARD + 2.3, zm + 1.4], { ...ASHLAR, tint: 1.02 });
  L.trimBox([ix0, WARD + 2.3, zm - 1.6], [ix0 + 0.75, WARD + 2.5, zm + 1.6], { ...ASHLAR, tint: 1.14 });
  L.quad('furnace', [ix0 + 0.62, WARD + 0.15, zm + 0.8], [ix0 + 0.62, WARD + 0.15, zm - 0.8], [ix0 + 0.62, WARD + 1.5, zm - 0.8], [ix0 + 0.62, WARD + 1.5, zm + 0.8]);
  L.lamp(ix0 + 1.7, WARD + 1.2, zm, 9, EMBER_LIGHT);
  for (const x of [-47, -40, -34]) picture(L, 'toolRack', { axis: 'x', at: iz1 - 0.03, c: x, y0: WARD + 1.4 + (x > edge ? loft - WARD : 0), w: 2, h: 1, out: -1 });
  barrel(L, ix1 - 0.6, iz0 + 0.6, WARD);
  barrel(L, ix1 - 0.6, iz1 - 0.6, WARD);
  banner(L, { axis: 'z', at: ix0 + 0.03, c: zm, top: eave - 0.6, w: 1, out: 1 });
}

// An anvil on its stump.
function anvil(L, x, z, y) {
  octagon(L, [x, z], 0.3, y, y + 0.55, { ...PLANK, tint: 0.45 });
  L.box([x - 0.42, y + 0.55, z - 0.14], [x + 0.3, y + 0.85, z + 0.14], { tex: 'flat', tile: 1, tint: [0.16, 0.17, 0.16] });
}

// The smithy: brick, open to the ward between two piers, the forge against its back wall
// under a stack that goes up through the roof. The roof is hipped, so its ends are
// flat brick to eaves 5 m up: a wall to run up.
function smithy(L) {
  const { x0, x1, z0, z1, t, eave } = SMITHY, brick = { ...BRICK, tint: 0.85 }, zm = (z0 + z1) / 2, mid = (x0 + x1) / 2;
  const iron = { tex: 'flat', tile: 1, tint: [0.17, 0.18, 0.17] };
  L.box([x0, WARD, z1 - t], [x1, eave, z1], { ...brick, hide: ['bottom', 'top'] });
  for (const x of [x0, x1 - t]) L.box([x, WARD, z0], [x + t, eave, z1 - t], { ...brick, hide: ['bottom', 'top'] });
  for (const x of [x0 + 7, x1 - 7 - t]) {
    L.box([x, WARD, z0], [x + t, eave - 1.4, z0 + t], { ...brick, tint: 0.75, hide: ['bottom', 'top'] });
    L.trimBox([x - 0.06, eave - 1.7, z0 - 0.06], [x + t + 0.06, eave - 1.4, z0 + t + 0.06], { ...ASHLAR, tint: 0.85 });
  }
  L.box([x0 + t, eave - 1.4, z0], [x1 - t, eave, z0 + t], { ...brick, faces: { bottom: { ...PLANK, tint: 0.4 } }, hide: ['top'] });
  L.solid(hipPlanes([x0, z0], [x1, z1], eave, 0.8), { ...SLATE, faces: { bottom: CEILING } });
  paving(L, 'basket', [x0 + t, z0], [x1 - t, z1 - t], 2, 0.6, WARD + 0.02);
  bays(L, { axis: 'x', at: z1, from: x0, to: x1, out: 1 }, WARD, [['brickPlain', 'brickBay', 'brickPlain']], 0.85);
  for (const [x, out] of [[x0, -1], [x1, 1]]) bays(L, { axis: 'z', at: x, from: z0, to: z1, out }, WARD, [['brickPlain']], 0.85);
  L.trimBox([x0 - 0.06, eave - 0.3, z0 - 0.06], [x1 + 0.06, eave - 0.02, z1 + 0.06], { ...ASHLAR, tint: 0.8 });
  // The forge and its stack; the bellows beside it.
  L.box([mid - 2, WARD, z1 - t - 1.7], [mid + 2, WARD + 1.1, z1 - t], { ...BRICK, tint: 0.7, faces: { top: { tex: 'furnace', fit: true } } });
  L.box([mid - 1.1, WARD + 2.7, z1 - t - 1.5], [mid + 1.1, eave, z1 - t], { ...BRICK, tint: 0.66, faces: { bottom: SOOT }, hide: ['top'] });
  L.box([mid - 0.8, eave, z1 - t - 1.4], [mid + 0.8, eave + 6, z1 - 0.2], { ...BRICK, tint: 0.7, faces: { top: SOOT }, hide: ['bottom'] });
  L.trimBox([mid - 0.9, eave + 5.6, z1 - t - 1.5], [mid + 0.9, eave + 5.85, z1 - 0.1], { ...ASHLAR, tint: 0.8 });
  L.lamp(mid, WARD + 2, z1 - t - 2.4, 10, EMBER_LIGHT);
  ramp(L, { min: [mid + 2.1, z1 - t - 1.5], max: [mid + 3.9, z1 - t - 0.2], low: WARD + 0.5, high: WARD + 1.4, rises: '-x', base: WARD }, { tex: 'flat', tile: 1, tint: [0.3, 0.22, 0.16] });
  L.trimBox([mid + 3.9, WARD + 1.3, z1 - t - 0.9], [mid + 4.5, WARD + 1.42, z1 - t - 0.8], DARK_BOARD);
  // Anvils, the trough to quench in, iron as it came and as it left, coal.
  anvil(L, mid - 1.4, zm - 0.6, WARD);
  anvil(L, mid + 1.8, zm - 1.3, WARD);
  L.box([mid - 5.6, WARD, z1 - t - 1], [mid - 2.8, WARD + 0.7, z1 - t], { ...ASHLAR, tint: 0.9, faces: { top: SOOT } });
  L.box([x0 + t, WARD, z1 - t - 3.2], [x0 + t + 1.6, WARD + 0.9, z1 - t], { ...DARK_BOARD, faces: { top: { tex: 'earth', tile: 2, tint: [0.2, 0.21, 0.2] } } });
  L.box([x1 - t - 1.5, WARD, z1 - t - 1.4], [x1 - t, WARD + 0.6, z1 - t], iron);
  L.box([x1 - t - 1.3, WARD + 0.6, z1 - t - 1.2], [x1 - t - 0.2, WARD + 0.9, z1 - t - 0.1], iron);
  picture(L, 'ironGate', { axis: 'z', at: x1 - t - 0.04, c: zm - 0.6, y0: WARD + 0.1, w: 2.6, h: 2.8, out: -1, tint: 0.8 });
  for (const x of [x0 + 4, mid - 4.4, mid + 6.5]) picture(L, 'toolRack', { axis: 'x', at: z1 - t - 0.03, c: x, y0: WARD + 1.4, w: 2, h: 1, out: -1 });
  table(L, [x0 + t + 0.2, z0 + 2], [x0 + t + 1.2, z0 + 5], { h: 0.9, goods: ['goodsWares'], y: WARD });
  barrel(L, x1 - t - 0.6, z0 + 1.6, WARD);
}

// A face of a building that is not entered, dressed a bay at a time: the pictures named
// in `rows`, one row a storey, `bay` metres to the bay.
function bays(L, { axis, at, from, to, out }, y0, rows, tint, storey = 4) {
  const count = Math.max(1, Math.round((to - from) / 4)), w = (to - from) / count;
  rows.forEach((row, r) => {
    for (let i = 0; i < count; i++) picture(L, row[i % row.length], { axis, at: at + out * 0.02, c: from + (i + 0.5) * w, y0: y0 + r * storey, w, h: storey, out, tint });
  });
}

// The stores: shut. Iron gates in its arches below, loops above, a hoist in the gable
// that faces the gate. Crates stacked against its front are the way onto its roof,
// and from its roof the inner ward is a jump down.
function stores(L) {
  const { x0, x1, z0, z1, eave } = STORES, zm = (z0 + z1) / 2, tint = 0.86;
  L.box([x0, WARD, z0], [x1, eave, z1], { ...STONE, hide: ['bottom', 'top'] });
  const ridge = eave + (zm - z0) * 0.8;
  L.gable({ x0, x1, z0, z1, y0: eave, ridge, axis: 'x' }, { ...SLATE, faces: { bottom: SOOT, east: STONE, west: STONE } });
  bays(L, { axis: 'x', at: z1, from: x0, to: x1, out: 1 }, WARD, [['stoneSlitG', 'stoneGate', 'stoneBayG', 'stoneGate', 'stoneSlitG'], ['stoneSlit', 'stoneBay', 'stoneBlocked', 'stoneBay', 'stoneSlit']], tint, 3.75);
  bays(L, { axis: 'x', at: z0, from: x0, to: x1, out: -1 }, WARD, [['stoneSlitG', 'stoneBricked', 'stoneSlitG'], ['stoneSlit', 'stoneBlocked', 'stoneSlit']], tint, 3.75);
  bays(L, { axis: 'z', at: x1, from: z0, to: z1, out: 1 }, WARD, [['stoneGate'], ['stoneBlocked']], tint, 3.75);
  bays(L, { axis: 'z', at: x0, from: z0, to: z1, out: -1 }, WARD, [['stoneSlitG'], ['stoneSlit']], tint, 3.75);
  for (const [za, zb] of [[z0 - 0.1, z0], [z1, z1 + 0.1]]) L.trimBox([x0 + 0.02, eave - 0.3, za], [x1 - 0.02, eave - 0.02, zb], PALE);
  // The hoist: a hatch in the east gable, a beam out over the ward, its rope down to a cask.
  picture(L, 'loftHatch', { axis: 'z', at: x1 + 0.02, c: zm, y0: eave + 0.2, w: 1.1, h: 1.6, out: 1 });
  L.box([x1, eave + 2, zm - 0.09], [x1 + 1.3, eave + 2.18, zm + 0.09], { ...PLANK, tint: 0.45 });
  L.trimBox([x1 + 1.08, WARD + 0.95, zm - 0.02], [x1 + 1.12, eave + 2, zm + 0.02], ROPE);
  barrel(L, x1 + 1.1, zm, WARD);
  barrel(L, x1 + 0.6, zm + 0.9, WARD);
  sacks(L, x1 + 0.8, zm - 1.4, 0.4, WARD);
  // Crates in two stacks, each one thing to the sword.
  const stack = ([xa, za], [xb, zb], h, [nx, ny, nz]) => L.breakable('wood', () => {
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (let n = 0; n < ny; n++) {
      L.box([xa + ((xb - xa) * i) / nx, WARD + (h * n) / ny, za + ((zb - za) * j) / nz], [xa + ((xb - xa) * (i + 1)) / nx, WARD + (h * (n + 1)) / ny, za + ((zb - za) * (j + 1)) / nz], { tex: 'crate', fit: true });
    }
  });
  stack([x0, z1], [x0 + 2.1, z1 + 1.05], 2.1, [2, 2, 1]);
  stack([x0 + 2.1, z1], [x0 + 4.9, z1 + 2.1], 4.2, [2, 3, 2]);
  wallLantern(L, x0 + 6.6, WARD + 3, z1, 0, 1, { radius: 9 });
}

// The well, dry: a stone drum with its windlass over it, and a trough beside.
function well(L, x, z) {
  octagon(L, [x, z], 0.95, WARD, WARD + 0.9, { ...ASHLAR, tint: 1.05 });
  octagon(L, [x, z], 1.2, WARD, WARD + 0.14, { ...ASHLAR, tint: 0.9 });
  L.trim(octagonPlanes(x, z, 0.62, WARD + 0.9, WARD + 0.91), SOOT);
  for (const sx of [-0.8, 0.8]) L.trimBox([x + sx - 0.07, WARD + 0.9, z - 0.07], [x + sx + 0.07, WARD + 2.5, z + 0.07], DARK_BOARD);
  L.trimBox([x - 0.95, WARD + 2.36, z - 0.06], [x + 0.95, WARD + 2.5, z + 0.06], DARK_BOARD);
  L.trimBox([x - 0.02, WARD + 1.5, z - 0.02], [x + 0.02, WARD + 2.36, z + 0.02], ROPE);
}

// The cistern the water tower filled: a stone tank as high as a man's chest, empty, with
// the spout that fed it and the drain that emptied it toward the ditch.
function cistern(L) {
  const x0 = 64, x1 = 72, z0 = -278.5, z1 = -273.5, h = WARD + 1.2, stone = { ...ASHLAR, tint: 0.88, hide: ['bottom'], faces: { top: { ...SLAB, tint: 0.8 } } };
  L.box([x0, WARD, z0], [x1, h, z0 + 0.5], stone);
  L.box([x0, WARD, z1 - 0.5], [x1, h, z1], stone);
  L.box([x0, WARD, z0 + 0.5], [x0 + 0.5, h, z1 - 0.5], stone);
  L.box([x1 - 0.5, WARD, z0 + 0.5], [x1, h, z1 - 0.5], stone);
  paving(L, 'slab', [x0 + 0.5, z0 + 0.5], [x1 - 0.5, z1 - 0.5], 3, 0.5, WARD + 0.02);
  L.trimBox([x1, h + 0.3, -276.4], [WATER.x0, h + 0.5, -276.2], IRONWORK);
  L.trimBox([x1 - 0.1, h - 0.1, -276.4], [x1 + 0.1, h + 0.5, -276.2], IRONWORK);
  paving(L, 'slab', [67.6, z1], [68.4, FRONT.z0], 3, 0.6, WARD + 0.024);
}

// A farm wagon on four wheels, its shaft on the ground.
function wagon(L, x, z, load) {
  L.breakable('wood', () => {
    L.box([x - 1.5, WARD + 0.62, z - 0.7], [x + 1.5, WARD + 0.8, z + 0.7], { ...BOARD, faces: { bottom: SOOT } });
    for (const sz of [-0.7, 0.62]) L.box([x - 1.5, WARD + 0.8, z + sz], [x + 1.5, WARD + 1.25, z + sz + 0.08], DARK_BOARD);
    L.box([x - 1.58, WARD + 0.8, z - 0.7], [x - 1.5, WARD + 1.25, z + 0.7], DARK_BOARD);
    for (const wx of [-1, 1]) for (const wz of [-0.82, 0.82]) L.quad('wheel', [x + wx - 0.55, WARD, z + wz], [x + wx + 0.55, WARD, z + wz], [x + wx + 0.55, WARD + 1.1, z + wz], [x + wx - 0.55, WARD + 1.1, z + wz]);
    L.trimBox([x + 1.5, WARD + 0.3, z - 0.05], [x + 3.2, WARD + 0.4, z + 0.05], DARK_BOARD);
    if (load) {
      barrel(L, x - 0.8, z, WARD + 0.8, 0.32, 0.8);
      sacks(L, x + 0.5, z, 0.2, WARD + 0.8);
    }
  });
}

// A butt to shoot at: a straw boss on a timber stand, facing west down the range.
function butt(L, x, z) {
  L.breakable('cloth', () => {
    L.box([x, WARD + 0.5, z - 0.7], [x + 0.45, WARD + 1.9, z + 0.7], { tex: 'basket', tile: 1, tint: 0.9 });
    for (const dz of [-0.6, 0.6]) L.trimBox([x + 0.1, WARD, z + dz - 0.05], [x + 0.2, WARD + 0.5, z + dz + 0.05], DARK_BOARD);
    brace(L, [x + 0.45, WARD + 1.5, z], [x + 1.3, WARD, z], DARK_BOARD);
  });
}

// Where the cistern's drain goes out under the front curtain to the ditch: an arch at
// the wall's foot on either face, behind a grating.
function drain(L, x) {
  for (const [at, out] of [[FRONT.z0 - 0.03, -1], [FRONT.z1 + 0.03, 1]]) {
    picture(L, 'ironGate', { axis: 'x', at, c: x, y0: WARD, w: 1.5, h: 1.1, out, tint: 0.6 });
    picture(L, 'archStone', { axis: 'x', at: at + out * 0.01, c: x, y0: WARD + 0.5, w: 1.6, h: 0.96, out, tint: 0.7 });
  }
}

// What is left about the ward, all of it at the side of a way and against something:
// casks, split wood, a wagon under the stores' hoist, hay before the stables; and at the
// east end, where the ward is widest, the butts the garrison shot at.
function yard(L) {
  // The watch's stores on the front curtain's walk, against the parapet, clear of the
  // doors and the heads of the flights.
  barrel(L, -52, FRONT.z1 - 0.95, FRONT.top);
  crate(L, -50.6, FRONT.z1 - 1.05, 1.0, 0.2, FRONT.top);
  sacks(L, 25, FRONT.z1 - 1, 0.1, FRONT.top);
  barrel(L, 26.6, FRONT.z1 - 0.95, FRONT.top);
  // Stone fallen to the ditch's bed at the foot of the gatehouse, left where it lay.
  for (const [x, z, w, h] of [[GATE.x0 - 2.4, -227.6, 0.9, 0.75], [GATE.x0 - 3.8, -228.3, 0.6, 0.3], [GATE.x1 + 1.6, -228.2, 1.1, 0.75], [GATE.x1 + 3.1, -227.4, 0.7, 0.3]]) {
    L.box([x, BED, z], [x + w, BED + h, z + w * 0.8], { tex: 'ashlar', tile: 2, tint: 0.9, hide: ['bottom'] });
  }
  // The ways are flagged: the castle's line from gate to gate, and the street across it.
  paving(L, 'slab', [AXIS - 3, GATE.z0 - 18], [AXIS + 3, GATE.z0 - 2], 3, 0.72, WARD + 0.02);
  paving(L, 'slab', [STABLES.x0, -266], [AXIS - 3, -263], 3, 0.66, WARD + 0.02);
  paving(L, 'slab', [AXIS + 3, -266], [WATER.x0 - 2, -263], 3, 0.66, WARD + 0.02);
  well(L, 20, -268);
  L.box([22, WARD, -269.4], [24.6, WARD + 0.6, -268.5], { ...ASHLAR, tint: 0.95, faces: { top: SOOT } });
  cistern(L);
  drain(L, 68);
  // Split wood against the smithy's west end and the barracks' east end.
  for (const [xa, xb, z] of [[SMITHY.x0 - 0.9, SMITHY.x0, -256], [BARRACKS.x1, BARRACKS.x1 + 0.9, -257.6]]) {
    L.breakable('wood', () => L.box([xa, WARD, z - 1.5], [xb, WARD + 1.2, z + 1.5], { ...PLANK, tint: 0.42, faces: { top: { ...PLANK, tint: 0.5 } } }));
  }
  barrel(L, GATE.x0 - 0.6, GATE.z0 - 0.6, WARD);
  barrel(L, GATE.x0 - 1.4, GATE.z0 - 0.5, WARD);
  crate(L, GATE.x1 + 0.8, GATE.z0 - 0.7, 1.0, 0.2, WARD);
  sacks(L, GATE.x1 + 2.1, GATE.z0 - 0.6, 0.5, WARD);
  brazier(L, GATE.x0 + 6.6, GATE.z0 - 0.5, WARD);
  brazier(L, GATE.x1 - 6.6, GATE.z0 - 0.5, WARD);
  for (const x of [GATE.x0 + 4, GATE.x1 - 4]) banner(L, { axis: 'x', at: GATE.z0 - 0.03, c: x, top: WARD + 7.4, w: 1.2, out: -1 });
  wagon(L, STORES.x1 + 3.4, STORES.z1 + 1.4, true);
  L.pyramid([STABLES.x0 + 2.5, STABLES.z1 + 2.2], 1.7, WARD, 1.9, { tex: 'basket', tile: 2, tint: 0.82, hide: ['bottom'] });
  for (const z of [-266.5, -259, -255.5]) butt(L, 71.5, z);
  bench(L, [44, -258.4], [44.4, -254], 0.45, WARD);
}

// The inner ward: flagged ways from the gate to the three doors, wood for the hall's
// hearth behind it, casks at its door, benches along the chapel.
function court(L) {
  paving(L, 'slab', [AXIS - 3, INNER_GATE.z0 - 6], [AXIS + 3, INNER_GATE.z0], 3, 0.72, HIGH + 0.02);
  paving(L, 'slab', [AXIS + 3, -296.5], [KEEP.x1 + 2.4, -293.5], 3, 0.68, HIGH + 0.02);
  paving(L, 'slab', [KEEP.x1 + 2.4, -304.5], [13, -293.5], 3, 0.68, HIGH + 0.02);
  paving(L, 'slab', [13, HALL.z1], [15, -304.5], 3, 0.68, HIGH + 0.02);
  paving(L, 'slab', [15, -301], [CHAPEL.x0, -299], 3, 0.68, HIGH + 0.02);
  L.breakable('wood', () => L.box([20, HIGH, HALL.z0 - 0.9], [24, HIGH + 1.2, HALL.z0], { ...PLANK, tint: 0.42, faces: { top: { ...PLANK, tint: 0.5 } } }));
  barrel(L, 16.6, HALL.z1 + 0.6, HIGH);
  barrel(L, 17.4, HALL.z1 + 0.5, HIGH);
  sacks(L, 51.8, HALL.z1 + 0.7, 0.3, HIGH);
  for (const [xa, xb] of [[29, 33], [41, 45]]) L.box([xa, HIGH, CHAPEL.z1], [xb, HIGH + 0.45, CHAPEL.z1 + 0.5], { ...ASHLAR, tint: 0.95, hide: ['bottom'] });
  for (const a of [-5, 5]) banner(L, { axis: 'x', at: KEEP.z1 + 0.03, c: AXIS + a, top: HIGH + 12, w: 1.4, out: 1 });
}

// ---- the aqueduct ----

// The water tower: a shaft 3.8 m across with a door at its foot and a doorway 18 m up,
// onto the channel. It is climbed by kicking from wall to wall. Above the shaft is the
// tank, which is shut.
function waterTower(L) {
  const { x0, x1, z0, z1, t, sill, ceiling, top } = WATER, a = AQUEDUCT;
  const stone = { ...ASHLAR, tint: 0.9, faces: { top: null } };
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0, to: z1, y0: WARD, y1: top, thick: t, style: stone, openings: [{ at: (z0 + z1) / 2, w: 1.4, y0: WARD, y1: WARD + 3, arch: true, door: true }] });
  L.box([x1 - t, WARD, z0], [x1, top, z1], stone);
  L.box([x0 + t, WARD, z0], [x1 - t, top, z0 + t], stone);
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0 + t, to: x1 - t, y0: WARD, y1: top, thick: t, style: stone, openings: [{ at: a, w: 2, y0: sill, y1: sill + 3.2, arch: true }] });
  L.box([x0 + t, ceiling, z0 + t], [x1 - t, top, z1 - t], { ...DARK, faces: { bottom: SOOT, top: null } });
  L.pyramid([a, (z0 + z1) / 2], (x1 - x0) / 2 + 0.3, top, 6, { ...SLATE, faces: { bottom: SOOT } });
  L.trimBox([x0 - 0.1, top - 0.5, z0 - 0.1], [x1 + 0.1, top - 0.1, z1 + 0.1], PALE);
  paving(L, 'slab', [x0 + t, z0 + t], [x1 - t, z1 - t], 3, 0.6, WARD + 0.02);
  for (const y of [9, 19]) wallLantern(L, a - 1, y, z0 + t, 0, 1, { radius: 7, color: CANDLE_LIGHT });
  for (const y of [WARD + 6, WARD + 14, ceiling + 0.3]) {
    picture(L, 'stoneSlit', { axis: 'z', at: x0 - 0.02, c: (z0 + z1) / 2, y0: y, w: 3.4, h: 3.4, out: -1, tint: 0.9 });
    if (y > sill) picture(L, 'stoneSlit', { axis: 'x', at: z1 + 0.02, c: a, y0: y, w: 3.4, h: 3.4, out: 1, tint: 0.9 });
  }
  L.trimBox([x0 - 0.08, ceiling - 0.3, z0 - 0.08], [x1 + 0.08, ceiling, z1 + 0.08], PALE);
  L.trimBox([x0 - 0.08, WARD, z0 - 0.08], [x0, WARD + 0.6, z1 + 0.08], { ...ASHLAR, tint: 0.7 });
}

// One stretch of the channel, from `z0` south to `z1`, on the piers that stand between
// them: a pointed arch from each pier to the next, the channel's floor on top, and a low
// kerb either side. `ground` is the lowest ground it crosses.
function arcade(L, z0, z1, ground) {
  const a = AQUEDUCT, { half, floor, crown } = CHANNEL, stone = { ...STONE, tint: 0.8 };
  const piers = PIERS.filter((z) => z > z0 && z < z1).sort((p, q) => p - q);
  for (const z of piers) {
    // The pier in the line of the front curtain stands on it.
    L.box([a - half, z > FRONT.z0 && z < FRONT.z1 ? FRONT.top : ground, z - 1], [a + half, crown, z + 1], { ...stone, hide: ['bottom', 'top'] });
    L.trimBox([a - half - 0.1, crown - 6.4, z - 1.1], [a + half + 0.1, crown - 6, z + 1.1], PALE);
  }
  L.box([a - half, crown, z0], [a + half, floor, z1], { ...stone, faces: { top: { ...SLAB, tint: 0.62 } } });
  const ends = [z0, ...piers.flatMap((z) => [z - 1, z + 1]), z1];
  for (let i = 0; i < ends.length; i += 2) archHead(L, 'z', a - half, a + half, ends[i], ends[i + 1], crown, stone);
  for (const x of [a - half, a + half - 0.4]) L.box([x, floor, z0], [x + 0.4, floor + 0.3, z1], { ...ASHLAR, tint: 0.95 });
}

function aqueduct(L) {
  waterTower(L);
  arcade(L, WATER.z1, RING.wall.n, BED - 1);
  arcade(L, RING.rowB.n, FACE.n, BED - 1);
}

export function buildCastle(L) {
  ditch(L);
  wards(L);
  curtains(L);
  front(L);
  gatehouse(L);
  bridge(L);
  way(L);
  innerGate(L);
  keep(L);
  hall(L);
  chapel(L);
  stables(L);
  barracks(L);
  smithy(L);
  stores(L);
  yard(L);
  court(L);
  aqueduct(L);
}
