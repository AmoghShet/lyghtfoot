// Headless movement tests: `node test/movement.test.js`. Each case builds a tiny world,
// drives the controller with scripted input at the real tick rate and checks the outcome.
import { createBrush, boxPlanes, gablePlanes } from '../src/brush.js';
import { CollisionWorld, newTrace, SKIN } from '../src/collision.js';
import { PlayerController } from '../src/movement.js';
import { TUNING as T } from '../src/tuning.js';

const box = (min, max) => createBrush(boxPlanes(min, max));
const FLOOR = box([-200, -1, -200], [200, 0, 200]);
const world = (...brushes) => new CollisionWorld([FLOOR, ...brushes]);
const IDLE = { forward: 0, strafe: 0, jumpPressed: false, crouchHeld: false, yaw: 0 };

// Runs for `seconds`; `script(t, player)` returns the input for that tick.
function run(player, seconds, script, each) {
  const ticks = Math.round(seconds / T.tick);
  for (let i = 0; i < ticks; i++) {
    player.step(T.tick, { ...IDLE, ...script(i * T.tick, player) });
    if (each) each(player, i * T.tick);
  }
}

function spawn(w, x = 0, y = 0, z = 0) {
  const player = new PlayerController(w, { x, y, z });
  run(player, 0.2, () => ({}));
  return player;
}

let failed = 0;
function check(name, ok, detail) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
}
const f = (n) => n.toFixed(2);

// yaw 0 faces -Z, so "forward" runs toward -Z.

{
  const tr = newTrace();
  const w = world(box([2, 0, -1], [3, 2, 1]));
  w.trace(0, 5, 0, 0, 0, 0, 0.3, 0.9, 0.3, tr);
  check('trace stops on the floor', Math.abs(5 - 5 * tr.fraction - 0.9) < 0.01 && tr.ny === 1, `rest ${f(5 - 5 * tr.fraction)}`);
  w.trace(0, 1, 0, 5, 1, 0, 0.3, 0.9, 0.3, tr);
  check('trace stops at a wall', Math.abs(5 * tr.fraction - 1.7) < 0.01 && tr.nx === -1, `x ${f(5 * tr.fraction)}`);
  w.trace(2.5, 1, 0, 2.5, 1, 0, 0.3, 0.9, 0.3, tr);
  check('trace reports starting inside a solid', tr.startSolid);
}

{
  const p = spawn(world());
  run(p, 1, () => ({ forward: 1 }));
  check('run speed settles at groundSpeed', Math.abs(p.speed - T.groundSpeed) < 0.05, `${f(p.speed)} m/s`);
  let stopTime = null;
  run(p, 1, () => ({}), (pl, t) => { if (stopTime === null && pl.speed < 0.05) stopTime = t; });
  check('stops quickly with no input', stopTime !== null && stopTime < 0.5, `${f(stopTime ?? 9)} s`);
}

{
  const p = spawn(world());
  let apex = 0;
  run(p, 1, (t) => ({ jumpPressed: t === 0 }), (pl) => { apex = Math.max(apex, pl.py); });
  check('jump height', Math.abs(apex - (T.jumpSpeed ** 2) / (2 * T.gravity)) < 0.05, `${f(apex)} m`);
}

// Hopping is a timing skill: a slide takes you above run speed, and each landing either
// keeps it (jump pressed just before touching down) or bleeds it (jump pressed late).
function hop(lateBy) {
  const p = spawn(world());
  run(p, 1, () => ({ forward: 1 }));
  run(p, 0.25, () => ({ forward: 1, crouchHeld: true }));
  let landedAt = null, hops = 0, start = 0;
  run(p, 3, (t, pl) => {
    if (pl.state !== 'air') landedAt ??= t; else landedAt = null;
    const early = pl.state === 'air' && pl.vy < 0 && pl.py < 0.35;
    const late = landedAt !== null && Math.abs(t - landedAt - lateBy) < 1e-6;
    return { forward: 1, jumpPressed: hops === 0 && pl.state === 'slide' ? true : lateBy === 0 ? early : late };
  }, (pl) => {
    for (const e of pl.events) if (e.type === 'jump' && hops++ === 0) start = pl.speed;
    pl.events.length = 0;
  });
  return { start, speed: p.speed, hops };
}
{
  const timed = hop(0), late = hop(0.25);
  check('well-timed hops keep the speed a slide gave you', timed.hops > 3 && timed.start > T.groundSpeed + 1.5 && timed.speed > timed.start - 0.2, `${f(timed.start)} -> ${f(timed.speed)} m/s over ${timed.hops} hops`);
  check('late hops lose it', late.speed < T.groundSpeed + 0.5, `${f(late.start)} -> ${f(late.speed)} m/s over ${late.hops} hops`);
}

