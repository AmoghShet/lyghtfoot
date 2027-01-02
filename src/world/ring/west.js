import { gablePlanes } from '../../brush.js';
import { mulberry32 } from '../../rng.js';
import { wall, slab, stairs, slopePlanes, brace, paving, picture, wallLantern, octagonPlanes, along, ASHLAR, BRICK, SLATE, PLANK, SLAB, SOOT, BASKET, IRONWORK, CANDLE_LIGHT } from '../kit.js';
import { houses, chimney, eaveOf, STOREY } from '../houses.js';
import { barrel, sacks, cart, table, bench, clothesline, DARK_BOARD } from '../props.js';

// The west side of the ring: the Tenters, where the cloth trades stand outside the old
// town's market.
//
//   x:  outer wall -168 | outer row -168..-152 | back street -152..-146 | inner row
//       -146..-128.6 | ring street (not built here) -128..-120
//   z:  north street -175..-167 | dye house -167..-138 | dyers' yard -138..-102
//       | drying loft -102..-80 | lane -80..-76 | houses -76..-60 | Tenter Row -60..-56
//       | tenter ground -56..34, crossed by the gate street at -14..-6
//
// The cloth went one way, and that way is a straight line the length of the side
// (AXIS): in at the dye house, down its aisle, out into the yard, under the loft, through
// the houses and onto the tenters. The vats stand in two lines either side of it (WEST,
// EAST). Rails and vat rims stand half a running jump apart (STRIDE), so that every
// second one is a jump from the last.
const WALL = -168, ROW = -152, BACK = -146, FRONT = -128.6;
const AXIS = -137, WEST = -141.2, EAST = -132.8;
const STRIDE = 3.7;
// As houses.js builds them: how far a timber storey hangs out, and how steep a roof is.
const JETTY = 0.45, PITCH = 0.95;

const CEILING = { tex: 'rafters', tile: 2, tint: 0.7 };
const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };
const TIMBER = { ...PLANK, tint: 0.5 };
const COPING = { ...SLAB, tint: 0.82 };
// Cloth, by what it was dyed with: woad, madder, weld, and cloth not yet dyed.
const WOAD = [0.3, 0.4, 0.58], MADDER = [0.66, 0.2, 0.2], WELD = [0.78, 0.66, 0.28], WHITE = [0.9, 0.88, 0.8];
const clothOf = (tint) => ({ tex: 'plaster', tile: 2, tint });
const crust = (tint) => ({ tex: 'earth', tile: 2, tint: tint.map((v) => v * 1.25) });

const DYE = { x0: BACK, x1: FRONT - 0.6, z0: -167, z1: -138, eave: 8, ridge: 12.8, t: 0.6, gallery: 3.6, bays: 6 };
const YARD = { z0: -138, z1: -102 };
const LOFT = { x0: BACK, x1: FRONT, z0: -102, z1: -80, floors: [3.2, 6.4], eave: 9.6, ridge: 13.6, t: 0.3 };
const FIELD = { z0: -56, z1: 34, street: [-14, -6] };
// Where the vats stand along their lines: two in the dye house, three in the yard.
const VATS_IN = [-160.3, -152.9], VATS_OUT = [-126.15, -118.75, -111.35];

// A lean-to against a wall: boarded, under a slate roof that falls away from the wall.
// Its low edge is a jump and a pull-up from the street, its high edge a pull-up below a
// two-storey roof.
function leanTo(L, [x0, z0], [x1, z1], rises) {
  L.solid(slopePlanes({ min: [x0, z0], max: [x1, z1], low: 3, high: 4.4, rises, base: 0 }),
    { ...PLANK, tint: 0.78, faces: { slope: { ...SLATE, tint: 0.75 }, bottom: null } });
  const alongX = rises[1] === 'z', low = rises[0] === '+' ? (alongX ? z0 : x0) : (alongX ? z1 : x1), out = rises[0] === '+' ? -1 : 1;
  const [a0, a1] = alongX ? [x0, x1] : [z0, z1];
  const box = (p0, p1, d0, d1, y0, y1) => along(alongX ? 'x' : 'z', p0, p1, Math.min(low + out * d0, low + out * d1), Math.max(low + out * d0, low + out * d1), y0, y1);
  for (const a of [a0 + 0.1, (a0 + a1) / 2, a1 - 0.1]) L.trimBox(...box(a - 0.06, a + 0.06, 0, 0.04, 0, 2.94), TIMBER);
  L.trimBox(...box(a0 + 0.02, a1 - 0.02, 0, 0.05, 2.78, 2.96), { ...PLANK, tint: 0.42 });
  L.trimBox(...box(a0 + 0.02, a1 - 0.02, 0, 0.03, 0, 0.3), { ...PLANK, tint: 0.55 });
}

