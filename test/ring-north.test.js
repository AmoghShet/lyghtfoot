// Checks on the north side of the ring, the Lodge: `node test/ring-north.test.js`.
// Scripted players take the ways that were built there; the two strips that cross it
// (the castle way and the aqueduct) and the back street are gone over from end to end.
import { level, world, T, NORTH, SOUTH, EAST, WEST, f, near, where, yawTo, check, section, finish, run, stand, reach, newTrace } from './harness.js';
import { Breakables } from '../src/breakables.js';
import { mulberry32 } from '../src/rng.js';
import { HALL, CHAPEL, TOWER, ALMS, WAY, DUCT, SCAFFOLD, LODGE, TRACING, SHELL, KILN, PIT, STACK_LINE, GRANARY } from '../src/world/ring/north.js';

const things = new Breakables(world, level.breakables);
const feet = (p) => [p.px, p.py, p.pz];
const heading = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];
const AREA = { x0: -168, x1: 168, z0: -215, z1: -175 };
const BACK = { n: -199, s: -193 }, SET = 1.2;
const ROW_A = { n: BACK.s + SET, s: AREA.z1 - SET }, ROW_B = { s: BACK.n - SET };
const WALL_TOP = 30;

// Runs at whatever is ahead and goes up it: forward held, jump pressed once, when `when`
// first holds. Ends standing at `height` (within `slack`) where `there` holds.
function pull(p, yaw, when, height, there = () => true, slack = 0.06) {
  let pressed = false, done = false;
  run(p, 4, (t, pl) => {
    const press = !pressed && pl.state === 'ground' && when(pl);
    pressed ||= press;
    return { yaw, forward: 1, jumpPressed: press };
  }, (pl) => !(done = pl.state === 'ground' && near(pl.py, height, slack) && there(pl)));
  return done;
}
// Walks to a point and stops on it: at a run while far off, then crouched.
function go(p, x, z, seconds = 8) {
  let there = false;
  run(p, seconds, (t, pl) => {
    const gap = Math.hypot(x - pl.px, z - pl.pz);
    if (gap < 0.08) return {};
    const yaw = yawTo(x - pl.px, z - pl.pz);
    if (gap > 3) return { yaw, forward: 1 };
    return pl.speed > 4 ? { yaw } : { yaw, forward: 1, crouchHeld: true };
  }, (pl) => !(there = Math.hypot(x - pl.px, z - pl.pz) < 0.1 && pl.speed < 0.3));
  run(p, 0.2, () => ({}));
  return there;
}
const route = (p, points) => points.every(([x, z]) => go(p, x, z));
// Runs along a heading, jumping whenever `jump` says to, until `done` holds.
function dash(p, yaw, seconds, jump, done) {
  let ok = false;
  run(p, seconds, (t, pl) => ({ yaw, forward: 1, jumpPressed: pl.state === 'ground' && jump(pl) }), (pl) => !(ok = done(pl)));
  return ok;
}
// A straight walk from one point to another: whether the walker stays on its feet and on
// its line all the way.
function straight(from, to, y = 0) {
  const p = stand(from[0], y, from[1]), length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length, yaw = yawTo(dx, dz);
  let off = false, gone = 0;
  run(p, length / T.groundSpeed + 2, () => ({ yaw, forward: 1 }), (pl) => {
    gone = (pl.px - from[0]) * dx + (pl.pz - from[1]) * dz;
    if (pl.state !== 'ground' || Math.abs((pl.px - from[0]) * dz - (pl.pz - from[1]) * dx) > 0.05) off = true;
    return !off && gone < length;
  });
  return { ok: !off && gone >= length, p };
}
// Up a lane by kicks: looking along it, jump is tapped at each wall in turn for as long
// as the feet are below `until`. `x0`..`x1` are the lane's two walls.
function kick(p, x0, x1, until, seconds = 12) {
  let last = 0, began = false;
  run(p, seconds, (t, pl) => {
    const side = pl.px < x0 + T.hullHalf + 0.3 ? -1 : pl.px > x1 - T.hullHalf - 0.3 ? 1 : 0;
    const tap = !began || (pl.state === 'air' && side !== 0 && side !== last && pl.py < until);
    if (tap && began) last = side;
    began = true;
    return { yaw: NORTH, jumpPressed: tap };
  }, (pl) => !(pl.state === 'ground' && pl.py > 1));
  return p.state === 'ground';
}

// ---- the two strips that are another's, and the back street ----
section(() => {
  // Nothing of this side's stands in the castle way, in the aqueduct's strip or in the
  // back street. What is there is the castle's: its ramp, its piers and its channel.
  const castles = (b) => (b.min[0] >= -19.05 && b.max[0] <= -6.95 && b.max[2] <= -198.99) || (b.min[0] >= 76.79 && b.max[0] <= 80.81);
  const within = (b, x0, x1, z0, z1, top) => b.max[1] > 0.05 && b.min[1] < top && Math.min(b.max[0], x1) - Math.max(b.min[0], x0) > 0.02 && Math.min(b.max[2], z1) - Math.max(b.min[2], z0) > 0.02
    && b.min[2] > AREA.z0 - 0.5 && b.max[0] - b.min[0] < 300;
  const inWay = level.brushes.filter((b) => within(b, WAY.x0, WAY.x1, AREA.z0, AREA.z1, 40) && !castles(b));
  const inDuct = level.brushes.filter((b) => within(b, DUCT.x0, DUCT.x1, AREA.z0, AREA.z1, 40) && !castles(b));
  const inBack = level.brushes.filter((b) => (within(b, -146, 168, BACK.n, BACK.s, 9) || within(b, -152, -146, BACK.n, AREA.z1, 9) || within(b, 146, 152, BACK.n, AREA.z1, 9)) && !castles(b));
  // (The last metre of it is the moat's bank: its coping and mooring posts.)
  const inRing = level.brushes.filter((b) => within(b, -128, 128, AREA.z1, AREA.z1 + 7, 40) && !castles(b));
  const list = (bs) => bs.slice(0, 3).map((b) => `${b.min.map(f)}..${b.max.map(f)}`).join(' | ');
  // (The same test finds what it should where something does stand.)
  const sane = level.brushes.filter((b) => within(b, HALL.x0, HALL.x1, HALL.z0, HALL.z1, 40)).length > 100;
  check('nothing stands in the castle way but the castle\'s ramp', sane && inWay.length === 0, list(inWay));
  check('nothing stands in the aqueduct\'s strip but its piers and channel', inDuct.length === 0, list(inDuct));
  check('nothing stands in the back street, from the hospital to the granary, or round the corner at either end', inBack.length === 0, list(inBack));
  check('nothing of this side stands in the ring street', inRing.length === 0, list(inRing));

  // The castle way is walked from the ring street to the gate in the town wall: up the
  // middle of the ramp, and along the level ground either side of it.
  const ways = [-20, -13, -6].map((x) => straight([x, AREA.z1 + 0.5], [x, AREA.z0 + 0.6]));
  check('the castle way is clear from the ring street to the gate, up the ramp and beside it', ways.every((w) => w.ok) && near(ways[1].p.py, 3.85, 0.2) && near(ways[0].p.py, 0),
    ways.map((w) => where(w.p)).join(' | '));
  const duct = [75.4, 82.6].map((x) => straight([x, AREA.z1 + 0.5], [x, AREA.z0 + 0.6]));
  check('the aqueduct\'s strip is clear from the ring street to the town wall, either side of its piers', duct.every((w) => w.ok), duct.map((w) => where(w.p)).join(' | '));
  const street = [BACK.n + 0.35, (BACK.n + BACK.s) / 2, BACK.s - 0.35].map((z) => straight([-145.5, z], [167.5, z]));
  const corner = [-151.6, -149, -146.4, 146.4, 149, 151.6].map((x) => straight([x, AREA.z1 + 0.5], [x, BACK.n + 0.5]));
  check('the back street is clear at its full 6 m from end to end, and round both corners', street.every((w) => w.ok) && corner.every((w) => w.ok),
    [...street, ...corner].filter((w) => !w.ok).map((w) => where(w.p)).join(' | '));
});

