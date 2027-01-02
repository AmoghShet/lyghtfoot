// The east side of the ring: the Basin. Scripted players take the routes built there.
import { level, world, stand, run, follow, reach, check, section, finish, near, where, f, topAt, yawTo, newTrace, T, IDLE, NORTH, SOUTH, EAST, WEST } from './harness.js';
import { PlayerController } from '../src/movement.js';
import { Breakables } from '../src/breakables.js';
import { mulberry32 } from '../src/rng.js';

// Walks through a list of points [x, z] as follow() does, and stops on reaching the last.
function go(p, route, seconds, each = () => {}) {
  let leg = 0;
  run(p, seconds, (t, pl) => {
    const [x, z] = route[leg], gap = Math.hypot(x - pl.px, z - pl.pz);
    return { yaw: yawTo(x - pl.px, z - pl.pz), forward: gap < 1.2 ? 0.5 : 1 };
  }, (pl) => {
    each(pl);
    if (Math.hypot(route[leg][0] - pl.px, route[leg][1] - pl.pz) < 0.3) leg++;
    return leg < route.length;
  });
  return leg === route.length;
}

// Climbs a lane by kicking between its two walls, which face each other across z: `north`
// and `south` are their faces, `door` the one the way out is in or on. From the floor
// it runs at the other wall and jumps; in the air it taps jump at each wall in turn.
// Once the next crossing would bring it within reach of the way out, it turns to that
// wall and holds forward, which is how any edge is pulled up onto.
const RISE_PER_KICK = 1.1;
function climbLane(player, { north, south, door, target, seconds, there = () => true }) {
  let last = 0, final = false;
  const doorSide = door === north ? -1 : 1, out = doorSide < 0 ? NORTH : SOUTH, across = doorSide < 0 ? SOUTH : NORTH;
  return reach(player, seconds, (t, p) => {
    if (p.state === 'mantle' || final) return { yaw: out, forward: 1 };
    if (p.state === 'ground') {
      last = doorSide;
      return { yaw: across, forward: 1, jumpPressed: true };
    }
    const side = p.pz < north + 0.62 ? -1 : p.pz > south - 0.62 ? 1 : 0;
    const tap = p.state === 'air' && side !== 0 && side !== last;
    if (tap) {
      last = side;
      final = side !== doorSide && p.py + RISE_PER_KICK >= target - 3;
    }
    return { yaw: EAST, jumpPressed: tap };
  }, target, there);
}

section(() => {
  // The crane: in at the door on the wharf's side, round the stair to the jib's floor.
  const p = stand(149, 0, -46);
  const ring = [[144.6, -48.5], [139.6, -48.5], [139.6, -43.5], [144.6, -43.5]];
  const up = follow(p, [[144.6, -46], ...ring, ...ring.slice(0, 2), [139.6, -43.5]], 30);
  check('wharf -> the crane\'s door -> six flights round its walls -> the jib\'s floor (16 m)', up && near(p.py, 16), where(p));
});

section(() => {
  // From that floor the jib goes out west over the basin: along it, off its head, and
  // the fall is 20 m into the bed. Slide held on the way down turns it into speed.
  const p = stand(142, 16, -46);
  let top = 0;
  run(p, 6, (t, pl) => ({ yaw: WEST, forward: 1, crouchHeld: pl.px < 128.4 }), (pl) => {
    top = Math.max(top, pl.speed);
    return !(pl.py < -3.9 && pl.state !== 'air' && pl.px < 124);
  });
  check('jib\'s floor -> along the jib -> off its head into the basin, landing in a slide', near(p.py, -4, 0.1) && top > 25, `${where(p)}, top speed ${f(top)} m/s`);

  // The jib's tail goes back over the wharf to the tall warehouse's roof, level with it.
  const q = stand(142, 16, -46);
  check('jib\'s floor -> along its tail over the wharf -> the roof of the warehouse behind (16 m)', follow(q, [[150, -46], [155, -46]], 4) && near(q.py, 16), where(q));

  // And from the jib, outside, the cap is a jump and a pull-up: the top of the crane.
  const r = stand(137.3, 16, -46);
  let capped = false;
  run(r, 3, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: t === 0 }), (pl) => !(capped = pl.state === 'ground' && pl.py > 19.2));
  run(r, 6, () => ({ yaw: EAST, forward: 1 }), (pl) => pl.py < 24.3);
  check('the jib -> the crane\'s cap by a jump and a pull-up -> its point (24.6 m)', capped && r.py > 24.3, where(r));
});