{
  // One press of crouch is good for one slide. Pressed at any time in the air, it starts
  // a slide on landing, with the slide's boost: this is how hops are chained.
  const landing = (pressAfter) => {
    const p = spawn(world());
    run(p, 1, () => ({ forward: 1 }));
    let t0 = null, down = null, state = '', later = 0;
    run(p, 1.6, (t) => {
      t0 ??= t;
      return { forward: 1, jumpPressed: t === t0, crouchHeld: t - t0 >= pressAfter };
    }, (pl, t) => {
      if (down === null && t - t0 > 0.2 && pl.state !== 'air') { down = t; state = pl.state; }
      if (down !== null && Math.abs(t - down - 0.3) < T.tick / 2) later = pl.speed;
    });
    return { state, later };
  };
  const early = landing(0.05), late = landing(0.72);
  check('crouch pressed early in a jump starts a slide on landing, with its boost', early.state === 'slide' && early.later > T.groundSpeed + 1.5, `landed in ${early.state}, ${f(early.later)} m/s a moment later`);
  check('so does crouch pressed just before landing', late.state === 'slide' && late.later > T.groundSpeed + 1.5, `landed in ${late.state}, ${f(late.later)} m/s a moment later`);

  // Pressed in the air, slide also pulls down at once, so the landing comes sooner than
  // the jump alone would bring it. One pull per time off the ground, however often pressed.
  const flight = (pressAt, again) => {
    const p = spawn(world());
    run(p, 1, () => ({ forward: 1 }));
    let t0 = null, down = null;
    run(p, 1.4, (t) => {
      t0 ??= t;
      const air = t - t0;
      return { forward: 1, jumpPressed: air === 0, crouchHeld: pressAt !== null && air >= pressAt && !(again && Math.abs(air - pressAt - 0.1) < 0.03) };
    }, (pl, t) => { if (down === null && t - t0 > 0.2 && pl.state !== 'air') down = t - t0; });
    return down;
  };
  const plain = flight(null), dive = flight(0.41), twice = flight(0.41, true);
  check('slide pressed at the top of a jump brings the landing forward by about a fifth of the jump', dive < plain - 0.14 && dive > plain - 0.24, `${f(plain)} s in the air without, ${f(dive)} s with`);
  check('let go and pressed again in the same jump, it kicks no second time', twice >= dive && twice < dive + 0.03, `${f(twice)} s`);

  // A landing into a slide carries the speed of the fall into the slide, and does so the
  // same however the ground happens to be met: jumping down onto floors a few centimetres
  // lower each time, the slide always begins well above the speed of its boost alone.
  const carried = [0.02, 0.05, 0.08, 0.11, 0.14].map((drop) => {
    const p = spawn(world(box([-2, -1, -4.5], [2, drop, 60])), 0, drop, 8);
    run(p, 1, () => ({ forward: 1 }));
    let t0 = null, best = 0;
    run(p, 1.4, (t) => { t0 ??= t; return { forward: 1, jumpPressed: t === t0, crouchHeld: t - t0 > 0.3 }; }, (pl) => { if (pl.state === 'slide') best = Math.max(best, pl.speed); });
    return best;
  });
  check('a landing into a slide carries the fall into it, however the ground is met', Math.min(...carried) > 14.5 && Math.max(...carried) - Math.min(...carried) < 0.5, carried.map(f).join(', ') + ' m/s');

  // What the slide gets from a fall is what the height gave it. The slide key in the air
  // brings the ground sooner; it does not make the slide faster, whenever it is pressed.
  const hop = (pressAt) => {
    const p = spawn(world());
    run(p, 1, () => ({ forward: 1 }));
    let t0 = null, best = 0;
    run(p, 1.4, (t) => { t0 ??= t; return { forward: 1, jumpPressed: t === t0, crouchHeld: t - t0 >= pressAt }; }, (pl) => { if (pl.state === 'slide') best = Math.max(best, pl.speed); });
    return best;
  };
  const hops = [0.41, 0.55, 0.72].map(hop);
  check('a jump at a run landed into a slide gives 14 to 15 m/s, whenever slide is pressed on the way down', Math.min(...hops) > 14 && Math.max(...hops) < 15 && Math.max(...hops) - Math.min(...hops) < 0.3, hops.map(f).join(', ') + ' m/s');

  const HIGH = 6;
  const drop = (pressAfter) => {
    const p = spawn(world(box([-2, 0, 20], [2, HIGH, 60])), 0, HIGH, 30);
    let off = null, down = null, best = 0;
    run(p, 3.5, (t, pl) => {
      if (off === null && pl.state === 'air') off = t;
      return { forward: 1, crouchHeld: off !== null && t - off >= pressAfter };
    }, (pl, t) => {
      if (off !== null && down === null && pl.state !== 'air') down = t - off;
      if (pl.state === 'slide') best = Math.max(best, pl.speed);
    });
    return { down, best };
  };
  const soon = drop(0.05), last = drop(0.6), given = Math.hypot(T.groundSpeed + T.slideBoost, Math.sqrt(2 * T.gravity * HIGH));
  check('off a 6 m drop the slide key brings the ground sooner', soon.down < last.down - 0.15, `${f(soon.down)} s against ${f(last.down)} s`);
  check('and the slide it lands in is as fast as the height makes it, no faster', Math.abs(soon.best - given) < 0.4 && Math.abs(last.best - given) < 0.4, `${f(soon.best)} and ${f(last.best)} m/s; the height gives ${f(given)}`);

  // The press is spent by jumping out of the slide. Crouch still held from that slide
  // starts no second one: the next landing is taken in a crouch, at a crouch's pace,
  // even with the jump pressed in perfect time.
  const chain = (repress) => {
    const p = spawn(world());
    run(p, 1, () => ({ forward: 1 }));
    let slides = 0, hops = 0, slowest = Infinity;
    run(p, 6, (t, pl) => {
      const rising = pl.state === 'air' && pl.vy > 0, landing = pl.state === 'air' && pl.vy < 0 && pl.py < 0.35;
      return { forward: 1, jumpPressed: pl.state === 'slide' || (!repress && landing), crouchHeld: repress ? !rising : true };
    }, (pl, t) => {
      for (const e of pl.events) { if (e.type === 'slide') slides++; if (e.type === 'jump') hops++; }
      pl.events.length = 0;
      if (t > 3) slowest = Math.min(slowest, pl.speed);
    });
    return { speed: p.speed, slides, hops, slowest };
  };
  const held = chain(false), pressed = chain(true);
  check('holding crouch and jumping at every landing chains nothing: one slide, then a crouch', held.slides === 1 && held.hops > 3 && held.speed < T.slideEnterSpeed, `${held.slides} slide in ${held.hops} hops, ${f(held.speed)} m/s after 6 s`);
  check('letting go and pressing crouch again in each jump chains slides, each faster than the last', pressed.slides > 5 && pressed.slowest > T.groundSpeed + 1.5 && pressed.speed > 24, `${pressed.slides} slides, never under ${f(pressed.slowest)} m/s, ${f(pressed.speed)} m/s after 6 s`);
}

