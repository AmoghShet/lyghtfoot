import { octagon, PLANK } from '../kit.js';
import { GRASS, KINDS, mass } from './plan.js';

// The west side of the ring. Blocked out: every mass at its size and height, none dressed.
export function buildWest(L) {
  L.roughly(() => blockout(L));
}

function blockout(L) {
  mass(L, [-146, -167, -128, -138], 8, 'brick');    // the dye house
  for (const x of [-141, -133]) for (const z of [-129, -120, -111]) octagon(L, [x, z], 2.4, 0, 1, KINDS.stone);
  mass(L, [-146, -102, -128, -80], 9, 'board');     // the drying loft
  for (const [z0, z1] of [[-171, -138], [-134, -108], [-104, -80]]) mass(L, [-168, z0, -152, z1], 8, 'timber');
  mass(L, [-146, -76, -128, -60], 8, 'timber');
  mass(L, [-168, -76, -152, -60], 8, 'timber');
  // The tenter ground: rails in rows for cloth to be stretched on, with the way out of
  // the west gate kept clear through them.
  L.box([-168, 0, -56], [-128, 0.05, 30], GRASS);
  const rail = { ...PLANK, tint: 0.55 };
  for (let x = -165; x <= -131; x += 4.25) {
    for (const [z0, z1] of [[-52, -18], [-2, 26]]) {
      L.box([x - 0.06, 1.62, z0], [x + 0.06, 1.78, z1], rail);
      for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / 5) L.box([x - 0.08, 0, z - 0.08], [x + 0.08, 1.62, z + 0.08], rail);
    }
  }
}
