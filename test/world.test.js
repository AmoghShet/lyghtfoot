// Headless tests of the city's own routes: `node test/world.test.js`. Scripted players
// take each new way through the map, and random play runs from many starting points.
import { CollisionWorld, newTrace } from '../src/collision.js';
import { PlayerController } from '../src/movement.js';
import { TUNING as T } from '../src/tuning.js';
import { buildWorld } from '../src/world/index.js';
import { Breakables } from '../src/breakables.js';
import { mulberry32 } from '../src/rng.js';
import { ZONES, airAround } from '../src/air.js';
import { toWorld, toPlan } from './planview.js';
import { canalFrame, foundryFrame } from '../src/world/plan.js';
import { TUNNEL, CRYPT_ZONES } from '../src/world/crypt.js';
import { WELL, UNDER_ZONES } from '../src/world/under.js';
import { STACK } from '../src/world/stack.js';
import { PORTER, PORTER_ZONES } from '../src/world/porter.js';
import { CITY, GATES, AQUEDUCT } from '../src/world/perimeter.js';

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
const things = new Breakables(world, level.breakables);
const feet = (p) => [p.px, p.py, p.pz];
const heading = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];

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
  // Something is underfoot everywhere. A probe is dropped every half metre from above
  // the roofs, and again from just above the street wherever that is open air: the
  // second is what finds a floor missing under an arch or a walk.
  const probe = newTrace();
  const open = [];
  const { min, max } = level.bounds;
  for (let x = min[0] + 0.25; x < max[0]; x += 0.5) {
    for (let z = min[2] + 0.25; z < max[2]; z += 0.5) {
      if (!level.footprint.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) continue;
      world.trace(x, 70, z, x, -20, z, 0.05, 0.05, 0.05, probe);
      if (probe.fraction === 1) open.push(`${x},${z}`);
      world.trace(x, 0.4, z, x, 0.4, z, 0.05, 0.05, 0.05, probe);
      if (probe.startSolid) continue;
      world.trace(x, 0.4, z, x, -20, z, 0.05, 0.05, 0.05, probe);
      if (probe.fraction === 1) open.push(`${x},${z} at street level`);
    }
  }
  check('there is ground under every part of the city, right up to its walls', open.length === 0, open.length ? `${open.length} open spots, first at ${open[0]}` : '');
});

