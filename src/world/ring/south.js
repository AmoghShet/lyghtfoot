import { wall, slab, stairs, slopePlanes, shed, octagon, octagonPlanes, along, post as pole, brace, paving, picture, lay, lampPost, wallLantern,
  ASHLAR, BRICK, SLATE, PLANK, SLAB, SOOT, IRONWORK, LAMP_LIGHT, LAMP_HALO } from '../kit.js';
import { houses, house, front, chimney, tradeSign } from '../houses.js';
import { table, bench, barrel, sacks, cart, booth, well, deadTree, clothesline } from '../props.js';
import { mulberry32 } from '../../rng.js';
import { BED, RACE } from './plan.js';

// The south side of the ring: Timber Town. The game begins just north of it, and the
// gate at the end of the start street opens onto its square.
//
//   x:  windmill on its mound -168..-128 | tanners, houses -124..-36 | the Horse Fair -30..30
//       | inn 36..78 | stables 84..118 | Shambles 36..117 | mills 128..168
//   z:  ring street 26..34 (not ours) | inner row 34..52 | back street 52..58, clear from
//       end to end | outer row 58..66 | the lane along the ropewalk 66..68 | ropewalk 68..74
//       | the outer wall 74
//
// The side is plaster and timber, jettied, with stone for the inn and the mills. A way up
// is never far: the ropewalk's lane wall is run up anywhere along its 246 m, and from its
// roof every house of the outer row is a pull-up away. Lanes between unjettied flanks are
// 4 m wide and climbed by kicks; the Shambles' lanes are jettied and are not.
const STREET = 34;                       // the ring street's southern edge: nothing of ours stands north of it
const BACK = { z0: 52, z1: 58 };         // the back street
const LANE = { z0: 66, z1: 68 };         // the lane along the ropewalk
const WALK = { x0: -124, x1: 122, z0: 68, z1: 74, t: 0.4, eave: 4.6, high: 6.4, thick: 0.25 };
// Indoors: the ropewalk.
export const RING_SOUTH_ZONES = [{ min: [WALK.x0, -1, WALK.z0], max: [WALK.x1, WALK.eave, WALK.z1], name: 'hall' }];
const JETTY = 0.45;

const TIMBER = { tex: 'timber', tile: 3.2, tint: 0.85 };
const FRAMED = { tex: 'timber', tile: 3.2 };   // as the houses' upper walls are
const BOARD = { ...PLANK, tint: 0.7 };
const BEAM = { ...PLANK, tint: 0.45 };
const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };
const HEMP = { tex: 'basket', tile: 1, tint: [0.9, 0.84, 0.62] };
const TROD = [0.5, 0.47, 0.4];           // earth that has been stood on
const CEILING = { tex: 'rafters', tile: 2, tint: 0.7 };
const STAIR = { ...PLANK, tint: 0.55 };

// A stone trough, dry: 3 m long, along x. And a mounting block of three steps beside a wall.
const trough = (L, x, z) => L.box([x - 1.5, 0, z - 0.45], [x + 1.5, 0.6, z + 0.45], { ...ASHLAR, tint: 0.95, faces: { top: SOOT, bottom: null } });
const mountingBlock = (L, x, z) => [[1.2, 0.3], [0.8, 0.6], [0.4, 0.9]].forEach(([w, h], i) => L.box([x, i * 0.3, z], [x + w, h, z + 1.2], { ...ASHLAR, tint: 0.9 + i * 0.04, faces: { bottom: null } }));
// A louvre on a ridge running along x: a boarded box with its own little roof, to let the air out.
function louvre(L, x, z, ridge) {
  L.box([x - 0.7, ridge - 0.6, z - 0.45], [x + 0.7, ridge + 0.5, z + 0.45], BOARD);
  L.gable({ x0: x - 0.85, x1: x + 0.85, z0: z - 0.6, z1: z + 0.6, y0: ridge + 0.5, ridge: ridge + 0.95, axis: 'x' }, { ...SLATE, faces: { bottom: SOOT, east: BEAM, west: BEAM } });
  for (const s of [-1, 1]) for (const y of [ridge + 0.05, ridge + 0.22, ridge + 0.39]) L.trimBox([x - 0.6, y, z + s * 0.45 - (s < 0 ? 0.03 : 0)], [x + 0.6, y + 0.07, z + s * 0.45 + (s > 0 ? 0.03 : 0)], BEAM);
}

// A timber post that is part of a building: something to run into, like a pillar.
const post = (L, x, z, y0, y1, w = 0.24, style = BEAM) => L.box([x - w / 2, y0, z - w / 2], [x + w / 2, y1, z + w / 2], style);

// A tiled picture under a sloping roof: the rafters seen from below. The roof climbs
// along z from `low` at z0 to `high` at z1; these are the heights of its underside.
function raftersUnder(L, [x0, z0], [x1, z1], low, high, tint = 0.7) {
  const d = 0.015;
  L.quad('rafters', [x0, low - d, z0], [x1, low - d, z0], [x1, high - d, z1], [x0, high - d, z1], [x0 / 2, z0 / 2, x1 / 2, z1 / 2], tint);
}

// ---------------------------------------------------------------------------------------
// The ropewalk: one shed 246 m long against the south wall, open at both ends. Rope was
// laid along the track down its middle, which is why nothing stands in it: strands were
// walked out from the wheel at the west end, over the rests, to the sledge at the east.
// Its lane wall is framed timber with a door facing every lane that comes down to it and
// a window beside each door; its roof leans on the town wall.
const DOORS = [-105, -70, -33, 0, 33, 46.2, 58.4, 70.6, 82.8, 95, 107.2];
const WINDOW = 3.2;                      // a window's middle, east of its door's
const LENGTHS = [-124, -93, -62, -38, -8, 22, 52.3, 76.7, 101.1, 122];
function ropewalk(L) {
  const { x0, x1, z0, z1, t, eave, high, thick } = WALK;
  const inner = z0 + t, under = eave - thick, rise = (high - eave) / (z1 - z0);
  const frame = { ...TIMBER, tile: 2.3, faces: { south: { ...TIMBER, tile: 2.3, tint: 0.62 } } };
  for (let i = 0; i < LENGTHS.length - 1; i++) {
    const a = LENGTHS[i], b = LENGTHS[i + 1];
    const doors = DOORS.filter((d) => d > a && d < b);
    wall(L, { axis: 'x', at: z0 + t / 2, from: a, to: b, y0: 0, y1: under, thick: t, style: frame,
      openings: doors.flatMap((d) => [{ at: d, w: 2.2, y0: 0, y1: 3, door: true }, { at: d + WINDOW, w: 1.8, y0: 1.1, y1: 3.3 }]) });
    L.solid(slopePlanes({ min: [a, z0], max: [b, z1], low: eave, high, rises: '+z', thick }), { ...SLATE, faces: { north: BEAM, east: BEAM, west: BEAM } });
    raftersUnder(L, [a, inner], [b, z1], under + t * rise, high - thick);
    paving(L, 'plank', [a, inner], [b, z1], 2, 0.5);
  }
  // The frame: a post at every bay on the inside of the lane wall, each with a brace up
  // to the rafters; a plate along the town wall on stone corbels; a purlin between. Fine
  // timber, drawn only, and all of it above or beside the track.
  const clearOf = (x) => !DOORS.some((d) => x > d - 1.5 && x < d + WINDOW + 1.3);
  for (let x = x0 + 4.1; x < x1 - 1; x += 4.1) {
    if (clearOf(x)) {
      L.trimBox([x - 0.1, 0, inner], [x + 0.1, under + 0.1, inner + 0.16], BEAM);
      brace(L, [x, under - 1.1, inner + 0.16], [x, under + 0.32, inner + 1.5], BEAM);
    }
    L.trimBox([x - 0.17, high - thick - 0.62, z1 - 0.3], [x + 0.17, high - thick - 0.34, z1], { ...ASHLAR, tint: 0.9 });
  }
  for (let i = 0; i < LENGTHS.length - 1; i++) {
    const a = LENGTHS[i], b = LENGTHS[i + 1], mid = (z0 + z1) / 2, at = eave - thick + (mid - z0) * rise;
    L.trimBox([a, high - thick - 0.34, z1 - 0.34], [b, high - thick - 0.1, z1 - 0.04], BEAM);
    L.trimBox([a, at - 0.24, mid - 0.09], [b, at - 0.02, mid + 0.09], BEAM);
    // Outside, a sill along the foot of the lane wall, broken at the doors.
    const gaps = DOORS.filter((d) => d > a && d < b).map((d) => [d - 1.1, d + 1.1]);
    let from = a;
    for (const [g0, g1] of [...gaps, [b, b]]) {
      if (g0 - from > 0.05) L.trimBox([from, 0, z0 - 0.05], [g0, 0.3, z0], BEAM);
      from = g1;
    }
  }
  // Its face to the lane is made up bay by bay between the openings, braced and plain
  // by turns, as a house's timber storey is.
  const solid = [x0, ...DOORS.flatMap((d) => [d - 1.1, d + WINDOW + 0.9]), x1];
  for (let i = 0; i < solid.length; i += 2) {
    const a = solid[i], b = solid[i + 1], count = Math.max(1, Math.round((b - a) / 4)), bw = (b - a) / count;
    for (let k = 0; k < count; k++) picture(L, k % 2 ? 'timberPlain' : 'timberBrace', { axis: 'x', at: z0 - 0.02, c: a + (k + 0.5) * bw, y0: 0, w: bw, h: under, out: -1, tint: 0.86 });
  }
  // Over every door a lintel on two knees, over every window a lintel: the timber's
  // answer to an arch. Drawn only, and above the head of whoever jumps through.
  for (const d of DOORS) {
    for (const [za, zb] of [[z0 - 0.06, z0], [inner, inner + 0.06]]) {
      L.trimBox([d - 1.35, 3, za], [d + 1.35, 3.26, zb], BEAM);
      L.trimBox([d + WINDOW - 1.1, 3.3, za], [d + WINDOW + 1.1, 3.5, zb], BEAM);
      L.trimBox([d + WINDOW - 1.1, 0.96, za], [d + WINDOW + 1.1, 1.1, zb], BEAM);
    }
    for (const s of [-1, 1]) brace(L, [d + s * 1.1, 2.3, z0 - 0.03], [d + s * 0.4, 3, z0 - 0.03], BEAM);
  }
  // The two open ends: a tie beam over the mouth, boarded in above it to the roof.
  for (const [xa, xb] of [[x0, x0 + 0.24], [x1 - 0.24, x1]]) {
    L.box([xa, 3.95, inner], [xb, under + t * rise - 0.02, z1], BEAM);
    L.solid(slopePlanes({ min: [xa + 0.04, inner], max: [xb - 0.04, z1], low: under + t * rise - 0.01, high: high - thick - 0.01, rises: '+z', base: under + t * rise - 0.02 }), BOARD);
    for (const s of [inner + 0.14, z1 - 0.14]) L.trimBox([xa, 0, s - 0.14], [xb, 3.95, s + 0.14], BEAM);
  }
}

