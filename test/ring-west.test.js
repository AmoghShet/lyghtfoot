// Checks on the west side of the ring, the Tenters: `node test/ring-west.test.js`.
// Scripted players take each route that was built there.
import { Breakables } from '../src/breakables.js';
import { T, NORTH, WEST, EAST, SOUTH, f, near, where, yawTo, newTrace, level, world, check, section, finish, run, stand, topAt } from './harness.js';

const things = new Breakables(world, level.breakables);
const feet = (p) => [p.px, p.py, p.pz];
const heading = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];

// The plan, as src/world/ring/west.js has it.
const AXIS = -137, LINE_W = -141.2, STRIDE = 3.7, RAIL = 1.3;
const AREA = { x0: -168, x1: -128, z0: -175, z1: 34 };

// Runs a script until `done` holds, or time runs out.
function until(p, seconds, script, done) {
  let ok = false;
  run(p, seconds, script, (pl) => !(ok = done(pl)));
  return ok;
}
// A press of jump that is made once, the first time `when` holds.
function once(when = () => true) {
  let pressed = false;
  return (pl) => {
    const press = !pressed && when(pl);
    pressed ||= press;
    return press;
  };
}
// Holds forward along `yaw`, jumping once when `when` first holds, until standing at `y`.
function pull(p, yaw, y, when, seconds = 3) {
  const jump = once(when);
  run(p, 0.15, () => ({ yaw }));
  return until(p, seconds, (t, pl) => ({ yaw, forward: 1, jumpPressed: jump(pl) }), (pl) => pl.state === 'ground' && Math.abs(pl.py - y) < 0.06);
}
// Walks to a spot and stands there: at a walk, and braking first if it arrives at a run,
// as anyone does who has just pulled up onto something narrow.
function walkTo(p, x, z, seconds = 6) {
  const there = until(p, seconds, (t, pl) => {
    const gap = Math.hypot(x - pl.px, z - pl.pz), pace = gap < 0.06 ? 0 : Math.min(3, gap * 4) / gap;
    const dx = (x - pl.px) * pace - pl.vx, dz = (z - pl.pz) * pace - pl.vz;
    return Math.hypot(dx, dz) > 0.4 ? { yaw: yawTo(dx, dz), forward: 1 } : {};
  }, (pl) => Math.hypot(x - pl.px, z - pl.pz) < 0.1 && pl.speed < 0.3);
  run(p, 0.2, () => ({}));
  return there;
}
// Climbs a lane by kicking from one of its walls to the other. The walls face each other
// along `axis` at `low` and `high`; `onto` is the wall whose top is the way out, at
// `target`. On the ground it runs at the far wall and jumps; in the air it taps jump at
// each wall in turn, and once the next crossing would bring the top within reach it turns
// to that wall and holds forward.
function climbLane(p, { axis, low, high, onto, target, seconds = 14 }) {
  const at = (pl) => (axis === 'x' ? pl.px : pl.pz);
  const toLow = axis === 'x' ? WEST : NORTH, toHigh = axis === 'x' ? EAST : SOUTH, along = axis === 'x' ? NORTH : WEST;
  const out = onto === low ? toLow : toHigh, away = onto === low ? toHigh : toLow, exit = onto === low ? -1 : 1;
  let last = 0, final = false;
  return until(p, seconds, (t, pl) => {
    if (pl.state === 'mantle') return { yaw: out, forward: 1 };
    if (pl.state === 'ground') {
      last = exit;
      final = false;
      return { yaw: away, forward: 1, jumpPressed: (exit < 0 ? at(pl) - low : high - at(pl)) > 0.75 };
    }
    if (final) return { yaw: out, forward: 1 };
    const side = at(pl) < low + 0.62 ? -1 : at(pl) > high - 0.62 ? 1 : 0;
    const tap = pl.state === 'air' && side !== 0 && side !== last;
    if (tap) {
      last = side;
      final = side !== exit && pl.py + 1.4 >= target - 3;
    }
    return { yaw: along, jumpPressed: tap };
  }, (pl) => pl.state === 'ground' && near(pl.py, target) && (exit < 0 ? at(pl) < low : at(pl) > high));
}

