// Headless tests of the city's own routes: `node test/world.test.js`. Scripted players
// take each new way through the map, and random play runs from many starting points.
import { CollisionWorld, newTrace } from '../src/collision.js';
import { PlayerController } from '../src/movement.js';
import { TUNING as T } from '../src/tuning.js';
import { buildWorld } from '../src/world/index.js';
import { Doors } from '../src/doors.js';
import { mulberry32 } from '../src/rng.js';

const IDLE = { forward: 0, strafe: 0, jumpPressed: false, crouchHeld: false, yaw: 0 };
const NORTH = 0, WEST = Math.PI / 2, EAST = -Math.PI / 2, SOUTH = Math.PI; // yaw facing -Z, -X, +X, +Z
const f = (n) => n.toFixed(2);
const near = (a, b) => Math.abs(a - b) < 0.06;
const where = (p) => `ended at ${f(p.px)}, ${f(p.py)}, ${f(p.pz)} (${p.state})`;
let failed = 0;
function check(name, ok, detail) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
}

const level = buildWorld();
const world = new CollisionWorld(level.brushes);
const doors = new Doors(world, level.doors);

function run(player, seconds, script, each) {
  const ticks = Math.round(seconds / T.tick);
  for (let i = 0; i < ticks; i++) {
    player.step(T.tick, { ...IDLE, ...script(i * T.tick, player) });
    if (each && each(player) === false) break;
    player.events.length = 0;
  }
}
function at(x, y, z) {
  const p = new PlayerController(world, { x, y, z });
  run(p, 0.3, () => ({}));
  return p;
}
// Runs a script until the player stands at `height` where `there` holds, or time runs out.
function reach(player, seconds, script, height, there = () => true) {
  let done = false;
  run(player, seconds, script, (p) => {
    done = p.state === 'ground' && near(p.py, height) && there(p);
    return !done;
  });
  return done;
}
const eye = (p) => [p.px, p.py + T.eyeStand, p.pz];
const facing = (yaw) => [-Math.sin(yaw), 0, -Math.cos(yaw)];

// Climbs a shaft by kicking between its two x-facing walls. `door` is the wall the way
// out is in. Standing anywhere (the floor, a doorway on the way), it runs at the far wall
// and jumps; in the air it taps jump at each wall in turn. Once the next crossing would
// bring it within reach of the way out, it turns to face that wall and holds forward,
// which is how any edge is pulled up onto.
const RISE_PER_KICK = 1.4;
function climbShaft(player, { low, high, door, target, seconds, floor = 0 }) {
  let last = 0, final = false, backedOff = false;
  const doorSide = door === low ? -1 : 1;
  const out = doorSide < 0 ? WEST : EAST, across = doorSide < 0 ? EAST : WEST;
  return reach(player, seconds, (t, p) => {
    if (p.state === 'mantle') return { yaw: out, forward: 1 };
    if (p.state === 'ground') {
      last = doorSide;
      final = false;
      const lead = doorSide < 0 ? p.px - low : high - p.px;
      if (p.py < floor + 1) return { yaw: across, forward: 1, jumpPressed: lead > 0.75 };
      // In a doorway part-way up: back off for a run-up, then jump as the sill ends, so
      // as to reach the far wall while still rising.
      if (!backedOff && lead > -3) return { yaw: out, forward: 1 };
      backedOff = true;
      return { yaw: across, forward: 1, jumpPressed: lead > -0.05 };
    }
    backedOff = false;
    if (final) return { yaw: out, forward: 1 };
    const side = p.px < low + 0.62 ? -1 : p.px > high - 0.62 ? 1 : 0;
    const tap = p.state === 'air' && side !== 0 && side !== last;
    if (tap) {
      last = side;
      final = side !== doorSide && p.py + RISE_PER_KICK >= target - 3;
    }
    return { yaw: NORTH, jumpPressed: tap };
  }, target, (p) => (doorSide < 0 ? p.px < low + 0.25 : p.px > high - 0.25));
}

{
  // Something is underfoot everywhere: a probe dropped every half metre always lands.
  const probe = newTrace();
  const open = [];
  const { min, max } = level.bounds;
  for (let x = min[0] + 5.25; x < max[0] - 5; x += 0.5) {
    for (let z = min[2] + 5.25; z < max[2] - 5; z += 0.5) {
      if (z > 34 || (z > 8 && Math.abs(x) > 14)) continue; // outside the walls round the timber street
      world.trace(x, 70, z, x, -20, z, 0.05, 0.05, 0.05, probe);
      if (probe.fraction === 1) open.push(`${x},${z}`);
    }
  }
  check('there is ground under every part of the city', open.length === 0, open.length ? `${open.length} open spots, first at ${open[0]}` : '');
}

