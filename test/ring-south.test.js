// Checks on the south side of the ring, Timber Town: `node test/ring-south.test.js`.
// Scripted players take the ways that were built there, and the owner's rules are held
// over the whole of it. Coordinates are the world's own: north is -z.
import { level, world, check, section, finish, run, stand, follow, topAt, T, f, near, where, yawTo, newTrace, NORTH, SOUTH, EAST, WEST } from './harness.js';
import { Breakables } from '../src/breakables.js';
import { mulberry32 } from '../src/rng.js';

const AREA = { x0: -168, x1: 168, z0: 34, z1: 74 };
const things = new Breakables(world, level.breakables);
const feet = (p) => [p.px, p.py, p.pz];
const heading = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];
const within = (b) => b.max[1] > 0.001 && b.min[0] >= AREA.x0 - 0.01 && b.max[0] <= AREA.x1 + 0.01 && b.min[2] >= AREA.z0 - 0.01 && b.max[2] <= AREA.z1 + 0.01;

// Runs at `yaw` with forward held, pressing jump once at the first tick `when` holds,
// until the player stands where `there` holds, or time runs out.
function pull(p, yaw, when, there, seconds = 4) {
  let pressed = false, done = false;
  run(p, seconds, (t, pl) => {
    const press = !pressed && when(pl);
    pressed ||= press;
    return { yaw, forward: 1, jumpPressed: press };
  }, (pl) => !(done = pl.state === 'ground' && there(pl)));
  return done;
}
// Goes to a point at a crouch, from a standstill, and stops on it.
function creep(p, x, z, seconds = 6) {
  run(p, 0.5, () => ({}));
  run(p, seconds, (t, pl) => ({ yaw: yawTo(x - pl.px, z - pl.pz), forward: 1, crouchHeld: true }), (pl) => Math.hypot(x - pl.px, z - pl.pz) > 0.12);
  run(p, 0.4, () => ({}));
  return Math.hypot(x - p.px, z - p.pz) < 0.3;
}
// Climbs a lane by kicking between its two walls, which face along x at `low` and
// `high`: a jump at the east wall, a tap at each wall in turn, and a pull-up onto the
// west one once its top is within reach.
function kickUp(p, low, high, top, seconds = 12) {
  let last = 0, final = false, done = false;
  run(p, seconds, (t, pl) => {
    if (pl.state === 'mantle') return { yaw: WEST, forward: 1 };
    if (pl.state === 'ground') {
      last = -1;
      final = false;
      return { yaw: EAST, forward: 1, jumpPressed: pl.px - low > 0.75 };
    }
    if (final) return { yaw: WEST, forward: 1 };
    const side = pl.px < low + 0.62 ? -1 : pl.px > high - 0.62 ? 1 : 0;
    const tap = pl.state === 'air' && side !== 0 && side !== last;
    if (tap) {
      last = side;
      final = side === 1 && pl.py + 1.4 >= top - 2.2;
    }
    return { yaw: SOUTH, jumpPressed: tap };
  }, (pl) => !(done = pl.state === 'ground' && pl.py > top - 0.1));
  return done;
}