// Building speed by rhythm, on the flat: slide pressed as each jump stops rising, and the
// next jump pressed either just before the landing or some way into the slide. Pressed
// before, the jump takes the whole landing with it. Above the speed of a slide from a run
// a landing counts for more the faster the run, so each hop adds more than the one before
// and a long chain is worth more than a short one. Pressed late, the slide's friction
// takes its share first: the chain still climbs, at about half the pace.
{
  const hopChain = (seconds, late) => {
    const p = spawn(world(box([-4, -1, -3000], [4, 0, 200])));
    run(p, 1, () => ({ forward: 1 }));
    const off = [];
    let pressed = false, slid = 0, first = true;
    run(p, seconds, (t, pl) => {
      const air = pl.state === 'air', falling = air && pl.vy <= 0;
      if (!air) pressed = false;
      slid = pl.state === 'slide' ? slid + 1 : 0;
      let jump = first;
      first = false;
      if (late === null) {
        if (falling && !pressed && pl.py < -pl.vy * 0.05) jump = pressed = true;
      } else if (slid === Math.round(late / T.tick)) jump = true;
      return { forward: 1, jumpPressed: jump, crouchHeld: falling || pl.state === 'slide' };
    }, (pl) => {
      for (const e of pl.events) if (e.type === 'jump') off.push(pl.speed);
      pl.events.length = 0;
    });
    return off;
  };
  const early = hopChain(9, null), late = hopChain(12, 0.15);
  const gains = (c, n) => Array.from({ length: n }, (_, i) => c[i + 2] - c[i + 1]);
  const eg = gains(early, 10), lg = gains(late, 10);
  check('a jump pressed before landing takes the landing with it: under 15 m/s after one hop, 30 after six, 60 after twelve',
    early[1] > 14 && early[1] < 15 && early[3] < 22 && early[6] > 30 && early[6] < 36 && early[12] > 58 && early[12] < 72,
    [1, 3, 6, 12].map((n) => f(early[n])).join(', ') + ' m/s after 1, 3, 6 and 12 hops');
  check('each of those hops adds more than the one before', eg.every((g, i) => i === 0 || g > eg[i - 1]) && eg[9] > eg[0] + 2, eg.map(f).join(', ') + ' m/s');
  check('a jump 0.15 s into each slide pays for the wait: about half as much a hop, and what it adds does not shrink',
    lg.every((g, i) => g > 1.2 && g < 0.65 * eg[i]) && lg[9] > lg[0],
    lg.map(f).join(', ') + ' m/s a hop; ' + f(late[11]) + ' m/s after 11 hops');
}

