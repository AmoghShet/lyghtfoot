import { turnedBoxPlanes } from '../brush.js';
import { span, wall, carve, wallLantern, ASHLAR, BRICK, SLATE, PLANK, IRONWORK, SOOT, BLACK, EMBER_LIGHT, lampPost, brazier, crate } from './kit.js';
import { PORTER, PORTER_LINING } from './porter.js';
import { front } from './houses.js';
import { mulberry32 } from '../rng.js';

// The first slice, now the middle of the city (metres; the player starts facing -Z):
//   timber street  x -3.5..3.5   z 8..30    houses back to x = +/-9
//   gatehouse      z 4..8, opening x -2..2, walkable top at y 11
//   plaza          x -8..8       z -48..4   blocks back to x = +/-14
//   alley          x 8..22       z -28..-24   facing walls 4 m apart, bridge near the mouth
// Passages run through the plaza blocks to the quarters east and west of it.
//
// Heights the routes are built on:
//   3.2  timber storey, shed roofs     reachable by a jump and a pull-up
//   4.8  scaffold towers               from a crate stack or the carriage roof
//   8.0  plaza ledge (LEDGE_Y)         from a scaffold
//   11   gatehouse top                 from the ledge or the timber roofs
//   12-17 plaza roofs                  from the gatehouse, or up the alley by wall kicks
export const STREET_X = 3.5;
export const HOUSE_BACK = 9;
export const PLAZA_X = 8;
export const BLOCK_BACK = 14;
export const BAY = 4;
const FLOOR_H = 3.2;
const JETTY = 0.45;
export const LEDGE_Y = 8;
export const GATE_TOP = 11;
// The player pulls up onto a top by running into the wall beneath it, so every link in a
// route is a flush wall: nothing on a route asks them to grab an overhang from below.
export const LIP = 0.6;
export const CATHEDRAL_Z = -48;
export const ALLEY_END = 22;
const PASSAGE_H = 5;


function timberHouse(L, rng, side, zA, zB, floors) {
  const len = zA - zB;
  const bays = Math.round(len / FLOOR_H);
  const bayW = len / bays;
  const street = side < 0 ? 'east' : 'west';
  for (let f = 0; f < floors; f++) {
    const [x0, x1] = span(side * (STREET_X - JETTY * f), side * HOUSE_BACK);
    for (let i = 0; i < bays; i++) {
      const z1 = zA - i * bayW;
      const roll = rng();
      const front = f === 0
        ? (roll < 0.55 ? 'timberWindow' : roll < 0.8 ? 'timberBrace' : 'timberPlain')
        : (roll < 0.5 ? 'timberWindow' : roll < 0.8 ? 'timberBrace' : 'timberPlain');
      L.box([x0, f * FLOOR_H, z1 - bayW], [x1, (f + 1) * FLOOR_H, z1], {
        tex: 'timber', tile: FLOOR_H, tint: 0.85,
        faces: { [street]: { tex: front, fit: true, tint: f === 0 ? 0.86 : 1 }, bottom: SOOT, top: null },
      });
    }
  }
  const top = floors * FLOOR_H;
  const [x0, x1] = span(side * (STREET_X - JETTY * (floors - 1)), side * HOUSE_BACK);
  L.gable({ x0, x1, z0: zB, z1: zA, y0: top, ridge: top + len * 0.35, axis: 'x' }, {
    ...SLATE, faces: { [street]: { tex: 'timberBrace', fit: true, tint: 0.92 }, bottom: SOOT },
  });
}

