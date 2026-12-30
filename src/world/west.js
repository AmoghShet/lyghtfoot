import { wall, slab, stairs, slopePlanes, house, shed, paving, crate, lampPost, brazier, wallLantern, picture, lay, ASHLAR, BRICK, SLATE, PLANK, SLAB, SOOT, CANDLE_LIGHT, EMBER_LIGHT } from './kit.js';
import { table, bench, booth, well, cart, barrel, sacks, deadTree, washing, banner, bookcase, BOARD, DARK_BOARD } from './props.js';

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
  const houses = [
    // east row, backing onto Back Lane
    [-27, -9, -19, -1, 9, 'stone', 'flat'], [-27, -16, -19, -9, 5.4, 'brick', 'z'],
    [-27, -29.5, -19, -20, 9, 'stone', 'flat'], [-27, -39, -19, -29.5, 5.4, 'brick', 'z'], [-27, -47, -19, -39, 9, 'dark', 'flat'],
    // west row
    [-66, -9, -58, -1, 12, 'stone', 'flat'], [-66, -22, -58, -9, 9, 'brick', 'z'],
    [-66, -39, -58, -26, 12, 'stone', 'flat'], [-66, -47, -58, -39, 9, 'dark', 'z'],
    // south row
    [-58, -9, -48, -1, 5.4, 'plaster', 'x'], [-48, -9, -38, -1, 9, 'brick', 'x'], [-34, -9, -27, -1, 5.4, 'plaster', 'x'],
    // north row
    [-58, -47, -46, -39, 9, 'brick', 'x'], [-42, -47, -34, -39, 12, 'stone', 'flat'], [-34, -47, -27, -39, 9, 'plaster', 'x'],
    // wall row
    [-76, -20, -70, -10, 9, 'brick', 'flat'], [-76, -30, -70, -20, 5.4, 'plaster', 'z'], [-76, -40, -70, -30, 9, 'stone', 'flat'],
    [-76, -50, -70, -40, 12, 'stone', 'flat'], [-76, -62, -70, -50, 9, 'brick', 'flat'], [-76, -72, -70, -62, 5.4, 'plaster', 'z'],
    [-76, -82, -70, -72, 9, 'brick', 'flat'], [-76, -92, -70, -82, 9, 'stone', 'flat'],
  ];
  for (const [x0, z0, x1, z1, eave, kind, roof] of houses) house(L, rng, { min: [x0, z0], max: [x1, z1], eave, kind, roof });

  // Rooms bridging the two passages into the square.
  const over = { ...BRICK, faces: { bottom: SOOT, top: SLATE } };
  L.box([-27, 4, -20], [-19, 9, -16], over);
  L.box([-66, 4, -26], [-58, 9, -22], over);
  for (const [x, out] of [[-27, -1], [-19, 1]]) picture(L, 'brickBay', { axis: 'z', at: x + out * 0.02, c: -18, y0: 4.6, w: 4, h: 4, out });
  for (const [x, out] of [[-66, -1], [-58, 1]]) picture(L, 'brickBay', { axis: 'z', at: x + out * 0.02, c: -24, y0: 4.6, w: 4, h: 4, out });

  // Washing across the lanes, and what gets left outside.
  for (const z of [-33, -56, -77]) washing(L, [-70, z], [-66, z], 6.4);
  for (const z of [-12, -35]) washing(L, [-19, z], [-14, z], 7);
  washing(L, [-52, -1], [-52, 4], 6);
  barrel(L, -30.1, -32.6, 0);
  barrel(L, -66.5, -61, 0);
  barrel(L, -15, -45.5, 0);
  sacks(L, -47.4, 0.6, 0.2);
  cart(L, -60, 1.6, 1.4, 'sacks');
  cart(L, -68, -47, 0.2, 'barrels');

  // First steps up from the street.
  shed(L, [-29.5, -36], [-27, -32]);
  shed(L, [-46, -1], [-42, 1.5]);
  shed(L, [-19, -44], [-16.6, -40]);
  shed(L, [-70, -66], [-67.6, -62]);
  shed(L, [-25, -1], [-21, 1.5]);
  crate(L, -30.2, -31, 1.0, 0.3);
  crate(L, -41, 0.6, 1.0, 0.5);
  crate(L, -17.6, -39, 1.0, 0.2);

  lampPost(L, -56.5, -24);
  lampPost(L, -28.5, -11.5);
  lampPost(L, -44, -37.5);
  lampPost(L, -16.5, -6);
  lampPost(L, -16.5, -30);
  lampPost(L, -50, 1.5);
  lampPost(L, -62, -50.5);
  lampPost(L, -36, -50.5);
  wallLantern(L, -70, 3.2, -45, 1, 0);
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
  L.box([x0, 5, z0], [x0 + 1, eave, z1], plate);
  L.box([x1 - 1, 5, z0], [x1, eave, z1], plate);
  L.box([x0 + 1, 5, z0], [x1 - 1, eave, z0 + 1], plate);
  L.box([x0 + 1, 5, z1 - 1], [x1 - 1, eave, z1], plate);
  const slate = { ...SLATE, faces: { slope: SLATE, bottom: CEILING } };
  L.solid(slopePlanes({ min: [x0, z0], max: [xm, z1], low: eave, high: ridge, rises: '+x', thick: 0.35 }), slate);
  // The east slope is steeper and ends in a flat lip: slide down it, jump from the lip,
  // and the roofs across the square are in reach.
  L.solid(slopePlanes({ min: [xm, z0], max: [x1 - 2.5, z1], low: eave, high: ridge, rises: '-x', thick: 0.35 }), slate);
  L.box([x1 - 2.5, eave - 0.35, z0], [x1, eave, z1], slate);
  for (const [za, zb] of [[z0, z0 + 0.4], [z1 - 0.4, z1]]) {
    L.gable({ x0, x1, z0: za, z1: zb, y0: eave, ridge, axis: 'z' }, { ...PLANK, tint: 0.6 });
  }
  for (let z = z0 + 5.25; z < z1 - 1; z += 4.75) L.box([x0 + 1, 5, z - 0.25], [x1 - 1, 5.5, z + 0.25], plate);

  // Trestle tables and booths: things to go over, and a step toward the eave.
  const wares = ['goodsFood', 'goodsWares'];
  [[-46, -30], [-39, -27], [-46, -21], [-39, -18]].forEach(([x, z], i) => {
    table(L, [x - 0.5, z - 1.6], [x + 0.5, z + 1.6], { h: 0.9, goods: [wares[i % 2], wares[(i + 1) % 2]] });
  });
  // Booths down the west side of the square, one running jump apart.
  [-35, -27.6, -20.2, -12.8].forEach((z, i) => booth(L, [-55.4, z - 1.4], [-53.6, z + 1.4], 'east', wares[i % 2]));
  booth(L, [-32.4, -28.4], [-29.6, -26.6], 'south', 'goodsFood');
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
  cart(L, -31.5, -13.5, 2.2, 'barrels');
  barrel(L, -52.8, -31.2, 0);
  barrel(L, -52.9, -16.6, 0);
  barrel(L, -52.2, -16.9, 0);
  sacks(L, -52.8, -24, 0.4);
  sacks(L, -37, -22, 1.2);
  crate(L, -54.5, -37.2, 1.0, 0.2);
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
  paving(L, 'grass', [g.x0, g.z0], [g.x1, g.z1], 2);
  paving(L, 'slab', [w0, n0], [w1, g.z0], 3, 0.8);
  paving(L, 'slab', [w0, g.z1], [w1, s1], 3, 0.8);
  paving(L, 'slab', [w0, g.z0], [g.x0, g.z1], 3, 0.8);
  paving(L, 'slab', [g.x1, g.z0], [w1, g.z1], 3, 0.8);

  house(L, rng, { min: [w0, -99], max: [w1, n0], eave: 9, kind: 'stone', roof: 'x' });
  // The west range stands a little taller than a run-up reaches without extra speed.
  house(L, rng, { min: [-62, -99], max: [w0, -54], eave: 6.5, kind: 'dark', roof: 'z' });
  house(L, rng, { min: [w1, -99], max: [-20, -75], eave: 5.4, kind: 'stone', roof: 'z' });
  house(L, rng, { min: [w1, -71], max: [-20, -54], eave: 5.4, kind: 'stone', roof: 'z' });
  L.box([w1, 3.6, -75], [-20, 5.4, -71], { ...ASHLAR, faces: { bottom: SOOT, top: SLATE } });

  // Walk roofs: low at the grass, higher against the buildings. Solid piers at the
  // corners of the grass give a flush face to pull up on.
  const lean = { ...SLATE, faces: { slope: SLATE, bottom: CEILING } };
  L.solid(slopePlanes({ min: [w0, n0], max: [w1, g.z0], low: 3.2, high: 4.4, rises: '-z', thick: 0.25 }), lean);
  L.solid(slopePlanes({ min: [w0, g.z1], max: [w1, s1], low: 3.2, high: 4.4, rises: '+z', thick: 0.25 }), lean);
  L.solid(slopePlanes({ min: [w0, g.z0], max: [g.x0, g.z1], low: 3.2, high: 4.4, rises: '-x', thick: 0.25 }), lean);
  L.solid(slopePlanes({ min: [g.x1, g.z0], max: [w1, g.z1], low: 3.2, high: 4.4, rises: '+x', thick: 0.25 }), lean);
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
  well(L, xc, zc);
  // Paths to the well, a bare tree, benches in the walk, and the dead under the wall.
  paving(L, 'slab', [xc - 0.8, g.z0], [xc + 0.8, g.z1], 3, 0.8, 0.03);
  paving(L, 'slab', [g.x0, zc - 0.8], [g.x1, zc + 0.8], 3, 0.8, 0.03);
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
  paving(L, 'grass', [-69.6, -97.5], [-62.4, -56.5], 2, 0.9);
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
}

