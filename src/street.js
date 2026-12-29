import { LevelBuilder } from './level.js';
import { turnedBoxPlanes } from './brush.js';
import { mulberry32 } from './rng.js';

// Layout (metres, the player starts facing -Z):
//   timber street  x -3.5..3.5   z 8..30    houses back to x = +/-9
//   gatehouse      z 4..8, opening x -2..2, walkable top at y 11
//   plaza          x -8..8       z -48..4   blocks back to x = +/-14
//   alley          x 8..22       z -28..-24   facing walls 4 m apart, bridge near the mouth
//   cathedral      front at z -48; roof and deck run back to z -100
// Taller masses behind every roof close the slice off, so nothing reachable has an edge
// into empty space.
//
// Heights the routes are built on:
//   3.2  timber storey, shed roofs     reachable by a jump and a pull-up
//   4.8  scaffold towers               from a crate stack or the carriage roof
//   8.0  plaza ledge (LEDGE_Y)         from a scaffold
//   11   gatehouse top                 from the ledge or the timber roofs
//   12-17 plaza roofs                  from the gatehouse, or up the alley by wall kicks
//   17-24.5 cathedral roof             no route: a jump round a tower from the plaza roofs
const STREET_X = 3.5;
const HOUSE_BACK = 9;
const PLAZA_X = 8;
const BLOCK_BACK = 14;
const BAY = 4;
const FLOOR_H = 3.2;
const JETTY = 0.45;
const LEDGE_Y = 8;
const GATE_TOP = 11;
// The player pulls up onto a top by running into the wall beneath it, so every link in a
// route is a flush wall: nothing on a route asks them to grab an overhang from below.
const LIP = 0.6;
const CATHEDRAL_Z = -48;
const ALLEY_END = 22;

const IRON = [0.09, 0.1, 0.08];
const BLACK = [0.07, 0.08, 0.07];
const LAMP_LIGHT = [0.6, 0.58, 0.46];
const LAMP_HALO = [1.0, 0.98, 0.84];
const FLAME_LIGHT = [0.5, 0.48, 0.36];
const EMBER_LIGHT = [0.5, 0.22, 0.05];

const ASHLAR = { tex: 'ashlar', tile: 4 };
const BACKDROP = { tex: 'ashlar', tile: 4, tint: 0.62 };
const BRICK = { tex: 'brick', tile: 2 };
const SLATE = { tex: 'roof', tile: 2 };
const PLANK = { tex: 'plank', tile: 2 };
const IRONWORK = { tex: 'flat', tile: 1, tint: IRON };
const SOOT = { tex: 'flat', tile: 1, tint: BLACK };