function rows(L, rng) {
  const back = { bare: ['west'], edge: false, stacks: false };
  const timber = { ...back, shops: false, jetty: ['east'] };
  const free = { edge: false, stacks: false };
  // Each run of the outer row climbs southward a storey at a time, brick, timber, brick,
  // and each lane between two runs has the tall end of one and the low end of the next.
  const RUNS = [[-167, -157.5, -147.5, -138], [-134, -125, -116, -108], [-104, -96, -88, -80]];
  const list = [];
  for (const [a, b, c, d] of RUNS) {
    list.push([WALL, a, ROW - 0.2, b, 2, 'brick', 'flat', back], [WALL, b, ROW - JETTY, c, 3, 'plaster', 'x', timber], [WALL, c, ROW, d, 3, 'brick', 'flat', back]);
  }
  // The last run is two houses, and ends low on the tenter ground.
  list.push([WALL, -76, ROW - JETTY, -68, 3, 'plaster', 'x', timber], [WALL, -68, ROW - 0.2, -60, 2, 'brick', 'flat', back]);
  // The houses between the loft and the tenter ground, either side of the way through.
  list.push([BACK, -76, AXIS - 2, -68, 2, 'brick', 'flat', free], [BACK + JETTY, -68, AXIS - 2, -60, 3, 'plaster', 'z', { ...free, shops: false, jetty: ['west'] }],
    [AXIS + 2, -76, FRONT, -68, 3, 'brick', 'flat', free], [AXIS + 2, -68, FRONT, -60, 2, 'brick', 'flat', free]);
  // The tenter house: the lodge of a gate in the outer wall that has been walled up.
  list.push([WALL, FIELD.street[1], -160.5, 3, 2, 'plaster', 'x', { ...back, shops: false, jetty: ['east'] }]);
  houses(L, rng, list);

  // Chimneys. A flat roof's stands at its back, against the house next to it: on a low
  // roof beside a tall one it is the step between them. A ridge's stands on the ridge,
  // toward the back.
  const flat = (x, z, storeys) => chimney(L, x, z, storeys * STOREY, storeys * STOREY + 1.8);
  const onRidge = (x, z, storeys, span) => {
    const ridge = eaveOf('plaster', storeys) + (span / 2) * PITCH;
    chimney(L, x, z, ridge - 0.8, ridge + 1.4);
  };
  for (const [, b, c] of RUNS) {
    flat(WALL + 1.4, b - 0.5, 2);
    flat(WALL + 1.4, c + 0.5, 3);
    onRidge(WALL + 4.8, (b + c) / 2, 3, c - b);
  }
  onRidge(WALL + 4.8, -72, 3, 8);
  flat(WALL + 1.4, -67.5, 2);
  flat(BACK + 1.4, -68.5, 2);
  onRidge((BACK + AXIS - 2) / 2, -62.4, 3, AXIS - 2 - BACK);
  flat(FRONT - 1.4, -75, 3);
  flat(AXIS + 3.4, -67.5, 2);
  onRidge(WALL + 2.4, -1.5, 2, 9);

  // Lean-tos stand against two-storey brick houses where the rows meet open ground: on
  // the north street, at either end of Tenter Row, and beside the tenter house.
  leanTo(L, [-165.5, -169.4], [-160.5, -167], '+z');
  leanTo(L, [-165.5, -60], [-160.5, -57.6], '-z');
  leanTo(L, [-134.4, -60], [-129.4, -57.6], '-z');
  leanTo(L, [-166.5, 3], [-161.5, 5.4], '-z');

  // The way through the houses is a lane open to the sky, with one room built across it.
  const x0 = AXIS - 2, x1 = AXIS + 2, z0 = -70, z1 = -66;
  L.box([x0, 4, z0], [x1, 8, z1], { ...BRICK, faces: { bottom: SOOT, top: SLATE } });
  for (const [z, out] of [[z0, -1], [z1, 1]]) picture(L, 'brickBay', { axis: 'x', at: z + out * 0.02, c: AXIS, y0: 4, w: 4, h: 4, out });
  L.ways.push({ from: [AXIS, -78.5], to: [AXIS, -57.5] });
  // What carries the room, all of it above the head of anyone jumping through: a beam
  // across each mouth on stone corbels, a plate along each wall, the joists of the floor.
  const beam = { ...PLANK, tint: 0.4 }, joist = { ...PLANK, tint: 0.5 }, stone = { ...ASHLAR, tint: 1.05 };
  for (const [za, zb] of [[z0, z0 + 0.24], [z1 - 0.24, z1]]) {
    L.box([x0, 3.68, za], [x1, 4, zb], beam);
    for (const [xa, xb] of [[x0, x0 + 0.22], [x1 - 0.22, x1]]) {
      L.trimBox([xa, 3.4, za - 0.03], [xb, 3.68, zb + 0.03], stone);
      L.trimBox([xa === x0 ? xa : xb - 0.12, 3.2, za], [xa === x0 ? xa + 0.12 : xb, 3.4, zb], stone);
    }
  }
  for (const [xa, xb] of [[x0, x0 + 0.09], [x1 - 0.09, x1]]) L.trimBox([xa, 3.62, z0 + 0.24], [xb, 3.8, z1 - 0.24], beam);
  for (let i = 1; i < 4; i++) {
    const z = z0 + 0.24 + ((z1 - z0 - 0.48) * i) / 4;
    L.box([x0, 3.8, z - 0.08], [x1, 4, z + 0.08], joist);
  }
  wallLantern(L, x0, 2.9, -68, 1, 0, { radius: 6 });
}

// A round vat: a curb of eight stones with a dry floor inside it. The curb is a thing to
// vault, and its top is wide enough to land on.
const RIM = 0.4, VAT_H = 1.1;
function vat(L, cx, cz, style, dye) {
  const R = STRIDE / 2 + RIM / 2, r = STRIDE / 2 - RIM / 2, c = (v) => Math.round(v * 1e6) / 1e6;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, n = [c(Math.cos(a)), 0, c(Math.sin(a))], at = n[0] * cx + n[2] * cz;
    const lo = a - Math.PI / 8, hi = a + Math.PI / 8;
    const p = [c(Math.sin(lo)), 0, c(-Math.cos(lo))], q = [c(-Math.sin(hi)), 0, c(Math.cos(hi))];
    L.solid([
      { n, d: at + R }, { n: [-n[0], 0, -n[2]], d: -(at + r) },
      { n: p, d: p[0] * cx + p[2] * cz }, { n: q, d: q[0] * cx + q[2] * cz },
      { n: [0, 1, 0], d: VAT_H }, { n: [0, -1, 0], d: 0 },
    ], style);
  }
  L.trim(octagonPlanes(cx, cz, r, 0.02, 0.05), crust(dye));
}

// A lamp hung from a beam whose underside is at `beam`.
function hungLamp(L, x, y, z, beam, radius = 10) {
  L.lamp(x, y, z, radius, CANDLE_LIGHT);
  L.trimBox([x - 0.14, y - 0.2, z - 0.14], [x + 0.14, y + 0.2, z + 0.14], { tex: 'lampGlass', fit: true });
  L.trimBox([x - 0.03, y + 0.2, z - 0.03], [x + 0.03, beam, z + 0.03], IRONWORK);
  L.halo(x, y, z, radius * 0.2, [1.0, 0.95, 0.75]);
}