{
  const p = at(0.9, 0, -44);
  run(p, 1.2, () => ({ yaw: NORTH, forward: 1 }));
  const stopped = p.pz > -48.6;
  const leaf = doors.strike(eye(p), facing(NORTH), 2.6);
  run(p, 1.5, () => ({ yaw: NORTH, forward: 1 }));
  check('the cathedral door stops a runner, and one stroke opens it', stopped && leaf !== null && p.pz < -55, where(p));
  doors.restore();
}

{
  const p = at(-11.4, 0, -53);
  check('west aisle stair -> gallery (5.6 m)', reach(p, 4, () => ({ yaw: NORTH, forward: 1 }), 5.6, (pl) => pl.pz < -62.6), where(p));
  const q = at(11.4, 0, -94.8);
  check('east aisle stair -> gallery', reach(q, 4, () => ({ yaw: SOUTH, forward: 1 }), 5.6, (pl) => pl.pz > -85.4), where(q));
}

{
  // From the south gallery down the nave on the chandeliers, jumping on every landing.
  const p = at(0, 5.6, -52.6);
  let landings = 0, wasAir = false;
  run(p, 6, (t, pl) => ({ yaw: NORTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.pz < -54.5 && near(pl.py, 5.6) }), (pl) => {
    if (wasAir && pl.state === 'ground' && near(pl.py, 5.6) && pl.pz < -60) landings++;
    wasAir = pl.state === 'air';
  });
  check('gallery -> four chandeliers in a row, one jump each', landings === 4, `${landings} landings, ${where(p)}`);
}

{
  const p = at(8.4, 0, -50.25);
  check('east tower, floor -> wall passage by kicks (12.6 m)', climbShaft(p, { low: 7.6, high: 10.9, door: 7.6, target: 12.6, seconds: 14 }), where(p));
  check('passage doorway -> nave roof door by kicks (17.6 m)', climbShaft(p, { low: 7.6, high: 10.9, door: 7.6, target: 17.6, seconds: 14 }), where(p));
  run(p, 1.2, () => ({ yaw: WEST, forward: 1 }));
  check('the roof door opens onto the nave roof', p.state === 'ground' && p.px < 7 && p.py > 17, where(p));
}

{
  const p = at(-8.4, 0, -50.25);
  const up = climbShaft(p, { low: -10.9, high: -7.6, door: -7.6, target: 12.6, seconds: 14 });
  // Along the passage to its first window, then out along the beam that starts there.
  run(p, 6, (t, pl) => {
    if (pl.px < -4.6) return { yaw: EAST, forward: pl.px < -5.6 ? 1 : 0.4 };
    return { yaw: Math.atan2(-(-4 - pl.px), 1.5), forward: 0.6 };
  }, (pl) => pl.pz > -58);
  check('west tower -> wall passage -> out onto a roof beam', up && near(p.py, 12.6) && p.pz < -57 && Math.abs(p.px + 4) < 0.3, where(p));
}

{
  const p = at(51.2, 0, -60);
  check('foundry flue, floor -> roof door by kicks (10 m)', climbShaft(p, { low: 50.5, high: 53.5, door: 50.5, target: 10, seconds: 12 }), where(p));
  check('roof door -> rim of the flue by kicks (24 m)', climbShaft(p, { low: 50.5, high: 53.5, door: 50.5, target: 24, seconds: 20 }), where(p));
}

