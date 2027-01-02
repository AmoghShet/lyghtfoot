import { wall, slab, ramp, octagon, SLAB, COBBLE } from './kit.js';
import { GATES, AQUEDUCT } from './perimeter.js';
import { RING, FACE, BED, WALL_TOP, STONE as ASHLAR_STONE, OUTER as OUTER_STONE, MUD, mass } from './ring.js';

// The castle, north of the ring on the line of the north gate, blocked out.
//
//   ditch        dry, between the ring's wall and the castle: 6 m of flat bed, then a
//                stone slope at 45 degrees up to the outer ward
//   outer ward   4 m above the town: gatehouse, stables, barracks, smithy, stores
//   inner ward   10 m above the town: the keep, the great hall, the chapel
//   the way      from the inner ward down through the inner gate, across the outer ward,
//                out by the gatehouse and the bridge, through the ring's wall and down
//                to the ring street: 10 m of fall
//   aqueduct     from the water tower in the outer ward, at the height of the old
//                wall's gallery, over the ditch, the ring and the moat to the turret on
//                the old north wall: it brought the water the canal and the moat held
const AXIS = GATES.north.at;
const WARD = 4, HIGH = 10;
export const CASTLE = {
  ditch: { x0: -70, x1: 88, z0: -237, z1: RING.wall.n, foot: -229 },
  outer: { x0: -70, x1: 88, z0: -285, z1: -237 },
  inner: { x0: -38, x1: 62, z0: -335, z1: -285 },
  keep: { x0: AXIS - 16, x1: AXIS + 16, z0: -329, z1: -297, top: 52 },
};
const T = 6;               // thickness of a curtain
// Every mass here stands on or in the ground: its underside is never seen.
const STONE = { ...ASHLAR_STONE, hide: ['bottom'] };
const OUTER = { ...OUTER_STONE, hide: ['bottom'] };
const PAVED = { ...STONE, faces: { top: { ...COBBLE, tint: 0.9 } } };
const FLAGGED = { ...STONE, faces: { top: { ...SLAB, tint: 0.8 }, slope: { ...SLAB, tint: 0.8 } } };
// A bridge or a channel is seen from underneath.
const DECK = { ...ASHLAR_STONE, faces: { top: { ...SLAB, tint: 0.8 } } };

function ditch(L) {
  const { x0, x1, z0, z1, foot } = CASTLE.ditch;
  L.box([x0, BED - 1, foot], [x1, BED, z1], MUD);
  ramp(L, { min: [x0, z0], max: [x1, foot], low: BED, high: WARD, rises: '-z', base: BED - 1 }, STONE);
  L.box([x0 - 8, BED - 1, z0], [x0, WALL_TOP, z1], OUTER);
  L.box([x1, BED - 1, z0], [x1 + 8, WALL_TOP, z1], OUTER);
  // The ring's wall carried down to the bed.
  L.box([x0, BED - 1, z1 - 1], [x1, -1, z1], OUTER);
  L.box([AXIS - 4, WARD - 0.6, -233], [AXIS + 4, WARD, z1], DECK);
}

