import { wall, slab } from './kit.js';
import { GATES, AQUEDUCT } from './perimeter.js';
import { RING, BASIN, BARBICAN, WALL_TOP, GROUND, OUTER } from './ring/plan.js';
import { moat, bridge } from './ring/moat.js';
import { buildNorth } from './ring/north.js';
import { buildEast } from './ring/east.js';
import { buildSouth } from './ring/south.js';
import { buildWest } from './ring/west.js';

// Everything between the old wall and the outer wall: see ring/plan.js for its bands.
function ground(L) {
  const { x, n, s } = RING.rowB, m = RING.moat;
  // The walls round the timber street stand on their own floor, out as far as the ring street's outer edge.
  slab(L, [-x, n], [x, s], -1, 0, GROUND, [[-m.x - 1, m.n - 1, m.x + 1, m.s + 1], [m.x + 1, BASIN.z0 - 1, BASIN.x1 + 1, BASIN.z1 + 1], [-BARBICAN, m.s + 1, BARBICAN, RING.street.s]]);
  wall(L, { axis: 'x', at: (RING.rowB.n + RING.wall.n) / 2, from: -RING.wall.x, to: RING.wall.x, y0: -1, y1: WALL_TOP, thick: RING.rowB.n - RING.wall.n, style: OUTER,
    openings: [{ at: GATES.north.at, w: 8, y0: 4, y1: 10 }, { at: AQUEDUCT, w: 4, y0: 22, y1: 26 }] });
  L.box([-RING.wall.x, -1, s], [RING.wall.x, WALL_TOP, RING.wall.s], OUTER);
  L.box([-RING.wall.x, -1, n], [-x, WALL_TOP, s], OUTER);
  L.box([x, -1, n], [RING.wall.x, WALL_TOP, s], OUTER);
}

export function buildRing(L, rng) {
  L.roughly(() => {
    moat(L);
    ground(L);
    bridge(L, 'north', GATES.north.at, 6);
    bridge(L, 'east', GATES.east.at, 12);
    bridge(L, 'west', GATES.west.at, 6);
  });
  buildNorth(L, rng);
  buildEast(L, rng);
  buildSouth(L, rng);
  buildWest(L, rng);
}
