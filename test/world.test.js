// Headless tests of the city's own routes: `node test/world.test.js`. Scripted players
// take each new way through the map, and random play runs from many starting points.
import { CollisionWorld, newTrace } from '../src/collision.js';
import { PlayerController } from '../src/movement.js';
import { TUNING as T } from '../src/tuning.js';
import { buildWorld } from '../src/world/index.js';
import { Doors } from '../src/doors.js';
import { mulberry32 } from '../src/rng.js';
import { ZONES, airAround } from '../src/air.js';
import { toWorld, toPlan } from './planview.js';
import { TUNNEL } from '../src/world/crypt.js';
import { WELL } from '../src/world/under.js';
import { CATSLIDE, STACK } from '../src/world/stack.js';

const IDLE = { forward: 0, strafe: 0, jumpPressed: false, crouchHeld: false, yaw: 0 };
const NORTH = 0, WEST = Math.PI / 2, EAST = -Math.PI / 2, SOUTH = Math.PI; // yaw facing -Z, -X, +X, +Z
const f = (n) => n.toFixed(2);
const near = (a, b) => Math.abs(a - b) < 0.06;
const where = (p) => `ended at ${f(p.x)}, ${f(p.py)}, ${f(p.z)} on the plan (${p.state})`;
let failed = 0;
function check(name, ok, detail) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
}

// Each group of checks runs on its own: a mistake in one is reported and the rest still run.
function section(fn) {
  try {
    fn();
  } catch (e) {
    check('a group of checks ran to its end', false, `${e.message} ${(e.stack.split('\n').find((l) => l.includes('world.test.js')) ?? '').trim()}`);
  }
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
// A player standing at a point of the plan. Its `x` and `z` read back where it is on the
// plan, which is what every route script below steers by.
function at(x, y, z) {
  const [wx, wz] = toWorld(x, z);
  return stand(wx, y, wz);
}
// The same, at a point of the world as it now is.
function stand(wx, y, wz) {
  let p;
  try {
    p = new PlayerController(world, { x: wx, y, z: wz });
  } catch (e) {
    throw new Error(`${e.message}: ${f(wx)}, ${y}, ${f(wz)} in the world`);
  }
  Object.defineProperties(p, { x: { get: () => toPlan(p.px, p.pz)[0] }, z: { get: () => toPlan(p.px, p.pz)[1] } });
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
// Walks a player through a list of points of the world, one after another.
function follow(p, route, seconds) {
  let leg = 0;
  run(p, seconds, (t, pl) => {
    if (leg >= route.length) return {};
    const [x, z] = route[leg];
    const gap = Math.hypot(x - pl.px, z - pl.pz);
    if (gap < 0.3) leg++;
    return { yaw: Math.atan2(-(x - pl.px), -(z - pl.pz)), forward: gap < 1.2 ? 0.5 : 1 };
  });
  return leg === route.length;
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
      const lead = doorSide < 0 ? p.x - low : high - p.x;
      if (p.py < floor + 1) return { yaw: across, forward: 1, jumpPressed: lead > 0.75 };
      // In a doorway part-way up: back off for a run-up, then jump as the sill ends, so
      // as to reach the far wall while still rising.
      if (!backedOff && lead > -3) return { yaw: out, forward: 1 };
      backedOff = true;
      return { yaw: across, forward: 1, jumpPressed: lead > -0.05 };
    }
    backedOff = false;
    if (final) return { yaw: out, forward: 1 };
    const side = p.x < low + 0.62 ? -1 : p.x > high - 0.62 ? 1 : 0;
    const tap = p.state === 'air' && side !== 0 && side !== last;
    if (tap) {
      last = side;
      final = side !== doorSide && p.py + RISE_PER_KICK >= target - 3;
    }
    return { yaw: NORTH, jumpPressed: tap };
  }, target, (p) => (doorSide < 0 ? p.x < low + 0.25 : p.x > high - 0.25));
}

section(() => {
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
});