section(() => {
  // Water stairs: down from the wharf to the bed by the flight in the north-east corner,
  // and back up it.
  const p = stand(148.5, 0, -65.4);
  const down = follow(p, [[146.2, -65.4], [138.5, -65.4]], 5) && near(p.py, -4);
  const up = follow(p, [[146.2, -65.4], [148.5, -65.4]], 5) && near(p.py, 0);
  check('wharf -> water stairs -> the basin\'s bed, and back up them', down && up, where(p));
  // Each of the three flights is there, from the wharf's edge to the bed.
  const flights = level.flights.filter(({ min, max, low }) => low === -4 && min[0] > 139 && max[0] < 146.1 && min[1] > -67 && max[1] < -21);
  check('three flights of water stairs go down from the wharf', flights.length === 3, `${flights.length}`);
});

section(() => {
  // Off the wharf at a run with slide held: 4 m down into the basin, and out of the
  // landing faster than any slide from a run.
  const p = stand(151, 0, -58);
  let top = 0, slid = false;
  run(p, 3, (t, pl) => ({ yaw: WEST, forward: 1, crouchHeld: pl.px < 145.9 }), (pl) => {
    if (pl.py < -3.9 && pl.state === 'slide') { slid = true; top = Math.max(top, pl.speed); }
    return pl.px > 132;
  });
  check('a drop from the wharf into the basin lands in a slide at over 15 m/s', slid && top > 15, `${where(p)}, ${f(top)} m/s`);
});

section(() => {
  // Across the basin on the barges: from the north quay down onto the first, stem to
  // stern along each and a jump to the next, and up the plank to the south quay. The
  // bed is never touched.
  const p = stand(130, 0, -69);
  let lowest = 0;
  run(p, 12, (t, pl) => {
    const edge = pl.state === 'ground' && topAt(pl.px, pl.pz + 0.9, pl.py + 1) < pl.py - 1;
    return { yaw: SOUTH, forward: 1, jumpPressed: edge };
  }, (pl) => {
    lowest = Math.min(lowest, pl.py);
    return !(pl.pz > -20.5 && pl.state === 'ground');
  });
  check('north quay -> four barges, one jump each -> the plank -> south quay', p.pz > -20.5 && near(p.py, 0) && lowest > -3, `${where(p)}, lowest ${f(lowest)}`);
});

section(() => {
  // The warehouse that is entered. Its loading floor is open through: in at the cart
  // arch on the ring street, out at the one on the back street, at a run.
  const p = stand(124, 0, -82);
  check('ring street -> through the warehouse\'s loading floor -> the back street', follow(p, [[150, -82]], 3.2) && near(p.py, 0), where(p));

  // From the cartway up the stair on the north wall: the first loft, then the second.
  const q = stand(137, 0, -82);
  const first = go(q, [[130.6, -88], [130.9, -90.8], [137.4, -90.8]], 6) && near(q.py, 4);
  const second = go(q, [[143.9, -90.8]], 4) && near(q.py, 8);
  check('loading floor -> the stair -> the first loft (4 m) -> the second (8 m)', first && second, where(q));
  // Round the gallery to the loading door over the quay, out onto its stage, and off:
  // 12 m down into the basin.
  const out = go(q, [[144.4, -88], [144.4, -76], [137, -76], [137, -71.6]], 6) && near(q.py, 8);
  let top = 0;
  run(q, 4, (t, pl) => ({ yaw: SOUTH, forward: 1, crouchHeld: pl.pz > -70.9 }), (pl) => {
    top = Math.max(top, pl.speed);
    return !(pl.py < -3.9 && pl.state !== 'air' && pl.pz > -55);
  });
  check('second loft -> its loading door over the north quay -> the stage -> a dive into the basin', out && near(q.py, -4, 0.1) && top > 20, `${where(q)}, top speed ${f(top)} m/s`);

  // A loft's loading door on a street side opens onto a stage over the street.
  const r = stand(144.4, 4, -82);
  check('first loft -> the loading door over the back street -> its stage', go(r, [[146.5, -82]], 2) && near(r.py, 4), where(r));
  // The door on the quay has a leaf, and stops a walker until it is cut down.
  const d = stand(137, 0, -76);
  run(d, 1.5, () => ({ yaw: SOUTH, forward: 1 }));
  check('the door onto the north quay is shut', d.pz < -72.5 && level.breakables.some((b) => b.kind === 'door' && b.min[0] > 135 && b.max[0] < 139 && b.min[2] > -73 && b.max[2] < -71.9), where(d));
});