// Whether a point on a solid, seen from the side its face looks to, has a drawn face
// there: for checking that whatever can be seen is drawn. A solid that is meant never to
// be drawn (the ramp under a flight of steps, which are drawn in its place) counts.
const shown = (() => {
  const CELL = 2, drawnIn = new Map();
  for (const chunk of level.chunks) {
    for (const [, g] of chunk.groups) {
      for (let i = 0; i < g.idx.length; i += 3) {
        const [a, b, c] = [g.idx[i], g.idx[i + 1], g.idx[i + 2]].map((k) => [g.pos[k * 3], g.pos[k * 3 + 1], g.pos[k * 3 + 2]]);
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
    // A look is a box 4 mm about its line: it can land that far past a face's edge.
    return level.brushes.some((b) => b.unseen && q.every((v, i) => v > b.min[i] - 5e-3 && v < b.max[i] + 5e-3)
      && b.planes.every((pl) => pl.nx * q[0] + pl.ny * q[1] + pl.nz * q[2] - pl.d < 0.02));
  };
  return (p, n) => drawn(p, n) || neverDrawn(p, n);
})();
// A look that lands on the edge between two of a solid's faces lands on either of them:
// the face the trace names may be one with no height there (the eaves of a small roof).
function onEdge(hit) {
  return level.brushes.some((b) => {
    if (hit.some((v, i) => v < b.min[i] - 5e-3 || v > b.max[i] + 5e-3)) return false;
    const at = b.planes.map((pl) => pl.nx * hit[0] + pl.ny * hit[1] + pl.nz * hit[2] - pl.d);
    if (at.some((d) => d > 5e-3)) return false;
    return b.planes.filter((pl, i) => at[i] > -5e-3).some((pl) => shown(hit, [pl.nx, pl.ny, pl.nz]));
  });
}

// Looks out from an eye in `count` directions; returns what is wrong with what they land
// on: a solid face with nothing drawn on it, or, where `closed` says the eye is in a
// closed place, nothing at all below it.
function looksFrom(eye, count, rng, closed = false) {
  const look = newTrace(), wrong = [];
  for (let r = 0; r < count; r++) {
    const yaw = rng() * Math.PI * 2, dy = rng() * (closed ? 1.9 : 1.5) - 0.95, k = Math.sqrt(Math.max(0, 1 - dy * dy));
    const d = [Math.sin(yaw) * k, dy, Math.cos(yaw) * k];
    let landed = false;
    for (let s = 0; s < 36 && !landed; s += 6) {
      const p = eye.map((v, i) => v + d[i] * s), q = eye.map((v, i) => v + d[i] * (s + 6));
      world.trace(p[0], p[1], p[2], q[0], q[1], q[2], 0.004, 0.004, 0.004, look);
      if (look.startSolid) { landed = true; break; }
      if (look.fraction === 1) continue;
      const hit = p.map((v, i) => v + (q[i] - v) * look.fraction);
      if (!shown(hit, [look.nx, look.ny, look.nz]) && !onEdge(hit)) wrong.push(`nothing drawn at ${hit.map(f)}, seen from ${eye.map(f)}`);
      landed = true;
    }
    if (!landed && closed && dy < -0.3) wrong.push(`a look down from ${eye.map(f)} lands on nothing`);
  }
  return wrong;
}

section(() => {
  // Whatever can be seen is drawn. From every place a person can stand at street level,
  // on a 3 m grid, looks go out in all directions.
  const probe = newTrace(), rng = mulberry32(7), { min, max } = level.bounds, wrong = [];
  let eyes = 0;
  for (let x = min[0] + 11; x < max[0] - 10; x += 3) {
    for (let z = min[2] + 11; z < max[2] - 10; z += 3) {
      world.trace(x, 1.4, z, x, 1.4, z, 0.3, 0.9, 0.3, probe);
      if (probe.startSolid) continue;
      world.trace(x, 1.4, z, x, -30, z, 0.3, 0.9, 0.3, probe);
      if (probe.fraction === 1) continue;
      eyes++;
      wrong.push(...looksFrom([x, 1.4 - 31.4 * probe.fraction + 0.7, z], 110, rng));
    }
  }
  check('whatever can be seen from the street is drawn', eyes > 1500 && wrong.length === 0, `${eyes} places, ${eyes * 110} looks${wrong.length ? `; ${wrong.length} wrong: ${wrong.slice(0, 6).join(" | ")}` : ''}`);
});

section(() => {
  // And from everywhere else a body can stand: every roof, floor, stage, deck and bed,
  // on a 3 m grid at every height. A place counts if the hull fits there with a floor
  // under its middle.
  const probe = newTrace(), rng = mulberry32(11), { min, max } = level.bounds, wrong = [];
  let eyes = 0;
  for (let x = min[0] + 2; x < max[0] - 2; x += 3) {
    for (let z = min[2] + 2; z < max[2] - 2; z += 3) {
      let last = Infinity;
      for (let y = 58; y > -8; y -= 0.9) {
        world.trace(x, y, z, x, y, z, 0.3, 0.9, 0.3, probe);
        if (probe.startSolid) continue;
        world.trace(x, y, z, x, y - 0.95, z, 0.3, 0.9, 0.3, probe);
        if (probe.fraction === 1 || probe.ny < T.walkableY) continue;
        const floor = y - 0.95 * probe.fraction - 0.9;
        if (Math.abs(floor - last) < 0.3) continue;
        last = floor;
        world.trace(x, floor + 0.5, z, x, floor - 0.1, z, 0.01, 0.01, 0.01, probe);
        if (probe.fraction === 1) continue;
        eyes++;
        wrong.push(...looksFrom([x, floor + 1.6, z], 30, rng));
      }
    }
  }
  check('whatever can be seen from any roof, floor, stage or bed is drawn', eyes > 12000 && wrong.length === 0, `${eyes} places, ${eyes * 30} looks${wrong.length ? `; ${wrong.length} wrong: ${wrong.slice(0, 6).join(" | ")}` : ''}`);
});

section(() => {
  // The same under ground, in every crypt, tunnel and passage: every 0.8 m, wherever
  // there is a floor to stand on and a roof overhead. Here a look downward that lands
  // on nothing is a hole in the floor.
  const probe = newTrace(), rng = mulberry32(3), wrong = [];
  let eyes = 0;
  for (const zone of [...CRYPT_ZONES, ...UNDER_ZONES, ...PORTER_ZONES]) {
    for (let x = zone.min[0] + 0.4; x < zone.max[0]; x += 0.8) {
      for (let z = zone.min[2] + 0.4; z < zone.max[2]; z += 0.8) {
        for (let y = zone.max[1] - 0.6; y > zone.min[1]; y -= 0.5) {
          world.trace(x, y, z, x, y, z, 0.25, 0.4, 0.25, probe);
          if (probe.startSolid) continue;
          world.trace(x, y, z, x, y - 8, z, 0.25, 0.4, 0.25, probe);
          const floor = y - 8 * probe.fraction - 0.4, floored = probe.fraction < 1;
          world.trace(x, y, z, x, y + 6, z, 0.25, 0.4, 0.25, probe);
          if (floored && probe.fraction < 1) {
            eyes++;
            wrong.push(...looksFrom([x, floor + 1.2, z], 120, rng, true));
          }
          break;
        }
      }
    }
  }
  check('under ground every floor is there, and whatever can be seen is drawn', eyes > 250 && wrong.length === 0, `${eyes} places${wrong.length ? `; ${wrong.length} wrong: ${wrong.slice(0, 6).join(" | ")}` : ''}`);
});

section(() => {
  // Lean-to roofs: thin tilted slabs. Wherever two of them overlap or touch, their tops
  // are at the same height: at a corner they meet in a valley, they do not cross.
  const slabs = [];
  for (const b of level.brushes) {
    if (b.unseen) continue;
    const top = b.planes.find((p) => p.ny > 0.2 && p.ny < 0.985);
    const under = top && b.planes.find((p) => p.ny < 0 && Math.abs(p.nx + top.nx) < 1e-6 && Math.abs(p.ny + top.ny) < 1e-6 && Math.abs(p.nz + top.nz) < 1e-6);
    if (under && (top.d + under.d) / top.ny < 0.8) slabs.push({ b, top });
  }
  const heightAt = (s, x, z) => (s.top.d - s.top.nx * x - s.top.nz * z) / s.top.ny;
  const over = (s, x, z) => s.b.planes.every((p) => Math.abs(p.ny) > 1e-6 || p.nx * x + p.nz * z - p.d < 0.08);
  const steps = [];
  for (let i = 0; i < slabs.length; i++) {
    for (let j = i + 1; j < slabs.length; j++) {
      const A = slabs[i], B = slabs[j];
      const x0 = Math.max(A.b.min[0], B.b.min[0]) - 0.08, x1 = Math.min(A.b.max[0], B.b.max[0]) + 0.08;
      const z0 = Math.max(A.b.min[2], B.b.min[2]) - 0.08, z1 = Math.min(A.b.max[2], B.b.max[2]) + 0.08;
      if (x1 < x0 || z1 < z0 || Math.min(A.b.max[1], B.b.max[1]) + 0.5 < Math.max(A.b.min[1], B.b.min[1])) continue;
      let worst = 0, at = null;
      for (let x = x0; x <= x1 + 1e-9; x += Math.max(0.04, (x1 - x0) / 40)) {
        for (let z = z0; z <= z1 + 1e-9; z += Math.max(0.04, (z1 - z0) / 40)) {
          if (!over(A, x, z) || !over(B, x, z)) continue;
          const step = Math.abs(heightAt(A, x, z) - heightAt(B, x, z));
          if (step > worst) { worst = step; at = [x, heightAt(A, x, z), z]; }
        }
      }
      if (worst > 0.15) steps.push(`${f(worst)} m at ${at.map(f)}`);
    }
  }
  check('where two lean-to roofs meet, they meet at one height', slabs.length > 30 && steps.length === 0, `${slabs.length} roofs${steps.length ? `; ${steps.length} pairs do not, first a step of ${steps[0]}` : ''}`);
});

section(() => {
  // No tall mass ends as a bare box. Anything 20 m or higher and more than 2.5 m across
  // each way has something on its top: a roof, a gallery, a parapet. A top counts as bare
  // when nine tenths of it, edges included, is open to the sky.
  const probe = newTrace(), bare = [];
  let rough = 0;
  for (const b of level.brushes) {
    const w = b.max[0] - b.min[0], d = b.max[2] - b.min[2];
    if (b.unseen || b.max[1] < 20 || w < 2.5 || d < 2.5 || b.max[1] - b.min[1] < 3) continue;
    if (b.rough) { rough++; continue; }
    let flat = 0, open = 0, edge = 0, edgeOpen = 0;
    for (let i = 0; i <= 10; i++) {
      for (let j = 0; j <= 10; j++) {
        const x = b.min[0] + 0.15 + ((w - 0.3) * i) / 10, z = b.min[2] + 0.15 + ((d - 0.3) * j) / 10, y = b.max[1];
        if (!b.planes.every((p) => p.nx * x + p.ny * (y - 0.01) + p.nz * z - p.d < 1e-6)) continue;
        flat++;
        world.trace(x, y + 0.3, z, x, y + 0.3, z, 0.05, 0.2, 0.05, probe);
        const sky = !probe.startSolid && (world.trace(x, y + 0.3, z, x, y + 6, z, 0.05, 0.2, 0.05, probe), probe.fraction === 1);
        if (sky) open++;
        if (i === 0 || j === 0 || i === 10 || j === 10) { edge++; if (sky) edgeOpen++; }
      }
    }
    if (flat > 70 && open / flat > 0.9 && edgeOpen / edge > 0.9) bare.push(`${f(b.min[0])}..${f(b.max[0])}, ${f(b.min[2])}..${f(b.max[2])}, top ${f(b.max[1])} m`);
  }
  check('no mass 20 m or taller ends in a bare flat top', bare.length === 0, bare.join('; ') || `${rough} tall masses are blocked out and not judged yet`);
});

section(() => {
  // Nothing floats. Every light that can be seen has something solid beside or under it
  // within 0.75 m, or over it within 1.6 m (a lamp hung from a beam). Every loose thing
  // has something directly under it, or stands on wheels that are drawn, or is the one
  // crate that hangs on the hoist's rope.
  const probe = newTrace(), round = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0.7, 0, 0.7], [-0.7, 0, 0.7], [0.7, 0, -0.7], [-0.7, 0, -0.7]];
  const lost = level.halos.filter(({ x, y, z }) => {
    world.trace(x, y, z, x, y, z, 0.02, 0.02, 0.02, probe);
    if (probe.startSolid) return false;
    for (const [dx, dy, dz] of round) {
      world.trace(x, y, z, x + dx * 0.75, y + dy * 0.75, z + dz * 0.75, 0.05, 0.05, 0.05, probe);
      if (probe.fraction < 1) return false;
    }
    world.trace(x, y, z, x, y + 1.6, z, 0.05, 0.05, 0.05, probe);
    return probe.fraction === 1;
  });
  check('every light hangs on something or stands on something', level.halos.length > 150 && lost.length === 0, `${level.halos.length} lights${lost.length ? `; ${lost.length} do not, first at ${f(lost[0].x)}, ${f(lost[0].y)}, ${f(lost[0].z)}` : ''}`);
  const under = (x, y, z) => {
    world.trace(x, y - 0.03, z, x, y - 0.13, z, 0.01, 0.01, 0.01, probe);
    return probe.startSolid || probe.fraction < 1;
  };
  const loose = level.breakables.filter((thing) => {
    if (thing.kind === 'door') return false;
    for (const b of thing.brushes) {
      if (b.min[1] > thing.min[1] + 0.02) continue;
      for (const [ux, uz] of [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]]) {
        if (under(b.min[0] + (b.max[0] - b.min[0]) * ux, b.min[1], b.min[2] + (b.max[2] - b.min[2]) * uz)) return false;
      }
    }
    // What is drawn of it may reach lower than what is solid: a cart's wheels.
    let lowest = Infinity;
    for (const [key, runs] of level.chunks[thing.chunk].parts.get(thing.id)) {
      const pos = level.chunks[thing.chunk].groups.get(key).pos;
      for (const [a, b] of runs) for (let i = a; i < b; i++) lowest = Math.min(lowest, pos[i * 3 + 1]);
    }
    return !(lowest < thing.min[1] - 0.2 && under((thing.min[0] + thing.max[0]) / 2, lowest + 0.05, (thing.min[2] + thing.max[2]) / 2));
  });
  const hoist = loose.length === 1 && loose[0].min[1] > 11 && Math.abs((loose[0].min[0] + loose[0].max[0]) / 2 - 3) < 1;
  check("every loose thing rests on something, bar the crate on the hoist's rope", hoist, loose.map((t) => `${t.kind} at ${f((t.min[0] + t.max[0]) / 2)}, ${f(t.min[1])}, ${f((t.min[2] + t.max[2]) / 2)}`).join('; '));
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
  const leaf = things.strike(feet(p), heading(NORTH));
  run(p, 1.5, () => ({ yaw: NORTH, forward: 1 }));
  check('the cathedral door stops a runner, and one stroke opens it', stopped && leaf.length > 0 && leaf[0].kind === 'door' && p.z < -55, where(p));
  things.restore();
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
  // The porter's passage: from a door in the side of the gate, through the thickness of
  // the gatehouse and the wall, to a door at the back of the watch's recess under the
  // south walk. Both doors are doors like any other.
  const p = stand(-1.2, 0, PORTER.gate);
  follow(p, [[-5, PORTER.gate]], 1.5);
  check("the porter's door in the side of the gate is shut", p.px > -2.4, where(p));
  const gate = things.strike(feet(p), heading(WEST));
  check('a stroke opens it', gate.length === 1 && gate[0].kind === 'door', `${gate.length} broken`);
  const along = follow(p, [[-6, PORTER.gate], [PORTER.niche, PORTER.gate]], 4);
  check('behind it a passage runs west inside the wall', along && p.pz > PORTER.z0 && p.pz < PORTER.z1, where(p));
  follow(p, [[PORTER.niche, 4.5]], 1.5);
  check('to a second door, shut', p.pz > PORTER.z0 - 0.4, where(p));
  const recess = things.strike(feet(p), heading(NORTH));
  check('which a stroke opens', recess.length === 1 && recess[0].kind === 'door', `${recess.length} broken`);
  run(p, 3, (t, pl) => ({ yaw: NORTH, forward: 1 }), (pl) => pl.pz > 2);
  check("and the way out is the watch's recess under the south walk, in the west quarter", p.pz < 2.2 && p.px < -16.8 && p.px > -21.2 && near(p.py, 0), where(p));
  // And back the other way, at a run, with both doors gone.
  const back = stand(PORTER.niche, 0, 1.5);
  const home = follow(back, [[PORTER.niche, PORTER.gate], [-6, PORTER.gate], [0, PORTER.gate]], 6);
  check('with both doors gone it is a run from the lane to the gate', home && Math.abs(back.px) < 2 && back.pz > 4 && back.pz < 8, where(back));
  things.restore();
});