function wards(L) {
  const o = CASTLE.outer, i = CASTLE.inner;
  L.box([o.x0, BED - 1, o.z0], [o.x1, WARD, o.z1], PAVED);
  L.box([o.x0, WARD, o.z0], [o.x0 + T, WALL_TOP, o.z1], OUTER);
  L.box([o.x1 - T, WARD, o.z0], [o.x1, WALL_TOP, o.z1], OUTER);
  L.box([o.x0 + T, WARD, o.z0], [i.x0, WALL_TOP, o.z0 + T], OUTER);
  L.box([i.x1, WARD, o.z0], [o.x1 - T, WALL_TOP, o.z0 + T], OUTER);
  // The front toward the town: a curtain 8 m above the ward, and the gatehouse, which
  // stands out into the ditch.
  L.box([o.x0 + T, WARD, o.z1 - T], [AXIS - 11, WARD + 8, o.z1], STONE);
  L.box([AXIS + 11, WARD, o.z1 - T], [o.x1 - T, WARD + 8, o.z1], STONE);
  L.box([AXIS - 11, BED - 1, o.z1], [AXIS + 11, WARD, -233], STONE);
  wall(L, { axis: 'x', at: -241, from: AXIS - 11, to: AXIS + 11, y0: WARD, y1: WARD + 12, thick: 16, style: ASHLAR_STONE,
    openings: [{ at: AXIS, w: 6, y0: WARD, y1: WARD + 5 }] });
  for (const [x0, z0, x1, z1, h, kind] of [[-60, -281, -28, -271, 6, 'board'], [-60, -259, -30, -249, 7, 'stone'], [8, -259, 30, -249, 5, 'brick'], [36, -281, 58, -271, 7, 'stone']]) {
    mass(L, [x0, z0, x1, z1], h, kind, WARD);
  }
  octagon(L, [20, -266], 1.2, WARD, WARD + 0.9, STONE);

  // The inner ward, with a slot in its front for the way up.
  slab(L, [i.x0, i.z0], [i.x1, i.z1], BED - 1, HIGH, PAVED, [[AXIS - 3, -291, AXIS + 3, i.z1]]);
  ramp(L, { min: [AXIS - 3, -291], max: [AXIS + 3, -271], low: WARD, high: HIGH, rises: '-z', base: BED - 1 }, FLAGGED);
  L.box([AXIS - 9, WARD, -293], [AXIS - 3, 18, -277], STONE);
  L.box([AXIS + 3, WARD, -293], [AXIS + 9, 18, -277], STONE);
  L.box([AXIS - 3, 14, -293], [AXIS + 3, 18, -277], ASHLAR_STONE);
  L.box([i.x0, HIGH, i.z0], [i.x0 + T, WALL_TOP, i.z1], OUTER);
  L.box([i.x1 - T, HIGH, i.z0], [i.x1, WALL_TOP, i.z1], OUTER);
  L.box([i.x0 + T, HIGH, i.z0], [i.x1 - T, WALL_TOP, i.z0 + T], OUTER);
  const k = CASTLE.keep;
  L.box([k.x0, HIGH, k.z0], [k.x1, k.top, k.z1], FLAGGED);
  mass(L, [10, -327, 54, -311], 14, 'stone', HIGH);   // the great hall
  mass(L, [26, -305, 48, -295], 12, 'stone', HIGH);   // the chapel
  for (const [x, z, y0] of [[o.x0, o.z1, BED - 1], [o.x1, o.z1, BED - 1], [o.x0, o.z0, BED - 1], [o.x1, o.z0, BED - 1], [i.x0, i.z0, WARD], [i.x1, i.z0, WARD]]) {
    L.box([x - 5.5, y0, z - 5.5], [x + 5.5, WALL_TOP + 4, z + 5.5], OUTER);
  }
}

// The way down to the town: level from the ring street to the back street, then up to
// the gate in the ring's wall.
function way(L) {
  ramp(L, { min: [AXIS - 6, RING.rowB.n], max: [AXIS + 6, RING.back.n], low: 0, high: WARD, rises: '-z', base: -1 }, { ...STONE, faces: { slope: { ...COBBLE, tint: 0.9 } } });
}

function aqueduct(L) {
  const a = AQUEDUCT, z0 = -279, z1 = -273.6, t = 0.8, top = 27, HEIGHT = 22;
  const stone = { ...ASHLAR_STONE, faces: { top: null } };
  // The water tower: a shaft climbed by kicking from wall to wall, a door at its foot,
  // and a doorway at the top onto the channel.
  wall(L, { axis: 'z', at: a - 2.7 + t / 2, from: z0, to: z1, y0: WARD, y1: top, thick: t, style: stone, openings: [{ at: (z0 + z1) / 2, w: 1.4, y0: WARD, y1: WARD + 2.6 }] });
  L.box([a + 2.7 - t, WARD, z0], [a + 2.7, top, z1], stone);
  L.box([a - 2.7 + t, WARD, z0], [a + 2.7 - t, top, z0 + t], stone);
  wall(L, { axis: 'x', at: z1 - t / 2, from: a - 2.7 + t, to: a + 2.7 - t, y0: WARD, y1: top, thick: t, style: stone, openings: [{ at: a, w: 2, y0: HEIGHT, y1: HEIGHT + 3 }] });
  L.box([a - 2.7, top, z0], [a + 2.7, top + 0.4, z1], ASHLAR_STONE);
  // Through the ring's wall the channel is the wall's own stone.
  L.box([a - 2, HEIGHT - 0.8, z1], [a + 2, HEIGHT, RING.wall.n], DECK);
  L.box([a - 2, HEIGHT - 0.8, RING.rowB.n], [a + 2, HEIGHT, FACE.n], DECK);
  for (const z of [-262, -250, -240, -228, -202, -190, -177, -166]) L.box([a - 2, BED - 1, z - 1], [a + 2, HEIGHT - 0.8, z + 1], STONE);
}

export function buildCastle(L) {
  L.roughly(() => {
    ditch(L);
    wards(L);
    way(L);
    aqueduct(L);
  });
}