section(() => {
  // A runner steps over anything up to 0.35 m and vaults anything from 0.45 m. Between
  // the two is a dead stop, so nothing standing in the street is that high: scanned at
  // every quarter metre, no place has more than the odd spot (the flank of a stair or a
  // slope passes through that height somewhere).
  const probe = newTrace();
  const { min, max } = level.bounds;
  const x0 = min[0] + 6, z0 = min[2] + 6, nx = Math.floor((max[0] - min[0] - 12) * 4), nz = Math.floor((max[2] - min[2] - 12) * 4);
  const top = new Float32Array(nx * nz).fill(NaN);
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const x = x0 + (i + 0.5) / 4, z = z0 + (j + 0.5) / 4;
      world.trace(x, 2.4, z, x, -0.5, z, 0.04, 0.04, 0.04, probe);
      if (!probe.startSolid && probe.fraction < 1 && probe.ny >= T.walkableY) top[i * nz + j] = 2.36 - 2.9 * probe.fraction;
    }
  }
  const places = new Map();
  for (let i = 1; i < nx; i++) {
    for (let j = 1; j < nz; j++) {
      const h = top[i * nz + j];
      for (const g of [top[(i - 1) * nz + j], top[i * nz + j - 1]]) {
        const rise = Math.abs(h - g);
        if (Math.min(h, g) < 0.36 && rise > 0.36 && rise < 0.445) {
          const key = `${Math.round((x0 + i / 4) / 3) * 3}, ${Math.round((z0 + j / 4) / 3) * 3}`;
          places.set(key, (places.get(key) ?? 0) + 1);
        }
      }
    }
  }
  const worst = [...places].filter(([, n]) => n > 2);
  check('nothing in the street is too tall to step over yet too low to vault', worst.length === 0, worst.length ? `${worst.length} places, first near ${worst[0][0]}` : '');
});

section(() => {
  // Out of doors the air drifts from one district's to the next: no step of a metre, at
  // street level or on the walls, changes the fog's colour by more than a few parts in a
  // hundred. (An enclosed place keeps its own air; its door is crossed over time instead.)
  const open = (x, y, z) => !ZONES[level.zoneAt(x, y, z)].enclosed;
  const { min, max } = level.bounds;
  let worst = 0, spot = '';
  for (const y of [0, 11, 22]) {
    let row = [];
    for (let x = min[0] + 2; x < max[0] - 2; x++) {
      const next = [];
      for (let z = min[2] + 2, i = 0; z < max[2] - 2; z++, i++) {
        const here = open(x, y, z) ? [...airAround(level.zoneAt, x, y, z).tint] : null;
        next.push(here);
        for (const other of [next[i - 1], row[i]]) {
          if (!here || !other) continue;
          const step = Math.max(...here.map((v, k) => Math.abs(v - other[k])));
          if (step > worst) [worst, spot] = [step, `${x}, ${y}, ${z}`];
        }
      }
      row = next;
    }
  }
  check('out of doors the fog never changes colour abruptly from one metre to the next', worst < 0.08, `largest step ${worst.toFixed(3)} at ${spot}`);
});

section(() => {
  const p = at(0.9, 0, -44);
  run(p, 1.2, () => ({ yaw: NORTH, forward: 1 }));
  const stopped = p.z > -48.6;
  const leaf = doors.strike(eye(p), facing(NORTH), 2.6);
  run(p, 1.5, () => ({ yaw: NORTH, forward: 1 }));
  check('the cathedral door stops a runner, and one stroke opens it', stopped && leaf !== null && p.z < -55, where(p));
  doors.restore();
});

section(() => {
  const p = at(-11.4, 0, -53);
  check('west aisle stair -> gallery (5.6 m)', reach(p, 4, () => ({ yaw: NORTH, forward: 1 }), 5.6, (pl) => pl.z < -62.6), where(p));
  const q = at(11.4, 0, -94.8);
  check('east aisle stair -> gallery', reach(q, 4, () => ({ yaw: SOUTH, forward: 1 }), 5.6, (pl) => pl.z > -85.4), where(q));
});