{
  // No roof is within a run-up of the street: the lowest eaves are 8 m. The ways up are
  // things that stand in the street for their own reasons.
  const runUp = (x0, z, yaw, near) => {
    const p = at(x0, 0, z);
    let highest = 0;
    run(p, 3, (t, pl) => ({ yaw, forward: 1, jumpPressed: pl.state === 'ground' && near(pl) }), (pl) => { highest = Math.max(highest, pl.py); });
    return highest;
  };
  const low = runUp(-36.5, -38, EAST, (pl) => pl.px > -28.9);
  check('a two-storey house (8 m) cannot be run up from the street', low < 7, `feet reached ${f(low)} m`);
  const tall = runUp(-49.5, -10.2, WEST, (pl) => pl.px < -56.1);
  check('nor a three-storey one (12 m)', tall < 7, `feet reached ${f(tall)} m`);

  const p = at(-33, 0, -34);
  const shed = reach(p, 3, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state === 'ground' && pl.px > -31.4 }), 3.2);
  let roofed = false;
  run(p, 3, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state === 'ground' && pl.py < 4 && pl.px > -28.6 }), (pl) => {
    roofed = pl.state === 'ground' && pl.py > 7.9 && pl.px > -27;
    return !roofed;
  });
  check('street -> shed (3.2 m) -> two-storey roof (8 m) by a run-up', shed && roofed, where(p));

  const q = at(-34.4, 0, -28.9);
  check('square -> arcade terrace (5.4 m) by a running start', reach(q, 3, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state === 'ground' && pl.px > -31.9 }), 5.4), where(q));

  // The scaffold on the tall house: stage by stage to a 16 m roof.
  const r = at(-50.5, 0, -37.2);
  const a1 = reach(r, 3, (t, pl) => ({ yaw: WEST, forward: 1, jumpPressed: pl.state === 'ground' && pl.px < -54.5 }), 4.4);
  const a2 = reach(r, 3, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.pz > -37.4 }), 8.4);
  const a3 = reach(r, 3, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.pz > -34.6 }), 12.4);
  const a4 = reach(r, 3, (t, pl) => ({ yaw: WEST, forward: 1, jumpPressed: pl.state === 'ground' }), 16);
  check('scaffold: street -> 4.4 -> 8.4 -> 12.4 -> four-storey roof (16 m)', a1 && a2 && a3 && a4, `${where(r)}, stages ${[a1, a2, a3, a4].map((v) => (v ? 1 : 0)).join('')}`);
}

{
  const p = at(56.5, -3.5, -20);
  check('canal floor -> quay by a jump and a pull-up', reach(p, 1.5, (t) => ({ yaw: WEST, forward: 1, jumpPressed: t === 0 }), 0), where(p));
}

{
  // South-west corner tower: round the stair to the top landing, then out onto the walk.
  const p = at(-74.5, 0, 2.55);
  const route = [[-67.45, 2.55], [-67.45, -4.55], [-74.55, -4.55], [-74.55, 2.2], [-74.55, 2.55], [-78, 2.55]];
  let leg = 0;
  run(p, 16, (t, pl) => {
    if (leg >= route.length) return {};
    const [x, z] = route[leg];
    const gap = Math.hypot(x - pl.px, z - pl.pz);
    if (gap < 0.3) leg++;
    return { yaw: Math.atan2(-(x - pl.px), -(z - pl.pz)), forward: gap < 1.5 ? 0.4 : 1 };
  });
  check('corner tower stair -> city wall walk (11 m)', leg === route.length && p.px < -76.4 && near(p.py, 11), `${where(p)}, leg ${leg}`);
}

{
  // Ledges at 6.4 to 6.5 m: out of reach of a run-up at a run (which gets a hand to
  // 5.85 m), within reach of one that leaves the ground at 16 m/s. Each stands beside a
  // slower, stepped way to the same place. The runner starts where the jump is made, so
  // that the speed given is the speed carried into the wall.
  const charge = (x, z, yaw, speed, jumpAt) => {
    const p = at(x, 0, z);
    const [dx, , dz] = facing(yaw);
    p.vx = dx * speed;
    p.vz = dz * speed;
    let top = 0;
    run(p, 2.5, (t, pl) => ({ yaw, forward: 1, jumpPressed: pl.state === 'ground' && pl.py < 0.1 && jumpAt(pl) }),
      (pl) => { top = Math.max(top, pl.py); return !(pl.state === 'ground' && pl.py > 6); });
    return { p, top };
  };
  const ledges = [
    ['sacristy (6.5 m)', -17.4, -53.4, EAST, (pl) => pl.px > -17.5],
    ['guardroom (6.5 m)', -18.3, 2.4, EAST, (pl) => pl.px > -18.4],
    ['store roof (foothold at 6.43 m)', 38.3, -14.9, SOUTH, (pl) => pl.pz > -15],
  ];
  for (const [name, x, z, yaw, jumpAt] of ledges) {
    const fast = charge(x, z, yaw, 16, jumpAt), plain = charge(x, z, yaw, 9, jumpAt);
    check(`${name}: reached by a run-up at 16 m/s`, fast.p.state === 'ground' && fast.p.py > 6, where(fast.p));
    check(`${name}: not reached at a run`, plain.top < 6, `feet reached ${f(plain.top)} m`);
  }
  const step = (x, y, z, yaw, height, there) => {
    const p = at(x, y, z);
    const ok = reach(p, 3, (t, pl) => ({ yaw, forward: 1, jumpPressed: pl.state === 'ground' }), height, there);
    return [ok, p];
  };
  const [b1, bp] = step(-16.3, 3.3, -56.3, EAST, 6.5);
  check('booth roof -> sacristy roof, the slow way', b1, where(bp));
  const aisle = at(-14.3, 6.5, -54.5);
  let onAisle = false;
  run(aisle, 3, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state === 'ground' && pl.py < 7 }), (pl) => {
    onAisle = pl.state === 'ground' && pl.py > 9.4 && pl.px > -13;
    return !onAisle;
  });
  check('sacristy roof -> cathedral west aisle roof', onAisle, where(aisle));
  const [s1, sp] = step(-15.2, 3.2, -0.8, SOUTH, 6.5);
  check('shed -> guardroom roof, the slow way', s1, where(sp));
  const [g1, gp] = step(-15.7, 6.5, 2.4, SOUTH, 11, (pl) => pl.pz > 4);
  check('guardroom roof -> lower wall walk (11 m)', g1, where(gp));
  const cp = at(48.5, 3.2, -14.4);
  let onStore = false;
  run(cp, 3, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.py < 4 }), (pl) => {
    onStore = pl.state === 'ground' && pl.py > 6 && pl.pz > -13;
    return !onStore;
  });
  check('crate stack -> store roof, the slow way', onStore, where(cp));
}