{
  // One flat wall cannot be scaled. Run at it, jump, and mash jump while looking at it
  // from any angle: the run up the wall happens once and the wall can be kicked off
  // once, so the most that is gained over the run-up alone is one kick.
  const w = world(box([-100, 0, -30], [100, 200, -10]));
  const highest = (first, then, every) => {
    const p = spawn(w);
    let top = 0;
    run(p, 9, (t) => ({ forward: 1, yaw: t < 1 ? 0 : t < 1.5 ? first : then, jumpPressed: Math.abs(t - 1) < 1e-9 || (t > 1.3 && Math.round(t / T.tick) % every === 0) }), (pl) => { top = Math.max(top, pl.py); });
    return top;
  };
  const plain = highest(0, 0, 1e9);
  let worst = 0, how = '';
  for (const every of [2, 5, 8, 17]) {
    for (let a = 0; a <= 64; a += 8) {
      for (let b = 0; b <= 64; b += 8) {
        const top = highest((a * Math.PI) / 180, (b * Math.PI) / 180, every);
        if (top > worst) { worst = top; how = `jump every ${every} ticks, looking ${a} then ${b} degrees off square`; }
      }
    }
  }
  check('mashing jump at one flat wall, from any angle, gains no more than one kick over a run-up', plain > 3 && worst < plain + 1.5, `${f(plain)} m by the run-up alone, ${f(worst)} m at most (${how})`);
}

{
  // Holding the jump key does nothing by itself: one press, one jump.
  const p = spawn(world());
  let jumps = 0;
  run(p, 3, (t) => ({ forward: 1, jumpPressed: t === 0 }), (pl) => { for (const e of pl.events) if (e.type === 'jump') jumps++; pl.events.length = 0; });
  check('one press gives one jump', jumps === 1, `${jumps} jumps in 3 s`);
}

{
  const p = spawn(world());
  run(p, 1, () => ({ forward: 1 }));
  let peak = 0;
  run(p, 0.3, () => ({ forward: 1, crouchHeld: true }), (pl) => { peak = Math.max(peak, pl.speed); });
  check('slide boosts on entry', p.state === 'slide' && peak > T.groundSpeed + 3, `peak ${f(peak)} m/s`);
  const z0 = p.pz;
  run(p, 4, () => ({ crouchHeld: true }));
  check('slide decays into a crouch', p.state === 'ground' && p.crouched && p.speed < T.slideMinSpeed, `slid ${f(z0 - p.pz)} m`);
  run(p, 0.2, () => ({}));
  check('stands up after a slide', !p.crouched);
}

{
  const roof = createBrush(gablePlanes({ x0: -10, x1: 10, z0: -40, z1: 0, y0: 0, ridge: 14, axis: 'x' }));
  const p = spawn(world(roof), 0, 14.2, -20.5);
  const along = (pl) => Math.hypot(pl.vx, pl.vy, pl.vz);
  run(p, 0.8, () => ({ forward: 1 }));
  check('running downhill holds run speed along the slope', Math.abs(along(p) - T.groundSpeed) < 0.1 && p.state === 'ground', `${f(along(p))} m/s along, ${f(p.speed)} across the ground`);
  let peak = 0;
  run(p, 1, () => ({ crouchHeld: true }), (pl) => { peak = Math.max(peak, along(pl)); });
  check('sliding downhill gains speed', peak > T.slideBoostCap + 2, `9.00 -> peak ${f(peak)} m/s`);
}

{
  const p = spawn(world(box([-5, 0, -10.1], [5, 3, -10])));
  p.vz = -80;
  p.state = 'air';
  p.py = 1;
  run(p, 0.5, () => ({}));
  check('no tunnelling through a thin wall at 80 m/s', p.pz > -10, `z ${f(p.pz)}`);
}

