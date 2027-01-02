import { slab } from './kit.js';
import { RING, BASIN, BARBICAN, GROUND } from './ring/plan.js';
import { buildOuterWall } from './ring/wall.js';
import { buildMoat } from './ring/moat.js';
import { buildNorth } from './ring/north.js';
import { buildEast } from './ring/east.js';
import { buildSouth } from './ring/south.js';
import { buildWest } from './ring/west.js';

// Everything between the old wall and the outer wall: see ring/plan.js for its bands.
function ground(L) {
  const { x, n, s } = RING.rowB, m = RING.moat;
  // The walls round the timber street stand on their own floor, out as far as the ring street's outer edge.
  slab(L, [-x, n], [x, s], -1, 0, GROUND, [[-m.x - 1, m.n - 1, m.x + 1, m.s + 1], [m.x + 1, BASIN.z0 - 1, BASIN.x1 + 1, BASIN.z1 + 1], [-BARBICAN, m.s + 1, BARBICAN, RING.street.s]]);
}

export function buildRing(L, rng) {
  buildMoat(L);
  ground(L);
  buildOuterWall(L);
  buildNorth(L, rng);
  buildEast(L, rng);
  buildSouth(L, rng);
  buildWest(L, rng);
}
