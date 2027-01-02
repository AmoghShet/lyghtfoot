// Headless checks on the castle, north of the ring: `node test/castle.test.js`. Scripted
// players take each way that was built there; looks go out from every place a person can
// stand; and the castle's outer faces are tried as a way out of the world.
import { level, world, T, IDLE, NORTH, SOUTH, EAST, WEST, f, near, where, yawTo, check, section, finish, run, stand, reach, follow, topAt, newTrace } from './harness.js';
import { Breakables } from '../src/breakables.js';
import { mulberry32 } from '../src/rng.js';
import { PlayerController } from '../src/movement.js';
import { CASTLE } from '../src/world/castle.js';
import { AQUEDUCT, GATES, CITY } from '../src/world/perimeter.js';

const AXIS = GATES.north.at, WARD = 4, HIGH = 10;
const things = new Breakables(world, level.breakables);
const feet = (p) => [p.px, p.py, p.pz];
const heading = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];
const inCastle = (b) => b.max[2] < -222.9 || (b.min[0] > AQUEDUCT - 2.1 && b.max[0] < AQUEDUCT + 2.1 && b.min[2] > -216);

// Whether a point on a solid, seen from the side its face looks to, has a drawn face there.
const shown = (() => {
  const CELL = 2, drawnIn = new Map();
  for (const chunk of level.chunks) {
    for (const [, g] of chunk.groups) {
      for (let i = 0; i < g.idx.length; i += 3) {
        const [a, b, c] = [g.idx[i], g.idx[i + 1], g.idx[i + 2]].map((v) => [g.pos[v * 3], g.pos[v * 3 + 1], g.pos[v * 3 + 2]]);
        if (Math.min(a[2], b[2], c[2]) > -150) continue;
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
        if (l < 1e-9) continue;
        const tri = { a, b, c, n: n.map((v) => v / l) };
        const lo = [0, 1, 2].map((v) => Math.floor((Math.min(a[v], b[v], c[v]) - 0.15) / CELL)), hi = [0, 1, 2].map((v) => Math.floor((Math.max(a[v], b[v], c[v]) + 0.15) / CELL));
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
  // A look that lands exactly on the edge of a sloped solid is given the normal of a face
  // with no area. There it is enough that something drawn passes through the point.
  const edgeOn = (p) => (drawnIn.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)},${Math.floor(p[2] / CELL)}`) ?? []).some((t) => Math.abs(dot3(less(p, t.a), t.n)) < 0.03
    && [[t.a, t.b], [t.b, t.c], [t.c, t.a]].every(([s, q]) => dot3(cross(less(q, s), less(p, s)), t.n) > -0.05 * Math.hypot(...less(q, s))));
  return (p, n) => drawn(p, n) || neverDrawn(p, n) || edgeOn(p);
})();

// Every place in the castle where a person can stand, on a grid: out of doors, indoors,
// on walks, galleries and roofs. Each is [x, floor, z].
const places = (() => {
  const probe = newTrace(), found = [];
  for (let x = -63.5; x < 88; x += 2.5) {
    for (let z = -339.5; z < -223; z += 2.5) {
      let last = Infinity;
      for (let y = 56; y > -5; y -= 0.5) {
        world.trace(x, y + 0.95, z, x, y + 0.95, z, 0.3, 0.9, 0.3, probe);
        if (probe.startSolid) continue;
        world.trace(x, y + 0.95, z, x, y + 0.35, z, 0.3, 0.9, 0.3, probe);
        if (probe.fraction === 1 || probe.ny < T.walkableY) continue;
        const floor = y + 0.05 - 0.6 * probe.fraction;
        if (last - floor > 1) found.push([x, floor, z]);
        last = floor;
      }
    }
  }
  return found;
})();

section(() => {
  // Whatever can be seen is drawn. Looks go out in all directions from every such place.
  const look = newTrace(), rng = mulberry32(25), wrong = [];
  for (const [x, floor, z] of places) {
    const eye = [x, floor + 1.6, z];
    for (let r = 0; r < 90; r++) {
      const yaw = rng() * Math.PI * 2, dy = rng() * 1.9 - 0.95, flat = Math.sqrt(Math.max(0, 1 - dy * dy));
      const d = [Math.sin(yaw) * flat, dy, Math.cos(yaw) * flat];
      for (let s = 0; s < 42; s += 6) {
        const p = eye.map((v, i) => v + d[i] * s), q = eye.map((v, i) => v + d[i] * (s + 6));
        world.trace(p[0], p[1], p[2], q[0], q[1], q[2], 0.004, 0.004, 0.004, look);
        if (look.startSolid) break;
        if (look.fraction === 1) continue;
        const hit = p.map((v, i) => v + (q[i] - v) * look.fraction);
        if (hit[2] < -222.9 && !shown(hit, [look.nx, look.ny, look.nz])) wrong.push(`nothing drawn at ${hit.map(f)}, seen from ${eye.map(f)}`);
        break;
      }
    }
  }
  check('whatever can be seen from anywhere a person can stand in the castle is drawn', places.length > 1500 && wrong.length === 0,
    `${places.length} places, ${places.length * 90} looks${wrong.length ? `; ${wrong.length} wrong, first: ${wrong.slice(0, 3).join(' | ')}` : ''}`);
});

section(() => {
  // The way down, at a run: from the inner ward by the inner gate, the outer ward, the
  // gatehouse, the bridge, the gate in the ring's wall and the ramp to the ring's back
  // street. Its middle is clear: the runner never leaves the line and is never slowed.
  const p = stand(AXIS, HIGH, -296);
  let slowest = 99, off = 0;
  run(p, 14, () => ({ yaw: SOUTH, forward: 1 }), (pl) => {
    if (pl.pz > -294) slowest = Math.min(slowest, pl.speed);
    off = Math.max(off, Math.abs(pl.px - AXIS));
    return pl.pz < -197;
  });
  check('the way down is run from the inner ward to the ring without a check or a turn', p.pz >= -197 && near(p.py, 0, 0.3) && slowest > 8.5 && off < 0.05, `${where(p)}, slowest ${f(slowest)} m/s, ${f(off)} m off the line`);
});

// Runs at `yaw`, pressing jump once when `when` first holds, until standing where `done` holds.
function hop(p, yaw, when, done, seconds = 4) {
  let pressed = false, ok = false;
  run(p, seconds, (t, pl) => {
    const press = !pressed && when(pl);
    pressed ||= press;
    return { yaw, forward: 1, jumpPressed: press };
  }, (pl) => !(ok = pl.state === 'ground' && done(pl)));
  return ok;
}
// Walks through points one at a time; says at which one it stopped, or -1 if at none.
function legs(p, route, seconds = 10) {
  return route.findIndex((leg) => !follow(p, [leg], seconds));
}
const cut = (p, yaw) => things.strike(feet(p), heading(yaw)).filter((t) => t.kind === 'door').length;

section(() => {
  // The keep: up the stair on its east face to the door, in, and up round the inside of
  // its walls, a flight and a gallery at a time, to the roof.
  const p = stand(7, HIGH, -300);
  const up = follow(p, [[4.2, -303.5], [4.2, -319], [4.2, -320.3]], 8);
  run(p, 0.5, () => ({ yaw: WEST, forward: 1 }));
  const shut = p.px > 2.9, opened = cut(p, WEST);
  check('the keep: the stair up its east face comes to a door at the first floor, which a stroke opens', up && near(p.py, 16) && shut && opened === 1, `${where(p)}, ${opened} opened`);
  const stop = legs(p, [[-1.5, -320.5], [-3, -325], [-15.5, -325], [-23.7, -325], [-25, -323.5], [-25, -311.5], [-25, -310.6], [-22.8, -311], [-22.8, -325],
    [-21, -325], [-11, -325], [-2.3, -325], [-1, -323.5], [-1, -311.5], [-1, -310], [AXIS, -304]]);
  check('inside it four flights and two galleries climb through both halls to the roof (42 m)', stop === -1 && near(p.py, 42), `${where(p)}${stop >= 0 ? `, stopped at leg ${stop}` : ''}`);
  things.restore();
  // Between the roof and the head of the walls round it, 9 m above, there is nothing to stand on.
  const inKeep = places.filter(([x, , z]) => x > -29 && x < 3 && z > -329 && z < -297), between = inKeep.filter(([, y]) => y > 42.95 && y < 50.9);
  check('the roof is the highest place in the city that a way leads to: nothing stands between it and the head of the walls round it', inKeep.some(([, y]) => near(y, 42)) && between.length === 0,
    between.length ? `something at ${between[0].map(f)}` : `${inKeep.filter(([, y]) => near(y, 42)).length} places on the roof at 42 m, the walls' head at 51 m`);
});

section(() => {
  // The great window in the roof's south side looks down the castle's line. A runner goes
  // over its sill and out, comes down on the inner gate's ramp, and, landing in a slide,
  // is carried through the gatehouse and over the bridge.
  const leap = (slide) => {
    const p = stand(AXIS, 42, -322);
    let top = 0, off = 0, landed = null;
    run(p, 9, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.pz > -297.8 && pl.py > 40, crouchHeld: slide && pl.pz > -296 && pl.py < 30 }), (pl) => {
      top = Math.max(top, pl.speed);
      off = Math.max(off, Math.abs(pl.px - AXIS));
      if (!landed && pl.pz > -296 && pl.state !== 'air') landed = [pl.pz, pl.py];
      return pl.pz < -224;
    });
    return { p, top, off, landed };
  };
  const a = leap(false), b = leap(true);
  check("a leap from the keep's window comes down on the ramp of the inner gate", a.landed && a.landed[0] > -287 && a.landed[0] < -267 && a.landed[1] < 10 && b.landed && b.landed[0] > -287 && b.landed[0] < -267,
    `landed at z ${a.landed ? f(a.landed[0]) : '?'}, y ${a.landed ? f(a.landed[1]) : '?'}`);
  check('landed in a slide, it is carried down the way and out over the bridge, faster than any run', b.p.pz >= -224 && b.top > 30 && b.off < 0.05 && a.top < b.top, `top speed ${f(b.top)} m/s sliding, ${f(a.top)} m/s on foot`);
});