{
  const p = spawn(world(box([-5, 0, -20], [5, 0.3, -5])));
  run(p, 1.5, () => ({ forward: 1 }));
  check('steps up a 0.3 m kerb without jumping', Math.abs(p.py - 0.3) < 0.02 && p.pz < -8, `y ${f(p.py)}`);
}

{
  const p = spawn(world(box([-5, 0, -20], [5, 1, -5])));
  run(p, 1.5, () => ({ forward: 1 }));
  check('vaults a 1 m block by running into it', Math.abs(p.py - 1) < 0.02 && p.pz < -6, `y ${f(p.py)} z ${f(p.pz)}`);
}

{
  // A vault lifts the feet 1.4 m. A top that would then be closer under them than the
  // skin is out of its reach: the runner stops at the face, and a jump takes it. (Two
  // courses, the upper set back a hand's width, as a stack of timber is.)
  const top = T.vaultMax + SKIN / 2;
  const p = spawn(world(box([-5, 0, -20], [5, 1, -5]), box([-5, 1, -20], [5, top, -5.1])));
  run(p, 1.5, () => ({ forward: 1 }));
  const stopped = p.py < 0.02 && p.pz > -5;
  run(p, 1.5, (t) => ({ forward: 1, jumpPressed: t < 0.01 }));
  check("a top within a skin of a vault's reach stops a runner, and a jump takes it", stopped && Math.abs(p.py - top) < 0.02 && p.pz < -5.3, `y ${f(p.py)} z ${f(p.pz)}`);
}

{
  // Standing up beside a sharp eave. Under a slope that leans out over the crouched
  // body, a sweep upward finds room where the whole standing hull does not; standing up
  // there once put the runner inside the solid. They stay down until clear of it. (A
  // spire on a diamond plan, its eave 1.56 m up; the runner half a metre outside it.)
  const lean = Math.atan2(0.4794, 0.8776), eave = 1.56, R = 4, k = Math.SQRT1_2, c = Math.cos(lean), sl = Math.sin(lean);
  const spire = createBrush([{ n: [0, -1, 0], d: -eave }, { n: [0, 1, 0], d: 8 },
    ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sz]) => ({ n: [sx * k * c, sl, sz * k * c], d: c * R + sl * eave }))]);
  const p = spawn(world(spire), 6, 0, 6);
  let threw = '';
  try {
    run(p, 3, (t, pl) => ({ yaw: Math.PI / 4, forward: pl.px > 3.5 ? 1 : 0, crouchHeld: true }));
    run(p, 0.5, () => ({}));
  } catch (e) { threw = e.message; }
  // (Their hull's near corner is past 3.13 m: outside the spire's foot.)
  const down = !threw && p.crouched && p.px > 3.13 && p.px < 3.6;
  if (!threw) run(p, 1, () => ({ yaw: -3 * Math.PI / 4, forward: 1 }));
  check('beside a sharp eave a crouched runner stays down, and stands once clear of it', down && !p.crouched && p.px > 5, threw || `crouched ${p.crouched}, x ${f(p.px)}`);
}

const jumpHeight = (T.jumpSpeed ** 2) / (2 * T.gravity);
const runUp = (speed) => Math.min(T.climbGainMax, T.climbGain + T.climbGainPerSpeed * speed);

{
  // Pressed against a wall, no run-up: jump with forward held still runs up it.
  const p = spawn(world(box([-5, 0, -20], [5, 30, -1.5])), 0, 0, -1.19);
  let peak = 0, climbed = false;
  run(p, 1.5, (t) => ({ forward: 1, jumpPressed: t === 0 }), (pl) => { peak = Math.max(peak, pl.py); climbed ||= pl.state === 'climb'; });
  check('run-up works from a standstill against the wall', climbed && Math.abs(peak - (jumpHeight + runUp(0))) < 0.15, `peak ${f(peak)} m`);
}

for (const [speed, start] of [[0, -1.19], [T.groundSpeed, 12.5]]) {
  const reach = jumpHeight + runUp(speed) + T.mantleReach;
  for (const [height, expected] of [[reach - 0.4, true], [reach + 0.4, false]]) {
    const p = spawn(world(box([-5, 0, -40], [5, height, -1.5])), 0, 0, start);
    const jumpAt = speed ? 1.25 : 0;
    run(p, 4, (t) => ({ forward: 1, jumpPressed: Math.abs(t - jumpAt) < 1e-6 }));
    const on = Math.abs(p.py - height) < 0.02;
    check(`${speed ? 'running' : 'standing'} jump ${expected ? 'reaches' : 'cannot reach'} a ${f(height)} m ledge`, on === expected, `y ${f(p.py)}`);
  }
}