section(() => {
  // A rail that is drawn is solid. A runner going up the foundry's inside stair, or the
  // one outside, while drifting toward the open side is kept on it by the handrail and
  // reaches the top. Pushed into square on, a handrail is vaulted like anything else
  // its height. The churchyard's iron railings are solid too.
  const up = (x, z, yaw) => {
    const p = stand(x, 0.05, z);
    run(p, 3, () => ({ yaw, forward: 1 }), (pl) => pl.py < 4.9);
    return p;
  };
  const inside = up(41.8, -53.0, Math.atan2(-0.94, 0.34)), outside = up(63.2, -68.9, Math.atan2(-0.34, -0.94));
  check("the handrail of the foundry's inside stair keeps a drifting runner on it", inside.py > 4.8, `${f(inside.px)}, ${f(inside.py)}, ${f(inside.pz)}`);
  check('so does the handrail of the stair outside', outside.py > 4.8, `${f(outside.px)}, ${f(outside.py)}, ${f(outside.pz)}`);
  const over = stand(46.6, 2.9, -53.2);
  run(over, 1.5, () => ({ yaw: NORTH, forward: 1 }));
  check('pushed into square on, a handrail is vaulted like anything its height', over.pz < -54.2 && over.py < 2.3, `${f(over.px)}, ${f(over.py)}, ${f(over.pz)}`);
  const probe = newTrace();
  world.trace(46.6, 3.42, -53.2, 46.6, 3.42, -55, 0.02, 0.02, 0.02, probe);
  const rail = probe.fraction < 1 && Math.abs(-53.2 - 1.8 * probe.fraction + 53.94) < 0.06;
  world.trace(34, 1.7, -80, 34, 1.7, -84, 0.02, 0.02, 0.02, probe);
  check("a handrail is solid, and so are the churchyard's iron railings", rail && probe.fraction < 1 && Math.abs(-80 - 4 * probe.fraction + 82.2) < 0.1, `railings stop a probe at z ${f(-80 - 4 * probe.fraction)}`);
});