// The dye house: one brick hall. Vats in two rows with the aisle between; a gallery
// across the south end for the dyestuffs, with a stair up to it and a taking-in door out
// of it over the yard.
function dyeHouse(L) {
  const { x0, x1, z0, z1, eave, ridge, t, gallery, bays } = DYE;
  const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t, mid = (x0 + x1) / 2;
  const bay = (z1 - z0) / bays, line = (i) => z0 + i * bay;
  const brick = { ...BRICK, tint: 0.88 }, inside = { ...BRICK, tint: 0.68 }, gutter = { ...ASHLAR, tint: 0.95 };
  // A window to be vaulted through. A vault lifts a body 1.4 m before it goes in, so the
  // head of the window is clear to 3.2 m above whatever is stood on outside it.
  const lancet = (at, sill = 1) => ({ at, w: 1.4, y0: sill, y1: sill + 2.9, arch: true });
  const light = (at) => ({ at, w: 1.4, y0: 5.2, y1: 7.6, arch: true });
  const ends = { east: brick, west: brick, top: null };
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: { ...inside, faces: { ...ends, north: brick } },
    openings: [lancet(WEST), lancet(AXIS), lancet(EAST), light(AXIS)] });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: { ...inside, faces: { ...ends, south: brick } },
    openings: [{ at: AXIS, w: 2, y0: 0, y1: 3.3, door: true, arch: true }, { at: WEST, w: 1.8, y0: gallery, y1: gallery + 3.6 }, lancet(EAST, gallery + 0.9)] });
  // The side walls' tops are a flat stone gutter: the roof stands inside them. The door
  // to the ring street is between the first two buttresses; the bay the gallery is in
  // has no window below it.
  const door = (z0 + 1 + line(1) - 0.5) / 2;
  wall(L, { axis: 'z', at: x1 - t / 2, from: iz0, to: iz1, y0: 0, y1: eave, thick: t, style: { ...inside, faces: { east: brick, top: gutter } },
    openings: [{ at: door, w: 2, y0: 0, y1: 3.6, door: true, arch: true }, ...[1.5, 2.5, 3.5, 4.5].map((i) => lancet(line(i)))] });
  wall(L, { axis: 'z', at: x0 + t / 2, from: iz0, to: iz1, y0: 0, y1: eave, thick: t, style: { ...inside, faces: { west: brick, top: gutter } },
    openings: [light(line(1.5)), light(line(3.5)), lancet(line(5.5), gallery + 1)] });
  for (const [xa, xb] of [[x0 - 0.05, x0], [x1, x1 + 0.05]]) L.trimBox([xa, eave - 0.3, z0], [xb, eave, z1], { ...ASHLAR, tint: 1.05 });

  // Stepped gables, which are stairs from the gutter to the ridge.
  const RISE = 0.8, steps = Math.ceil((ridge - eave) / RISE);
  for (const [za, zb] of [[z0, iz0], [iz1, z1]]) {
    for (let i = 0; i < steps; i++) {
      const w = Math.max(0.7, ((x1 - x0) / 2) * (1 - (i * RISE) / (ridge - eave)));
      L.box([mid - w, eave + i * RISE, za], [mid + w, eave + (i + 1) * RISE, zb], { ...brick, faces: { top: COPING, bottom: null } });
    }
  }

  // The roof, with a louvre on its ridge over the vats to let the steam out: a boarded
  // shaft down through the roof, under a cap on four posts. It is a way in, not a way out.
  const vent = { x0: mid - 1, x1: mid + 1, z0: line(3) - 2.5, z1: line(3) + 2.5 };
  const pitch = (ridge - eave) / (mid - ix0), edge = eave + (vent.x0 - ix0) * pitch;
  const boards = { ...PLANK, tint: 0.45 };
  const slate = { ...SLATE, faces: { bottom: CEILING, east: boards, west: boards, north: boards, south: boards } };
  L.solid(slopePlanes({ min: [ix0, iz0], max: [vent.x0, iz1], low: eave, high: edge, rises: '+x', base: eave }), slate);
  L.solid(slopePlanes({ min: [vent.x1, iz0], max: [ix1, iz1], low: eave, high: edge, rises: '-x', base: eave }), slate);
  for (const [za, zb] of [[iz0, vent.z0], [vent.z1, iz1]]) {
    const planes = gablePlanes({ x0: vent.x0, x1: vent.x1, z0: za, z1: zb, y0: edge, ridge, axis: 'z' });
    planes[0] = { n: [0, -1, 0], d: -eave };
    L.solid(planes, slate);
  }
  const cap = ridge + 2;
  L.box([vent.x0 - 0.5, cap, vent.z0 - 0.5], [vent.x1 + 0.5, cap + 0.22, vent.z1 + 0.5], { ...PLANK, tint: 0.5, faces: { top: null } });
  L.gable({ x0: vent.x0 - 0.5, x1: vent.x1 + 0.5, z0: vent.z0 - 0.5, z1: vent.z1 + 0.5, y0: cap + 0.22, ridge: cap + 0.8, axis: 'z' }, { ...SLATE, faces: { bottom: null, north: boards, south: boards } });
  for (const x of [vent.x0 - 0.1, vent.x1 + 0.1]) {
    for (const z of [vent.z0 - 0.1, vent.z1 + 0.1]) {
      L.box([x - 0.08, edge - 0.1, z - 0.08], [x + 0.08, cap, z + 0.08], TIMBER);
      brace(L, [x, cap - 0.8, z], [x, cap, z + (z < line(3) ? 0.8 : -0.8)], TIMBER);
    }
  }

  // The front to the ring street is the one to climb. At every bay stands a buttress in
  // two stages: its foot is a pull-up from the street, its head a pull-up from its
  // foot, and the gutter a pull-up from its head, with flush wall all the way.
  const at = (i) => Math.min(z1 - 0.5, Math.max(z0 + 0.5, line(i)));
  for (let i = 0; i <= bays; i++) {
    L.box([x1, 0, at(i) - 0.5], [x1 + 1.2, 3.2, at(i) + 0.5], { ...BRICK, tint: 0.74, faces: { top: COPING } });
    L.box([x1, 3.2, at(i) - 0.4], [x1 + 0.7, 6.2, at(i) + 0.4], { ...BRICK, tint: 0.8, faces: { top: COPING, bottom: null } });
    L.trimBox([x1, 0, at(i) - 0.53], [x1 + 1.23, 0.5, at(i) + 0.53], { ...BRICK, tint: 0.6 });
    L.trimBox([x1, 2.86, at(i) - 0.53], [x1 + 1.23, 3.06, at(i) + 0.53], { ...ASHLAR, tint: 1.02 });
    L.trimBox([x1, 5.86, at(i) - 0.43], [x1 + 0.73, 6.06, at(i) + 0.43], { ...ASHLAR, tint: 1.02 });
  }
  // A plinth along the three other sides, clear of the door.
  const plinth = { ...BRICK, tint: 0.6 };
  L.trimBox([x0, 0, z0 - 0.04], [x1, 0.5, z0], plinth);
  L.trimBox([x0 - 0.04, 0, z0], [x0, 0.5, z1], plinth);
  for (const [xa, xb] of [[x0, AXIS - 1.2], [AXIS + 1.2, x1]]) L.trimBox([xa, 0, z1], [xb, 0.5, z1 + 0.04], plinth);
  // The taking-in door is square-headed and tall enough to jump out of, under a timber
  // lintel. Outside it is the stage that goods were landed on: level with the gallery,
  // on brackets off the wall, and reaching to the yard wall, whose top is level with it
  // too. The hoist is over the stage's edge.
  for (const zf of [z1, iz1 - 0.04]) L.trimBox([WEST - 1.1, gallery + 3.6, zf], [WEST + 1.1, gallery + 3.85, zf + 0.04], { ...PLANK, tint: 0.42 });
  const stage = [ix0, WEST + 1.2];
  L.box([stage[0], gallery - 0.2, z1], [stage[1], gallery, z1 + 1.2], { ...PLANK, tint: 0.68, faces: { bottom: { ...PLANK, tint: 0.36 } } });
  L.box([stage[0], gallery - 0.5, z1 + 0.95], [stage[1], gallery - 0.2, z1 + 1.2], TIMBER);
  for (const x of [stage[0] + 0.14, (stage[0] + stage[1]) / 2, stage[1] - 0.14]) {
    L.trimBox([x - 0.1, gallery - 0.44, z1], [x + 0.1, gallery - 0.2, z1 + 0.95], TIMBER);
    brace(L, [x, gallery - 1.5, z1], [x, gallery - 0.5, z1 + 1], TIMBER);
  }
  L.box([WEST - 0.1, gallery + 3.9, z1], [WEST + 0.1, gallery + 4.1, z1 + 1.5], { ...PLANK, tint: 0.42 });
  L.trimBox([WEST - 0.02, 1.5, z1 + 1.28], [WEST + 0.02, gallery + 3.9, z1 + 1.32], ROPE);
  L.trimBox([WEST - 0.08, 1.3, z1 + 1.22], [WEST + 0.08, 1.5, z1 + 1.38], IRONWORK);

  // Inside.
  paving(L, 'slab', [ix0, iz0], [ix1, iz1], 3, 0.62);
  const vatStyle = { ...BRICK, tint: 0.8, faces: { top: COPING, bottom: null } };
  for (const z of VATS_IN) {
    vat(L, WEST, z, vatStyle, WOAD);
    vat(L, EAST, z, vatStyle, MADDER);
  }
  // The gallery, its front a beam deep, on two posts either side of the aisle; the stair
  // to it against the west wall, past the vats.
  const front = iz1 - 5.6;
  L.box([ix0, gallery - 0.25, front], [ix1, gallery, iz1], { ...PLANK, tint: 0.7, faces: { bottom: SOOT } });
  L.box([ix0, gallery - 0.5, front], [ix1, gallery - 0.25, front + 0.25], TIMBER);
  for (const x of [AXIS - 2.3, AXIS + 2.3]) {
    L.box([x - 0.1, 0, front + 0.02], [x + 0.1, gallery - 0.5, front + 0.22], TIMBER);
    for (const s of [-1, 1]) brace(L, [x + s * 0.1, gallery - 1.3, front + 0.12], [x + s * 0.85, gallery - 0.5, front + 0.12], TIMBER);
  }
  stairs(L, { min: [ix0, front - 5.4], max: [ix0 + 1.2, front], low: 0, high: gallery, rises: '+z', thick: 0.25, style: { ...PLANK, tint: 0.55 }, open: ['east'], on: 0 });
  // Tie beams under the ceiling at every buttress, and a lamp hung from two of them.
  for (let i = 1; i < bays; i++) L.box([ix0, 7.4, line(i) - 0.15], [ix1, 7.7, line(i) + 0.15], TIMBER);
  hungLamp(L, AXIS, 6, line(2), 7.4);
  hungLamp(L, AXIS, 6, line(4), 7.4);
  // Brick piers up the long walls between the windows, drawn only.
  for (let i = 1; i < bays; i++) {
    L.trimBox([ix0, 0, line(i) - 0.35], [ix0 + 0.1, 7.4, line(i) + 0.35], { ...BRICK, tint: 0.6 });
    L.trimBox([ix1 - 0.1, 0, line(i) - 0.35], [ix1, 7.4, line(i) + 0.35], { ...BRICK, tint: 0.6 });
  }
  // The vats' fires went up one stack, against the west wall between its two high
  // windows: a hearth below, cold; a chimney above the gutter.
  const flue = line(2.5);
  L.box([ix0, 0, flue - 0.9], [ix0 + 0.9, eave, flue + 0.9], { ...BRICK, tint: 0.62 });
  L.trimBox([ix0 + 0.9, 1.5, flue - 1], [ix0 + 1, 1.7, flue + 1], { ...ASHLAR, tint: 0.9 });
  L.quad('flat', [ix0 + 0.92, 0.1, flue + 0.55], [ix0 + 0.92, 0.1, flue - 0.55], [ix0 + 0.92, 1.4, flue - 0.55], [ix0 + 0.92, 1.4, flue + 0.55], undefined, [0.05, 0.05, 0.05]);
  L.box([x0 + 0.1, eave, flue - 0.7], [ix0 + 0.9, ridge + 1.4, flue + 0.7], { ...BRICK, tint: 0.85, faces: { top: SOOT, bottom: null } });
  L.trimBox([x0 + 0.02, ridge + 1.1, flue - 0.78], [ix0 + 0.98, ridge + 1.25, flue + 0.78], { ...ASHLAR, tint: 0.8 });
  // Dyestuffs: casks by the door they came in at, sacks and casks on the gallery and
  // under it, the weighing table. The aisle and the two lines of vats are left clear.
  barrel(L, ix0 + 0.6, iz0 + 0.6);
  barrel(L, ix0 + 1.4, iz0 + 0.55);
  barrel(L, ix0 + 0.65, iz0 + 1.4);
  sacks(L, ix1 - 1.1, iz1 - 1.2, 0.3);
  sacks(L, ix1 - 2.4, iz1 - 0.9, 1.2);
  barrel(L, ix1 - 0.6, iz1 - 2.6);
  table(L, [ix0 + 2.2, iz1 - 2.4], [ix0 + 3.2, iz1 - 0.5], { h: 0.9, goods: ['goodsWares'] });
  sacks(L, ix1 - 1.2, iz1 - 1, 0.2, gallery);
  sacks(L, ix1 - 1.1, iz1 - 2.6, 1.4, gallery);
  barrel(L, AXIS + 0.4, iz1 - 0.6, gallery);
  barrel(L, AXIS - 0.5, iz1 - 0.65, gallery);
  picture(L, 'toolRack', { axis: 'z', at: ix1 - 0.03, c: line(5.5), y0: 1.3, w: 2, h: 1, out: -1 });
}