{
  // Long wall on the +X side. Run along it, jump, drift in.
  const p = spawn(world(box([1, 0, -80], [2, 12, 20])), 0.3, 0, 0);
  run(p, 1, () => ({ forward: 1 }));
  let time = 0, startZ = null, startY = 0, endZ = 0, endY = 0, entered = false;
  run(p, 3, (t) => ({ forward: 1, strafe: 1, jumpPressed: t === 0 }), (pl) => {
    if (pl.state !== 'wallrun') return;
    if (!entered) {
      entered = true;
      startZ = pl.pz;
      startY = pl.py;
    }
    time += T.tick;
    endZ = pl.pz;
    endY = pl.py;
  });
  check('wall run engages', entered);
  check('wall run lasts wallRunTime', Math.abs(time - T.wallRunTime) < 0.05, `${f(time)} s`);
  check('wall run covers ground', startZ - endZ > 15, `${f(startZ - endZ)} m, height change ${f(endY - startY)} m`);
}

{
  const p = spawn(world(box([1, 0, -80], [2, 12, 20])), 0.3, 0, 0);
  run(p, 1, () => ({ forward: 1 }));
  let jumped = false, before = 0, away = 0, after = 0;
  run(p, 1.2, (t, pl) => {
    const press = t === 0 || (!jumped && pl.state === 'wallrun' && pl.wallTime > 0.6);
    if (press && t > 0) {
      jumped = true;
      before = pl.wallSpeed;
    }
    return { forward: 1, strafe: jumped ? 0 : 1, jumpPressed: press };
  }, (pl) => {
    if (pl.events.some((e) => e.type === 'walljump')) {
      away = -pl.vx;
      after = pl.speed;
    }
    pl.events.length = 0;
  });
  check('jumping off a wall run pushes away and adds speed', away > 5 && after > before, `${f(before)} -> ${f(after)} m/s, ${f(away)} m/s off the wall`);
}

{
  // Looking down a 4 m corridor with forward held: wall run, jump across, wall run, jump...
  const p = spawn(world(box([-4, 0, -400], [-2, 60, 40]), box([2, 0, -400], [4, 60, 40])), -1.4, 0, 0);
  run(p, 1, () => ({ forward: 1 }));
  let changes = 0, side = 0, since = 0, landed = false, startY = null;
  run(p, 6, (t, pl) => {
    since = pl.state === 'wallrun' ? since + T.tick : 0;
    return { forward: 1, jumpPressed: t === 0 || Math.abs(since - 0.3) < 1e-6 };
  }, (pl) => {
    if (pl.state === 'wallrun' && Math.sign(pl.px) !== side) {
      if (side !== 0) changes++;
      side = Math.sign(pl.px);
      startY ??= pl.py;
    }
    if (side !== 0 && pl.state === 'ground') landed = true;
    pl.events.length = 0;
  });
  check('wall run chains side to side down a corridor', changes >= 8 && !landed && p.py > startY + 3, `${changes} wall changes, rose ${f(p.py - startY)} m`);
}

{
  // About 54 degrees: steep, but ground. Legs alone hold only a crawl up it; speed carried
  // in takes you part of the way before gravity has worn it down.
  const roof = createBrush(gablePlanes({ x0: -10, x1: 10, z0: -20, z1: 0, y0: 0, ridge: 14, axis: 'x' }));
  const sine = 14 / Math.hypot(14, 10);
  const hold = T.groundSpeed * (1 - Math.pow(sine / Math.sqrt(1 - T.walkableY ** 2), T.slopeFalloff));
  const along = (pl) => Math.hypot(pl.vx, pl.vy, pl.vz);

  const walker = spawn(world(roof), 0, 0, 0.35);
  const states = new Set();
  run(walker, 3, () => ({ forward: 1 }), (pl) => states.add(pl.state));
  check('a steep roof is ground, held at a crawl by legs alone', states.size === 1 && Math.abs(along(walker) - hold) < 0.1, `${f(along(walker))} m/s along it (flat: ${f(T.groundSpeed)}), states ${[...states].join('/')}`);

  const runner = spawn(world(roof), 0, 0, 8);
  run(runner, 0.9, () => ({ forward: 1 }));
  const entry = along(runner);
  let carried = 0;
  run(runner, 1.2, () => ({ forward: 1 }), (pl) => { if (along(pl) > hold + 0.5) carried = pl.py; });
  check('speed carried onto a steep roof is worn down by gravity, not lost at once', entry > 8.5 && carried > 1.5, `arrived at ${f(entry)} m/s, still above a crawl ${f(carried)} m up`);
}