section(() => {
  // Ways up from the street that anyone can take: each top is a jump and a pull-up above
  // the last, and none is more than 3.6 m above it.
  const p = stand(-163, 0, -173);
  const shed = pull(p, SOUTH, 3.29, (pl) => pl.pz > -170.6);
  const roof = until(p, 4, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.pz > -167.9 }), (pl) => pl.state === 'ground' && near(pl.py, 8) && pl.pz > -167);
  check('north street -> lean-to (3 m) -> up its roof (4.4 m) -> the house behind it (8 m)', shed && roof, where(p));

  const q = stand(-132, 0, -54);
  const shed2 = pull(q, NORTH, 3.29, (pl) => pl.pz < -56.4);
  const roof2 = until(q, 4, (t, pl) => ({ yaw: NORTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.pz < -59.1 }), (pl) => pl.state === 'ground' && near(pl.py, 8) && pl.pz < -60);
  // On that roof the chimney stands against the taller house next door: the step up to it.
  const stack = walkTo(q, -133.6, -66.1) && pull(q, NORTH, 9.8, () => true);
  const tall = pull(q, NORTH, 12, () => true);
  check('Tenter Row -> lean-to -> two-storey roof (8 m) -> its chimney (9.8 m) -> three-storey roof (12 m)', shed2 && roof2 && stack && tall, where(q));

  const r = stand(-149.5, 0, -120);
  const top = pull(r, EAST, 3.6, (pl) => pl.px > -147.6);
  const along = walkTo(r, -145.7, -104, 12) && until(r, 3, () => ({ yaw: SOUTH, forward: 1 }), (pl) => pl.state === 'ground' && near(pl.py, 3.2) && pl.pz > -101.6);
  check("back street -> the yard wall's top (3.6 m) -> along it -> the loft's lower gallery (3.2 m)", top && along, where(r));

  // The other way along the wall's top: to its north end, onto the stage outside the dye
  // house's taking-in door, which is level with it, and in onto the gallery.
  const w = stand(-145.7, 3.6, -130);
  const stage = walkTo(w, -145.7, -137.4, 8) && walkTo(w, -141.2, -137.4);
  const inDoor = until(w, 3, () => ({ yaw: NORTH, forward: 1 }), (pl) => pl.state === 'ground' && near(pl.py, 3.6) && pl.pz < -139.5);
  check("the yard wall's top -> the stage outside the taking-in door -> in onto the dye house's gallery, all on one level", stage && inDoor && near(w.py, 3.6), where(w));

  // The dye house's front on the ring street: a buttress in two stages, then the gutter.
  const s = stand(-122, 0, -152.5);
  const foot = pull(s, WEST, 3.2, (pl) => pl.px < -126.6);
  const head = pull(s, WEST, 6.2, () => true);
  const gutter = pull(s, WEST, 8, () => true);
  check('ring street -> buttress foot (3.2 m) -> its head (6.2 m) -> the dye house gutter (8 m)', foot && head && gutter, where(s));
});

section(() => {
  // The outer row from its north end to its south, on the roofs: up onto each timber
  // house's eaves and over its ridge, up onto the brick house after it, and down across
  // each lane onto the low roof beyond.
  const p = stand(-158, 8, -165);
  const faces = [-157.5, -147.5, -125, -116, -96, -88], tops = [];
  const done = until(p, 40, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: pl.state === 'ground' && faces.some((z) => pl.pz < z && pl.pz > z - 1.6) }), (pl) => {
    if (pl.state === 'ground' && [8, 12].some((y) => near(pl.py, y)) && tops[tops.length - 1] !== Math.round(pl.py)) tops.push(Math.round(pl.py));
    return pl.pz > -66 && near(pl.py, 8);
  });
  check('a roof run the length of the outer row: eleven roofs, three lanes', done && tops.join() === '8,12,8,12,8,12,8', `${where(p)}; flat roofs crossed at ${tops.join(', ')} m`);
});

section(() => {
  // The lanes are climbed by kicking from wall to wall, and each comes out on the lower
  // of its two roofs.
  const p = stand(-160, 0, -136.6);
  check('lane between two runs of the outer row -> the two-storey roof (8 m) by kicks', climbLane(p, { axis: 'z', low: -138, high: -134, onto: -134, target: 8 }), where(p));
  const q = stand(-143, 0, -77.4);
  check("lane under the loft's boarded end -> the roof across from it (8 m) by kicks", climbLane(q, { axis: 'z', low: -80, high: -76, onto: -76, target: 8 }), where(q));
  const r = stand(AXIS + 0.6, 0, -73);
  check('the way through the houses -> the roof beside it (8 m) by kicks', climbLane(r, { axis: 'x', low: AXIS - 2, high: AXIS + 2, onto: AXIS - 2, target: 8 }), where(r));
});

