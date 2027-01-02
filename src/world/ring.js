import { slab, wallLantern } from './kit.js';
import { GATES } from './perimeter.js';
import { RING, BASIN, BARBICAN, GROUND, LEAT, RACE } from './ring/plan.js';
import { buildOuterWall } from './ring/wall.js';
import { buildMoat } from './ring/moat.js';
import { buildRace } from './ring/race.js';
import { buildNorth } from './ring/north.js';
import { buildEast } from './ring/east.js';
import { buildSouth } from './ring/south.js';
import { buildWest } from './ring/west.js';

// Everything between the old wall and the outer wall: see ring/plan.js for its bands.
function ground(L) {
  const { x, n, s } = RING.rowB, m = RING.moat;
  // The walls round the timber street stand on their own floor, out as far as the ring street's outer edge.
  slab(L, [-x, n], [x, s], -1, 0, GROUND, [[-m.x - 1, m.n - 1, m.x + 1, m.s + 1], [m.x + 1, BASIN.z0 - 1, BASIN.x1 + 1, BASIN.z1 + 1], [-BARBICAN, m.s + 1, BARBICAN, RING.street.s],
    [LEAT.x0 - 1, LEAT.open[0] - 1, LEAT.x1 + 1, LEAT.open[1] + 1], [RACE.head - 1, RACE.z0 - 1, x, RACE.z1 + 1]]);
}

// Lanterns where a way meets a wall and no side has hung one: either side of the castle
// way where it crosses the north back street, either side of each shut gate, and at the
// one long dark stretch of the south back street.
function lanterns(L) {
  const { x } = RING.rowB, n = RING.back.n;
  for (const at of [-24, -2]) wallLantern(L, at, 3.3, n - 1.2, 0, 1);
  for (const s of [-1, 1]) {
    wallLantern(L, -x, 3.4, GATES.west.at + s * 3.1, 1, 0);
    wallLantern(L, x, 3.4, GATES.east.at + s * 3.1, -1, 0);
  }
  wallLantern(L, -80, 2.6, RING.back.s + 1.1, 0, -1);
}

export function buildRing(L, rng) {
  buildMoat(L);
  buildRace(L);
  ground(L);
  buildOuterWall(L);
  buildNorth(L, rng);
  buildEast(L, rng);
  buildSouth(L, rng);
  buildWest(L, rng);
  lanterns(L);
}