// What the ropemakers left. All of it stands along the two walls: the wheel at the west
// end that the strands were spun from, the rests that carried them, three strands still
// stretched along the town wall, the sledge at the east end, coils, bales and tar casks,
// the benches where hemp was combed, and two hearths where the tar was kept hot.
// (The sledge is weighted with a sack of sand: it goes with the sledge when that is cut down.)
function ropeworks(L) {
  const { x0, x1, z0, z1, t, high } = WALK, inner = z0 + t;
  // The wheel and the sledge break; the strands and rests are too fine to touch.
  L.breakable('wood', () => {
    L.box([x0 + 2.4, 0, 72.95], [x0 + 3.6, 0.6, 73.75], BOARD);
    L.box([x0 + 2.94, 0.6, 72.95], [x0 + 3.06, 2, 73.75], BEAM);
    L.quad('wheel', [x0 + 3.08, 0.7, 73.95], [x0 + 3.08, 0.7, 72.75], [x0 + 3.08, 1.9, 72.75], [x0 + 3.08, 1.9, 73.95]);
  });
  L.breakable('wood', () => {
    L.box([x1 - 4.2, 0, 72.95], [x1 - 2.6, 0.3, 73.8], BOARD);
    L.box([x1 - 3.9, 0.3, 73.1], [x1 - 2.9, 0.62, 73.65], { tex: 'sack', fit: true });
    L.box([x1 - 3.46, 0.62, 73.3], [x1 - 3.34, 1.5, 73.42], BEAM);
  });
  for (let x = x0 + 12; x < x1 - 6; x += 20.5) {
    L.trimBox([x - 0.06, 0, 73.54], [x + 0.06, 1.52, 73.66], BEAM);
    L.trimBox([x - 0.05, 1.44, 72.95], [x + 0.05, 1.52, 73.9], BEAM);
    for (const z of [73.05, 73.3, 73.8]) L.trimBox([x - 0.02, 1.52, z - 0.02], [x + 0.02, 1.64, z + 0.02], BEAM);
  }
  for (let i = 0; i < LENGTHS.length - 1; i++) {
    const a = Math.max(LENGTHS[i], x0 + 3.1), b = Math.min(LENGTHS[i + 1], x1 - 3.4);
    for (const z of [73.17, 73.42, 73.68]) L.trimBox([a, 1.55, z - 0.02], [b, 1.59, z + 0.02], ROPE);
  }
  const coil = (x, z, y = 0) => L.place(x, z, () => L.breakable('cloth', () => octagon(L, [x, z], 0.5, y, y + 0.34, { ...HEMP, faces: { top: { ...HEMP, tint: [0.7, 0.64, 0.46] } } })));
  for (const x of [-98, -44, 14, 64, 110]) {
    coil(x, 73.3);
    coil(x + 0.06, 73.32, 0.34);
    coil(x + 1.2, 73.35);
  }
  [-112, -63, 26, 88].forEach((x, i) => {
    sacks(L, x, 73.4, 0.1 + i * 0.1);
    sacks(L, x + 1.4, 73.45, 0.4 - i * 0.1);
  });
  for (const x of [-20, 76]) {
    barrel(L, x, 73.4, 0);
    barrel(L, x + 0.8, 73.45, 0);
    barrel(L, x + 0.4, 73.42, 0.95);
  }
  // Combing benches against the lane wall, between the doors, and hanks hung over them.
  for (const x of [-86, -50, -16, 16, 53.8, 77, 114.5]) {
    table(L, [x - 1.5, inner + 0.12], [x + 1.5, inner + 0.87], { h: 0.85 });
    for (let k = -3; k <= 3; k++) L.trimBox([x + k * 0.42 - 0.05, 1.5, inner + 0.01], [x + k * 0.42 + 0.05, 2.5, inner + 0.08], { ...ROPE, tint: k % 2 ? [0.5, 0.46, 0.32] : [0.58, 0.53, 0.38] });
    L.trimBox([x - 1.5, 2.5, inner + 0.01], [x + 1.5, 2.58, inner + 0.1], BEAM);
  }
  // The tar hearths: brick, an iron kettle, a flue up through the roof by the town wall.
  const brick = { ...BRICK, tint: 0.75 }, iron = { tex: 'flat', tile: 1, tint: [0.12, 0.13, 0.12] };
  for (const x of [-58, 40]) {
    L.box([x - 1, 0, 72.9], [x + 1, 0.8, z1], { ...brick, faces: { top: SOOT } });
    octagon(L, [x - 0.35, 73.4], 0.42, 0.8, 1.35, { ...iron, faces: { top: { tex: 'flat', tile: 1, tint: [0.04, 0.04, 0.04] } } });
    L.box([x + 0.2, 0.8, 73.3], [x + 0.95, high + 1.3, z1], { ...brick, faces: { top: SOOT } });
    L.trimBox([x + 0.14, high + 1.05, 73.24], [x + 1.01, high + 1.2, z1], { ...ASHLAR, tint: 0.8 });
  }
  wallLantern(L, -36, 3.5, z1, 0, -1, { radius: 9 });
  wallLantern(L, 60, 3.5, z1, 0, -1, { radius: 9 });
}

// ---------------------------------------------------------------------------------------
// The houses of the outer row, west of the square: plaster and timber, jettied toward
// the back street, two storeys and three by turns. Their fronts do not line up, and all
// stand far enough back that what is at their feet (a shop's board and its pentice, a
// doorstep, a cellar light) is off the street. Two lanes go
// through the row to the ropewalk's doors; a house beside a lane stands gable-on to the
// street, so its eaves run along the lane and its flank is flat: the lanes are 4 m wide
// and are climbed by kicking from wall to wall. Their backs, on the ropewalk's lane, are
// flat too.
const ROW = [
  [-124, 59.3, -116, 2, 'x'], [-116, 59.1, -107, 3, 'z', 'east'],
  [-103, 59.2, -94, 3, 'z', 'west'], [-94, 59.5, -87, 2, 'x'], [-87, 59.1, -79.5, 3, 'x'], [-79.5, 59.4, -72, 2, 'z', 'east'],
  [-68, 59.2, -59, 3, 'z', 'west'], [-59, 59.5, -51.5, 2, 'x'], [-51.5, 59.1, -44, 3, 'x'], [-44, 59.3, -36, 2, 'x'],
];
// Windows in a flat back or flank: pictures only, a hand's width proud of the wall.
function windows(L, { axis, at, from, to, out }, storeys, ground = true) {
  const count = Math.max(1, Math.round((to - from) / 4)), bw = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const c = from + (i + 0.5) * bw;
    if (ground && i % 2 === 1) picture(L, 'stoneSlitG', { axis, at: at + out * 0.02, c, y0: 0, w: bw, h: 4, out, tint: 0.95 });
    for (let s = 1; s < storeys; s++) {
      if ((i + s) % 2 === 0) picture(L, 'timberWindow', { axis, at: at + out * 0.02, c, y0: 4 + (s - 1) * 3.2, w: bw, h: 3.2, out });
    }
  }
}
function row(L, rng) {
  houses(L, rng, ROW.map(([x0, z0, x1, storeys, roof, flank]) => [x0, z0, x1, LANE.z0, storeys, 'plaster', roof, { jetty: ['north'], bare: flank ? ['south', flank] : ['south'] }]));
  for (const [x0, , x1, storeys] of ROW) windows(L, { axis: 'x', at: LANE.z0, from: x0, to: x1, out: 1 }, storeys);
  // Washing across the two lanes, and a line of flags down each for the water.
  for (const x of [-105, -70]) {
    clothesline(L, [x, 61.5], 'x', 6.6);
    paving(L, 'slab', [x - 0.4, BACK.z1], [x + 0.4, LANE.z1], 3, 0.6, 0.024);
  }
}

// ---------------------------------------------------------------------------------------
// The Shambles: seven short rows of butchers' shops, end-on to the back street, with a
// lane 4 m wide between each and the next. Every row is the same: a stone ground floor
// that is all shop, a board out in front of each bay under a pentice, and a timber
// storey jettied out over both lanes and the street. The lanes are too overhung to climb.
// Each row's ridge runs east and west, so the seven ridges are one line with six gaps a
// stride wide; the chimneys stand at the backs, off it.
const SHAMBLES = { x0: 36, pitch: 12.2, width: 8.2, count: 7, z0: 58.8, eave: 7.2 };
const shambleAt = (i) => SHAMBLES.x0 + i * SHAMBLES.pitch;
function shambles(L, rng) {
  const { width, count, z0, eave } = SHAMBLES, z1 = LANE.z0;
  for (let i = 0; i < count; i++) {
    const x0 = shambleAt(i), x1 = x0 + width;
    L.box([x0, 0, z0], [x1, 4, z1], { ...ASHLAR, faces: { west: null, east: null, north: null, top: null, bottom: null } });
    const ux0 = x0 - JETTY, ux1 = x1 + JETTY, uz0 = z0 - JETTY;
    L.box([ux0, 4, uz0], [ux1, eave, z1], { ...FRAMED, faces: { west: null, east: null, north: null, top: null, bottom: SOOT } });
    const ridge = eave + ((z1 - uz0) / 2) * 0.95, zr = (uz0 + z1) / 2;
    L.gable({ x0: ux0, x1: ux1, z0: uz0, z1, y0: eave, ridge, axis: 'x' }, { ...SLATE, faces: { bottom: null, east: FRAMED, west: FRAMED } });
    // Fronts: two shops to each lane; on the street a window and a cellar light.
    for (const [x, out] of [[x0, -1], [x1, 1]]) {
      for (const k of [0, 1]) {
        const c = z0 + (k + 0.5) * ((z1 - z0) / 2);
        picture(L, 'stoneShop', { axis: 'z', at: x, c, y0: 0, w: (z1 - z0) / 2, h: 4, out, tint: 0.95 });
        stall(L, x, out, c, (i + k) % 2 === 0);
      }
      const ux = out < 0 ? ux0 : ux1;
      ['timberWindow', 'timberBrace'].forEach((tex, k) => picture(L, tex, { axis: 'z', at: ux, c: uz0 + (out < 0 ? k + 0.5 : 1.5 - k) * ((z1 - uz0) / 2), y0: 4, w: (z1 - uz0) / 2, h: 3.2, out }));
      // The gable over the lane: a loft hatch, and the beam the carcasses were hoisted by.
      picture(L, 'loftHatch', { axis: 'z', at: ux + out * 0.02, c: zr, y0: eave + 0.3, w: 1.1, h: 1.6, out });
      L.box([Math.min(ux, ux + out * 1.2), eave + 2.1, zr - 0.09], [Math.max(ux, ux + out * 1.2), eave + 2.28, zr + 0.09], BEAM);
      L.trimBox([ux + out * 1.0 - 0.02, eave + 0.6, zr - 0.02], [ux + out * 1.0 + 0.02, eave + 2.1, zr + 0.02], ROPE);
      L.trimBox([Math.min(ux + out * 0.01, ux + out * 0.12), eave - 0.3, uz0 + 0.02], [Math.max(ux + out * 0.01, ux + out * 0.12), eave - 0.02, z1 - 0.02], BEAM);
    }
    ['stoneBayG', 'stoneSlitG'].forEach((tex, k) => picture(L, tex, { axis: 'x', at: z0, c: x0 + (k + 0.5) * (width / 2), y0: 0, w: width / 2, h: 4, out: -1, tint: 0.95 }));
    ['timberWindow', 'timberBrace', 'timberWindow'].forEach((tex, k) => picture(L, tex, { axis: 'x', at: uz0, c: ux0 + (k + 0.5) * ((ux1 - ux0) / 3), y0: 4, w: (ux1 - ux0) / 3, h: 3.2, out: -1 }));
    L.trimBox([ux0 + 0.02, eave - 0.3, uz0 - 0.12], [ux1 - 0.02, eave - 0.02, uz0 - 0.01], BEAM);
    L.trimBox([ux0 + 0.02, eave - 0.3, z1 + 0.01], [ux1 - 0.02, eave - 0.02, z1 + 0.12], BEAM);
    windows(L, { axis: 'x', at: z1, from: x0, to: x1, out: 1 }, 2);
    chimney(L, (x0 + x1) / 2, z1 - 1.1, eave + 0.2, ridge + 0.7);
    tradeSign(L, ['signBoot', 'signLoaf', 'signKey', 'signBottle', 'signFish'][i % 5], { axis: 'x', at: z0, c: x1 - 0.5, y: 3.05, out: -1 });
  }
  for (let i = 0; i < count - 1; i++) {
    const x = shambleAt(i) + width + 2;
    paving(L, 'slab', [x - 0.4, BACK.z1], [x + 0.4, LANE.z1], 3, 0.6, 0.024);
  }
  // A lantern in the second lane and in the fifth, between the pentices.
  wallLantern(L, shambleAt(1) + width, 3.3, (z0 + z1) / 2, 1, 0, { radius: 7 });
  wallLantern(L, shambleAt(5), 3.3, (z0 + z1) / 2, -1, 0, { radius: 7 });
}