// The dyers' yard: six stone vats in the two lines, standing dry, between a high wall on
// the back street and the ring street, which it is open to.
function yard(L) {
  const { z0, z1 } = YARD;
  paving(L, 'basket', [BACK + 0.6, z0], [FRONT, z1], 2, 0.72);
  wall(L, { axis: 'z', at: BACK + 0.3, from: z0, to: z1, y0: 0, y1: 3.6, thick: 0.6, style: { ...BRICK, tint: 0.8, faces: { top: COPING } },
    openings: [{ at: -106, w: 2.4, y0: 0, y1: 3.1, arch: true }] });
  for (const [xa, xb] of [[BACK - 0.04, BACK], [BACK + 0.6, BACK + 0.64]]) L.trimBox([xa, 3.42, z0], [xb, 3.6, z1], { ...ASHLAR, tint: 1.02 });
  const stone = { ...ASHLAR, tint: 0.92, faces: { top: COPING, bottom: null } };
  for (const z of VATS_OUT) {
    vat(L, WEST, z, stone, WOAD);
    vat(L, EAST, z, stone, MADDER);
  }
  // Each line of vats drained to a gutter beside it, and the gutters to the moat.
  const drain = (a, b) => paving(L, 'slab', a, b, 3, 0.55, 0.03);
  drain([WEST - 2.9, VATS_OUT[0]], [WEST - 2.4, z1 - 2.2]);
  drain([EAST + 2.4, VATS_OUT[0]], [EAST + 2.9, z1 - 2.2]);
  drain([WEST - 2.9, z1 - 2.2], [FRONT, z1 - 1.7]);
  // A line of flags where the yard meets the ring street.
  paving(L, 'slab', [FRONT - 0.6, z0], [FRONT, z1], 3, 0.7, 0.034);
  // The cloth's way, flagged, from the dye house door to Tenter Row.
  paving(L, 'slab', [AXIS - 1.2, z0], [AXIS + 1.2, FIELD.z0 - 0.5], 3, 0.8, 0.026);
  // A cart under the hoist, still loaded; the rinsing trough against the wall; split wood
  // for the vats' fires; casks.
  cart(L, WEST, z0 + 1.45, 0, 'sacks');
  L.box([BACK + 0.6, 0, -124], [BACK + 1.5, 0.6, -119.4], { ...ASHLAR, tint: 0.92, faces: { top: SOOT } });
  L.breakable('wood', () => {
    for (const x of [EAST + 1.1, EAST + 3.5]) L.trimBox([x - 0.07, 0, z0 + 0.04], [x + 0.07, 1.6, z0 + 0.18], DARK_BOARD);
    L.box([EAST + 1.17, 0, z0 + 0.04], [EAST + 3.43, 1.3, z0 + 0.9], { ...PLANK, tint: 0.42, faces: { top: { ...PLANK, tint: 0.5 } } });
  });
  barrel(L, AXIS + 1.9, z0 + 0.6);
  barrel(L, AXIS + 2.7, z0 + 0.55);
  bench(L, [BACK + 0.65, -134], [BACK + 1.1, -131]);
  wallLantern(L, BACK + 0.6, 2.8, -114.6, 1, 0);
}