section(() => {
  // The old wall across the canal: its water gate's grate hangs clear of the way under.
  // From the bed to whatever is overhead, in the middle of the canal, is 3 m, which is
  // what it was before the grate was hung there.
  const probe = newTrace(), x = (canalFrame.x(56) + canalFrame.x(66)) / 2, z = canalFrame.z(-40);
  world.trace(x, -3.4, z, x, 6, z, 0.05, 0.05, 0.05, probe);
  const clear = -3.4 + 9.4 * probe.fraction + 0.05 + 3.5;
  check('the way under the old wall is 3 m clear above the canal bed', clear > 2.95, `${f(clear)} m`);
  // The canal is a run in itself, along the bed, the quay walls and the quays. What
  // reaches from one quay to the other is a thing in the way of all three, so there are
  // three of them and no more: the two bridges and the old wall.
  const x0 = canalFrame.x(56), x1 = canalFrame.x(66), crossings = [-26, -72].map((p) => [canalFrame.z(p), canalFrame.z(p + 4)]);
  crossings.push([canalFrame.z(-40) - 1.1, canalFrame.z(-40) + 1.1]);
  const across = level.brushes.filter((b) => b.min[0] <= x0 + 0.1 && b.max[0] >= x1 - 0.1 && b.max[1] > -1
    && b.max[2] > canalFrame.z(-100) + 0.1 && b.min[2] < canalFrame.z(-2) - 0.1);
  const stray = across.filter((b) => !crossings.some(([a, c]) => b.min[2] >= a - 0.05 && b.max[2] <= c + 0.05));
  check('nothing reaches across the canal but its two bridges and the old wall', across.length >= 9 && stray.length === 0,
    `${across.length} solids across, ${stray.length} elsewhere${stray.length ? ` (z ${f(stray[0].min[2])})` : ''}`);
});