// A butcher's stall at the foot of a shop: a board on trestles under a pentice, and a
// bar of hooks under that. `x` is the wall, `out` the way it faces, `c` the bay's middle.
// The board breaks; the pentice is a roof like any other, carried on a bracket at each end.
function stall(L, x, out, c, wares) {
  const a = (d) => x + out * d, lo = (d0, d1) => Math.min(a(d0), a(d1)), hi = (d0, d1) => Math.max(a(d0), a(d1));
  L.breakable('wood', () => {
    L.box([lo(0.03, 0.55), 0.72, c - 1.3], [hi(0.03, 0.55), 0.84, c + 1.3], { ...BOARD, faces: { bottom: SOOT } });
    for (const z of [c - 1.1, c + 1.1]) L.trimBox([lo(0.08, 0.5), 0, z - 0.05], [hi(0.08, 0.5), 0.72, z + 0.05], BEAM);
    if (wares) lay(L, 'goodsFood', [lo(0.05, 0.53), c - 1.2], [hi(0.05, 0.53), c + 1.2], 0.85, out > 0 ? '-x' : '+x');
  });
  L.solid(slopePlanes({ min: [lo(0, 1.1), c - 1.55], max: [hi(0, 1.1), c + 1.55], low: 2.7, high: 3.12, rises: out > 0 ? '-x' : '+x', thick: 0.1 }), SLATE);
  L.trimBox([lo(0.78, 0.82), 2.42, c - 1.4], [hi(0.78, 0.82), 2.46, c + 1.4], IRONWORK);
  for (let k = -2; k <= 2; k++) L.trimBox([lo(0.785, 0.815), 2.24, c + k * 0.55 - 0.015], [hi(0.785, 0.815), 2.42, c + k * 0.55 + 0.015], IRONWORK);
  for (const z of [c - 1.4, c + 1.4]) {
    L.trimBox([lo(0.78, 0.82), 2.46, z - 0.02], [hi(0.78, 0.82), 2.78, z + 0.02], IRONWORK);
    brace(L, [a(0), 2, z], [a(0.95), 2.7, z], BEAM);
  }
}


// The course under the eaves along one face, as the houses have it.
function eaveCourse(L, { axis, at, from, to, out }, eave, style = { ...ASHLAR, tint: 1.12 }) {
  L.trimBox(...along(axis, from + 0.02, to - 0.02, Math.min(at + out * 0.01, at + out * 0.12), Math.max(at + out * 0.01, at + out * 0.12), eave - 0.3, eave - 0.02), style);
}

// A loft hatch in a gable and the beam over it that things were hoisted by. The beam is
// solid, like any beam; `reach` is how far it stands out.
function hoist(L, { axis, at, out }, c, eave, reach = 1.2) {
  picture(L, 'loftHatch', { axis, at: at + out * 0.02, c, y0: eave + 0.3, w: 1.1, h: 1.6, out });
  L.box(...along(axis, c - 0.09, c + 0.09, Math.min(at, at + out * reach), Math.max(at, at + out * reach), eave + 2.1, eave + 2.28), BEAM);
  const r = at + out * (reach - 0.2);
  L.trimBox(...along(axis, c - 0.02, c + 0.02, r - 0.02, r + 0.02, eave + 0.6, eave + 2.1), ROPE);
}

// ---------------------------------------------------------------------------------------
// The inn: four stone ranges round a yard. A vaulted way comes in from the ring street
// and another goes out to the back street, in one line with a lane of the Shambles and a
// door of the ropewalk. Round the yard at the first floor runs a gallery on posts, with a
// stair up to it from the court; the rooms behind are not entered. From the gallery the
// eaves are a run-up away: nothing is left standing on it, so it is run all the way round.
const INN = { x0: 36, x1: 78, z0: 35.6, z1: 51.4, side: 6.5, north: 4.4, south: 3.2, way: 58.4, gap: 3.6, eave: 8, walk: 1.3, deck: 4 };
function inn(L, rng) {
  const { x0, x1, z0, z1, side, north, south, way, gap, eave, walk, deck } = INN;
  const wx = x0 + side, ex = x1 - side, nz = z0 + north, sz = z1 - south;   // the yard: wx..ex, nz..sz
  const w0 = way - gap / 2, w1 = way + gap / 2;
  const mass = { ...ASHLAR, faces: { north: null, south: null, east: null, west: null, top: null, bottom: null } };
  const sideRidge = eave + (side / 2) * 0.95;
  for (const [a, b] of [[x0, wx], [ex, x1]]) {
    L.box([a, 0, z0], [b, eave, z1], mass);
    L.gable({ x0: a, x1: b, z0, z1, y0: eave, ridge: sideRidge, axis: 'z' }, { ...SLATE, faces: { bottom: null, north: ASHLAR, south: ASHLAR } });
    hoist(L, { axis: 'x', at: z0, out: -1 }, (a + b) / 2, eave, 0.55);
    hoist(L, { axis: 'x', at: z1, out: 1 }, (a + b) / 2, eave);
  }
  // The north and south ranges are each one thick wall with the way through it: the
  // vault is stepped stone from mouth to mouth. Their roofs run into the side ranges'.
  const lining = { ...ASHLAR, tint: 0.9, faces: { north: null, south: null, top: null } };
  for (const [za, zb] of [[z0, nz], [sz, z1]]) {
    wall(L, { axis: 'x', at: (za + zb) / 2, from: wx, to: ex, y0: 0, y1: eave, thick: zb - za, style: lining, openings: [{ at: way, w: gap, y0: 0, y1: 4, arch: true }] });
    L.gable({ x0: x0 + side / 2, x1: x1 - side / 2, z0: za, z1: zb, y0: eave, ridge: eave + ((zb - za) / 2) * 0.95, axis: 'x' }, { ...SLATE, faces: { bottom: null, east: null, west: null } });
  }
  L.ways.push({ from: [way, z0 - 2.4], to: [way, nz + 2.4] }, { from: [way, sz - 2.4], to: [way, z1 + 2.4] });
  wallLantern(L, w1, 2.7, (z0 + nz) / 2, -1, 0, { radius: 6 });

  // Fronts: to the ring street and the back street, to the ways either side, and round
  // the yard. The yard's are left without ledges: the gallery is what stands out there.
  const f = (face, y0 = 0, ledges = true) => front(L, rng, 'stone', face, eave, y0, 0.3, ledges);
  for (const [z, out] of [[z0, -1], [z1, 1]]) {
    f({ axis: 'x', at: z, from: x0, to: w0, out });
    f({ axis: 'x', at: z, from: w1, to: x1, out });
    f({ axis: 'x', at: z, from: w0, to: w1, out }, 4, false);
  }
  f({ axis: 'z', at: x0, from: z0, to: z1, out: -1 });
  f({ axis: 'z', at: x1, from: z0, to: z1, out: 1 });
  for (const [z, out] of [[nz, 1], [sz, -1]]) {
    f({ axis: 'x', at: z, from: wx, to: w0, out }, 0, false);
    f({ axis: 'x', at: z, from: w1, to: ex, out }, 0, false);
    f({ axis: 'x', at: z, from: w0, to: w1, out }, 4, false);
  }
  f({ axis: 'z', at: wx, from: nz, to: sz, out: 1 }, 0, false);
  f({ axis: 'z', at: ex, from: nz, to: sz, out: -1 }, 0, false);
  for (const face of [{ axis: 'x', at: z0, from: x0, to: x1, out: -1 }, { axis: 'x', at: z1, from: x0, to: x1, out: 1 }, { axis: 'z', at: x0, from: z0, to: z1, out: -1 }, { axis: 'z', at: x1, from: z0, to: z1, out: 1 },
    { axis: 'x', at: nz, from: wx, to: ex, out: 1 }, { axis: 'x', at: sz, from: wx, to: ex, out: -1 }, { axis: 'z', at: wx, from: nz, to: sz, out: 1 }, { axis: 'z', at: ex, from: nz, to: sz, out: -1 }]) eaveCourse(L, face, eave);
  chimney(L, x0 + side / 2, z0 + 4.2, sideRidge - 0.8, sideRidge + 1.4);
  chimney(L, x0 + side / 2, z1 - 4.2, sideRidge - 0.8, sideRidge + 1.4);
  chimney(L, x1 - side / 2, (z0 + z1) / 2, sideRidge - 0.8, sideRidge + 1.4);
  chimney(L, (wx + w0) / 2, (z0 + nz) / 2, eave + (north / 2) * 0.95 - 0.8, eave + (north / 2) * 0.95 + 1.4);
  tradeSign(L, 'signBottle', { axis: 'x', at: z0, c: w1 + 0.8, y: 3.05, out: -1 });

  // The gallery: a boarded deck on posts round all four sides, a boarded parapet along
  // its open edge, and the stair standing in the court against its south side.
  const g0 = nz + walk, g1 = sz - walk, h0 = wx + walk, h1 = ex - walk;      // the court: h0..h1, g0..g1
  const boards = { ...BOARD, faces: { bottom: CEILING } }, rail = { ...BOARD, tint: 0.62 };
  L.box([wx, deck - 0.2, nz], [ex, deck, g0], boards);
  L.box([wx, deck - 0.2, g1], [ex, deck, sz], boards);
  L.box([wx, deck - 0.2, g0], [h0, deck, g1], boards);
  L.box([h1, deck - 0.2, g0], [ex, deck, g1], boards);
  const l0 = w1 + 0.2, l1 = l0 + 1.2, foot = l1 + 6.4, wide = 1.4, top = deck + 0.95;
  stairs(L, { min: [l1, g1 - wide], max: [foot, g1], low: 0, high: deck, rises: '-x', thick: 0.25, style: STAIR, open: ['north', 'south'], on: 0 });
  L.box([l0, deck - 0.2, g1 - wide], [l1, deck, g1], boards);
  for (const [a, b] of [[[h0 - 0.08, deck, g0 - 0.08], [h1 + 0.08, top, g0]], [[h0 - 0.08, deck, g1], [l0, top, g1 + 0.08]], [[l1, deck, g1], [h1 + 0.08, top, g1 + 0.08]],
    [[h0 - 0.08, deck, g0], [h0, top, g1]], [[h1, deck, g0], [h1 + 0.08, top, g1]], [[l0, deck, g1 - wide], [l1, top, g1 - wide + 0.08]], [[l0, deck, g1 - wide + 0.08], [l0 + 0.08, top, g1]]]) {
    L.box(a, b, rail);
    L.trimBox([a[0] - 0.03, top, a[2] - 0.03], [b[0] + 0.03, top + 0.05, b[2] + 0.03], BEAM);
  }
  const bays = [h0 + 0.1, 47.8, 51.8, w0 - 0.6, w1 + 0.6, 64.2, 67.2, h1 - 0.1];
  for (const z of [g0 - 0.1, g1 + 0.1]) {
    for (const x of bays) {
      post(L, x, z, 0, deck - 0.2, 0.2);
      for (const s of [-1, 1]) if (x + s * 0.8 > h0 && x + s * 0.8 < h1) brace(L, [x, deck - 1.05, z], [x + s * 0.75, deck - 0.4, z], BEAM);
    }
    L.trimBox([h0, deck - 0.44, z - 0.1], [h1, deck - 0.2, z + 0.1], BEAM);
  }
  for (const x of [h0 - 0.1, h1 + 0.1]) {
    post(L, x, (g0 + g1) / 2, 0, deck - 0.2, 0.2);
    L.trimBox([x - 0.1, deck - 0.44, g0], [x + 0.1, deck - 0.2, g1], BEAM);
  }
  for (const x of [l0 + 0.1, l1 - 0.1]) post(L, x, g1 - wide + 0.1, 0, deck - 0.2, 0.2);

  // The yard is flagged. What stands in it stands clear of the line between the two
  // ways: a table and its benches, casks under the gallery, a trough, a cart.
  paving(L, 'slab', [wx, nz], [ex, sz], 3, 0.8);
  paving(L, 'slab', [w0, z0], [w1, nz], 3, 0.7, 0.024);
  paving(L, 'slab', [w0, sz], [w1, z1], 3, 0.7, 0.024);
  table(L, [46, 43.1], [49.6, 44], { goods: ['goodsFood', 'goodsWares'] });
  bench(L, [46.2, 42.4], [49.4, 42.75]);
  bench(L, [46.2, 44.35], [49.4, 44.7]);
  for (const [x, z] of [[wx + 0.5, 42.6], [wx + 0.5, 43.4], [wx + 0.55, 46.1], [ex - 0.5, 41.9]]) barrel(L, x, z, 0);
  trough(L, 64.5, g0 + 0.75);
  cart(L, 52.6, 43.5, 1.45, 'barrels');
  sacks(L, w0 - 0.9, sz - 0.5, 0.3);
  clothesline(L, [51, 44], 'z', 6.8);
  clothesline(L, [65.6, 44], 'z', 6.8);
  wallLantern(L, 49.8, 2.7, nz, 0, 1, { radius: 7 });
  wallLantern(L, 66.2, 2.7, sz, 0, -1, { radius: 7 });
  // Before the front: stone benches against the wall either side of the way, and casks.
  for (const [a, b] of [[45.5, 51.5], [64.5, 70.5]]) L.box([a, 0, z0 - 0.45], [b, 0.46, z0], { ...ASHLAR, tint: 0.9, faces: { top: { ...SLAB, tint: 0.8 } } });
  barrel(L, w0 - 0.6, z0 - 0.45, 0);
  barrel(L, w0 - 1.4, z0 - 0.42, 0);
  // A lean-to against each side range, in the ways either side: the first step up.
  shed(L, [x1, 41.6], [x1 + 2.5, 45.6]);
  shed(L, [x0 - 2.5, 37.4], [x0, 41.4]);
}