// ---- ways up from the street ----
section(() => {
  // No roof is a run-up from the street: the lowest are 8 m. A two-storey front on the
  // ring street is run at and not got up.
  const face = ROW_A.s - 0.3, x = -47;
  const bare = stand(x, 0, face + 7.5);
  let top = 0;
  run(bare, 3, (t, pl) => ({ yaw: NORTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.pz < face + 1.4 }), (pl) => { top = Math.max(top, pl.py); });
  check('a two-storey house (8 m) cannot be run up from the ring street', top < 7, `feet reached ${f(top)} m`);
  // Its ledge is caught at a run from three or four metres out, and from the ledge the
  // roof is a jump and a pull-up.
  const p = stand(x, 0, face + 7.5);
  const ledge = pull(p, NORTH, (pl) => pl.pz < face + 3.8, 3.75);
  const roof = pull(p, NORTH, () => true, 8, (pl) => pl.pz < face);
  check('ring street -> the ledge of a two-storey front (3.75 m) -> its roof (8 m)', ledge && roof, where(p));

  // Where a lane ends at the town wall a lean-to closes it: onto the lean-to, and from
  // that up the flank of the house beside it.
  const q = stand(-68, 0, -208);
  const lean = pull(q, NORTH, (pl) => pl.pz < -211.4, 3.2);
  run(q, 0.6, () => ({ yaw: WEST, forward: 1 }));
  const house = pull(q, EAST, (pl) => pl.px > -67.6, 8, (pl) => pl.px > -66);
  check('lane -> the lean-to at its end (3.2 m) -> the roof beside it (8 m) by a run-up', lean && house, where(q));

  // The ramp to the castle's gate is 4 m up at its head. From its upper half the eaves
  // of the house beside it are a run-up away, across the gap.
  const r = stand(-14, 3.6, -212);
  const eaves = pull(r, WEST, (pl) => pl.px < -18.4, 8.45, (pl) => pl.px < WAY.x0 - SET, 0.1);
  check('the castle ramp -> across to the eaves of the house beside it (8 m)', eaves, where(r));

  // The hall's buttresses: the set-off, the head, the gutter, and on up the roof.
  const bx = HALL.x0 + 3 * HALL.bay, s = stand(bx, 0, -195);
  const steps = [pull(s, NORTH, (pl) => pl.pz < -198.6, 3.6), pull(s, NORTH, () => true, 6.4), pull(s, NORTH, () => true, HALL.eave)];
  const ridge = reach(s, 5, () => ({ yaw: NORTH, forward: 1 }), HALL.ridge);
  check('the court -> a buttress of the hall by its set-off and its head -> the gutter (8 m) -> the ridge', steps.every(Boolean) && ridge, `${where(s)}, pulls ${steps.map((v) => (v ? 1 : 0)).join('')}`);
});

// ---- roofs ----
section(() => {
  // The high line along the outer row: the chapel's ridge, over the lane onto the hall's
  // ridge piece and along it for 54 m, down over the next lane onto a house, and up onto
  // its taller neighbour.
  const zr = (HALL.z0 + HALL.z1) / 2;
  const p = stand(-150, CHAPEL.ridge, zr);
  const lanes = [[CHAPEL.x1, HALL.x0], [HALL.x1, -66]];
  const west = dash(p, EAST, 30, (pl) => lanes.some(([a]) => pl.px > a - 0.9 && pl.px < a + 1) || (pl.px > -55.6 && pl.px < -54.5 && pl.py < 9),
    (pl) => pl.state === 'ground' && pl.px > -42 && near(pl.py, 12));
  check('a roof run: chapel ridge -> hall ridge -> over the lane to the houses -> up a storey, 110 m', west, where(p));

  // East of the aqueduct: along the outer row's flat roofs, down a storey, over the lane,
  // up a storey, and up the corner of the granary onto its roof and its ridge.
  const q = stand(87, 12, zr);
  const row = dash(q, EAST, 20, (pl) => (pl.px > 109.2 && pl.px < 110.5) || (pl.px > 122.6 && pl.px < 124 && pl.py < 9), (pl) => pl.state === 'ground' && pl.px > 126 && near(pl.py, 12));
  const corner = go(q, 129, GRANARY.z1 - 0.9);
  const eaves = dash(q, EAST, 4, (pl) => pl.px > 132.5 && pl.px < 134, (pl) => pl.state === 'ground' && pl.py > GRANARY.eave && pl.px > GRANARY.x0 + 0.3);
  const ridge = reach(q, 6, () => ({ yaw: NORTH, forward: 1 }), GRANARY.ridge);
  check('a roof run: along the row east of the aqueduct -> the granary\'s eaves (16 m) -> its ridge (22 m)', row && corner && eaves && ridge, `${where(q)}, legs ${[row, corner, eaves, ridge].map((v) => (v ? 1 : 0)).join('')}`);

  // From the roof beside the aqueduct a run along the town wall crosses the aqueduct's
  // strip, 12 m up, and ends on the scaffold in the masons' yard.
  const w = stand(93, 12, AREA.z0 + 0.5);
  let ran = 0;
  run(w, 5, (t, pl) => ({ yaw: WEST, forward: 1, jumpPressed: pl.state === 'ground' && pl.px < DUCT.x1 + SET + 1 && pl.py > 11 }), (pl) => {
    if (pl.state === 'wallrun') ran += T.tick;
    return !(pl.state === 'ground' && pl.px < DUCT.x0);
  });
  check('a wall run along the town wall: the roof east of the aqueduct -> over its strip -> the scaffold in the yard', ran > 1.2 && w.state === 'ground' && w.py > 9.5 && w.px < SCAFFOLD.from + SCAFFOLD.stages.length * SCAFFOLD.bay,
    `${where(w)}, ran ${f(ran)} s`);

  // The almshouses' ridge is left clear from end to end: the chimneys stand off it.
  const a = straight([ALMS[0].x0 + 0.6, (ALMS[0].z0 + ALMS[0].z1) / 2], [ALMS[0].x1 - 0.6, (ALMS[0].z0 + ALMS[0].z1) / 2], ALMS[0].ridge + 0.1);
  check('the ridge of an almshouse range is a clear run from gable to gable', a.ok, where(a.p));
});