{
  // The wall. The lower walk is open to anyone: a flight goes up from the lane behind
  // the cathedral. The gallery on top of the curtain is not: the way up is a wall tower,
  // by kicks. From the gallery a mural stair comes back down to a gate barred on the inside.
  const p = at(-9.6, 0, -105.2);
  check('north lane -> flight up the wall -> lower walk (11 m)', reach(p, 6, () => ({ yaw: EAST, forward: 1 }), 11, (pl) => pl.px > 8), where(p));

  const q = at(-78.4, 11, -26);
  check('west wall tower: lower walk -> gallery by kicks (22 m)', climbShaft(q, { low: -80, high: -76.8, door: -80, target: 22, seconds: 16, floor: 11 }), where(q));

  const outside = at(-78, 11, -61);
  const blocked = doors.strike(eye(outside), facing(WEST), 2.6);
  run(outside, 1, () => ({ yaw: WEST, forward: 1 }));
  const shut = outside.px > -80;
  const inside = at(-82, 11, -61);
  const bar = doors.strike(eye(inside), facing(EAST), 2.6);
  run(inside, 1.5, () => ({ yaw: EAST, forward: 1 }));
  check('the gate on the walk cannot be struck open; cutting its bar from inside opens it', blocked === null && shut && bar !== null && inside.px > -79.5, where(inside));
  doors.restore();

  const r = at(-82, 11, -60.6);
  check('mural stair: gate landing -> gallery (22 m)', reach(r, 6, () => ({ yaw: SOUTH, forward: 1 }), 22, (pl) => pl.pz > -43.6), where(r));

  // The skilled way onto the cathedral: along the hoist stage on the north gallery and
  // off its end, onto the cathedral's north end, 7 m away.
  const s2 = at(3, 22, -112.6);
  let landed = false;
  run(s2, 4, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.pz > -104.4 }), (pl) => {
    landed = pl.state === 'ground' && pl.pz > -97.4 && pl.py > 16.9;
    return !landed;
  });
  check('north gallery -> leap from the hoist -> the cathedral roof', landed, where(s2));
}

{
  // From the ridge of the market hall: run down the east slope, drop into a slide once
  // moving, jump from the lip, and land on the arcade terrace across the street. (Sprinting over
  // the ridge instead throws the player clear of the slope, and the speed is never gained.)
  const p = at(-42, 11.2, -24);
  let top = 0;
  run(p, 5, (t, pl) => ({ yaw: EAST, forward: 1, crouchHeld: pl.speed > 6.2 && pl.px < -35.9, jumpPressed: pl.state !== 'air' && pl.px > -35.9 && pl.px < -34 }),
    (pl) => { top = Math.max(top, pl.speed); return !(pl.state === 'ground' && pl.px > -30); });
  check('market hall roof: slide, jump from the lip, land on the arcade terrace across the street', p.state === 'ground' && p.px > -30 && p.py > 5.3, `${where(p)}, top speed ${f(top)} m/s`);
}

