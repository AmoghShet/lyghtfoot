import { newTrace } from './collision.js';

const AIM_SLACK = 0.25;  // a swing that passes this close to a door still lands on it

// Where a ray first meets a box, as a distance along the ray; 0 if it starts inside,
// Infinity if it misses.
function rayBox(o, d, min, max, pad) {
  let enter = 0, leave = Infinity;
  for (let a = 0; a < 3; a++) {
    const lo = min[a] - pad, hi = max[a] + pad;
    if (Math.abs(d[a]) < 1e-9) {
      if (o[a] < lo || o[a] > hi) return Infinity;
      continue;
    }
    const t1 = (lo - o[a]) / d[a], t2 = (hi - o[a]) / d[a];
    enter = Math.max(enter, Math.min(t1, t2));
    leave = Math.min(leave, Math.max(t1, t2));
  }
  return enter <= leave ? enter : Infinity;
}

// Doors are solids a sword stroke can break. A broken door leaves the collision world,
// and so does any gate it was barring; whoever draws them watches `broken`.
export class Doors {
  constructor(world, doors) {
    this.world = world;
    this.doors = doors;
    this.trace = newTrace();
    for (const door of doors) door.broken = false;
  }

  // A stroke from `origin` along the unit vector `dir`, `reach` metres long. Breaks the
  // nearest intact door it meets, unless something solid stands in front of that door.
  // Returns the door, or null.
  strike(origin, dir, reach) {
    let hit = null, at = reach;
    for (const door of this.doors) {
      if (door.broken) continue;
      const t = rayBox(origin, dir, door.brush.min, door.brush.max, AIM_SLACK);
      if (t < at) {
        hit = door;
        at = t;
      }
    }
    if (!hit) return null;
    const [x, y, z] = origin;
    this.world.trace(x, y, z, x + dir[0] * reach, y + dir[1] * reach, z + dir[2] * reach, 0, 0, 0, this.trace);
    if (this.trace.fraction * reach < at - 0.05) return null;
    this.world.remove(hit.brush);
    for (const gate of hit.releases) this.world.remove(gate.brush);
    hit.broken = true;
    return hit;
  }

  restore() {
    for (const door of this.doors) {
      if (!door.broken) continue;
      this.world.add(door.brush);
      for (const gate of door.releases) this.world.add(gate.brush);
      door.broken = false;
    }
  }
}
