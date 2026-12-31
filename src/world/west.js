import { wall, slab, stairs, slopePlanes, valley, shed, scaffold, octagon, post, brace, LAMP_LIGHT, LAMP_HALO, paving, crate, lampPost, brazier, wallLantern, picture, lay, ASHLAR, BRICK, SLATE, PLANK, SLAB, SOOT, BASKET, IRONWORK, CANDLE_LIGHT, EMBER_LIGHT } from './kit.js';
import { west, draw as inQuarter, grown, GROWTH } from './plan.js';
import { house, houses, oriel, STOREY } from './houses.js';
import { ledge, LEDGE } from './relief.js';
import { WELL } from './under.js';
import { table, bench, booth, well, cart, barrel, sacks, deadTree, washing, clothesline, banner, bookcase, BOARD, DARK_BOARD } from './props.js';

const CEILING = { tex: 'rafters', tile: 2, tint: 0.7 };

// The west quarter, between the plaza blocks (x = -14) and the west wall (x = -76).
//
//   x:  wall row -76..-70 | Tanner's Lane -70..-66 | row -66..-58 | market square -58..-27
//       | row -27..-19 | Back Lane -19..-14
//   z:  south lane -1..4 | row -9..-1 | market square -39..-9 | row -47..-39
//       | Cloister Street -54..-47 | cloister -99..-54 | north lane -106..-99
//
// Eaves are 5.4, 9 or 12 m, and neighbours differ by one storey, so roofs chain by a jump
// and a pull-up. The 5.4 m houses can be run up from the street at a plain run; sheds
// beside them are the step for anyone who cannot yet. Lanes 4 m wide are climbed by
// kicking from wall to wall.
const HALL = { x0: -50, x1: -35, z0: -34, z1: -14, eave: 6.2, ridge: 11 };
const REFECTORY = { x0: -55.5, x1: -30.5, z0: -64.5, z1: -54, eave: 9, t: 0.6 };
const GARTH = { x0: -52, x1: -34, z0: -86, z1: -68 };
const WALK = 3.5;