section(() => {
  // From the south gallery down the nave on the chandeliers, jumping on every landing.
  const p = at(0, 5.6, -52.6);
  let landings = 0, wasAir = false;
  run(p, 6, (t, pl) => ({ yaw: NORTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.z < -54.5 && near(pl.py, 5.6) }), (pl) => {
    if (wasAir && pl.state === 'ground' && near(pl.py, 5.6) && pl.z < -60) landings++;
    wasAir = pl.state === 'air';
  });
  check('gallery -> four chandeliers in a row, one jump each', landings === 4, `${landings} landings, ${where(p)}`);
});

section(() => {
  const p = at(8.4, 0, -50.25);
  check('east tower, floor -> wall passage by kicks (12.6 m)', climbShaft(p, { low: 7.6, high: 10.9, door: 7.6, target: 12.6, seconds: 14 }), where(p));
  check('passage doorway -> nave roof door by kicks (17.6 m)', climbShaft(p, { low: 7.6, high: 10.9, door: 7.6, target: 17.6, seconds: 14 }), where(p));
  run(p, 1.2, () => ({ yaw: WEST, forward: 1 }));
  check('the roof door opens onto the nave roof', p.state === 'ground' && p.x < 7 && p.py > 17, where(p));
});

section(() => {
  const p = at(-8.4, 0, -50.25);
  const up = climbShaft(p, { low: -10.9, high: -7.6, door: -7.6, target: 12.6, seconds: 14 });
  // Along the passage to its first window, then out along the beam that starts there.
  run(p, 6, (t, pl) => {
    if (pl.x < -4.6) return { yaw: EAST, forward: pl.x < -5.6 ? 1 : 0.4 };
    return { yaw: Math.atan2(-(-4 - pl.x), 1.5), forward: 0.6 };
  }, (pl) => pl.z > -58);
  check('west tower -> wall passage -> out onto a roof beam', up && near(p.py, 12.6) && p.z < -57 && Math.abs(p.x + 4) < 0.3, where(p));
});

section(() => {
  const p = at(51.2, 0, -60);
  check('foundry flue, floor -> roof door by kicks (10 m)', climbShaft(p, { low: 50.5, high: 53.5, door: 50.5, target: 10, seconds: 12 }), where(p));
  check('roof door -> rim of the flue by kicks (24 m)', climbShaft(p, { low: 50.5, high: 53.5, door: 50.5, target: 24, seconds: 20 }), where(p));
});

section(() => {
  // No roof is within a run-up of the street: the lowest eaves are 8 m. The ways up are
  // things that stand in the street for their own reasons.
  const runUp = (x0, z, yaw, near) => {
    const p = at(x0, 0, z);
    let highest = 0;
    run(p, 3, (t, pl) => ({ yaw, forward: 1, jumpPressed: pl.state === 'ground' && near(pl) }), (pl) => { highest = Math.max(highest, pl.py); });
    return highest;
  };
  const low = runUp(-36.5, -38, EAST, (pl) => pl.x > -28.9);
  check('a two-storey house (8 m) cannot be run up from the street', low < 7, `feet reached ${f(low)} m`);
  const tall = runUp(-49.5, -10.2, WEST, (pl) => pl.x < -56.1);
  check('nor a three-storey one (12 m)', tall < 7, `feet reached ${f(tall)} m`);

  const p = at(-33, 0, -34);
  const shed = reach(p, 3, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state === 'ground' && pl.x > -31.4 }), 3.2);
  let roofed = false;
  run(p, 3, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state === 'ground' && pl.py < 4 && pl.x > -28.6 }), (pl) => {
    roofed = pl.state === 'ground' && pl.py > 7.9 && pl.x > -27;
    return !roofed;
  });
  check('street -> shed (3.2 m) -> two-storey roof (8 m) by a run-up', shed && roofed, where(p));

  const q = at(-34.4, 0, -28.9);
  check('square -> arcade terrace (5.4 m) by a running start', reach(q, 3, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state === 'ground' && pl.x > -31.9 }), 5.4), where(q));

  // The scaffold on the tall house: stage by stage to a 16 m roof.
  const r = at(-50.5, 0, -37.2);
  const a1 = reach(r, 3, (t, pl) => ({ yaw: WEST, forward: 1, jumpPressed: pl.state === 'ground' && pl.x < -54.5 }), 4.4);
  const a2 = reach(r, 3, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.z > -37.4 }), 8.4);
  const a3 = reach(r, 3, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.z > -34.6 }), 12.4);
  const a4 = reach(r, 3, (t, pl) => ({ yaw: WEST, forward: 1, jumpPressed: pl.state === 'ground' }), 16);
  check('scaffold: street -> 4.4 -> 8.4 -> 12.4 -> four-storey roof (16 m)', a1 && a2 && a3 && a4, `${where(r)}, stages ${[a1, a2, a3, a4].map((v) => (v ? 1 : 0)).join('')}`);
});

