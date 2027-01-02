import { LevelBuilder } from '../level.js';
import { mulberry32 } from '../rng.js';
import { buildCore, PLAZA_X, CATHEDRAL_Z } from './core.js';
import { buildCathedral, CATHEDRAL_ZONES } from './cathedral.js';
import { buildPerimeter, CITY } from './perimeter.js';
import { buildWest, WEST_ZONES } from './west.js';
import { buildEast, EAST_ZONES, CANAL_BED as CANAL } from './east.js';
import { west as WEST, east as EAST, grown } from './plan.js';
import { COBBLE, slab } from './kit.js';
import { buildCrypt, CRYPT_ZONES, CRYPT_HOLES } from './crypt.js';
import { buildUnder, UNDER_ZONES, UNDER_HOLES } from './under.js';
import { buildStack, STACK_ZONES } from './stack.js';
import { PORTER_ZONES } from './porter.js';
import { ledges } from './relief.js';
import { buildRing } from './ring.js';
import { RING, LEAT, RACE } from './ring/plan.js';
import { NORTH_ZONES } from './ring/north.js';
import { RING_EAST_ZONES } from './ring/east.js';
import { RING_SOUTH_ZONES } from './ring/south.js';
import { RING_WEST_ZONES } from './ring/west.js';
import { buildCastle, CASTLE, CASTLE_ZONES } from './castle.js';