// The drying loft: two floors of galleries on posts round a nave that is open from the
// ground to the roof, boarded at the south end against the weather and open on the other
// three sides. Each gallery stands further back from the nave than the one below, so that
// what hung from the top hung clear, and so that each is a pull-up from the one below;
// the tie beams are a pull-up from the upper gallery, and the louvre on the ridge a
// pull-up from the tie beam under it.
function loft(L) {
  const { x0, x1, z0, z1, floors: [f1, f2], eave, ridge, t } = LOFT;
  const mid = (x0 + x1) / 2, south = z1 - t;
  // Every gallery hangs out 0.9 m past the posts that carry it, so that its edge is a
  // clear face all the way round.
  const lines = [z0 + 0.9, z0 + 6.2, z0 + 11.5, z0 + 16.8];
  const posts = [x0 + 0.9, BACK + 5.8, FRONT - 5.2, x1 - 0.9];
  const floor = { ...PLANK, tint: 0.68, faces: { bottom: { ...PLANK, tint: 0.36 } } };
  const beam = { ...PLANK, tint: 0.46 };
  paving(L, 'earth', [x0, z0], [x1, south], 2, [0.62, 0.62, 0.54]);
  for (const z of lines) {
    for (const x of posts) L.box([x - 0.15, 0, z - 0.15], [x + 0.15, eave - 0.3, z + 0.15], beam);
    L.box([x0 + 0.03, eave - 0.3, z - 0.15], [x1 - 0.03, eave, z + 0.15], beam);
  }

  // The stair: two flights side by side in the south-east corner, one to each floor.
  const sx = posts[3] - 0.25, sz0 = south - 6.3, sz1 = south - 1.3, flight = { ...PLANK, tint: 0.55 };
  const well1 = [sx - 1.2, sz0, sx, sz1], well2 = [sx - 2.7, sz0, sx - 1.5, sz1];
  stairs(L, { min: [sx - 1.2, sz0], max: [sx, sz1], low: 0, high: f1, rises: '+z', thick: 0.25, style: flight, open: ['west', 'east'], on: 0 });
  stairs(L, { min: [sx - 2.7, sz0], max: [sx - 1.5, sz1], low: f1, high: f2, rises: '-z', thick: 0.25, style: flight, open: ['west', 'east'], on: f1 });

  // Floors, each edge a beam deep so that it is a face to catch. The lower galleries reach
  // on into the nave past their posts; the upper ones stop at the posts.
  const gallery = (xa, xb, za, zb, y, holes, edges) => {
    slab(L, [xa, za], [xb, zb], y - 0.2, y, floor, holes);
    for (const side of edges) {
      const [a, c] = { west: [[xa, za], [xa + 0.25, zb]], east: [[xb - 0.25, za], [xb, zb]], north: [[xa, za], [xb, za + 0.25]] }[side];
      L.box([a[0], y - 0.5, a[1]], [c[0], y - 0.2, c[1]], beam);
    }
  };
  gallery(x0, posts[1] + 1.4, z0, south, f1, [], ['west', 'east', 'north']);
  gallery(posts[2] - 1.4, x1, z0, south, f1, [well1], ['west', 'east', 'north']);
  gallery(x0, posts[1] + 0.2, z0, south, f2, [], ['west', 'east', 'north']);
  gallery(posts[2] - 0.2, x1, z0, south, f2, [well2], ['west', 'east', 'north']);
  gallery(posts[1] + 0.2, posts[2] - 0.2, south - 2.7, south, f2, [], ['north']);
  // Joists under every floor, and a brace from each nave post under the lower gallery.
  for (const [y, xa, xb, xc, xd] of [[f1, x0, posts[1] + 1.4, posts[2] - 1.4, x1], [f2, x0, posts[1] + 0.2, posts[2] - 0.2, x1]]) {
    for (let z = z0 + 1.1; z < south - 0.4; z += 1.1) {
      if (lines.some((l) => Math.abs(l - z) < 0.4)) continue;
      L.trimBox([xa + 0.25, y - 0.38, z - 0.06], [xb - 0.25, y - 0.2, z + 0.06], beam);
      if (z < sz0 - 0.2) L.trimBox([xc + 0.25, y - 0.38, z - 0.06], [xd - 0.25, y - 0.2, z + 0.06], beam);
    }
  }
  for (const z of lines) {
    brace(L, [posts[1] + 0.15, f1 - 1.5, z], [posts[1] + 1.3, f1 - 0.5, z], beam);
    brace(L, [posts[2] - 0.15, f1 - 1.5, z], [posts[2] - 1.3, f1 - 0.5, z], beam);
  }

  // The boarded end: a doorway on the way through, and the taking-in door of the upper
  // gallery, on the west line of vats.
  const boards = { ...PLANK, tint: 0.62 };
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: boards,
    openings: [{ at: AXIS, w: 3, y0: 0, y1: 3.4 }, { at: WEST, w: 1.8, y0: f2, y1: f2 + 2.4 }] });
  L.gable({ x0, x1, z0: south, z1, y0: eave, ridge, axis: 'z' }, { ...boards, faces: { bottom: null } });
  // The north end is open: above its tie beam the truss is boarded in, under the roof.
  const inset = 0.3 / ((ridge - eave) / (mid - x0));
  L.gable({ x0: x0 + inset, x1: x1 - inset, z0: lines[0] - 0.1, z1: lines[0] + 0.1, y0: eave, ridge: ridge - 0.3, axis: 'z' }, { ...boards, faces: { bottom: null } });
  // Its frame shows on the outside: posts, rails at each floor, a head and braces to the doorway.
  for (const x of [x0 + 0.12, ...posts, x1 - 0.12]) L.trimBox([x - 0.1, 0, z1], [x + 0.1, eave, z1 + 0.04], beam);
  for (const y of [f1, f2, eave]) {
    for (const [xa, xb] of y === f1 ? [[x0, AXIS - 1.5], [AXIS + 1.5, x1]] : [[x0, x1]]) L.trimBox([xa, y - 0.3, z1], [xb, y - 0.1, z1 + 0.05], beam);
  }
  for (const zf of [z1, south - 0.04]) L.trimBox([AXIS - 1.7, 3.4, zf], [AXIS + 1.7, 3.66, zf + 0.04], beam);
  // The doorway's head is shouldered: a knee in each corner, which is as solid as the
  // haunch of an arch.
  for (const s of [-1, 1]) {
    const k = Math.SQRT1_2;
    L.solid([{ n: [-s * k, -k, 0], d: -s * k * (AXIS + s * 1.5) - k * 2.6 }, { n: [s, 0, 0], d: s * (AXIS + s * 1.5) }, { n: [0, 1, 0], d: 3.4 },
      { n: [0, 0, 1], d: z1 }, { n: [0, 0, -1], d: -south }], beam);
  }

  // The roof: slate on both sides of a louvre that lies along the ridge over the middle
  // truss, under a cap on four posts.
  const vent = { x0: mid - 1, x1: mid + 1, z0: lines[2] - 2.5, z1: lines[2] + 2.5 };
  const pitch = (ridge - eave) / (mid - x0), edge = eave + (vent.x0 - x0) * pitch;
  for (const [xa, xb, rises] of [[x0, vent.x0, '+x'], [vent.x1, x1, '-x']]) {
    L.solid(slopePlanes({ min: [xa, z0], max: [xb, south], low: eave, high: edge, rises, thick: 0.3 }), SLATE);
    L.trim(slopePlanes({ min: [xa, z0], max: [xb, south], low: eave - 0.3, high: edge - 0.3, rises, thick: 0.02 }), CEILING);
  }
  for (const [za, zb] of [[z0, vent.z0], [vent.z1, south]]) {
    const planes = gablePlanes({ x0: vent.x0, x1: vent.x1, z0: za, z1: zb, y0: edge, ridge, axis: 'z' });
    planes[0] = { n: [0, -1, 0], d: -(edge - 0.3) };
    L.solid(planes, { ...SLATE, faces: { bottom: CEILING, north: beam, south: beam } });
  }
  // A trimmer under each long side of the opening: with the slate it is a face deep
  // enough to catch from the tie beam.
  for (const [xa, xb] of [[vent.x0 - 0.25, vent.x0], [vent.x1, vent.x1 + 0.25]]) L.box([xa, edge - 0.8, vent.z0], [xb, edge - 0.3, vent.z1], beam);
  const cap = ridge + 2.05;
  L.box([vent.x0 - 0.6, cap, vent.z0 - 0.6], [vent.x1 + 0.6, cap + 0.4, vent.z1 + 0.6], { ...PLANK, tint: 0.5, faces: { top: null } });
  L.gable({ x0: vent.x0 - 0.6, x1: vent.x1 + 0.6, z0: vent.z0 - 0.6, z1: vent.z1 + 0.6, y0: cap + 0.4, ridge: cap + 1, axis: 'z' }, { ...SLATE, faces: { bottom: null, north: boards, south: boards } });
  for (const x of [vent.x0 - 0.1, vent.x1 + 0.1]) {
    for (const z of [vent.z0 - 0.1, vent.z1 + 0.1]) {
      L.box([x - 0.08, edge - 0.1, z - 0.08], [x + 0.08, cap, z + 0.08], TIMBER);
      brace(L, [x, cap - 0.8, z], [x, cap, z + (z < lines[2] ? 0.8 : -0.8)], TIMBER);
    }
  }
  // A purlin under each slope, where the roof is too low over the tie beams to stand.
  for (const x of [(x0 + vent.x0) / 2, (vent.x1 + x1) / 2]) {
    const y = eave + Math.abs(x - (x < mid ? x0 : x1)) * pitch - 0.32;
    L.trimBox([x - 0.09, y - 0.2, z0], [x + 0.09, y, south], beam);
  }

  // Cloth. A piece hangs to the floor between the posts at every truss of the west
  // galleries, clear of the nave side; in the nave, under the roof, the long pieces hang
  // in the two bays at either end of the louvre's.
  const pole = { ...PLANK, tint: 0.4 };
  [[f1, f2 - 0.5, MADDER], [f2, eave - 0.3, WOAD]].forEach(([y, top, tint]) => {
    for (const z of lines.slice(1)) {
      L.trimBox([posts[0] + 0.15, top - 0.14, z + 0.3], [posts[0] + 3.85, top - 0.06, z + 0.38], pole);
      L.breakable('cloth', () => L.box([posts[0] + 0.2, y + 0.05, z + 0.32], [posts[0] + 3.8, top - 0.14, z + 0.36], clothOf(tint)));
    }
  });
  for (const [za, zb, tint] of [[lines[0] + 0.5, lines[1] - 0.5, WELD], [lines[3] + 0.5, south - 0.5, WHITE]]) {
    L.trimBox([mid - 0.04, eave - 0.42, za - 0.3], [mid + 0.04, eave - 0.34, zb + 0.3], pole);
    L.quad('plaster', [mid, f2 + 0.5, zb], [mid, f2 + 0.5, za], [mid, eave - 0.42, za], [mid, eave - 0.42, zb], [0, 0, (zb - za) / 2, 1.3], tint);
  }
  // What was left: baskets and bales on the ground floor, off the way through; a bench.
  for (const [x, z] of [[x0 + 2.2, z0 + 3], [x0 + 3.4, z0 + 9.6], [x1 - 3, z0 + 4.2]]) {
    L.breakable('wood', () => L.box([x - 0.3, 0, z - 0.22], [x + 0.3, 0.34, z + 0.22], { ...BASKET, tint: 0.9 }));
  }
  sacks(L, x0 + 1.6, south - 1.2, 0.4);
  sacks(L, x0 + 3, south - 1, 1.3);
  sacks(L, sx - 2.1, sz0 + 1.2, 0.2, f1);
  bench(L, [x0 + 0.5, z0 + 12.4], [x0 + 0.95, z0 + 15.4], 0.45, f1);
  wallLantern(L, x0 + 3, 2.5, south, 0, -1, { radius: 7 });
}

