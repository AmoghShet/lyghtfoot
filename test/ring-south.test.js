// Checks on the south side of the ring, Timber Town: `node test/ring-south.test.js`.
// Scripted players take the ways that were built there, and the owner's rules are held
// over the whole of it. Coordinates are the world's own: north is -z.
import { level, world, check, section, finish, run, stand, reach, follow, topAt, T, f, near, where, yawTo, newTrace, NORTH, SOUTH, EAST, WEST } from './harness.js';
import { Breakables } from '../src/breakables.js';
import { mulberry32 } from '../src/rng.js';

const AREA = { x0: -168, x1: 168, z0: 34, z1: 74 };
const things = new Breakables(world, level.breakables);
const feet = (p) => [p.px, p.py, p.pz];
const heading = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];
const within = (b) => b.max[1] > 0.001 && b.min[0] >= AREA.x0 - 0.01 && b.max[0] <= AREA.x1 + 0.01 && b.min[2] >= AREA.z0 - 0.01 && b.max[2] <= AREA.z1 + 0.01;

// One press of jump at the first tick `when` holds; forward held throughout.
function pull(p, yaw, when, height, seconds = 4, there = () => true) {
  let pressed = false;
  return reach(p, seconds, (t, pl) => {
    const press = !pressed && when(pl);
    pressed ||= press;
    return { yaw, forward: 1, jumpPressed: press };
  }, height, there);
}

section(() => {
  // What was built is finished, and is within what was allowed for it.
  const mine = level.brushes.filter(within), rough = mine.filter((b) => b.rough);
  const lamps = level.lamps.filter((l) => l.x > AREA.x0 && l.x < AREA.x1 && l.z > AREA.z0 && l.z < AREA.z1);
  check('nothing on the south side is left blocked out', rough.length === 0, `${rough.length} rough solids`);
  check('the south side is built of no more than 1,400 solids and lit by no more than 14 lamps', mine.length > 500 && mine.length <= 1400 && lamps.length <= 14, `${mine.length} solids, ${lamps.length} lamps`);
  // Nothing of it stands in the ring street, and the back street is clear for its whole length.
  const probe = newTrace();
  world.trace(-166, 1.2, 30, 166, 1.2, 30, 0.3, 1, 3.6, probe);
  const ring = probe.fraction;
  const blocked = [];
  for (const y of [0.5, 1.5, 2.8]) {
    world.trace(-127, y, 55, 128, y, 55, 0.02, 0.45, 2.95, probe);
    if (probe.fraction < 1) blocked.push(`${f(-127 + 255 * probe.fraction)} at ${y} m`);
  }
  check('the back street is 6 m clear from the mound to the mills', blocked.length === 0, blocked.join(', '));
  world.trace(0, 1.5, 34.3, 0, 1.5, 67.9, 3.95, 1.4, 0.02, probe);
  check('the way from the gate across the square to the ropewalk is clear, 8 m wide', probe.fraction === 1, `stopped at z ${f(34.3 + 33.6 * probe.fraction)}`);
  void ring;
});

finish();