function rows(L, rng) {
  houses(L, rng, [
    // east row, backing onto Back Lane
    // (their fronts do not line up: each stands a little forward of or behind its neighbour)
    [-27, -9, -18.7, -1, 3, 'stone', 'flat'], [-27, -16, -19.3, -9, 2, 'brick', 'z'],
    [-27, -29.5, -18.6, -20, 3, 'stone', 'flat'], [-27, -39, -19, -29.5, 2, 'brick', 'z'], [-27, -47, -19.4, -39, 3, 'dark', 'flat'],
    // west row
    [-66.3, -9, -58, -1, 4, 'stone', 'flat'], [-65.7, -22, -58, -9, 3, 'brick', 'z'],
    [-66.2, -39, -58, -26, 4, 'stone', 'flat'], [-65.8, -47, -58, -39, 3, 'dark', 'x'],
    // south row
    [-58, -9, -48, -1, 2, 'plaster', 'x', { jetty: ['north'] }], [-48, -9.3, -38, -0.6, 3, 'brick', 'x'], [-34, -9, -27, -1, 2, 'plaster', 'x', { jetty: ['north'] }],
    // north row
    [-58, -47.4, -46, -39, 2, 'brick', 'x'], [-42, -46.6, -34, -39, 4, 'stone', 'flat'], [-34, -47, -27, -39, 3, 'plaster', 'x', { jetty: ['south'] }],
    // wall row: their backs are against the city wall
    [-76, -20, -69.7, -10, 3, 'brick', 'flat', { bare: ['west'] }], [-76, -30, -70, -20, 2, 'plaster', 'x', { bare: ['west'], jetty: ['east'] }],
    [-76, -40, -70.3, -30, 3, 'stone', 'flat', { bare: ['west'] }], [-76, -50, -69.6, -40, 4, 'stone', 'flat', { bare: ['west'] }],
    [-76, -62, -70.2, -50, 3, 'brick', 'flat', { bare: ['west'] }], [-76, -72, -70, -62, 2, 'brick', 'z', { bare: ['west'] }],
    [-76, -82, -69.75, -72, 3, 'brick', 'flat', { bare: ['west'] }], [-76, -92, -70.35, -82, 3, 'stone', 'flat', { bare: ['west'] }],
  ]);

  // Rooms bridging the two passages into the square.
  const over = { ...BRICK, faces: { bottom: SOOT, top: SLATE } };
  L.box([-27, 4, -20], [-19, 9, -16], over);
  L.box([-66, 4, -26], [-58, 9, -22], over);
  for (const [x, out] of [[-27, -1], [-19, 1]]) picture(L, 'brickBay', { axis: 'z', at: x + out * 0.02, c: -18, y0: 4.6, w: 4, h: 4, out });
  for (const [x, out] of [[-66, -1], [-58, 1]]) picture(L, 'brickBay', { axis: 'z', at: x + out * 0.02, c: -24, y0: 4.6, w: 4, h: 4, out });
  // What carries each room is seen from under it: a beam across each mouth on stone
  // corbels, a plate along each wall, the joists of its floor, and a lantern. All of it
  // is above the head of anyone jumping through, and nothing stands on the ground.
  // (The lantern hangs on the wall that has no shop front under the room.)
  for (const [x0, x1, z0, z1, lit] of [[-27, -19, -20, -16, 1], [-66, -58, -26, -22, -1]]) {
    const beam = { ...PLANK, tint: 0.4 }, joist = { ...PLANK, tint: 0.5 }, stone = { ...ASHLAR, tint: 1.05 };
    L.ways.push({ from: L.map(x0 - 2.6, (z0 + z1) / 2), to: L.map(x1 + 2.6, (z0 + z1) / 2) });
    for (const [xa, xb] of [[x0, x0 + 0.24], [x1 - 0.24, x1]]) {
      L.box([xa, 3.68, z0], [xb, 4, z1], beam);
      for (const [za, zb] of [[z0, z0 + 0.22], [z1 - 0.22, z1]]) {
        L.trimBox([xa - 0.03, 3.4, za], [xb + 0.03, 3.68, zb], stone);
        L.trimBox([xa, 3.2, za === z0 ? za : zb - 0.12], [xb, 3.4, za === z0 ? za + 0.12 : zb], stone);
      }
    }
    for (const [za, zb] of [[z0, z0 + 0.09], [z1 - 0.09, z1]]) L.trimBox([x0 + 0.24, 3.62, za], [x1 - 0.24, 3.8, zb], beam);
    const count = Math.round((x1 - x0 - 0.48) / 0.9);
    for (let i = 1; i < count; i++) {
      const x = x0 + 0.24 + ((x1 - x0 - 0.48) * i) / count;
      L.box([x - 0.08, 3.8, z0], [x + 0.08, 4, z1], joist);
    }
    wallLantern(L, (x0 + x1) / 2, 2.9, lit > 0 ? z0 : z1, 0, lit, { radius: 6 });
  }

  // Washing across the lanes, and what gets left outside.
  for (const z of [-33, -56, -77]) clothesline(L, [-68, z], 'x', 6.4);
  for (const z of [-12, -30]) clothesline(L, [-16.5, z], 'x', 7);
  clothesline(L, [-44, 1.5], 'z', 7);
  barrel(L, -30.1, -32.6, 0);
  barrel(L, -66.5, -61, 0);
  barrel(L, -15, -45.5, 0);
  sacks(L, -47.4, 0.6, 0.2);
  cart(L, -60, 1.6, 1.4, 'sacks');
  cart(L, -68, -47, 0.2, 'barrels');

  // The arcade along the east side of the square: shops behind it, a terrace on top at
  // a height a running start reaches. The market hall's roof throws a jumper onto it.
  wall(L, { axis: 'z', at: -29.65, from: -29.5, to: -9, y0: 0, y1: 5, thick: 0.7, style: { ...ASHLAR, faces: { top: null } },
    openings: [-26.6, -22.3, -18, -13.7].map((z) => ({ at: z, w: 3.2, y0: 0, y1: 4.4, arch: true })) });
  L.box([-30, 5, -29.5], [-27, 5.4, -9], { ...SLAB, tint: 0.85, faces: { bottom: CEILING, east: null } });
  paving(L, 'slab', [-30, -29.5], [-27, -9], 3, 0.7, 0.025);

  // Yard walls closing the gaps in the rows, each with an archway: a wall top is the
  // first step toward the low roofs beside it.
  wall(L, { axis: 'x', at: -1.3, from: -38, to: -34, y0: 0, y1: 3.6, thick: 0.6, style: ASHLAR, openings: [{ at: -36, w: 2, y0: 0, y1: 3.1, arch: true }] });
  wall(L, { axis: 'x', at: -46.7, from: -46, to: -42, y0: 0, y1: 3.6, thick: 0.6, style: ASHLAR, openings: [{ at: -44, w: 2, y0: 0, y1: 3.1, arch: true }] });

  // The tall house on the square is under repair: scaffolding in three stages to its roof.
  scaffold(L, { axis: 'z', at: -58, from: -38.6, out: 1, stages: [4.4, 8.4, 12.4] });

  // Bay windows built out over the street on the taller stone houses.
  oriel(L, { axis: 'z', at: -58, c: -5, out: 1 });
  oriel(L, { axis: 'x', at: -39, c: -38, out: 1 });
  oriel(L, { axis: 'x', at: -1, c: -23, out: 1 });
  oriel(L, { axis: 'x', at: -47, c: -23.4, out: -1, tint: 0.82 });
  oriel(L, { axis: 'z', at: -69.6, c: -45, out: 1 });

  // The kennel: a line of flags down the middle of each lane, for the water.
  paving(L, 'slab', [-68.4, -56], [-67.6, 4], 3, 0.6, 0.024);
  paving(L, 'slab', [-16.9, -99], [-16.1, 4], 3, 0.6, 0.024);
  paving(L, 'slab', [-70, -50.9], [-19, -50.1], 3, 0.6, 0.024);
  paving(L, 'slab', [-76, 1.1], [-14, 1.9], 3, 0.6, 0.024);
  paving(L, 'slab', [-76, -102.4], [-24, -101.6], 3, 0.6, 0.024);

  // First steps up from the street.
  shed(L, [-29.5, -36], [-27, -32]);
  shed(L, [-56, -1], [-52, 1.5]);
  shed(L, [-19, -37], [-16.6, -33]);
  shed(L, [-70, -66], [-67.6, -62]);
  shed(L, [-32, -1], [-28, 1.5]);
  crate(L, -30.2, -31, 1.0, 0.3);
  crate(L, -51, 0.6, 1.0, 0.5);
  crate(L, -17.6, -32, 1.0, 0.2);

  lampPost(L, -57.3, -21);
  lampPost(L, -28.5, -11.5);
  lampPost(L, -44, -37.5);
  lampPost(L, -14.75, -6);
  lampPost(L, -14.75, -30);
  lampPost(L, -50, 4.55);
  lampPost(L, -62, -50.5);
  lampPost(L, -36, -50.5);
  wallLantern(L, -69.6, 3.2, -45, 1, 0);
  wallLantern(L, -66, 3.2, -14, -1, 0);
  wallLantern(L, -40, 3.2, -47, 0, -1);
}