// ---- lanes ----
section(() => {
  // A lane between two houses, 4 m wide, its flanks flat: floor to roof by kicks.
  const p = stand(-42 + T.hullHalf + 0.01, 0, -184);
  check('a lane between two houses: floor -> roof by kicks (8 m)', kick(p, -42, -38, 7.6) && near(p.py, 8), where(p));
  // The lane between the chapel and the hall. Half-way up it the hall's gallery has a
  // doorway, whose sill is the top of the wall below it; above are both roofs.
  const q = stand(HALL.x0 - T.hullHalf - 0.01, 0, (HALL.z0 + HALL.z1) / 2);
  let into = false, taps = 0;
  run(q, 6, (t, pl) => {
    if (taps === 3) return { yaw: EAST, forward: 1 };
    const side = pl.px < CHAPEL.x1 + T.hullHalf + 0.3 ? -1 : pl.px > HALL.x0 - T.hullHalf - 0.3 ? 1 : 0;
    const tap = taps === 0 || (pl.state === 'air' && side === (taps === 1 ? 1 : -1));
    if (tap) taps++;
    return { yaw: NORTH, jumpPressed: tap };
  }, (pl) => !(into = pl.state === 'ground' && near(pl.py, HALL.gallery) && pl.px > HALL.x0 + 0.3));
  check('the lane by the chapel: a kick off the chapel and a pull-up into the hall\'s gallery doorway (4 m)', into, where(q));
  const r = stand(CHAPEL.x1 + T.hullHalf + 0.01, 0, -204);
  check('the same lane: floor -> the roofs by kicks', kick(r, CHAPEL.x1, HALL.x0, 99) && r.py > 8, where(r));
});

// ---- the hospital's hall ----
section(() => {
  const zr = (HALL.z0 + HALL.z1) / 2, door = HALL.x0 + 4.5 * HALL.bay;
  // In by the door from the court, which breaks; down the hall; out by the west door
  // into the lane, which breaks.
  const p = stand(door, 0, -196);
  run(p, 1.5, () => ({ yaw: NORTH, forward: 1 }));
  const shut = p.pz > HALL.z1 - 0.1;
  const leaf = things.strike(feet(p), heading(NORTH));
  const inside = go(p, door, zr) && go(p, HALL.x0 + 2.2, zr);
  run(p, 1, () => ({ yaw: WEST, forward: 1 }));
  const shutWest = p.px > HALL.x0 + HALL.t;
  const west = things.strike(feet(p), heading(WEST));
  run(p, 2, () => ({ yaw: WEST, forward: 1 }), (pl) => pl.px > HALL.x0 - 1.5);
  check('the hall\'s door stops a runner; a stroke opens it; down the hall; a stroke at the west door; out into the lane',
    shut && leaf.length === 1 && leaf[0].kind === 'door' && inside && shutWest && west.length === 1 && west[0].kind === 'door' && p.px < HALL.x0 - 1 && near(p.py, 0), where(p));
  // The east door is the same, onto the lane at the other end.
  const e = stand(HALL.x1 - 4, 0, zr);
  run(e, 1, () => ({ yaw: EAST, forward: 1 }));
  const east = things.strike(feet(e), heading(EAST));
  run(e, 2, () => ({ yaw: EAST, forward: 1 }), (pl) => pl.px < HALL.x1 + 1.5);
  check('and out by the east door, which is another', east.length === 1 && e.px > HALL.x1 + 1, where(e));
  things.restore();

  // A window beside the door is gone through at a run, from the court, without a stroke.
  const w = stand(door - HALL.bay, 0, -196);
  run(w, 2.5, () => ({ yaw: NORTH, forward: 1 }), (pl) => !(pl.state === 'ground' && pl.pz < HALL.z1 - HALL.t - 0.6));
  check('a window of the hall is vaulted through from the court', w.state === 'ground' && near(w.py, 0) && w.pz < HALL.z1 - HALL.t - 0.5, where(w));

  // The stair in the north aisle to the gallery, and out by its doorway over the lane.
  const g = stand(HALL.x0 + HALL.t + 14, 0, HALL.z0 + HALL.t + 0.7);
  const up = reach(g, 4, () => ({ yaw: WEST, forward: 1 }), HALL.gallery, (pl) => pl.px < HALL.x0 + HALL.t + 3.8);
  const across = go(g, HALL.x0 + 3, zr);
  run(g, 1.5, () => ({ yaw: WEST, forward: 1 }), (pl) => pl.px > HALL.x0 - 0.5);
  check('the hall\'s stair -> its gallery (4 m) -> out by the doorway over the lane', up && across && g.px < HALL.x0 - 0.3 && g.py > 3, where(g));

  // From the gallery the first tie is a jump and a pull-up; the ties cross the hall and
  // the plates run its length, 6.4 m up.
  const b = stand(HALL.x0 + 3.5, HALL.gallery, zr);
  const tie = pull(b, EAST, (pl) => pl.px > HALL.x0 + 4.2, HALL.beams);
  const plate = straight([HALL.x0 + 7, HALL.z1 - HALL.t - 3.2], [HALL.x1 - 1.4, HALL.z1 - HALL.t - 3.2], HALL.beams);
  const over = straight([HALL.x0 + 3 * HALL.bay, HALL.z0 + HALL.t + 1.6], [HALL.x0 + 3 * HALL.bay, HALL.z1 - HALL.t - 1.6], HALL.beams);
  check('gallery -> the first tie (6.4 m); a plate is a clear run the length of the hall, and a tie across it', tie && plate.ok && over.ok, `${where(b)} | ${where(plate.p)} | ${where(over.p)}`);

  // What the hall is furnished with is loose timber: a stroke takes a bed.
  const beds = level.breakables.filter((t) => t.kind === 'wood' && t.min[0] > HALL.x0 && t.max[0] < HALL.x1 && t.max[2] < HALL.z1 && t.max[1] < 0.6 && t.max[2] - t.min[2] > 1.9);
  const sleeper = stand(door + HALL.bay + 1.6, 0, zr + 2.2);
  const cut = things.strike(feet(sleeper), heading(SOUTH));
  things.restore();
  check('the hall has its beds, two to a bay along both walls, and each is cut down like any loose timber', beds.length === 28 && cut.length === 1 && beds.includes(cut[0]), `${beds.length} beds, ${cut.length} cut`);
});