{
  // About 70 degrees: a wall that leans back. On foot you stop at it; jump at it and you run up it.
  const lean = createBrush(gablePlanes({ x0: -10, x1: 10, z0: -20, z1: 0, y0: 0, ridge: 28, axis: 'x' }));
  const p = spawn(world(lean), 0, 0, 1.5);
  const states = new Set();
  let lift = 0;
  run(p, 1.5, () => ({ forward: 1 }), (pl) => { states.add(pl.state); lift = Math.max(lift, pl.py); });
  check('pushing into the foot of a leaning wall does not hop or jitter', states.size === 1 && states.has('ground') && lift < 0.01, `states ${[...states].join('/')}, max lift ${lift.toFixed(3)} m`);
  let peak = 0, climbed = false;
  run(p, 1.5, (t) => ({ forward: 1, jumpPressed: t === 0 }), (pl) => { peak = Math.max(peak, pl.py); climbed ||= pl.state === 'climb'; });
  check('a leaning wall can be run up like an upright one', climbed && peak > jumpHeight + T.climbGain - 0.2, `peak ${f(peak)} m`);
}

// Two facing walls 4 m apart, like the alley.
const shaft = () => world(box([-4, 0, -40], [-2, 80, 40]), box([2, 0, -40], [4, 80, 40]));
const againstLeft = -2 + T.hullHalf + 0.01;

{
  // Looking down the gap with no movement keys: jump beside one wall, then tap jump at
  // each wall in turn. Every kick leaves the wall it touches, whatever the view.
  const p = spawn(shaft(), againstLeft, 0, 0);
  let kicks = 0, landedAgain = false, last = 0;
  run(p, 8, (t, pl) => {
    const side = pl.px < -2 + T.hullHalf + 0.3 ? -1 : pl.px > 2 - T.hullHalf - 0.3 ? 1 : 0;
    const tap = t === 0 || (pl.state === 'air' && side !== 0 && side !== last);
    if (tap && t > 0) last = side;
    return { jumpPressed: tap };
  }, (pl) => {
    for (const e of pl.events) if (e.type === 'walljump') kicks++;
    if (kicks > 0 && pl.state === 'ground') landedAgain = true;
    pl.events.length = 0;
  });
  check('wall kicks climb between facing walls without touching the view', p.py > 15 && !landedAgain, `${f(p.py)} m after ${kicks} kicks`);
}

{
  // Facing one wall the whole time with forward held: jump at it, then keep tapping jump.
  // Each tap waits for the next wall, in front or behind, and kicks off it.
  const p = spawn(shaft(), 0, 0, 0);
  const yawRight = -Math.PI / 2;
  let firstAway = null, kicks = 0, landedAgain = false, sinceKick = 99, wasOnWall = false;
  run(p, 8, (t, pl) => {
    sinceKick += T.tick;
    const start = kicks === 0 && pl.state === 'ground' && pl.px > 0.9;
    const offRunUp = pl.state === 'climb' && pl.climbTime > 0.15;
    const midFlight = kicks > 0 && Math.abs(sinceKick - 0.15) < 1e-6;
    return { yaw: yawRight, forward: 1, jumpPressed: start || offRunUp || midFlight };
  }, (pl) => {
    if (pl.events.some((e) => e.type === 'walljump')) {
      if (kicks === 0) firstAway = -pl.vx;
      kicks++;
      sinceKick = 0;
    }
    if (kicks > 0 && pl.state === 'ground') landedAgain = true;
    pl.events.length = 0;
  });
  check('jumping off a wall you face kicks you away from it, forward held or not', firstAway > 6, `${f(firstAway ?? 0)} m/s away`);
  check('tapping jump climbs between facing walls without turning round', p.py > 15 && !landedAgain, `${f(p.py)} m after ${kicks} kicks`);
}

{
  // One wall only: it cannot be jumped from twice without touching the ground between.
  const p = spawn(world(box([2, 0, -10], [3, 60, 10])), 1.6, 0, 0);
  let streak = 0, worst = 0, peak = 0;
  run(p, 6, (t) => ({ yaw: -Math.PI / 2, forward: 1, jumpPressed: Math.round(t / T.tick) % 6 === 0 }), (pl) => {
    for (const e of pl.events) {
      if (e.type === 'walljump') worst = Math.max(worst, ++streak);
      if (e.type === 'land') streak = 0;
    }
    pl.events.length = 0;
    peak = Math.max(peak, pl.py);
  });
  check('one wall cannot be jumped from twice without landing', worst === 1 && peak < 7, `longest streak ${worst}, peak ${f(peak)} m`);
}