// One tenter: a timber rail on five stone posts, 14 m long, the length of a piece of
// cloth. Its top is at 1.3 m, which a runner vaults, and its underside clear of a slide
// that goes between two posts. With cloth on it the way under is shut until the cloth is
// cut: the piece is hooked to the rail and to a bar pegged near the ground, and both come
// away together.
const RAIL = { top: 1.3, deep: 0.18, length: 14 };
function tenter(L, axis, at, from, cloth, far) {
  const { top, deep, length } = RAIL, to = from + length, under = top - deep;
  const part = (a0, a1, half, y0, y1) => along(axis, a0, a1, at - half, at + half, y0, y1);
  L.box(...part(from, to, deep / 2, under, top), { ...PLANK, tint: 0.55 });
  for (let k = 0; k <= 4; k++) {
    const a = from + deep / 2 + ((length - deep) * k) / 4;
    L.box(...part(a - deep / 2, a + deep / 2, deep / 2, 0, under), { tex: 'ashlar', tile: 2, tint: 0.88, faces: { top: null, bottom: null } });
  }
  if (!cloth) return;
  L.breakable('cloth', () => {
    L.box(...part(from + 0.2, to - 0.2, 0.05, 0.06, 0.2), { ...PLANK, tint: 0.5 });
    L.box(...part(from + 0.3, to - 0.3, 0.02, 0.2, under), clothOf(cloth));
  });
  // The basket its hooks came out of, past the end that is furthest from a walk.
  const a = far > 0 ? to + 0.7 : from - 0.7;
  L.breakable('wood', () => L.box(...part(a - 0.3, a + 0.3, 0.22, 0, 0.34), { ...BASKET, tint: 0.9 }));
}