// A farm wagon: a boarded bed on four wheels. It breaks, like a handcart.
function wagon(L, x, z, alongX, load) {
  const hx = alongX ? 1.8 : 0.8, hz = alongX ? 0.8 : 1.8;
  L.breakable('wood', () => {
    L.box([x - hx, 0.78, z - hz], [x + hx, 0.94, z + hz], { ...BOARD, faces: { bottom: SOOT } });
    for (const s of [-1, 1]) {
      if (alongX) L.box([x - hx, 0.94, z + s * hz - 0.04], [x + hx, 1.38, z + s * hz + 0.04], BEAM);
      else L.box([x + s * hx - 0.04, 0.94, z - hz], [x + s * hx + 0.04, 1.38, z + hz], BEAM);
      for (const e of [-1, 1]) {
        const a = e * 1.15;
        if (alongX) L.quad('wheel', [x + a - 0.6, 0, z + s * (hz + 0.1)], [x + a + 0.6, 0, z + s * (hz + 0.1)], [x + a + 0.6, 1.2, z + s * (hz + 0.1)], [x + a - 0.6, 1.2, z + s * (hz + 0.1)]);
        else L.quad('wheel', [x + s * (hx + 0.1), 0, z + a - 0.6], [x + s * (hx + 0.1), 0, z + a + 0.6], [x + s * (hx + 0.1), 1.2, z + a + 0.6], [x + s * (hx + 0.1), 1.2, z + a - 0.6]);
      }
    }
    if (load) {
      for (const [dx, dz] of [[-0.9, 0], [0.1, 0.1], [1, -0.05]]) {
        const [bx, bz] = alongX ? [x + dx, z + dz] : [x + dz, z + dx];
        L.turnedBox([bx, bz], [0.5, 0.34], 0.94, 1.28, alongX ? 1.5 : 0.1, { tex: 'sack', fit: true });
      }
    }
  });
}

