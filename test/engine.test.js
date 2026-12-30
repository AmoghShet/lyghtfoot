// Headless engine tests: `node test/engine.test.js`. Doors, lamp light and the level builder.
import { CollisionWorld, newTrace } from '../src/collision.js';
import { PlayerController } from '../src/movement.js';
import { TUNING as T } from '../src/tuning.js';
import { LevelBuilder } from '../src/level.js';
import { Breakables } from '../src/breakables.js';

let failed = 0;
function check(name, ok, detail) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
}
const f = (n) => n.toFixed(2);
const STONE = { tex: 'ashlar', tile: 2 };

// A room on the -z side of a wall at z = 0, with a doorway 1.4 m wide and a door in it.
// The street is on the +z side. One lamp hangs in the room.
function room() {
  const L = new LevelBuilder();
  L.box([-20, -1, -20], [20, 0, 0], { tex: 'plank', tile: 2 });        // room floor
  L.box([-20, -1, 0.3], [20, 0, 20], { tex: 'cobble', tile: 2 });      // street
  L.box([-20, -1, 0], [20, 0, 0.3], STONE);                            // threshold
  L.box([-20, 0, 0], [-0.7, 4, 0.3], STONE);
  L.box([0.7, 0, 0], [20, 4, 0.3], STONE);
  L.box([-0.7, 2.4, 0], [0.7, 4, 0.3], STONE);                         // lintel
  L.box([-20, 4, -20], [20, 4.3, 0.3], STONE);                         // ceiling
  L.door([-0.7, 0, 0.05], [0.7, 2.4, 0.25], { tex: 'doorLeaf', fit: true });
  L.lamp(0, 2.6, -4, 9, [1, 0.8, 0.5]);
  return L.build();
}

function run(player, seconds, input) {
  for (let i = 0; i < Math.round(seconds / T.tick); i++) {
    player.step(T.tick, { forward: 0, strafe: 0, jumpPressed: false, crouchHeld: false, yaw: 0, ...input });
    player.events.length = 0;
  }
}

// Lamp numbers on the surfaces of one texture whose centre passes `where`.
function lampsOn(level, tex, where) {
  const out = new Set();
  for (const chunk of level.chunks) {
    const g = chunk.groups.get(tex);
    if (!g) continue;
    for (let v = 0; v < g.pos.length / 3; v++) {
      if (!where(g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2])) continue;
      for (let k = 0; k < 8; k++) if (g.lamps[v * 8 + k] >= 0) out.add(g.lamps[v * 8 + k]);
    }
  }
  return out.size;
}

{
  const level = room();
  const world = new CollisionWorld(level.brushes);
  const doors = new Breakables(world, level.breakables);
  const feet = (p) => [p.px, p.py, p.pz];
  const NORTH = [0, -1]; // yaw 0 faces -z, into the room

  const p = new PlayerController(world, { x: 0, y: 0, z: 6 });
  run(p, 2, { forward: 1 });
  check('a closed door stops the player', p.pz > 0.5 && p.speed < 0.5, `z ${f(p.pz)}`);

  check('a stroke from too far away does nothing', doors.strike([0, 0, 6], NORTH).length === 0);
  check('a stroke aimed at the wall beside the door does nothing', doors.strike([4, 0, 1], NORTH).length === 0);

  const broken = doors.strike(feet(p), NORTH);
  check('a stroke at the door breaks it', broken[0] === level.breakables[0] && broken[0].broken);
  run(p, 1, { forward: 1 });
  check('the player can then run through the doorway', p.pz < -3, `z ${f(p.pz)}`);

  const q = new PlayerController(world, { x: 0, y: 0, z: 8 });
  for (let i = 0; i < 400; i++) {
    q.step(T.tick, { forward: 1, strafe: 0, jumpPressed: false, crouchHeld: false, yaw: 0 });
    if (q.pz < -1) break;
  }
  check('an open doorway costs no speed', q.pz < -1 && q.speed > T.groundSpeed - 0.2, `${f(q.speed)} m/s`);

  doors.restore();
  const pillar = new LevelBuilder().box([-0.4, 0, 1], [0.4, 3, 1.4], null);
  world.add(pillar);
  check('a stroke cannot reach a door through something solid', doors.strike([0, 0, 2.6], NORTH).length === 0);
  world.remove(pillar);
  const r = new PlayerController(world, { x: 0, y: 0, z: 6 });
  run(r, 2, { forward: 1 });
  check('doors come back on restart', r.pz > 0.5, `z ${f(r.pz)}`);
}

{
  const level = room();
  check('a lamp lights the floor of its own room', lampsOn(level, 'plank', () => true) === 1);
  check('a lamp does not light the street through the wall', lampsOn(level, 'cobble', (x) => Math.abs(x) > 3) === 0);
  check('nor the outside face of that wall', lampsOn(level, 'ashlar', (x, y, z) => z > 0.29 && y < 4 && Math.abs(x) > 3) === 0);
  check('light does fall through the doorway onto the street', lampsOn(level, 'cobble', (x, y, z) => Math.abs(x) < 1 && z < 1.5) === 1);
  check('it does light the inside face', lampsOn(level, 'ashlar', (x, y, z) => z < 0.01 && y > 0 && y < 4) === 1);
}

{
  const L = new LevelBuilder();
  L.box([-5, -1, -5], [5, 0, 5], STONE);
  L.box([-1, 0, -1], [1, 2, 1], STONE);
  L.lamp(0, 1, 0, 6, [1, 1, 1]);
  let message = '';
  try {
    L.build();
  } catch (e) {
    message = e.message;
  }
  check('a lamp placed inside a solid is refused', message.includes('inside a solid'), message);
}

{
  // Many solids: sweeps must still find exactly what a plain scan finds.
  const L = new LevelBuilder();
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1500; i++) {
    const x = rnd() * 300 - 150, y = rnd() * 20, z = rnd() * 300 - 150;
    L.box([x, y, z], [x + 0.5 + rnd() * 12, y + 0.5 + rnd() * 6, z + 0.5 + rnd() * 12], null);
  }
  const world = new CollisionWorld(L.brushes);
  const plain = new CollisionWorld([]);
  plain.near = () => L.brushes;
  const a = newTrace(), b = newTrace();
  let differ = 0;
  for (let i = 0; i < 4000; i++) {
    const s = [rnd() * 300 - 150, rnd() * 30, rnd() * 300 - 150];
    const e = [s[0] + rnd() * 40 - 20, s[1] + rnd() * 10 - 5, s[2] + rnd() * 40 - 20];
    world.trace(...s, ...e, 0.3, 0.9, 0.3, a);
    plain.trace(...s, ...e, 0.3, 0.9, 0.3, b);
    if (a.fraction !== b.fraction || a.startSolid !== b.startSolid) differ++;
  }
  check('the collision grid gives the same answers as testing every solid', differ === 0, `${differ} of 4000 sweeps differ`);
}

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