// The tenter ground: grass, quartered by the gate street and by the walk that carries the
// back street on to the south. Each quarter is a set of tenters, and each set's rails run
// square to its neighbours', so that a straight run the length or the breadth of the
// ground goes over one set's rails, a vault at every stride, and along the next's.
// Every third rail of a set still has its cloth on it.
function tenterGround(L) {
  const { z0, z1, street: [s0, s1] } = FIELD;
  for (const [xa, xb] of [[WALL, ROW], [BACK, -128]]) {
    paving(L, 'grass', [xa, z0], [xb, s0], 2, 0.9);
    paving(L, 'grass', [xa, s1], [xb, z1], 2, 0.9);
  }
  paving(L, 'earth', [ROW, z0], [BACK, s0], 2, [0.6, 0.62, 0.52]);
  paving(L, 'earth', [ROW, s1], [BACK, z1], 2, [0.6, 0.62, 0.52]);
  paving(L, 'slab', [WALL, (s0 + s1) / 2 - 0.4], [-128, (s0 + s1) / 2 + 0.4], 3, 0.6, 0.024);
  paving(L, 'slab', [(ROW + BACK) / 2 - 0.4, -175], [(ROW + BACK) / 2 + 0.4, z0], 3, 0.6, 0.024);

  const sets = [
    { axis: 'x', from: BACK + 0.5, far: 1, rows: Array.from({ length: 11 }, (_, k) => [-53.5 + k * STRIDE]), cloth: MADDER },
    { axis: 'z', rows: [-153.5, -157.2, -160.9, -164.6].flatMap((x) => [[x, -50.5, -1], [x, -33.5, 1]]), cloth: WELD },
    { axis: 'z', rows: [-144.5, -140.8, -137.1, -133.4, -129.7].flatMap((x) => [[x, -3.5, -1], [x, 13.5, 1]]), cloth: WHITE },
    { axis: 'x', from: ROW - 0.5 - RAIL.length, far: -1, rows: Array.from({ length: 7 }, (_, k) => [7.6 + k * STRIDE]), cloth: WOAD },
  ];
  for (const { axis, from, far, rows, cloth } of sets) {
    rows.forEach(([at, start, end], i) => tenter(L, axis, at, start ?? from, i % 3 === 1 ? cloth : null, end ?? far));
  }

  // The gate street ends at the postern it once went out by, walled up; its steps are
  // still there.
  const mid = (s0 + s1) / 2, stone = { ...ASHLAR, tint: 0.8 };
  picture(L, 'stoneBricked', { axis: 'z', at: WALL + 0.02, c: mid, y0: 0, w: 4, h: 4, out: 1, tint: 0.74 });
  L.box([WALL, 0, mid - 1.2], [WALL + 0.75, 0.18, mid + 1.2], stone);
  L.box([WALL, 0.18, mid - 0.95], [WALL + 0.38, 0.36, mid + 0.95], stone);

  // Before the tenter house: the bars taken off the empty rails, a cart of cloth come
  // from the loft, baskets of hooks, a bench by the wall. All of it is off the street and
  // off the lines of the rails.
  L.breakable('wood', () => {
    for (const z of [0.5, 2.1]) L.trimBox([-159.9, 0, z - 0.06], [-155.9, 0.1, z + 0.06], DARK_BOARD);
    for (let k = 0; k < 3; k++) L.box([-159.8 + k * 0.05, 0.1 + k * 0.14, 0.2], [-155.8 + k * 0.05, 0.24 + k * 0.14, 2.4 - k * 0.3], { ...PLANK, tint: 0.55 - k * 0.04 });
  });
  cart(L, -156.4, 4.4, 1.3, 'sacks');
  for (const [x, z] of [[-159.6, 3.6], [-158.7, 3.9], [-154, 1.2]]) {
    L.breakable('wood', () => L.box([x - 0.3, 0, z - 0.22], [x + 0.3, 0.34, z + 0.22], { ...BASKET, tint: 0.9 }));
  }
  bench(L, [-160.45, -4.6], [-160, -1.8]);
  barrel(L, -160.1, 2.4);
  wallLantern(L, -160.5, 3.1, 0.4, 1, 0);
}