section(() => {
  const p = at(56.5, -3.5, -20);
  check('canal floor -> quay by a jump and a pull-up', reach(p, 1.5, (t) => ({ yaw: WEST, forward: 1, jumpPressed: t === 0 }), 0), where(p));
});

section(() => {
  // South-west corner tower: round the stair to the top landing, then out onto the walk.
  const p = at(-74.5, 0, 2.55);
  const route = [[-67.45, 2.55], [-67.45, -4.55], [-74.55, -4.55], [-74.55, 2.2], [-74.55, 2.55], [-78, 2.55]];
  let leg = 0;
  run(p, 16, (t, pl) => {
    if (leg >= route.length) return {};
    const [x, z] = route[leg];
    const gap = Math.hypot(x - pl.x, z - pl.z);
    if (gap < 0.3) leg++;
    return { yaw: Math.atan2(-(x - pl.x), -(z - pl.z)), forward: gap < 1.5 ? 0.4 : 1 };
  });
  check('corner tower stair -> city wall walk (11 m)', leg === route.length && p.x < -76.4 && near(p.py, 11), `${where(p)}, leg ${leg}`);
});

section(() => {
  // Ledges at 6.05 m: out of reach of a run-up at a run (which gets a hand to 5.85 m),
  // within reach of one made straight out of a slide, which leaves the ground at
  // 12.5 m/s. Each stands beside a slower, stepped way to the same place. The runner
  // comes 12 m down the street and starts the move 3 m from the wall: crouch, and jump
  // on the next tick.
  const LEDGE = 6.05;
  const runUp = (x, z, yaw, slide, inWorld, back = 12) => {
    const [dx, , dz] = facing(yaw);
    const p = (inWorld ? stand : at)(x - dx * back, 0, z - dz * back);
    let top = 0, jumped = false;
    run(p, 5, (t, pl) => {
      const [hx, hz] = inWorld ? [pl.px, pl.pz] : [pl.x, pl.z];
      const go = !jumped && (x - hx) * dx + (z - hz) * dz < 3;
      const jump = go && pl.state === (slide ? 'slide' : 'ground');
      jumped ||= jump;
      return { yaw, forward: 1, crouchHeld: go && slide, jumpPressed: jump };
    }, (pl) => { top = Math.max(top, pl.py); return !(pl.state === 'ground' && pl.py > 5.5); });
    return { p, top };
  };
  // The sacristy is met from the west, across the lane beside the cathedral, which is all
  // the run there is; the guardroom from the west, along the south lane; the store from
  // the yard. The first two stand against the middle of the city, so they are given as
  // they are in the world.
  const ledges = [
    ['sacristy (6.05 m)', -15.8, -53.6, EAST, true, 4.2],
    ['guardroom (6.05 m)', -16.7, 2.4, EAST, true, 12],
    ['store roof (foothold just over 6 m)', 38.3, -13.3, SOUTH, false, 12],
  ];
  for (const [name, x, z, yaw, inWorld, back] of ledges) {
    const fast = runUp(x, z, yaw, true, inWorld, back), plain = runUp(x, z, yaw, false, inWorld, back);
    check(`${name}: reached by a run-up out of a slide`, fast.p.state === 'ground' && fast.p.py > 5.5, where(fast.p));
    check(`${name}: not reached at a run`, plain.top < 5.5, `feet reached ${f(plain.top)} m`);
  }
  const step = (x, y, z, yaw, height, there) => {
    const p = at(x, y, z);
    const ok = reach(p, 3, (t, pl) => ({ yaw, forward: 1, jumpPressed: pl.state === 'ground' }), height, there);
    return [ok, p];
  };
  const [b1, bp] = step(-16.3, 3.3, -56.3, EAST, LEDGE);
  check('booth roof -> sacristy roof, the slow way', b1, where(bp));
  const aisle = at(-14.3, LEDGE, -54.5);
  let onAisle = false;
  run(aisle, 3, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state === 'ground' && pl.py < 7 }), (pl) => {
    onAisle = pl.state === 'ground' && pl.py > 9.4 && pl.x > -13;
    return !onAisle;
  });
  check('sacristy roof -> cathedral west aisle roof', onAisle, where(aisle));
  const [s1, sp] = step(-15.2, 3.2, -0.8, SOUTH, LEDGE);
  check('shed -> guardroom roof, the slow way', s1, where(sp));
  const [g1, gp] = step(-15.7, LEDGE, 2.4, SOUTH, 11, (pl) => pl.z > 4);
  check('guardroom roof -> lower wall walk (11 m)', g1, where(gp));
  const cp = at(48.5, 3.2, -14.4);
  let onStore = false;
  run(cp, 3, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.py < 4 }), (pl) => {
    onStore = pl.state === 'ground' && pl.py > 5.6 && pl.z > -13;
    return !onStore;
  });
  check('crate stack -> store roof, the slow way', onStore, where(cp));

  // The graveyard: a tomb stands against the chapel wall. Onto it at a run, and off it
  // up the wall.
  const [wallX, tombZ] = toWorld(36, -78);
  const tomb = stand(wallX - 13, 0, tombZ);
  let onChapel = false;
  run(tomb, 4, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state === 'ground' && (pl.px > wallX - 4.4 || pl.py > 1) }), (pl) => {
    onChapel = pl.state === 'ground' && pl.py > 6 && pl.px > wallX;
    return !onChapel;
  });
  check('graveyard: tomb by the chapel -> chapel roof', onChapel, where(tomb));
  const flat = at(27, 0, -76);
  let high = 0;
  run(flat, 3, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state === 'ground' && pl.x > 34.6 }), (pl) => { high = Math.max(high, pl.py); });
  check('the chapel roof is out of reach of a run-up from the grass', high < 5.5, `feet reached ${f(high)} m`);

  // Nothing on the street is a hair too tall to step over: a pile of sacks is run over.
  const over = at(-41, 0, -22);
  run(over, 1.6, () => ({ yaw: EAST, forward: 1 }));
  check('a runner goes over a pile of sacks without being stopped', over.x > -32.5, where(over));
});

