import { wall, octagon, octagonPlanes, slab, stairs, prop, brace, ramp, shed, scaffold, paving, crate, lampPost, brazier, wallLantern, candles, picture, lay, ASHLAR, BRICK, SLATE, PLANK, SLAB, SOOT, IRONWORK, EMBER_LIGHT, CANDLE_LIGHT } from './kit.js';
import { east, canalFrame, foundryFrame, draw, grown, GROWTH } from './plan.js';
import { houses, oriel } from './houses.js';
import { CULVERT } from './under.js';
import { pew, table, altar, tomb, barrel, sacks, cart, bollard, anvil, deadTree, headstone, railings, banner, clothesline, bookcase, BOARD, DARK_BOARD } from './props.js';

const CEILING = { tex: 'rafters', tile: 2, tint: 0.7 };
const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };

// The east quarter, between the plaza blocks (x = 14) and the east wall (x = 76).
//
//   x:  Back Lane 14..19/20 | houses, yard, foundry 19..50 | west quay 50..56
//       | canal 56..66 | east quay 66..69 | wall row 69..76
//   z:  south lane -1..4 | warehouses -13..-1 | foundry yard -36..-13 | foundry -62..-36
//       | lane -66..-62 | graveyard -104..-66
//
// The canal is the one wide gap in the city: 10 m across and 3.5 m deep, crossed by two
// bridges, or by dropping in and pulling up the far wall.
// The house whose back roof runs on down toward the stack (stack.js).
export const BACK_HOUSE = [19, -48, 26, -36];
export const CANAL = { x0: 56, x1: 66, z0: -100, z1: -2, floor: -3.5 };
const FOUNDRY = { x0: 26, x1: 50, z0: -62, z1: -36, eave: 10, ridge: 17.8, t: 0.8, walk: 5 };
const FLUE = { x0: 50, x1: 54, z0: -62, z1: -58, top: 24, t: 0.5 };
// The store's roof is at the height only a fast run-up reaches; the crates stacked
// against its north wall are the slow way onto it. A pull-up needs somewhere to stand
// half a metre in from the edge, and on this roof that is 0.33 m above the eaves: so
// the eaves are at 6.1 m to put the foothold at 6.43.
const STORE = { x0: 37, x1: 52, z0: -13, z1: -1, eave: 5.8, t: 0.6 };
const CHAPEL = { x0: 36, x1: 46, z0: -84, z1: -72, eave: 6, t: 0.6 };

const MUD = { tex: 'earth', tile: 2, tint: [0.62, 0.66, 0.58] };
const GRASS = 0.9;