// ---- the chapel and its tower ----
section(() => {
  const { x0, x1, z0, z1, t, stair, rise, belfry } = TOWER;
  const zc = (z0 + z1) / 2, zr = (CHAPEL.z0 + CHAPEL.z1) / 2;
  // In under the tower, through the door to the chapel (which breaks), up between the
  // benches, and out by a south window into the court.
  const p = stand(x1 + 2, 0, zc);
  const porch = route(p, [[x1 - 1.4, zc], [(x0 + x1) / 2, z0 + t + 0.75]]);
  run(p, 0.8, () => ({ yaw: NORTH, forward: 1 }));
  const shut = p.pz > z0 + t - 0.1;
  const leaf = things.strike(feet(p), heading(NORTH));
  const nave = route(p, [[(x0 + x1) / 2, zr + 3.5], [-150.6, zr], [-140.93, zr], [-140.93, CHAPEL.z1 - CHAPEL.t - 0.55], [-140, CHAPEL.z1 - CHAPEL.t - 0.55]]);
  run(p, 2, () => ({ yaw: SOUTH, forward: 1 }), (pl) => !(pl.state === 'ground' && pl.pz > CHAPEL.z1 + 0.6));
  things.restore();
  check('the porch under the tower -> the chapel\'s door, a stroke -> the nave -> out by a south window', porch && shut && leaf.length === 1 && nave && near(p.py, 0) && p.pz > CHAPEL.z1 + 0.5, where(p));

  // The stair: four flights round the inside of the tower to the door onto the chapel's
  // roof, and out of it; four more to the belfry.
  const X = [x0 + t + stair / 2, x1 - t - stair / 2], Z = [z0 + t + stair / 2, z1 - t - stair / 2];
  const turn = [[X[0], Z[1]], [X[1], Z[1]], [X[1], Z[0]], [X[0], Z[0]]];
  const q = stand(x1 - 1.4, 0, zc);
  const first = route(q, [[(x0 + x1) / 2, Z[0]], [X[0], Z[0]], ...turn]) && near(q.py, 4 * rise);
  const out = stand(q.px, q.py, q.pz);
  run(out, 2, () => ({ yaw: NORTH, forward: 1 }), (pl) => !(pl.state === 'ground' && pl.pz < z0 - 0.5));
  const onRoof = out.state === 'ground' && out.pz < z0 - 0.4 && out.py > CHAPEL.eave && out.py < 4 * rise;
  const toRidge = reach(out, 5, () => ({ yaw: NORTH, forward: 1 }), CHAPEL.ridge, () => true);
  check('the tower\'s stair -> the door onto the chapel\'s roof (10 m) -> out onto the roof -> its ridge', first && onRoof && toRidge, `${where(q)} | ${where(out)}`);
  // And back in by it: from the roof the door's sill is a pull-up.
  const back = stand(X[0], CHAPEL.eave + 1.7, z0 - 1.2);
  check('from the roof, the door\'s sill is a pull-up', pull(back, SOUTH, () => false, 4 * rise, (pl) => pl.pz > z0 + 0.2), where(back));
  const second = route(q, turn) && near(q.py, belfry);
  check('and on up the stair to the belfry (20 m)', second, where(q));
  // From the belfry's east opening: out and down onto the chapel's roof.
  const leap = route(q, [[(x0 + x1) / 2, zc]]);
  let landed = false;
  run(q, 4, (t2, pl) => ({ yaw: pl.px > x1 + 0.4 ? NORTH : EAST, forward: 1, jumpPressed: pl.state === 'ground' && pl.px > x1 - 1.2 && pl.py > belfry - 1 }), (pl) => !(landed = pl.state === 'ground' && pl.py < belfry - 1));
  check('a leap from the belfry lands on the chapel\'s roof', leap && landed && q.py > CHAPEL.eave && q.pz < CHAPEL.z1 - CHAPEL.t && q.px < CHAPEL.x1, where(q));
});