section(() => {
  // The stack: its hoist door is 6.5 m above the flat roof it is run at from, which takes
  // 15.5 m/s at the jump. The catslide roof behind that flat gives it: up onto the flat,
  // up the roof, turn, run down, drop into a slide, and jump on the flat.
  const { foot, flat } = CATSLIDE;
  const slideDown = ({ up, slide = true, jumpPast = 0.5, crouched = false }) => {
    const p = stand(STACK.door, flat, foot + 1.5);
    let down = false, jumped = false, slid = false, fastest = 0;
    const got = reach(p, 20, (t, pl) => {
      down ||= pl.py >= up;
      if (!down) return { yaw: NORTH, forward: 1 };
      slid ||= slide && pl.state === 'ground' && pl.vz > 6;
      const jump = !jumped && pl.state !== 'air' && pl.py < flat + 0.05 && pl.pz > foot + jumpPast;
      jumped ||= jump;
      if (jump) fastest = pl.speed;
      return { yaw: SOUTH, forward: 1, crouchHeld: (crouched || slid) && !jumped, jumpPressed: jump };
    }, STACK.sill, (pl) => pl.pz > STACK.z0);
    return { p, got, fastest };
  };
  const high = slideDown({ up: 13 }), late = slideDown({ up: 13, jumpPast: 3 });
  check('catslide: up the roof to 13 m, slide down, jump on the flat -> the stack\'s hoist door', high.got, `${where(high.p)}, ${f(high.fastest)} m/s at the jump`);
  check('the same with the jump made 3 m onto the flat', late.got, `${where(late.p)}, ${f(late.fastest)} m/s at the jump`);
  const low = slideDown({ up: 7 });
  check('a slide from only 7 m up the roof falls short', !low.got && low.p.py < 1, `${where(low.p)}, ${f(low.fastest)} m/s at the jump`);
  const ran = slideDown({ up: 13, slide: false });
  check('running down the roof without sliding falls short', !ran.got && ran.p.py < 1, where(ran.p));
  const crept = slideDown({ up: 13, slide: false, crouched: true });
  check('crouch held from the top does not slide, and falls short', !crept.got && crept.p.py < 1, where(crept.p));
  // Not from the flat itself: a run-up out of a slide along its length.
  const along = stand(STACK.door, flat, foot + 0.4);
  let hand = 0, kicked = false;
  run(along, 3, (t, pl) => {
    const jump = !kicked && pl.state === 'slide';
    kicked ||= jump;
    return { yaw: SOUTH, forward: 1, crouchHeld: !kicked && pl.speed > 8.8, jumpPressed: jump };
  }, (pl) => { hand = Math.max(hand, pl.py + T.mantleReach); });
  check('a run-up out of a slide along the flat falls short of the door', kicked && hand < STACK.sill - 0.1 && along.py < 1, `hand reached ${f(hand)} m`);

  const inside = at(STACK.door, STACK.sill, -31.7);
  const flights = [[24.8, -30.8], [24.8, -21.2], [23.2, -21.2], [23.2, -30.8], [24.8, -30.8], [24.8, -21.2], [23.2, -21.2], [23.2, -30.8]];
  check('hoist door -> four flights -> the top of the stack (28.9 m)', follow(inside, flights, 40) && near(inside.py, 28.9), where(inside));
});