function canal(L) {
  const { x0, x1, z0, z1, floor } = CANAL;
  L.box([x0, floor - 1, z0], [x1, floor, z1], { ...MUD, show: ['top'] });
  const quay = { ...ASHLAR, tint: 0.8 };
  // The west quay wall, with the mouth of the foundry's culvert in it. The culvert is
  // drawn with the foundry; this is where it comes out, in the canal's own plan.
  const m0 = canalFrame.zBack(foundryFrame.z(CULVERT.z0)), m1 = canalFrame.zBack(foundryFrame.z(CULVERT.z1));
  L.box([x0 - 0.5, floor, z0], [x0, 0, m0], { ...quay, show: ['east', 'south'] });
  L.box([x0 - 0.5, floor, m1], [x0, 0, z1], { ...quay, show: ['east', 'north'] });
  L.box([x0 - 0.5, -1, m0], [x0, 0, m1], { ...quay, show: ['east', 'bottom'] });
  L.box([x0 - 0.5, floor - 1, m0], [x0, floor, m1], { ...SLAB, tint: 0.5, show: ['top'] });
  L.box([x1, floor, z0], [x1 + 0.5, 0, z1], { ...quay, show: ['west'] });
  // The two end walls, each with the arch of the way on to the moat (see ring/moat.js).
  const mid = (x0 + x1) / 2, HEAD = { half: 1.6, top: floor + 2.5 }, FOOT = { half: 1.3, top: floor + 1.9 };
  const arched = (za, zb, { half, top }) => {
    L.box([x0, floor, za], [mid - half, 0, zb], { ...quay, hide: ['top', 'bottom'] });
    L.box([mid + half, floor, za], [x1, 0, zb], { ...quay, hide: ['top', 'bottom'] });
    L.box([mid - half, top, za], [mid + half, 0, zb], { ...quay, hide: ['top'] });
  };
  arched(z0 - 0.5, z0, HEAD);
  arched(z1, z1 + 0.5, FOOT);

  // What is along the canal's edge, as plan z: two bridges, the old wall and four
  // flights of water stairs. The coping and the mooring posts give way to them.
  const BRIDGES = [-26, -72], WALL = -40, GRATE = { top: 0.3, foot: -0.5 };
  const STAIRS = [[x0, -18], [x0, -88], [x1 - 1.2, -64], [x1 - 1.2, -10]];   // [x of the flight, z of its head]
  const broken = [...BRIDGES.map((z) => [z, z + 4]), [WALL - 0.75, WALL + 0.75]];
  const clear = (side) => [...broken, ...STAIRS.filter(([x]) => (x === x0) === (side < 0)).map(([, z]) => [z - 0.15, z + 0.95])].sort((p, q) => p[0] - q[0]);

  // A stone coping along both edges and across both ends: low enough to step over at a
  // run, so the quay is still left and gained anywhere.
  const coping = { ...ASHLAR, tint: 1.04 };
  for (const [side, xa, xb] of [[-1, x0 - 0.4, x0], [1, x1, x1 + 0.4]]) {
    let from = z0 - 0.4;
    for (const [g0, g1] of [...clear(side), [z1 + 0.4, z1 + 0.4]]) {
      if (g0 - from > 0.05) L.box([xa, 0, from], [xb, 0.3, g0], coping);
      from = g1;
    }
  }
  L.box([x0, 0, z0 - 0.4], [x1, 0.3, z0], coping);
  L.box([x0, 0, z1], [x1, 0.3, z1 + 0.4], coping);
  // Mooring posts in facing pairs, every 9 m.
  for (let z = -95; z <= -5; z += 9) {
    for (const side of [-1, 1]) {
      if (!clear(side).some(([g0, g1]) => z > g0 - 1 && z < g1 + 1)) bollard(L, side < 0 ? x0 - 0.75 : x1 + 0.75, z);
    }
  }
  // Water stairs: a stone flight down the quay wall to the bed, at its own size.
  for (const [x, z] of STAIRS) {
    L.place(x, z, () => stairs(L, { min: [x, z], max: [x + 1.2, z + 5.5], low: floor, high: 0, rises: '-z', base: floor - 1, style: { ...ASHLAR, tint: 0.85 } }));
  }

  // Two bridges, each with a parapet.
  for (const z of BRIDGES) {
    L.box([x0, -0.5, z], [x1, 0, z + 4], { ...ASHLAR, faces: { bottom: SOOT, top: { ...SLAB, tint: 0.85 } } });
    for (const zp of [z, z + 3.6]) L.box([x0 - 0.4, 0, zp], [x1 + 0.4, 0.9, zp + 0.4], { ...ASHLAR, tint: 1.05 });
  }
  // The old wall. Before the town grew out to the canal's far bank its wall ran here,
  // and this is the stretch that is left: from the foundry, which was built against it,
  // across both quays and the water to the houses of the east row, which were built
  // over it. Each quay passes under an arch, and the canal under the water gate, whose
  // iron grate hangs where it was last raised. Its south face is still a wall to run
  // along from quay to quay, and its top a way across at 9 m.
  const old = { tex: 'ashlarHoles', tile: 4, tint: 0.66, faces: { top: { ...SLAB, tint: 0.8 } } };
  // Toward the foundry it was taken down for its stone to a man's height and more, when
  // the foundry was built: what is left there is a yard wall. The tall wall ends sheer,
  // short of the foundry's stair, so its top is still reached from the roofs and no
  // other way.
  const wallWest = x0 - 6, wallEast = canalFrame.xBack(east.x(69)) + 0.6, stub = canalFrame.xBack(foundryFrame.x(FOUNDRY.x1)) - 0.3;
  // It was not taken down level. Its upper courses are broken off at a different height
  // every few stones and on one face more than the other, a step at a time, rising
  // toward the tall wall's broken end: a top to run along all the same.
  const ruin = { tex: 'ashlarHoles', tile: 4, tint: 0.66 }, brokenTop = { ...SLAB, tint: 0.7 };
  L.box([stub, 0, WALL - 0.75], [wallWest, 2.1, WALL + 0.75], { ...ruin, faces: { top: brokenTop } });
  for (const [a, b, y0, y1, z0, z1] of [[0, 1.3, 2.1, 2.4, -0.75, 0.75], [0.3, 1, 2.4, 2.7, -0.75, 0], [2.3, 3.6, 2.1, 2.4, -0.75, 0.75], [2.6, 3.2, 2.4, 2.7, 0, 0.75],
    [3.6, 5.9, 2.1, 2.7, -0.75, 0.75], [4.7, 5.9, 2.7, 3, -0.75, 0.75], [5.2, 5.9, 3, 3.3, 0, 0.75]]) {
    L.box([stub + a, y0, WALL + z0], [stub + b, y1, WALL + z1], { ...ruin, faces: { top: brokenTop, bottom: null } });
  }
  // The broken end above that: courses left jutting, drawn only.
  for (const [y, out] of [[4.2, 0.28], [6, 0.42], [7.6, 0.2]]) {
    L.trimBox([wallWest - out, y, WALL - 0.7], [wallWest, y + 0.9, WALL + 0.7], { tex: 'ashlarHoles', tile: 4, tint: 0.6 });
  }
  wall(L, { axis: 'x', at: WALL, from: wallWest, to: wallEast, y0: 0, y1: 9, thick: 1.5, style: old,
    openings: [{ at: x0 - 2.5, w: 4, y0: 0, y1: 4.2, arch: true }, { at: x1 + 1.75, w: 2.5, y0: 0, y1: 3.6, arch: true },
      { at: (x0 + x1) / 2, w: x1 - x0, y0: 0, y1: GRATE.top }] });
  // The grate hangs from a little way up inside the wall to half a metre below the quay:
  // the way under it is 3 m, enough to jump from a barge's deck and slide through.
  for (let x = x0; x < x1 - 1e-6; x += (x1 - x0) / 7) {
    L.box([x, GRATE.foot, WALL - 0.07], [x + (x1 - x0) / 7, GRATE.top, WALL + 0.07], { tex: 'ironGate', fit: true, tint: 0.8 });
  }
  for (const out of [-1, 1]) {
    const zf = WALL + out * 0.75;
    L.trimBox([wallWest, 7.5, Math.min(zf, zf + out * 0.1)], [wallEast, 7.8, Math.max(zf, zf + out * 0.1)], { ...ASHLAR, tint: 0.9 });
    L.trimBox([wallWest, 8.8, Math.min(zf, zf + out * 0.12)], [wallEast, 9, Math.max(zf, zf + out * 0.12)], { ...ASHLAR, tint: 0.95 });
  }
  picture(L, 'niche', { axis: 'x', at: WALL + 0.77, c: (x0 + x1) / 2, y0: 3.2, w: 1.1, h: 2.2, out: 1, tint: 0.8 });

  // The crane stands where a crane is wanted: on the quay, its jib out over a barge. The
  // jib is still a beam to run along, and now it ends over the canal.
  const timber = { ...PLANK, tint: 0.5 }, cz = -12;
  L.box([x0 - 1.9, 0, cz - 0.3], [x0 - 1.1, 7, cz + 0.3], timber);
  L.box([x0 - 3.4, 6.4, cz - 0.19], [x0 + 4.6, 7, cz + 0.19], timber);
  brace(L, [x0 - 1.1, 4.4, cz], [x0 + 0.9, 6.4, cz], timber);
  brace(L, [x0 - 1.9, 5, cz], [x0 - 3.1, 6.4, cz], timber);
  L.trimBox([x0 + 3.97, -0.4, cz - 0.03], [x0 + 4.03, 6.4, cz + 0.03], ROPE);
  L.trimBox([x0 + 3.8, -0.9, cz - 0.15], [x0 + 4.2, -0.4, cz + 0.15], IRONWORK);

  // The sluice at the canal's head is shut: a board gate between two stone posts closes
  // the arch the water came in by. Boards are boards, and a sword goes through them. At
  // the foot an iron grate hangs in the arch the water left by, where it was last
  // raised: there is room to slide under it.
  picture(L, 'archStone', { axis: 'x', at: z0 + 0.02, c: mid, y0: floor + 2.4, w: 3.2, h: 1.9, out: 1, tint: 0.7 });
  L.breakable('wood', () => L.box([mid - 1.6, floor, z0], [mid + 1.6, floor + 2.6, z0 + 0.12], { ...PLANK, tint: 0.45 }));
  for (const sx of [-1, 1]) L.box([mid + sx * 1.6 - (sx < 0 ? 0.4 : 0), floor, z0], [mid + sx * 1.6 + (sx > 0 ? 0.4 : 0), floor + 3.1, z0 + 0.35], { ...ASHLAR, tint: 0.75 });
  picture(L, 'archStone', { axis: 'x', at: z1 - 0.02, c: mid, y0: floor + 1.9, w: 2.6, h: 1.56, out: -1, tint: 0.7 });
  L.box([mid - 1.3, floor + 1.15, z1 - 0.1], [mid + 1.3, floor + 1.9, z1], { tex: 'ironGate', fit: true, tint: 0.7 });

  // Barges aground on the mud, and two banks of silt to launch from.
  const hull = { ...PLANK, tint: 0.5 };
  [[59, -14], [63, -47], [59.5, -62], [62.5, -90]].forEach(([x, z], i) => {
    const deck = floor + 1.3;
    L.box([x - 1.5, floor, z - 4], [x + 1.5, deck, z + 4], { ...hull, faces: { top: { ...PLANK, tint: 0.62 } } });
    L.box([x - 1.1, deck, z + 2.2], [x + 1.1, deck + 1.1, z + 3.7], DARK_BOARD);
    if (i % 2 === 0) {
      crate(L, x - 0.5, z - 2.4, 0.9, 0.2, deck);
      barrel(L, x + 0.7, z - 0.6, deck);
    } else {
      sacks(L, x + 0.3, z - 2, 0.4, deck);
      barrel(L, x - 0.7, z - 0.2, deck);
    }
  });
  ramp(L, { min: [x0, -34], max: [x1, -29], low: floor, high: floor + 1.6, rises: '+z', base: floor - 1 }, MUD);
  ramp(L, { min: [x0, -57], max: [x1, -52], low: floor, high: floor + 1.6, rises: '-z', base: floor - 1 }, MUD);
  wallLantern(L, x0, -1.2, -24, 1, 0, { radius: 9 });
  wallLantern(L, x1, -1.2, -70, -1, 0, { radius: 9 });
  wallLantern(L, x0, -1.2, -90, 1, 0, { radius: 9 });
}