function refectory(L) {
  const { x0, x1, z0, z1, eave, t } = REFECTORY;
  const stone = { ...ASHLAR, tint: 0.85, faces: { top: null } };
  const lancets = (xs) => xs.map((x) => ({ at: x, w: 1.4, y0: 1.2, y1: 4.2, arch: true }));
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: { ...stone, faces: { south: ASHLAR, top: null } },
    openings: [...lancets([-52, -48, -38, -34]), { at: -43, w: 2, y0: 0, y1: 2.8, door: true, arch: true }] });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: stone,
    openings: [...lancets([-49, -37]), { at: -43, w: 2.2, y0: 0, y1: 3, arch: true }] });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: stone });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: stone,
    openings: [{ at: (z0 + z1) / 2, w: 1.4, y0: 4.6, y1: 6.8 }] });
  L.gable({ x0, x1, z0, z1, y0: eave, ridge: eave + 3.4, axis: 'x' }, { ...SLATE, faces: { bottom: CEILING, east: ASHLAR, west: ASHLAR } });
  paving(L, 'plank', [x0 + t, z0 + t], [x1 - t, z1 - t], 2, 0.6);

  // Beams across the hall, a gallery at the west end with a stair, long tables.
  const timber = { ...PLANK, tint: 0.55 };
  for (const x of [-50, -45, -40, -35]) L.box([x - 0.3, 5.4, z0 + t], [x + 0.3, 6, z1 - t], timber);
  L.box([x0 + t, 2.6, z0 + t], [-51, 3, z1 - t], { ...PLANK, tint: 0.7, faces: { bottom: SOOT } });
  stairs(L, { min: [-51, z0 + t], max: [-46, z0 + t + 1.4], low: 0, high: 3, rises: '-x', thick: 0.25, style: timber });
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
  for (const x of [-47.5, -37.5]) {
    L.lamp(x, 4.4, (z0 + z1) / 2, 10, CANDLE_LIGHT);
    L.trimBox([x - 0.03, 4.6, (z0 + z1) / 2 - 0.03], [x + 0.03, 5.4, (z0 + z1) / 2 + 0.03], timber);
    L.trimBox([x - 0.14, 4.2, (z0 + z1) / 2 - 0.14], [x + 0.14, 4.6, (z0 + z1) / 2 + 0.14], { tex: 'lampGlass', fit: true });
    L.halo(x, 4.4, (z0 + z1) / 2, 1.8, [1.0, 0.95, 0.75]);
  }
}

export function buildWest(L, rng) {
  rows(L, rng);
  marketHall(L);
  cloister(L, rng);
  refectory(L);
}

export const WEST_ZONES = [
  { min: [REFECTORY.x0, -2, REFECTORY.z0], max: [REFECTORY.x1, REFECTORY.eave, REFECTORY.z1], name: 'hall' },
];
