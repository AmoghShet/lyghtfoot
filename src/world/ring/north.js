import { scaffold, octagon } from '../kit.js';
import { GRASS, KINDS, mass } from './plan.js';

// The north side of the ring. Blocked out: every mass at its size and height, none dressed.
export function buildNorth(L) {
  L.roughly(() => blockout(L));
}

function blockout(L) {
  // The hospital by the cloister: a chapel in the corner, the hall, almshouses.
  L.box([-168, 0, -215], [-128, 0.05, -175], GRASS);
  mass(L, [-162, -213, -140, -197], 14, 'stone');
  mass(L, [-162, -213, -154, -205], 26, 'stone');
  mass(L, [-124, -215, -70, -201], 12, 'stone');
  mass(L, [-124, -193, -104, -175], 7, 'brick');
  for (const [x0, z0, x1, z1, h] of [[-70, -193, -48, -175, 8], [-64, -215, -48, -199, 8], [-42, -193, -24, -175, 9], [-42, -215, -24, -199, 9], [-2, -193, 12, -175, 8], [-2, -215, 12, -199, 8]]) {
    mass(L, [x0, z0, x1, z1], h, 'timber');
  }
  // The masons' yard behind the cathedral: the lodge, the tracing house, stone as it was
  // left, a scaffold against the wall, a kiln.
  mass(L, [18, -215, 32, -205], 4.5, 'board');
  mass(L, [18, -201, 27, -193], 6, 'stone');
  for (const [x0, z0, size, h] of [[36, -212, 4, 2], [42, -206, 3, 1.2], [31, -189, 4, 3], [38, -182, 3, 1.5], [46, -190, 4, 2.4], [53, -183, 3, 1], [22, -182, 2.5, 0.9]]) {
    mass(L, [x0, z0, x0 + size, z0 + size], h, 'stone');
  }
  scaffold(L, { axis: 'x', at: -215, from: 46, out: 1, stages: [3.2, 6.4, 9.6, 6.4, 3.2], bay: 5, depth: 4 });
  octagon(L, [66, -182], 3, 0, 5, KINDS.brick);
  mass(L, [86, -193, 122, -175], 9, 'timber');
  mass(L, [86, -215, 122, -199], 9, 'timber');
  // The granary in the north-east corner.
  mass(L, [134, -215, 168, -201], 16, 'stone');
  mass(L, [134, -193, 146, -175], 8, 'timber');
  mass(L, [152, -193, 168, -179], 8, 'timber');
}