// Whether a point on a solid, seen from the side its face looks to, has a drawn face
// there. (As in test/world.test.js, which looks only north of the old wall's south side.)
const shown = (() => {
  const CELL = 2, drawnIn = new Map();
  for (const chunk of level.chunks) {
    for (const [, g] of chunk.groups) {
      for (let i = 0; i < g.idx.length; i += 3) {
        const [a, b, c] = [g.idx[i], g.idx[i + 1], g.idx[i + 2]].map((k) => [g.pos[k * 3], g.pos[k * 3 + 1], g.pos[k * 3 + 2]]);
        if (Math.max(a[2], b[2], c[2]) < AREA.z0 - 1) continue;
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
        if (l < 1e-9) continue;
        const tri = { a, b, c, n: n.map((k) => k / l) };
        const lo = [0, 1, 2].map((k) => Math.floor((Math.min(a[k], b[k], c[k]) - 0.15) / CELL)), hi = [0, 1, 2].map((k) => Math.floor((Math.max(a[k], b[k], c[k]) + 0.15) / CELL));
        for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
          const key = `${x},${y},${z}`;
          if (!drawnIn.has(key)) drawnIn.set(key, []);
          drawnIn.get(key).push(tri);
        }
      }
    }
  }
  const less = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot3 = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const drawn = (p, n) => (drawnIn.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)},${Math.floor(p[2] / CELL)}`) ?? []).some((t) => dot3(t.n, n) > 0.6
    && Math.abs(dot3(less(p, t.a), t.n)) < 0.12
    && [[t.a, t.b], [t.b, t.c], [t.c, t.a]].every(([s, q]) => dot3(cross(less(q, s), less(p, s)), t.n) > -0.05 * Math.hypot(...less(q, s))));
  const neverDrawn = (p, n) => {
    const q = p.map((v, i) => v - n[i] * 0.03);
    return level.brushes.some((b) => b.unseen && q.every((v, i) => v > b.min[i] - 5e-3 && v < b.max[i] + 5e-3)
      && b.planes.every((pl) => pl.nx * q[0] + pl.ny * q[1] + pl.nz * q[2] - pl.d < 0.02));
  };
  return (p, n) => drawn(p, n) || neverDrawn(p, n);
})();
function looksFrom(eye, count, rng) {
  const look = newTrace(), wrong = [];
  for (let r = 0; r < count; r++) {
    const yaw = rng() * Math.PI * 2, dy = rng() * 1.7 - 0.95, k = Math.sqrt(Math.max(0, 1 - dy * dy));
    const d = [Math.sin(yaw) * k, dy, Math.cos(yaw) * k];
    for (let s = 0; s < 36; s += 6) {
      const p = eye.map((v, i) => v + d[i] * s), q = eye.map((v, i) => v + d[i] * (s + 6));
      world.trace(p[0], p[1], p[2], q[0], q[1], q[2], 0.004, 0.004, 0.004, look);
      if (look.startSolid) break;
      if (look.fraction === 1) continue;
      const hit = p.map((v, i) => v + (q[i] - v) * look.fraction);
      const ours = hit[0] > AREA.x0 + 0.02 && hit[0] < AREA.x1 - 0.02 && hit[2] > AREA.z0 + 0.02 && hit[2] < AREA.z1 - 0.02 && hit[1] > 0.005;
      if (ours && !shown(hit, [look.nx, look.ny, look.nz])) wrong.push(`nothing drawn at ${hit.map(f)}, seen from ${eye.map(f)}`);
      break;
    }
  }
  return wrong;
}

section(() => {
  // Whatever can be seen is drawn: from every place a person can stand at street level,
  // on a 3 m grid, and from the places above the street that are meant to be stood on.
  const probe = newTrace(), rng = mulberry32(5), wrong = [];
  let eyes = 0;
  for (let x = AREA.x0 + 1.5; x < AREA.x1; x += 3) {
    for (let z = AREA.z0 + 1; z < AREA.z1; z += 3) {
      world.trace(x, 1.4, z, x, 1.4, z, 0.3, 0.9, 0.3, probe);
      if (probe.startSolid) continue;
      world.trace(x, 1.4, z, x, -30, z, 0.3, 0.9, 0.3, probe);
      if (probe.fraction === 1) continue;
      eyes++;
      wrong.push(...looksFrom([x, 1.4 - 31.4 * probe.fraction + 0.7, z], 110, rng));
    }
  }
  const high = [[57, 5.6, 40.6], [43.2, 5.6, 44], [70.8, 5.6, 44], [57, 5.6, 47.6], [101, 4.8, 48], [88, 4.8, 48], [114, 4.8, 48], [-53, 5.4, 43], [-41, 5.4, 43], [-53, 5.4, 37], [-41, 5.4, 49],
    [-150.5, 10.6, 49.8], [-143.8, 10.6, 54], [-150.5, 10.6, 58.2], [-148, 6.6, 49], [0, 6.2, 71], [-100, 6.2, 71], [100, 6.2, 71], [87, 5, 40], [115, 5, 40], [138, 2.8, 58], [160, 2.8, 52]];
  for (const eye of high) {
    eyes++;
    wrong.push(...looksFrom(eye, 160, rng));
  }
  check('whatever can be seen on the south side is drawn', eyes > 900 && wrong.length === 0, `${eyes} places${wrong.length ? `; ${wrong.length} wrong, first: ${wrong.slice(0, 6).join(' | ')}` : ''}`);
});

section(() => {
  // What was built is finished, and is within what was allowed for it.
  const mine = level.brushes.filter(within), rough = mine.filter((b) => b.rough);
  const lamps = level.lamps.filter((l) => l.x > AREA.x0 && l.x < AREA.x1 && l.z > AREA.z0 && l.z < AREA.z1);
  check('nothing on the south side is left blocked out', rough.length === 0, `${rough.length} rough solids`);
  check('the south side is built of no more than 1,400 solids and lit by no more than 14 lamps', mine.length > 500 && mine.length <= 1400 && lamps.length <= 14, `${mine.length} solids, ${lamps.length} lamps`);
  // Nothing of it stands in the ring street: no finished solid lies across the line
  // between the two. (What is blocked out there is another part's.)
  const over = level.brushes.filter((b) => !b.rough && b.max[1] > 0.01 && b.min[2] < AREA.z0 - 0.01 && b.max[2] > AREA.z0 + 0.5 && b.min[0] >= AREA.x0 - 0.01 && b.max[0] <= AREA.x1 + 0.01);
  check('nothing of the south side stands in the ring street', over.length === 0, over.slice(0, 3).map((b) => `${b.min.map(f)} .. ${b.max.map(f)}`).join(' | '));
  // The back street is clear for its whole length, at the ground, at a runner's chest and over a jumper's head.
  const probe = newTrace(), blocked = [];
  for (const y of [0.5, 1.5, 2.8]) {
    world.trace(-127, y, 55, 128, y, 55, 0.02, 0.45, 2.95, probe);
    if (probe.fraction < 1) blocked.push(`${f(-127 + 255 * probe.fraction)} at ${y} m`);
  }
  check('the back street is 6 m clear from the mound to the mills', blocked.length === 0, blocked.join(', '));
  world.trace(0, 1.5, 34.3, 0, 1.5, 67.9, 3.95, 1.4, 0.02, probe);
  check('the way from the gate across the square to the ropewalk is clear, 8 m wide', probe.fraction === 1, `stopped at z ${f(34.3 + 33.6 * probe.fraction)}`);
  // The track down the ropewalk is clear from end to end, 3 m wide, to above a jumper's head.
  world.trace(-123.9, 1.95, 71.2, 121.9, 1.95, 71.2, 0.02, 1.9, 1.5, probe);
  check("the ropewalk's track is clear from end to end, 3 m wide and 3.8 m high", probe.fraction === 1, `stopped at x ${f(-123.9 + 245.8 * probe.fraction)}`);
});

section(() => {
  // The first line out of the gate: across the square to the ropewalk. Its door stops a
  // runner and one stroke opens it; the window beside it is vaulted through in stride.
  const p = stand(0, 0, 31);
  run(p, 5, () => ({ yaw: SOUTH, forward: 1 }));
  const stopped = p.pz < 68.1 && p.pz > 67;
  const leaf = things.strike(feet(p), heading(SOUTH));
  run(p, 1, () => ({ yaw: SOUTH, forward: 1 }));
  check("gate -> across the square -> the ropewalk's door, which stops a runner and breaks at a stroke", stopped && leaf.length === 1 && leaf[0].kind === 'door' && p.pz > 69, where(p));
  things.restore();
  const q = stand(3.2, 0, 58);
  run(q, 2, () => ({ yaw: SOUTH, forward: 1 }));
  check('the window beside the door is gone through at a run', q.pz > 69.5 && near(q.py, 0), where(q));

  // The ropewalk from end to end: the track down its middle is never left and nothing is met on it.
  const r = stand(-123, 0, 71.2);
  let time = 0, off = 0;
  run(r, 30, () => ({ yaw: EAST, forward: 1 }), (pl) => {
    time += T.tick;
    off = Math.max(off, Math.abs(pl.pz - 71.2), pl.py);
    return pl.px < 121;
  });
  check('the ropewalk is run from end to end down its track, 244 m, without meeting anything', r.px >= 121 && off < 0.01 && time < 244 / T.groundSpeed + 0.5, `${f(time)} s, ${where(r)}`);
  // It is a line for building speed: slide pressed in each jump and jump pressed for each
  // landing, all the way down, under the beams and between the walls.
  const c = stand(-122, 0, 71.2);
  let top = 0, hops = 0, was = 'ground';
  run(c, 14, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state !== 'air' && pl.speed > 8.5, crouchHeld: pl.state === 'air' && pl.vy < 6 }), (pl) => {
    if (was !== 'air' && pl.state === 'air') hops++;
    was = pl.state;
    top = Math.max(top, pl.speed);
    return pl.px < 118 && pl.pz > 69.2 && pl.pz < 73 && pl.py < 2.2;
  });
  check('a chain of slide hops down the ropewalk builds speed the whole way and touches nothing', c.px >= 118 && top > 30, `${hops} hops, top speed ${f(top)} m/s, ${where(c)}`);
});

section(() => {
  // The ropewalk's roof is the second line, and the way up for the whole outer row: its
  // lane wall is run up from a standstill anywhere along the lane.
  const p = stand(-90.5, 0, 66.6);
  const up = pull(p, SOUTH, () => true, (pl) => pl.py > 4.6 && pl.pz > 68, 3);
  check("the lane -> the ropewalk's roof, by a run-up at its wall from a standstill", up, where(p));
  // From it a two-storey house is a jump across the lane and a pull-up.
  follow(p, [[-90.5, 72.4]], 3);
  const roofed = pull(p, NORTH, (pl) => pl.pz < 69, (pl) => pl.py > 7.2 && pl.pz < 66.1, 3);
  check("the ropewalk's roof -> a two-storey house's roof across the lane", roofed, where(p));
  // And its neighbour, a storey taller, from that roof's ridge.
  follow(p, [[-90.5, 62.8], [-88.4, 62.8]], 3);
  const taller = pull(p, EAST, () => true, (pl) => pl.py > 10.4 && pl.px > -87, 3);
  check('a two-storey roof -> the three-storey roof beside it', taller, where(p));
  // The roof from end to end.
  const r = stand(-123, topAt(-123, 71) + 0.2, 71);
  let low = 99, time = 0;
  run(r, 30, () => ({ yaw: EAST, forward: 1 }), (pl) => {
    time += T.tick;
    low = Math.min(low, pl.py);
    return pl.px < 121;
  });
  check("the ropewalk's roof is run from end to end", r.px >= 121 && low > 4.6 && time < 244 / T.groundSpeed + 0.6, `${f(time)} s, lowest ${f(low)} m, ${where(r)}`);
});

section(() => {
  // The two lanes through the houses are climbed by kicks, floor to roof.
  const p = stand(-106, 0, 63);
  check('the lane at x -105: floor -> a three-storey roof (10.4 m) by kicks', kickUp(p, -107, -103, 10.4), where(p));
  const q = stand(-71, 0, 63);
  check('the lane at x -70: floor -> a two-storey roof (7.2 m) by kicks', kickUp(q, -72, -68, 7.2), where(q));
  // A lane of the Shambles is overhung on both sides and is not.
  const s = stand(57.4, 0, 62.4);
  let top = 0;
  run(s, 6, (t, pl) => ({ yaw: SOUTH, jumpPressed: pl.state === 'ground' || (pl.state === 'air' && (pl.px < 57.1 || pl.px > 59.7)), forward: 0, strafe: pl.state === 'ground' ? 1 : 0 }), (pl) => { top = Math.max(top, pl.py); });
  check('a lane of the Shambles, under its jetties, is not climbed', top < 4, `feet reached ${f(top)} m`);
});

section(() => {
  // The Shambles' ridges are one line: seven roofs, six gaps, a jump at each.
  const zr = (58.35 + 66) / 2, ridge = 7.2 + ((66 - 58.35) / 2) * 0.95;
  const p = stand(37, ridge + 0.4, zr);
  let low = 99, jumps = 0;
  run(p, 14, (t, pl) => {
    const i = Math.floor((pl.px - 35.54) / 12.2), edge = 36 + i * 12.2 + 8.65;
    const press = pl.state === 'ground' && pl.px > edge - 0.5 && i < 6;
    if (press) jumps++;
    return { yaw: EAST, forward: 1, jumpPressed: press };
  }, (pl) => {
    low = Math.min(low, pl.py);
    return pl.px < 116 && pl.py > 6;
  });
  check('the Shambles: along the ridges of all seven rows, a jump over each lane', p.px >= 116 && jumps === 6 && low > ridge - 0.05, `${jumps} jumps, lowest ${f(low)} m, ${where(p)}`);
  // From the ropewalk's roof onto a row, by the eaves at its back.
  const q = stand(64.5, topAt(64.5, 72.4) + 0.2, 72.4);
  check("the ropewalk's roof -> a row of the Shambles", pull(q, NORTH, (pl) => pl.pz < 69, (pl) => pl.py > 7.2 && pl.pz < 66.1, 3), where(q));
});

section(() => {
  // The inn: in by the way from the ring street, up the stair in the court, round the
  // gallery, and up onto the roof from it; or straight through and out by the back way
  // (the two ways are walked mouth to mouth by the check on ways in test/world.test.js).
  const p = stand(58.4, 0, 32);
  const in_ = follow(p, [[58.4, 42.8], [69, 44.4], [68.6, 46.2], [61, 46.2]], 12);
  check('the inn: ring street -> the way -> the court -> the stair -> the gallery (4 m)', in_ && near(p.py, 4), where(p));
  const round = follow(p, [[61, 47.55], [43.15, 47.55], [43.15, 40.65], [70.85, 40.65], [70.85, 47.55], [62.5, 47.55]], 20);
  check('round the gallery, all four sides', round && near(p.py, 4), where(p));
  run(p, 0.3, () => ({ yaw: SOUTH }));
  check('the gallery -> the eaves (8 m) by a run-up at the wall', pull(p, SOUTH, () => true, (pl) => pl.py > 8 && pl.pz > 48.2, 3), where(p));
  const q = stand(58.4, 0, 44.5);
  const out = follow(q, [[58.4, 53.5], [58.4, 57.8], [58.4, 65.5]], 6);
  check('the court -> the back way -> across the back street -> down a lane of the Shambles to the ropewalk', out && near(q.py, 0), where(q));
  // From outside: a lean-to stands against each side range. Onto it from the way, a vault
  // onto the ledge over it, and a run-up from the ledge to the eaves.
  for (const [name, x, yaw, wallAt] of [['the lane to the stables', 82.6, WEST, 78], ['the way beside the square', 31, EAST, 36]]) {
    const s = stand(x, 0, yaw === WEST ? 43.6 : 39.4), out = yaw === WEST ? 1 : -1;
    const lean = pull(s, yaw, (pl) => out * (pl.px - wallAt) < 3.4, (pl) => near(pl.py, 3.2), 3);
    run(s, 0.3, () => ({ yaw }));
    const roof = pull(s, yaw, (pl) => pl.py > 3.7, (pl) => pl.py > 8 && out * (pl.px - wallAt) < 0, 3);
    check(`the inn from ${name}: the lean-to (3.2 m) -> the ledge over it -> the roof (8 m)`, lean && roof, where(s));
  }
  const l = stand(20, 0, 44);
  check("the inn's ledge (3.75 m) is caught at a run from the square", pull(l, EAST, (pl) => pl.px > 31.2, (pl) => near(pl.py, 3.75), 3), where(l));
  // The parapet holds: pushed at from the gallery it is vaulted, not walked through.
  const probe = newTrace();
  world.trace(50, 4.5, 40.6, 50, 4.5, 42, 0.02, 0.02, 0.02, probe);
  const r = stand(50, 4.02, 40.65);
  run(r, 1.2, () => ({ yaw: SOUTH, forward: 1 }));
  check("the gallery's parapet is solid, and is vaulted like anything its height", probe.fraction < 1 && near(40.6 + 1.4 * probe.fraction, 41.22) && near(r.py, 0) && r.pz > 41.4, where(r));
});

section(() => {
  // The stables. A cart shed's roof is a pull-up from the lane; from it a door goes
  // into the hay loft; the loft is left by the hole in its floor, down into a stall, or
  // by the hay hatch into the yard.
  const p = stand(79.5, 0, 38);
  const shed = pull(p, EAST, (pl) => pl.px > 83.2, (pl) => pl.py > 3.1 && pl.px > 84, 3);
  check("the lane -> a cart shed's roof (3.2 m)", shed, where(p));
  const door = follow(p, [[87, 43.6], [87, 46.5]], 5);
  check('the cart shed roof -> the door into the hay loft', door && p.pz > 45.6 && near(p.py, 3.5), where(p));
  follow(p, [[92, 47.6], [97, 47.6]], 5);
  creep(p, 99.2, 48.4);
  creep(p, 99.2, 50.05);
  run(p, 1, () => ({}));
  check('the loft -> down the hole in its floor into a stall', near(p.py, 0) && p.px > 97.4 && p.px < 100.9 && p.pz > 47.2, where(p));
  const out = follow(p, [[99.2, 48.5], [99.2, 42]], 6);
  check('the stall -> out by its open front into the yard', out && p.pz < 43, where(p));
  const q = stand(97, 3.22, 48);
  follow(q, [[101, 47], [101, 43.6]], 4);
  run(q, 1, () => ({}));
  check('the loft -> out by the hay hatch into the yard', q.pz < 45 && near(q.py, 0), where(q));
  const r = stand(87, topAt(87, 41) + 0.2, 41);
  check('a cart shed roof -> the gutter of the stable roof (6.05 m)', pull(r, SOUTH, (pl) => pl.pz > 44.2, (pl) => near(pl.py, 6.05), 3), where(r));
  // The gutter on the back street is at the height a run-up reaches only out of a slide:
  // up a lane of the Shambles, across the street, crouch, jump.
  const runUp = (slide) => {
    const s = stand(95, 0, 65.5);
    let top = 0, jumped = false;
    run(s, 5, (t, pl) => {
      const go = !jumped && pl.pz < 55.3;
      const jump = go && pl.state === (slide ? 'slide' : 'ground');
      jumped ||= jump;
      return { yaw: NORTH, forward: 1, crouchHeld: go && slide, jumpPressed: jump };
    }, (pl) => {
      top = Math.max(top, pl.py);
      return !(pl.state === 'ground' && pl.py > 5.5);
    });
    return { s, top };
  };
  const fast = runUp(true), plain = runUp(false);
  check('a lane of the Shambles -> the stable gutter, by a run-up out of a slide', fast.s.state === 'ground' && near(fast.s.py, 6.05), where(fast.s));
  check('and not at a run', plain.top < 5.5, `feet reached ${f(plain.top)} m`);
});

section(() => {
  // The tanners. The pit walls are run along and vaulted onto; a pit is vaulted out of.
  const p = stand(-98.5, 0, 36.9);
  const on = pull(p, EAST, () => false, (pl) => near(pl.py, 1), 2);
  let low = 9;
  run(p, 4, () => ({ yaw: EAST, forward: 1 }), (pl) => {
    low = Math.min(low, pl.py);
    return pl.px < -66;
  });
  check('a pit wall is vaulted onto from the yard and run along for its whole length', on && low > 0.99 && p.px >= -66, where(p));
  const q = stand(-93.5, 0, 39);
  check('a pit is left by a vault', pull(q, NORTH, () => false, (pl) => near(pl.py, 1), 2), where(q));
  // The beam house's roof is pulled up onto at its low end, and the house behind from it.
  const r = stand(-101, 0, 33);
  const lean = pull(r, SOUTH, (pl) => pl.pz > 35.6, (pl) => pl.py > 3 && pl.pz > 36.5, 3);
  follow(r, [[-103, 39], [-104.2, 39]], 3);
  run(r, 0.3, () => ({ yaw: WEST }));
  check("the ring street -> the beam house's roof -> the roof of the house behind it (7.2 m)", lean && pull(r, WEST, () => true, (pl) => pl.py > 7.2 && pl.px < -105, 3), where(r));
  // The drying sheds: up the stair, off the first floor's edge and caught on the second;
  // or a jump at the second shed, which catches its eaves; and down off the far side.
  const s = stand(-52, 0, 33);
  const stair = follow(s, [[-56.9, 37.6], [-56.9, 45.3], [-54, 46.5]], 9);
  check('the first drying shed: the stair -> the drying floor (3.8 m)', stair && near(s.py, 3.8), where(s));
  let caught = false;
  run(s, 3, () => ({ yaw: EAST, forward: 1 }), (pl) => !(caught = pl.state === 'ground' && pl.px > -45 && near(pl.py, 3.8)));
  run(s, 3, () => ({ yaw: EAST, forward: 1 }), (pl) => !(pl.px > -36 && pl.state === 'ground' && pl.py < 0.1));
  check('off its edge, caught on the second floor, across it and down into the way to the square', caught && near(s.py, 0) && s.px > -36, where(s));
  const u = stand(-54, 3.82, 46.5);
  check("a jump from the first floor catches the second shed's eaves (7 m)", pull(u, EAST, (pl) => pl.px > -49.4, (pl) => pl.py > 7 && pl.px > -45.6, 3), where(u));
});

section(() => {
  // The windmill. Steps up the mound, the stair to the stage, round the stage; from the
  // stage onto a sail stock, up it to the crossing, and from there onto the cap.
  const p = stand(-148, 0, 36.5);
  const up = follow(p, [[-148, 46], [-152, 47.6], [-153.9, 50.6], [-153.9, 57.6], [-153.9, 58.6], [-150, 58.2]], 14);
  check('the ring street -> the steps -> the mound (5 m) -> the stair -> the stage (8.6 m)', up && near(p.py, 8.6), where(p));
  const round = follow(p, [[-143.75, 58.4], [-143.75, 50.6]], 8) && creep(p, -145.4, 50.2);
  check('round the stage, under the sails', round && near(p.py, 8.6), where(p));
  run(p, 0.3, () => ({ yaw: EAST }));
  const mounted = pull(p, EAST, () => true, (pl) => pl.py > 10, 2);
  run(p, 3, () => ({ yaw: SOUTH, forward: 1 }), (pl) => pl.py < 14.25);
  check('the stage -> onto a sail stock -> up it to the crossing (14.3 m)', mounted && p.py > 14.2, where(p));
  run(p, 0.3, () => ({ yaw: WEST }));
  const capped = pull(p, WEST, () => true, (pl) => pl.py > 16.5, 3);
  const ridge = follow(p, [[-146.5, 54], [-149, 54]], 4);
  check('the crossing -> the cap -> along its ridge (18.6 m)', capped && ridge && near(p.py, 18.6), where(p));
  // The mound is a slope to gain speed on: off the top, down the east side in a slide,
  // and out along the back street.
  const q = stand(-140.5, 5, 54);
  let top = 0, street = 0;
  run(q, 6, (t, pl) => ({ yaw: EAST, forward: 1, crouchHeld: pl.px > -139.5 }), (pl) => {
    top = Math.max(top, pl.speed);
    if (pl.px < -128) street = pl.speed;
    return pl.px < -110;
  });
  check('down the mound in a slide and out along the back street', top > 14 && street > 12 && q.px >= -110 && Math.abs(q.pz - 54) < 0.5, `top ${f(top)} m/s, ${f(street)} m/s at the street, ${where(q)}`);
});

section(() => {
  // The mills. The back street ends at the race: over its head wall at a run, along the
  // bed past the first wheel, up onto the south bank, onto the lean-to and the south
  // mill's roof; and from that roof across the race to the north mill's ledge.
  const p = stand(118, 0, 55);
  run(p, 4, () => ({ yaw: EAST, forward: 1 }), (pl) => pl.px < 133);
  const inRace = p.px >= 133 && near(p.py, 0);
  const bed = follow(p, [[143.5, 55]], 3);
  const bank = pull(p, SOUTH, () => false, (pl) => near(pl.py, 1.2) && pl.pz > 57.3, 2);
  check('the back street -> over the head wall -> along the race -> the south bank (1.2 m)', inRace && bed && bank, where(p));
  follow(p, [[140, 60.5], [140, 66], [141.5, 66]], 4);
  const lean = pull(p, EAST, (pl) => pl.px > 142.4, (pl) => near(pl.py, 3.2), 3);
  run(p, 0.3, () => ({ yaw: EAST }));
  const roof = pull(p, EAST, (pl) => pl.px > 145.2, (pl) => pl.py > 8 && pl.px > 146, 3);
  check("the mill yard -> the lean-to (3.2 m) -> the south mill's roof (8 m)", lean && roof, where(p));
  // The two mills' roofs meet across the race: along the south mill's west slope, a
  // jump from its gable end, and the north mill's eaves (12 m); then up to its ridge.
  const q = stand(149.4, topAt(149.4, 66) + 0.3, 66);
  const over = pull(q, NORTH, (pl) => pl.pz < 57.7, (pl) => pl.pz < 53 && pl.py > 12, 4);
  follow(q, [[q.px, 44.4]], 6);
  check("the south mill's roof -> across the race -> the north mill's roof (12 m) -> its ridge (20 m)", over && q.py > 20, where(q));
  // Behind the south mill its flank and the town wall stand 4 m apart: a climb by kicks
  // that ends at the mill's eaves, 22 m short of the wall's top.
  const k = stand(165, 0, 66);
  check("the slot behind the south mill: floor -> the mill's roof (8 m) by kicks", kickUp(k, 164, 168, 8), where(k));
  // Each wheel stands in the race with its rim a runner's height above the bed and its top to stand on.
  const tops = [topAt(139, 53.8), topAt(157, 56.2)];
  const probe = newTrace();
  world.trace(139, 0.12, 55.5, 139, 0.12, 53.2, 0.1, 0.1, 0.1, probe);
  check('both wheels stand in the race, clear of its bed, 5.3 m to their tops', tops.every((y) => near(y, 5.27)) && probe.fraction === 1, `tops ${tops.map(f).join(', ')}`);
});

section(() => {
  // Random play from places on the south side, with everything standing and then with
  // everything broken: nobody leaves the world, nobody is held fast. The starts are the
  // places a body might be caught in: a pit, the race, inside a wheel, the slot behind
  // the south mill, the lofts, the gallery, the stage, under the drying floors.
  const starts = [[0, 0, 50], [-93.5, 0, 39], [-78, 0, 47.9], [140, 0, 55], [139.9, 1.3, 53.8], [166, 0, 66], [99, 3.22, 48], [87, 3.52, 48], [57, 4.02, 40.65], [60, 0, 44],
    [-150.5, 8.62, 49.6], [-148, 5.02, 48], [-53, 3.82, 43], [-41, 0, 43], [0, 0, 71.2], [-90, 5.8, 71], [64, 10.9, 62.2], [-105, 0, 62], [101, 0, 40], [125, 0, 44], [-102.5, 0, 44]];
  const { min, max } = level.bounds, problems = [];
  let ticks = 0;
  for (const open of [false, true]) {
    if (open) things.breakAll();
    starts.forEach(([x, y, z], n) => {
      const rng = mulberry32(4000 + n + (open ? 500 : 0));
      const p = stand(x, y, z);
      let input = { forward: 0, strafe: 0, crouchHeld: false, yaw: 0 }, anchor = [x, y, z], held = 0;
      try {
        for (let i = 0; i < 120 * 60; i++) {
          if (i % 30 === 0) input = { forward: rng() < 0.75 ? 1 : rng() < 0.5 ? -1 : 0, strafe: rng() < 0.3 ? (rng() < 0.5 ? 1 : -1) : 0, crouchHeld: rng() < 0.2, yaw: input.yaw + (rng() - 0.5) * 1.6 };
          p.step(T.tick, { ...input, jumpPressed: rng() < 0.06 });
          p.events.length = 0;
          ticks++;
          if (p.px < min[0] || p.px > max[0] || p.py < min[1] || p.py > 29 || p.pz < min[2] || p.pz > 74.4 || Math.abs(p.px) > 168.4) throw new Error('left the world');
          if (Math.hypot(p.px - anchor[0], p.py - anchor[1], p.pz - anchor[2]) > 0.3) {
            anchor = [p.px, p.py, p.pz];
            held = 0;
          } else if (++held > 120 * 12) {
            throw new Error('held fast for 12 s');
          }
        }
      } catch (e) {
        problems.push(`${e.message} at ${f(p.px)}, ${f(p.py)}, ${f(p.pz)} (start ${x}, ${y}, ${z}${open ? ', everything broken' : ''})`);
      }
    });
  }
  things.restore();
  check(`random play from ${starts.length} places on the south side: nobody gets out, under the ground or over the wall, and nobody sticks`, problems.length === 0,
    problems.length ? problems.slice(0, 4).join('; ') : `${(ticks / 120 / 60).toFixed(0)} minutes of play`);
});

finish();