section(() => {
  // The wall. The lower walk is open to anyone: a flight goes up from the lane behind
  // the cathedral. The gallery on top of the curtain is not: the way up is a wall tower,
  // by kicks. From the gallery a mural stair comes back down to a gate barred on the inside.
  const p = at(-9.6, 0, -105.2);
  check('north lane -> flight up the wall -> lower walk (11 m)', reach(p, 6, () => ({ yaw: EAST, forward: 1 }), 11, (pl) => pl.x > 8), where(p));

  const q = at(-78.4, 11, -26);
  check('west wall tower: lower walk -> gallery by kicks (22 m)', climbShaft(q, { low: -80, high: -76.8, door: -80, target: 22, seconds: 16, floor: 11 }), where(q));

  const outside = at(-78, 11, -61);
  const blocked = doors.strike(eye(outside), facing(WEST), 2.6);
  run(outside, 1, () => ({ yaw: WEST, forward: 1 }));
  const shut = outside.x > -80;
  const inside = at(-82, 11, -61);
  const bar = doors.strike(eye(inside), facing(EAST), 2.6);
  run(inside, 1.5, () => ({ yaw: EAST, forward: 1 }));
  check('the gate on the walk cannot be struck open; cutting its bar from inside opens it', blocked === null && shut && bar !== null && inside.x > -79.5, where(inside));
  doors.restore();

  const r = at(-82, 11, -60.6);
  check('mural stair: gate landing -> gallery (22 m)', reach(r, 6, () => ({ yaw: SOUTH, forward: 1 }), 22, (pl) => pl.z > -43.6), where(r));
});