// The foundry: one tall hall. A walkway runs round the walls at 5 m, reached by a stair
// inside and another outside; a girder crosses overhead; furnace tops and vats stand in
// the floor. The flue beside it is climbed by kicking from wall to wall, with a doorway
// onto the roof half-way and an open top.
function foundry(L) {
  const { x0, x1, z0, z1, eave, ridge, t, walk } = FOUNDRY;
  const brick = { ...BRICK, tint: 0.85, faces: { top: null } };
  const high = (xs) => xs.map((x) => ({ at: x, w: 2, y0: 6.5, y1: 8.6 }));
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: { ...brick, faces: { south: BRICK, top: null } },
    openings: [...high([30, 46]), { at: 37.2, w: 1.6, y0: 0, y1: 4, door: true }, { at: 38.8, w: 1.6, y0: 0, y1: 4, door: true }] });
  // The front to the yard: a plinth, piers between the windows, a stone course at the
  // walkway's height and a stone head over the doors. Drawn only.
  const frontPier = { ...BRICK, tint: 0.62 };
  for (const x of [x0 + 0.35, 32.6, 35.7, 40.3, 43.4, x1 - 0.35]) L.trimBox([x - 0.35, 0, z1], [x + 0.35, eave, z1 + 0.12], frontPier);
  for (const [xa, xb] of [[x0, 36.3], [39.7, x1]]) L.trimBox([xa, 0, z1], [xb, 0.6, z1 + 0.06], { ...BRICK, tint: 0.55 });
  L.trimBox([x0, walk, z1], [x1, walk + 0.22, z1 + 0.07], { ...ASHLAR, tint: 0.8 });
  L.trimBox([36.1, 4, z1], [39.9, 4.4, z1 + 0.1], { ...ASHLAR, tint: 0.9 });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: { ...brick, faces: { north: BRICK, top: null } },
    openings: [...high([30, 46]), { at: 48.1, w: 2, y0: 0, y1: 3.6, door: true, arch: true }] });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: { ...brick, faces: { west: BRICK, top: null } },
    openings: [-56, -42].map((z) => ({ at: z, w: 2, y0: 6.5, y1: 8.6 })) });
  // The west wall faces a lane now, not the backs of houses: buttresses between its
  // windows, tie-plates in the bays, a lantern.
  for (const z of [-59.5, -52.5, -45.5, -38.5]) {
    L.box([x0 - 0.5, 0, z - 0.4], [x0, 6.2, z + 0.4], { ...BRICK, tint: 0.8 });
    L.trimBox([x0 - 0.56, 6.2, z - 0.46], [x0, 6.4, z + 0.46], { tex: 'ashlar', tile: 2, tint: 0.9 });
  }
  for (const z of [-56, -49, -42]) picture(L, 'brickPlain', { axis: 'z', at: x0 - 0.02, c: z, y0: 0.3, w: 4, h: 4, out: -1, tint: 0.85 });
  wallLantern(L, x0, 3.4, -49, -1, 0, { radius: 9 });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: { ...brick, faces: { east: BRICK, top: null } },
    openings: [{ at: -60, w: 1.6, y0: 0, y1: 3 }, { at: -44, w: 1.6, y0: walk, y1: walk + 3 }] });
  L.gable({ x0, x1, z0, z1, y0: eave, ridge, axis: 'z' }, { ...SLATE, faces: { bottom: CEILING, north: BRICK, south: BRICK } });
  // The floor, round the head of the stair down to the culvert.
  paving(L, 'basket', [x0 + t, z0 + t], [CULVERT.x0, z1 - t], 2, 0.6);
  paving(L, 'basket', [CULVERT.x1, z0 + t], [x1 - t, z1 - t], 2, 0.6);
  paving(L, 'basket', [CULVERT.x0, z0 + t], [CULVERT.x1, CULVERT.z0], 2, 0.6);
  paving(L, 'basket', [CULVERT.x0, CULVERT.z1], [CULVERT.x1, z1 - t], 2, 0.6);

  // Walkway round the walls, with the inside stair up to it.
  const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t;
  const grating = { ...PLANK, tint: 0.5, faces: { bottom: SOOT } };
  slab(L, [ix0, iz0], [ix1, iz1], walk - 0.3, walk, grating, [[ix0 + 1.6, iz0 + 1.6, ix1 - 1.6, iz1 - 1.6]]);
  stairs(L, { min: [30, iz1 - 3.2], max: [38, iz1 - 1.6], low: 0, high: walk, rises: '+x', thick: 0.3, style: { ...PLANK, tint: 0.55 }, open: ['north', 'south'], on: 0 });
  L.box([38, walk - 0.3, iz1 - 3.2], [39.6, walk, iz1 - 1.6], grating);
  // Outside stair on the east wall, up to the walkway door.
  L.box([x1, walk - 0.3, -46], [x1 + 1.6, walk, -42], grating);
  stairs(L, { min: [x1, -54], max: [x1 + 1.6, -46], low: 0, high: walk, rises: '+z', thick: 0.3, style: { ...PLANK, tint: 0.55 }, open: ['east'], on: 0 });
  // What carries them: posts under the landings' free corners, and brackets off the
  // walls under the walkway, between the furnaces and clear of the doors.
  const carry = { ...PLANK, tint: 0.4 }, deck = walk - 0.3;
  prop(L, x1 + 1.53, -42.07, 0, deck, [[0, -1], [-1, 0]], carry);
  prop(L, 39.53, iz1 - 3.13, 0, deck, [[-1, 0], [0, 1]], carry);
  for (const x of [28, 38, 49]) brace(L, [x, deck - 1.3, iz0], [x, deck, iz0 + 1.3], carry);
  for (const x of [28, 32, 36, 40, 44, 48]) brace(L, [x, deck - 1.3, iz1], [x, deck, iz1 - 1.3], carry);
  for (const z of [-58, -54, -50, -46, -42, -38]) brace(L, [ix0, deck - 1.3, z], [ix0 + 1.3, deck, z], carry);
  for (const z of [-56, -52, -48, -40]) brace(L, [ix1, deck - 1.3, z], [ix1 - 1.3, deck, z], carry);

  // Girder, furnaces, vats.
  L.box([ix0, 7, -49.3], [ix1, 7.6, -48.7], IRONWORK);
  for (const fx of [29, 41]) {
    L.box([fx, 0, iz0], [fx + 6, 6, iz0 + 4.2], { ...BRICK, tint: 0.7 });
    L.quad('furnace', [fx + 1.6, 0.6, iz0 + 4.24], [fx + 4.4, 0.6, iz0 + 4.24], [fx + 4.4, 3.4, iz0 + 4.24], [fx + 1.6, 3.4, iz0 + 4.24]);
    L.lamp(fx + 3, 2, iz0 + 5.4, 9, EMBER_LIGHT);
  }
  for (const vx of [31, 42]) L.box([vx, 0, -48], [vx + 3, 2.2, -45], { tex: 'ironGate', fit: true, tint: 0.9, faces: { top: { tex: 'furnace', fit: true } } });
  L.lamp(32.5, 3.2, -46.5, 6, EMBER_LIGHT);
  L.lamp(43.5, 3.2, -46.5, 6, EMBER_LIGHT);
  wallLantern(L, ix0, walk + 1.8, -45.5, 1, 0, { radius: 8, color: CANDLE_LIGHT });
  wallLantern(L, ix1, walk + 1.8, -52, -1, 0, { radius: 8, color: CANDLE_LIGHT });
  wallLantern(L, 35, 3.4, iz1, 0, -1, { radius: 8, color: CANDLE_LIGHT });
  // The smiths' own things: tools on the walls, anvils, a bench, water to quench in,
  // coal by the furnaces, chains from the girder.
  for (const z of [-56, -51, -40]) picture(L, 'toolRack', { axis: 'z', at: ix0 + 0.03, c: z, y0: 1.3, w: 2, h: 1, out: 1 });
  for (const z of [-56.5, -40]) picture(L, 'toolRack', { axis: 'z', at: ix1 - 0.03, c: z, y0: 1.3, w: 2, h: 1, out: -1 });
  anvil(L, 36.6, -54.5);
  anvil(L, 39.4, -52.6);
  table(L, [27.4, -44.6], [28.4, -40.4], { h: 0.9, goods: ['goodsWares'] });
  barrel(L, 37.6, -56.2, 0);
  barrel(L, 46.4, -40.2, 0);
  barrel(L, 47.2, -40.4, 0);
  const coal = { tex: 'earth', tile: 2, tint: [0.2, 0.21, 0.2] };
  L.box([35.4, 0, iz0], [38.6, 0.9, iz0 + 1.6], { ...DARK_BOARD, faces: { top: coal } });
  sacks(L, 27.6, -47.4, 0.2);
  for (const x of [33, 38, 44]) L.trimBox([x - 0.03, 4.4, -49.03], [x + 0.03, 7, -48.97], IRONWORK);
  L.trimBox([37.8, 4.1, -49.2], [38.2, 4.4, -48.8], IRONWORK);

  // What the foundry makes. A bell for the cathedral is being cast: its mould stands
  // banded on the casting floor, still warm, and the last one waits on a sledge by the
  // north door.
  octagon(L, [33.8, -52.2], 1.6, 0, 0.3, { ...BRICK, tint: 0.8 });
  octagon(L, [33.8, -52.2], 1.25, 0.3, 2.3, { tex: 'earth', tile: 2, tint: [0.72, 0.6, 0.46] });
  for (const y of [0.8, 1.5]) L.trim(octagonPlanes(33.8, -52.2, 1.3, y, y + 0.1), IRONWORK);
  L.lamp(33.8, 3.2, -52.2, 6, EMBER_LIGHT);
  const bronze = { tex: 'flat', tile: 1, tint: [0.3, 0.28, 0.18] };
  L.box([43.1, 0, -55.9], [45.5, 0.3, -53.7], DARK_BOARD);
  octagon(L, [44.3, -54.8], 0.95, 0.3, 1.9, { tex: 'bell', fit: true, faces: { top: bronze } });
  octagon(L, [44.3, -54.8], 0.4, 1.9, 2.25, bronze);
  for (const fx of [29, 41]) {
    // Each furnace has its flue, up through the roof, and its bellows.
    L.box([fx + 2.3, 6, iz0 + 0.4], [fx + 3.7, 15.6, iz0 + 1.8], { ...BRICK, tint: 0.7, faces: { top: SOOT } });
    L.trimBox([fx + 2.2, 15.3, iz0 + 0.3], [fx + 3.8, 15.5, iz0 + 1.9], { ...ASHLAR, tint: 0.7 });
    ramp(L, { min: [fx - 1.8, iz0 + 1.3], max: [fx - 0.05, iz0 + 3], low: 0.5, high: 1.4, rises: '+x', base: 0 }, { tex: 'flat', tile: 1, tint: [0.3, 0.22, 0.16] });
    L.trimBox([fx - 2.4, 1.3, iz0 + 2.1], [fx - 1.8, 1.42, iz0 + 2.2], DARK_BOARD);
  }
  // Pig iron in stacks, sand moulds laid out to be stepped over, a trough to quench in.
  const iron = { tex: 'flat', tile: 1, tint: [0.17, 0.18, 0.17] };
  L.box([47.4, 0, -46], [48.8, 0.6, -44.6], iron);
  L.box([27.2, 0, -53.2], [28.6, 0.9, -51.8], iron);
  L.box([47.6, 0, -53.6], [48.6, 0.5, -52.4], iron);
  for (const x of [36.9, 39.1]) {
    for (const z of [-46.6, -45.2]) L.box([x - 0.8, 0, z - 0.45], [x + 0.8, 0.25, z + 0.45], { ...DARK_BOARD, faces: { top: { tex: 'earth', tile: 2, tint: [0.8, 0.7, 0.5] } } });
  }
  L.box([45.6, 0, -44.2], [48.4, 0.7, -43.2], { ...ASHLAR, tint: 0.9, faces: { top: SOOT } });
  // Brick piers up the long walls, lanterns between them, stores on the walkway.
  for (const z of [-53.5, -46.5, -38]) {
    L.trimBox([ix0, 0, z - 0.35], [ix0 + 0.14, walk - 0.3, z + 0.35], { ...BRICK, tint: 0.62 });
    L.trimBox([ix1 - 0.14, 0, z - 0.35], [ix1, walk - 0.3, z + 0.35], { ...BRICK, tint: 0.62 });
  }
  wallLantern(L, ix0, 3.2, -49.4, 1, 0, { radius: 8, color: CANDLE_LIGHT });
  wallLantern(L, ix1, 3.2, -46.4, -1, 0, { radius: 8, color: CANDLE_LIGHT });
  crate(L, 27.7, -57.3, 0.9, 0.2, walk);
  barrel(L, 27.6, -37.6, walk);
  crate(L, 48.4, -37.6, 1.0, 0.3, walk);

  // The flue. It is climbed by kicks between its walls, so it keeps its size wherever the
  // plan is scaled, standing where its doorway meets the foundry's.
  const f = FLUE;
  const stack = { ...BRICK, tint: 0.75 };
  L.place(f.x0, -60, () => {
  wall(L, { axis: 'z', at: f.x0 + f.t / 2, from: f.z0, to: f.z1, y0: 0, y1: f.top, thick: f.t, style: stack,
    openings: [{ at: -60, w: 1.6, y0: 0, y1: 3 }, { at: -60, w: 1.6, y0: eave, y1: eave + 3.8 }] });
  wall(L, { axis: 'z', at: f.x1 - f.t / 2, from: f.z0, to: f.z1, y0: 0, y1: f.top, thick: f.t, style: stack });
  wall(L, { axis: 'x', at: f.z0 + f.t / 2, from: f.x0 + f.t, to: f.x1 - f.t, y0: 0, y1: f.top, thick: f.t, style: stack });
  wall(L, { axis: 'x', at: f.z1 - f.t / 2, from: f.x0 + f.t, to: f.x1 - f.t, y0: 0, y1: f.top, thick: f.t, style: stack });
  L.lamp(52, 1.2, -60, 6, EMBER_LIGHT);
  for (const y of [8, 15, 21]) wallLantern(L, 52, y, f.z1 - f.t, 0, -1, { radius: 6, color: EMBER_LIGHT });
  });
}

