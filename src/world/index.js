import { LevelBuilder } from '../level.js';
import { mulberry32 } from '../rng.js';
import { buildCore, PLAZA_X } from './core.js';
import { buildCathedral, CATHEDRAL_ZONES } from './cathedral.js';
import { buildPerimeter, CITY } from './perimeter.js';
import { buildWest, WEST_ZONES } from './west.js';
import { buildEast, EAST_ZONES, CANAL } from './east.js';
import { COBBLE, slab } from './kit.js';
import { buildCrypt, CRYPT_ZONES, CRYPT_HOLES } from './crypt.js';
import { buildUnder, UNDER_ZONES, UNDER_HOLES } from './under.js';

// The whole city: the first slice in the middle, the cathedral north of the plaza, and
// quarters either side, all inside the city wall.
export function buildWorld() {
  const L = new LevelBuilder();
  const rng = mulberry32(11);
  buildCore(L, rng);
  buildCathedral(L);
  buildPerimeter(L);
  buildWest(L, rng);
  buildEast(L, rng);
  buildCrypt(L);
  buildUnder(L);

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
    ...CATHEDRAL_ZONES,
    ...WEST_ZONES,
    ...EAST_ZONES,
    { min: [PLAZA_X + 0.4, -2, -28.5], max: [22, 11, -23.5], name: 'alley' },
    { min: [-14, -2, 6], max: [14, 60, 40], name: 'timber' },
    { min: [-76, -2, -106], max: [-14, 40, -52], name: 'cloister' },
    { min: [-76, -2, -52], max: [-14, 40, 4], name: 'market' },
  ];
  const inside = (z, x, y, zz) => x >= z.min[0] && x <= z.max[0] && y >= z.min[1] && y <= z.max[1] && zz >= z.min[2] && zz <= z.max[2];

  return {
    ...L.build(),
    spawn: { x: 0, y: 0, z: 26, yaw: 0 },
    bounds: { min: [CITY.west - 9, -30, CITY.north - 9], max: [CITY.east + 9, 80, 40] },
    zoneAt: (x, y, z) => (zones.find((zone) => inside(zone, x, y, z)) ?? { name: 'plaza' }).name,
  };
}