// What hangs and stands in the streets: washing across the back street where there is a
// wall either side to tie it to, lanterns mid-block, what was left out of doors.
function streets(L) {
  for (const z of [-163, -155, -145.5, -72, -64]) clothesline(L, [(ROW + BACK) / 2, z], 'x', 6.5);
  wallLantern(L, ROW - JETTY, 3.1, -152.5, 1, 0);
  wallLantern(L, ROW - JETTY, 3.1, -92, 1, 0);
  wallLantern(L, BACK, 2.8, -121, -1, 0);
  wallLantern(L, ROW - 0.2, 3.1, -65, 1, 0);
  wallLantern(L, -157, 3.1, -167, 0, -1);
  wallLantern(L, FRONT, 3.1, -66, 1, 0);
  wallLantern(L, -143.5, 3.1, -60, 0, 1);
  barrel(L, -145.3, -167.5);
  barrel(L, -144.5, -167.55);
  barrel(L, -144.9, -167.5, 0.95);
  sacks(L, -143.3, -167.9, 0.2);
  // On Tenter Row, against the fronts that face the ground: bales waiting to go out, a
  // bench, a cask. Nothing stands before the way through the houses or the back street.
  sacks(L, -158.4, -59.3, 0.1);
  sacks(L, -157.1, -59.25, 1.4);
  bench(L, [-155.8, -59.95], [-153.2, -59.5]);
  barrel(L, -144.7, -59.5);
}

export function buildWest(L) {
  const rng = mulberry32(24);
  rows(L, rng);
  dyeHouse(L);
  yard(L);
  loft(L);
  tenterGround(L);
  streets(L);
}