function yard(L, rng) {
  // Coal heaps to run up and jump from.
  const coal = { tex: 'earth', tile: 2, tint: [0.2, 0.21, 0.2] };
  ramp(L, { min: [28.5, -33.4], max: [36.5, -31], low: 0, high: 1.8, rises: '+z', base: -1 }, coal);
  ramp(L, { min: [28.5, -31], max: [36.5, -28.6], low: 0, high: 1.8, rises: '-z', base: -1 }, coal);
  ramp(L, { min: [43, -22], max: [47, -17], low: 0, high: 2, rises: '+x', base: -1 }, coal);
  ramp(L, { min: [47, -22], max: [51, -17], low: 0, high: 2, rises: '-x', base: -1 }, coal);
  // Each heap is kept in by boards across its ends, a little above the coal: a bunker.
  const boards = { ...PLANK, tint: 0.45 };
  for (const x of [28.35, 36.5]) {
    ramp(L, { min: [x, -33.4], max: [x + 0.15, -31], low: 0.25, high: 2.05, rises: '+z', base: -1 }, boards);
    ramp(L, { min: [x, -31], max: [x + 0.15, -28.6], low: 0.25, high: 2.05, rises: '-z', base: -1 }, boards);
    for (const [z, h] of [[-33.4, 0.5], [-31, 2.25], [-28.6, 0.5]]) L.trimBox([x - 0.04, 0, z - 0.07], [x + 0.19, h, z + 0.07], DARK_BOARD);
  }
  for (const z of [-22.15, -17]) {
    ramp(L, { min: [43, z], max: [47, z + 0.15], low: 0.25, high: 2.25, rises: '+x', base: -1 }, boards);
    ramp(L, { min: [47, z], max: [51, z + 0.15], low: 0.25, high: 2.25, rises: '-x', base: -1 }, boards);
    for (const [x, h] of [[43, 0.5], [47, 2.45], [51, 0.5]]) L.trimBox([x - 0.07, 0, z - 0.04], [x + 0.07, h, z + 0.19], DARK_BOARD);
  }
  cart(L, 31.5, -20.5, 0.9, 'sacks');
  cart(L, 53.4, -30.6, -0.4, 'barrels');
  barrel(L, 28, -13.8, 0);
  barrel(L, 40.4, -21, 0);
  barrel(L, 41.2, -20.6, 0);
  sacks(L, 37.7, -32.4, 0.5);
  clothesline(L, [16.5, -8], 'x', 6.4);
  // Crates stepping up to the store's roof.
  crate(L, 44, -14, 1.0, 0);
  // Stacks of crates, each stack one thing to the sword, in the outlines the climb uses.
  const stack = ([x0, z0], [x1, z1], h, [nx, ny, nz]) => L.breakable('wood', () => {
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        for (let k = 0; k < ny; k++) {
          L.box([x0 + ((x1 - x0) * i) / nx, (h * k) / ny, z0 + ((z1 - z0) * j) / nz],
            [x0 + ((x1 - x0) * (i + 1)) / nx, (h * (k + 1)) / ny, z0 + ((z1 - z0) * (j + 1)) / nz], { tex: 'crate', fit: true });
        }
      }
    }
  });
  stack([45, -15], [47, -13], 2, [2, 2, 2]);
  stack([47, -15.6], [50, -13], 3.2, [3, 3, 3]);
  // Baulks of timber on bearers, three courses, each set a little off the one below.
  for (const z of [-18.7, -17, -15.3]) L.box([27, 0, z - 0.12], [29.4, 0.18, z + 0.12], DARK_BOARD);
  for (const [k, off] of [[0, 0], [1, 0.08], [2, 0]]) {
    L.box([27 + off, 0.18 + k * 0.407, -19], [29.32 + off, 0.18 + (k + 1) * 0.407, -15], { ...PLANK, tint: 0.6 - k * 0.05, faces: { north: DARK_BOARD, south: DARK_BOARD } });
  }
  brazier(L, 39, -20);
  lampPost(L, 27.5, -34);
  lampPost(L, 50.5, -34);

  // Houses along Back Lane and the east wall, and the first store.
  houses(L, rng, [
    // (the two on Back Lane have the foundry against their backs)
    [...BACK_HOUSE, 3, 'brick', 'x'],
    [20, -13, 33, -1, 2, 'brick', 'x'],
    // wall row: their backs are against the city wall. Their fronts are left flat: the
    // quay under them is a narrow way, run along and kicked up as it is.
    [69.3, -22, 76, -10, 3, 'brick', 'flat', { bare: ['east'], ledge: false }], [69, -34, 76, -22, 2, 'plaster', 'x', { bare: ['east'], jetty: ['west'] }],
    [69, -46, 76, -34, 3, 'stone', 'flat', { bare: ['east'], ledge: false }], [69, -58, 76, -46, 2, 'brick', 'z', { bare: ['east'], ledge: false }],
    [68.7, -70, 76, -58, 3, 'brick', 'flat', { bare: ['east'], ledge: false }], [69, -82, 76, -70, 4, 'stone', 'flat', { bare: ['east'], ledge: false }],
    [69.35, -92, 76, -82, 3, 'brick', 'flat', { bare: ['east'], ledge: false }],
  ]);
  scaffold(L, { axis: 'z', at: 69, from: -81.4, out: -1, stages: [4.4, 8.4, 12.4], depth: 1.4 });
  oriel(L, { axis: 'z', at: 69, c: -36.5, out: -1 });
  paving(L, 'slab', [16.1, -19], [16.9, 4], 3, 0.6, 0.024);
  paving(L, 'slab', [14, 1.1], [76, 1.9], 3, 0.6, 0.024);
  // The lane north of the foundry, where the foundry now stands.
  L.native(() => paving(L, 'slab', [32.4, -79.4], [canalFrame.x(56) - 0.8, -78.6], 3, 0.6, 0.024));
  shed(L, [33, -8], [35.5, -4]);
  shed(L, [67.4, -54], [69, -50]);
  shed(L, [17.6, -12], [20, -8]);
  lampPost(L, 16.5, 0);
  lampPost(L, 14.05, -42.8);
  lampPost(L, 54, -8);
  lampPost(L, 67.5, -49.4);
  lampPost(L, 40, 4.55);
  wallLantern(L, 37, 3.2, -8, -1, 0);
  L.native(() => yardWorks(L));
}