section(() => {
  // From the ridge of the market hall: run down the east slope, drop into a slide once
  // moving, jump from the lip, and land on the arcade terrace across the street. (Sprinting over
  // the ridge instead throws the player clear of the slope, and the speed is never gained.)
  const p = at(-42, 11.2, -24);
  let top = 0;
  run(p, 5, (t, pl) => ({ yaw: EAST, forward: 1, crouchHeld: pl.speed > 6.2 && pl.x < -35.9, jumpPressed: pl.state !== 'air' && pl.x > -35.9 && pl.x < -34 }),
    (pl) => { top = Math.max(top, pl.speed); return !(pl.state === 'ground' && pl.x > -30); });
  check('market hall roof: slide, jump from the lip, land on the arcade terrace across the street', p.state === 'ground' && p.x > -30 && p.py > 5.3, `${where(p)}, top speed ${f(top)} m/s`);
});

section(() => {
  // The hidden way: down the stair in the west aisle, through the crypt, along the tunnel,
  // and up into the burial chapel across the lane.
  const p = at(-8.8, 0, -88);
  const { mouth, turn, stair } = TUNNEL, rise = (stair.z0 + stair.z1) / 2;
  let lowest = 0;
  const walked = follow(p, [[-8.8, -96.5], [0, -96.5], [0, -84], [2, mouth], [turn, mouth], [turn, rise], [stair.x1 + 0.7, rise], [stair.x1 + 0.7, rise + 3]], 40);
  lowest = -4.3;
  check('cathedral aisle -> crypt -> tunnel -> chapel', walked && near(p.py, 0) && p.px > stair.x1, where(p));
});

section(() => {
  // Two ways under the street that nothing above ground points to.
  const p = at(57, -3.5, -51.25);
  check('canal bed -> culvert -> up into the foundry', reach(p, 6, () => ({ yaw: WEST, forward: 1 }), 0, (pl) => pl.x < 40.6), where(p));
  const q = stand(WELL.x, 1.2, WELL.top);
  run(q, 3, () => ({}), (pl) => pl.py > -4.25);
  const through = follow(q, [[WELL.turn, WELL.top], [WELL.turn, WELL.z], [-4.5, WELL.z]], 20);
  check('cloister well -> down the shaft -> passage -> cathedral crypt', through && near(q.py, -4.3) && q.px > -5, where(q));
  const back = stand(WELL.x, -4.3, WELL.top);
  let top = -9;
  run(back, 4, (t, pl) => ({ yaw: WEST, forward: 1, jumpPressed: pl.state === 'ground' }), (pl) => { top = Math.max(top, pl.py); });
  check('the well cannot be jumped back out of', top < -0.5, `feet reached ${f(top)}`);
});

section(() => {
  // Random play from many places, doors shut and then all broken. Nothing may throw,
  // nobody may leave the city, and nobody may be held fast.
  const starts = [[0, 0, 26], [0, 0, -30], [0, 0, -60], [-9.6, 5.6, -70], [0, 12.6, -64], [-42, 0, -24], [-40, 0, -74], [-43, 0, -59],
    [-68, 0, -30], [-78, 11, -50], [40, 0, -22], [38, 0, -48], [61, -3.5, -50], [40, 0, -78], [44, 0, -7], [72, 12, -40], [0, 0, -101], [9.2, 0, -49.5], [0, -4.3, -86], [10, -4.3, -82.6], [-81.5, 22, -80], [40, 22, -112], [82, 22, -40], [24, 9.5, -31], [24.8, 28.9, -26]];
  const { min, max } = level.bounds;
  const problems = [];
  let top = 0, ticks = 0;
  for (const open of [false, true]) {
    if (open) for (const door of level.doors) if (!door.broken) { world.remove(door.brush); door.broken = true; }
    starts.forEach(([planX, y, planZ], n) => {
      const [x, z] = toWorld(planX, planZ);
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
        problems.push(`${e.message} at ${f(p.px)}, ${f(p.py)}, ${f(p.pz)} (start ${f(x)}, ${y}, ${f(z)}${open ? ', doors open' : ''})`);
      }
    });
  }
  doors.restore();
  check('random play from 20 places, doors shut and open: nobody escapes or sticks', problems.length === 0,
    problems.length ? problems.slice(0, 4).join('; ') : `${(ticks / 120 / 60).toFixed(0)} minutes of play, top speed ${f(top)} m/s`);
});

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