{
  // A ledge come up short of. A slide hop at `speed` is taken at a ledge `H` high whose
  // face is square to the run, from `d` short of it, heading and looking `yaw` off square.
  // `press` is a jump pressed that long after take-off, as a hopper presses for the
  // landing they expect. `push` is forward, held or not, in the air.
  const FACE = -40;
  const hopAt = ({ H, d, speed = 12, yaw = 0, press = null, push = 1, slide = true }) => {
    const p = new PlayerController(world(box([-100, 0, FACE - 60], [100, H, FACE])), { x: 0, y: 0, z: FACE + 0.3 + d + speed * 0.6 * Math.cos(yaw) });
    const out = { kicked: false, pulled: false, pulledFrom: null, hopOff: false, topAt: null };
    let off = null, pressed = false, shift = false;
    for (let i = 0; i < 1200 && (off === null || i * T.tick - off < 1.2); i++) {
      const t = i * T.tick, gap = p.pz - 0.3 - FACE;
      if (off === null && p.state === 'ground') {
        const s = Math.hypot(p.vx, p.vz) || 1;
        p.vx *= speed / s;
        p.vz *= speed / s;
      }
      const jump = off === null && gap <= d;
      if (jump) off = t;
      if (slide && off !== null && p.vy < 0.5) shift = true;
      const again = off !== null && !pressed && press !== null && t - off >= press;
      if (again) pressed = true;
      p.step(T.tick, { ...IDLE, forward: off === null ? 1 : push, yaw, jumpPressed: jump || again, crouchHeld: shift });
      for (const e of p.events) {
        if (e.type === 'walljump') out.kicked = true;
        if (e.type === 'mantle') {
          out.pulled = true;
          out.pulledFrom = gap;
        }
        if (e.type === 'jump' && t - off > 0.05 && Math.abs(p.py - H) < 0.25) out.hopOff = true;
      }
      p.events.length = 0;
      if (off !== null && out.topAt === null && Math.abs(p.py - H) < 0.02 && p.pz < FACE + 0.31 && (p.state === 'ground' || p.state === 'slide')) out.topAt = t - off;
    }
    return out;
  };

  // Each of these take-offs meets the face with the feet a little below the top.
  const SHORT = [[0.75, 8.5], [1.0, 8.0], [1.25, 7.5], [1.5, 6.5], [1.5, 7.0], [1.5, 7.5]];
  let caught = 0, tries = 0;
  for (const [H, d] of SHORT) {
    for (const press of [0.5, 0.55, 0.62]) {
      tries++;
      const r = hopAt({ H, d, press });
      if (!r.kicked && r.pulled && r.hopOff) caught++;
    }
  }
  check('head on, a ledge come up short of is caught, and the jump pressed for the landing is made from its top', caught === tries, `${caught} of ${tries}`);

  const plain = hopAt({ H: 1.5, d: 7 });
  check('caught from further out than a wall can be kicked from, with no wait at the face', plain.pulled && plain.pulledFrom > T.wallReach && plain.topAt < 0.7,
    `from ${f(plain.pulledFrom ?? -1)} m, on top ${f(plain.topAt ?? 9)} s after take-off`);

  // From the side nothing is caught early: the press kicks off the face, and a pull-up
  // only starts at arm's length.
  const side = [0.35, 0.52].map((yaw) => hopAt({ H: 1.5, d: 6, yaw, press: 0.6 }));
  const sidePull = [0.35, 0.52].map((yaw) => hopAt({ H: 1.5, d: 6, yaw }));
  check('20 and 30 degrees off square, the waiting press kicks off the face as before', side.every((r) => r.kicked && !r.pulled));
  check('and with no press the pull-up starts at arm\'s length, as before', sidePull.every((r) => !r.pulled || r.pulledFrom <= T.mantleGrab + 0.01),
    sidePull.map((r) => (r.pulled ? f(r.pulledFrom) : 'none')).join(', '));

  check('head on at a wall whose top is out of reach, the press kicks', hopAt({ H: 6, d: 4, press: 0.25 }).kicked);
  check('head on at a low wall but not pushing at it, the press kicks', hopAt({ H: 1.5, d: 7, press: 0.6, push: 0 }).kicked);

  const clear = [[1.25, 5], [0.75, 6]].map(([H, d]) => hopAt({ H, d }));
  check('a hop that clears the ledge is left to land on it', clear.every((r) => !r.pulled && r.topAt !== null));
  const before = [7.9, 8.1, 8.3, 8.5].map((d) => hopAt({ H: 0.3, d, speed: 9, slide: false }));
  check('a fall that lands in front of a step is left to land', before.every((r) => !r.pulled && r.topAt !== null));
}

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