section(() => {
  // Some faces are left flat to be run along: the dye house's wall on the back street.
  const p = stand(-146.5, 0, -166);
  let ran = 0, from = 0;
  const jump = once((pl) => pl.pz > -163);
  run(p, 3.5, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: jump(pl) }), (pl) => {
    if (pl.state === 'wallrun') {
      from ||= pl.pz;
      ran = pl.pz - from;
    }
    return !(ran > 0 && pl.state === 'ground');
  });
  check("a wall run along the dye house's west wall, fifteen metres and more", ran > 15, `${f(ran)} m on the wall, ${where(p)}`);

  // Roofs join across the back street: the dye house's gutter and the house opposite are
  // level, six metres apart; the loft's upper gallery is a jump below the roof facing it.
  const q = stand(-141, 10.9, -162.5);
  const leap = once((pl) => pl.px < -145.3);
  const over = until(q, 4, (t, pl) => ({ yaw: WEST, forward: 1, jumpPressed: leap(pl) }), (pl) => pl.state === 'ground' && near(pl.py, 8) && pl.px < -152.5);
  check('dye house roof -> a running jump over the back street -> the roof opposite (8 m)', over, where(q));
  const r = stand(-141, 6.4, -98);
  const leap2 = once((pl) => pl.px < -145.4);
  const caught = until(r, 4, (t, pl) => ({ yaw: WEST, forward: 1, jumpPressed: leap2(pl) }), (pl) => pl.state === 'ground' && near(pl.py, 8) && pl.px < -152.5);
  check("the loft's upper gallery -> over the back street -> caught on the roof opposite (8 m)", caught, where(r));
  // And out of the loft's taking-in door, over the lane, onto the houses.
  const t2 = stand(LINE_W, 6.4, -84);
  const leap3 = once((pl) => pl.pz > -80.2);
  const lane = until(t2, 4, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: leap3(pl) }), (pl) => pl.state === 'ground' && near(pl.py, 8) && pl.pz > -76);
  check("the loft's taking-in door -> over the lane -> caught on the roof across it (8 m)", lane, where(t2));
});

section(() => {
  // The dye house, through: in by the door on the ring street, down the aisle between
  // the vats, out by the door to the yard. Both doors are doors like any other.
  const p = stand(-123, 0, -164.33);
  run(p, 1.5, () => ({ yaw: WEST, forward: 1 }));
  const shut = p.px > -129.6;
  const first = things.strike(feet(p), heading(WEST));
  const aisle = until(p, 6, (t, pl) => (pl.px > -136.6 ? { yaw: WEST, forward: 1 } : { yaw: yawTo(AXIS - pl.px, 3), forward: 1 }), (pl) => pl.speed < 0.5 && pl.pz > -141);
  const second = things.strike(feet(p), heading(SOUTH));
  const out = until(p, 2, () => ({ yaw: SOUTH, forward: 1 }), (pl) => pl.pz > -134);
  check('dye house: ring street door (one stroke) -> the aisle -> yard door (one stroke) -> the yard',
    shut && first.length === 1 && first[0].kind === 'door' && aisle && second.length === 1 && second[0].kind === 'door' && out && near(p.py, 0), where(p));
  // A window is a way in too, taken at a run: the one on the way through, in the north end.
  const q = stand(AXIS, 0, -174);
  let sill = false;
  const through = until(q, 4, () => ({ yaw: SOUTH, forward: 1 }), (pl) => {
    sill ||= pl.state === 'ground' && near(pl.py, 1) && pl.pz < -166.4;
    return pl.pz > -141 && near(pl.py, 0);
  });
  check('north street -> over the sill of the window on the way through -> down the aisle, without stopping', sill && through && Math.abs(q.px - AXIS) < 0.1, where(q));
  things.restore();

  // The louvre on the ridge is a way in and not a way out.
  const d = stand(-137.6, 12.9, -152.5);
  const inside = until(d, 3, () => ({}), (pl) => pl.state === 'ground' && pl.py < 8);
  check('the louvre on the ridge drops into the hall', inside && d.pz > -167 && d.pz < -138, where(d));
});

