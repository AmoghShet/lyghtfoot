// The moat's way out: the channel from its east arm to the mills, and the race between them.
import { level, world, stand, run, follow, reach, check, section, finish, near, where, topAt, EAST, WEST, NORTH, SOUTH } from './harness.js';
import { LEAT, RACE } from '../src/world/ring/plan.js';

// Climbs between two walls that face along `axis` at `low` and `high`: a jump at the
// far wall, a tap at each in turn, and a pull-up onto the near one once its top is in reach.
function kickUp(p, axis, low, high, top, seconds = 12) {
  const [toHigh, toLow, along] = axis === 'x' ? [EAST, WEST, SOUTH] : [SOUTH, NORTH, EAST];
  const at = (pl) => (axis === 'x' ? pl.px : pl.pz);
  let last = 0, final = false, done = false;
  run(p, seconds, (t, pl) => {
    if (pl.state === 'mantle') return { yaw: toLow, forward: 1 };
    if (pl.state === 'ground') {
      last = -1;
      final = false;
      return { yaw: toHigh, forward: 1, jumpPressed: at(pl) - low > 0.75 };
    }
    if (final) return { yaw: toLow, forward: 1 };
    const side = at(pl) < low + 0.62 ? -1 : at(pl) > high - 0.62 ? 1 : 0;
    const tap = pl.state === 'air' && side !== 0 && side !== last;
    if (tap) {
      last = side;
      final = side === 1 && pl.py + 1.4 >= top - 2.2;
    }
    return { yaw: along, jumpPressed: tap };
  }, (pl) => !(done = pl.state === 'ground' && pl.py > top - 0.1));
  return done;
}

const mid = (LEAT.x0 + LEAT.x1) / 2, cut = (LEAT.open[0] + LEAT.open[1]) / 2, lane = (RACE.z0 + RACE.z1) / 2;

section(() => {
  // From the moat the channel is a walk: in at its mouth, south under the ring street,
  // and out under the sky between the stables and the mills.
  const p = stand(117, -4, 9.5);
  const walked = follow(p, [[mid, 9.5], [mid, cut]], 10);
  check('moat bed -> the mouth in its east bank -> the channel -> its open stretch', walked && near(p.py, -4), where(p));
  check('the channel is covered from the moat to its open stretch, and open there', near(topAt(mid, 20), 0) && near(topAt(mid, cut), -4), `${topAt(mid, 20).toFixed(2)}, ${topAt(mid, cut).toFixed(2)}`);
  // Its walls are a kick apart.
  const k = stand(LEAT.x0 + 0.6, -4, cut);
  check('the open stretch: bed -> the street by kicks between its walls', kickUp(k, 'x', LEAT.x0, LEAT.x1, 0), where(k));
});

section(() => {
  // The rack at the race's head hangs clear of the bed by a slide's height.
  const walker = stand(mid, -4, lane);
  run(walker, 3, () => ({ yaw: EAST, forward: 1 }));
  check("the rack at the race's head stops whoever walks at it", walker.px < RACE.head - 0.5, where(walker));
  const p = stand(mid, -4, cut);
  const under = reach(p, 8, (t, pl) => (pl.pz < lane - 0.4 ? { yaw: SOUTH, forward: 1 } : { yaw: EAST, forward: 1, crouchHeld: pl.px > RACE.head - 2.4 && pl.px < RACE.head + 1.5 }), -4, (pl) => pl.px > RACE.head + 2);
  const along = follow(p, [[139, 56], [148, lane], [157, 54], [RACE.x1 - 1.5, lane]], 10);
  check('the channel -> a slide under the rack -> the race -> past both wheels -> the sluice', under && along && near(p.py, -4), where(p));
});

section(() => {
  // Out of the race: where a bank stands on both sides, by kicks between its walls.
  for (const x of [RACE.head + 1.5, RACE.x1 - 2.2]) {
    const k = stand(x, -4, RACE.z0 + 0.6);
    check(`the race at x ${x}: bed -> the bank (1.2 m) by kicks`, kickUp(k, 'z', RACE.z0, RACE.z1, 1.2), where(k));
  }
  const lamps = level.lamps.filter((l) => l.y < 0 && l.x > 120 && l.z > 0);
  check('a lantern in each covered stretch of the channel', lamps.length === 2, `${lamps.length}`);
});

finish();