// ---- the masons' yard ----
section(() => {
  const { from, bay, depth, stages } = SCAFFOLD, front = AREA.z0 + depth;
  // Stone stacked at the scaffold's foot is two steps up to its first stage; then a
  // pull-up a stage to the top; then the hoist's jib, out over the yard.
  const p = stand(from + 1.4, 0, front + 5.5);
  const climb = [pull(p, NORTH, () => false, 0.75, (pl) => pl.pz < front + 2), pull(p, EAST, () => false, 1.5, (pl) => pl.px > from + 3), pull(p, NORTH, (pl) => pl.pz < front + 1.1, stages[0])];
  const top = Math.max(...stages), peak = stages.indexOf(top);
  stages.slice(1, peak + 1).forEach((stage, i) => climb.push(pull(p, EAST, (pl) => pl.px > from + (i + 1) * bay - 1.2, stage)));
  const hx = from + (peak + 0.5) * bay;
  const jib = go(p, hx - 1.1, AREA.z0 + 1.1) && pull(p, EAST, () => true, top + 2.6);
  const end = straight([hx, AREA.z0 + 1.2], [hx, AREA.z0 + 7.2], top + 2.6);
  check('stone stacks -> the scaffold, stage by stage, to its top (16 m) -> the hoist\'s jib (18.6 m), and along it', climb.every(Boolean) && jib && end.ok,
    `${where(p)}, pulls ${climb.map((v) => (v ? 1 : 0)).join('')}`);
  // The third stack is as high as the first stage nearly, and is a run-up from the second.
  const s = stand(from + 6.2, 2.25, front + 2.1);
  check('the tallest stack -> the second stage (6.4 m) by a run-up, the first passed by', pull(s, NORTH, (pl) => pl.pz < front + 0.9, stages[1]), where(s));

  // The stacks along the street side stand a running jump apart: a jump on each landing
  // takes the line of them and ends on the kiln.
  const { z0, z1, h, first, step, count } = STACK_LINE;
  const l = stand(first + 0.4, h, (z0 + z1) / 2);
  let landings = 0, wasAir = false;
  run(l, 8, (t, pl) => ({ yaw: EAST, forward: 1, jumpPressed: pl.state === 'ground' && pl.px > first + 1 }), (pl) => {
    if (wasAir && pl.state === 'ground' && near(pl.py, h) && pl.px > first + step - 1) landings++;
    wasAir = pl.state !== 'ground';
    return !(pl.state === 'ground' && near(pl.py, KILN.top));
  });
  check('the line of stacks: one jump each, and the last onto the kiln (5.2 m)', landings === count - 1 && near(l.py, KILN.top), `${landings} landings, ${where(l)}`);
  // The slow way onto the kiln: up the heap of stone against it.
  const k = stand(KILN.x, 0, AREA.z1 - 0.6);
  check('the heap against the kiln -> its top', pull(k, NORTH, (pl) => pl.pz < KILN.z + KILN.r + 1, KILN.top), where(k));
  // The saw pit is a trough a step and a half deep: in over its wall and out again.
  const pit = stand((PIT.x0 + PIT.x1) / 2 + 2.4, 0, PIT.z1 + 3);
  run(pit, 3, () => ({ yaw: NORTH, forward: 1 }), (pl) => !(pl.state === 'ground' && pl.pz < PIT.z0 - 1));
  check('the saw pit is vaulted into and out of at a run', pit.pz < PIT.z0 - 0.9 && near(pit.py, 0), where(pit));
  // The lodge's roof, over either end wall.
  const lodge = [[LODGE.x1 + 1.2, WEST], [LODGE.x0 - 1, EAST]].map(([x, yaw]) => {
    const m = stand(x, 0, -210.5);
    return pull(m, yaw, () => true, 3.75, (pl) => pl.px > LODGE.x0 && pl.px < LODGE.x1, 0.12);
  });
  check('the lodge\'s roof is a pull-up over either end wall', lodge.every(Boolean), lodge.join(', '));
});

section(() => {
  const { x0, x1, z0, z1, floor, eave, t } = TRACING;
  // The tracing house: up its stair, a stroke at the door, across the drawing floor, and
  // out by the north window, down to the back street's side.
  const p = stand(x1 + 0.7, 0, z0 - 0.6);
  const up = reach(p, 4, () => ({ yaw: SOUTH, forward: 1 }), floor, (pl) => pl.pz > z1 - 2.6);
  const at = go(p, x1 + 0.7, z1 - 1.8);
  run(p, 0.6, () => ({ yaw: WEST, forward: 1 }));
  const shut = p.px > x1 - 0.2;
  const leaf = things.strike(feet(p), heading(WEST));
  const inside = route(p, [[x1 - 2.2, z1 - 1.8], [x1 - 2.2, z0 + t + 1], [(x0 + x1) / 2, z0 + t + 0.6]]);
  run(p, 2, () => ({ yaw: NORTH, forward: 1 }), (pl) => !(pl.state === 'ground' && pl.py < 1));
  things.restore();
  check('the tracing house: stair -> landing (4 m) -> a stroke at its door -> the drawing floor -> out of the north window',
    up && at && shut && leaf.length === 1 && inside && near(p.py, 0) && p.pz < z0, where(p));
  // From the landing the roof is a jump and a pull-up beside the door.
  const q = stand(x1 + 0.7, floor, z1 - 0.6);
  check('the stair\'s landing -> the tracing house\'s roof (8 m)', pull(q, WEST, () => true, eave), where(q));
  // Stone is stacked against its south wall in steps, the highest under the window.
  const s = stand(x0 + 8.4, 0.75, z1 + 1.2);
  const pile = [1.5, 2.25, 3].map((h, i) => pull(s, WEST, (pl) => pl.px < x0 + 7.9 - i * 2.4, h));
  const sill = go(s, x0 + 1.5, z1 + 1.2) && pull(s, NORTH, () => true, floor + 1) && go(s, x0 + 1.5, z1 - t - 1.6);
  check('the stone against its south wall -> the window\'s sill (5 m) -> in', pile.every(Boolean) && sill && near(s.py, floor) && s.pz < z1 - t, where(s));

  // The house left unfinished beside it: up the barrow ramp to the wall head, along the
  // north wall, and up the east wall by the steps it was left in to the tracing house's roof.
  const { first } = SHELL;
  const u = stand(SHELL.x0 + 0.65, 0, SHELL.z1 - SHELL.t - 1.2);
  const ramp = reach(u, 5, () => ({ yaw: NORTH, forward: 1 }), first, (pl) => pl.pz < SHELL.z0 + SHELL.t + 0.2);
  const head = route(u, [[SHELL.x0 + 0.65, SHELL.z0 + 0.4], [SHELL.x1 - 5, SHELL.z0 + 0.4]]);
  let onRoof = false;
  run(u, 8, (tt, pl) => ({ yaw: pl.px < SHELL.x1 - 0.5 ? EAST : pl.pz < z1 - 2 ? SOUTH : EAST, forward: 1 }), (pl) => !(onRoof = pl.state === 'ground' && near(pl.py, eave) && pl.px > x0 + 0.3));
  check('the unfinished house: barrow ramp -> wall head (4 m) -> the steps of its east wall -> the tracing house\'s roof (8 m), with no jump', ramp && head && onRoof, where(u));
  // Its street front steps up the other way, to the roof of the house it was to join.
  const v = stand(SHELL.x1 - 4, first, SHELL.z1 - 0.4);
  let joined = false;
  run(v, 6, (tt, pl) => ({ yaw: WEST, forward: 1, jumpPressed: pl.state === 'ground' && pl.py > first + 3.9 && pl.px < SHELL.x0 + 0.9 }), (pl) => !(joined = pl.state === 'ground' && near(pl.py, 12)));
  check('its street front, step by step -> the roof of the house it was to join (12 m)', joined && v.px < SHELL.x0, where(v));
});