// What a bell foundry keeps in its yard, set out in the city's own metres: the foundry's
// south wall is at z -50, its doors from x 49 to 52.2. The middle of the yard is left to
// the carts.
function yardWorks(L) {
  const iron = { tex: 'flat', tile: 1, tint: [0.17, 0.18, 0.17] };
  const bronze = { tex: 'flat', tile: 1, tint: [0.3, 0.28, 0.18] };
  // West of the doors: pig iron as it was carted in, and the trough.
  L.box([40.2, 0, -49.95], [41.8, 0.6, -49], iron);
  L.box([42.2, 0, -49.95], [43.6, 0.9, -49], iron);
  L.box([42.4, 0.9, -49.85], [43.4, 1.15, -49.1], iron);
  L.box([44.4, 0, -49.95], [47.4, 0.7, -48.95], { ...ASHLAR, tint: 0.9, faces: { top: SOOT } });
  // East of them: a bell cast, cleaned and waiting on its sledge for the cart, and the
  // split wood the furnaces are lit with.
  L.box([54.2, 0, -48.7], [56.8, 0.3, -46.3], DARK_BOARD);
  octagon(L, [55.5, -47.5], 1.05, 0.3, 2.05, { tex: 'bell', fit: true, faces: { top: bronze } });
  octagon(L, [55.5, -47.5], 0.42, 2.05, 2.4, bronze);
  L.breakable('wood', () => {
    for (const x of [57.6, 61.6]) L.trimBox([x - 0.07, 0, -49.9], [x + 0.07, 1.6, -49.76], DARK_BOARD);
    L.box([57.67, 0, -49.95], [61.53, 1.3, -49.1], { ...PLANK, tint: 0.42, faces: { top: { ...PLANK, tint: 0.5 } } });
  });
  // The drain: from the doors to the middle of the yard, and along it to the canal.
  paving(L, 'slab', [50.2, -49.9], [51, -36.9], 3, 0.6, 0.024);
  paving(L, 'slab', [50.2, -36.9], [73.7, -36.1], 3, 0.6, 0.024);
  // Slag, tipped against what is left of the old wall.
  L.pyramid([66, -54.4], 2, 0, 1.2, { tex: 'earth', tile: 2, tint: [0.32, 0.29, 0.27] });
  // Landed at the crane and not yet carried in.
  barrel(L, 70.5, -19.8, 0);
  barrel(L, 71.3, -20.1, 0);
  barrel(L, 70.9, -19.9, 0.95);
  crate(L, 69.6, -15.4, 1.0, 0.3);
  sacks(L, 70.9, -14.6, 1.1);
  // A trough for the cart horses, inside the gate.
  L.box([23, 0, -41.6], [25.6, 0.6, -40.7], { ...ASHLAR, tint: 0.95, faces: { top: SOOT } });

  // The yard's wall on Back Lane: low enough to vault at a run, with a cart gate whose
  // leaves are long gone. The yard is still left and gained anywhere.
  const yardWall = { ...BRICK, tint: 0.78, faces: { top: { ...ASHLAR, tint: 1.04 } } };
  for (const [za, zb] of [[-50, -39.9], [-33.1, -32]]) {
    L.box([20.75, 0, za], [21.25, 1.2, zb], yardWall);
    for (const x of [20.71, 21.25]) L.trimBox([x, 1.08, za], [x + 0.04, 1.2, zb], { ...ASHLAR, tint: 0.98 });
  }
  for (const z of [-39.55, -33.45]) {
    L.box([20.65, 0, z - 0.35], [21.35, 2.6, z + 0.35], { ...ASHLAR, tint: 0.92 });
    L.trimBox([20.6, 2.45, z - 0.4], [21.4, 2.6, z + 0.4], { ...ASHLAR, tint: 1.05 });
    L.pyramid([21, z], 0.4, 2.6, 0.4, { ...ASHLAR, tint: 1 });
    L.trimBox([21.35, 1.7, z - 0.05], [21.45, 1.85, z + 0.05], IRONWORK);
  }
}