// ---------------------------------------------------------------------------------------
// The stables: stalls along the south under a hay loft, a cart shed down each side, and
// the yard between open to the ring street behind a low wall. The stalls stand empty.
// The cart sheds are lean-tos with their low eaves on the lanes outside: a step up from
// either lane, and from their roofs a door into the loft. Hay went up through the hatch
// in the loft's front and down through the hole in its floor.
const STABLES = { x0: 84, x1: 118, z0: 34.6, z1: 52, stalls: 45, shed: 6, loft: 3.2, eave: 6.05, gutter: 0.5, low: 3.2, high: 4.35 };
function stables(L) {
  const { x0, x1, z0, z1, stalls, shed: sw, loft, eave, gutter, low, high } = STABLES;
  const a0 = x0 + sw, a1 = x1 - sw, back = z1 - 0.3, ridge = eave + ((z1 - stalls) / 2 - gutter) * 0.62;
  // The stall range: a closed room at each end, the stalls between, the loft over all.
  // (The end rooms stand a step higher than the loft floor, level with the cart sheds' roofs at their doors.)
  for (const [a, b] of [[x0, a0], [a1, x1]]) L.box([a, 0, stalls], [b, loft + 0.3, back], BOARD);
  for (const [a, b] of [[x0, (x0 + x1) / 2], [(x0 + x1) / 2, x1]]) L.box([a, 0, back], [b, eave - 0.2, z1], BOARD);
  slab(L, [a0, stalls + 0.3], [a1, back], loft - 0.2, loft, { ...BOARD, faces: { bottom: CEILING } }, [[98.2, 49.2, 100.2, 50.9]]);
  wall(L, { axis: 'x', at: stalls + 0.15, from: x0, to: x1, y0: loft - 0.2, y1: eave - 0.2, thick: 0.3, style: BOARD,
    openings: [{ at: x0 + 3, w: 1.6, y0: 3.6, y1: 5.85 }, { at: 101, w: 1.8, y0: loft, y1: 5.2 }, { at: x1 - 3, w: 1.6, y0: 3.6, y1: 5.85 }] });
  for (const [a, b] of [[x0, x0 + 0.3], [x1 - 0.3, x1]]) {
    L.box([a, loft + 0.3, stalls + 0.3], [b, eave - 0.2, back], BOARD);
    L.box([a, eave - 0.2, stalls + gutter], [b, eave, z1 - gutter], BOARD);
  }
  // The roof stands inside the walls, and the wall top is a boarded gutter along each
  // eave: a flat edge half a metre wide, at the height a run-up reaches only out of a
  // slide. The cart sheds are the slow way to the same place.
  L.gable({ x0, x1, z0: stalls + gutter, z1: z1 - gutter, y0: eave, ridge, axis: 'x' }, { ...SLATE, faces: { bottom: CEILING, east: BOARD, west: BOARD } });
  for (const [za, zb] of [[stalls, stalls + gutter], [z1 - gutter, z1]]) L.box([x0, eave - 0.2, za], [x1, eave, zb], { ...BEAM, faces: { top: { tex: 'flat', tile: 1, tint: [0.3, 0.32, 0.32] } } });
  for (const x of [x0 + 8.5, x1 - 8.5]) louvre(L, x, (stalls + z1) / 2, ridge);
  const bay = (a1 - a0) / 6;
  for (let i = 1; i < 6; i++) {
    const x = a0 + i * bay;
    post(L, x, stalls + 0.15, 0, loft - 0.2);
    L.box([x - 0.06, 0, 47.2], [x + 0.06, 2.1, back], BOARD);
    L.trimBox([x - 0.09, 0, 47.1], [x + 0.09, 2.3, 47.28], BEAM);
  }
  for (let i = 0; i < 6; i++) {
    const x = a0 + (i + 0.5) * bay;
    // A hay rack over each manger; harness pegs in every other stall.
    L.trimBox([x - 1.2, 1.55, back - 0.5], [x + 1.2, 1.62, back - 0.44], BEAM);
    for (let k = -4; k <= 4; k++) L.trimBox([x + k * 0.28 - 0.02, 1.62, back - 0.49], [x + k * 0.28 + 0.02, 2.3, back - 0.45], BEAM);
    if (i % 2 === 0) picture(L, 'toolRack', { axis: 'x', at: back - 0.03, c: x, y0: 2.45, w: 1.8, h: 0.45, out: -1 });
  }
  L.box([a0, 0, back - 0.6], [a1, 1.05, back], { ...BOARD, tint: 0.6 });
  // The hoist over the hay hatch.
  L.box([100.91, 5.3, stalls - 1.1], [101.09, 5.48, stalls + 0.3], BEAM);
  L.trimBox([100.98, 3.6, stalls - 0.92], [101.02, 5.3, stalls - 0.88], ROPE);
  // Framing on the boards, outside: posts and a sill on the lanes and the back street.
  for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / 8) L.trimBox([x - 0.12, 0, z1], [x + 0.12, eave, z1 + 0.07], BEAM);
  L.trimBox([x0, 0, z1], [x1, 0.28, z1 + 0.05], BEAM);
  L.trimBox([x0, loft - 0.12, z1], [x1, loft + 0.12, z1 + 0.05], BEAM);
  for (const [x, out] of [[x0, -1], [x1, 1]]) {
    for (const z of [stalls + 0.12, (stalls + z1) / 2, z1 - 0.12]) L.trimBox([Math.min(x, x + out * 0.07), 0, z - 0.12], [Math.max(x, x + out * 0.07), eave, z + 0.12], BEAM);
    L.trimBox([Math.min(x, x + out * 0.05), loft - 0.12, stalls], [Math.max(x, x + out * 0.05), loft + 0.12, z1], BEAM);
    hoist(L, { axis: 'z', at: x, out }, (stalls + z1) / 2, eave - 0.9, 0.9);
  }
  wallLantern(L, 97.3, 4.3, stalls, 0, -1, { radius: 9 });

  // The cart sheds.
  const roofed = { ...SLATE, faces: { north: BEAM, south: BEAM, east: BEAM, west: BEAM } };
  const rise = (high - low) / (sw + 0.3);
  for (const [wallAt, out] of [[x0, 1], [x1, -1]]) {
    const inner = wallAt + out * 0.3, open = wallAt + out * (sw + 0.3), rises = out > 0 ? '+x' : '-x';
    L.box([Math.min(wallAt, inner), 0, z0], [Math.max(wallAt, inner), low - 0.2, stalls], BOARD);
    L.solid(slopePlanes({ min: [Math.min(wallAt, open), z0], max: [Math.max(wallAt, open), stalls], low, high, rises, thick: 0.2 }), roofed);
    L.quad('rafters', ...(out > 0
      ? [[wallAt, low - 0.215, z0], [open, high - 0.215, z0], [open, high - 0.215, stalls], [wallAt, low - 0.215, stalls]]
      : [[wallAt, low - 0.215, stalls], [open, high - 0.215, stalls], [open, high - 0.215, z0], [wallAt, low - 0.215, z0]]), [0, 0, 3, 5], 0.7);
    L.solid(slopePlanes({ min: [Math.min(inner, open - out * 0.2), z0], max: [Math.max(inner, open - out * 0.2), z0 + 0.2], low: low - 0.2 + 0.3 * rise - 0.02, high: high - 0.2 - 0.2 * rise - 0.02, rises, base: 0 }), BOARD);
    for (const z of [z0 + 0.13, z0 + 3.55, z0 + 7]) post(L, open - out * 0.15, z, 0, high - 0.24);
    for (const z of [38.2, 41.6]) picture(L, 'toolRack', { axis: 'z', at: inner + out * 0.03, c: z, y0: 1.3, w: 2, h: 1, out });
    // Outside: posts and a sill on the boards of the lane wall.
    for (let z = z0; z <= stalls + 0.01; z += (stalls - z0) / 3) L.trimBox([Math.min(wallAt, wallAt - out * 0.07), 0, z - 0.1], [Math.max(wallAt, wallAt - out * 0.07), low - 0.2, z + 0.1], BEAM);
    L.trimBox([Math.min(wallAt, wallAt - out * 0.05), 0, z0], [Math.max(wallAt, wallAt - out * 0.05), 0.28, stalls], BEAM);
  }
  // In the sheds: a wagon and a handcart on the west, a loaded wagon on the east, and a
  // bay left empty on each side, with a spare wheel against the wall.
  wagon(L, x0 + 3.2, z0 + 1.9, true);
  cart(L, x0 + 2.6, z0 + 8.7, 1.5);
  wagon(L, x1 - 3.2, z0 + 5.3, true, true);
  for (const [x, z, out] of [[x0 + 0.34, z0 + 5.2, 1], [x1 - 0.34, z0 + 1.8, -1]]) L.quad('wheel', [x, 0, z + out * 0.6], [x, 0, z - out * 0.6], [x, 1.2, z - out * 0.6], [x, 1.2, z + out * 0.6]);

  // The yard: a low wall on the ring street with a cart gate between piers, a trough, a
  // mounting block, pails by the stalls.
  const stone = { ...ASHLAR, tint: 0.88, faces: { top: { ...ASHLAR, tint: 1.04 } } };
  for (const [a, b] of [[a0 + 0.3, 96.55], [105.45, a1 - 0.3]]) L.box([a, 0, z0], [b, 1.2, z0 + 0.5], stone);
  for (const x of [96.9, 105.1]) {
    L.box([x - 0.35, 0, z0 - 0.1], [x + 0.35, 2.6, z0 + 0.6], { ...ASHLAR, tint: 0.92 });
    L.trimBox([x - 0.4, 2.45, z0 - 0.15], [x + 0.4, 2.6, z0 + 0.65], { ...ASHLAR, tint: 1.05 });
    L.pyramid([x, z0 + 0.25], 0.4, 2.6, 0.4, ASHLAR);
  }
  trough(L, 93.5, 36.65);
  mountingBlock(L, 106.2, z0 + 0.5);
  for (const x of [a0 + bay - 0.5, a0 + 3 * bay + 0.5, a0 + 5 * bay - 0.5]) {
    L.place(x, stalls - 0.5, () => L.breakable('wood', () => octagon(L, [x, stalls - 0.5], 0.22, 0, 0.32, { tex: 'barrelSide', fit: true, faces: { top: SOOT } })));
  }
  paving(L, 'earth', [a0, z0 + 0.5], [a1, stalls], 2, TROD);
  paving(L, 'basket', [a0, stalls + 0.3], [a1, back - 0.6], 2, [0.78, 0.72, 0.5]);
  // Hay in the loft, what is left of it.
  for (const [x, z, y] of [[x0 + 1.2, 50.6, loft + 0.3], [x0 + 2.4, 50.7, loft + 0.3], [x0 + 1.8, 50.65, loft + 0.85], [x1 - 1.3, 46.3, loft + 0.3], [106.5, 50.8, loft], [107.7, 50.75, loft]]) {
    L.breakable('cloth', () => L.box([x - 0.55, y, z - 0.4], [x + 0.55, y + 0.55, z + 0.4], HEMP));
  }
}

// The planes of a box turned any way: its centre, its three axes (unit vectors at right
// angles), and its half sizes along them.
function turnedPlanes(c, axes, half) {
  return axes.flatMap((n, i) => {
    const at = n[0] * c[0] + n[1] * c[1] + n[2] * c[2];
    return [{ n, d: at + half[i] }, { n: n.map((v) => -v), d: -at + half[i] }];
  });
}

// A hide hung over a pole to dry: two flat pieces, drawn only, like washing.
function hide(L, x, z, y, alongX, tint, w = 1.1, drop = 1.5) {
  for (const s of [-0.05, 0.05]) {
    if (alongX) L.quad('flat', [x - w / 2, y - drop, z + s * 4], [x + w / 2, y - drop, z + s * 4], [x + w / 2, y, z + s], [x - w / 2, y, z + s], undefined, tint);
    else L.quad('flat', [x + s * 4, y - drop, z + w / 2], [x + s * 4, y - drop, z - w / 2], [x + s, y, z - w / 2], [x + s, y, z + w / 2], undefined, tint);
  }
}
const HIDES = [[0.42, 0.33, 0.24], [0.5, 0.4, 0.28], [0.36, 0.28, 0.22]];

// A wooden tub: it breaks.
const tub = (L, x, z, r = 0.45, h = 0.5) => L.place(x, z, () => L.breakable('wood', () => octagon(L, [x, z], r, 0, h, { tex: 'barrelSide', fit: true, faces: { top: SOOT } })));