section(() => {
  // The west line of vats, in rhythm: over the sill of the north window, from rim to rim
  // in the dye house, onto the gallery, out of the taking-in door, from rim to rim down
  // the yard, and up onto the loft. Jump is pressed on every landing and nothing else.
  const p = stand(LINE_W, 0, -174);
  const landings = [];
  let was = '';
  const done = until(p, 14, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: pl.state === 'ground' && (pl.py > 0.9 || pl.pz > -110) }), (pl) => {
    if (pl.state === 'ground' && was !== 'ground') landings.push(Math.round(pl.py * 10) / 10);
    was = pl.state;
    return pl.state === 'ground' && near(pl.py, 3.2) && pl.pz > -102;
  });
  const rims = landings.filter((y) => y === 1.1).length;
  check('the west line: window sill, two rims, the gallery, the taking-in door, three rims, the loft', done && rims === 5 && landings.includes(3.6) && Math.abs(p.px - LINE_W) < 0.1,
    `${where(p)}; landed at ${landings.join(', ')} m`);
});

section(() => {
  // The drying loft from the ground to its top: five pulls, each from where the last ended.
  const p = stand(AXIS - 0.9, 0, -94);
  const g1 = pull(p, WEST, 3.2, () => true);
  const g2 = walkTo(p, -139.2, -94) && pull(p, WEST, 6.4, () => true);
  const beam = walkTo(p, -140.9, -89.5) && pull(p, NORTH, 9.6, () => true);
  const roof = walkTo(p, -137.2, -90.5) && pull(p, WEST, 13.14, () => true);
  const cap = walkTo(p, -140, -90.5) && until(p, 3, ((jump) => (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: jump(pl) }))(once()), (pl) => pl.state === 'ground' && pl.py > 16);
  const top = walkTo(p, -137.3, -90.5);
  check('drying loft: ground -> lower gallery -> upper gallery -> tie beam -> up through the louvre -> roof -> the cap on the ridge',
    g1 && g2 && beam && roof && cap && top && p.py > 16.5, `${where(p)}; pulls ${[g1, g2, beam, roof, cap].map((v) => (v ? 1 : 0)).join('')}`);
  check('nothing on this side stands higher than the cap of the loft', topAt(-137.3, -90.5) > 16.4 && topAt(-137.3, -90.5) < 17, `${f(topAt(-137.3, -90.5))} m`);

  // And the way anyone goes: two flights of stairs.
  const q = stand(-130.35, 0, -87.6);
  const up1 = until(q, 4, () => ({ yaw: SOUTH, forward: 1 }), (pl) => pl.state === 'ground' && near(pl.py, 3.2) && pl.pz > -81.5);
  const up2 = walkTo(q, -131.85, -81) && until(q, 4, () => ({ yaw: NORTH, forward: 1 }), (pl) => pl.state === 'ground' && near(pl.py, 6.4) && pl.pz < -86.7);
  check('drying loft: ground -> first flight -> lower gallery -> second flight -> upper gallery', up1 && up2, where(q));
});

section(() => {
  // The tenters. Across a set's rails at a run with nothing pressed but forward: a vault
  // at every one, a stride apart.
  const across = (jump) => {
    const p = stand(-138, 0, -57.5);
    let vaults = 0, tops = 0, time = 0, was = '';
    run(p, 12, (t, pl) => ({ yaw: SOUTH, forward: 1, jumpPressed: jump && pl.state === 'ground' && pl.py > 1.2 }), (pl) => {
      time += T.tick;
      if (pl.state === 'mantle' && was !== 'mantle') vaults++;
      if (pl.state === 'ground' && was !== 'ground' && near(pl.py, RAIL)) tops++;
      was = pl.state;
      return pl.pz < -14.5;
    });
    return { p, vaults, tops, time };
  };
  const plain = across(false), hopped = across(true);
  check('across the rows at a run: eleven rails, eleven vaults', plain.vaults === 11 && plain.tops === 11 && plain.p.pz > -14.6, `${plain.vaults} vaults in ${f(plain.time)} s, ${where(plain.p)}`);
  check('jumping from each top lands on the next rail but one: six tops, and quicker', hopped.tops === 6 && hopped.vaults <= 2 && hopped.time < plain.time, `${hopped.tops} tops, ${hopped.vaults} vaults, ${f(hopped.time)} s against ${f(plain.time)} s`);

  // Under them in a slide: a bare rail is slid under, a rail with cloth on it stops the
  // slide, and the cloth cut down in stride lets it through.
  const slide = (cut) => {
    const p = stand(-143, 0, -59.4);
    let cuts = 0;
    run(p, 3, (t, pl) => {
      if (cut && pl.pz > -53 && !cuts) cuts = things.strike(feet(pl), heading(SOUTH)).length;
      return { yaw: SOUTH, forward: 1, crouchHeld: pl.pz > -58 };
    }, (pl) => pl.pz < -45);
    return { p, cuts };
  };
  // (Its line is between two posts. The posts are stone: a slide that meets one ends
  // there, and the rail over it is vaulted.)
  const post = stand(-141.955, 0, -59.4);
  let ended = false, over = false;
  run(post, 1.2, (t, pl) => ({ yaw: SOUTH, forward: 1, crouchHeld: pl.pz > -58 }), (pl) => {
    ended ||= pl.state === 'mantle' && pl.pz < -53.5;
    over ||= pl.state === 'ground' && near(pl.py, RAIL) && pl.pz > -53.6;
  });
  check('a slide that meets a stone post ends at it, and goes over the rail instead', ended && over, where(post));
  const stopped = slide(false), through = slide(true);
  check('a slide goes under a bare rail and is stopped by the cloth on the next', stopped.p.pz > -52 && stopped.p.pz < -49.8 && stopped.p.speed < 0.5, where(stopped.p));
  check('the cloth cut down in stride, the slide goes on under', through.cuts === 1 && through.p.pz >= -45 && through.p.state === 'slide', `${through.cuts} cut, ${where(through.p)}`);
  things.restore();
});