// The market hall: open on all sides at street level, a pitched roof to run over, beams
// inside under it.
function marketHall(L) {
  const { x0, x1, z0, z1, eave, ridge } = HALL;
  const xm = (x0 + x1) / 2;
  paving(L, 'slab', [-58, -39], [-27, -9], 3, 0.9);
  for (const x of [x0, x1 - 1]) {
    for (let z = z0; z <= z1 - 1; z += 4.75) L.box([x, 0, z], [x + 1, 5, z + 1], { ...ASHLAR, tint: 0.95 });
  }
  for (const z of [z0, z1 - 1]) L.box([xm - 0.5, 0, z], [xm + 0.5, 5, z + 1], { ...ASHLAR, tint: 0.95 });
  // Wall plate round the top of the pillars, then the roof: two slopes and two gable ends.
  const plate = { ...PLANK, tint: 0.6 };
  // Set a finger's width inside the roof's edge, so the two never lie in one plane.
  const e = 0.03, pt = eave - 0.36;
  L.box([x0 + e, 5, z0 + e], [x0 + 1, pt, z1 - e], plate);
  L.box([x1 - 1, 5, z0 + e], [x1 - e, pt, z1 - e], plate);
  L.box([x0 + 1, 5, z0 + e], [x1 - 1, pt, z0 + 1], plate);
  L.box([x0 + 1, 5, z1 - 1], [x1 - 1, pt, z1 - e], plate);
  const slate = { ...SLATE, faces: { slope: SLATE, bottom: CEILING } };
  L.solid(slopePlanes({ min: [x0, z0], max: [xm, z1], low: eave, high: ridge, rises: '+x', thick: 0.35 }), slate);
  // The east slope is steeper and ends in a flat lip: slide down it, jump from the lip,
  // and the roofs across the square are in reach.
  L.solid(slopePlanes({ min: [xm, z0], max: [x1 - 2.5, z1], low: eave, high: ridge, rises: '-x', thick: 0.35 }), slate);
  L.box([x1 - 2.5, eave - 0.35, z0], [x1, eave, z1], slate);
  for (const [za, zb] of [[z0 + 0.03, z0 + 0.4], [z1 - 0.4, z1 - 0.03]]) {
    L.gable({ x0, x1, z0: za, z1: zb, y0: eave, ridge, axis: 'z' }, { ...PLANK, tint: 0.6 });
  }
  for (let z = z0 + 5.25; z < z1 - 1; z += 4.75) L.box([x0 + 1, 5, z - 0.25], [x1 - 1, 5.5, z + 0.25], plate);
  // The frame, as a market hall's is: a base and a cap to every pillar, a brace from each
  // pillar up to the plate on either side, a king post and struts on every tie beam, a
  // purlin under each slope, and lanterns hung from two of the beams. Fine timber and
  // mouldings, drawn only: nothing of it is in the way of a run between the tables.
  const timber = { ...PLANK, tint: 0.48 }, under = (x) => (x < xm ? eave + ((ridge - eave) * (x - x0)) / (xm - x0) : eave + ((ridge - eave) * (x1 - 2.5 - x)) / (x1 - 2.5 - xm)) - 0.42;
  const pillars = [...[x0, x1 - 1].flatMap((x) => [0, 1, 2, 3, 4].map((i) => [x, z0 + i * 4.75])), [xm - 0.5, z0], [xm - 0.5, z1 - 1]];
  for (const [x, z] of pillars) {
    L.trimBox([x - 0.05, 0, z - 0.05], [x + 1.05, 0.45, z + 1.05], { ...ASHLAR, tint: 0.78 });
    L.trimBox([x - 0.05, 4.68, z - 0.05], [x + 1.05, 5, z + 1.05], { ...ASHLAR, tint: 1.1 });
  }
  for (const x of [x0, x1 - 1]) {
    for (let i = 0; i < 5; i++) {
      const z = z0 + i * 4.75;
      if (i > 0) brace(L, [x + 0.5, 3.5, z], [x + 0.5, 5, z - 1.4], timber);
      if (i < 4) brace(L, [x + 0.5, 3.5, z + 1], [x + 0.5, 5, z + 2.4], timber);
    }
  }
  for (let z = z0 + 5.25, i = 0; z < z1 - 1; z += 4.75, i++) {
    post(L, xm, z, 5.5, ridge - 0.5, timber);
    brace(L, [xm, 6.1, z], [xm - 2.6, under(xm - 2.6), z], timber);
    brace(L, [xm, 6.1, z], [xm + 2, under(xm + 2), z], timber);
    brace(L, [x0 + 1, 3.9, z], [x0 + 2.4, 5, z], timber);
    brace(L, [x1 - 1, 3.9, z], [x1 - 2.4, 5, z], timber);
    if (i % 2 === 0) {
      L.trimBox([xm + 1.5 - 0.02, 4.2, z - 0.02], [xm + 1.5 + 0.02, 5, z + 0.02], IRONWORK);
      L.trimBox([xm + 1.5 - 0.16, 3.7, z - 0.16], [xm + 1.5 + 0.16, 4.2, z + 0.16], { tex: 'lampGlass', fit: true });
      L.lamp(xm + 1.5, 3.95, z, 9, LAMP_LIGHT);
      L.halo(xm + 1.5, 3.95, z, 2, LAMP_HALO);
    }
  }
  for (const x of [(x0 + xm) / 2, (xm + x1 - 2.5) / 2]) L.trimBox([x - 0.1, under(x) - 0.26, z0 + 0.4], [x + 0.1, under(x) - 0.06, z1 - 0.4], timber);

  // The market itself, and it is a full one. Under the hall: four rows of trestle
  // tables, two and two back to back, with a wide aisle up the middle, narrower ones
  // down the sides, and a way straight across between the third and fourth tables.
  // Tables and booths keep their size, so the aisles are what the growth of the plan
  // gave: room to run between them, and something to go over in every direction.
  const wares = ['goodsFood', 'goodsWares'];
  let stall = 0;
  for (const x of [-47.2, -44.3, -40.7, -37.8]) {
    for (const z of [-31.2, -27.4, -23.8, -19.6, -16]) {
      const goods = stall % 6 === 5 ? [] : [wares[stall % 2], wares[(stall + 1) % 2]];
      table(L, [x - 0.5, z - 1.6], [x + 0.5, z + 1.6], { h: 0.9, goods });
      stall++;
    }
  }
  for (const [x, z] of [[-48.4, -25.6], [-36.6, -29.3], [-36.6, -17.8], [-48.4, -14.9], [-42.9, -33.2]]) barrel(L, x, z, 0);
  crate(L, -48.5, -21.7, 0.8, 0.3);
  crate(L, -36.5, -25.6, 0.9, 0.1);
  sacks(L, -42.2, -14.8, 0.6);
  // Booths down the west side of the square, with a second line of tables before them;
  // booths against the rows on the north and south sides. Their cloth roofs are a way
  // across the square above the crowd.
  [-29.5, -24.5, -19.5, -14.5].forEach((z, i) => booth(L, [-55.4, z - 1.4], [-53.6, z + 1.4], 'east', wares[i % 2]));
  for (const z of [-27, -17]) table(L, [-52.1, z - 1.6], [-51.1, z + 1.6], { h: 0.9, goods: ['goodsWares', 'goodsFood'] });
  [-48.6, -39.5, -36].forEach((x, i) => booth(L, [x - 1.4, -37.7], [x + 1.4, -35.9], 'south', wares[i % 2]));
  [-46.5, -42.5].forEach((x, i) => booth(L, [x - 1.4, -11.2], [x + 1.4, -9.4], 'north', wares[(i + 1) % 2]));
  booth(L, [-33.8, -32.4], [-31, -30.6], 'south', 'goodsFood');
  cart(L, -52.6, -11.6, 0.4, 'sacks');
  cart(L, -33.6, -37.4, 1.2, 'barrels');
  // Pier mouldings, and the guild's colours on the gables.
  for (const x of [x0, x1 - 1]) {
    for (let z = z0; z <= z1 - 1; z += 4.75) {
      L.trimBox([x - 0.08, 0, z - 0.08], [x + 1.08, 0.4, z + 1.08], { ...ASHLAR, tint: 0.85 });
      L.trimBox([x - 0.08, 4.7, z - 0.08], [x + 1.08, 5, z + 1.08], { ...ASHLAR, tint: 1.1 });
    }
  }
  banner(L, { axis: 'x', at: z1, c: xm, top: eave + 3.6, w: 1.1, out: 1 });
  banner(L, { axis: 'x', at: z0, c: xm, top: eave + 3.6, w: 1.1, out: -1 });
  well(L, -30.5, -34.5);
  cart(L, -37.2, -11.2, 1.9, 'barrels');
  // The market cross at the corner of the square: three steps and a shaft.
  [[1.4, 0, 0.25, 0.92], [1.1, 0.25, 0.5, 1], [0.8, 0.5, 0.75, 1.06]].forEach(([r, y0, y1, tint]) => octagon(L, [-32.6, -11.4], r, y0, y1, { ...ASHLAR, tint }));
  octagon(L, [-32.6, -11.4], 0.28, 0.75, 4.2, { tex: 'ashlar', tile: 2.4 });
  octagon(L, [-32.6, -11.4], 0.5, 4.2, 4.5, { ...ASHLAR, tint: 1.1 });
  L.pyramid([-32.6, -11.4], 0.34, 4.5, 0.9, ASHLAR);
  barrel(L, -52.8, -31.2, 0);
  barrel(L, -52.9, -16.6, 0);
  sacks(L, -52.8, -24, 0.4);
  sacks(L, -37, -22, 1.2);
  crate(L, -31, -24.8, 1.0, 0.4);
  brazier(L, -52, -22);
  brazier(L, -33, -20);
  L.lamp(xm, 4.2, -29, 9, CANDLE_LIGHT);
  L.lamp(xm, 4.2, -19, 9, CANDLE_LIGHT);
  for (const z of [-29, -19]) {
    L.trimBox([xm - 0.03, 4.4, z - 0.03], [xm + 0.03, 5, z + 0.03], { tex: 'flat', tile: 1, tint: [0.09, 0.1, 0.08] });
    L.trimBox([xm - 0.14, 4, z - 0.14], [xm + 0.14, 4.4, z + 0.14], { tex: 'lampGlass', fit: true });
    L.halo(xm, 4.2, z, 1.8, [1.0, 0.95, 0.75]);
  }
}