const span = (a, b) => [Math.min(a, b), Math.max(a, b)];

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
        ? (roll < 0.4 ? 'timberDoor' : roll < 0.7 ? 'timberWindow' : 'timberPlain')
        : (roll < 0.5 ? 'timberWindow' : roll < 0.8 ? 'timberBrace' : 'timberPlain');
      L.box([x0, f * FLOOR_H, z1 - bayW], [x1, (f + 1) * FLOOR_H, z1], {
        tex: 'timberPlain', tile: FLOOR_H, tint: 0.85,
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

// A run of 4 m bays along one side of the plaza; bay k spans z = 4-4k down to 4-4(k+1).
// Below the ledge the wall is broken up by buttresses; above it the wall is flat.
function gothicBlock(L, side, k0, k1, height, { doors = [], glass = [], alley } = {}) {
  const X = side * PLAZA_X;
  const [x0, x1] = span(X, side * BLOCK_BACK);
  const street = side < 0 ? 'east' : 'west';
  const zTop = 4 - BAY * k0, zEnd = 4 - BAY * (k1 + 1);
  const alleyFace = alley ? { [alley]: BRICK } : {};

  for (let k = k0; k <= k1; k++) {
    const z1 = 4 - BAY * k, z0 = z1 - BAY;
    const onAlley = (alley === 'north' && k === k1) || (alley === 'south' && k === k0);
    L.box([x0, 0, z0], [x1, LEDGE_Y, z1], {
      ...ASHLAR,
      faces: { [street]: { tex: doors.includes(k) ? 'gothicDoor' : 'gothicWindow', fit: true }, top: null, ...(onAlley ? alleyFace : {}) },
    });
    if (glass.includes(k)) {
      const xg = X - side * 0.05, zc = z0 + BAY / 2;
      L.mesh.quad('glassRed', [xg, 9.2, zc + 0.7], [xg, 9.2, zc - 0.7], [xg, 12, zc - 0.7], [xg, 12, zc + 0.7]);
    }
  }
  L.box([x0, LEDGE_Y, zEnd], [x1, height, zTop], { ...ASHLAR, faces: { top: SLATE, bottom: null, ...alleyFace } });
  const [ledge0, ledge1] = span(X, X - side * LIP);
  L.box([ledge0, LEDGE_Y - LIP, zEnd], [ledge1, LEDGE_Y, zTop], { ...ASHLAR, tint: 1.1 });
  const [lip0, lip1] = span(X, X - side * 0.3);
  L.box([lip0, height - 0.45, zEnd], [lip1, height, zTop], { ...ASHLAR, tint: 1.08, faces: { top: SLATE } });
  for (const z of [zTop - 0.35, zEnd + 0.35]) L.pyramid([X + side * 0.35, z], 0.3, height, 2.4, ASHLAR);
}

export function buildStreet() {
  const L = new LevelBuilder();
  const rng = mulberry32(11);
  const lamps = [], halos = [];

  const lampPost = (x, z) => {
    L.box([x - 0.16, 0, z - 0.16], [x + 0.16, 0.35, z + 0.16], IRONWORK);
    L.box([x - 0.06, 0.35, z - 0.06], [x + 0.06, 3.3, z + 0.06], IRONWORK);
    L.trimBox([x - 0.3, 3.02, z - 0.03], [x + 0.3, 3.08, z + 0.03], IRONWORK);
    L.box([x - 0.17, 3.3, z - 0.17], [x + 0.17, 3.85, z + 0.17], { tex: 'lampGlass', fit: true });
    L.pyramid([x, z], 0.25, 3.85, 0.3, IRONWORK);
    lamps.push({ x, y: 3.6, z, radius: 10, color: LAMP_LIGHT });
    halos.push({ x, y: 3.58, z, size: 2.6, color: LAMP_HALO });
  };

  const brazier = (x, z) => {
    L.box([x - 0.22, 0, z - 0.22], [x + 0.22, 0.12, z + 0.22], IRONWORK);
    L.box([x - 0.05, 0.12, z - 0.05], [x + 0.05, 1.05, z + 0.05], IRONWORK);
    L.box([x - 0.32, 1.05, z - 0.32], [x + 0.32, 1.22, z + 0.32], IRONWORK);
    lamps.push({ x, y: 1.6, z, radius: 7, color: FLAME_LIGHT });
    halos.push({ x, y: 1.42, z, size: 1.1, color: [1.0, 0.95, 0.75] });
  };

  const shrine = (side, z) => {
    const X = side * PLAZA_X;
    const street = side < 0 ? 'east' : 'west';
    const [sx0, sx1] = span(X, X - side * 0.9), [bx0, bx1] = span(X, X - side * 0.7);
    L.box([sx0, 0, z - 0.85], [sx1, 0.5, z + 0.85], { ...ASHLAR, tint: 0.95 });
    L.box([bx0, 0.5, z - 0.65], [bx1, 3.1, z + 0.65], { ...ASHLAR, faces: { [street]: { tex: 'niche', fit: true } } });
    L.pyramid([X - side * 0.35, z], 0.7, 3.1, 1.3, SLATE);
  };

  const crate = (x, z, size, yaw, y = 0) => {
    L.turnedBox([x, z], [size / 2, size / 2], y, y + size, yaw, { tex: 'crate', fit: true });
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
    L.mesh.quad('banner', [xa, y - 3.3, z], [xb, y - 3.3, z], [xb, y, z], [xa, y, z]);
  };

  const wallBanner = (x, z, top, width) => {
    const h = width * 3;
    L.mesh.quad('banner', [x - width / 2, top - h, z], [x + width / 2, top - h, z], [x + width / 2, top, z], [x - width / 2, top, z]);
  };

  // Ground
  L.box([-STREET_X, -1, 8], [STREET_X, 0, 30], { tex: 'cobble', tile: 4, show: ['top'] });
  L.box([-2, -1, 4], [2, 0, 8], { tex: 'slab', tile: 3, tint: 0.8, show: ['top'] });
  L.box([-PLAZA_X, -1, CATHEDRAL_Z], [PLAZA_X, 0, 4], { tex: 'slab', tile: 3, show: ['top'] });
  L.box([PLAZA_X, -1, -28], [ALLEY_END, 0, -24], { tex: 'basket', tile: 2, show: ['top'] });
  for (const [x, z, s] of [[-1.5, 20, 4], [2, 12, 3], [-5, -6, 5], [5.5, -15, 4], [-4, -30, 5], [3, -42, 4], [12, -26, 3]]) {
    L.mesh.quad('debris', [x - s / 2, 0.02, z + s / 2], [x + s / 2, 0.02, z + s / 2], [x + s / 2, 0.02, z - s / 2], [x - s / 2, 0.02, z - s / 2]);
  }

  // Timber street
  timberHouse(L, rng, -1, 30, 23.6, 3);
  timberHouse(L, rng, -1, 23.6, 14, 2);
  timberHouse(L, rng, -1, 14, 8, 3);
  timberHouse(L, rng, 1, 30, 20.4, 2);
  timberHouse(L, rng, 1, 20.4, 14, 3);
  timberHouse(L, rng, 1, 14, 8, 2);
  L.box([-BLOCK_BACK, 0, 8], [-HOUSE_BACK, 26, 34], BACKDROP);
  L.box([HOUSE_BACK, 0, 8], [BLOCK_BACK, 26, 34], BACKDROP);
  L.box([-HOUSE_BACK, 0, 30], [HOUSE_BACK, 26, 34], { ...ASHLAR, tint: 0.78 });
  L.mesh.quad('gothicDoor', [2, 0, 29.97], [-2, 0, 29.97], [-2, 8, 29.97], [2, 8, 29.97]);
  // Lean-to sheds: one storey up, with a crate on top as the step to the roof edge.
  L.box([-STREET_X, 0, 14.2], [-2.3, FLOOR_H, 16.6], PLANK);
  L.box([-3.03, FLOOR_H, 14.4], [-2.33, FLOOR_H + 0.7, 15.1], { tex: 'crate', fit: true });
  L.box([2.3, 0, 11.2], [STREET_X, FLOOR_H, 13.6], PLANK);
  L.box([2.33, FLOOR_H, 12.7], [3.03, FLOOR_H + 0.7, 13.4], { tex: 'crate', fit: true });
  lampPost(-2.4, 19);
  lampPost(2.4, 11);
  crate(2.6, 22.5, 1.0, 0.1);
  crate(2.75, 21.3, 0.8, 0.5);

  // Gatehouse. The drawn opening is a pointed arch; unseen blocks fill its shoulders.
  const passage = { ...ASHLAR, faces: { east: { tint: 0.6 }, west: { tint: 0.6 }, bottom: SOOT, top: SLATE } };
  L.box([-BLOCK_BACK, 0, 4], [-2, GATE_TOP, 8], passage);
  L.box([2, 0, 4], [BLOCK_BACK, GATE_TOP, 8], passage);
  L.box([-2, 7, 4], [2, GATE_TOP, 8], passage);
  for (const sx of [-1, 1]) {
    for (const [inner, outer, y] of [[1.5, 2, 4.8], [0.9, 1.5, 5.7], [0.3, 0.9, 6.3]]) {
      const [bx0, bx1] = span(sx * inner, sx * outer);
      L.box([bx0, y, 4], [bx1, 7, 8], null);
    }
  }
  L.mesh.quad('gateArch', [-2, 0, 8.02], [2, 0, 8.02], [2, 7, 8.02], [-2, 7, 8.02]);
  L.mesh.quad('gateArch', [2, 0, 3.98], [-2, 0, 3.98], [-2, 7, 3.98], [2, 7, 3.98]);
  for (let x = -6; x <= 6; x += 2) L.box([x - 0.5, GATE_TOP, 4], [x + 0.5, GATE_TOP + 0.8, 4.5], ASHLAR);
  for (let x = -3; x <= 3; x += 2) L.box([x - 0.5, GATE_TOP, 7.5], [x + 0.5, GATE_TOP + 0.8, 8], ASHLAR);
  wallBanner(-2.75, 8.05, 7.4, 0.9);
  wallBanner(2.75, 8.05, 7.4, 0.9);
  wallBanner(-4.6, 3.95, 9.6, 1.4);
  wallBanner(4.6, 3.95, 9.6, 1.4);

  // Plaza
  gothicBlock(L, -1, 0, 2, 14, { doors: [1] });
  gothicBlock(L, -1, 3, 5, 17, { doors: [4], glass: [3, 4, 5] });
  gothicBlock(L, -1, 6, 8, 13);
  gothicBlock(L, -1, 9, 12, 16, { doors: [10], glass: [9, 10, 11, 12] });
  gothicBlock(L, 1, 0, 3, 15, { doors: [2], glass: [0, 1, 2, 3] });
  gothicBlock(L, 1, 4, 6, 12, { alley: 'north' });
  gothicBlock(L, 1, 8, 10, 16, { doors: [9], glass: [8, 9, 10], alley: 'south' });
  gothicBlock(L, 1, 11, 12, 13);
  for (const side of [-1, 1]) {
    for (let k = 1; k <= 11; k++) {
      if (side === 1 && (k === 7 || k === 8)) continue; // alley mouth
      const z = 4 - BAY * k;
      const [x0, x1] = span(side * PLAZA_X, side * (PLAZA_X - 0.5));
      L.box([x0, 0, z - 0.35], [x1, LEDGE_Y - LIP, z + 0.35], { ...ASHLAR, tint: 1.04 });
    }
  }
  L.box([-18, 0, -52], [-BLOCK_BACK, 30, 8], BACKDROP);
  L.box([BLOCK_BACK, 0, -20], [ALLEY_END + 4, 30, 8], BACKDROP);
  L.box([BLOCK_BACK, 0, -52], [ALLEY_END + 4, 30, -32], BACKDROP);
  bannerPole(-1, -8, 10.5);
  bannerPole(-1, -32, 10.5);
  bannerPole(1, -12, 10.5);
  bannerPole(1, -40, 10.5);
  shrine(-1, -26);
  shrine(1, -18);
  scaffold(-1, -10);
  scaffold(1, -38);
  lampPost(-6.5, -1);
  lampPost(6.5, -14);
  lampPost(-6.5, -21);
  lampPost(6.5, -30);
  lampPost(-6.5, -42);
  crate(-4.9, -9.4, 1.1, 0.2);
  crate(-5.0, -10.7, 0.9, -0.3);
  crate(-4.9, -9.5, 0.8, 0.6, 1.1);

  // Pillar monument
  L.box([-1.6, 0, -21.6], [1.6, 0.45, -18.4], { ...ASHLAR, tint: 0.95 });
  L.box([-1.15, 0.45, -21.15], [1.15, 0.9, -18.85], ASHLAR);
  L.box([-0.6, 0.9, -20.6], [0.6, 7.2, -19.4], { tex: 'ashlar', tile: 2.4 });
  L.box([-0.85, 7.2, -20.85], [0.85, 7.6, -19.15], { ...ASHLAR, tint: 1.08 });
  L.pyramid([0, -20], 0.6, 7.6, 2.6, ASHLAR);
  brazier(2.6, -17.4);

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
      L.mesh.quad('flat', at(xw, 1.35, -0.7), at(xw, 1.35, 0.3), at(xw, 1.95, 0.3), at(xw, 1.95, -0.7), undefined, [0.3, 0.32, 0.27]);
      for (const [lz, r] of [[-0.75, 0.62], [0.95, 0.48]]) {
        L.mesh.quad('wheel', at(sx * 0.87, 0, lz - r), at(sx * 0.87, 0, lz + r), at(sx * 0.87, 2 * r, lz + r), at(sx * 0.87, 2 * r, lz - r));
      }
    }
  }

  // Alley: facing walls 4 m apart, a bridge across near the mouth, flat roofs either side
  L.box([BLOCK_BACK, 0, -24], [ALLEY_END, 12, -20], { ...BRICK, faces: { top: SLATE } });
  L.box([BLOCK_BACK, 0, -32], [ALLEY_END, 16, -28], { ...BRICK, faces: { top: SLATE } });
  L.box([ALLEY_END, 0, -32], [ALLEY_END + 4, 30, -20], BRICK);
  L.box([12, 4.6, -28], [14.4, 7.4, -24], BRICK);
  for (const [x, z] of [[10.5, -24.05], [17.5, -24.05], [15, -27.95], [20, -27.95]]) {
    L.mesh.quad('furnace', [x - 0.7, 1.1, z], [x + 0.7, 1.1, z], [x + 0.7, 2.5, z], [x - 0.7, 2.5, z]);
  }
  lamps.push(
    { x: 10.5, y: 1.8, z: -25, radius: 4.5, color: EMBER_LIGHT },
    { x: 17.5, y: 1.8, z: -25, radius: 4.5, color: EMBER_LIGHT },
    { x: 15, y: 1.8, z: -27, radius: 4.5, color: EMBER_LIGHT },
  );
  lampPost(ALLEY_END - 0.8, -26);
  crate(19.5, -27.2, 1.0, 0.15);

  // Cathedral. Nothing leads up to its roof: getting there means jumping round a tower
  // from the plaza roofs and running up the front. Once there the nave roof is ordinary
  // steep ground. The masses beside and behind it are too tall to reach from it.
  const cz = CATHEDRAL_Z, EAVE = 17, FLANK = 34;
  L.box([-7, 0, cz - 4], [7, EAVE, cz], { ...ASHLAR, faces: { top: null } });
  L.gable({ x0: -7, x1: 7, z0: -96, z1: cz, y0: EAVE, ridge: 24.5, axis: 'z' }, { ...SLATE, faces: { south: { ...ASHLAR, tint: 0.9 }, bottom: null } });
  L.box([-7, 0, -96], [7, EAVE, cz - 4], null);
  L.box([-7, 0, -100], [7, FLANK, -96], BACKDROP);
  L.box([-18, 0, -100], [-7, FLANK, cz - 4], BACKDROP);
  L.box([7, 0, -100], [22, FLANK, cz - 4], BACKDROP);
  L.box([-BLOCK_BACK, 0, cz - 4], [-11.5, 26, cz], BACKDROP);
  L.box([11.5, 0, cz - 4], [BLOCK_BACK, 26, cz], BACKDROP);
  const zg = cz + 0.04;
  L.mesh.quad('gothicDoor', [-3, 0, zg], [3, 0, zg], [3, 12, zg], [-3, 12, zg]);
  for (const x of [-5, 5]) {
    L.mesh.quad('gothicWindow', [x - 2, 0, zg], [x + 2, 0, zg], [x + 2, 8, zg], [x - 2, 8, zg]);
    L.mesh.quad('glassRed', [x - 0.75, 9.5, zg], [x + 0.75, 9.5, zg], [x + 0.75, 12.5, zg], [x - 0.75, 12.5, zg]);
  }
  L.mesh.quad('rose', [-2.3, 12.3, zg + 0.02], [2.3, 12.3, zg + 0.02], [2.3, 16.9, zg + 0.02], [-2.3, 16.9, zg + 0.02]);
  for (const x0 of [-11.5, 7]) {
    const x1 = x0 + 4.5, xc = x0 + 2.25, zf = cz + 1;
    L.box([x0, 0, cz - 4], [x1, 34, zf], ASHLAR);
    L.pyramid([xc, cz - 1.5], 2.25, 34, 11, SLATE);
    L.mesh.quad('glassRed', [xc - 0.6, 17.5, zf + 0.04], [xc + 0.6, 17.5, zf + 0.04], [xc + 0.6, 20.3, zf + 0.04], [xc - 0.6, 20.3, zf + 0.04]);
  }
  brazier(-4.2, cz + 1.7);
  brazier(4.2, cz + 1.7);

  return {
    mesh: L.mesh,
    brushes: L.brushes,
    lamps,
    halos,
    spawn: { x: 0, y: 0, z: 26, yaw: 0 },
    zoneAt: (x, y, z) => (z > 6 ? 'timber' : x > PLAZA_X + 0.4 && y < 11 && z < -23.5 && z > -28.5 ? 'alley' : 'plaza'),
  };
}
