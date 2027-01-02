// What the checks on one part of the ring share: the built world, a player to drive
// through it, and the ways of reporting. All coordinates here are the world's own.
// A file of checks ends with `finish()`.
import { CollisionWorld, newTrace } from '../src/collision.js';
import { PlayerController } from '../src/movement.js';
import { TUNING as T } from '../src/tuning.js';
import { buildWorld } from '../src/world/index.js';

export { T, newTrace };
export const IDLE = { forward: 0, strafe: 0, jumpPressed: false, crouchHeld: false, yaw: 0 };
export const NORTH = 0, WEST = Math.PI / 2, EAST = -Math.PI / 2, SOUTH = Math.PI; // yaw facing -Z, -X, +X, +Z
export const f = (n) => n.toFixed(2);
export const near = (a, b, within = 0.06) => Math.abs(a - b) < within;
export const where = (p) => `ended at ${f(p.px)}, ${f(p.py)}, ${f(p.pz)} (${p.state})`;
export const yawTo = (dx, dz) => Math.atan2(-dx, -dz);

export const level = buildWorld();
export const world = new CollisionWorld(level.brushes);

let failed = 0;
export function check(name, ok, detail) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
}

// Each group of checks runs on its own: a mistake in one is reported and the rest still run.
export function section(fn) {
  try {
    fn();
  } catch (e) {
    check('a group of checks ran to its end', false, `${e.message} ${(e.stack.split('\n').find((l) => l.includes('.test.js')) ?? '').trim()}`);
  }
}

export function finish() {
  console.log(failed ? `\n${failed} FAILED` : '\nall passed');
  process.exit(failed ? 1 : 0);
}

// Runs for `seconds`; `script(t, player)` gives the input for each tick. `each(player)`
// may return false to stop early.
export function run(player, seconds, script, each) {
  const ticks = Math.round(seconds / T.tick);
  for (let i = 0; i < ticks; i++) {
    player.step(T.tick, { ...IDLE, ...script(i * T.tick, player) });
    if (each && each(player) === false) break;
    player.events.length = 0;
  }
}

// A player standing at a point of the world, feet at `y`. Throws if that is inside a solid.
export function stand(x, y, z) {
  let p;
  try {
    p = new PlayerController(world, { x, y, z });
  } catch (e) {
    throw new Error(`${e.message}: ${f(x)}, ${y}, ${f(z)}`);
  }
  run(p, 0.3, () => ({}));
  return p;
}

// Runs a script until the player stands at `height` where `there` holds, or time runs out.
export function reach(player, seconds, script, height, there = () => true) {
  let done = false;
  run(player, seconds, script, (p) => {
    done = p.state === 'ground' && near(p.py, height) && there(p);
    return !done;
  });
  return done;
}

// Walks a player through a list of points [x, z], one after another, at a run.
export function follow(p, route, seconds) {
  let leg = 0;
  run(p, seconds, (t, pl) => {
    if (leg >= route.length) return {};
    const [x, z] = route[leg];
    const gap = Math.hypot(x - pl.px, z - pl.pz);
    if (gap < 0.3) leg++;
    return { yaw: yawTo(x - pl.px, z - pl.pz), forward: gap < 1.2 ? 0.5 : 1 };
  });
  return leg === route.length;
}

// The height of whatever is highest at (x, z), looking down from `from`.
export function topAt(x, z, from = 80) {
  const tr = newTrace();
  world.trace(x, from, z, x, -20, z, 0.02, 0.02, 0.02, tr);
  return tr.fraction >= 1 ? -Infinity : from - (from + 20) * tr.fraction;
}