// ---- the granary ----
section(() => {
  const { z1, eave, ridge, buttresses, steps } = GRANARY;
  const p = stand(buttresses[1], 0, z1 + 7.4);
  const pulls = [pull(p, NORTH, (pl) => pl.pz < z1 + steps[0][1] + 1.4, steps[0][0]), ...steps.slice(1).map(([top]) => pull(p, NORTH, () => true, top))];
  let roofed = false, jumped = false;
  run(p, 3, () => { const press = !jumped; jumped = true; return { yaw: NORTH, forward: 1, jumpPressed: press }; }, (pl) => !(roofed = pl.state === 'ground' && pl.py > eave + 0.2));
  const top = reach(p, 6, () => ({ yaw: NORTH, forward: 1 }), ridge);
  check('the granary: street -> a buttress by its four set-offs -> the eaves (16 m) -> the ridge (22 m)', pulls.every(Boolean) && roofed && top, `${where(p)}, pulls ${pulls.map((v) => (v ? 1 : 0)).join('')}`);
  // Its front is a wall of five bays 16 m high: nothing on it is reached from the street
  // but the buttresses' first set-offs.
  const q = stand((buttresses[0] + buttresses[1]) / 2, 0, z1 + 7.4);
  let high = 0;
  run(q, 3, (t, pl) => ({ yaw: NORTH, forward: 1, jumpPressed: pl.state === 'ground' && pl.pz < z1 + 1.5 }), (pl) => { high = Math.max(high, pl.py); });
  check('between two buttresses its front is not run up', high < 6.8, `feet reached ${f(high)} m`);
});

// ---- what must stay out of reach ----
section(() => {
  // The town wall is the edge of the world: 30 m. The highest places beside it are the
  // belfry, the scaffold's top and its jib, the granary's ridge and the hall's stack.
  // From each, a run and a jump at the wall, forward held, with and without a slide.
  const tries = [
    ['the belfry', (TOWER.x0 + TOWER.x1) / 2 + 2, TOWER.belfry, (TOWER.z0 + TOWER.z1) / 2, WEST, (pl) => pl.px < TOWER.x0 + 1.2],
    ['the scaffold\'s top', SCAFFOLD.from + 4.5 * SCAFFOLD.bay + 1.5, 16, AREA.z0 + 2.4, NORTH, (pl) => pl.pz < AREA.z0 + 1.6],
    ['the hoist\'s jib', SCAFFOLD.from + 4.5 * SCAFFOLD.bay, 18.6, AREA.z0 + 7, NORTH, (pl) => pl.pz < AREA.z0 + 1.6],
    ['the granary\'s ridge', 150, GRANARY.ridge, (GRANARY.z0 + GRANARY.z1) / 2 + 0.2, NORTH, (pl) => pl.pz < (GRANARY.z0 + GRANARY.z1) / 2 - 0.3],
    ['the granary\'s east end', GRANARY.x1 - 8, GRANARY.ridge, (GRANARY.z0 + GRANARY.z1) / 2, EAST, (pl) => pl.px > GRANARY.x1 - 1.6],
    ['the hall\'s chimney stack', HALL.x0 + 4.5 * HALL.bay, HALL.ridge + 1.4, HALL.z0 + 0.6, NORTH, () => true],
  ];
  const reached = tries.map(([name, x, y, z, yaw, when]) => {
    let top = 0;
    for (const slide of [false, true]) {
      const p = stand(x, y, z);
      let pressed = false;
      run(p, 3, (t, pl) => {
        const go2 = when(pl), press = !pressed && go2 && pl.state === (slide ? 'slide' : 'ground');
        pressed ||= press;
        return { yaw, forward: 1, crouchHeld: slide && go2 && !pressed, jumpPressed: press || (pl.state === 'air' && pressed) };
      }, (pl) => { top = Math.max(top, pl.py); });
    }
    return [name, top];
  });
  const worst = reached.reduce((a, b) => (b[1] > a[1] ? b : a));
  check('the top of the town wall (30 m) is out of reach of every high place beside it', worst[1] < WALL_TOP - 2, reached.map(([name, top]) => `${name} ${f(top)}`).join(', '));

  // The aqueduct is 22 m up and is the castle's way to the old wall's gallery. Nothing
  // beside it is higher than 12 m, and from there it is not to be had.
  const fromRoof = [false, true].map((slide) => {
    const p = stand(DUCT.x1 + SET + 6, 12, -208);
    let pressed = false, top = 0;
    run(p, 3, (t, pl) => {
      const near2 = pl.px < DUCT.x1 + SET + 1.6, press = !pressed && near2 && pl.state === (slide ? 'slide' : 'ground');
      pressed ||= press;
      return { yaw: WEST, forward: 1, crouchHeld: slide && near2 && !pressed, jumpPressed: press || (pl.state === 'air' && pressed) };
    }, (pl) => { top = Math.max(top, pl.py); });
    return top;
  });
  const beside = level.brushes.filter((b) => !b.unseen && b.min[0] < DUCT.x1 + 10 && b.max[0] > DUCT.x0 - 10 && b.min[2] > AREA.z0 - 0.1 && b.max[2] < AREA.z1 + 0.1 && b.max[1] > 14.5 && !(b.min[0] >= 76.79 && b.max[0] <= 80.81));
  check('the aqueduct is not reached from the roofs beside it, and nothing within 10 m of it stands above 14 m', Math.max(...fromRoof) < 20 && beside.length === 0,
    `feet reached ${fromRoof.map(f).join(' and ')} m${beside.length ? `; ${beside.length} solids too high, one at ${beside[0].min.map(f)}` : ''}`);
});