section(() => {
  // The lane north of that warehouse is climbed by kicks between the two gable walls, and
  // half-way up is the warehouse's tall door into its second loft.
  const p = stand(137, 0, -94);
  const inAt = climbLane(p, { north: -96, south: -92, door: -92, target: 8, seconds: 14, there: (pl) => pl.pz > -91.9 });
  check('lane floor -> kicks between the gable walls -> the door into the second loft (8 m)', inAt, where(p));
});

// Presses jump wherever the way ahead falls away: at a roof's edge, at a ridge.
const leap = (yaw, dx, dz, drop = 0.6) => (t, pl) => ({ yaw, forward: 1, jumpPressed: pl.state === 'ground' && topAt(pl.px + dx * 0.9, pl.pz + dz * 0.9, pl.py + 1) < pl.py - drop });
// One pull-up: runs the way it is facing, jumps once `when` holds, and is up when it
// stands higher than `above`.
function pull(p, yaw, when, above) {
  let pressed = false, up = false;
  run(p, 3, (t, pl) => {
    const press = !pressed && pl.state === 'ground' && when(pl);
    pressed ||= press;
    return { yaw, forward: 1, jumpPressed: press };
  }, (pl) => !(up = pl.state === 'ground' && pl.py > above));
  return up;
}

section(() => {
  // Ways up from the street, each top no more than 3.6 m above the last. North of the
  // gate street, the corner house's yard: scaffolding in three stages to its roof, and
  // from the roof the stepped gable of the warehouse beside it, up to the ridge.
  const p = stand(148, 0, -139.6);
  const yard = go(p, [[144.4, -141.1], [143.6, -139.6]], 3);
  const s1 = pull(p, WEST, (pl) => pl.px < 142.9, 3.1), s2 = pull(p, NORTH, (pl) => pl.pz < -139.9, 6.3), s3 = pull(p, NORTH, (pl) => pl.pz < -142.7, 9.5);
  const roof = pull(p, WEST, () => true, 11.9);
  check('back street -> the yard -> scaffold 3.2 -> 6.4 -> 9.6 -> the corner house\'s roof (12 m)', yard && s1 && s2 && s3 && roof && near(p.py, 12), `${where(p)}, ${[yard, s1, s2, s3, roof].map((v) => (v ? 1 : 0)).join('')}`);
  const gable = go(p, [[133, -143.4], [129.5, -144.4], [129.5, -145.8]], 4) && pull(p, NORTH, () => true, 13.7);
  run(p, 8, (t, pl) => ({ yaw: yawTo(1, -147.25 - pl.pz), forward: 1 }), (pl) => pl.px < 136.6);
  check('that roof -> the warehouse\'s stepped gable -> step by step to its ridge (21 m)', gable && p.py > 20.9 && p.pz < -147, where(p));

  // South of it, the other corner house's back stair: three flights to its roof.
  const q = stand(148, 0, -119.4);
  const flights = go(q, [[143.9, -119.4], [143.9, -115.35], [140.65, -115.35], [140.65, -121.9], [142.15, -121.9], [142.15, -115.35], [140.65, -115.35], [140.65, -121.9], [137.5, -121.9]], 14);
  check('back street -> the yard -> the back stair, three flights -> the corner house\'s roof (12 m)', flights && near(q.py, 12), where(q));

  // By the south end of the wharf, the stair in the court: four flights to the roof of
  // the tall warehouse, and from its third landing a jump onto the eaves across the court.
  const r = stand(150, 0, -24.65);
  const third = go(r, [[156.4, -24.65], [162.9, -24.65], [162.9, -26.15], [156.35, -26.15], [156.35, -24.65], [162.9, -24.65]], 12) && near(r.py, 12);
  const top = go(r, [[162.9, -26.15], [156.35, -26.15], [156.35, -22]], 6) && near(r.py, 16);
  check('wharf -> the court -> its stair -> the third landing (12 m) -> the tall warehouse\'s roof (16 m)', third && top, where(r));
  const e = stand(162.9, 12, -24.8);
  let over = false;
  run(e, 4, leap(NORTH, 0, -1), (pl) => !(over = pl.state === 'ground' && pl.pz < -29.2 && pl.py > 12));
  check('the third landing -> a jump across the court -> the roof of the warehouse north of it', over, where(e));
});