// The cloister: a square of grass, a covered walk round it under a low roof, and ranges
// of buildings on all four sides. The refectory on the south side can be entered.
function cloister(L, rng) {
  const g = GARTH;
  const w0 = g.x0 - WALK, w1 = g.x1 + WALK, n0 = g.z0 - WALK, s1 = g.z1 + WALK;
  // Grass, round the well in the middle (under.js).
  const rim = WELL.rim / GROWTH, [wellX, wellZ] = WELL.plan;
  const wx0 = wellX - rim, wx1 = wellX + rim, wz0 = wellZ - rim, wz1 = wellZ + rim;
  paving(L, 'grass', [g.x0, g.z0], [wx0, g.z1], 2);
  paving(L, 'grass', [wx1, g.z0], [g.x1, g.z1], 2);
  paving(L, 'grass', [wx0, g.z0], [wx1, wz0], 2);
  paving(L, 'grass', [wx0, wz1], [wx1, g.z1], 2);
  paving(L, 'slab', [w0, n0], [w1, g.z0], 3, 0.8);
  paving(L, 'slab', [w0, g.z1], [w1, s1], 3, 0.8);
  paving(L, 'slab', [w0, g.z0], [g.x0, g.z1], 3, 0.8);
  paving(L, 'slab', [g.x1, g.z0], [w1, g.z1], 3, 0.8);

  house(L, rng, { min: [w0, -99], max: [w1, n0], storeys: 3, kind: 'stone', roof: 'x', bare: ['east', 'west'], edge: false, shops: false });
  // The west range stands a little taller than a run-up reaches without extra speed.
  house(L, rng, { min: [-62, -99], max: [w0, -54], storeys: 2, kind: 'dark', roof: 'z', edge: false, shops: false, ledge: false });
  // Its ledge over the drying ground is in two stretches; the wall between and beyond
  // them is left to run up.
  L.native(() => {
    for (const [a, b] of [[-128, -112], [-100, -86]]) ledge(L, { axis: 'z', at: west.x(-62), out: -1 }, a, b, STOREY - LEDGE.drop, 0.95);
  });
  house(L, rng, { min: [w1, -99], max: [-20, -75], storeys: 2, kind: 'stone', roof: 'z', edge: false, shops: false });
  house(L, rng, { min: [w1, -71], max: [-20, -54], storeys: 2, kind: 'stone', roof: 'z', edge: false, shops: false });
  L.box([w1, 4, -75], [-20, 8, -71], { ...ASHLAR, faces: { bottom: SOOT, top: SLATE } });

  // Walk roofs: low at the grass, higher against the buildings. Solid piers at the
  // corners of the grass give a flush face to pull up on.
  const lean = { ...SLATE, faces: { slope: SLATE, bottom: CEILING } };
  // Each of the four runs to the outer corners and meets its neighbours in a valley.
  const nw = [[g.x0, g.z0], [w0, n0]], ne = [[g.x1, g.z0], [w1, n0]], sw = [[g.x0, g.z1], [w0, s1]], se = [[g.x1, g.z1], [w1, s1]];
  const walkRoof = (min, max, rises, ...corners) => L.solid([...slopePlanes({ min, max, low: 3.2, high: 4.4, rises, thick: 0.25 }), ...corners.map((c) => valley(rises[1], ...c))], lean);
  walkRoof([w0, n0], [w1, g.z0], '-z', nw, ne);
  walkRoof([w0, g.z1], [w1, s1], '+z', sw, se);
  walkRoof([w0, n0], [g.x0, s1], '-x', nw, sw);
  walkRoof([g.x1, n0], [w1, s1], '+x', ne, se);
  for (const x of [g.x0 - 0.5, g.x1 - 1]) {
    for (const z of [g.z0 - 0.5, g.z1 - 1]) L.box([x, 0, z], [x + 1.5, 3.2, z + 1.5], ASHLAR);
  }
  for (let i = 1; i < 6; i++) {
    const a = i * 3;
    for (const z of [g.z0 - 0.25, g.z1 - 0.25]) L.box([g.x0 + a - 0.25, 0, z], [g.x0 + a + 0.25, 3, z + 0.5], { ...ASHLAR, tint: 1.05 });
    for (const x of [g.x0 - 0.25, g.x1 - 0.25]) L.box([x, 0, g.z0 + a - 0.25], [x + 0.5, 3, g.z0 + a + 0.25], { ...ASHLAR, tint: 1.05 });
  }
  // Well in the middle of the grass.
  const xc = (g.x0 + g.x1) / 2, zc = (g.z0 + g.z1) / 2;
  if (xc !== wellX || zc !== wellZ) throw new Error('The dry well is not in the middle of the cloister');
  // Paths to the well, a bare tree, benches in the walk, and the dead under the wall.
  paving(L, 'slab', [xc - 0.8, g.z0], [xc + 0.8, wz0], 3, 0.8, 0.03);
  paving(L, 'slab', [xc - 0.8, wz1], [xc + 0.8, g.z1], 3, 0.8, 0.03);
  paving(L, 'slab', [g.x0, zc - 0.8], [wx0, zc + 0.8], 3, 0.8, 0.03);
  paving(L, 'slab', [wx1, zc - 0.8], [g.x1, zc + 0.8], 3, 0.8, 0.03);
  deadTree(L, g.x0 + 4, g.z0 + 4.4, 7.5);
  bench(L, [w0 + 0.1, zc - 4], [w0 + 0.55, zc - 1]);
  bench(L, [w1 - 0.55, zc + 1], [w1 - 0.1, zc + 4]);
  bench(L, [xc - 6, n0 + 0.1], [xc - 3, n0 + 0.55]);
  for (const z of [zc - 6.5, zc + 5.5]) picture(L, 'ledger', { axis: 'z', at: w0 + 0.03, c: z, y0: 0.5, w: 1, h: 2, out: 1 });
  for (const x of [xc + 2, xc + 6.5]) picture(L, 'ledger', { axis: 'x', at: s1 - 0.03, c: x, y0: 0.5, w: 1, h: 2, out: -1 });
  wallLantern(L, w0, 2.6, zc, 1, 0, { radius: 7 });
  wallLantern(L, w1, 2.6, zc - 6, -1, 0, { radius: 7 });
  wallLantern(L, xc + 5, 2.6, n0, 0, 1, { radius: 7 });

  // Drying ground west of the cloister: rails to run along or slide under.
  paving(L, 'grass', [-69.6, -95.5], [-62.4, -56.5], 2, 0.9);
  washing(L, [-68.2, -96], [-68.2, -89.5], 1.3);
  washing(L, [-66, -78], [-66, -71.5], 1.3);
  washing(L, [-63.8, -87], [-63.8, -80.5], 1.3);
  washing(L, [-68.2, -69], [-68.2, -62.5], 1.3);
  for (const x of [-68.2, -66, -63.8]) {
    for (let z = -96; z < -58; z += 9) {
      L.box([x - 0.15, 1.3, z], [x + 0.15, 1.5, z + 6.5], { ...PLANK, tint: 0.6 });
      for (const zp of [z + 0.2, z + 6.3]) L.trimBox([x - 0.07, 0, zp - 0.07], [x + 0.07, 1.3, zp + 0.07], { ...PLANK, tint: 0.5 });
    }
  }
  // It is the laundresses' ground, and has what they work with: a stone trough and its
  // pump against the cloister's wall, tubs, baskets by the rails, and more of the rails
  // hung. Everything stands in the gaps between the rails or off their lines, low enough
  // to run over.
  const water = { tex: 'flat', tile: 1, tint: [0.1, 0.13, 0.14] };
  for (const [x, z] of [[-66, -96], [-63.8, -69], [-66, -60], [-68.2, -78], [-63.8, -60]]) washing(L, [x, z], [x, z + 6.5], 1.3);
  L.box([-63.2, 0, -80.4], [-62.42, 0.6, -78.1], { ...ASHLAR, tint: 0.92, faces: { top: water } });
  L.box([-62.72, 0, -77.95], [-62.5, 1.5, -77.73], IRONWORK);
  L.trimBox([-63.2, 1.2, -77.88], [-62.72, 1.27, -77.8], IRONWORK);
  for (const [x, z] of [[-65, -88.3], [-67.1, -79.2], [-64.9, -70.3], [-67, -61.3]]) {
    L.place(x, z, () => L.breakable('wood', () => octagon(L, [x, z], 0.45, 0, 0.5, { tex: 'barrelSide', fit: true, faces: { top: water } })));
  }
  for (const [x, z] of [[-67.5, -88.6], [-65.2, -79.6], [-63.2, -88.9], [-67.6, -70.2], [-64.6, -61.6]]) {
    L.place(x, z, () => L.breakable('wood', () => L.box([x - 0.3, 0, z - 0.22], [x + 0.3, 0.34, z + 0.22], { ...BASKET, tint: 0.9 })));
  }
  // The kitchen garden, along the north range in the lane under the city wall: beds
  // edged with boards, a step high, so the lane's whole width is still there to run. In
  // the city's own metres: the range's north face is at z -135.05.
  L.native(() => {
    const beds = [[0.42, 0.5, 0.34], [0.5, 0.42, 0.3], [0.36, 0.46, 0.3]];
    [-73.5, -64.5, -55.5, -46.5, -37.5, -28.5].forEach((x, i) => {
      L.box([x - 3.3, 0, -137.7], [x + 3.3, 0.3, -135.5], { ...DARK_BOARD, faces: { top: { tex: 'earth', tile: 2, tint: beds[i % 3] } } });
      if (i % 3 === 1) for (let k = 0; k < 6; k++) L.trimBox([x - 2.6 + k * 1.04 - 0.025, 0.3, -136.63], [x - 2.6 + k * 1.04 + 0.025, 2, -136.57], { ...PLANK, tint: 0.5 });
    });
    barrel(L, -69, -135.6, 0);
    barrel(L, -42, -135.6, 0);
    L.breakable('wood', () => L.box([-51.6, 0, -135.5], [-50.4, 0.34, -135.1], { ...BASKET, tint: 0.85 }));
  });
  // Cloister Street: stone benches against the refectory, either side of its door, where
  // the poor wait for the dole.
  const { z1 } = REFECTORY;
  for (const [xa, xb] of [[-51.4, -44.5], [-41.5, -35.2]]) L.box([xa, 0, z1], [xb, 0.46, z1 + 0.45], { ...ASHLAR, tint: 0.9, faces: { top: { ...SLAB, tint: 0.8 } } });
}