// ---- nobody leaves, nobody sticks ----
section(() => {
  // Random play from the places on this side where it would show: inside the hall, the
  // chapel and the tower, in the lanes, on the scaffold, the granary and the roofs, in the
  // unfinished house and the saw pit. First with everything standing, then with every
  // door and loose thing broken. Nobody may get above the town wall or out of the world,
  // and nobody may be held fast.
  const starts = [[HALL.x0 + 20, 0, -208], [HALL.x0 + 2, HALL.gallery, -208], [-140, 0, -208], [(TOWER.x0 + TOWER.x1) / 2, 0, (TOWER.z0 + TOWER.z1) / 2], [(TOWER.x0 + TOWER.x1) / 2, TOWER.belfry, (TOWER.z0 + TOWER.z1) / 2],
    [-126, 0, -206], [-164, 0, -205], [-137, 0.3, -180], [-68, 0, -206], [-40, 0, -184], [-30, 15.6, -184], [-13, 2.3, -207], [11, 0, -184], [20.5, TRACING.floor, -187], [27, 0, -212], [45.8, 0, -187.7],
    [60.5, 16, -213.5], [64, KILN.top, -182], [79, 0, -196], [112, 0, -207], [131, 12, -208], [150, GRANARY.ridge, -208.2], [160, 0, -196], [-82.5, ALMS[1].ridge, -180.2]];
  const { min, max } = level.bounds, problems = [];
  let highest = 0, ticks = 0;
  for (const open of [false, true]) {
    if (open) things.breakAll();
    starts.forEach(([x, y, z], n) => {
      const rng = mulberry32(2100 + n + (open ? 500 : 0)), p = stand(x, y + 0.05, z);
      let input = { forward: 0, strafe: 0, crouchHeld: false, yaw: 0 }, anchor = [x, y, z], held = 0;
      try {
        for (let i = 0; i < 120 * 60; i++) {
          if (i % 30 === 0) input = { forward: rng() < 0.75 ? 1 : rng() < 0.5 ? -1 : 0, strafe: rng() < 0.3 ? (rng() < 0.5 ? 1 : -1) : 0, crouchHeld: rng() < 0.2, yaw: input.yaw + (rng() - 0.5) * 1.6 };
          p.step(T.tick, { ...input, jumpPressed: rng() < 0.06 });
          p.events.length = 0;
          ticks++;
          if (p.pz < AREA.z1 + 12) highest = Math.max(highest, p.py);
          if (p.px < min[0] || p.px > max[0] || p.py < min[1] || p.py > max[1] || p.pz < min[2] || p.pz > max[2]) throw new Error('left the world');
          if (p.py > WALL_TOP - 0.5 && p.pz < AREA.z1) throw new Error('got above the town wall');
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
  check(`random play from ${starts.length} places on the north side, everything standing and everything broken: nobody escapes or sticks`, problems.length === 0,
    problems.length ? problems.slice(0, 4).join('; ') : `${(ticks / 120 / 60).toFixed(0)} minutes of play, highest ${f(highest)} m`);
});

// ---- whatever can be seen is drawn ----
section(() => {
  // The city's own check looks out from the street. This looks out from where else a
  // person gets to on this side: indoors, on the stairs, the beams, the scaffold and the
  // roofs. Whatever a look lands on has a drawn face there, unless it is a solid that is
  // meant never to be drawn (the incline under a flight of steps, the block of a ledge).
  const CELL = 2, drawnIn = new Map();
  for (const chunk of level.chunks) {
    for (const [, g] of chunk.groups) {
      for (let i = 0; i < g.idx.length; i += 3) {
        const [a, b, c] = [g.idx[i], g.idx[i + 1], g.idx[i + 2]].map((k) => [g.pos[k * 3], g.pos[k * 3 + 1], g.pos[k * 3 + 2]]);
        if (Math.min(a[2], b[2], c[2]) > AREA.z1 + 40) continue;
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
  const less = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const drawn = (p, n) => (drawnIn.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)},${Math.floor(p[2] / CELL)}`) ?? []).some((t) => dot(t.n, n) > 0.6 && Math.abs(dot(less(p, t.a), t.n)) < 0.12
    && [[t.a, t.b], [t.b, t.c], [t.c, t.a]].every(([e0, e1]) => dot(cross(less(e1, e0), less(p, e0)), t.n) > -0.05 * Math.hypot(...less(e1, e0))));
  const neverDrawn = (p, n) => {
    const q = p.map((v, i) => v - n[i] * 0.03);
    return level.brushes.some((b) => b.unseen && q.every((v, i) => v > b.min[i] - 5e-3 && v < b.max[i] + 5e-3) && b.planes.every((pl) => pl.nx * q[0] + pl.ny * q[1] + pl.nz * q[2] - pl.d < 0.02));
  };
  const zr = (HALL.z0 + HALL.z1) / 2, tx = (TOWER.x0 + TOWER.x1) / 2, tz = (TOWER.z0 + TOWER.z1) / 2;
  const eyes = [
    [HALL.x0 + 3, HALL.gallery + 1.6, zr], [-100, HALL.beams + 1.6, zr], [-97, 1.6, zr + 2], [-80, 1.6, HALL.z0 + 2.5], [HALL.x0 + 6, HALL.beams + 1.5, zr + 3],
    [-140, 1.6, zr], [-156, 1.6, zr + 4], [-131, 1.9, zr],
    [tx, 1.6, tz], [TOWER.x0 + 1.55, 11.6, TOWER.z0 + 1.55], [TOWER.x1 - 1.5, 6.6, TOWER.z1 - 1.6], [tx, TOWER.belfry + 1.6, tz], [TOWER.x0 + 1.6, 16.6, tz],
    [-140, 12, -205], [-100, HALL.ridge + 1.6, zr], [-100, 9.6, HALL.z1 - 0.4], [-100, 9.6, HALL.z0 + 0.4], [-126, 1.6, -210], [-126, 9, zr],
    [20.5, TRACING.floor + 1.6, -187], [25.7, TRACING.floor + 1.6, -183], [21, TRACING.eave + 1.6, -187], [11, 1.6, -184], [6.6, 3.5, -186], [14, 6, SHELL.z0 + 0.4], [15.6, 8.8, -184],
    [27, 1.6, -211], [27, 5.5, -212], [40.5, 4.8, -213.5], [60.5, 17.6, -213.5], [60.5, 20.2, -208], [70, 11.2, -213.5], [KILN.x, KILN.top + 1.6, KILN.z], [45.8, 1.6, -187.7],
    [151, 1.6, -197], [151, GRANARY.ridge + 1.6, -208.2], [140, 17.6, -203], [129, 13.6, zr], [160, 13.6, -180], [112, 1.6, -185], [112, 1.6, -178], [-40, 1.6, -178], [-40, 9.6, -177.7],
    [-30, 17, -184], [-80, ALMS[1].ridge + 1.6, -180.2], [-68, 1.6, -210], [-68, 4.8, -213.8], [-164, 1.6, -205], [-166, 4.6, -212], [-13, 5.5, -214], [0, 13.6, -184], [3, 16, -207],
  ];
  const rng = mulberry32(5), look = newTrace(), wrong = [];
  let looks = 0;
  for (const eye of eyes) {
    world.trace(eye[0], eye[1], eye[2], eye[0], eye[1], eye[2], 0.05, 0.05, 0.05, look);
    if (look.startSolid) throw new Error(`An eye is inside a solid: ${eye.map(f)}`);
    for (let r = 0; r < 400; r++) {
      const yaw = rng() * Math.PI * 2, dy = rng() * 1.96 - 0.98, k = Math.sqrt(1 - dy * dy), d = [Math.sin(yaw) * k, dy, Math.cos(yaw) * k];
      for (let far = 0; far < 36; far += 6) {
        const p = eye.map((v, i) => v + d[i] * far), q = eye.map((v, i) => v + d[i] * (far + 6));
        world.trace(p[0], p[1], p[2], q[0], q[1], q[2], 0.004, 0.004, 0.004, look);
        if (look.startSolid) break;
        if (look.fraction === 1) continue;
        const hit = p.map((v, i) => v + (q[i] - v) * look.fraction), n = [look.nx, look.ny, look.nz];
        looks++;
        if (!drawn(hit, n) && !neverDrawn(hit, n)) wrong.push(`nothing drawn at ${hit.map(f)}, seen from ${eye.map(f)}`);
        break;
      }
    }
  }
  check('whatever can be seen from indoors, the stairs, the beams, the scaffold and the roofs of this side is drawn', looks > 15000 && wrong.length === 0,
    `${eyes.length} places, ${looks} looks${wrong.length ? `; ${wrong.length} wrong, first: ${wrong[0]}` : ''}`);
});

// ---- the making of it ----
section(() => {
  // Every picture and texture named here exists, and a picture that fits one surface is
  // never repeated across one: the page refuses both, and no test but this sees it.
  const TILED = ['slab', 'ashlar', 'brick', 'basket', 'cobble', 'plank', 'roof', 'skyline', 'flat', 'timber', 'tile', 'plaster', 'rafters', 'panel', 'books', 'carpet', 'awning', 'grass', 'earth', 'ashlarHoles', 'stores'];
  const FITTED = ['timberWindow', 'timberBrace', 'timberDoor', 'timberPlain', 'gothicWindow', 'gothicDoor', 'niche', 'gateArch', 'glassRed', 'rose', 'furnace', 'lampGlass', 'banner', 'wheel', 'debris', 'crate', 'halo', 'blade',
    'stoneBay', 'stoneBayG', 'stoneSlit', 'stoneSlitG', 'stoneShop', 'stoneBricked', 'stoneNiche', 'stoneBlocked', 'loftHatch', 'stoneGate', 'brickBay', 'brickPlain', 'brickArch', 'archStone', 'archBrick', 'glowLancets', 'glowPanes',
    'reredos', 'altarCloth', 'tapestry', 'tapestryNight', 'organ', 'effigy', 'ledger', 'ossuary', 'fresco',
    'doorLeaf', 'barrelSide', 'barrelTop', 'sack', 'goodsFood', 'goodsWares', 'signBoot', 'signLoaf', 'signFish', 'signKey', 'signBottle', 'laundry', 'deadTree', 'railing', 'headstone', 'headstoneOld', 'toolRack', 'bell', 'ironGate'];
  const wrong = new Set();
  let surfaces = 0;
  for (const chunk of level.chunks) {
    for (const [key, g] of chunk.groups) {
      const fitted = FITTED.includes(key);
      if (!fitted && !TILED.includes(key)) wrong.add(`no texture "${key}"`);
      for (let i = 0; i < g.idx.length; i += 3) {
        const v = [g.idx[i], g.idx[i + 1], g.idx[i + 2]];
        const c = [0, 1, 2].map((k) => (g.pos[v[0] * 3 + k] + g.pos[v[1] * 3 + k] + g.pos[v[2] * 3 + k]) / 3);
        if (c[0] < AREA.x0 || c[0] > AREA.x1 || c[2] < AREA.z0 || c[2] > AREA.z1) continue;
        surfaces++;
        if (fitted && v.some((k) => g.uv[k * 2] < -1e-4 || g.uv[k * 2] > 1.0001 || g.uv[k * 2 + 1] < -1e-4 || g.uv[k * 2 + 1] > 1.0001)) wrong.add(`"${key}" repeated near ${c.map(f)}`);
      }
    }
  }
  check('every texture used on the north side exists, and no fitted picture is repeated across a surface', surfaces > 20000 && wrong.size === 0, wrong.size ? [...wrong].slice(0, 4).join('; ') : `${surfaces} triangles`);

  // What was built, counted: solids wholly on this side's ground, and the lamps there.
  const mine = level.brushes.filter((b) => b.min[0] >= AREA.x0 - 0.01 && b.max[0] <= AREA.x1 + 0.01 && b.min[2] >= AREA.z0 - 0.01 && b.max[2] <= AREA.z1 + 0.01
    && !(b.min[0] >= -19.01 && b.max[0] <= -6.99) && !(b.min[0] >= 76.79 && b.max[0] <= 80.81));
  const lamps = level.lamps.filter((l) => l.x > AREA.x0 && l.x < AREA.x1 && l.z > AREA.z0 && l.z < AREA.z1);
  check('the north side is built within its budget: about 1,400 solids and 16 lamps, the two by the castle way among them', mine.length > 600 && mine.length <= 1400 && lamps.length <= 16, `${mine.length} solids, ${lamps.length} lamps`);
  check('none of it is still blocked out', mine.every((b) => !b.rough), `${mine.filter((b) => b.rough).length} rough`);
  // A thing whose top is a millimetre over the height that is vaulted (1.4 m above the
  // feet) is lifted onto with no clearance, and the step after that stops the game. The
  // random play above found one here, a stack of timber 1.401 m high; none is left.
  const flat = mine.filter((b) => b.planes.some((pl) => pl.ny > 0.999));
  const hair = flat.filter((a) => (a.max[1] > 1.4004 && a.max[1] < 1.4016) || flat.some((b) => a.max[1] - b.max[1] > 1.4004 && a.max[1] - b.max[1] < 1.4016
    && Math.max(a.min[0] - b.max[0], b.min[0] - a.max[0]) < 0.7 && Math.max(a.min[2] - b.max[2], b.min[2] - a.max[2]) < 0.7));
  check('nothing stands a hair over the height that is vaulted above the floor beside it', hair.length === 0, hair.slice(0, 2).map((b) => `${b.min.map(f)}..${b.max.map(f)}`).join(' | '));
  const high = mine.filter((b) => !b.unseen && b.max[1] > 22.001 && b.min[2] < AREA.z0 + 8);
  const spire = (b) => b.min[0] >= TOWER.x0 - 0.4 && b.max[0] <= TOWER.x1 + 0.4;
  check('nothing within 8 m of the town wall stands higher than 22 m to stand on', high.length === 0 && mine.filter((b) => b.max[1] > 22.001 && !spire(b)).length === 0,
    high.slice(0, 2).map((b) => `${b.min.map(f)}..${b.max.map(f)}`).join(' | '));
});

finish();
