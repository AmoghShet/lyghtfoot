// Headless level test: `node test/level.test.js`. Routes and random play on the real city.
import { CollisionWorld } from '../src/collision.js';
import { PlayerController } from '../src/movement.js';
import { TUNING as T } from '../src/tuning.js';
import { buildWorld } from '../src/world/index.js';
import { mulberry32 } from '../src/rng.js';

const IDLE = { forward: 0, strafe: 0, jumpPressed: false, crouchHeld: false, yaw: 0 };
const f = (n) => n.toFixed(2);
let failed = 0;
function check(name, ok, detail) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
}

const level = buildWorld();
const world = new CollisionWorld(level.brushes);
const LEFT = Math.PI / 2, RIGHT = -Math.PI / 2, BACK = Math.PI; // yaw facing -X, +X, +Z

function run(player, seconds, script, each) {
  const ticks = Math.round(seconds / T.tick);
  for (let i = 0; i < ticks; i++) {
    player.step(T.tick, { ...IDLE, ...script(i * T.tick, player) });
    if (each) each(player);
    player.events.length = 0;
  }
}

// Drops the player at a spot and lets them settle.
function at(x, y, z) {
  const p = new PlayerController(world, { x, y, z });
  run(p, 0.3, () => ({}));
  return p;
}

const jumpInto = (yaw) => (t) => ({ yaw, forward: 1, jumpPressed: t === 0 });
const where = (p) => `ended at ${f(p.px)}, ${f(p.py)}, ${f(p.pz)}`;
const near = (a, b) => Math.abs(a - b) < 0.05;

// Runs a leg until the player is standing at `height`, or time runs out.
function reach(player, seconds, script, height) {
  const ticks = Math.round(seconds / T.tick);
  for (let i = 0; i < ticks; i++) {
    player.step(T.tick, { ...IDLE, ...script(i * T.tick, player) });
    player.events.length = 0;
    if (player.state === 'ground' && near(player.py, height)) break;
  }
  run(player, 0.4, () => ({}));
  return player.state === 'ground' && near(player.py, height);
}

{
  const p = at(-1.2, 0, 15.8);
  check('street -> shed roof (3.2 m)', reach(p, 1.5, jumpInto(LEFT), 3.2), where(p));
  check('shed roof -> crate', reach(p, 1.5, () => ({ yaw: 0, forward: 1 }), 3.9), where(p));
  check('crate -> timber roof', reach(p, 1.5, jumpInto(LEFT), p.py + 99) || (p.py > 6.4 && p.px < -3.2), where(p));
}

{
  const p = at(1.2, 0, 11.8);
  check('street -> right shed roof', reach(p, 1.5, jumpInto(RIGHT), 3.2), where(p));
}

{
  const p = at(-4.9, 1.9, -9.5);
  check('crate stack -> scaffold (4.8 m)', reach(p, 1.5, jumpInto(LEFT), 4.8), where(p));
  check('scaffold -> plaza ledge (8 m)', reach(p, 1.5, jumpInto(LEFT), 8), where(p));
  check('ledge -> gatehouse top (11 m)', reach(p, 3, (t, pl) => ({ yaw: BACK, forward: 1, jumpPressed: pl.pz > 3.2 && pl.state === 'ground' }), 11), where(p));
  run(p, 0.25, () => ({ yaw: LEFT, forward: 1 }));
  check('gatehouse top -> plaza roof (14 m)', reach(p, 2, jumpInto(0), 14), where(p));
}

{
  // On the cathedral roof (however you got there): it is steep ground, climbable to the ridge.
  const p = at(-6.4, 18.5, -70);
  let peak = 0;
  const states = new Set();
  run(p, 5, () => ({ yaw: RIGHT, forward: 1 }), (pl) => { peak = Math.max(peak, pl.py); if (pl.px < -0.5) states.add(pl.state); });
  check('cathedral roof can be climbed to the ridge (24.5 m)', peak > 24.4 && states.size === 1 && states.has('ground'), `peak ${f(peak)} m, states ${[...states].join('/')}`);
}

{
  const p = at(4.6, 2.34, -37.2);
  check('carriage roof -> right scaffold', reach(p, 1.5, jumpInto(RIGHT), 4.8), where(p));
}

{
  // Up the alley: looking along it, tap jump at each wall in turn until over the north roof.
  const p = at(10.5, 0, -28 + T.hullHalf + 0.01);
  let last = 0;
  const done = reach(p, 12, (t, pl) => {
    const side = pl.pz < -28 + T.hullHalf + 0.3 ? -1 : pl.pz > -24 - T.hullHalf - 0.3 ? 1 : 0;
    const tap = t === 0 || (pl.state === 'air' && side !== 0 && side !== last && pl.py < 11.5);
    if (tap && t > 0) last = side;
    return { yaw: RIGHT, jumpPressed: tap };
  }, 12);
  check('alley floor -> roof by wall kicks (12 m)', done && p.pz > -24, where(p));
}

{
  // From the west ledge, wall-run across the face of the gatehouse to the east ledge.
  const p = at(-7.69, 8, 3.2);
  let ran = 0;
  run(p, 3.5, (t, pl) => ({ yaw: RIGHT, forward: 1, strafe: pl.state === 'wallrun' || t > 0.6 ? 0 : 1, jumpPressed: Math.abs(t - 0.1) < 1e-6 }),
    (pl) => { if (pl.state === 'wallrun') ran += T.tick; });
  check('wall run across the gatehouse, ledge to ledge', ran > 1 && p.px > 7 && p.py > 7.9, `${where(p)}, ran ${f(ran)} s`);
}

{
  // Random play on the real level: the hull must never end up inside geometry or outside it.
  const p = new PlayerController(world, level.spawn);
  const rng = mulberry32(99);
  let input = { ...IDLE }, error = null, maxSpeed = 0, maxY = 0;
  const states = new Set();
  try {
    for (let i = 0; i < 120 * 600; i++) {
      if (i % 30 === 0) {
        input = {
          forward: rng() < 0.75 ? 1 : rng() < 0.5 ? -1 : 0,
          strafe: rng() < 0.3 ? (rng() < 0.5 ? 1 : -1) : 0,
          crouchHeld: rng() < 0.2,
          yaw: input.yaw + (rng() - 0.5) * 1.6,
        };
      }
      p.step(T.tick, { ...input, jumpPressed: rng() < 0.06 });
      p.events.length = 0;
      states.add(p.state);
      maxSpeed = Math.max(maxSpeed, p.speed);
      maxY = Math.max(maxY, p.py);
      const { min, max } = level.bounds;
      if (p.py < min[1] || p.px < min[0] || p.px > max[0] || p.pz < min[2] || p.pz > max[2]) {
        throw new Error(`left the level at ${f(p.px)}, ${f(p.py)}, ${f(p.pz)}`);
      }
    }
  } catch (e) {
    error = e;
  }
  check('ten minutes of random play stays inside the level', !error,
    error ? error.message : `${level.brushes.length} solids, states ${[...states].join('/')}, top speed ${f(maxSpeed)} m/s, max height ${f(maxY)} m`);
}

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