// A store that can be entered: a loft over half of it, a hoist door in the gable.
function store(L) {
  const { x0, x1, z0, z1, eave, t } = STORE;
  const brick = { ...BRICK, tint: 0.8, faces: { top: null } };
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: { ...brick, faces: { north: BRICK, top: null } },
    openings: [{ at: 40.2, w: 1.2, y0: 0, y1: 3, door: true }, { at: 41.4, w: 1.2, y0: 0, y1: 3, door: true }, { at: 48.5, w: 1.6, y0: 3, y1: 5.2 }] });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: { ...brick, faces: { south: BRICK, top: null } },
    openings: [{ at: 48, w: 2, y0: 0, y1: 2.6, door: true }, { at: 41, w: 1.4, y0: 1.2, y1: 2.8 }] });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: { ...brick, faces: { west: BRICK, top: null } } });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: { ...brick, faces: { east: BRICK, top: null } },
    openings: [{ at: -7, w: 1.4, y0: 3.7, y1: 5.3 }] });
  // The roof stands on the inside of the walls: the wall's own top is a flat stone gutter
  // at each eave, with nothing hanging over the wall below. It is the edge to pull up
  // onto, and it looks like one.
  L.gable({ x0, x1, z0: z0 + t, z1: z1 - t, y0: eave, ridge: eave + 3.9 * (1 - (2 * t) / (z1 - z0)), axis: 'x' }, { ...SLATE, faces: { bottom: CEILING, east: BRICK, west: BRICK } });
  for (const [za, zb] of [[z0, z0 + t], [z1 - t, z1]]) L.box([x0, eave - 0.02, za], [x1, eave, zb], { ...ASHLAR, tint: 0.95, faces: { bottom: null } });
  for (const [za, zb] of [[z0 - 0.05, z0], [z1, z1 + 0.05]]) L.trimBox([x0, eave - 0.3, za], [x1, eave, zb], { ...ASHLAR, tint: 1.08 });
  paving(L, 'plank', [x0 + t, z0 + t], [x1 - t, z1 - t], 2, 0.55);
  // Outside, as a brick store is built: a plinth, piers, and an iron plate where each
  // tie beam comes through the wall. All of it clear of the doors and windows.
  const pier = { ...BRICK, tint: 0.64 }, plinth = { ...BRICK, tint: 0.58 };
  for (const z of [z0 + 0.3, -9.1, -4.9, z1 - 0.3]) {
    L.trimBox([x0 - 0.1, 0, z - 0.3], [x0, eave, z + 0.3], pier);
    L.trimBox([x1, 0, z - 0.3], [x1 + 0.1, eave, z + 0.3], pier);
  }
  for (const x of [x0 + 0.3, 43.3, 46, x1 - 0.3]) L.trimBox([x - 0.3, 0, z0 - 0.1], [x + 0.3, eave, z0], pier);
  for (const x of [x0 + 0.3, 43.3, 45.8, x1 - 0.3]) L.trimBox([x - 0.3, 0, z1], [x + 0.3, eave, z1 + 0.1], pier);
  L.trimBox([x0 - 0.05, 0, z0 + 0.6], [x0, 0.5, z1 - 0.6], plinth);
  L.trimBox([x1, 0, z0 + 0.6], [x1 + 0.05, 0.5, z1 - 0.6], plinth);
  for (const [xa, xb] of [[x0 + 0.6, 39.5], [42.1, x1 - 0.6]]) L.trimBox([xa, 0, z0 - 0.05], [xb, 0.5, z0], plinth);
  for (const [xa, xb] of [[x0 + 0.6, 46.9], [49.1, x1 - 0.6]]) L.trimBox([xa, 0, z1], [xb, 0.5, z1 + 0.05], plinth);
  for (const x of [41, 47.5]) {
    L.trimBox([x - 0.2, eave - 0.4, z0 - 0.04], [x + 0.2, eave, z0], IRONWORK);
    L.trimBox([x - 0.2, eave - 0.4, z1], [x + 0.2, eave, z1 + 0.04], IRONWORK);
  }
  L.box([44.5, 2.7, z0 + t], [x1 - t, 3, z1 - t], { ...PLANK, tint: 0.7, faces: { bottom: SOOT } });
  stairs(L, { min: [39.5, z1 - t - 1.3], max: [44.5, z1 - t], low: 0, high: 3, rises: '+x', thick: 0.25, style: { ...PLANK, tint: 0.55 }, open: ['north'], on: 0 });
  crate(L, 38.6, -10.5, 1.0, 0.2);
  for (const x of [37.95, 38.7]) barrel(L, x, -2.1, 0);
  barrel(L, 38.3, -2.2, 0.95);
  sacks(L, 43.2, -11.6, 0.1);
  sacks(L, 49.9, -9.4, 1.3);
  sacks(L, 46.6, -3, 0.4, 3);
  barrel(L, 50.6, -11.6, 3);
  L.trimBox([41.97, 2.2, -4.03], [42.03, 6, -3.97], ROPE);
  L.trimBox([41.8, 1.8, -4.2], [42.2, 2.2, -3.8], IRONWORK);
  crate(L, 46, -11.4, 1.0, 0.4, 3);
  L.breakable('wood', () => L.box([49.4, 3, -5], [51.2, 4.2, -2.4], { tex: 'crate', fit: true }));
  // Tie beams under the roof and posts under the loft; shelving down the walls; a
  // table to weigh things at; more of everything the store holds.
  const timber = { ...PLANK, tint: 0.5 };
  for (const x of [41, 47.5]) L.box([x - 0.15, eave - 0.35, z0 + t], [x + 0.15, eave - 0.05, z1 - t], timber);
  for (const z of [z0 + t + 0.3, -7, z1 - t - 1.7]) L.box([44.5, 0, z - 0.12], [44.74, 2.7, z + 0.12], timber);
  bookcase(L, { axis: 'z', at: x0 + t, from: -9.6, to: -4.2, out: 1, h: 2.4, tex: 'stores' });
  bookcase(L, { axis: 'z', at: x1 - t, from: -11.2, to: -6, out: -1, h: 2.3, tex: 'stores' });
  bookcase(L, { axis: 'x', at: z0 + t, from: 44.8, to: 47.4, out: 1, y: 3, h: 2, tex: 'stores' });
  table(L, [41.4, -9.6], [43.6, -8.6], { goods: ['goodsWares', 'goodsFood'] });
  picture(L, 'toolRack', { axis: 'x', at: z0 + t + 0.03, c: 38.6, y0: 1.4, w: 1.8, h: 0.9, out: 1 });
  sacks(L, 45.4, -11.7, 0);
  sacks(L, 46.7, -11.7, 0.1);
  sacks(L, 46.65, -11.72, 0.05, 0.68);
  barrel(L, 38.3, -11.9, 0);
  barrel(L, 39.1, -11.9, 0);
  crate(L, 45.6, -5.2, 1.0, 0.5, 3);
  crate(L, 45.6, -5.2, 0.7, 0.2, 4);
  // Two lamps, each hung from a tie beam.
  for (const [x, y, radius] of [[47.5, 4.8, 8], [41, 4.4, 9]]) {
    L.lamp(x, y, -7, radius, CANDLE_LIGHT);
    L.trimBox([x - 0.14, y - 0.2, -7.14], [x + 0.14, y + 0.2, -6.86], { tex: 'lampGlass', fit: true });
    L.trimBox([x - 0.03, y + 0.2, -7.03], [x + 0.03, eave - 0.35, -6.97], IRONWORK);
    L.halo(x, y, -7, radius * 0.2, [1.0, 0.95, 0.75]);
  }
}