// A climber who knows the way up an inside corner: run up one wall, kick off it near the
// top of the run, turn to the next wall and run up that, and so on. Now and then it
// kicks twice running, lets go early, or pushes off sideways: whatever might get it past
// what is over its head. Returns how far above its start its feet got.
function scramble(start, yaws, seconds, rng) {
  const p = stand(...start);
  let top = p.py, which = 0, early = 0.05 + rng() * 0.6, again = 0, drift = 0;
  run(p, seconds, (t, pl) => {
    const yaw = yaws[which % yaws.length];
    if (pl.state === 'ground') return { yaw, forward: 1, jumpPressed: t > 0.1 };
    if (again > 0) {
      again--;
      return { yaw, forward: 1, jumpPressed: true, strafe: drift };
    }
    if (pl.state === 'climb' && pl.climbTop - pl.py < early) {
      which += 1 + (yaws.length > 2 && rng() < 0.5 ? 1 : 0);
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
    // Whoever goes out by the keep's window is outside the keep, not over its wall.
    if (pl.pz < -297.3 || start[1] < 40) top = Math.max(top, pl.py);
  });
  return top - start[1];
}

section(() => {
  // The castle's outer faces are the edge of the world, and an inside corner between two
  // walls can be climbed for as long as the walls go on. Each of these corners is tried by
  // such a climber, many times over. It gets a long way up, and no further than the
  // underside of what stands out over it: 4 m of gallery on the curtains, the corbelled
  // head of the walls round the keep's roof.
  const D = Math.PI / 4, rng = mulberry32(2501);
  const corners = [
    ["the keep's roof, north-west", [-25, 42, -325], [NORTH, WEST], 47.5],
    ["the keep's roof, north-east", [-1, 42, -325], [NORTH, EAST], 47.5],
    ["the keep's roof, south-west", [-25, 42, -301], [SOUTH, WEST], 47.5],
    ["the keep's roof, south-east", [-1, 42, -301], [SOUTH, EAST], 47.5],
    ['the outer ward, north-west', [-61.5, WARD, -282.5], [NORTH, WEST, NORTH + D], 30],
    ['the outer ward, north-east', [85.5, WARD, -282.5], [NORTH, EAST, NORTH - D], 30],
    ['the outer ward, south-west', [-61.5, WARD, -245.5], [SOUTH, WEST, SOUTH - D], 30],
    ['the outer ward, south-east', [85.5, WARD, -245.5], [SOUTH, EAST, SOUTH + D], 30],
    ['the inner ward, north-west', [-32.5, HIGH, -332.5], [NORTH, WEST, NORTH + D], 36],
    ['the inner ward, north-east', [57.5, HIGH, -332.5], [NORTH, EAST, NORTH - D], 36],
    ["the ditch's west end", [-60, -4, -226.5], [SOUTH, WEST, SOUTH - D], 27],
    ["the ditch's east end", [84, -4, -226.5], [SOUTH, EAST, SOUTH + D], 27],
    ['the west tower over the ditch', [-62.5, 0.6, -233.5], [WEST, NORTH + D], 30],
  ];
  const past = [];
  let best = 0, tries = 0;
  for (const [name, at, yaws, underside] of corners) {
    let top = 0;
    for (let i = 0; i < 40; i++) {
      const start = [at[0] + (rng() - 0.5) * 3, at[1], at[2] + (rng() - 0.5) * 3];
      try {
        top = Math.max(top, scramble(start, rng() < 0.5 ? yaws : [...yaws].reverse(), 7, rng));
        tries++;
      } catch { /* that start was inside the tower */ }
    }
    best = Math.max(best, top);
    // Standing, a body is 1.8 m: feet that high under the overhang have a head against it.
    if (at[1] + top > underside - 1.8 + 0.06) past.push(`${name}: feet reached ${f(at[1] + top)} m, the overhang is at ${underside} m`);
  }
  check('no inside corner of the outer walls, or of the walls round the roof of the keep, is climbed past what overhangs it', tries > 300 && best > 8 && past.length === 0,
    past.length ? past.join(' | ') : `${tries} climbs at ${corners.length} corners; the best gained ${f(best)} m`);
});

section(() => {
  // Every outer curtain stands 26 m above the ground inside it, and a lane 6 m wide along
  // its foot is clear: nothing stands in it to climb from. Looked for from under the
  // galleries down, every 2 m along each curtain and every metre across the lane.
  const o = CASTLE.outer, i = CASTLE.inner, T6 = 6, stood = [];
  const lanes = [
    ['x', o.x0 + T6, 1, [o.z0 + T6 + 9, -243 - 9], WARD, 30], ['x', o.x1 - T6, -1, [o.z0 + T6 + 9, -243 - 9], WARD, 30],
    ['z', o.z0 + T6, 1, [o.x0 + T6 + 9, i.x0 - 1], WARD, 30], ['z', o.z0 + T6, 1, [i.x1 + 1, o.x1 - T6 - 9], WARD, 30],
    ['x', i.x0 + T6, 1, [i.z0 + T6 + 9, i.z1 - 0.5], HIGH, 36], ['x', i.x1 - T6, -1, [i.z0 + T6 + 9, i.z1 - 0.5], HIGH, 36],
    ['z', i.z0 + T6, 1, [i.x0 + T6 + 9, i.x1 - T6 - 9], HIGH, 36],
  ];
  let points = 0;
  for (const [across, face, into, [a0, a1], ground, head] of lanes) {
    for (let a = a0; a <= a1; a += 2) {
      for (let d = 0.5; d < 6; d += 1) {
        const [x, z] = across === 'x' ? [face + into * d, a] : [a, face + into * d];
        const top = topAt(x, z, head - 0.5);
        points++;
        if (top > ground + 0.4 || head - ground < 26) stood.push(`${f(x)}, ${f(top)}, ${f(z)}`);
      }
    }
  }
  check('every outer curtain is 26 m above the ground inside it, with nothing standing within 6 m of its foot', points > 600 && stood.length === 0, `${points} points${stood.length ? `; something at ${stood.slice(0, 4).join(' | ')}` : ''}`);
});

section(() => {
  // Leaps from the keep's window, as they come: from anywhere on the roof, at a run or
  // out of a slide, jumped or not, aimed anywhere in the window. The window is 2 m wide in
  // a wall 3 m thick, so none can leave it far off the line south, and every one comes
  // down inside the castle, none on the gallery of the curtain to the west.
  const rng = mulberry32(2502), out = [];
  let widest = 0, fastest = 0;
  for (let n = 0; n < 240; n++) {
    const from = [-21.5 + rng() * 19, 42, -321.5 + rng() * 17], aim = AXIS - 0.7 + rng() * 1.4, slide = rng() < 0.5, jumpAt = -300 + rng() * 2.6, hopAt = -316 + rng() * 8, dive = rng() < 0.5;
    const p = stand(...from);
    let yaw = yawTo(aim - from[0], -299.5 - from[2]), hopped = false;
    const start = { ...IDLE };
    run(p, 9, (t, pl) => {
      if (pl.pz < -300.4 && pl.py > 40) yaw = yawTo(aim - pl.px, -299.5 - pl.pz);
      const hopNow = slide && !hopped && pl.state === 'ground' && pl.pz > hopAt && pl.pz < -306;
      hopped ||= hopNow;
      return { ...start, yaw, forward: 1, jumpPressed: hopNow || (pl.state !== 'air' && pl.pz > jumpAt && pl.py > 40), crouchHeld: (slide && hopped && pl.state === 'air' && pl.pz < -304) || (dive && pl.py < 38) };
    }, (pl) => {
      // (The west curtain's gallery is 18 m west of the line, its roof's edge at 38.4 m.)
      if (pl.py > 38.4 && pl.pz > -297) widest = Math.max(widest, Math.abs(pl.px - AXIS));
      fastest = Math.max(fastest, pl.speed);
      return pl.py > -20 && pl.py < 60;
    });
    const inside = p.py > -5 && p.py < 27 && p.px > -64 && p.px < 88 && p.pz > -335 && p.pz < -150 && (p.pz > -285 || (p.px > -35 && p.px < 60));
    if (!inside) out.push(where(p));
  }
  check("no leap from the keep's window leaves the castle", out.length === 0 && widest < 14, out.length ? `${out.length} did: ${out.slice(0, 3).join(' | ')}` : `240 leaps, the widest ${f(widest)} m off the line while still above the galleries, the fastest ${f(fastest)} m/s`);
});

section(() => {
  // The great hall: in by the door at its low end, through the screen, down the middle
  // between the tables and out by the door on the dais.
  const p = stand(14, HIGH, -308);
  const to = follow(p, [[14, -311.3]], 3), shut = p.pz > -312.5, a = cut(p, NORTH);
  const through = legs(p, [[14, -314.5], [17, -320], [43, -320], [50, -316], [50, -313.4]]);
  const b = cut(p, SOUTH), outside = follow(p, [[50, -309]], 3);
  check('the great hall is gone into by the door at its low end and out of by the door on its dais', to && shut && a === 1 && through === -1 && b === 1 && outside && near(p.py, HIGH), `${where(p)}, doors opened ${a} and ${b}`);
  things.restore();
  // Its roof's frame is a way down its length: the stair to the gallery, the first tie
  // beam (at a run from the gallery's back wall), the purlin (up the post that carries
  // it), and along the purlin to the hall's far end.
  const q = stand(13.5, HIGH, -314.2);
  const stair = legs(q, [[11.7, -314.8], [11.7, -323.2], [11.5, -324.5]]) === -1 && near(q.py, 14);
  const tie = hop(q, EAST, (pl) => pl.px > 12.2, (pl) => near(pl.py, 17.75));
  // (A pull-up hands back the speed of the run, and the beam is 0.6 m wide: the runner checks on it.)
  run(q, 0.3, (t, pl) => ({ yaw: EAST, forward: pl.vx > 0.5 ? -1 : 0 }));
  const post = follow(q, [[15.3, -323]], 3), purlin = hop(q, SOUTH, (pl) => pl.pz > -321.6, (pl) => near(pl.py, 21.5));
  const far = follow(q, [[17, -320], [51, -320]], 6);
  check('from its gallery: onto the first tie beam, up onto the purlin, and along it to the far end, 11 m above the floor', stair && tie && post && purlin && far && near(q.py, 21.5),
    `${where(q)}, steps ${[stair, tie, post, purlin, far].map((v) => (v ? 1 : 0)).join('')}`);
});

section(() => {
  // The chapel: in by the west door, out by the north one; the vestry is the step to its roof.
  const p = stand(22, HIGH, -300);
  const to = follow(p, [[25.6, -300]], 3), a = cut(p, EAST);
  const nave = legs(p, [[29, -300], [43, -300], [43, -303.8]]), b = cut(p, NORTH), outside = follow(p, [[43, -308]], 3);
  check('the chapel is gone into by its west door and out of by its north one', to && a === 1 && nave === -1 && b === 1 && outside && p.pz < -305, `${where(p)}, doors opened ${a} and ${b}`);
  things.restore();
  const q = stand(38, HIGH, -311.4);
  const vestry = hop(q, SOUTH, (pl) => pl.pz > -309.6, (pl) => near(pl.py, 13.3));
  run(q, 0.2, () => ({}));
  const roof = hop(q, SOUTH, () => true, (pl) => pl.py > 16.5 && pl.pz > -305.2);
  check('the vestry against it is the step to its roof', vestry && roof, where(q));
});

section(() => {
  // The stables: the beam over the open front is caught at a run, like a ledge; from the
  // high back edge of the roof the inner ward is a running jump; and a runner down the
  // stalls goes through the boards between them with the sword.
  const caught = [3, 3.6, 4.2, 4.8].filter((from) => hop(stand(-31, WARD, -263), NORTH, (pl) => pl.pz < -270 + from, (pl) => pl.py > 7.2 && pl.pz < -270, 3)).length;
  const p = stand(-31, WARD, -263);
  const up = hop(p, NORTH, (pl) => pl.pz < -266.4, (pl) => pl.py > 7.2 && pl.pz < -270);
  const over = hop(p, NORTH, (pl) => pl.pz < -277.3, (pl) => near(pl.py, HIGH) && pl.pz < -285);
  check("the stables' front beam is caught at a run from 3 to 5 m out, and from the roof's back edge the inner ward is a running jump", caught === 4 && up && over, `${caught} of 4 caught; ${where(p)}`);
  const q = stand(-55.8, WARD, -274.9);
  let broke = 0, slowest = 99;
  run(q, 4, (t, pl) => {
    broke += things.strike(feet(pl), heading(EAST)).filter((thing) => thing.max[0] - thing.min[0] < 0.2).length;
    return { yaw: EAST, forward: 1 };
  }, (pl) => {
    if (pl.px > -54) slowest = Math.min(slowest, pl.speed);
    return pl.px < -29;
  });
  check('a runner down the stalls cuts through the five boards between them without slowing', broke === 5 && slowest > 8.5 && q.px >= -29, `${broke} broken, slowest ${f(slowest)} m/s, ${where(q)}`);
  things.restore();
});

section(() => {
  // The barracks: in by the door on the ward's street, up the stair to the loft, down
  // again and out by the door in its east end.
  const p = stand(-49, WARD, -262);
  const to = follow(p, [[-49, -259.6]], 3), a = cut(p, SOUTH);
  const loft = legs(p, [[-49, -257], [-49.5, -251.6], [-43, -251.6], [-40, -254.5]]), on = near(p.py, 8);
  const down = legs(p, [[-42.5, -251.6], [-49.5, -251.6], [-47, -254.5], [-31.8, -254.5]]), b = cut(p, EAST), outside = follow(p, [[-27, -254.5]], 3);
  check('the barracks are gone into from the street, up to the loft and down, and out by the east door', to && a === 1 && loft === -1 && on && down === -1 && b === 1 && outside && near(p.py, WARD), `${where(p)}, doors opened ${a} and ${b}`);
  things.restore();
  const q = stand(-45, 12, -240.5);
  check("from the front curtain's walk the barracks' roof is a running jump", hop(q, NORTH, (pl) => pl.pz < -242.6, (pl) => pl.py > 11.9 && pl.pz < -250), where(q));
});

section(() => {
  // The smithy's end is 5 m of flat brick to the eaves: run up. The crates against the
  // stores are the steps to its roof, and from its roof the inner ward is a jump down.
  const p = stand(38, WARD, -252.5);
  check("the smithy's end wall is run up to its roof", hop(p, WEST, (pl) => pl.px < 31.5, (pl) => pl.py > 8.9 && pl.px < 30), where(p));
  const q = stand(37, WARD, -264);
  const a = hop(q, NORTH, (pl) => pl.pz < -266.5, (pl) => near(pl.py, 6.1) && pl.pz < -269, 3);
  run(q, 0.3, () => ({}));
  const b = hop(q, EAST, () => true, (pl) => near(pl.py, 8.2) && pl.px > 38.1, 3);
  run(q, 0.3, () => ({}));
  const c = hop(q, NORTH, () => true, (pl) => pl.py > 11.5 && pl.pz < -270, 3);
  follow(q, [[q.px, -274.2]], 3);
  const d = hop(q, NORTH, (pl) => pl.pz < -277.5 && pl.state === 'ground', (pl) => near(pl.py, HIGH) && pl.pz < -285, 5);
  check('the crates against the stores are the steps to its roof, and from its roof the inner ward is a jump down', a && b && c && d, `${where(q)}, steps ${[a, b, c, d].map((v) => (v ? 1 : 0)).join('')}`);
});

// Climbs a shaft by kicking between its north and south walls; the way out is in the
// south one. As the world's own checks climb a tower: at each wall in turn it taps jump,
// and once the next crossing would bring it within reach of the sill it turns to face
// the way out and holds forward.
function climbShaft(player, { north, south, target, seconds }) {
  let last = 0, final = false;
  return reach(player, seconds, (t, p) => {
    if (p.state === 'mantle') return { yaw: SOUTH, forward: 1 };
    if (p.state === 'ground') {
      last = 1;
      final = false;
      return { yaw: NORTH, forward: 1, jumpPressed: south - p.pz > 0.75 };
    }
    if (final) return { yaw: SOUTH, forward: 1 };
    const side = p.pz < north + 0.62 ? -1 : p.pz > south - 0.62 ? 1 : 0;
    const tap = p.state === 'air' && side !== 0 && side !== last;
    if (tap) {
      last = side;
      final = side === -1 && p.py + 1.4 >= target - 3;
    }
    return { yaw: EAST, jumpPressed: tap };
  }, target, (p) => p.pz > south - 0.25);
}

section(() => {
  // The water tower: a door at its foot, which a stroke opens; up the shaft by kicks to the
  // doorway 18 m up; out onto the channel and along it, over the ward, the front
  // curtain, the ditch, the ring and the moat, into the turret on the old north wall.
  const p = stand(74, WARD, -276.3);
  const to = follow(p, [[75.6, -276.3]], 3), a = cut(p, EAST);
  const inside = follow(p, [[AQUEDUCT, -276.3], [AQUEDUCT, -275.2]], 3);
  const up = climbShaft(p, { north: -278.2, south: -274.4, target: 22, seconds: 20 });
  check('the water tower is climbed by kicks from its door to the doorway onto the channel (18 m)', to && a === 1 && inside && up, `${where(p)}, doors opened ${a}`);
  let off = 0;
  const along = follow(p, [[AQUEDUCT, -270], [AQUEDUCT, -160], [AQUEDUCT, CITY.north - 6]], 20);
  run(p, 0.1, () => ({}), (pl) => { off = Math.max(off, Math.abs(pl.px - AQUEDUCT)); });
  check('and the channel is run from there to the turret on the old wall, 120 m at the height of its gallery', along && near(p.py, 22) && off < 0.4, where(p));
  things.restore();
});

section(() => {
  // The ditch's slope. Out of the ward by a postern, cutting its door down in stride,
  // over the berm and down: the bed is reached at the speed of the fall. And from the
  // bed, up the slope at a run, along the berm to the postern and in.
  const p = stand(-44, WARD, -249);
  let doors = 0, top = 0;
  run(p, 6, (t, pl) => {
    if (pl.pz > -246 && pl.pz < -241.5) doors += things.strike(feet(pl), heading(SOUTH)).length;
    return { yaw: SOUTH, forward: 1, crouchHeld: pl.pz > -238.6 };
  }, (pl) => {
    top = Math.max(top, pl.speed);
    return !(pl.py < -3.9 && pl.pz > -228);
  });
  check('out by a postern and down the slope in a slide: the bed of the ditch at twice a run', doors === 1 && near(p.py, -4) && top > 18, `${where(p)}, ${f(top)} m/s`);
  const q = stand(-50, WARD, -238);
  let fastest = 0;
  run(q, 6, (t, pl) => ({ yaw: yawTo(1, 0.45), forward: 1, crouchHeld: pl.pz > -237 }), (pl) => {
    fastest = Math.max(fastest, pl.speed);
    return !(pl.py < -3.9 && pl.pz > -227.5);
  });
  check('slid down slantwise from the berm it gives speed along the ditch', near(q.py, -4) && fastest > 14, `${where(q)}, ${f(fastest)} m/s`);
  const r = stand(-44, -4, -225);
  let time = 0, berm = 0;
  run(r, 12, () => ({ yaw: NORTH, forward: 1 }), (pl) => {
    time += T.tick;
    if (!berm && pl.py > 3.95) berm = time;
    return pl.pz > -247;
  });
  check('and it is run up from the bed to the berm, and the ward gone into by the postern', near(r.py, WARD) && r.pz <= -247 && berm > 0 && berm < 4, `${where(r)}, the berm after ${f(berm)} s`);
  things.restore();
  // The slope is clean: one plane at 45 degrees from the berm to the bed, end to end,
  // apart from where the gatehouse stands on it.
  const rough = [];
  for (let x = -63; x < 88; x += 1) {
    if (x > AXIS - 11.5 && x < AXIS + 11.5) continue;
    for (let z = -236.5; z < -229; z += 0.5) {
      // (the corner towers stand on its two ends)
      if ((x < -60 || x > 84) && z < -232) continue;
      const y = topAt(x, z, 11);
      if (Math.abs(y - (-4 + (-229 - z))) > 0.06 && !(x > AQUEDUCT - 2.1 && x < AQUEDUCT + 2.1)) rough.push(`${x}, ${f(y)}, ${z}`);
    }
  }
  check('the slope is one clean plane at 45 degrees from end to end', rough.length === 0, rough.slice(0, 4).join(' | '));
});

section(() => {
  // The front curtain's walk: up the flight beside the gatehouse, through the chamber
  // over the gate, along the whole of the long stretch and down the flight at its far end.
  const p = stand(-40, WARD, -246);
  const stop = legs(p, [[-38.5, -244], [-25.2, -244], [-24.8, -241], [-20, -241], [AXIS, -243], [-6, -241], [-1, -241], [20, -241], [60, -241.5], [76, -242], [76, -244], [74.5, -244], [62.3, -244], [60, -246]], 12);
  check("the front curtain's walk is reached by the flight beside the gatehouse, goes through the chamber over the gate, and is walked to the far flight and down", stop === -1 && near(p.py, WARD), `${where(p)}${stop >= 0 ? `, stopped at leg ${stop}` : ''}`);
  // What is drawn as a parapet is solid: a merlon at every even metre of the walk's outer
  // edge stops a probe, and the gap at every odd metre lets it through.
  const probe = newTrace(), wrong = [];
  for (let x = 30; x < 74; x++) {
    world.trace(x, 12.4, -241, x, 12.4, -238.6, 0.05, 0.05, 0.05, probe);
    if ((probe.fraction < 1) !== (x % 2 === 0)) wrong.push(x);
  }
  check("the walk's merlons are solid, a metre wide and a metre apart, as the old wall's are", wrong.length === 0, wrong.length ? `not at x ${wrong.slice(0, 6).join(', ')}` : '22 merlons and the gaps between them');
});

section(() => {
  // The inner ward stands on a revetment 6 m high. A run-up at a run gets a hand to
  // 5.85 m; one made straight out of a slide gets to 6.2 m. So its edge is reached out of
  // a slide and not at a run, as the old city's three such ledges are, and the ramp
  // through the inner gate is the slow way beside it.
  const runUp = (x, slide) => {
    const p = stand(x, WARD, -285 + 12.3);
    let top = 0, jumped = false;
    run(p, 5, (t, pl) => {
      const go = !jumped && pl.pz < -285 + 3.3, jump = go && pl.state === (slide ? 'slide' : 'ground');
      jumped ||= jump;
      return { yaw: NORTH, forward: 1, crouchHeld: go && slide, jumpPressed: jump };
    }, (pl) => {
      top = Math.max(top, pl.py);
      return !(pl.state === 'ground' && pl.py > 9.5);
    });
    return { p, top };
  };
  const got = [10, 30].map((x) => [runUp(x, true), runUp(x, false)]);
  check("the inner ward's revetment (6 m) is reached by a run-up out of a slide", got.every(([fast]) => near(fast.p.py, HIGH) && fast.p.pz < -285), got.map(([fast]) => where(fast.p)).join(' | '));
  check('and not at a run', got.every(([, plain]) => plain.top < 9.5), got.map(([, plain]) => `feet reached ${f(plain.top)} m`).join(', '));
});

section(() => {
  // Random play from places in the castle the world's own check does not start at, first
  // with everything standing and then with every door and loose thing broken. Nobody
  // may leave the world, and nobody may be held fast.
  const starts = [[AXIS, 42, -310], [-20, 42, -320], [AXIS, 29, -313], [-5, 16, -305], [30, HIGH, -320], [13.5, 14, -325], [37, HIGH, -300], [AXIS, 12, -241], [40, 12, -241], [-50, 12, -241],
    [-33, HIGH, -333], [57, HIGH, -333], [-62, WARD, -283], [86, WARD, -283], [-62, WARD, -246], [86, WARD, -246], [-59, -4, -226.5], [83, -4, -226.5], [AQUEDUCT, 22, -260], [AQUEDUCT, WARD, -276.3],
    [-44.5, WARD, -275], [-45, WARD, -254.5], [19, WARD, -254], [70, WARD, -262], [AXIS, HIGH, -292], [AXIS, 4, -231]];
  const { min, max } = level.bounds, problems = [];
  let ticks = 0, top = 0;
  for (const open of [false, true]) {
    if (open) things.breakAll();
    starts.forEach(([x, y, z], n) => {
      const rng = mulberry32(4000 + n + (open ? 500 : 0));
      const p = new PlayerController(world, { x, y, z });
      let input = { ...IDLE }, anchor = [x, y, z], held = 0;
      try {
        for (let i = 0; i < 120 * 60; i++) {
          if (i % 30 === 0) input = { forward: rng() < 0.75 ? 1 : rng() < 0.5 ? -1 : 0, strafe: rng() < 0.3 ? (rng() < 0.5 ? 1 : -1) : 0, crouchHeld: rng() < 0.2, yaw: input.yaw + (rng() - 0.5) * 1.6 };
          p.step(T.tick, { ...input, jumpPressed: rng() < 0.06 });
          p.events.length = 0;
          ticks++;
          top = Math.max(top, p.speed);
          if (p.px < min[0] || p.px > max[0] || p.py < min[1] || p.py > max[1] || p.pz < min[2] || p.pz > max[2]) throw new Error('left the world');
          if (p.state === 'ground' && p.pz < -223 && p.py > 29.5 && !(p.px > -29 && p.px < 3 && p.pz > -329 && p.pz < -297)) throw new Error('stood on the head of an outer wall');
          if (Math.hypot(p.px - anchor[0], p.py - anchor[1], p.pz - anchor[2]) > 0.3) {
            anchor = [p.px, p.py, p.pz];
            held = 0;
          } else if (++held > 120 * 12) {
            throw new Error('held fast for 12 s');
          }
        }
      } catch (e) {
        problems.push(`${e.message} at ${f(p.px)}, ${f(p.py)}, ${f(p.pz)} (start ${f(x)}, ${y}, ${f(z)}${open ? ', everything broken' : ''})`);
      }
    });
  }
  things.restore();
  check(`random play from ${starts.length} more places in the castle, everything standing and everything broken: nobody escapes or sticks`, problems.length === 0,
    problems.length ? problems.slice(0, 4).join('; ') : `${(ticks / 120 / 60).toFixed(0)} minutes of play, top speed ${f(top)} m/s`);
});

section(() => {
  // What the castle is made of, counted: the solids and lights it adds, the things in it
  // that break, and that nothing small and loose of wood, wicker or cloth is left that
  // does not.
  const mine = level.brushes.filter(inCastle), lamps = level.lamps.filter((l) => l.z < -223 || (Math.abs(l.x - AQUEDUCT) < 3 && l.z < -152));
  check('the castle is built within its budget: 2,200 solids and 24 lights', mine.length <= 2200 && lamps.length <= 24, `${mine.length} solids, ${lamps.length} lights`);
  const breaks = new Set(level.breakables.flatMap((thing) => thing.brushes));
  const here = level.breakables.filter((thing) => thing.max[2] < -223);
  const loose = mine.filter((b) => {
    if (breaks.has(b) || b.unseen) return false;
    const d = [0, 1, 2].map((k) => b.max[k] - b.min[k]);
    if (d[1] > 1.6 || Math.max(d[0], d[2]) > 4.5) return false;
    return ['basket', 'barrelSide', 'barrelTop', 'crate', 'sack'].includes(b.tex);
  });
  check('whatever in it is small, loose and of wicker, cask, crate or sack can be broken', here.length > 80 && loose.length === 0,
    loose.length ? `${loose.length} cannot, one a ${loose[0].tex} at ${f(loose[0].min[0])}, ${f(loose[0].min[1])}, ${f(loose[0].min[2])}` : `${here.length} things break, ${here.filter((t) => t.kind === 'door').length} of them doors`);
});

finish();