// ---------------------------------------------------------------------------------------
// The tanners, from west to east: the tanner's house and his neighbour's on the ring
// street with the bark barn behind them; the beam house, a lean-to against their flank
// where hides were scraped; the pit yard; the bark store; two drying sheds.
//
// The pits could not be dug: the ground here is the ring's own. They are built up, as
// tan pits are where the water stands high: a grid of stone walls a metre tall and wide
// enough to run along, eighteen pits between them, dry to the bottom.
const PITS = { x0: -96, z0: 36.5, wall: 0.8, w: 4.2, d: 3.6, cols: 6, rows: 3, top: 1 };
const DRYING = { z0: 35.4, z1: 51.2, deck: 3.8, eave: 7, sheds: [[-58, -48.6], [-45.4, -36]] };
function tanners(L, rng) {
  houses(L, rng, [
    [-124, 35.6, -114.5, 44, 3, 'plaster', 'x', { jetty: ['north'], bare: ['south'] }],
    [-114.5, 35.9, -105, 44, 2, 'plaster', 'z', { jetty: ['north'], bare: ['south', 'east'] }],
  ]);
  windows(L, { axis: 'z', at: -105, from: 35.9, to: 44, out: 1 }, 2, false);
  // The bark barn: boards on a frame, a hoist in its west gable.
  // Its eaves on the back street are a boarded gutter at the stables' height: the beam
  // house's roof is the slow way onto it.
  const barn = { x0: -124, x1: -105, z0: 44, z1: 51.6, eave: 6.05, gutter: 0.5 };
  L.box([barn.x0, 0, barn.z0], [barn.x1, barn.eave - 0.2, barn.z1], { ...BOARD, faces: { north: null, top: null, bottom: null } });
  L.box([barn.x0, barn.eave - 0.2, barn.z0], [barn.x1, barn.eave, barn.z1 - barn.gutter], { ...BOARD, faces: { north: null, top: null, bottom: null } });
  L.box([barn.x0, barn.eave - 0.2, barn.z1 - barn.gutter], [barn.x1, barn.eave, barn.z1], { ...BEAM, faces: { top: { tex: 'flat', tile: 1, tint: [0.3, 0.32, 0.32] } } });
  const barnRidge = barn.eave + ((barn.z1 - barn.gutter - barn.z0) / 2) * 0.62;
  L.gable({ x0: barn.x0, x1: barn.x1, z0: barn.z0, z1: barn.z1 - barn.gutter, y0: barn.eave, ridge: barnRidge, axis: 'x' }, { ...SLATE, faces: { bottom: null, east: BOARD, west: BOARD } });
  louvre(L, (barn.x0 + barn.x1) / 2, (barn.z0 + barn.z1 - barn.gutter) / 2, barnRidge);
  for (let x = barn.x0; x <= barn.x1 + 0.01; x += (barn.x1 - barn.x0) / 5) L.trimBox([x - 0.12, 0, barn.z1], [x + 0.12, barn.eave, barn.z1 + 0.07], BEAM);
  for (const y of [0.14, 2.9, barn.eave - 0.14]) L.trimBox([barn.x0, y - 0.14, barn.z1], [barn.x1, y + 0.14, barn.z1 + 0.05], BEAM);
  for (const z of [barn.z0 + 0.12, (barn.z0 + barn.z1) / 2, barn.z1 - 0.12]) L.trimBox([barn.x0 - 0.07, 0, z - 0.12], [barn.x0, barn.eave, z + 0.12], BEAM);
  for (const y of [0.14, 2.9]) L.trimBox([barn.x0 - 0.05, y - 0.14, barn.z0], [barn.x0, y + 0.14, barn.z1], BEAM);
  hoist(L, { axis: 'z', at: barn.x0, out: -1 }, (barn.z0 + barn.z1 - barn.gutter) / 2, barn.eave - 0.5, 0.9);
  wallLantern(L, -114.5, 3.3, barn.z1, 0, 1);

  // The beam house: a lean-to on posts against the flank of the house and the barn,
  // boarded at its two ends. Under it, the beams the hides were thrown over, and tubs.
  const lean = { x0: -105, x1: -99.5, z0: 36.5, z1: 51, low: 3.2, high: 4.4 };
  const under = (x) => lean.low - 0.2 + ((lean.x1 - x) * (lean.high - lean.low)) / (lean.x1 - lean.x0);
  L.solid(slopePlanes({ min: [lean.x0, lean.z0], max: [lean.x1, lean.z1], low: lean.low, high: lean.high, rises: '-x', thick: 0.2 }), { ...SLATE, faces: { north: BEAM, south: BEAM, east: BEAM, west: BEAM } });
  L.quad('rafters', [lean.x1, under(lean.x1) - 0.015, lean.z1], [lean.x0, under(lean.x0) - 0.015, lean.z1], [lean.x0, under(lean.x0) - 0.015, lean.z0], [lean.x1, under(lean.x1) - 0.015, lean.z0], [0, 0, 3, 7], 0.7);
  for (const [za, zb] of [[lean.z0, lean.z0 + 0.25], [lean.z1 - 0.25, lean.z1]]) {
    L.solid(slopePlanes({ min: [lean.x0, za], max: [lean.x1 - 0.2, zb], low: under(lean.x1 - 0.2) - 0.02, high: under(lean.x0) - 0.02, rises: '-x', base: 0 }), BOARD);
  }
  for (const z of [40.1, 43.75, 47.4]) post(L, lean.x1 - 0.13, z, 0, under(lean.x1 - 0.13) - 0.02);
  L.box([lean.x1 - 0.25, under(lean.x1) - 0.24, lean.z0 + 0.25], [lean.x1 - 0.01, under(lean.x1 - 0.25), lean.z1 - 0.25], { ...BEAM, faces: { top: null } });
  for (const z of [38.4, 42, 45.6, 49.2]) {
    L.breakable('wood', () => {
      L.solid(slopePlanes({ min: [-103.6, z - 0.2], max: [-101.7, z + 0.2], low: 0.45, high: 1.15, rises: '-x', thick: 0.2 }), BEAM);
      for (const [x, h] of [[-103.45, 0.88], [-101.85, 0.28]]) L.trimBox([x - 0.06, 0, z - 0.16], [x + 0.06, h, z + 0.16], BEAM);
    });
  }
  for (const [x, z] of [[-100.7, 38.5], [-100.7, 45.7], [-104.2, 47.5]]) tub(L, x, z);
  for (const z of [40.2, 47.4]) picture(L, 'toolRack', { axis: 'z', at: lean.x0 + 0.03, c: z, y0: 1.5, w: 2, h: 1, out: 1 });

  // The pit yard.
  const { x0, z0, wall: t, w, d, cols, rows, top } = PITS;
  const px = (k) => x0 + k * (w + t), pz = (r) => z0 + r * (d + t);
  const kerb = { ...ASHLAR, tint: 0.82, faces: { top: { ...SLAB, tint: 0.72 }, bottom: null } };
  for (let r = 0; r <= rows; r++) L.box([x0, 0, pz(r)], [px(cols) + t, top, pz(r) + t], kerb);
  for (let k = 0; k <= cols; k++) L.box([px(k), 0, z0], [px(k) + t, top, pz(rows) + t], kerb);
  // What is left in them: lime in the first two, pale; bark liquor in the rest, dried dark.
  for (let k = 0; k < cols; k++) {
    for (let r = 0; r < rows; r++) {
      const tint = k < 2 ? [0.74, 0.74, 0.66] : (k + r) % 2 ? [0.3, 0.22, 0.17] : [0.36, 0.26, 0.19];
      paving(L, 'earth', [px(k) + t, pz(r) + t], [px(k + 1), pz(r + 1)], 2, tint);
    }
  }
  const xe = px(cols) + t, ze = pz(rows) + t;
  paving(L, 'earth', [lean.x1, STREET + 0.6], [DRYING.sheds[0][0], z0], 2, TROD);
  paving(L, 'earth', [lean.x1, ze], [DRYING.sheds[0][0], BACK.z0 - 0.4], 2, TROD);
  paving(L, 'earth', [lean.x1, z0], [x0, ze], 2, TROD);
  paving(L, 'earth', [xe, z0], [-62.5, ze], 2, TROD);
  // The bark store: a low boarded shed against the first drying shed, its roof a step
  // from the pit walls and level with the drying floor at its head. Bark tipped beside it.
  L.solid(slopePlanes({ min: [-62.5, 38], max: [-58, 48], low: 3, high: 3.6, rises: '+x', base: 0 }), { ...BOARD, faces: { slope: { ...SLATE, tint: 0.8 }, bottom: null } });
  for (const z of [38.12, 43, 47.88]) L.trimBox([-62.57, 0, z - 0.12], [-62.5, 3, z + 0.12], BEAM);
  L.trimBox([-62.55, 0, 38], [-62.5, 0.28, 48], BEAM);
  L.pyramid([-60.3, 36.5], 1.4, 0, 0.8, { tex: 'earth', tile: 2, tint: [0.4, 0.28, 0.2], hide: ['bottom'] });
  cart(L, -79, 35.45, Math.PI / 2, 'sacks');
  sacks(L, -63.4, 49.4, 0.4);
  sacks(L, -64.1, 37.4, 1.2);

  // The drying sheds: two floors of air under a roof. The posts run from the ground to
  // the eaves; the drying floor is open on its long sides, with nothing drawn to hold
  // anyone in, and boarded at its ends. A stair goes up inside each.
  const { z0: d0, z1: d1, deck, eave } = DRYING, boards = { ...BOARD, faces: { bottom: CEILING } };
  DRYING.sheds.forEach(([a, b], n) => {
    const mid = (a + b) / 2;
    for (const z of [d0 + 0.14, 40.7, 45.9, d1 - 0.14]) for (const x of [a + 0.14, b - 0.14]) post(L, x, z, 0, eave, 0.28);
    for (const z of [40.7, 45.9]) post(L, mid, z, 0, deck - 0.2, 0.28);
    // The stair goes up inside the shed's outer side; the two sheds mirror each other.
    const s0 = n === 0 ? a + 0.4 : b - 1.8, s1 = s0 + 1.4;
    slab(L, [a + 0.02, d0 + 0.02], [b - 0.02, d1 - 0.02], deck - 0.2, deck, boards, [[s0, 40.3, s1, 44.4]]);
    stairs(L, { min: [s0, 38.6], max: [s1, 44.4], low: 0, high: deck, rises: '+z', thick: 0.25, style: STAIR, open: ['east', 'west'], on: 0 });
    for (const [za, zb] of [[d0 + 0.06, d0 + 0.2], [d1 - 0.2, d1 - 0.06]]) {
      L.box([a + 0.28, deck, za], [b - 0.28, eave, zb], BOARD);
      for (let y = deck + 0.5; y < eave - 0.2; y += 0.55) {
        L.trimBox([a + 0.28, y, za - 0.03], [b - 0.28, y + 0.08, za], BEAM);
        L.trimBox([a + 0.28, y, zb], [b - 0.28, y + 0.08, zb + 0.03], BEAM);
      }
    }
    L.gable({ x0: a, x1: b, z0: d0, z1: d1, y0: eave, ridge: eave + ((b - a) / 2) * 0.55, axis: 'z' }, { ...SLATE, faces: { bottom: CEILING, north: BOARD, south: BOARD } });
    for (const x of [a + 0.14, b - 0.14]) {
      // (The plates under the eaves and under the floor's edges are beams within a jump's reach: solid.)
      L.box([x - 0.12, eave - 0.3, d0 + 0.28], [x + 0.12, eave, d1 - 0.28], { ...BEAM, faces: { top: null } });
      L.box([x - 0.12, deck - 0.46, d0 + 0.28], [x + 0.12, deck - 0.2, d1 - 0.28], { ...BEAM, faces: { top: null } });
      for (const z of [40.7, 45.9]) for (const s of [-1, 1]) brace(L, [x, eave - 1.1, z + s * 0.14], [x, eave - 0.3, z + s * 0.94], BEAM);
    }
    // Poles across the drying floor above head height, hides over some of them; a
    // frame of hides below, out of the way between the posts.
    for (let z = d0 + 1.9, i = 0; z < d1 - 1; z += 2.6, i++) {
      L.trimBox([a + 0.28, 6.32, z - 0.04], [b - 0.28, 6.4, z + 0.04], BEAM);
      for (const [dx, k] of [[-2.9, 0], [-1.2, 1], [1.4, 2], [3, 3]]) if ((i + k + n) % 3 !== 0) hide(L, mid + dx, z, 6.42, true, HIDES[(i + k) % 3]);
    }
    const hx = n === 0 ? b - 0.14 : a + 0.14;
    L.trimBox([hx - 0.06, 2.4, 40.84], [hx + 0.06, 2.48, 50.92], BEAM);
    for (const [z, k] of [[43.3, 0], [48.5, 1]]) hide(L, hx, z, 2.5, false, HIDES[(k + n) % 3], 1.6, 1.7);
    paving(L, 'earth', [a, d0], [b, d1], 2, [0.42, 0.38, 0.32]);
  });
  for (const [x, z] of [[-50, 37.2], [-49.6, 49.6], [-37.3, 37.1], [-44.3, 49.2]]) tub(L, x, z);
  sacks(L, -52.6, 49.9, 0.2);
  sacks(L, -39.4, 36.6, 1.3);
  barrel(L, -44.5, 36.9, 0);
  // A lantern hung under the drying floor of the first shed.
  const [lx, lz] = [-53.3, 43.3];
  L.trimBox([lx - 0.02, 3.1, lz - 0.02], [lx + 0.02, deck - 0.2, lz + 0.02], IRONWORK);
  L.trimBox([lx - 0.14, 2.6, lz - 0.14], [lx + 0.14, 3.1, lz + 0.14], { tex: 'lampGlass', fit: true });
  L.lamp(lx, 2.85, lz, 9, LAMP_LIGHT);
  L.halo(lx, 2.85, lz, 2, LAMP_HALO);
}

