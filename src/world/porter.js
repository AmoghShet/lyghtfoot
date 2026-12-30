import { ASHLAR, SLAB, SOOT, CANDLE_LIGHT, wallLantern } from './kit.js';

// The porter's passage: a door in the west side of the gate, a passage in the thickness
// of the gatehouse and the wall beside it, and a door at the back of the watch's recess
// under the south walk. From the street nothing shows that the two are joined.
//   x0..x1   its length (x1 is the inside of the wall that holds the gate's door)
//   z0..z1   its width; `top` its height
//   niche    where along it the door to the watch's recess is; `gate` where, along the
//            gate passage, the door to the gate is
export const PORTER = { x0: -19.8, x1: -2.5, z0: 6.3, z1: 7.7, top: 2.6, niche: -17.8, gate: 7.0 };
export const PORTER_LINING = { wall: { ...ASHLAR, tint: 0.5 }, floor: { ...SLAB, tint: 0.5 }, ceiling: SOOT };

export function buildPorter(L) {
  const { x0, z1 } = PORTER;
  L.box([x0, -1, 5.8], [-2, 0, z1], { ...SLAB, tint: 0.5, show: ['top'] });
  wallLantern(L, -10.6, 1.7, z1, 0, -1, { radius: 7, color: CANDLE_LIGHT });
}

export const PORTER_ZONES = [
  { min: [PORTER.x0 - 0.2, -1, PORTER.z0 - 0.5], max: [-2, PORTER.top + 0.2, PORTER.z1 + 0.2], name: 'crypt' },
];