{
  // The hidden way: down the stair in the west aisle, through the crypt, along the tunnel,
  // and up into the burial chapel across the lane.
  const p = at(-8.8, 0, -88);
  const route = [[-8.8, -96.5], [0, -96.5], [0, -84], [2, -82.6], [4.5, -82.6], [37, -82.6], [44.7, -82.6], [44.7, -78]];
  let leg = 0, lowest = 0;
  run(p, 20, (t, pl) => {
    if (leg >= route.length) return {};
    const [x, z] = route[leg];
    const gap = Math.hypot(x - pl.px, z - pl.pz);
    if (gap < 0.3) leg++;
    return { yaw: Math.atan2(-(x - pl.px), -(z - pl.pz)), forward: gap < 1.5 ? 0.5 : 1 };
  }, (pl) => { lowest = Math.min(lowest, pl.py); });
  check('cathedral aisle -> crypt -> tunnel -> chapel', leg === route.length && near(p.py, 0) && near(lowest, -4.3) && p.px > 44, `${where(p)}, leg ${leg}, lowest ${f(lowest)}`);
}

{
  // Two ways under the street that nothing above ground points to.
  const p = at(57, -3.5, -51.25);
  check('canal bed -> culvert -> up into the foundry', reach(p, 6, () => ({ yaw: WEST, forward: 1 }), 0, (pl) => pl.px < 40.6), where(p));
  const q = at(-43, 1.2, -77);
  let deepest = 0;
  const through = reach(q, 8, (t, pl) => ({ yaw: EAST, forward: pl.py < -4 ? 1 : 0 }), -4.3, (pl) => { deepest = Math.min(deepest, pl.py); return pl.px > -5; });
  check('cloister well -> down the shaft -> passage -> cathedral crypt', through, where(q));
  const back = at(-43, -4.3, -77);
  let top = -9;
  run(back, 4, (t, pl) => ({ yaw: WEST, forward: 1, jumpPressed: pl.state === 'ground' }), (pl) => { top = Math.max(top, pl.py); });
  check('the well cannot be jumped back out of', top < -0.5, `feet reached ${f(top)}`);
}

{
  // Random play from many places, doors shut and then all broken. Nothing may throw,
  // nobody may leave the city, and nobody may be held fast.
  const starts = [[0, 0, 26], [0, 0, -30], [0, 0, -60], [-9.6, 5.6, -70], [0, 12.6, -64], [-42, 0, -24], [-40, 0, -74], [-43, 0, -59],
    [-68, 0, -30], [-78, 11, -50], [40, 0, -22], [38, 0, -48], [61, -3.5, -50], [40, 0, -78], [44, 0, -7], [72, 12, -40], [0, 0, -101], [9.2, 0, -49.5], [0, -4.3, -86], [20, -4.3, -82.6], [-81.5, 22, -80], [40, 22, -112], [82, 22, -40]];
  const { min, max } = level.bounds;
  const problems = [];
  let top = 0, ticks = 0;
  for (const open of [false, true]) {
    if (open) for (const door of level.doors) if (!door.broken) { world.remove(door.brush); door.broken = true; }
    starts.forEach(([x, y, z], n) => {
      const rng = mulberry32(1000 + n + (open ? 500 : 0));
      const p = new PlayerController(world, { x, y, z });
      let input = { ...IDLE }, anchor = [x, y, z], held = 0;
      try {
        for (let i = 0; i < 120 * 90; i++) {
          if (i % 30 === 0) {
            input = { forward: rng() < 0.75 ? 1 : rng() < 0.5 ? -1 : 0, strafe: rng() < 0.3 ? (rng() < 0.5 ? 1 : -1) : 0, crouchHeld: rng() < 0.2, yaw: input.yaw + (rng() - 0.5) * 1.6 };
          }
          p.step(T.tick, { ...input, jumpPressed: rng() < 0.06 });
          p.events.length = 0;
          ticks++;
          top = Math.max(top, p.speed);
          if (p.px < min[0] || p.px > max[0] || p.py < min[1] || p.py > max[1] || p.pz < min[2] || p.pz > max[2]) throw new Error('left the city');
          if (Math.hypot(p.px - anchor[0], p.py - anchor[1], p.pz - anchor[2]) > 0.3) {
            anchor = [p.px, p.py, p.pz];
            held = 0;
          } else if (++held > 120 * 12) {
            throw new Error('held fast for 12 s');
          }
        }
      } catch (e) {
        problems.push(`${e.message} at ${f(p.px)}, ${f(p.py)}, ${f(p.pz)} (start ${x}, ${y}, ${z}${open ? ', doors open' : ''})`);
      }
    });
  }
  doors.restore();
  check('random play from 20 places, doors shut and open: nobody escapes or sticks', problems.length === 0,
    problems.length ? problems.slice(0, 4).join('; ') : `${(ticks / 120 / 60).toFixed(0)} minutes of play, top speed ${f(top)} m/s`);
}

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