// ---------------------------------------------------------------------------------------
// The windmill, in the south-west corner: a stone tower on a mound of turf. Steps go up
// the mound from the ring street; a timber stair goes on up to the stage, the gallery
// round the tower from which the sails were set. The sails stand crossed on the east
// face, looking down the back street: their stocks are beams like any other, and a stock
// leaning at 45 degrees is ground.
const MILL = { x: -148, z: 54, base: 16, top: 7, height: 5, foot: 3.6, head: 2.7, tall: 16, stage: 8.6, hub: 15.2, arm: 6 };
function windmill(L) {
  const { x: cx, z: cz, base, top, height: h, foot, head, tall, stage, hub, arm } = MILL;
  paving(L, 'grass', [-168, STREET], [-128, WALK.z1], 2, 0.8);
  const turf = { tex: 'grass', tile: 2, tint: 0.9, hide: ['bottom'] };
  const slopes = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([sx, sz]) => {
    const l = Math.hypot(h, base - top), n = [(sx * h) / l, (base - top) / l, (sz * h) / l];
    return { n, d: n[0] * (cx + sx * base) + n[2] * (cz + sz * base) };
  });
  L.solid([{ n: [0, 1, 0], d: h }, { n: [0, -1, 0], d: 0 }, ...slopes], turf);
  stairs(L, { min: [cx - 1.2, cz - base], max: [cx + 1.2, cz - top], low: 0, high: h, rises: '+z', base: 0, style: { ...ASHLAR, tint: 0.85 } });

  // The tower: eight sides, drawn in as it rises.
  const sides = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4, c = Math.round(Math.cos(a) * 1e6) / 1e6, s = Math.round(Math.sin(a) * 1e6) / 1e6;
    const l = Math.hypot(tall - h, foot - head), n = [(c * (tall - h)) / l, (foot - head) / l, (s * (tall - h)) / l];
    return { n, d: n[0] * (cx + c * foot) + n[1] * h + n[2] * (cz + s * foot) };
  });
  L.solid([{ n: [0, 1, 0], d: tall }, { n: [0, -1, 0], d: h - 0.1 }, ...sides], { ...ASHLAR, tint: 0.92, hide: ['bottom', 'top'] });
  const radius = (y) => foot - ((foot - head) * (y - h)) / (tall - h);
  // A slit on each of four faces, and the old door walled up: all pictures, laid to the lean of the wall.
  const onFace = (tex, sx, sz, y0, y1, half, tint = 0.9) => {
    const at = (y, side) => [cx + sx * (radius(y) + 0.02) - sz * side * half, y, cz + sz * (radius(y) + 0.02) + sx * side * half];
    L.quad(tex, at(y0, 1), at(y0, -1), at(y1, -1), at(y1, 1), undefined, tint);
  };
  for (const [sx, sz] of [[0, -1], [0, 1], [-1, 0]]) onFace('stoneSlit', sx, sz, 10.4, 13.6, 1.1);
  onFace('stoneBricked', 0, -1, h, h + 3.6, 1.35, 0.92);
  // Courses round the tower: at its foot, under the stage, half-way and under the cap.
  for (const [y, deep, proud] of [[h, 0.5, 0.1], [stage - 0.5, 0.28, 0.06], [12.2, 0.24, 0.06], [tall - 0.36, 0.36, 0.1]]) {
    L.trim(octagonPlanes(cx, cz, radius(y) + proud, y, y + deep), { ...ASHLAR, tint: 1.06 });
  }
  // The cap, and the wind shaft out of its east end.
  L.gable({ x0: cx - 3.2, x1: cx + 3.2, z0: cz - 2.9, z1: cz + 2.9, y0: tall, ridge: tall + 2.6, axis: 'x' }, { ...BEAM, faces: { bottom: SOOT, east: BOARD, west: BOARD } });
  const sx = cx + 4.25;
  L.box([cx + 2.6, hub - 0.2, cz - 0.2], [sx + 0.35, hub + 0.2, cz + 0.2], BEAM);
  // The sails: two stocks crossed, each 12 m long, with the frames the cloths were spread on.
  const k = Math.SQRT1_2;
  for (const s of [-1, 1]) {
    const along = [0, k, s * k], across = [0, k, -s * k];
    L.solid(turnedPlanes([sx, hub, cz], [along, across, [1, 0, 0]], [arm, 0.17, 0.25]), BEAM);
    for (const e of [-1, 1]) {
      // Each arm's frame trails on one side of its stock: three laths and nine bars.
      const point = (out, off) => [sx, hub + e * out * along[1] + off * across[1] * e, cz + e * out * along[2] + off * across[2] * e];
      for (const off of [0.55, 1.05, 1.55]) L.trim(turnedPlanes(point((arm + 1.4) / 2, off), [along, across, [1, 0, 0]], [(arm - 1.4) / 2, 0.025, 0.04]), BEAM);
      for (let out = 1.4; out <= arm + 0.01; out += (arm - 1.4) / 8) L.trim(turnedPlanes(point(out, 0.86), [along, across, [1, 0, 0]], [0.03, 0.72, 0.03]), BEAM);
    }
  }
  // The stage: a boarded deck round the tower on braces, a boarded parapet round its
  // edge, and the stair up to it from the mound on the west side.
  const out = 5.2, inn = 2.3, deck = { ...BOARD, faces: { bottom: SOOT } }, y0 = stage - 0.2, rail = { ...BOARD, tint: 0.62 }, top1 = stage + 0.95;
  L.box([cx - out, y0, cz - out], [cx + out, stage, cz - inn], deck);
  L.box([cx - out, y0, cz + inn], [cx + out, stage, cz + out], deck);
  L.box([cx - out, y0, cz - inn], [cx - inn, stage, cz + inn], deck);
  L.box([cx + inn, y0, cz - inn], [cx + out, stage, cz + inn], deck);
  const s0 = cx - out - 1.4, head0 = cz + 3.2;
  stairs(L, { min: [s0, head0 - 6.2], max: [cx - out, head0], low: h, high: stage, rises: '+z', thick: 0.25, style: STAIR, open: ['west', 'east'], on: h });
  L.box([s0, y0, head0], [cx - out, stage, cz + out], deck);
  for (const [a, b] of [[[cx - out, stage, cz - out], [cx + out, top1, cz - out + 0.08]], [[cx - out, stage, cz + out - 0.08], [cx + out, top1, cz + out]], [[cx + out - 0.08, stage, cz - out + 0.08], [cx + out, top1, cz + out - 0.08]],
    [[cx - out, stage, cz - out + 0.08], [cx - out + 0.08, top1, head0]], [[s0, stage, head0], [s0 + 0.08, top1, cz + out]], [[s0 + 0.08, stage, cz + out - 0.08], [cx - out, top1, cz + out]]]) {
    L.box(a, b, rail);
    L.trimBox([a[0] - 0.03, top1, a[2] - 0.03], [b[0] + 0.03, top1 + 0.05, b[2] + 0.03], BEAM);
  }
  for (const [px, pz] of [[s0 + 0.1, cz + out - 0.1], [s0 + 0.1, head0 + 0.1]]) pole(L, px, pz, h - 0.6, y0, BEAM);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (const side of [-1.6, 1.6]) {
      const from = [cx + dx * (radius(stage - 2.2) - 0.05) - dz * side, stage - 2.2, cz + dz * (radius(stage - 2.2) - 0.05) + dx * side];
      brace(L, from, [from[0] + dx * 2, y0, from[2] + dz * 2], BEAM);
    }
  }
  // Two old stones at the foot of the steps, a bare tree on either side of the mound.
  octagon(L, [cx + 2.6, cz - base - 1.4], 0.75, 0, 0.3, { ...ASHLAR, tint: 0.8 });
  octagon(L, [cx + 2.9, cz - base - 1.2], 0.7, 0.3, 0.58, { ...ASHLAR, tint: 0.88 });
  deadTree(L, -163.5, 39.5, 7.5);
  deadTree(L, -165, 70.5, 6.5);
}