section(() => {
  // What the sword breaks besides doors: anything loose and made of wood or cloth. A
  // bench in a runner's way is vaulted, which costs a moment; cut down in time, it costs
  // nothing.
  const wood = level.breakables.filter((thing) => thing.kind === 'wood'), cloth = level.breakables.filter((thing) => thing.kind === 'cloth');
  check('benches, tables, crates, barrels, carts and booths can be broken, and sacks', wood.length > 150 && cloth.length > 10, `${wood.length} of wood, ${cloth.length} of cloth, ${level.breakables.length - wood.length - cloth.length} doors`);
  // Whatever is small, loose and made of wood, wicker or cloth is in somebody's way, and
  // can be cut down or slid through. What is left standing is stone or iron, or is built
  // into something: the seats of the choir stalls and the posts under a stair's foot.
  const breaks = new Set(level.breakables.flatMap((thing) => thing.brushes));
  const size = (b) => [0, 1, 2].map((i) => b.max[i] - b.min[i]);
  // How far a solid's underside is above whatever is beneath its middle: below the
  // street, in the moat and the race, what hangs well clear of the bed is not in the way.
  const under = newTrace();
  const lift = (b) => {
    const x = (b.min[0] + b.max[0]) / 2, y = b.min[1] - 0.02, z = (b.min[2] + b.max[2]) / 2;
    world.trace(x, y, z, x, y - 3, z, 0.01, 0.01, 0.01, under);
    return under.startSolid ? 0 : 0.02 + under.fraction * 3;
  };
  const builtIn = (d) => [[0.5, 0.5, 1.4], [0.6, 0.55, 0.6]].some((f) => f.every((v, i) => Math.abs(d[i] - v) < 0.01));
  const left = level.brushes.filter((b) => {
    if (breaks.has(b)) return false;
    const d = size(b);
    if (d[1] > 1.6 || Math.max(d[0], d[2]) > 4.5) return false;
    if (['basket', 'barrelSide', 'barrelTop', 'crate', 'sack'].includes(b.tex)) return true;
    return b.tex === 'plank' && d[1] > 0.36 && Math.min(d[0], d[2]) < 1.3 && !builtIn(d) && b.min[1] < 1 && lift(b) < 1;
  });
  check('nothing small and loose of wood, wicker or cloth is left that cannot be broken', left.length === 0,
    left.length ? `${left.length} left, one a ${left[0].tex} at ${f(left[0].min[0])}, ${f(left[0].min[2])}` : `${level.breakables.length} things break`);
  // A bench on the green behind the cathedral, run at from the south.
  const bench = wood.find((thing) => thing.min[0] > 2 && thing.max[0] < 5 && thing.max[2] < -110 && thing.min[2] > -130 && thing.max[1] < 0.5);
  const through = (cut) => {
    const p = stand((bench.min[0] + bench.max[0]) / 2, 0, bench.max[2] + 10);
    let slowest = 99, cuts = 0, time = 0;
    run(p, 3, (t, pl) => {
      if (cut && pl.pz < bench.max[2] + 2.2) cuts += things.strike(feet(pl), heading(NORTH)).length;
      return { yaw: NORTH, forward: 1 };
    }, (pl) => {
      time += T.tick;
      if (pl.pz < bench.max[2] + 1) slowest = Math.min(slowest, pl.speed);
      return pl.pz > bench.min[2] - 3;
    });
    return { p, slowest, cuts, time };
  };
  const vaulted = through(false), cutDown = through(true);
  check('a bench in the way is vaulted, at the cost of a moment', vaulted.slowest < 1 && vaulted.p.pz < bench.min[2] - 3, `slowest ${f(vaulted.slowest)} m/s, ${f(vaulted.time)} s`);
  check('cut down in time, it costs nothing', cutDown.cuts === 1 && cutDown.slowest > T.groundSpeed - 0.2 && cutDown.time < vaulted.time - 0.05, `slowest ${f(cutDown.slowest)} m/s, ${f(cutDown.time)} s against ${f(vaulted.time)} s`);
  things.restore();
  const again = through(false);
  check('a restart puts it back', again.slowest < 1, `slowest ${f(again.slowest)} m/s`);
  // Slid through: at T.ramSpeed and over, a thing in a slide's way breaks without a stroke,
  // and that costs speed. The runner comes in sliding, 3 m out, at the speed given.
  const rammed = (speed) => {
    const p = stand((bench.min[0] + bench.max[0]) / 2, 0, bench.max[2] + 3);
    p.vz = -speed;
    let before = 0, after = 0, broke = 0;
    run(p, 1.5, (t, pl) => {
      if (pl.pz > bench.max[2] + 0.4) before = pl.speed;
      broke += things.ram(pl, T.tick).length;
      return { yaw: NORTH, forward: 1, crouchHeld: true };
    }, (pl) => {
      if (!after && pl.pz < bench.min[2] - 0.3) after = pl.speed;
      return pl.pz > bench.min[2] - 2;
    });
    things.restore();
    return { p, before, after, broke };
  };
  const fast = rammed(19), sliding = rammed(12.5);
  check('sliding at 15 m/s and over, a thing in the way is gone through, at the cost of some speed',
    fast.broke === 1 && fast.before >= T.ramSpeed && fast.after < fast.before * 0.9 && fast.after > fast.before * 0.7,
    `${f(fast.before)} m/s before, ${f(fast.after)} m/s after`);
  check('at the speed of an ordinary slide it is not', sliding.broke === 0 && sliding.before < T.ramSpeed, `${f(sliding.before)} m/s before, ${sliding.broke} broken`);
  // Only a slide does it: the same speed on foot or in the air breaks nothing.
  const upright = stand((bench.min[0] + bench.max[0]) / 2, 0, bench.max[2] + T.hullHalf + 0.05);
  upright.vz = -19;
  const onFoot = things.ram(upright, T.tick).length;
  upright.state = 'air';
  const inAir = things.ram(upright, T.tick).length;
  upright.state = 'slide';
  const inSlide = things.ram(upright, T.tick).length;
  things.restore();
  check('and only a slide does it: on foot or in the air, at any speed, the thing stands', onFoot === 0 && inAir === 0 && inSlide === 1, `${onFoot} on foot, ${inAir} in the air, ${inSlide} sliding`);
  // Whatever stands on a thing that breaks comes down with it.
  const stacked = wood.filter((thing) => thing.carries.length > 0);
  // (Tried from each side of each such thing until one can be reached.)
  let lower = null, fell = [];
  for (const thing of stacked) {
    const mx = (thing.min[0] + thing.max[0]) / 2, mz = (thing.min[2] + thing.max[2]) / 2;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (lower) break;
      const from = [dx ? (dx > 0 ? thing.min[0] - 0.8 : thing.max[0] + 0.8) : mx, thing.min[1], dz ? (dz > 0 ? thing.min[2] - 0.8 : thing.max[2] + 0.8) : mz];
      fell = things.strike(from, [dx, dz]);
      if (fell.includes(thing)) lower = thing;
      else things.restore();
    }
  }
  check('what stands on a broken thing comes down with it', lower !== null && lower.carries.every((upper) => upper.broken), `${stacked.length} things carry something; the stroke broke ${fell.length}`);
  things.restore();
  // Stone is not wood: a stroke among the graves breaks nothing.
  const [gx, gz] = toWorld(30, -90);
  check('a stroke among the headstones breaks nothing', things.strike([gx, 0, gz], heading(NORTH)).length === 0 && things.strike([gx, 0, gz], heading(EAST)).length === 0);
});

