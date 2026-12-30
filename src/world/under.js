import { stairs, wallLantern, picture, ASHLAR, SLAB, PLANK, CANDLE_LIGHT } from './kit.js';

// Two more ways under the street, neither of them marked above ground.
//
//   the culvert   the foundry drains into the canal: from the canal bed, a tunnel under
//                 the quay and a stair up through the foundry floor
//   the dry well  the well in the cloister has no water in it: the shaft drops to a
//                 passage that runs east into the cathedral crypt. It is too deep to
//                 climb back out of
export const CULVERT = { x0: 40.75, x1: 46, x2: 55.5, z0: -52, z1: -50.5, floor: -3.5 };
export const WELL = { x: -43, z: -77, half: 0.7, rim: 1.1, floor: -4.3, head: -1.8, east: -6.4 };
export const UNDER_HOLES = {
  foundry: [CULVERT.x0, CULVERT.z0, CULVERT.x1, CULVERT.z1],
  cloister: [WELL.x - WELL.half, WELL.z - WELL.half, WELL.x + WELL.half, WELL.z + WELL.half],
};

const ROCK = { ...ASHLAR, tint: 0.62, faces: { top: null } };
const FLAGS = { ...SLAB, tint: 0.5, show: ['top'] };
const VAULT = { ...ASHLAR, tint: 0.45, show: ['bottom'] };
const TIMBER = { ...PLANK, tint: 0.5 };
const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };

function culvert(L) {
  const { x0, x1, x2, z0, z1, floor } = CULVERT;
  stairs(L, { min: [x0, z0], max: [x1, z1], low: floor, high: 0, rises: '-x', base: floor - 1, style: { ...ASHLAR, tint: 0.8 } });
  L.box([x1, floor - 1, z0], [x2, floor, z1], FLAGS);
  L.box([x1, -1.02, z0], [x2, -1, z1], VAULT);
  for (const [za, zb] of [[z0 - 0.3, z0], [z1, z1 + 0.3]]) {
    L.box([x0 - 0.3, floor - 1, za], [x1, 0, zb], ROCK);
    L.box([x1, floor - 1, za], [x2, -1, zb], ROCK);
  }
  L.box([x1, -1, z0], [x1 + 0.2, 0, z1], { ...ROCK, show: ['west'] });
  wallLantern(L, 50.5, -2.3, z0, 0, 1, { radius: 6, color: CANDLE_LIGHT });
  // The mouth in the canal wall.
  picture(L, 'archStone', { axis: 'z', at: 56.02, c: (z0 + z1) / 2, y0: -1.9, w: z1 - z0, h: (z1 - z0) * 0.6, out: 1, tint: 0.8 });
}

function dryWell(L) {
  const { x, z, half, rim, floor, head, east } = WELL;
  // The well head: a square of stone round the shaft, a windlass over it, its rope cut.
  const stone = { ...ASHLAR, tint: 1.05 };
  L.box([x - rim, 0, z - rim], [x + rim, 0.9, z - half], stone);
  L.box([x - rim, 0, z + half], [x + rim, 0.9, z + rim], stone);
  L.box([x - rim, 0, z - half], [x - half, 0.9, z + half], stone);
  L.box([x + half, 0, z - half], [x + rim, 0.9, z + half], stone);
  for (const sx of [-0.92, 0.92]) L.trimBox([x + sx - 0.07, 0.9, z - 0.07], [x + sx + 0.07, 2.5, z + 0.07], TIMBER);
  L.trimBox([x - 1, 2.36, z - 0.06], [x + 1, 2.5, z + 0.06], TIMBER);
  L.trimBox([x - 0.02, 1.9, z - 0.02], [x + 0.02, 2.36, z + 0.02], ROPE);

  // The shaft, and the passage east from its foot.
  L.box([x - half - 0.3, floor - 1, z - half - 0.3], [x - half, 0, z + half + 0.3], ROCK);
  L.box([x - half, floor - 1, z - half - 0.3], [x + half, 0, z - half], ROCK);
  L.box([x - half, floor - 1, z + half], [x + half, 0, z + half + 0.3], ROCK);
  L.box([x + half, head, z - half - 0.3], [x + half + 0.3, 0, z + half + 0.3], ROCK);
  L.box([x - half, floor - 1, z - half], [east, floor, z + half], FLAGS);
  L.box([x + half + 0.3, head, z - half], [east, head + 0.2, z + half], VAULT);
  L.box([x + half, floor - 1, z - half - 0.3], [east, -1, z - half], ROCK);
  L.box([x + half, floor - 1, z + half], [east, -1, z + half + 0.3], ROCK);
  wallLantern(L, -32, floor + 1.7, z - half, 0, 1, { radius: 6, color: CANDLE_LIGHT });
  wallLantern(L, -17, floor + 1.7, z + half, 0, -1, { radius: 6, color: CANDLE_LIGHT });
}

export function buildUnder(L) {
  culvert(L);
  dryWell(L);
}

export const UNDER_ZONES = [
  { min: [WELL.x - 1, -8, WELL.z - 1.2], max: [WELL.east + 0.5, -1.2, WELL.z + 1.2], name: 'crypt' },
  { min: [CULVERT.x0 - 0.5, -8, CULVERT.z0 - 0.5], max: [CULVERT.x2 + 0.6, -1.2, CULVERT.z1 + 0.5], name: 'crypt' },
];