section(() => {
  // On the north quay the crates landed there are stacked one, two and three high against
  // the entered warehouse: up them to the ledge, along it to the stage before the first
  // loft's loading door, and in.
  const p = stand(137.6, 0, -71.05);
  let least = 99;
  const stack = go(p, [[142.3, -71.05]], 4) && near(p.py, 3.15);
  const ledge = pull(p, NORTH, () => false, 3.7);
  const inside = go(p, [[138.5, -71.7], [137, -71.55], [137, -73.5]], 5, (pl) => { least = Math.min(least, pl.py); }) && near(p.py, 4);
  check('north quay -> crates one, two and three high, a vault each -> the ledge (3.75 m) -> the stage -> in at the loading door', stack && ledge && inside && least > 3.7, `${where(p)}, ${[stack, ledge, inside].map((v) => (v ? 1 : 0)).join('')}, lowest ${f(least)}`);
  // A ledge is a line along a front, and a stage is a step on it: from one end of a long
  // warehouse's front to the other, over the stage in the middle.
  const q = stand(127.69, 3.75, -165);
  let lowest = 99;
  run(q, 4, () => ({ yaw: SOUTH, forward: 1 }), (pl) => { lowest = Math.min(lowest, pl.py); return pl.pz < -147.6; });
  check('the ledge along a long warehouse\'s front (3.75 m) -> over its stage (4 m) -> on to the far end', q.pz >= -147.6 && lowest > 3.7 && q.py < 3.8, `${where(q)}, lowest ${f(lowest)}`);
  // And in the entered warehouse, a beam across the well joins the two upper lofts.
  const r = stand(134.8, 8, -86);
  run(r, 3, () => ({ yaw: SOUTH, forward: 1 }), (pl) => pl.pz < -78);
  check('upper loft -> the beam across the well -> the upper loft on the other side', r.pz >= -78 && near(r.py, 8), where(r));
});

section(() => {
  // At each end of the outer row, in the corner by the outer wall, scaffolding goes up the
  // end warehouse in three stages to its eaves.
  for (const [name, z, yaw] of [['south', 31.46, NORTH], ['north', -171.46, SOUTH]]) {
    const p = stand(156, 0, z);
    const s1 = pull(p, EAST, (pl) => pl.px > 158.6, 3.1), s2 = pull(p, EAST, (pl) => pl.px > 161.4, 6.3), s3 = pull(p, EAST, (pl) => pl.px > 164.2, 9.5);
    let up = false;
    run(p, 0.3, () => ({ yaw }));
    run(p, 3, (t, pl) => ({ yaw, forward: 1, jumpPressed: t === 0 }), (pl) => !(up = pl.state === 'ground' && pl.py > 12));
    check(`the ${name} end of the outer row -> scaffold 3.2 -> 6.4 -> 9.6 -> the end warehouse's eaves (12 m)`, s1 && s2 && s3 && up, `${where(p)}, ${[s1, s2, s3, up].map((v) => (v ? 1 : 0)).join('')}`);
  }
});

section(() => {
  // A roof run along the inner row: the ridge of one long warehouse, over its stepped
  // gable, a jump across the lane, the ridge of the next to its far end by the basin.
  const p = stand(137, 20.6, -112);
  let lowest = 99, end = false;
  run(p, 8, leap(SOUTH, 0, 1, 2), (pl) => {
    lowest = Math.min(lowest, pl.py);
    return !(end = pl.pz > -72.6 && pl.state === 'ground');
  });
  check('a ridge of the inner row -> over the lane by a jump -> the next ridge, to the gable over the basin', end && lowest > 20.4, `${where(p)}, lowest ${f(lowest)} m`);
  // And off the end of it: over the quay and 25 m down into the basin.
  let top = 0;
  run(p, 5, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: t === 0, crouchHeld: pl.pz > -71.5 }), (pl) => {
    top = Math.max(top, pl.speed);
    return !(pl.py < -3.9 && pl.state !== 'air' && pl.pz > -48);
  });
  check('the gable over the basin -> a leap over the quay -> into the basin, and on past the crane\'s pier', near(p.py, -4, 0.1) && p.pz > -48 && top > 28, `${where(p)}, top speed ${f(top)} m/s`);

  // And along the outer row: from a flat roof onto the ridge of the gabled warehouse
  // beside it, and from that ridge a jump that comes up short of the flat roof across
  // the lane and is caught on its wall.
  const q = stand(160, 16, -114);
  let there = false;
  run(q, 8, leap(SOUTH, 0, 1), (pl) => !(there = pl.state === 'ground' && near(pl.py, 16) && pl.pz > -91));
  check('a flat roof of the outer row -> the ridge beside it -> over the lane, caught on the wall -> the next flat roof', there, where(q));
});