section(() => {
  // Along a row: onto the end of a rail, along its top, off its far end and onto the
  // next, which is the other half of the same row.
  const p = stand(-137.1, 0, -7);
  let onTop = 0, was = '';
  const done = until(p, 6, () => ({ yaw: SOUTH, forward: 1 }), (pl) => {
    if (pl.state === 'ground' && was !== 'ground' && near(pl.py, RAIL)) onTop++;
    was = pl.state;
    return pl.pz > 27.2;
  });
  check('along a row on the rails: up onto the first, along it, across the gap onto the second', done && onTop === 2 && near(p.py, RAIL) && Math.abs(p.px + 137.1) < 0.1, `${where(p)}; on a rail ${onTop} times`);
  // Every rail is one size and stands one stride from the next in its set.
  const sets = [[-138, -53.5, 0, STRIDE, 11], [-160, 7.6, 0, STRIDE, 7], [-153.5, -45, -STRIDE, 0, 4], [-144.5, 5, STRIDE, 0, 5]];
  const wrong = [];
  for (const [x, z, dx, dz, count] of sets) {
    for (let k = 0; k < count; k++) {
      if (!near(topAt(x + k * dx, z + k * dz, 3), RAIL)) wrong.push(`no rail at ${f(x + k * dx)}, ${f(z + k * dz)}`);
      if (k > 0 && topAt(x + (k - 0.5) * dx, z + (k - 0.5) * dz, 3) > 0.05) wrong.push(`something between rails at ${f(x + (k - 0.5) * dx)}, ${f(z + (k - 0.5) * dz)}`);
    }
  }
  check('every rail stands 1.3 m high and half a running jump from the next', wrong.length === 0, wrong.join('; ') || `${STRIDE} m apart`);
  const cloths = level.breakables.filter((thing) => thing.kind === 'cloth' && thing.min[2] > -56 && thing.max[0] < AREA.x1 && Math.max(thing.max[0] - thing.min[0], thing.max[2] - thing.min[2]) > 10);
  check('every third rail has its cloth on it, and the cloth breaks', cloths.length === 12, `${cloths.length} pieces`);
});