// ---------------------------------------------------------------------------------------
// The mills, in the south-east corner: two stone mills on either side of their race, a
// wheel on each. The race (ring/race.js) is the moat's way out: as deep as the moat,
// it comes in under the end of the back street and runs between the mills' walls and
// two stone banks to the sluice in the town wall, which is shut.
const BANK = 1.2;
function wheel(L, cx, cy, z0, z1, R = 2.5, r = 1.95) {
  const timber = { ...PLANK, tint: 0.5 }, dark = { ...PLANK, tint: 0.38 }, zm = (z0 + z1) / 2, t = Math.PI / 8;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, n = [Math.cos(a), Math.sin(a), 0], at = n[0] * cx + n[1] * cy;
    const up = [-Math.sin(a + t), Math.cos(a + t), 0], down = [Math.sin(a - t), -Math.cos(a - t), 0];
    L.solid([{ n, d: at + R }, { n: n.map((v) => -v), d: -at - r }, { n: up, d: up[0] * cx + up[1] * cy }, { n: down, d: down[0] * cx + down[1] * cy },
      { n: [0, 0, 1], d: z1 }, { n: [0, 0, -1], d: -z0 }], { ...timber, faces: { north: dark, south: dark } });
    // A spoke to the middle of each felloe on either side, and two floats across it.
    for (const z of [z0 + 0.12, z1 - 0.12]) L.trim(turnedPlanes([cx + n[0] * (r + 0.3) / 2, cy + n[1] * (r + 0.3) / 2, z], [n, [-n[1], n[0], 0], [0, 0, 1]], [(r - 0.3) / 2, 0.08, 0.06]), dark);
    for (const b of [a - t / 2, a + t / 2]) {
      const u = [Math.cos(b), Math.sin(b), 0];
      L.trim(turnedPlanes([cx + u[0] * (R + 0.09), cy + u[1] * (R + 0.09), zm], [u, [-u[1], u[0], 0], [0, 0, 1]], [0.16, 0.03, (z1 - z0) / 2 - 0.04]), dark);
    }
  }
  const hub = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4, n = [Math.cos(a), Math.sin(a), 0];
    return { n, d: n[0] * cx + n[1] * cy + 0.36 };
  });
  L.solid([...hub, { n: [0, 0, 1], d: z1 + 0.16 }, { n: [0, 0, -1], d: -(z0 - 0.16) }], dark);
}
function mills(L, rng) {
  const { head: x0, x1, z0, z1 } = RACE, bank = BANK;
  house(L, rng, { min: [132, 35.8], max: [150, z0], storeys: 3, kind: 'stone', roof: 'x', edge: false, shops: false });
  house(L, rng, { min: [146, z1], max: [164, WALK.z1], storeys: 2, kind: 'stone', roof: 'z', bare: ['south'], edge: false, shops: false });
  const axle = BED + 2.75;
  wheel(L, 139, axle, z0 + 0.1, z0 + 1.5);
  wheel(L, 157, axle, z1 - 1.5, z1 - 0.1);
  // Where each shaft goes into its mill: a boxed frame on the wall, within the wheel.
  L.box([138.2, axle - 0.85, z0], [139.8, axle + 1.15, z0 + 0.45], { ...BEAM, faces: { north: null } });
  L.box([156.2, axle - 0.85, z1 - 0.45], [157.8, axle + 1.15, z1], { ...BEAM, faces: { south: null } });
  // The banks: a stone walk along each side of the race where no mill stands, a wall
  // across its head with the rack in it, and a wall across the slot behind the south mill.
  const stone = { ...ASHLAR, tint: 0.8, faces: { top: { ...SLAB, tint: 0.78 }, bottom: null } };
  L.box([x0, 0, z1], [146, bank, z1 + 2.2], stone);
  L.box([150, 0, z0 - 2.2], [x1, bank, z0], stone);
  L.box([x0, 0, z0 - 2.2], [132, bank, z0], stone);
  L.box([x0 - 0.6, 0, z0 - 2.2], [x0, bank, z1 + 2.2], stone);
  L.box([164, 0, z1], [x1, bank, z1 + 0.6], stone);
  // The sluice: boards between two stone posts, shutting the arch through the town wall.
  picture(L, 'archStone', { axis: 'z', at: x1 - 0.02, c: (z0 + z1) / 2, y0: BED + 2.4, w: 3.2, h: 1.9, out: -1, tint: 0.7 });
  for (const [za, zb] of [[z0, z0 + 0.4], [z1 - 0.4, z1]]) L.box([x1 - 0.5, BED, za], [x1, BED + 3.1, zb], { ...ASHLAR, tint: 0.75 });
  L.box([x1 - 0.24, BED, z0 + 0.4], [x1 - 0.12, BED + 2.6, z1 - 0.4], BEAM);
  L.trimBox([x1 - 0.42, BED + 3.1, z0 + 0.1], [x1 - 0.1, BED + 3.34, z1 - 0.1], BEAM);
  L.trimBox([x1 - 0.3, BED + 2.6, (z0 + z1) / 2 - 0.04], [x1 - 0.22, BED + 3.1, (z0 + z1) / 2 + 0.04], IRONWORK);
  // A lean-to against each mill, on its yard; stones, a wagon, sacks and casks.
  shed(L, [143.5, 64], [146, 68]);
  shed(L, [150, 39.4], [152.5, 43.4]);
  for (const [x, z, n] of [[154.6, 47.6, 2], [156.3, 48.2, 1], [131.6, 61.8, 2]]) {
    for (let i = 0; i < n; i++) octagon(L, [x + i * 0.08, z - i * 0.05], 0.75 - i * 0.04, i * 0.3, (i + 1) * 0.3, { ...ASHLAR, tint: 0.8 + i * 0.08 });
  }
  wagon(L, 158.5, 40.5, false, true);
  sacks(L, 151, 46.4, 0.3);
  sacks(L, 151.1, 47.5, 1.1);
  sacks(L, 145.2, 61.6, 0.2);
  barrel(L, 153.4, 38.9, 0);
  barrel(L, 142.6, 69.6, 0);
  cart(L, 136.5, 66.5, 0.4, 'sacks');
  paving(L, 'slab', [150, 35.8], [x1, z0 - 2.2], 3, 0.8);
  paving(L, 'slab', [x0, z1 + 2.2], [146, WALK.z1], 3, 0.8);
  wallLantern(L, 150, 3.2, 47.6, 1, 0);
}

// ---------------------------------------------------------------------------------------
// The Horse Fair: the square in front of the start. It is open, and it is empty. The way
// from the gate to the ropewalk's door is the road across it, and the back street crosses
// that; both are left clear. On either side of the road is the ground the horses stood
// on, trodden to earth, with the rails they were tied to: three a side, a stride apart.
// A cross stands at one side of the square and a dry well at the other.
// A wattle hurdle between two stakes, as pens at a fair were made of. It breaks.
function hurdle(L, x0, x1, z) {
  L.breakable('wood', () => {
    L.box([x0, 0.12, z - 0.04], [x1, 1.1, z + 0.04], { tex: 'basket', tile: 1, tint: 0.78 });
    for (const x of [x0, x1]) L.box([x - 0.05, 0, z - 0.05], [x + 0.05, 1.25, z + 0.05], BEAM);
  });
}
// A fair's standard: a pole in a stone socket with a yard at its head and a banner hung
// from the yard, on the side away from the road.
function standard(L, x, z, side) {
  octagon(L, [x, z], 0.22, 0, 0.35, { ...ASHLAR, tint: 0.8 });
  octagon(L, [x, z], 0.09, 0.35, 7.4, BEAM);
  L.trimBox([Math.min(x, x + side * 1.5) - 0.05, 7, z - 0.05], [Math.max(x, x + side * 1.5) + 0.05, 7.12, z + 0.05], BEAM);
  for (const out of [-1, 1]) picture(L, 'banner', { axis: 'x', at: z + out * 0.03, c: x + side * 0.85, y0: 3.4, w: 1.2, h: 3.6, out });
}
const FAIR = { x0: -30, x1: 30, z0: STREET, z1: LANE.z0, road: 4, rails: [10, 17, 24] };
function fair(L) {
  for (const s of [-1, 1]) {
    paving(L, 'earth', [Math.min(s * 6, s * 28), 37], [Math.max(s * 6, s * 28), 50.5], 2, TROD);
    for (const x of FAIR.rails) {
      L.box([s * x - 0.1, 1.06, 39], [s * x + 0.1, 1.2, 49], BEAM);
      for (let z = 39.1; z < 49; z += 2.45) L.trimBox([s * x - 0.07, 0, z - 0.07], [s * x + 0.07, 1.06, z + 0.07], BEAM);
    }
    // A trough at the head of each ground, by the ring street, and a mounting block.
    trough(L, s * 14, 35.65);
  }
  mountingBlock(L, -21.2, 35.1);
  // Between each pair of rails the ground is a pen, closed at either end by wattle
  // hurdles with a gap between them: a way straight through for whoever runs at it, and
  // the hurdles break. A wagon stands beyond the last rail on each side.
  for (const s of [-1, 1]) {
    for (let k = 0; k + 1 < FAIR.rails.length; k++) {
      const [a, b] = [s * FAIR.rails[k], s * FAIR.rails[k + 1]].sort((p, q) => p - q), gap = 0.9;
      for (const z of [39, 49]) {
        for (const [x0, x1] of [[a + 0.25, (a + b) / 2 - gap], [(a + b) / 2 + gap, b - 0.25]]) hurdle(L, x0, x1, z);
      }
    }
    wagon(L, s * 26.4, 44, false, s < 0);
  }
  // The fair's two standards, either side of the road where the back street crosses it:
  // they are what the gate's arch frames.
  for (const s of [-1, 1]) standard(L, s * 4.6, 51, s);
  // The cross: three steps, a shaft, a head.
  const [cx, cz] = [-20, 62];
  [[1.4, 0, 0.25, 0.92], [1.1, 0.25, 0.5, 1], [0.8, 0.5, 0.75, 1.06]].forEach(([r, y0, y1, tint]) => octagon(L, [cx, cz], r, y0, y1, { ...ASHLAR, tint }));
  octagon(L, [cx, cz], 0.28, 0.75, 4.2, { tex: 'ashlar', tile: 2.4 });
  octagon(L, [cx, cz], 0.5, 4.2, 4.5, { ...ASHLAR, tint: 1.1 });
  L.pyramid([cx, cz], 0.34, 4.5, 0.9, ASHLAR);
  // The well, with a trough beside it.
  well(L, 20, 62);
  trough(L, 23.9, 61.95);
  // What the fair left: a booth at each side of the square, a cart by the cross, casks by the well.
  booth(L, [-29, 59.6], [-27.2, 62.4], 'east', 'goodsWares');
  booth(L, [27.2, 59.6], [29, 62.4], 'west', 'goodsWares');
  booth(L, [-6.6, 59.6], [-4.8, 62.4], 'east', 'goodsWares');
  booth(L, [4.8, 59.6], [6.6, 62.4], 'west', 'goodsWares');
  cart(L, -24.6, 64, 1.9, 'sacks');
  barrel(L, 18.2, 63.6, 0);
  barrel(L, 18.9, 64.1, 0);
  lampPost(L, -17.4, 62);
  lampPost(L, 17.4, 62);
}

// Timber as it was left to season, in the open ground between the stables and the mills:
// baulks on bearers, in stacks of one, two and three courses, against the walls on either
// side. The middle is left to the carts. Nothing here is taller than a runner vaults.
function timberYard(L) {
  const stack = (x0, z0, x1, z1, courses) => {
    for (let z = z0 + 0.4; z < z1; z += (z1 - z0 - 0.8) / 2) L.trimBox([x0 - 0.04, 0, z - 0.12], [x1 + 0.04, 0.18, z + 0.12], BEAM);
    for (let k = 0; k < courses; k++) {
      const off = k % 2 ? 0.08 : 0;
      L.box([x0 + off, 0.18 + k * 0.4, z0], [x1 + off, 0.18 + (k + 1) * 0.4, z1], { ...PLANK, tint: 0.62 - k * 0.05, faces: { north: BEAM, south: BEAM, bottom: SOOT } });
    }
  };
  stack(118.3, 36.5, 120.7, 41.5, 3);
  stack(118.3, 43, 120.7, 48, 2);
  stack(129.3, 38, 131.7, 43, 1);
  stack(129.3, 44, 131.7, 49, 3);
}

// The back street: a line of flags down its middle for the water, from the mound to the
// mills; a lantern on the stables' back wall; washing hung across it from the inn to
// the Shambles and from the barn to the houses, well over the head of anyone jumping.
function backStreet(L) {
  const mid = (BACK.z0 + BACK.z1) / 2;
  for (let i = 0; i < LENGTHS.length - 1; i++) paving(L, 'slab', [LENGTHS[i], mid - 0.4], [LENGTHS[i + 1], mid + 0.4], 3, 0.6, 0.024);
  wallLantern(L, 101, 3.3, STABLES.z1, 0, 1);
  for (const x of [41, 76.5]) clothesline(L, [x, mid], 'z', 6.6);
  clothesline(L, [-112, mid], 'z', 5.6);
}

export function buildSouth(L) {
  const rng = mulberry32(23);
  ropewalk(L);
  ropeworks(L);
  row(L, rng);
  shambles(L, rng);
  inn(L, rng);
  stables(L);
  tanners(L, rng);
  windmill(L);
  mills(L, rng);
  fair(L);
  timberYard(L);
  backStreet(L);
}