// A way through a block is built as one: three arches carry the floor above, their
// haunches coming down the side walls to above the head of anyone running along them,
// with joists between; a walled-up doorway in one wall, a slit in the other, a lantern.
// Nothing stands on its floor.
function passage(L, x0, x1, z0, z1) {
  L.ways.push({ from: [x0 - 3.5, (z0 + z1) / 2], to: [x1 + 3.5, (z0 + z1) / 2] });
  const SPRING = 4.1, REACH = 1.1, slope = (PASSAGE_H - SPRING) / REACH, len = Math.hypot(1, slope);
  const mid = (x0 + x1) / 2, stone = { ...ASHLAR, tint: 0.9 }, joist = { ...PLANK, tint: 0.42 };
  const ribs = [[x0, x0 + 0.5], [mid - 0.25, mid + 0.25], [x1 - 0.5, x1]];
  for (const [xa, xb] of ribs) {
    for (const [at, inward] of [[z0, 1], [z1, -1]]) {
      const n = [0, -1 / len, (inward * slope) / len];
      L.solid([{ n, d: n[1] * SPRING + n[2] * at }, { n: [0, 1, 0], d: PASSAGE_H }, { n: [1, 0, 0], d: xb }, { n: [-1, 0, 0], d: -xa },
        { n: [0, 0, -inward], d: -inward * at }], stone);
      // The impost the arch springs from, and the pier under it: drawn only, a hand's width proud.
      L.trimBox([xa, SPRING - 0.2, Math.min(at, at + inward * 0.14)], [xb, SPRING, Math.max(at, at + inward * 0.14)], { ...ASHLAR, tint: 1.08 });
      L.trimBox([xa + 0.06, 0, Math.min(at, at + inward * 0.07)], [xb - 0.06, SPRING - 0.2, Math.max(at, at + inward * 0.07)], stone);
    }
  }
  for (const [from, to] of [[ribs[0][1], ribs[1][0]], [ribs[1][1], ribs[2][0]]]) {
    for (let i = 1; i <= 2; i++) {
      const x = from + ((to - from) * i) / 3;
      L.box([x - 0.1, PASSAGE_H - 0.22, z0], [x + 0.1, PASSAGE_H, z1], joist);
    }
  }
  // The middle two metres of a bay's picture, between two arches.
  const panel = (tex, at, out, c) => L.quad(tex, [c - out, 0, at], [c + out, 0, at], [c + out, 4, at], [c - out, 4, at], [0.25, 0, 0.75, 1], 0.7);
  panel('stoneBricked', z0 + 0.02, 1, (ribs[0][1] + ribs[1][0]) / 2);
  panel('stoneSlitG', z1 - 0.02, -1, (ribs[1][1] + ribs[2][0]) / 2);
  wallLantern(L, (ribs[1][1] + ribs[2][0]) / 2, 3, z0, 0, 1, { radius: 6 });
}

// A run of 4 m bays along one side of the plaza; bay k spans z = 4-4k down to 4-4(k+1).
// Below the ledge the wall is broken up by buttresses; above it the wall is flat.
// `passages` lists bays that are open at street level, right through the block.
function gothicBlock(L, side, k0, k1, height, { glass = [], passages = [], alley } = {}) {
  const X = side * PLAZA_X;
  const [x0, x1] = span(X, side * BLOCK_BACK);
  const street = side < 0 ? 'east' : 'west';
  const zTop = 4 - BAY * k0, zEnd = 4 - BAY * (k1 + 1);
  const alleyFace = alley ? { [alley]: BRICK } : {};

  for (let k = k0; k <= k1; k++) {
    const z1 = 4 - BAY * k, z0 = z1 - BAY;
    const onAlley = (alley === 'north' && k === k1) || (alley === 'south' && k === k0);
    if (passages.includes(k)) {
      L.box([x0, PASSAGE_H, z0], [x1, LEDGE_Y, z1], { ...ASHLAR, faces: { top: null, bottom: SOOT } });
      passage(L, x0, x1, z0, z1);
    } else {
      L.box([x0, 0, z0], [x1, LEDGE_Y, z1], {
        ...ASHLAR,
        faces: { [street]: { tex: 'gothicWindow', fit: true }, top: null, ...(onAlley ? alleyFace : {}) },
      });
    }
    if (glass.includes(k)) {
      const xg = X - side * 0.05, zc = z0 + BAY / 2;
      L.quad('glassRed', [xg, 9.2, zc + 0.7], [xg, 9.2, zc - 0.7], [xg, 12, zc - 0.7], [xg, 12, zc + 0.7]);
    }
  }
  L.box([x0, LEDGE_Y, zEnd], [x1, height, zTop], { ...ASHLAR, faces: { top: SLATE, bottom: null, ...alleyFace } });
  const [ledge0, ledge1] = span(X, X - side * LIP);
  L.box([ledge0, LEDGE_Y - LIP, zEnd], [ledge1, LEDGE_Y, zTop], { ...ASHLAR, tint: 1.1 });
  const [lip0, lip1] = span(X, X - side * 0.3);
  L.box([lip0, height - 0.45, zEnd], [lip1, height, zTop], { ...ASHLAR, tint: 1.08, faces: { top: SLATE } });
  for (const z of [zTop - 0.35, zEnd + 0.35]) L.pyramid([X + side * 0.35, z], 0.3, height, 2.4, ASHLAR);

  // The back, which is one side of a lane in the quarter behind: windows and doorways
  // like any house there, bay by bay below the ledge and in one run above it.
  const back = (from, to) => ({ axis: 'z', at: side * (BLOCK_BACK + 0.02), from, to, out: side });
  for (let k = k0; k <= k1; k++) {
    if (!passages.includes(k)) front(L, BACKS, 'stone', back(4 - BAY * (k + 1), 4 - BAY * k), LEDGE_Y);
  }
  front(L, BACKS, 'stone', back(zEnd, zTop), height, LEDGE_Y);
}
// What is drawn on the blocks' backs is picked by its own dice, so that the rest of the
// city is as it was.
const BACKS = mulberry32(1414);