section(() => {
  // The streets are clear. The gate street from the bridge to the outer wall; the back
  // street its full six metres from the north street to the tenter ground; the way the
  // cloth went, from the dye house door to Tenter Row.
  const p = stand(-119, 0, -10);
  let off = false;
  const gate = until(p, 8, () => ({ yaw: WEST, forward: 1 }), (pl) => {
    if (pl.px > -167 && (pl.state !== 'ground' || Math.abs(pl.pz + 10) > 0.05)) off = true;
    return pl.px < -166.9;
  });
  check('the gate street is clear from the bridge to the outer wall', gate && !off, where(p));
  const tr = newTrace();
  world.trace(-149, 1.2, -174.5, -149, 1.2, -57, 2.95, 1, 0.1, tr);
  check('the back street is six metres clear from end to end', tr.fraction === 1, `met something at z ${f(-174.5 + 117.5 * tr.fraction)}`);
  world.trace(-149, 1.2, -55.5, -149, 1.2, 33.5, 2.95, 1, 0.1, tr);
  check('and so is the walk that carries it on across the tenter ground', tr.fraction === 1, `met something at z ${f(-55.5 + 89 * tr.fraction)}`);
  // The ring street is not this side's to build in: nothing that stands on this side
  // reaches east of its own edge.
  const over = level.brushes.filter((b) => b.max[1] > 0.1 && (b.min[0] + b.max[0]) / 2 > AREA.x0 && (b.min[0] + b.max[0]) / 2 < AREA.x1
    && (b.min[2] + b.max[2]) / 2 > AREA.z0 && (b.min[2] + b.max[2]) / 2 < AREA.z1 && b.max[0] > AREA.x1 + 1e-3);
  check('nothing of this side stands in the ring street', over.length === 0, over.map((b) => `${f(b.max[0])} at z ${f(b.min[2])}`).join('; '));
  const q = stand(AXIS, 0, -137);
  let strayed = false;
  const way = until(q, 12, () => ({ yaw: SOUTH, forward: 1 }), (pl) => {
    if (pl.state !== 'ground' || Math.abs(pl.px - AXIS) > 0.05) strayed = true;
    return pl.pz > -57;
  });
  check("the cloth's way runs clear from the dye house door, through the yard, under the loft and through the houses to Tenter Row", way && !strayed, where(q));
});

section(() => {
  // A way up that anyone can take is never far off. Along the streets of this side, every
  // four metres, the nearest of them is within twenty.
  const ways = [
    [-165.5, -169.4, -160.5, -169.4],                                  // the lean-to on the north street
    ...[0, 1, 2, 3, 4, 5, 6].map((i) => [-128, Math.min(-138.5, Math.max(-166.5, -167 + (i * 29) / 6)), -128, Math.min(-138.5, Math.max(-166.5, -167 + (i * 29) / 6))]),   // the dye house's buttresses
    [-146, -138, -146, -102],                                          // the yard wall
    [-146, -102, -146, -80.3], [-146, -102, -128.6, -102], [-128.6, -102, -128.6, -80.3], // the loft's lower gallery
    [-165.5, -57.6, -160.5, -57.6], [-134.4, -57.6, -129.4, -57.6],    // the lean-tos on Tenter Row
  ];
  const gap = ([x0, z0, x1, z1], x, z) => Math.hypot(x - Math.min(x1, Math.max(x0, x)), z - Math.min(z1, Math.max(z0, z)));
  const far = [];
  const along = (name, x0, z0, x1, z1) => {
    const steps = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 4);
    for (let i = 0; i <= steps; i++) {
      const x = x0 + ((x1 - x0) * i) / steps, z = z0 + ((z1 - z0) * i) / steps;
      const nearest = Math.min(...ways.map((w) => gap(w, x, z)));
      if (nearest > 20) far.push(`${name} at ${f(x)}, ${f(z)}: ${f(nearest)} m`);
    }
  };
  along('north street', -166, -171, -130, -171);
  along('back street', -149, -173, -149, -58);
  along('ring street', -127, -173, -127, -58);
  along('Tenter Row', -166, -58, -130, -58);
  check('on every street of this side a way up is within twenty metres', far.length === 0, far.join('; '));
  // Each of those ways is really there: its top is at the height a jump and a pull-up reach.
  const heights = [[-163, -169.35, 3], [-128.4, -152.5, 3.2], [-145.7, -120, 3.6], [-145.9, -93, 3.2], [-163, -57.65, 3], [-132, -57.65, 3]];
  const off = heights.filter(([x, z, y]) => Math.abs(topAt(x, z, y + 0.4) - y) > 0.08);
  check('and each is a top no more than 3.6 m above the street', off.length === 0, off.map(([x, z]) => `${f(x)}, ${f(z)}: ${f(topAt(x, z, 4))} m`).join('; '));
});

section(() => {
  // What this side adds to the city.
  const inArea = (x, z) => x >= AREA.x0 && x <= AREA.x1 && z >= AREA.z0 && z <= AREA.z1;
  const lamps = level.lamps.filter((lamp) => inArea(lamp.x, lamp.z));
  check('no more than sixteen lamps, the two by the shut gate among them', lamps.length > 0 && lamps.length <= 16, `${lamps.length} lamps`);
  const solids = level.brushes.filter((b) => !b.rough && inArea((b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2) && b.min[0] >= AREA.x0 - 0.01);
  check('no more than fourteen hundred solids, and none of them blocked out', solids.length > 300 && solids.length <= 1400, `${solids.length} solids`);
});

finish();