// The whole city: the first slice in the middle, the cathedral north of the plaza, and
// quarters either side, all inside the old wall; outside it the moat, the ring of newer
// ground within the outer wall, and the castle to the north.
export function buildWorld() {
  const L = new LevelBuilder();
  const rng = mulberry32(11);
  buildCore(L, rng);
  buildStack(L);
  buildCathedral(L);
  buildPerimeter(L);
  buildWest(L, rng);
  buildEast(L, rng);
  buildCrypt(L);
  buildUnder(L);
  buildRing(L, rng);
  buildCastle(L, rng);
  ledges(L);

  const ground = { ...COBBLE, show: ['top'] };
  slab(L, [CITY.west, CITY.north], [-14, CITY.south], -1, 0, ground, [UNDER_HOLES.cloister]);
  // East of the plaza the ground leaves room for the alley's own floor and for the canal.
  slab(L, [14, CITY.north], [CANAL.x0, -32], -1, 0, ground, [CRYPT_HOLES.graveyard, UNDER_HOLES.foundry]);
  L.box([22, -1, -32], [CANAL.x0, 0, -20], ground);
  L.box([14, -1, -20], [CANAL.x0, 0, CITY.south], ground);
  L.box([CANAL.x0, -1, CITY.north], [CANAL.x1, 0, CANAL.z0], ground);
  L.box([CANAL.x0, -1, CANAL.z1], [CANAL.x1, 0, CITY.south], ground);
  L.box([CANAL.x1, -1, CITY.north], [CITY.east, 0, CITY.south], ground);
  L.box([-14, -1, CITY.north], [14, 0, -97], ground);

  const zones = [
    ...CRYPT_ZONES,
    ...UNDER_ZONES,
    ...STACK_ZONES,
    ...PORTER_ZONES,
    ...CATHEDRAL_ZONES,
    ...WEST_ZONES,
    ...EAST_ZONES,
    ...NORTH_ZONES,
    ...RING_EAST_ZONES,
    ...RING_SOUTH_ZONES,
    ...RING_WEST_ZONES,
    ...CASTLE_ZONES,
    { min: [PLAZA_X + 0.4, -8, -28.5], max: [22, 11, -23.5], name: 'alley' },
    { min: [-15, 21, 7], max: [15, 60, 35], name: 'heights' },
    { min: [-14, -8, 6], max: [14, 60, 40], name: 'timber' },
    // The walls: the lower walk, the gallery and the towers.
    { min: [CITY.west - 10, 10.5, CITY.north - 10], max: [CITY.west, 60, CITY.south + 10], name: 'heights' },
    { min: [CITY.east, 10.5, CITY.north - 10], max: [CITY.east + 10, 60, CITY.south + 10], name: 'heights' },
    { min: [CITY.west - 10, 10.5, CITY.north - 10], max: [CITY.east + 10, 60, CITY.north], name: 'heights' },
    { min: [CITY.west - 10, 10.5, CITY.south], max: [-14, 60, CITY.south + 10], name: 'heights' },
    { min: [14, 10.5, CITY.south], max: [CITY.east + 10, 60, CITY.south + 10], name: 'heights' },
    // East of the plaza: the canal and its quays, the lanes round the cathedral and the
    // green behind it, the graveyard, and the foundry's yard.
    { ...grown(EAST, [50, -8, -110], [69, 40, 8]), name: 'canal' },
    { min: [WEST.x(-20), -8, CITY.north - 4], max: [EAST.x(19), 40, -97], name: 'close' },
    { min: [WEST.x(-20), -8, -97], max: [-13, 40, CATHEDRAL_Z], name: 'close' },
    { min: [13, -8, -97], max: [EAST.x(19), 40, CATHEDRAL_Z], name: 'close' },
    { min: [14, -8, CITY.north - 4], max: [CITY.east, 40, EAST.z(-64)], name: 'grave' },
    { min: [14, -8, EAST.z(-64)], max: [CITY.east, 40, CITY.south + 4], name: 'yard' },
    // West of it: the cloister, the market square, and the lanes round them.
    { ...grown(WEST, [-62, -8, -99], [-20, 40, -54]), name: 'cloister' },
    { ...grown(WEST, [-58, -8, -39], [-27, 40, -9]), name: 'market' },
    { min: [CITY.west, -8, CITY.north - 4], max: [-14, 40, CITY.south + 4], name: 'lanes' },
    // Outside the old wall: the moat and the basin, the castle and its ditch.
    { min: [-RING.moat.x - 1, -8, RING.moat.n - 1], max: [RING.rowA.x, -0.5, RING.moat.s + 1], name: 'canal' },
    { min: [RING.moat.x, -8, LEAT.z0 - 1], max: [RING.rowB.x + 1, -0.5, RACE.z1 + 1], name: 'canal' },
    { min: [CASTLE.ditch.x0, -8, CASTLE.inner.z0], max: [CASTLE.ditch.x1, 60, CASTLE.ditch.z1], name: 'close' },
    // The ring's four sides, each in the air of what is done there: the hospital's burial
    // ground and the lodge to the north, the basin to the east, the tenters to the west,
    // and to the south the tanners and the fair. The mills have the plain air.
    { min: [-RING.wall.x, -0.5, RING.wall.n], max: [-66, 60, RING.moat.n], name: 'grave' },
    { min: [-66, -0.5, RING.wall.n], max: [RING.wall.x, 60, RING.moat.n], name: 'close' },
    { min: [RING.moat.x, -0.5, RING.moat.n], max: [RING.wall.x, 60, RING.street.s], name: 'canal' },
    { min: [-RING.wall.x, -0.5, RING.moat.n], max: [-RING.moat.x, 60, RING.street.s], name: 'cloister' },
    { min: [-RING.wall.x, -0.5, RING.moat.s], max: [-30, 60, RING.wall.s], name: 'lanes' },
    { min: [-30, -0.5, RING.moat.s], max: [RING.moat.x, 60, RING.wall.s], name: 'market' },
  ];
  const inside = (z, x, y, zz) => x >= z.min[0] && x <= z.max[0] && y >= z.min[1] && y <= z.max[1] && zz >= z.min[2] && zz <= z.max[2];

  return {
    ...L.build(),
    spawn: { x: 0, y: 0, z: 26, yaw: 0 },
    bounds: { min: [-RING.wall.x - 1, -30, CASTLE.inner.z0 - 7], max: [RING.wall.x + 1, 80, RING.wall.s + 1] },
    // What lies within the outer walls, as rectangles [x0, z0, x1, z1]: the ring with the
    // old city inside it, the castle's ditch, and its two wards.
    footprint: [
      [-RING.wall.x, RING.wall.n, RING.wall.x, RING.wall.s],
      [CASTLE.ditch.x0 - 8, CASTLE.ditch.z0, CASTLE.ditch.x1 + 8, CASTLE.ditch.z1],
      [CASTLE.outer.x0, CASTLE.outer.z0, CASTLE.outer.x1, CASTLE.outer.z1],
      [CASTLE.inner.x0, CASTLE.inner.z0, CASTLE.inner.x1, CASTLE.inner.z1],
    ],
    zoneAt: (x, y, z) => (zones.find((zone) => inside(zone, x, y, z)) ?? { name: 'plaza' }).name,
  };
}
