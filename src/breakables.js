import { newTrace } from './collision.js';
import { TUNING as T } from './tuning.js';

// What a stroke of the sword reaches: this far ahead of whoever swings it, this far to
// either side, from below their feet to above their head. It does not depend on where
// they are looking up or down: a bench is cut as surely as a door.
const REACH = 2.8, HALF_WIDTH = 1.0, BELOW = 0.3, ABOVE = 2.4;
const CHEST = 1.2;       // the height a stroke is judged to come from, for what stands in its way
const RESTS = 0.08;      // one thing stands on another if its foot is this near the other's top

// How much there is to a thing: about 0.85 for a bench or a barrel, 1 for a crate or a
// door, 1.1 for a table, 1.5 for a booth. It decides how hard its breaking lands, and what running through it costs.
export const weightOf = ({ min, max }) => Math.min(1.5, 0.5 + 0.45 * Math.cbrt((max[0] - min[0]) * (max[1] - min[1]) * (max[2] - min[2])));

const overlaps = (a, b, k) => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > 0.05;

// Breakables are things a sword stroke takes out of the world: doors, and whatever is
// loose and made of wood or cloth. A broken thing leaves the collision world, with any
// gate it was barring and anything that was standing on it; whoever draws them watches
// `broken`.
export class Breakables {
  constructor(world, things) {
    this.world = world;
    this.things = things;
    this.trace = newTrace();
    for (const thing of things) {
      thing.broken = false;
      thing.carries = things.filter((other) => other !== thing && Math.abs(other.min[1] - thing.max[1]) < RESTS
        && overlaps(thing, other, 0) && overlaps(thing, other, 2));
    }
  }

  // A stroke by someone whose feet are at `feet`, facing along the level unit vector
  // `dir` ([x, z]). Every intact breakable in the blade's sweep breaks, unless something
  // solid stands between it and the swordsman. Returns the things broken, nearest first,
  // with whatever came down with them.
  strike(feet, dir) {
    const [dx, dz] = dir, [x, y, z] = feet;
    const reached = [];
    for (const thing of this.things) {
      if (thing.broken) continue;
      if (thing.max[1] < y - BELOW || thing.min[1] > y + ABOVE) continue;
      const cx = (thing.min[0] + thing.max[0]) / 2 - x, cz = (thing.min[2] + thing.max[2]) / 2 - z;
      const hx = (thing.max[0] - thing.min[0]) / 2, hz = (thing.max[2] - thing.min[2]) / 2;
      const ahead = cx * dx + cz * dz, aside = Math.abs(cx * dz - cz * dx);
      const deep = Math.abs(dx) * hx + Math.abs(dz) * hz, wide = Math.abs(dz) * hx + Math.abs(dx) * hz;
      if (ahead + deep < 0.15 || ahead - deep > REACH || aside - wide > HALF_WIDTH) continue;
      if (this.clear(x, y + CHEST, z, thing)) reached.push([ahead - deep, thing]);
    }
    reached.sort((a, b) => a[0] - b[0]);
    const broken = [];
    for (const [, thing] of reached) this.take(thing, broken);
    return broken;
  }

  // Whether nothing solid stands between a point and the nearest part of a thing.
  clear(x, y, z, thing) {
    const tx = Math.min(Math.max(x, thing.min[0]), thing.max[0]);
    const ty = Math.min(Math.max(y, thing.min[1]), thing.max[1]);
    const tz = Math.min(Math.max(z, thing.min[2]), thing.max[2]);
    const gap = Math.hypot(tx - x, ty - y, tz - z);
    if (gap < 0.05) return true;
    this.world.trace(x, y, z, tx, ty, tz, 0, 0, 0, this.trace);
    return this.trace.fraction * gap > gap - 0.12;
  }

  take(thing, broken) {
    if (thing.broken) return;
    for (const brush of thing.brushes) this.world.remove(brush);
    for (const gate of thing.releases) this.world.remove(gate.brush);
    thing.broken = true;
    broken.push(thing);
    for (const above of thing.carries) this.take(above, broken);
  }

  // Someone sliding at ramming speed (T.ramSpeed) goes through whatever breakable thing
  // they are about to slide into, and loses a share of their speed for each one: more
  // for a heavier thing. Only a slide does it: running or in the air, a thing in the way
  // is a thing in the way. `body` is their PlayerController, about to take a step of
  // `dt` seconds. Things under them are slid over, not through. Returns what broke.
  ram(body, dt) {
    const speed = Math.hypot(body.vx, body.vz);
    if (speed < T.ramSpeed || body.state !== 'slide') return [];
    const reach = speed * dt + 0.06, ax = (body.vx / speed) * reach, az = (body.vz / speed) * reach;
    const x0 = body.px + Math.min(0, ax) - T.hullHalf, x1 = body.px + Math.max(0, ax) + T.hullHalf;
    const z0 = body.pz + Math.min(0, az) - T.hullHalf, z1 = body.pz + Math.max(0, az) + T.hullHalf;
    const y0 = body.py + 0.12, y1 = body.py + (body.crouched ? T.crouchHeight : T.standHeight);
    const broken = [];
    for (const thing of this.things) {
      if (thing.broken) continue;
      if (thing.min[0] >= x1 || thing.max[0] <= x0 || thing.min[2] >= z1 || thing.max[2] <= z0) continue;
      if (Math.min(y1, thing.max[1]) - Math.max(y0, thing.min[1]) < 0.05) continue;
      this.take(thing, broken);
      const keep = 1 - T.ramCost - T.ramCostPerWeight * weightOf(thing);
      body.vx *= keep;
      body.vz *= keep;
    }
    return broken;
  }

  // Breaks everything, as a test of the world with nothing left standing in it.
  breakAll() {
    const broken = [];
    for (const thing of this.things) this.take(thing, broken);
    return broken;
  }

  restore() {
    for (const thing of this.things) {
      if (!thing.broken) continue;
      for (const brush of thing.brushes) this.world.add(brush);
      for (const gate of thing.releases) this.world.add(gate.brush);
      thing.broken = false;
    }
  }
}