// The churchyard. It lies along the cathedral's east side, from the north lane down
// past the chapel, with an arm running on south beside the cathedral lane. It is as
// full as a churchyard is: rows of headstones a stride apart, a chest tomb here and
// there, and paths between the gates and the chapel. The rows run east and west, so
// there is a clear run along each and a stone to go over every few metres across them.
const CHURCHYARD = { x0: east.x(19) + 0.5, x1: east.x(56) - 0.5, north: east.z(-104) + 0.8, south: -82, arm: { x1: 32, south: -70 } };
function graveyard(L, rng) {
  const { x0, x1, north, south, arm } = CHURCHYARD;
  const chapel = grown(east, [CHAPEL.x0, 0, CHAPEL.z0], [CHAPEL.x1, 0, CHAPEL.z1]);
  const door = east.x(41), lane = east.z(-77);
  paving(L, 'grass', [x0, north], [x1, south], 2, GRASS);
  paving(L, 'grass', [x0, south], [arm.x1, arm.south], 2, GRASS);
  // Paths: from the cathedral lane to the chapel, from the south gate to its door, and
  // up the arm from the gate at its foot.
  // The path goes on round the chapel to its door, and out by the east gate.
  const by = chapel.max[2] + 0.4, wide = 2.2;
  const paths = [[x0, lane - 2, chapel.min[0] - 0.2, lane + 2], [door - 1.25, chapel.max[2] + 0.2, door + 1.25, south], [25.3, lane + 2, 27.7, arm.south],
    [chapel.min[0] - 0.2 - wide, lane + 2, chapel.min[0] - 0.2, by + wide], [chapel.min[0] - 0.2, by, door - 1.25, by + wide],
    [door + 1.25, by, chapel.max[0] + 0.2 + wide, by + wide], [chapel.max[0] + 0.2, lane + 1.5, chapel.max[0] + 0.2 + wide, by],
    [chapel.max[0] + 0.2, lane - 1.5, x1, lane + 1.5]];
  for (const [a, c, b, d] of paths) paving(L, 'slab', [a, c], [b, d], 3, 0.7, 0.03);
  // A low wall with railings on the sides that face the lanes, with gates at the paths.
  const stone = { ...ASHLAR, tint: 0.9 };
  const along = (z, xa, xb) => {
    L.box([xa, 0, z - 0.4], [xb, 1.2, z], stone);
    railings(L, { axis: 'x', at: z - 0.2, from: xa, to: xb, y: 1.2, h: 1 });
  };
  const down = (x, za, zb) => {
    L.box([x, 0, za], [x + 0.4, 1.2, zb], stone);
    railings(L, { axis: 'z', at: x + 0.2, from: za, to: zb, y: 1.2, h: 1 });
  };
  along(south, arm.x1 + 0.4, door - 1.6);
  along(south, door + 1.6, x1);
  along(arm.south, x0, 25);
  along(arm.south, 28, arm.x1 + 0.4);
  down(arm.x1, south, arm.south - 0.4);
  down(x1, north, lane - 3);
  down(x1, lane + 3, south - 0.4);
  // Two tomb houses, a mound, trees, lamps.
  const houses = [[29.5, north + 9], [x1 - 7, north + 16]];
  for (const [x, z] of houses) {
    L.box([x - 2.2, 0, z - 3], [x + 2.2, 3.4, z + 3], { ...ASHLAR, tint: 0.9 });
    L.pyramid([x, z], 2.2, 3.4, 1.6, SLATE);
    L.quad('niche', [x - 0.65, 0, z + 3.03], [x + 0.65, 0, z + 3.03], [x + 0.65, 2.6, z + 3.03], [x - 0.65, 2.6, z + 3.03]);
  }
  const turf = { tex: 'grass', tile: 2, tint: GRASS };
  const mound = grown(east, [22, 0, -92], [36, 0, -86]);
  draw(L, east, () => {
    ramp(L, { min: [22, -92], max: [29, -86], low: 0, high: 2.2, rises: '+x', base: -1 }, turf);
    ramp(L, { min: [29, -92], max: [36, -86], low: 0, high: 2.2, rises: '-x', base: -1 }, turf);
  });
  const trees = [[24.5, -96, 7], [60, -112, 8], [38, north + 6, 6.5], [x1 - 4, -91, 7.5], [23.6, -76.5, 7], [45, -88, 6.5]];
  for (const [x, z, h] of trees) deadTree(L, x, z, h);
  const lamps = [[x0 + 1.2, lane - 2.8], [door + 2.2, south - 1.6], [arm.x1 - 1.4, arm.south - 1.6], [x1 - 1.6, lane + 4]];
  for (const [x, z] of lamps) lampPost(L, x, z);

  // The graves. Nothing is dug where something already stands, or across a path.
  const within = (x, z, [a, c, b, d], by) => x > a - by && x < b + by && z > c - by && z < d + by;
  const taken = (x, z) => within(x, z, [chapel.min[0], chapel.min[2], chapel.max[0], chapel.max[2]], 3.4)
    || within(x, z, [mound.min[0], mound.min[2], mound.max[0], mound.max[2]], 0.8)
    || paths.some((p) => within(x, z, p, 1))
    || houses.some(([hx, hz]) => within(x, z, [hx - 2.2, hz - 3, hx + 2.2, hz + 3], 1.4))
    || trees.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 1.5) || lamps.some(([lx, lz]) => Math.hypot(x - lx, z - lz) < 1.2);
  const plots = [[x0 + 1.4, north + 1.8, x1 - 1.4, south - 3], [x0 + 1.4, south - 0.6, arm.x1 - 1.4, arm.south - 3]];
  for (const [ax, az, bx, bz] of plots) {
    for (let z = az, row = 0; z < bz; z += 3.1, row++) {
      for (let x = ax + (row % 2) * 0.8; x < bx; x += 1.7) {
        const gx = x + (rng() - 0.5) * 0.5, gz = z + (rng() - 0.5) * 0.4, roll = rng(), size = rng(), old = rng() < 0.5;
        if (roll < 0.14 || taken(gx, gz) || taken(gx, gz + 2.2)) continue;
        if (roll > 0.91) {
          // A chest tomb: low enough to step over, or high enough to vault, nothing between.
          const h = 0.3 + Math.floor(size * 3) * 0.45;
          L.box([gx - 0.5, 0, gz + 0.1], [gx + 0.5, h, gz + 2.3], { ...ASHLAR, tint: 0.85 + size * 0.2, faces: { top: null } });
          lay(L, h > 1 ? 'effigy' : 'ledger', [gx - 0.5, gz + 0.1], [gx + 0.5, gz + 2.3], h, '-z', 0.95);
        } else {
          headstone(L, gx, gz, 0.85 + size * 0.5, old);
        }
      }
    }
  }
}