function refectory(L) {
  const { x0, x1, z0, z1, eave, t } = REFECTORY;
  const stone = { ...ASHLAR, tint: 0.85, faces: { top: null } };
  const lancets = (xs) => xs.map((x) => ({ at: x, w: 1.4, y0: 1.2, y1: 4.2, arch: true }));
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: { ...stone, faces: { south: ASHLAR, top: null } },
    openings: [...lancets([-52, -48, -38, -34]), { at: -43, w: 2, y0: 0, y1: 3.6, door: true, arch: true }] });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: stone,
    openings: [...lancets([-38, -34]), { at: -43, w: 2.2, y0: 0, y1: 3.6, arch: true }] });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: stone });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: stone,
    openings: [{ at: (z0 + z1) / 2, w: 1.4, y0: 4.6, y1: 6.8 }] });
  L.gable({ x0, x1, z0, z1, y0: eave, ridge: eave + 3.4, axis: 'x' }, { ...SLATE, faces: { bottom: CEILING, east: ASHLAR, west: ASHLAR } });
  paving(L, 'plank', [x0 + t, z0 + t], [x1 - t, z1 - t], 2, 0.6);

  // Beams across the hall, a gallery at the west end with a stair, long tables.
  const timber = { ...PLANK, tint: 0.55 };
  for (const x of [-50, -45, -40, -35]) L.box([x - 0.3, 5.4, z0 + t], [x + 0.3, 6, z1 - t], timber);
  L.box([x0 + t, 2.6, z0 + t], [-51, 3, z1 - t], { ...PLANK, tint: 0.7, faces: { bottom: SOOT } });
  stairs(L, { min: [-51, z0 + t], max: [-46, z0 + t + 1.4], low: 0, high: 3, rises: '-x', thick: 0.25, style: timber, open: ['south'], on: 0 });
  for (const z of [-61.2, -57]) {
    table(L, [-48, z - 0.5], [-36, z + 0.5], { goods: ['goodsFood', 'goodsWares', 'goodsFood', 'goodsFood'] });
    bench(L, [-47.6, z - 1.15], [-36.4, z - 0.8]);
    bench(L, [-47.6, z + 0.8], [-36.4, z + 1.15]);
  }
  // The high table on its step at the east end, under a painting of the founders.
  L.box([-33.6, 0, z0 + t + 1.2], [x1 - t, 0.25, z1 - t - 1.2], { ...PLANK, tint: 0.62 });
  table(L, [-32.6, z0 + t + 2], [-31.8, z1 - t - 2], { goods: ['goodsFood', 'goodsFood'], y: 0.25 });
  picture(L, 'fresco', { axis: 'z', at: x1 - t - 0.03, c: (z0 + z1) / 2, y0: 1.5, w: 6, h: 3, out: -1 });
  // The hearth in the north wall.
  L.box([-41.2, 0, z0 + t], [-38.8, 2.3, z0 + t + 0.55], { ...ASHLAR, tint: 1.05 });
  L.trimBox([-41.4, 2.3, z0 + t], [-38.6, 2.5, z0 + t + 0.7], { ...ASHLAR, tint: 1.15 });
  L.quad('furnace', [-40.7, 0.15, z0 + t + 0.57], [-39.3, 0.15, z0 + t + 0.57], [-39.3, 1.5, z0 + t + 0.57], [-40.7, 1.5, z0 + t + 0.57]);
  L.lamp(-40, 1.1, z0 + t + 1.5, 7, EMBER_LIGHT);
  for (const x of [-45.6, -40.4]) picture(L, 'tapestry', { axis: 'x', at: z1 - t - 0.03, c: x, y0: 1.2, w: 1.7, h: 2.55, out: -1 });
  picture(L, 'tapestryNight', { axis: 'x', at: z0 + t + 0.03, c: -46.2, y0: 1.2, w: 1.7, h: 2.55, out: 1 });
  barrel(L, -54.2, -55.3, 0);
  barrel(L, -53.4, -55.2, 0);
  sacks(L, -54, -56.6, 0.3);
  bookcase(L, { axis: 'z', at: x0 + t, from: -60.5, to: -57.5, out: 1, y: 3, h: 1.8 });
  // Each hangs from a beam.
  for (const x of [-45, -35]) {
    L.lamp(x, 4.4, (z0 + z1) / 2, 10, CANDLE_LIGHT);
    L.trimBox([x - 0.03, 4.6, (z0 + z1) / 2 - 0.03], [x + 0.03, 5.4, (z0 + z1) / 2 + 0.03], timber);
    L.trimBox([x - 0.14, 4.2, (z0 + z1) / 2 - 0.14], [x + 0.14, 4.6, (z0 + z1) / 2 + 0.14], { tex: 'lampGlass', fit: true });
    L.halo(x, 4.4, (z0 + z1) / 2, 1.8, [1.0, 0.95, 0.75]);
  }
}

export function buildWest(L, rng) {
  inQuarter(L, west, () => {
    rows(L, rng);
    marketHall(L);
    cloister(L, rng);
    refectory(L);
  });
}

export const WEST_ZONES = [
  { ...grown(west, [REFECTORY.x0, -8, REFECTORY.z0], [REFECTORY.x1, REFECTORY.eave, REFECTORY.z1]), name: 'hall' },
];
