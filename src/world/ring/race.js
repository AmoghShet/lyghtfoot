import { wallLantern, archOver, ASHLAR } from '../kit.js';
import { RING, BED, STONE, MUD, LEAT, RACE } from './plan.js';

const COVERED = { ...STONE, hide: ['top'] };
const COPING = { ...ASHLAR, tint: 1.04 };

// The water's way out of the moat: the channel to the mills and the race between them,
// both dry, both at the moat's depth. Under the streets they are covered; the channel's
// open stretch and the race are walled to the street, with the moat's coping along the
// channel. What stands in the race is built with the south side.
export function buildRace(L) {
  const { x0, x1, z0, mouth: [m0, m1], open: [o0, o1], top } = LEAT, r = RACE, bank = RING.moat.x + 1;
  L.box([bank, BED - 1, z0 - 1], [x1 + 1, BED, r.z0 - 1], MUD);
  L.box([bank, BED - 1, r.z0 - 1], [r.x1 + 1, BED, r.z1 + 1], MUD);
  // The channel's walls: its north end, its west side from the mouth on, its east side.
  L.box([bank, BED, z0 - 1], [x1 + 1, -1, z0], COVERED);
  L.box([bank, BED, m1], [x0, -1, o0 - 1], COVERED);
  L.box([bank, BED, o0 - 1], [x0, 0, o1 + 1], STONE);
  L.box([bank, BED, o1 + 1], [x0, -1, r.z1], COVERED);
  L.box([x1, BED, z0], [x1 + 1, -1, o0 - 1], COVERED);
  L.box([x1, BED, o0 - 1], [x1 + 1, 0, o1 + 1], STONE);
  // The race's: north, south, and its end under the outer wall.
  L.box([x1 + 1, BED, r.z0 - 1], [r.head - 1, -1, r.z0], COVERED);
  L.box([r.head - 1, BED, r.z0 - 1], [r.x1, 0, r.z0], STONE);
  L.box([bank, BED, r.z1], [r.head - 1, -1, r.z1 + 1], COVERED);
  L.box([r.head - 1, BED, r.z1], [r.x1, 0, r.z1 + 1], STONE);
  L.box([r.x1, BED, r.z0 - 1], [r.x1 + 1, -1, r.z1 + 1], COVERED);
  // The covers, and a lintel wherever a covered stretch meets an open one.
  L.box([bank, top, m0], [x0, -1, m1], COVERED);
  L.box([x0, top, z0], [x1, -1, o0 - 1], COVERED);
  L.box([x0, top, o1 + 1], [x1, -1, r.z1], COVERED);
  L.box([x1, top, r.z0], [r.head - 1, -1, r.z1], COVERED);
  L.box([x0, top, o0 - 1], [x1, 0, o0], STONE);
  L.box([x0, top, o1], [x1, 0, o1 + 1], STONE);
  L.box([r.head - 1, top, r.z0], [r.head, 0, r.z1], STONE);
  archOver(L, 'z', [r.head - 1, r.head], [r.z0, r.z1], [BED, top], STONE);
  for (const x of [x0 - 0.4, x1]) L.box([x, 0, o0], [x + 0.4, 0.3, o1], COPING);
  // The rack at the race's head hangs where it was last raised, as the canal's grate does.
  L.box([r.head - 0.55, BED + 1.15, r.z0], [r.head - 0.45, top, r.z1], { tex: 'ironGate', fit: true, tint: 0.7 });
  wallLantern(L, x1, BED + 1.9, 22, -1, 0, { radius: 7 });
  wallLantern(L, (x0 + x1) / 2, BED + 1.9, r.z1, 0, -1, { radius: 7 });
}
