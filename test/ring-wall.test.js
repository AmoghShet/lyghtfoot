// The outer wall is the edge of the world: nothing beside it is a way onto it.
import { mulberry32 } from '../src/rng.js';
import { RING } from '../src/world/ring/plan.js';
import { WALL_EAVES } from '../src/world/ring/wall.js';
import { world, newTrace, stand, run, check, section, finish, f, EAST, WEST, NORTH, SOUTH } from './harness.js';

// A climber at the wall: a run-up, a kick near the top of it, and whatever else might
// get a body higher. Returns where it last stood at or above `height`, if it did.
function climb(start, yaws, seconds, rng, height) {
  const p = stand(...start);
  let which = 0, early = 0.05 + rng() * 0.6, again = 0, drift = 0, stood = null, top = p.py;
  run(p, seconds, (t, pl) => {
    const yaw = yaws[which % yaws.length];
    if (pl.state === 'ground') return { yaw, forward: 1, jumpPressed: t > 0.1 };
    if (again > 0) {
      again--;
      return { yaw, forward: 1, jumpPressed: true, strafe: drift };
    }
    if (pl.state === 'climb' && pl.climbTop - pl.py < early) {
      which++;
      early = 0.05 + rng() * 0.6;
      if (rng() < 0.4) {
        again = 1 + ((rng() * 40) | 0);
        drift = rng() < 0.5 ? 0 : rng() < 0.5 ? 1 : -1;
      }
      return { yaw, forward: 1, jumpPressed: true };
    }
    if (pl.state === 'air' && rng() < 0.03) return { yaw, forward: rng() < 0.8 ? 1 : -1, jumpPressed: true };
    return { yaw, forward: 1, strafe: rng() < 0.1 ? (rng() < 0.5 ? 1 : -1) : 0 };
  }, (pl) => {
    top = Math.max(top, pl.py);
    if (pl.state === 'ground' && pl.py >= height) stood = [pl.px, pl.py, pl.pz];
  });
  return { stood, top };
}

section(() => {
  // The wall is sheer to its eaves; a run-up and a pull-up reach 7 m, and a corner of two
  // walls a little more. So every place to stand within 8 m of its face and 17 m up or
  // more is tried, many times: the aqueduct's kerbs, where it goes through the wall
  // under its turret; the granary's roof, which runs up to the east wall in the corner;
  // the head of the hospital's bell tower. None gets feet within a pull-up of the eaves.
  const { x, n, s } = RING.rowB, rng = mulberry32(3), probe = newTrace(), places = [];
  const perch = (px, pz) => {
    world.trace(px, 60, pz, px, -10, pz, 0.3, 0.9, 0.3, probe);
    return probe.startSolid || probe.fraction === 1 ? -Infinity : 60 - 70 * probe.fraction - 0.9;
  };
  for (let a = -x + 1; a < x; a += 1) {
    for (const d of [0.6, 2, 4, 6, 7.6]) {
      for (const [z, out] of [[n + d, NORTH], [s - d, SOUTH]]) places.push([a, z, out, a > 0 ? EAST : WEST]);
    }
  }
  for (let a = n + 1; a < s; a += 1) {
    for (const d of [0.6, 2, 4, 6, 7.6]) {
      for (const [px, out] of [[-x + d, WEST], [x - d, EAST]]) places.push([px, a, out, a < (n + s) / 2 ? NORTH : SOUTH]);
    }
  }
  const high = places.map(([px, pz, a, b]) => [px, perch(px, pz), pz, a, b]).filter((p) => p[1] >= 17 && p[1] < WALL_EAVES - 3);
  const onto = [];
  let tries = 0, best = 0;
  for (const [px, py, pz, a, b] of high) {
    for (let i = 0; i < 8; i++) {
      const got = climb([px, py + 0.02, pz], i % 2 ? [a, b] : [a, a], 6, rng, WALL_EAVES - 0.1);
      tries++;
      best = Math.max(best, got.top);
      if (got.stood) onto.push(`from ${f(px)}, ${f(py)}, ${f(pz)} to ${got.stood.map(f).join(', ')}`);
    }
  }
  check('no place beside the outer wall is a way onto it, or comes within a pull-up of its eaves', high.length >= 20 && onto.length === 0 && best < WALL_EAVES - 2.3 - 1,
    onto.length ? onto.slice(0, 4).join(' | ') : `${tries} climbs from ${high.length} places 17 m up or more; the highest got feet to ${f(best)} m, and its eaves are at ${WALL_EAVES}`);
});

finish();