// The burial chapel: one room, beams under the roof, windows to vault through.
function chapel(L) {
  const { x0, x1, z0, z1, eave, t } = CHAPEL;
  const stone = { ...ASHLAR, tint: 0.85, faces: { top: null } };
  const lancet = (zs) => zs.map((z) => ({ at: z, w: 1.3, y0: 1.2, y1: 3.8, arch: true }));
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: { ...stone, faces: { south: ASHLAR, top: null } },
    openings: [{ at: 41, w: 2, y0: 0, y1: 3.6, door: true, arch: true }] });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: 0, y1: eave, thick: t, style: { ...stone, faces: { north: ASHLAR, top: null } } });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: { ...stone, faces: { west: ASHLAR, top: null } }, openings: lancet([-81, -75]) });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0 + t, to: z1 - t, y0: 0, y1: eave, thick: t, style: { ...stone, faces: { east: ASHLAR, top: null } }, openings: lancet([-81, -75]) });
  L.gable({ x0, x1, z0, z1, y0: eave, ridge: eave + 3.25, axis: 'z' }, { ...SLATE, faces: { bottom: CEILING, north: ASHLAR, south: ASHLAR } });
  // A bellcote on the gable over the door, its bell in the opening; a cross on the other.
  const ridge = eave + 3.25, bronze = { tex: 'flat', tile: 1, tint: [0.3, 0.28, 0.18] };
  // (It stands a little proud of the gable, so that its face and the gable's are not one plane.)
  L.box([40.55, ridge - 0.6, z1 - 0.7], [41.45, ridge + 1.5, z1 + 0.04], { ...ASHLAR, tint: 0.95 });
  L.pyramid([41, z1 - 0.33], 0.45, ridge + 1.5, 0.75, SLATE);
  L.trimBox([40.8, ridge + 0.3, z1 + 0.04], [41.2, ridge + 1.1, z1 + 0.06], SOOT);
  L.trimBox([40.9, ridge + 0.5, z1 + 0.06], [41.1, ridge + 0.85, z1 + 0.1], bronze);
  L.trimBox([40.94, ridge, z0 + 0.1], [41.06, ridge + 1.3, z0 + 0.22], { ...ASHLAR, tint: 1.05 });
  L.trimBox([40.7, ridge + 0.75, z0 + 0.1], [41.3, ridge + 0.87, z0 + 0.22], { ...ASHLAR, tint: 1.05 });
  // The stair along the north wall goes down to the tunnel from the crypt (crypt.js).
  paving(L, 'slab', [x0 + t, -81.5], [x1 - t, z1 - t], 3, 0.6, 0.035);
  paving(L, 'slab', [x0 + t, z0 + t], [38, -81.5], 3, 0.6, 0.035);
  paving(L, 'slab', [38 + 6 / GROWTH, z0 + t], [x1 - t, -81.5], 3, 0.6, 0.035);
  for (const z of [-80.5, -76]) L.box([x0 + t, 4, z - 0.25], [x1 - t, 4.5, z + 0.25], { ...PLANK, tint: 0.55 });
  for (const z of [-76.4, -74.6]) {
    pew(L, x0 + 1.4, x0 + 4, z);
    pew(L, x1 - 4, x1 - 1.4, z);
  }
  altar(L, [40, -80.6], [42, -79.7], 1.1);
  picture(L, 'ledger', { axis: 'z', at: x0 + t + 0.03, c: -78, y0: 0.6, w: 1, h: 2, out: 1 });
  picture(L, 'ledger', { axis: 'z', at: x1 - t - 0.03, c: -78, y0: 0.6, w: 1, h: 2, out: -1 });
  banner(L, { axis: 'x', at: z1 - t, c: 38.4, top: 4.4, w: 0.8, out: -1 });
  banner(L, { axis: 'x', at: z1 - t, c: 43.6, top: 4.4, w: 0.8, out: -1 });
  L.quad('glassRed', [40.2, 2, z0 + t + 0.04], [41.8, 2, z0 + t + 0.04], [41.8, 5.4, z0 + t + 0.04], [40.2, 5.4, z0 + t + 0.04]);
  candles(L, 38.6, -80.2, 0, 7);
  candles(L, 43.4, -80.2, 0, 7);
  // A knight's tomb against the west wall, between its windows: the step up to the
  // chapel roof, taken at a run.
  L.place(x0, -78, () => {
    L.box([x0 - 2.8, 0, -78.5], [x0 - 0.6, 1.2, -77.5], { ...ASHLAR, tint: 0.98, faces: { top: null } });
    lay(L, 'effigy', [x0 - 2.8, -78.5], [x0 - 0.6, -77.5], 1.2, '-x', 0.95);
  });
}

export function buildEast(L, rng) {
  draw(L, canalFrame, () => canal(L));
  draw(L, foundryFrame, () => foundry(L));
  draw(L, east, () => {
    yard(L, rng);
    store(L);
    chapel(L);
  });
  graveyard(L, rng);
}

// The flue keeps its size (see foundry()): its place in the world is its plan moved whole.
export const FLUE_AT = [foundryFrame.ox, foundryFrame.oz];
export const FLUE_PLAN = [FLUE.x0, FLUE.z0, FLUE.x1, FLUE.z1];
export const EAST_ZONES = [
  { ...grown(foundryFrame, [FOUNDRY.x0, -8, FOUNDRY.z0], [FOUNDRY.x1, FOUNDRY.eave, FOUNDRY.z1]), name: 'forge' },
  { min: [FLUE.x0 + FLUE_AT[0], -8, FLUE.z0 + FLUE_AT[1]], max: [FLUE.x1 + FLUE_AT[0], FLUE.top, FLUE.z1 + FLUE_AT[1]], name: 'forge' },
  { ...grown(east, [STORE.x0, -8, STORE.z0], [STORE.x1, STORE.eave, STORE.z1]), name: 'hall' },
  { ...grown(east, [CHAPEL.x0, -8, CHAPEL.z0], [CHAPEL.x1, CHAPEL.eave, CHAPEL.z1]), name: 'hall' },
];
export const CANAL_BED = { x0: canalFrame.x(CANAL.x0), x1: canalFrame.x(CANAL.x1), z0: canalFrame.z(CANAL.z0), z1: canalFrame.z(CANAL.z1) };