export function buildCore(L, rng) {
  const shrine = (side, z) => {
    const X = side * PLAZA_X;
    const street = side < 0 ? 'east' : 'west';
    const [sx0, sx1] = span(X, X - side * 0.9), [bx0, bx1] = span(X, X - side * 0.7);
    L.box([sx0, 0, z - 0.85], [sx1, 0.5, z + 0.85], { ...ASHLAR, tint: 0.95 });
    L.box([bx0, 0.5, z - 0.65], [bx1, 3.1, z + 0.65], { ...ASHLAR, faces: { [street]: { tex: 'niche', fit: true } } });
    L.pyramid([X - side * 0.35, z], 0.7, 3.1, 1.3, SLATE);
  };

  // Boarded scaffold tower against a plaza facade, between two buttresses. The boarding
  // behind it rises flush with the lip of the ledge above.
  const scaffold = (side, zc) => {
    const X = side * PLAZA_X;
    const [x0, x1] = span(X - side * LIP, X - side * 2.2);
    L.box([x0, 0, zc - 1.4], [x1, 4.8, zc + 1.4], { ...PLANK, tint: 0.85 });
    const [b0, b1] = span(X, X - side * LIP);
    L.box([b0, 0, zc - 1.4], [b1, LEDGE_Y - LIP, zc + 1.4], { ...PLANK, tint: 0.7 });
  };

  const bannerPole = (side, z, y) => {
    const X = side * PLAZA_X;
    const [x0, x1] = span(X, X - side * 1.65);
    L.box([x0, y, z - 0.07], [x1, y + 0.14, z + 0.07], IRONWORK);
    const xa = X - side * 0.4, xb = X - side * 1.5;
    L.quad('banner', [xa, y - 3.3, z], [xb, y - 3.3, z], [xb, y, z], [xa, y, z]);
  };

  const wallBanner = (x, z, top, width) => {
    const h = width * 3;
    L.quad('banner', [x - width / 2, top - h, z], [x + width / 2, top - h, z], [x + width / 2, top, z], [x - width / 2, top, z]);
  };

  // Ground
  L.box([-STREET_X, -1, 8], [STREET_X, 0, 30], { tex: 'cobble', tile: 4, show: ['top'] });
  L.box([-2, -1, 4], [2, 0, 8], { tex: 'slab', tile: 3, tint: 0.8, show: ['top'] });
  L.box([-PLAZA_X, -1, CATHEDRAL_Z], [PLAZA_X, 0, 4], { tex: 'slab', tile: 3, show: ['top'] });
  L.box([PLAZA_X, -1, -28], [ALLEY_END, 0, -24], { tex: 'basket', tile: 2, show: ['top'] });
  L.box([-BLOCK_BACK, -1, -20], [-PLAZA_X, 0, -16], { tex: 'slab', tile: 3, tint: 0.8, show: ['top'] });
  for (const z of [-8, -36]) L.box([PLAZA_X, -1, z], [BLOCK_BACK, 0, z + 4], { tex: 'slab', tile: 3, tint: 0.8, show: ['top'] });
  for (const [x, z, s] of [[-1.5, 20, 4], [2, 12, 3], [-5, -6, 5], [5.5, -15, 4], [-4, -30, 5], [3, -42, 4], [12, -26, 3]]) {
    L.quad('debris', [x - s / 2, 0.02, z + s / 2], [x + s / 2, 0.02, z + s / 2], [x + s / 2, 0.02, z - s / 2], [x - s / 2, 0.02, z - s / 2]);
  }

  // Timber street
  timberHouse(L, rng, -1, 30, 23.6, 3);
  timberHouse(L, rng, -1, 23.6, 14, 2);
  timberHouse(L, rng, -1, 14, 8, 3);
  timberHouse(L, rng, 1, 30, 20.4, 2);
  timberHouse(L, rng, 1, 20.4, 14, 3);
  timberHouse(L, rng, 1, 14, 8, 2);
  // The walls round the street are the city wall, and are built with it (perimeter.js).
  L.quad('gothicWindow', [2, 0, 29.97], [-2, 0, 29.97], [-2, 8, 29.97], [2, 8, 29.97]);
  // Lean-to sheds: one storey up, with a crate on top as the step to the roof edge.
  L.box([-STREET_X, 0, 14.2], [-2.3, FLOOR_H, 16.6], PLANK);
  L.breakable('wood', () => L.box([-3.03, FLOOR_H, 14.4], [-2.33, FLOOR_H + 0.7, 15.1], { tex: 'crate', fit: true }));
  L.box([2.3, 0, 11.2], [STREET_X, FLOOR_H, 13.6], PLANK);
  L.breakable('wood', () => L.box([2.33, FLOOR_H, 12.7], [3.03, FLOOR_H + 0.7, 13.4], { tex: 'crate', fit: true }));
  lampPost(L, -2.4, 19);
  lampPost(L, 2.4, 11);
  crate(L, 2.6, 22.5, 1.0, 0.1);
  crate(L, 2.75, 21.3, 0.8, 0.5);

  // Gatehouse. The drawn opening is a pointed arch; unseen blocks fill its shoulders.
  const passage = { ...ASHLAR, faces: { east: { tint: 0.6 }, west: { tint: 0.6 }, bottom: SOOT, top: SLATE } };
  // The west half has the porter's passage through it, and his door in the side of the gate.
  carve(L, [-BLOCK_BACK, 0, 4], [PORTER.x1, GATE_TOP, 8], { min: [-BLOCK_BACK, 0, PORTER.z0], max: [PORTER.x1, PORTER.top, PORTER.z1] }, passage, PORTER_LINING);
  wall(L, { axis: 'z', at: (PORTER.x1 - 2) / 2, from: 4, to: 8, y0: 0, y1: GATE_TOP, thick: -2 - PORTER.x1, style: passage,
    openings: [{ at: PORTER.gate, w: 1.2, y0: 0, y1: 2.4, door: true }] });
  L.box([2, 0, 4], [BLOCK_BACK, GATE_TOP, 8], passage);
  L.box([-2, 7, 4], [2, GATE_TOP, 8], passage);
  for (const sx of [-1, 1]) {
    for (const [inner, outer, y] of [[1.5, 2, 4.8], [0.9, 1.5, 5.7], [0.3, 0.9, 6.3]]) {
      const [bx0, bx1] = span(sx * inner, sx * outer);
      L.box([bx0, y, 4], [bx1, 7, 8], null);
    }
  }
  L.quad('gateArch', [-2, 0, 8.02], [2, 0, 8.02], [2, 7, 8.02], [-2, 7, 8.02]);
  L.quad('gateArch', [2, 0, 3.98], [-2, 0, 3.98], [-2, 7, 3.98], [2, 7, 3.98]);
  // Merlons along the side the city sees. None stands where a plaza ledge runs into the
  // gatehouse: the ledge is a way up, and a merlon there would put the top out of reach.
  for (let x = -12; x <= 12; x += 2) {
    if (Math.abs(x) !== 8) L.box([x - 0.5, GATE_TOP, 4], [x + 0.5, GATE_TOP + 0.8, 4.5], ASHLAR);
  }
  for (let x = -3; x <= 3; x += 2) L.box([x - 0.5, GATE_TOP, 7.5], [x + 0.5, GATE_TOP + 0.8, 8], ASHLAR);
  wallBanner(-2.75, 8.05, 7.4, 0.9);
  wallBanner(2.75, 8.05, 7.4, 0.9);
  wallBanner(-4.6, 3.95, 9.6, 1.4);
  wallBanner(4.6, 3.95, 9.6, 1.4);

  // Plaza
  gothicBlock(L, -1, 0, 2, 14);
  gothicBlock(L, -1, 3, 5, 17, { glass: [3, 4, 5], passages: [5] });
  gothicBlock(L, -1, 6, 8, 13);
  gothicBlock(L, -1, 9, 12, 16, { glass: [9, 10, 11, 12] });
  gothicBlock(L, 1, 0, 3, 15, { glass: [0, 1, 2, 3], passages: [2] });
  gothicBlock(L, 1, 4, 6, 12, { alley: 'north' });
  gothicBlock(L, 1, 8, 10, 16, { glass: [8, 9, 10], passages: [9], alley: 'south' });
  gothicBlock(L, 1, 11, 12, 13);
  for (const side of [-1, 1]) {
    for (let k = 1; k <= 11; k++) {
      if (side === 1 && (k === 7 || k === 8)) continue; // alley mouth
      const z = 4 - BAY * k;
      const [x0, x1] = span(side * PLAZA_X, side * (PLAZA_X - 0.5));
      L.box([x0, 0, z - 0.35], [x1, LEDGE_Y - LIP, z + 0.35], { ...ASHLAR, tint: 1.04 });
    }
  }
  bannerPole(-1, -8, 10.5);
  bannerPole(-1, -32, 10.5);
  bannerPole(1, -12, 10.5);
  bannerPole(1, -40, 10.5);
  shrine(-1, -26);
  shrine(1, -18);
  scaffold(-1, -10);
  scaffold(1, -38);
  lampPost(L, -6.5, -1);
  lampPost(L, 6.5, -14);
  lampPost(L, -6.5, -21);
  lampPost(L, 6.5, -30);
  lampPost(L, -6.5, -42);
  crate(L, -4.9, -9.4, 1.1, 0.2);
  crate(L, -5.0, -10.7, 0.9, -0.3);
  crate(L, -4.9, -9.5, 0.8, 0.6, 1.1);

  // Pillar monument
  L.box([-1.6, 0, -21.6], [1.6, 0.45, -18.4], { ...ASHLAR, tint: 0.95 });
  L.box([-1.15, 0.45, -21.15], [1.15, 0.9, -18.85], ASHLAR);
  L.box([-0.6, 0.9, -20.6], [0.6, 7.2, -19.4], { tex: 'ashlar', tile: 2.4 });
  L.box([-0.85, 7.2, -20.85], [0.85, 7.6, -19.15], { ...ASHLAR, tint: 1.08 });
  L.pyramid([0, -20], 0.6, 7.6, 2.6, ASHLAR);
  brazier(L, 2.6, -17.4);

  // Carriage, parked at an angle
  {
    const ox = 4, oz = -37.5, yaw = 0.5;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const at = (lx, y, lz) => [ox + lx * c + lz * s, y, oz - lx * s + lz * c];
    const planesOf = ([lx0, y0, lz0], [lx1, y1, lz1]) => {
      const [cx, , cz] = at((lx0 + lx1) / 2, 0, (lz0 + lz1) / 2);
      return turnedBoxPlanes([cx, cz], [(lx1 - lx0) / 2, (lz1 - lz0) / 2], y0, y1, yaw);
    };
    const paint = (tint) => ({ tex: 'flat', tile: 1, tint });
    // Body and roof are one flush block: an overhanging roof catches a jumping player.
    L.solid(planesOf([-0.75, 0.7, -1.3], [0.75, 2.32, 1.0]), { ...paint(BLACK), faces: { top: { tint: [0.1, 0.11, 0.1] } } });
    L.solid(planesOf([-0.6, 0.9, 1.0], [0.6, 1.45, 1.6]), paint(BLACK));
    for (const sx of [-1, 1]) {
      L.trim(planesOf([sx * 0.4 - 0.03, 0.75, 1.6], [sx * 0.4 + 0.03, 0.81, 3.3]), paint(BLACK));
      const xw = sx * 0.77;
      L.quad('flat', at(xw, 1.35, -0.7), at(xw, 1.35, 0.3), at(xw, 1.95, 0.3), at(xw, 1.95, -0.7), undefined, [0.3, 0.32, 0.27]);
      for (const [lz, r] of [[-0.75, 0.62], [0.95, 0.48]]) {
        L.quad('wheel', at(sx * 0.87, 0, lz - r), at(sx * 0.87, 0, lz + r), at(sx * 0.87, 2 * r, lz + r), at(sx * 0.87, 2 * r, lz - r));
      }
    }
  }

  // Alley: facing walls 4 m apart, a bridge across near the mouth, flat roofs either side
  L.box([BLOCK_BACK, 0, -24], [ALLEY_END, 12, -20], { ...BRICK, faces: { top: SLATE } });
  L.box([BLOCK_BACK, 0, -32], [ALLEY_END, 16, -28], { ...BRICK, faces: { top: SLATE } });
  L.box([12, 4.6, -28], [14.4, 7.4, -24], BRICK);
  for (const [x, z] of [[10.5, -24.05], [17.5, -24.05], [15, -27.95], [20, -27.95]]) {
    L.quad('furnace', [x - 0.7, 1.1, z], [x + 0.7, 1.1, z], [x + 0.7, 2.5, z], [x - 0.7, 2.5, z]);
  }
  L.lamp(10.5, 1.8, -25, 4.5, EMBER_LIGHT);
  L.lamp(17.5, 1.8, -25, 4.5, EMBER_LIGHT);
  L.lamp(15, 1.8, -27, 4.5, EMBER_LIGHT);
  lampPost(L, ALLEY_END - 0.8, -26);
  crate(L, 19.5, -27.2, 1.0, 0.15);
}