section(() => {
  // The outer row's lanes end at the outer wall and are climbed by kicks: up between a
  // tall warehouse and a gabled one, and out onto the gabled one's eaves.
  const p = stand(160, 0, -94);
  let last = 0, final = false, out = false;
  run(p, 14, (t, pl) => {
    if (pl.state === 'mantle' || final) return { yaw: NORTH, forward: 1 };
    if (pl.state === 'ground') {
      last = -1;
      return { yaw: SOUTH, forward: 1, jumpPressed: true };
    }
    const side = pl.pz < -96 + 0.62 ? -1 : pl.pz > -92 - 0.62 ? 1 : 0, tap = pl.state === 'air' && side !== 0 && side !== last;
    if (tap) {
      last = side;
      final = side === 1 && pl.py + RISE_PER_KICK >= 12 - 3;
    }
    return { yaw: EAST, jumpPressed: tap };
  }, (pl) => !(out = pl.state === 'ground' && pl.py > 12 && pl.pz < -96));
  check('a lane of the outer row -> kicks between its walls -> the eaves of the gabled warehouse (12 m)', out, where(p));
});

section(() => {
  // Whatever can be seen is drawn, from where the city's own check does not stand: on
  // every roof, stage, scaffold and deck of this side, on a 3 m grid, and on the lofts
  // and floors indoors. A look that lands on a solid face of this side must find
  // something drawn there.
  const CELL = 2, drawnIn = new Map();
  for (const chunk of level.chunks) {
    for (const [, g] of chunk.groups) {
      for (let i = 0; i < g.idx.length; i += 3) {
        const [a, b, c] = [g.idx[i], g.idx[i + 1], g.idx[i + 2]].map((k) => [g.pos[k * 3], g.pos[k * 3 + 1], g.pos[k * 3 + 2]]);
        if (Math.max(a[0], b[0], c[0]) < 119 || Math.min(a[2], b[2], c[2]) > 36 || Math.max(a[2], b[2], c[2]) < -177) continue;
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
  const mine = (p) => p[0] > 120.5 && p[0] < 167.9 && p[2] > -175 && p[2] < 34;
  const look = newTrace(), rng = mulberry32(5), wrong = [];
  const looksFrom = (eye, count) => {
    for (let r = 0; r < count; r++) {
      const yaw = rng() * Math.PI * 2, dy = rng() * 1.7 - 0.95, k = Math.sqrt(Math.max(0, 1 - dy * dy)), d = [Math.sin(yaw) * k, dy, Math.cos(yaw) * k];
      for (let s = 0; s < 36; s += 6) {
        const p = eye.map((v, i) => v + d[i] * s), q = eye.map((v, i) => v + d[i] * (s + 6));
        world.trace(p[0], p[1], p[2], q[0], q[1], q[2], 0.004, 0.004, 0.004, look);
        if (look.startSolid) break;
        if (look.fraction === 1) continue;
        const hit = p.map((v, i) => v + (q[i] - v) * look.fraction), n = [look.nx, look.ny, look.nz];
        if (mine(hit) && !drawn(hit, n) && !neverDrawn(hit, n)) wrong.push(`nothing drawn at ${hit.map(f)}, seen from ${eye.map(f)}`);
        break;
      }
    }
  };
  const probe = newTrace();
  let eyes = 0;
  const standsAt = (x, y, z) => {
    world.trace(x, y + 1, z, x, y + 1, z, 0.3, 0.9, 0.3, probe);
    return !probe.startSolid;
  };
  for (let x = 122; x < 168; x += 3) {
    for (let z = -174; z < 34; z += 3) {
      const top = topAt(x, z, 40);
      if (top > -10 && (top > 0.5 || z >= 3 || top < -3.5) && standsAt(x, top + 0.02, z)) {
        eyes++;
        looksFrom([x, top + 1.6, z], 60);
      }
    }
  }
  const indoors = [[137, 4, -88], [137, 4, -76], [129.6, 4, -82], [144.4, 4, -82], [137, 8, -88], [137, 8, -76], [129.6, 8, -82], [144.4, 8, -82], [134.8, 8, -82], [137, 0, -82], [131, 0, -88], [141, 0, -76],
    [142.1, 16, -46], [144.6, 0, -46], [139.6, 5.33, -43.5], [144.6, 8, -43.5], [139.6, 13.33, -48.5], [140.65, 4, -121.9], [142.15, 8, -115.35], [162.9, 4, -24.65], [156.35, 8, -26.15], [162.9, 12, -24.65], [156.35, 16, -26.15]];
  for (const [x, y, z] of indoors) {
    if (!standsAt(x, y + 0.02, z)) throw new Error(`nowhere to stand at ${x}, ${y}, ${z}`);
    eyes++;
    looksFrom([x, y + 1.6, z], 160);
  }
  check('whatever can be seen of this side from its roofs, stages, decks, lofts and stairs is drawn', eyes > 400 && wrong.length === 0, `${eyes} places${wrong.length ? `; ${wrong.length} wrong, first: ${wrong[0]}` : ''}`);
});

section(() => {
  // The streets are left to whoever runs them. Nothing stands on the ground of the ring
  // street, the back street (beside the basin, the wharf) or the gate street: what
  // reaches out over them is a storey up, on the walls.
  const low = (b) => b.min[1] > -0.5 && b.min[1] < 3 && b.max[1] > 0.05;
  const within = (b, x0, x1, z0, z1) => b.max[0] > x0 && b.min[0] < x1 && b.max[2] > z0 && b.min[2] < z1;
  // (Of the ring street, which is not this side's, the strip along this side's fronts.)
  const streets = [['ring street', 126, 127.99, -175, -67.1], ['ring street', 126, 127.99, -20.9, 34], ['back street', 146.45, 151.99, -175, 34], ['gate street', 128, 168, -133.99, -126.01]];
  const inTheWay = streets.flatMap(([name, ...box]) => level.brushes.filter((b) => low(b) && within(b, ...box)).map((b) => `${name}: ${f(b.min[0])}, ${f(b.min[1])}, ${f(b.min[2])}`));
  check('nothing stands in the ring street, the back street or the gate street', inTheWay.length === 0, inTheWay.slice(0, 4).join(' | '));
  // And the back street is 6 m clear from end to end at the height of a runner.
  const probe = { fraction: 1, nx: 0, ny: 0, nz: 0, startSolid: false };
  world.trace(149.2, 1.3, -174, 149.2, 1.3, 33, 2.75, 0.9, 0.3, probe);
  check('the back street is clear from one end to the other, right up to the coping on the wharf\'s edge', probe.fraction === 1 && !probe.startSolid, `stopped at z ${f(-174 + 207 * probe.fraction)}`);
});

section(() => {
  // Random play from places all over this side, first with everything standing and then
  // with everything that breaks broken: nobody leaves the world and nobody is held fast.
  const things = new Breakables(world, level.breakables);
  const starts = [[137, 0, -82], [137, 4, -76], [144.4, 8, -88], [144.6, 0, -46], [142, 16, -46], [129.9, -2.4, -45], [133, -4, -30], [143, -4, -63], [149, 0, -100],
    [149, 0, -40], [143, 0, -141], [143.5, 0, -119], [160, 0, -94], [160, 0, -66], [160, 0, -27.8], [137, 21, -157], [160, 16, -152], [160, 18, -140], [137, 0, 8], [160, 16, 0], [137, 0, -69], [137, 0, -18], [148, 0, -130], [156, 0, -172.5]];
  const { min, max } = level.bounds, problems = [];
  let ticks = 0;
  for (const open of [false, true]) {
    if (open) things.breakAll();
    starts.forEach(([x, y, z], n) => {
      const rng = mulberry32(2200 + n + (open ? 500 : 0)), p = new PlayerController(world, { x, y, z });
      let input = { ...IDLE }, anchor = [x, y, z], held = 0;
      try {
        for (let i = 0; i < 120 * 60; i++) {
          if (i % 30 === 0) input = { forward: rng() < 0.75 ? 1 : rng() < 0.5 ? -1 : 0, strafe: rng() < 0.3 ? (rng() < 0.5 ? 1 : -1) : 0, crouchHeld: rng() < 0.2, yaw: input.yaw + (rng() - 0.5) * 1.6 };
          p.step(T.tick, { ...input, jumpPressed: rng() < 0.06 });
          p.events.length = 0;
          ticks++;
          if (p.px < min[0] || p.px > max[0] || p.py < min[1] || p.py > max[1] || p.pz < min[2] || p.pz > max[2]) throw new Error('left the world');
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
  check(`random play from ${starts.length} places on this side, everything standing and everything broken: nobody escapes or sticks`, problems.length === 0,
    problems.length ? problems.slice(0, 4).join('; ') : `${(ticks / 120 / 60).toFixed(0)} minutes of play`);
});

finish();