section(() => {
  // The stack: its door opens onto the 16 m roof beside it (the alley's kick climb comes
  // up onto the roofs either side); three flights inside go to the top.
  const inside = at(20.5, STACK.sill, STACK.door);
  const flights = [[22.9, STACK.door], [24.8, -30.8], [24.8, -21.2], [23.2, -21.2], [23.2, -30.8], [24.8, -30.8], [24.8, -21.2]];
  check('roof beside the stack -> its door -> three flights -> the top (28.9 m)', follow(inside, flights, 40) && near(inside.py, 28.9), where(inside));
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
  const blocked = things.strike(feet(outside), heading(WEST));
  run(outside, 1, () => ({ yaw: WEST, forward: 1 }));
  const shut = outside.x > -80;
  const inside = at(-82, 11, -61);
  const bar = things.strike(feet(inside), heading(EAST));
  run(inside, 1.5, () => ({ yaw: EAST, forward: 1 }));
  check('the gate on the walk cannot be struck open; cutting its bar from inside opens it', blocked.length === 0 && shut && bar.length > 0 && inside.x > -79.5, where(inside));
  things.restore();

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
  // The culvert is drawn with the foundry and comes out where the canal's bank now is.
  const p = stand(canalFrame.x(56) + 0.8, -3.5, foundryFrame.z(-51.25));
  check('canal bed -> culvert -> up into the foundry', reach(p, 9, () => ({ yaw: WEST, forward: 1 }), 0, (pl) => pl.px < foundryFrame.x(40.6)), where(p));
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
  // Random play from many places, first with everything standing and then with every door
  // and everything else that can break broken. Nothing may throw,
  // nobody may leave the city, and nobody may be held fast.
  const starts = [[0, 0, 26], [0, 0, -30], [0, 0, -60], [-9.6, 5.6, -70], [0, 12.6, -64], [-42, 0, -24], [-40, 0, -74], [-43, 0, -59],
    [-68, 0, -30], [-78, 11, -50], [40, 0, -22], [38, 0, -48], [61, -3.5, -50], [40, 0, -78], [44, 0, -7], [72, 12, -40], [0, 0, -101], [9.2, 0, -49.5], [0, -4.3, -86], [10, -4.3, -82.6], [-81.5, 22, -80], [40, 22, -112], [82, 22, -40], [24, 16, -31], [23.2, 28.9, -26]];
  // Outside the old wall, as points of the world: the square, the ring street on three
  // sides, the moat, the basin, under the start street, the tenter ground, the castle's
  // ditch and both its wards, the aqueduct.
  const outside = [[0, 0, 45], [124, 0, -100], [116, -4, -60], [140, -4, -56], [0, -4, 19], [-124, 0, 0], [-150, 0.1, -10], [60, 0, -171],
    [-30, -4, -226], [-13, 4, -262], [20, 10, -300], [AQUEDUCT, 22, -200]].map((at) => [...at, true]);
  const { min, max } = level.bounds;
  const problems = [];
  let top = 0, ticks = 0;
  for (const open of [false, true]) {
    if (open) things.breakAll();
    [...starts, ...outside].forEach(([planX, y, planZ, asItIs], n) => {
      const [x, z] = asItIs ? [planX, planZ] : toWorld(planX, planZ);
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
  things.restore();
  check(`random play from ${starts.length + outside.length} places, everything standing and everything broken: nobody escapes or sticks`, problems.length === 0,
    problems.length ? problems.slice(0, 4).join('; ') : `${(ticks / 120 / 60).toFixed(0)} minutes of play, top speed ${f(top)} m/s`);
});

section(() => {
  // The cathedral's north end is climbed from the green, on either side of the rose: up a
  // buttress by its foot, along a ledge into the flank of a taller one, from that to the
  // upper ledge by the pier at its end, into the corner turret, and onto the roof's
  // shoulder at 17 m. Six pulls, each from where the last one ended.
  const pull = (p, yaw, when, y) => {
    let pressed = false, done = false;
    run(p, 0.3, () => ({}));
    run(p, 4, (t, pl) => {
      const press = !pressed && when(pl);
      pressed ||= press;
      return { yaw, forward: 1, jumpPressed: press };
    }, (pl) => !(done = pl.state === 'ground' && Math.abs(pl.py - y) < 0.05));
    return done;
  };
  const reached = [-1, 1].map((s) => {
    const p = stand(s * 12.1, 0, -101.5), out = s > 0 ? EAST : WEST, back = s > 0 ? WEST : EAST;
    const pulls = [[SOUTH, (pl) => pl.pz > -99.6, 3.25], [SOUTH, () => true, 6.5], [back, (pl) => s * pl.px < 6.7, 9.75],
      [out, (pl) => s * pl.px > 4.3, 13], [out, (pl) => s * pl.px > 9.4, 16.25], [SOUTH, () => true, 17]];
    return pulls.findIndex(([yaw, when, y]) => !pull(p, yaw, when, y));
  });
  check("the green -> up the cathedral's north end -> the roof's shoulder (17 m), on either side", reached.every((i) => i === -1),
    reached.every((i) => i === -1) ? 'six pulls each side' : `stopped at pull ${reached.map((i) => i + 1).join(' and ')}`);
  // A house's ledge is caught at a run by jumping at its face from a few metres out, and
  // never from close under it: the north range's, over the lane under the city wall.
  const FACE = -135.65;
  const street = (from, takeOff) => {
    const p = stand(-60, 0, FACE - from);
    let on = false, pressed = false;
    run(p, 3, (t, pl) => {
      const press = !pressed && pl.pz > FACE - takeOff;
      pressed ||= press;
      return { yaw: SOUTH, forward: 1, jumpPressed: press };
    }, (pl) => !(on = pl.state === 'ground' && Math.abs(pl.py - 3.75) < 0.05));
    return on;
  };
  const caught = [3, 3.6, 4.2, 4.8].filter((takeOff) => street(7, takeOff)).length;
  check('a house ledge is caught at a run from three to five metres out, and not from under it', caught === 4 && !street(0.4, 0.4), `${caught} of 4 take-offs caught; from under it: ${street(0.4, 0.4)}`);
});

// A house front has a ledge at every storey it has, or at none: never at one and not at
// the next. (No picture draws a course, so a front without ledges shows none.)
section(() => {
  const ledgesOn = (face, top) => level.brushes.filter((b) => {
    if (!b.unseen || b.planes.length !== 6) return false;
    const lo = [0, 0, 0], hi = [0, 0, 0];
    for (const p of b.planes) {
      const n = [p.nx, p.ny, p.nz], i = n.findIndex((v) => Math.abs(v) > 0.99);
      if (n[i] > 0) hi[i] = p.d; else lo[i] = -p.d;
    }
    const [a, d] = face.axis === 'x' ? [0, 2] : [2, 0];
    return near(hi[1], top) && near(hi[1] - lo[1], 0.5) && near(Math.min(Math.abs(lo[d] - face.at), Math.abs(hi[d] - face.at)), 0) && near(hi[d] - lo[d], 0.6)
      && lo[a] >= face.from - 0.01 && hi[a] <= face.to + 0.01;
  }).length;
  const uneven = [];
  let ledged = 0, flat = 0;
  for (const { faces, lines } of level.fronts) {
    for (const face of faces) {
      const counts = lines.map((line) => ledgesOn(face, line - 0.25));
      if (counts.some((c) => c > 0)) ledged++; else flat++;
      if (counts.some((c) => c > 0) && counts.some((c) => c === 0)) {
        const [x, z] = face.axis === 'x' ? [(face.from + face.to) / 2, face.at] : [face.at, (face.from + face.to) / 2];
        uneven.push(`${f(x)}, ${f(z)} (${counts.join('/')} at ${lines.join('/')} m)`);
      }
    }
  }
  check('a house front has a ledge at every storey line or at none', uneven.length === 0, `${ledged} fronts with ledges, ${flat} flat${uneven.length ? `; uneven at ${uneven.join(' | ')}` : ''}`);
});

// A gallery window opens onto the head of the buttress under it, level with its sill, and
// the aisle roof is a jump and a pull-up above that. All four windows.
section(() => {
  const ways = [];
  for (const side of [1, -1]) {
    for (const z of [-64, -82]) {
      const out = side > 0 ? EAST : WEST, back = side > 0 ? WEST : EAST;
      const p = stand(side * (side > 0 && z === -64 ? 11.7 : 10.2), 5.7, z);
      let pressed = false, jumped = false, up = false;
      run(p, 3, (t, pl) => {
        const press = !pressed && side * pl.px > 11.2;
        pressed ||= press;
        return { yaw: out, forward: side * pl.px < 12.9 ? 1 : 0, jumpPressed: press };
      }, (pl) => !(side * pl.px > 13.4 && pl.state === 'ground' && Math.hypot(pl.vx, pl.vz) < 0.5));
      const onHead = p.state === 'ground' && near(p.py, 6.5) && side * p.px > 13.3;
      run(p, 0.3, () => ({ yaw: back }));
      run(p, 3, () => {
        const press = !jumped;
        jumped = true;
        return { yaw: back, forward: 1, jumpPressed: press };
      }, (pl) => !(up = pl.state === 'ground' && pl.py > 9.4));
      if (!onHead || !up) ways.push(`${side > 0 ? 'east' : 'west'} ${z}: ${onHead ? 'no way up from the head' : 'not onto the head'}, ${where(p)}`);
    }
  }
  check('gallery -> out of a window onto the buttress head (6.5 m) -> aisle roof, at all four windows', ways.length === 0, ways.join(' | '));
});

// Things put where the plan said, without regard to what else stands there: a light in a
// flight of stairs, something across a window. Each kind is looked for everywhere.
section(() => {
  const built = new CollisionWorld(level.brushes.filter((b) => !b.fitting)), tr = newTrace();
  const buried = level.stood.filter(({ at: [x, z], y }) => {
    built.trace(x, y + 0.6, z, x, y - 0.3, z, 0.1, 0.1, 0.1, tr);
    return tr.startSolid || tr.fraction === 1 || Math.abs(y + 0.5 - 0.9 * tr.fraction - y) > 0.06;
  });
  check('every standing light stands on a floor: none in a stair, none on nothing', buried.length === 0,
    `${level.stood.length} lights${buried.length ? `; wrong at ${buried.map(({ at: [x, z], y }) => `${f(x)}, ${f(y)}, ${f(z)}`).join(' | ')}` : ''}`);

  // In a street or a lane a light stands at the side, by a wall: never out in the way.
  const walls = new CollisionWorld(level.brushes.filter((b) => !b.fitting && !b.breakable));
  const reach = (x, y, z, dx, dz) => {
    walls.trace(x + dx * 0.3, y, z + dz * 0.3, x + dx * 12, y, z + dz * 12, 0.05, 0.05, 0.05, tr);
    return tr.startSolid ? 0 : 0.3 + tr.fraction * 11.7;
  };
  const amid = level.stood.filter(({ at: [x, z], y }) => {
    const e = reach(x, y + 1.6, z, 1, 0), w = reach(x, y + 1.6, z, -1, 0), s = reach(x, y + 1.6, z, 0, 1), n = reach(x, y + 1.6, z, 0, -1);
    return Math.min(e, w, s, n) > 1.2 && [[e, w], [s, n]].some(([a, b]) => a < 12 && b < 12 && a + b <= 9);
  });
  check('in a street or a lane every light stands at the side, by a wall', amid.length === 0, amid.map(({ at: [x, z], y }) => `${f(x)}, ${f(y)}, ${f(z)}`).join(' | '));

  // A way through a building is run from one side to the other down its middle without
  // meeting anything: nothing in it, and nothing standing before either mouth.
  const met = level.ways.filter(({ from, to }) => {
    const p = stand(from[0], 0, from[1]), length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length, yaw = Math.atan2(-dx, -dz);
    let off = false;
    run(p, length / T.groundSpeed + 1.5, () => ({ yaw, forward: 1 }), (pl) => {
      const gone = (pl.px - from[0]) * dx + (pl.pz - from[1]) * dz, aside = Math.abs((pl.px - from[0]) * dz - (pl.pz - from[1]) * dx);
      if (pl.state !== 'ground' || aside > 0.05) off = true;
      return !off && gone < length;
    });
    return off || (p.px - from[0]) * dx + (p.pz - from[1]) * dz < length;
  });
  check('every way through a building is clear down its middle, mouth to mouth and beyond', met.length === 0, `${level.ways.length} ways${met.length ? `; not from ${met.map(({ from }) => from.map(f).join(', ')).join(' | ')}` : ''}`);

  // Every flight is walked from foot to head along its middle and along each side: the
  // walker stays on its feet the whole way, which it does not if anything stands in the
  // flight to be stepped round, vaulted or stopped by.
  const blocked = [];
  for (const { min, max, low, high, rises } of level.flights) {
    const alongX = rises[1] === 'x', up = rises[0] === '+';
    const [a0, a1] = alongX ? [min[0], max[0]] : [min[1], max[1]], [b0, b1] = alongX ? [min[1], max[1]] : [min[0], max[0]];
    const yaw = alongX ? (up ? EAST : WEST) : (up ? SOUTH : NORTH), length = a1 - a0, slope = (high - low) / length;
    const lanes = b1 - b0 >= 1.5 ? [b0 + 0.55, (b0 + b1) / 2, b1 - 0.55] : [(b0 + b1) / 2];
    for (const b of lanes) {
      const a = up ? a0 + 0.5 : a1 - 0.5;
      let p;
      try {
        p = stand(alongX ? a : b, low + (0.5 + T.hullHalf) * slope + 0.03, alongX ? b : a);
      } catch {
        blocked.push(`${f(alongX ? a : b)}, ${f(low)}, ${f(alongX ? b : a)} (no room to stand on it)`);
        continue;
      }
      let off = null;
      run(p, length / 5 + 1, () => ({ yaw, forward: 1 }), (pl) => {
        const gone = up ? (alongX ? pl.px : pl.pz) - a0 : a1 - (alongX ? pl.px : pl.pz);
        if (gone >= length - 0.35) return false;
        if (pl.state !== 'ground') off = pl.state;
        return off === null;
      });
      const gone = up ? (alongX ? p.px : p.pz) - a0 : a1 - (alongX ? p.px : p.pz);
      if (off !== null || gone < length - 0.35) blocked.push(`${f(p.px)}, ${f(p.py)}, ${f(p.pz)} (${off ?? 'stopped'})`);
    }
  }
  check('every flight of stairs is clear from foot to head, across its width', blocked.length === 0, `${level.flights.length} flights${blocked.length ? `; not at ${blocked.join(' | ')}` : ''}`);

  // A window or a doorway is open right across. An opening with the wall carried on
  // behind it is a recess, and things may be kept in a recess; any other opening has
  // nothing standing in it or in front of it, on either side. Nine points of each are
  // looked through, to half a metre beyond each face of the wall.
  const stopped = [];
  for (const { axis, at: plane, thick, a0, a1, y0, y1, door } of level.openings) {
    const sides = [-1, 1].map((out) => {
      const start = door ? 0.13 : 0.02, reach = thick / 2 + 0.5;
      const hits = [];
      for (const ka of [0.25, 0.5, 0.75]) {
        for (const ky of [0.15, 0.4, 0.65]) {
          const a = a0 + (a1 - a0) * ka, y = y0 + (y1 - y0) * ky;
          const [x, z] = axis === 'x' ? [a, plane + out * start] : [plane + out * start, a];
          const [x1, z1] = axis === 'x' ? [a, plane + out * reach] : [plane + out * reach, a];
          built.trace(x, y, z, x1, y, z1, 0.02, 0.02, 0.02, tr);
          if (tr.startSolid || tr.fraction < 1) hits.push(tr.startSolid ? 0 : start + tr.fraction * (reach - start));
        }
      }
      return { out, hits, backed: hits.length === 9 && Math.max(...hits) < thick / 2 + 0.6 };
    });
    if (sides.some((side) => side.backed)) continue;
    for (const { out, hits } of sides) {
      if (!hits.length) continue;
      const [x, z] = axis === 'x' ? [(a0 + a1) / 2, plane] : [plane, (a0 + a1) / 2];
      stopped.push(`${f(x)}, ${f((y0 + y1) / 2)}, ${f(z)} ${out > 0 ? '+' : '-'}${axis === 'x' ? 'z' : 'x'} (${hits.length} of 9, ${f(Math.min(...hits))} m from the wall's middle)`);
    }
  }
  check('nothing stands across a window or a doorway', stopped.length === 0, `${level.openings.length} openings${stopped.length ? `; blocked at ${stopped.join(' | ')}` : ''}`);
});

section(() => {
  // The ground outside the old wall, blocked out.
  // The moat is one loop. The line keeps to the side of it that the barges leave clear.
  const p = stand(0, -4, 19);
  const round = follow(p, [[100, 19], [116.5, 5], [116.5, -146], [100, -160], [-100, -160], [-116.5, -146], [-116.5, 5], [-100, 19], [0, 19]], 115);
  check('the moat is one loop: along its bed all the way round, under the start street, and back', round && near(p.py, -4), where(p));

  // The way down from the castle: inner ward, inner gate, outer ward, gatehouse, bridge,
  // the gate in the ring's wall, the ramp, the bridge over the moat, the north gate.
  const axis = GATES.north.at;
  const q = stand(axis, 10, -296);
  const down = follow(q, [[axis, -270], [axis, -232], [axis, -200], [axis, -170], [axis, CITY.north + 3]], 30);
  check('castle inner ward -> both gates -> bridge -> ring -> north gate -> the lane behind the cathedral', down && near(q.py, 0), where(q));

  // The aqueduct, from by the water tower to the turret on the old north wall.
  const r = stand(AQUEDUCT, 22, -270);
  const along = follow(r, [[AQUEDUCT, -160], [AQUEDUCT, CITY.north - 6]], 20);
  check('water tower -> along the aqueduct -> into the turret on the old wall', along && near(r.py, 22), where(r));
});

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
