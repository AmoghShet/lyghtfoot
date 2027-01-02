import { TUNING as T } from './tuning.js';
import { newTrace, SKIN } from './collision.js';

const OVERBOUNCE = 1.001;
const WALL_SINE = Math.sqrt(1 - T.walkableY * T.walkableY); // incline at which ground becomes wall
const PROBE_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, 0.7071], [-0.7071, -0.7071]];

const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (t) => t * t * (3 - 2 * t);

function clip(v, n) {
  let back = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
  back = back < 0 ? back * OVERBOUNCE : back / OVERBOUNCE;
  return [v[0] - n[0] * back, v[1] - n[1] * back, v[2] - n[2] * back];
}

const sameWall = (a, b) => a.nx * b.nx + a.nz * b.nz > 0.95 && Math.abs(a.d - b.d) < 0.15;

// The player as physics: a feet position, a velocity and a state, advanced one fixed tick
// at a time. No rendering or input devices here. States: ground, slide, air, wallrun,
// climb, mantle.
export class PlayerController {
  constructor(world, spawn) {
    this.world = world;
    this.tr = newTrace();
    this.probe = newTrace();
    this.planes = [];
    this.contacts = [];
    this.events = [];
    this.reset(spawn);
  }

  reset(spawn) {
    this.px = spawn.x;
    this.py = spawn.y + 2 * SKIN; // resting hulls sit a skin above the surface they stand on
    this.pz = spawn.z;
    this.vx = this.vy = this.vz = 0;
    this.state = 'air';
    this.crouched = false;
    this.grounded = false;
    this.gnx = 0;
    this.gny = 1;
    this.gnz = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.airLock = 0;
    this.slideBoostTimer = 0;
    this.slideArmed = false;   // a press of crouch that has not yet been spent on a slide
    this.dived = false;        // that press has already pulled this jump down
    this.top = 0;              // the height a plain fall would have had to start from, since that press
    this.fall = 0;             // downward speed in the air, before the ground can take it away
    this.crouchWasHeld = false;
    this.kickLock = 0;
    this.wall = null;      // wall being run on or climbed: { nx, nz, d }
    this.wallSpeed = 0;
    this.wallDirX = 0;
    this.wallDirZ = 0;
    this.wallTime = 0;
    this.wallCoyote = 0;
    this.runWall = null;   // last wall run on, and last wall jumped from: each can be used
    this.kickWall = null;  // again only after touching the ground or another wall
    this.climbUsed = false;
    this.climbTime = 0;
    this.climbTop = 0;
    this.bank = 0;         // best speed since last standing on the ground; a pull-up hands it back
    this.mantle = null;
    this.leanWall = null;  // leaning wall touched in the air: pushing into it must not ride up it
    this.kickBuffer = 0;   // a jump pressed in the air waits this long for a wall to kick off
    this.wx = this.wz = 0;
    this.hasWish = false;
    this.fx = 0;
    this.fz = -1;
    if (this.sweep(0, 0, 0).startSolid) throw new Error('Spawn point is inside solid geometry');
  }

  get halfY() {
    return (this.crouched ? T.crouchHeight : T.standHeight) / 2;
  }

  get speed() {
    return Math.hypot(this.vx, this.vz);
  }

  // Sweeps the hull from where it stands by (dx, dy, dz).
  sweep(dx, dy, dz, out = this.tr) {
    const h = this.halfY, cy = this.py + h;
    return this.world.trace(this.px, cy, this.pz, this.px + dx, cy + dy, this.pz + dz, T.hullHalf, h, T.hullHalf, out);
  }

  step(dt, input) {
    this.coyote = Math.max(0, this.coyote - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.airLock = Math.max(0, this.airLock - dt);
    this.slideBoostTimer = Math.max(0, this.slideBoostTimer - dt);
    // One press of crouch is good for one slide. Pressed on the ground at speed it starts
    // one there; pressed at any time in the air it starts one on landing. The press is
    // spent by jumping out of that slide (see stepSlide), and lost by letting go.
    if (this.state !== 'air') this.dived = false;
    if (input.crouchHeld && !this.crouchWasHeld) {
      this.slideArmed = true;
      // Pressed in the air it also starts the way down at once.
      if (this.state === 'air' && !this.dived) {
        this.top = this.py + (this.vy < 0 ? this.vy * this.vy / (2 * T.gravity) : 0);
        this.vy -= T.slideDive;
        this.dived = true;
      }
    } else if (!input.crouchHeld) {
      this.slideArmed = false;
    }
    this.crouchWasHeld = input.crouchHeld;
    this.kickLock = Math.max(0, this.kickLock - dt);
    this.jumpBuffer = input.jumpPressed ? T.jumpBuffer : Math.max(0, this.jumpBuffer - dt);
    this.kickBuffer = input.jumpPressed && this.state === 'air' ? T.wallKickBuffer : Math.max(0, this.kickBuffer - dt);
    const standing = this.state === 'ground' || this.state === 'slide';
    this.bank = standing ? this.speed : Math.max(this.bank, this.speed);

    const sin = Math.sin(input.yaw), cos = Math.cos(input.yaw);
    this.fx = -sin;
    this.fz = -cos;
    if (this.state !== 'air') this.leanWall = null;
    this.setWish(-sin * input.forward + cos * input.strafe, -cos * input.forward - sin * input.strafe);

    if (this.state === 'mantle') return this.stepMantle(dt, input);
    this.updateCrouch(input);
    if (this.state === 'ground') return this.stepGround(dt, input);
    if (this.state === 'slide') return this.stepSlide(dt, input);
    if (this.state === 'wallrun') return this.stepWallRun(dt, input);
    if (this.state === 'climb') return this.stepClimb(dt, input);
    return this.stepAir(dt, input);
  }

  // The direction the player is pushing, minus any part pointing back into a wall just
  // jumped from (so holding forward cannot cancel the jump) or into a leaning wall being
  // touched in the air (which would otherwise ride the player up it).
  setWish(wx, wz) {
    for (const surface of [this.kickLock > 0 ? this.kickWall : null, this.leanWall]) {
      if (!surface) continue;
      const into = wx * surface.nx + wz * surface.nz;
      if (into < 0) {
        wx -= surface.nx * into;
        wz -= surface.nz * into;
      }
    }
    const wl = Math.hypot(wx, wz);
    this.hasWish = wl > 0.1;
    this.wx = this.hasWish ? wx / wl : 0;
    this.wz = this.hasWish ? wz / wl : 0;
  }

  updateCrouch(input) {
    if (input.crouchHeld) {
      this.crouched = true;
    } else if (this.crouched && this.sweep(0, T.standHeight - T.crouchHeight, 0).fraction === 1 && this.fits(T.standHeight / 2)) {
      this.crouched = false;
    }
  }

  // Whether a hull of this half-height, feet where they are, is clear of everything. A
  // sweep upward is not enough to stand by: beside a sharp eave the crouched hull can
  // rise past each face in turn while the whole standing hull is inside both at once.
  fits(halfY) {
    const cy = this.py + halfY;
    return !this.world.trace(this.px, cy, this.pz, this.px, cy, this.pz, T.hullHalf, halfY, T.hullHalf, this.probe).startSolid;
  }

  // ---- ground ----
  // On the ground, velocity lies in the ground plane and its length is the running speed.
  // Uphill, legs can hold less of it the steeper the incline, down to nothing as the
  // ground approaches a wall. Speed carried uphill beyond that is not scrubbed by grip:
  // gravity along the slope wears it down, the same thing that ends a run up a wall.

  stepGround(dt, input) {
    if (this.jumpBuffer > 0) {
      this.jump();
      return this.stepAir(dt, input);
    }
    if (this.slideArmed && this.speed >= T.slideEnterSpeed) {
      this.enterSlide();
      return this.stepSlide(dt, input);
    }
    const drive = this.crouched ? T.crouchSpeed : T.groundSpeed;
    this.alignToGround();
    this.groundFriction(drive, dt);
    this.groundAccelerate(drive, dt);
    this.stepSlideMove(dt);
    if (input.forward > T.stickHold && this.tryMantle(T.vaultMax)) return;
    this.leaveGroundIfAirborne();
  }

  stepSlide(dt, input) {
    if (this.jumpBuffer > 0) {
      this.slideArmed = false;
      this.jump();
      return this.stepAir(dt, input);
    }
    if (!input.crouchHeld || this.speed < T.slideMinSpeed) {
      this.state = 'ground';
      return this.stepGround(dt, input);
    }
    this.alignToGround();
    const keep = Math.max(0, 1 - T.slideFriction * dt);
    this.vx *= keep;
    this.vy *= keep;
    this.vz *= keep;
    // Gravity along the slope: downhill slides speed up, uphill ones die.
    this.vx += T.gravity * this.gny * this.gnx * dt;
    this.vy -= T.gravity * (1 - this.gny * this.gny) * dt;
    this.vz += T.gravity * this.gny * this.gnz * dt;
    this.airAccelerate(dt);
    this.airSteer(dt);
    this.alignToGround();
    this.stepSlideMove(dt);
    this.leaveGroundIfAirborne();
  }

  enterSlide() {
    this.state = 'slide';
    this.crouched = true;
    if (this.slideBoostTimer === 0) {
      const s = this.speed;
      const boost = Math.max(s, Math.min(s + T.slideBoost, T.slideBoostCap)) / s;
      this.vx *= boost;
      this.vy *= boost;
      this.vz *= boost;
      this.slideBoostTimer = T.slideBoostCooldown;
    }
    this.events.push({ type: 'slide' });
  }

  leaveGroundIfAirborne() {
    this.checkGround();
    if (!this.grounded) {
      this.state = 'air';
      this.coyote = T.coyote;
    }
  }

  // Turns the velocity into the ground plane without changing how fast it is.
  alignToGround() {
    const s = Math.hypot(this.vx, this.vy, this.vz);
    const into = this.vx * this.gnx + this.vy * this.gny + this.vz * this.gnz;
    const x = this.vx - this.gnx * into, y = this.vy - this.gny * into, z = this.vz - this.gnz * into;
    const l = Math.hypot(x, y, z);
    const k = l > 1e-6 ? s / l : 0;
    this.vx = x * k;
    this.vy = y * k;
    this.vz = z * k;
  }

  // Share of running speed that legs can hold on an incline. `climb` is the sine of the
  // incline along the direction of travel: 0 on the flat or downhill, 1 straight up.
  slopeHold(climb) {
    return climb <= 0 ? 1 : Math.max(0, 1 - Math.pow(climb / WALL_SINE, T.slopeFalloff));
  }

  groundFriction(drive, dt) {
    const s = Math.hypot(this.vx, this.vy, this.vz);
    if (s < 0.05) {
      this.vx = this.vy = this.vz = 0;
      return;
    }
    const climb = this.vy / s;
    const held = drive * this.slopeHold(climb);
    const next = climb > 0 && s > held
      ? Math.max(held, s - T.gravity * climb * dt)
      : Math.max(s - Math.max(s, T.stopSpeed) * T.friction * dt, 0);
    this.vx *= next / s;
    this.vy *= next / s;
    this.vz *= next / s;
  }

  groundAccelerate(drive, dt) {
    if (!this.hasWish) return;
    let ty = -(this.wx * this.gnx + this.wz * this.gnz) / this.gny;
    const l = Math.hypot(this.wx, ty, this.wz);
    const tx = this.wx / l, tz = this.wz / l;
    ty /= l;
    const add = drive * this.slopeHold(ty) - (this.vx * tx + this.vy * ty + this.vz * tz);
    if (add <= 0) return;
    const gain = Math.min(T.groundAccel * drive * dt, add);
    this.vx += tx * gain;
    this.vy += ty * gain;
    this.vz += tz * gain;
  }

  airAccelerate(dt) {
    if (!this.hasWish) return;
    const add = T.airCap - (this.vx * this.wx + this.vz * this.wz);
    if (add <= 0) return;
    const gain = Math.min(T.airAccel * T.groundSpeed * dt, add);
    this.vx += this.wx * gain;
    this.vz += this.wz * gain;
  }

  // Turns velocity toward the wish direction at a fixed rate, keeping its length.
  airSteer(dt) {
    const s = this.speed;
    if (!this.hasWish || s < 1) return;
    const turn = ((this.vx * this.wz - this.vz * this.wx) / s) * T.airSteer * dt;
    const c = Math.cos(turn), sn = Math.sin(turn);
    const vx = this.vx * c - this.vz * sn;
    this.vz = this.vx * sn + this.vz * c;
    this.vx = vx;
  }

  checkGround() {
    if (this.airLock > 0) {
      this.grounded = false;
      return;
    }
    const tr = this.sweep(0, -T.groundProbe, 0);
    this.grounded = tr.fraction < 1 && tr.ny >= T.walkableY;
    if (this.grounded) {
      this.py -= T.groundProbe * tr.fraction; // settle onto it rather than hovering in the probe gap
      this.gnx = tr.nx;
      this.gny = tr.ny;
      this.gnz = tr.nz;
    }
  }

  jump() {
    // Upward speed from running up a slope carries into the jump.
    this.vy = Math.max(this.vy, 0) + T.jumpSpeed;
    this.state = 'air';
    this.grounded = false;
    this.airLock = 0.06;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.events.push({ type: 'jump' });
  }

  land(input) {
    this.events.push({ type: 'land', impact: -this.vy });
    this.kickBuffer = 0;
    this.forgetWalls();
    this.wallCoyote = 0;
    if (this.slideArmed && this.speed >= T.slideEnterSpeed) {
      // A landing into a slide carries the speed of the fall into the slide, turned along
      // the ground here and not by the slide's first step: a jump already waiting leaves
      // before that step and must take the fall with it. Whether the ground was met by
      // touching it or by coming within reach of it must make no difference, so the fall
      // is put back if touching the ground has already taken it away. The slide's own
      // push goes to the run alone, and a fall hurried by the slide key carries no more
      // than the height it fell would have given it: that key brings the ground sooner,
      // not faster. Above the speed of a slide from a run the fall counts for more (see
      // landingRise), so that a landing adds as much to a fast run as to a slow one.
      let fall = Math.min(this.vy, this.fall);
      if (this.dived) fall = Math.max(fall, -Math.sqrt(2 * T.gravity * Math.max(0, this.top - this.py)));
      this.vy = 0;
      this.enterSlide();
      this.vy = fall * Math.pow(Math.max(1, this.speed / (T.groundSpeed + T.slideBoost)), T.landingRise);
      this.alignToGround();
      return;
    }
    this.state = 'ground';
    // Crouch held with no slide to go into: the landing is taken in a crouch, at a
    // crouch's pace, before a waiting jump can carry the speed on.
    const s = Math.hypot(this.vx, this.vz);
    if (input.crouchHeld && s > T.crouchSpeed) {
      this.vx *= T.crouchSpeed / s;
      this.vz *= T.crouchSpeed / s;
    }
  }

  // Standing on something makes every wall usable again.
  forgetWalls() {
    this.runWall = this.kickWall = null;
    this.kickLock = 0;
    this.climbUsed = false;
  }

  // ---- air ----

  stepAir(dt, input) {
    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.jump();
    } else if (this.jumpBuffer > 0 || this.kickBuffer > 0) {
      if (this.wallCoyote > 0 && this.wall) this.wallJump(this.wall);
      // Head on to a ledge within reach and pushing at it, the press is kept for its top.
      else if (!this.facesLedge(input)) this.tryWallKick();
    }
    const pvx = this.vx, pvy = this.vy, pvz = this.vz;
    this.vy -= T.gravity * (this.dived && input.crouchHeld ? T.slideFall : 1) * dt;
    this.airAccelerate(dt);
    // Steering would bend a fresh wall jump back toward where the player is looking.
    if (this.kickLock === 0) this.airSteer(dt);
    this.contacts.length = 0;
    this.fall = this.vy;
    this.slideMove(dt, this.contacts);
    if (this.dived) this.top = Math.max(this.top, this.py);
    this.leanWall = null;
    for (let i = 0; i < this.contacts.length; i += 3) {
      const ny = this.contacts[i + 1];
      if (ny <= 0 || ny >= T.walkableY) continue;
      const l = Math.hypot(this.contacts[i], this.contacts[i + 2]);
      this.leanWall = { nx: this.contacts[i] / l, nz: this.contacts[i + 2] / l };
    }

    // Looking at a wall and pushing forward runs up it; otherwise meeting one runs along it.
    const wall = this.findWall(pvx, pvz);
    const wantsUp = wall && input.forward > T.stickHold && -(this.fx * wall.nx + this.fz * wall.nz) >= T.climbLookMin;
    if (wall && !wantsUp && this.tryWallRun(wall, pvx, pvy, pvz)) return;
    if (input.forward > T.stickHold && this.tryMantle(T.mantleReach, undefined, undefined, true)) return;
    if (wantsUp && this.tryClimb(wall, pvy)) return;
    this.checkGround();
    if (this.grounded && this.vy <= 0.5) this.land(input);
  }

  // The wall the player has just met, judged on the velocity held before this tick's
  // collision flattened it. `into` is 1 when heading straight at it, 0 when alongside.
  findWall(pvx, pvz) {
    const hs = Math.hypot(pvx, pvz);
    const below = this.sweep(0, -T.wallMinHeight, 0, this.probe);
    if (below.fraction < 1 && below.ny >= T.walkableY) return null;

    let nx = 0, ny = 0, nz = 0, gap = 0, ax = 0, az = 0, found = false;
    for (let i = 0; i < this.contacts.length; i += 3) {
      if (Math.abs(this.contacts[i + 1]) < T.walkableY) {
        nx = this.contacts[i];
        ny = this.contacts[i + 1];
        nz = this.contacts[i + 2];
        found = true;
        break;
      }
    }
    if (!found && hs >= T.wallRunMinSpeed) {
      const reach = T.wallGrabReach;
      for (const side of [1, -1]) {
        const sx = (-pvz / hs) * side * reach, sz = (pvx / hs) * side * reach;
        const tr = this.sweep(sx, 0, sz, this.probe);
        if (tr.fraction < 1 && Math.abs(tr.ny) < T.walkableY) {
          nx = tr.nx;
          ny = tr.ny;
          nz = tr.nz;
          ax = sx * tr.fraction;
          az = sz * tr.fraction;
          found = true;
          break;
        }
      }
    }
    if (!found) return null;
    const nl = Math.hypot(nx, nz);
    nx /= nl;
    nz /= nl;
    // The gap is measured square to the wall, not along the probe that found it: a probe
    // that meets the wall at a slant travels further than the wall is away, and a wall
    // placed by that distance would not be known for the same wall the next time.
    gap = Math.abs(ax * nx + az * nz);
    if (!this.wallSpans(nx, nz)) return null;
    // lean: how far the wall falls away per metre climbed (0 for an upright wall).
    const lean = ny > 0 ? ny / Math.sqrt(1 - ny * ny) : 0;
    return { nx, nz, ny, lean, d: this.wallPlane(nx, nz, gap), hs, into: hs > 0.5 ? -(pvx * nx + pvz * nz) / hs : 0 };
  }

  // Where the wall's surface lies along its normal, given the gap between it and the hull.
  // Two finds of the same wall agree on this however far away the player was.
  wallPlane(nx, nz, gap) {
    return nx * this.px + nz * this.pz - T.hullHalf * (Math.abs(nx) + Math.abs(nz)) - gap;
  }

  tryWallRun(wall, pvx, pvy, pvz) {
    if (wall.hs < T.wallRunMinSpeed || wall.into >= T.wallRunMaxInto || wall.into <= -0.35) return false;
    if (this.runWall && sameWall(this.runWall, wall)) return false;
    const { nx, nz } = wall;
    const along = pvx * -nz + pvz * nx;
    const sign = along >= 0 ? 1 : -1;
    if (!this.wallAt(nx, nz, 0.3, -nz * sign * T.wallRunMinAhead, nx * sign * T.wallRunMinAhead)) return false;
    this.wall = this.runWall = wall;
    this.state = 'wallrun';
    this.wallTime = 0;
    this.wallDirX = -nz * sign;
    this.wallDirZ = nx * sign;
    this.wallSpeed = Math.max(Math.abs(along) + T.wallRunEntryBoost, wall.hs * T.wallRunEntryKeep);
    this.vy = Math.min(Math.max(pvy, -T.wallRunMaxSink), T.wallRunEntryUpMax);
    this.events.push({ type: 'wallrun' });
    return true;
  }

  tryClimb(wall, pvy) {
    if (this.climbUsed || pvy <= -6) return false;
    if (this.kickWall && sameWall(this.kickWall, wall)) return false;
    this.wall = wall;
    this.state = 'climb';
    this.climbTime = 0;
    const jumpPeak = this.py + (Math.max(pvy, 0) ** 2) / (2 * T.gravity);
    const gain = Math.min(T.climbGainMax, T.climbGain + T.climbGainPerSpeed * this.bank);
    // On a wall that leans back the same effort goes further, as gravity pulls less along it.
    this.climbTop = jumpPeak + gain / Math.sqrt(1 - Math.max(wall.ny, 0) ** 2);
    this.events.push({ type: 'climb' });
    return true;
  }

  // True if the wall is there at this height above the feet, at the player's position
  // shifted by (ox, oz).
  wallAt(nx, nz, height, ox = 0, oz = 0) {
    const reach = T.wallGrabReach + 0.05, y = this.py + height;
    const x = this.px + ox, z = this.pz + oz;
    const tr = this.world.trace(x, y, z, x - nx * reach, y, z - nz * reach,
      T.hullHalf, 0.1, T.hullHalf, this.probe);
    if (tr.fraction === 1 || Math.abs(tr.ny) >= T.walkableY) return false;
    return (tr.nx * nx + tr.nz * nz) / Math.hypot(tr.nx, tr.nz) >= 0.9;
  }

  // Starting on a wall needs it from shin to head; staying on only needs it underfoot.
  wallSpans(nx, nz) {
    return this.wallAt(nx, nz, 0.3) && this.wallAt(nx, nz, this.crouched ? 0.8 : 1.5);
  }

  tryWallKick() {
    let best = 1, nx = 0, nz = 0, ax = 0, az = 0;
    for (const [dx, dz] of PROBE_DIRS) {
      const tr = this.sweep(dx * T.wallReach, 0, dz * T.wallReach, this.probe);
      if (tr.fraction < best && Math.abs(tr.ny) < T.walkableY) {
        best = tr.fraction;
        nx = tr.nx;
        nz = tr.nz;
        ax = dx * T.wallReach * tr.fraction;
        az = dz * T.wallReach * tr.fraction;
      }
    }
    if (best === 1) return false;
    const nl = Math.hypot(nx, nz);
    nx /= nl;
    nz /= nl;
    // As in findWall: the gap square to the wall, not along the probe.
    return this.wallJump({ nx, nz, d: this.wallPlane(nx, nz, Math.abs(ax * nx + az * nz)) });
  }

  // Off the wall's face and up, keeping any speed along it, wherever the player is
  // looking. Refused for the wall last jumped from until another surface is touched.
  wallJump(wall) {
    if (this.kickWall && sameWall(this.kickWall, wall)) return false;
    const { nx, nz } = wall;
    const into = this.vx * nx + this.vz * nz;
    this.kickWall = this.runWall = wall;
    this.kickLock = T.wallJumpLock;
    this.setWish(this.wx, this.wz);
    this.vx += nx * (Math.max(into, T.wallJumpOut) - into) + this.wx * T.wallJumpInput;
    this.vz += nz * (Math.max(into, T.wallJumpOut) - into) + this.wz * T.wallJumpInput;
    this.vy = Math.max(this.vy, T.wallJumpUp);
    this.top = this.py;        // a push off a wall is a new rise: the height counts from here
    this.climbUsed = false;
    this.wallCoyote = 0;
    this.jumpBuffer = this.kickBuffer = 0;
    this.state = 'air';
    this.events.push({ type: 'walljump' });
    return true;
  }

  // ---- walls ----

  stepWallRun(dt, input) {
    const { nx, nz } = this.wall;
    this.vx = this.wallDirX * this.wallSpeed;
    this.vz = this.wallDirZ * this.wallSpeed;
    if (this.jumpBuffer > 0 && this.wallJump(this.wall)) return this.stepAir(dt, input);

    this.wallTime += dt;
    const pullsAway = this.hasWish && this.wx * nx + this.wz * nz > 0.5;
    if (this.wallTime > T.wallRunTime || input.forward < -T.stickHold || pullsAway) return this.endWallRun();

    this.wallSpeed = this.wallSpeed < T.wallRunSpeed
      ? Math.min(T.wallRunSpeed, this.wallSpeed + T.wallRunAccel * dt)
      : Math.max(T.wallRunSpeed, this.wallSpeed - T.wallRunDecay * dt);
    const ramp = clamp01(this.wallTime / T.wallRunGravityRamp);
    this.vy = Math.max(this.vy - T.gravity * T.wallRunGravityScale * ramp * dt, -T.wallRunMaxSink);
    this.vx = this.wallDirX * this.wallSpeed - nx * T.wallStickSpeed;
    this.vz = this.wallDirZ * this.wallSpeed - nz * T.wallStickSpeed;

    this.contacts.length = 0;
    this.slideMove(dt, this.contacts);
    // Anything that stops the run dead (a buttress, a corner) ends it.
    if (this.vx * this.wallDirX + this.vz * this.wallDirZ < this.wallSpeed * 0.5) return this.endWallRun();
    // Pushing into the wall near its top pulls up onto it; otherwise the run carries on
    // for as long as there is wall underfoot.
    const pushesIn = this.hasWish && this.wx * nx + this.wz * nz < -0.3;
    if (pushesIn && !this.wallAt(nx, nz, 1.5) && this.tryMantle(T.mantleReach, -nx, -nz)) return;
    if (!this.wallAt(nx, nz, 0.3)) return this.endWallRun();
    this.checkGround();
    if (this.grounded) this.land(input);
  }

  endWallRun() {
    const { nx, nz } = this.wall;
    this.vx = this.wallDirX * this.wallSpeed + nx * 0.5;
    this.vz = this.wallDirZ * this.wallSpeed + nz * 0.5;
    this.state = 'air';
    this.wallCoyote = T.wallCoyote;
  }

  stepClimb(dt, input) {
    const { nx, nz } = this.wall;
    if (this.jumpBuffer > 0 && this.wallJump(this.wall)) return this.stepAir(dt, input);

    this.climbTime += dt;
    if (input.forward <= T.stickHold) return this.endClimb();
    const before = this.py;
    this.vy = Math.min(T.climbRunSpeed, (this.climbTop - this.py) / dt);
    const inward = T.wallStickSpeed + this.vy * (this.wall.lean ?? 0);
    this.vx = -nx * inward;
    this.vz = -nz * inward;
    this.contacts.length = 0;
    this.slideMove(dt, this.contacts);
    if (this.tryMantle(T.mantleReach, -nx, -nz)) return;
    // Done at the top of the run, under a ceiling, or where the wall gives out.
    const stalled = this.py - before < T.climbRunSpeed * dt * 0.5;
    if (this.py >= this.climbTop - 1e-3 || stalled || !this.wallAt(nx, nz, 0.3)) this.endClimb();
  }

  endClimb() {
    this.vx = this.vy = this.vz = 0;
    this.wallCoyote = T.wallCoyote;
    this.state = 'air';
    this.climbUsed = true;
  }

  // ---- mantle ----

  facesLedge(input) {
    if (input.forward <= T.stickHold) return false;
    const dx = this.hasWish ? this.wx : this.fx, dz = this.hasWish ? this.wz : this.fz;
    return this.findLedge(T.mantleReach, dx, dz, true)?.headOn === true;
  }

  // The ledge on the wall being pushed at: a standable top within `maxRise` of the feet.
  // It must be within arm's length (mantleGrab) along the push. In the air, one being
  // looked at head on and closed on at speed is found from further out (mantleCatch,
  // square to the wall).
  findLedge(maxRise, dx, dz, air) {
    const far = air ? T.mantleCatch * 2 : T.mantleGrab;
    const ahead = this.sweep(dx * far, 0, dz * far, this.probe);
    if (ahead.fraction === 1 || Math.abs(ahead.ny) >= T.walkableY) return null;
    const nl = Math.hypot(ahead.nx, ahead.nz);
    const nx = ahead.nx / nl, nz = ahead.nz / nl;
    const facing = -(dx * nx + dz * nz);
    if (facing < 0.5) return null;
    const run = far * ahead.fraction, gap = run * facing;
    const near = run <= T.mantleGrab;
    const headOn = air && -(this.fx * nx + this.fz * nz) >= T.mantleCatchLook;
    if (!near && !(headOn && gap <= T.mantleCatch && -(this.vx * nx + this.vz * nz) >= T.mantleCatchSpeed)) return null;

    const h = this.halfY, half = T.hullHalf;
    const rise = maxRise * this.sweep(0, maxRise, 0, this.probe).fraction;
    if (rise < T.mantleMin) return null;
    const cy = this.py + h + rise;
    const depth = Math.max(T.mantleDepth, gap + T.mantleDepth - T.mantleGrab);
    const tx = this.px - nx * depth, tz = this.pz - nz * depth;
    if (this.world.trace(this.px, cy, this.pz, tx, cy, tz, half, h, half, this.probe).fraction < 1) return null;
    const down = this.world.trace(tx, cy, tz, tx, cy - rise, tz, half, h, half, this.probe);
    // A top the lifted hull already touches is out of reach: standing on it would leave
    // less than the skin between them.
    if (down.fraction === 0 || down.fraction === 1 || down.ny < T.walkableY) return null;
    return { nx, nz, gap, near, headOn, tx, tz, gain: rise * (1 - down.fraction) };
  }

  // Whether the fall as it stands meets the ledge's face below its top. A fall that
  // clears the top, or that lands on something before the face, does not; nor does a
  // rise held against the face, which may yet carry over the top.
  fallsShort({ nx, nz, gap, gain }) {
    const into = -(this.vx * nx + this.vz * nz);
    if (into <= 0) return this.vy <= 0;
    const t = gap / into, drop = this.vy * t - 0.5 * T.gravity * t * t;
    if (drop >= gain) return false;
    const path = this.sweep(this.vx * t, drop, this.vz * t, this.probe);
    return path.fraction === 1 || path.ny < T.walkableY;
  }

  // Starts pulling up onto the ledge ahead. Within arm's length it must be a vault's
  // height or more above the feet. Head on in the air it need only be one the fall
  // would come up short of, however little by.
  tryMantle(maxRise, dx = this.hasWish ? this.wx : this.fx, dz = this.hasWish ? this.wz : this.fz, air = false) {
    const ledge = this.findLedge(maxRise, dx, dz, air);
    if (!ledge) return false;
    const grabbed = ledge.near && ledge.gain >= T.mantleMin;
    if (!grabbed && !(ledge.headOn && this.fallsShort(ledge))) return false;
    const { nx, nz, tx, tz, gain } = ledge;

    this.mantle = {
      sx: this.px, sy: this.py, sz: this.pz,
      tx, ty: this.py + gain, tz,
      dx: -nx, dz: -nz,
      t: 0,
      gain,
      duration: T.mantleBase + gain * T.mantlePerMetre,
      exitSpeed: Math.max(T.mantleExitMin, this.bank),
      // Head on, a jump pressed for the ledge (waiting for it, or on the way up) is made
      // from its top.
      headOn: ledge.headOn,
      hop: ledge.headOn && (this.jumpBuffer > 0 || this.kickBuffer > 0),
    };
    this.state = 'mantle';
    this.vx = this.vy = this.vz = 0;
    this.events.push({ type: 'mantle', gain });
    return true;
  }

  // Up first, then over: both legs were swept clear when the ledge was found.
  stepMantle(dt, input) {
    const m = this.mantle;
    if (input.jumpPressed && m.headOn) m.hop = true;
    m.t += dt;
    const u = clamp01(m.t / m.duration);
    const up = clamp01(u / 0.6), over = clamp01((u - 0.6) / 0.4);
    this.py = lerp(m.sy, m.ty, 1 - (1 - up) * (1 - up));
    this.px = lerp(m.sx, m.tx, smooth(over));
    this.pz = lerp(m.sz, m.tz, smooth(over));
    if (u < 1) return;
    const forward = this.fx * m.dx + this.fz * m.dz > 0.2;
    this.vx = (forward ? this.fx : m.dx) * m.exitSpeed;
    this.vz = (forward ? this.fz : m.dz) * m.exitSpeed;
    this.vy = 0;
    if (m.hop) {
      this.jumpBuffer = T.jumpBuffer;
      this.kickBuffer = 0;
    }
    this.mantle = null;
    this.forgetWalls();
    this.events.push({ type: 'mantleEnd' });
    this.state = 'ground';
    this.leaveGroundIfAirborne();
  }

  // ---- collision response ----

  // Moves by velocity * dt, sliding along whatever is hit. Contact normals are appended
  // to `contacts` as flat triples. With `leaningAsUpright`, a wall that leans back is
  // treated as upright, so feet on the ground stop at its foot instead of hopping up it.
  slideMove(dt, contacts, leaningAsUpright = false) {
    const planes = this.planes;
    planes.length = 0;
    let timeLeft = dt;
    for (let bump = 0; bump < 4; bump++) {
      const tr = this.sweep(this.vx * timeLeft, this.vy * timeLeft, this.vz * timeLeft);
      if (tr.startSolid) {
        throw new Error(`Player hull is inside solid geometry at ${this.px.toFixed(3)}, ${this.py.toFixed(3)}, ${this.pz.toFixed(3)} (${this.state})`);
      }
      this.px += this.vx * timeLeft * tr.fraction;
      this.py += this.vy * timeLeft * tr.fraction;
      this.pz += this.vz * timeLeft * tr.fraction;
      if (tr.fraction === 1) return;
      timeLeft -= timeLeft * tr.fraction;
      if (contacts) contacts.push(tr.nx, tr.ny, tr.nz);

      let n = [tr.nx, tr.ny, tr.nz];
      if (leaningAsUpright && tr.ny > 0 && tr.ny < T.walkableY) {
        const l = Math.hypot(tr.nx, tr.nz);
        n = [tr.nx / l, 0, tr.nz / l];
      }
      // Hitting the same plane twice means the clip left us grazing it: nudge off.
      if (planes.some((p) => p[0] * n[0] + p[1] * n[1] + p[2] * n[2] > 0.99)) {
        this.vx += n[0] * 0.02;
        this.vy += n[1] * 0.02;
        this.vz += n[2] * 0.02;
        continue;
      }
      planes.push(n);
      if (!this.clipToPlanes(planes)) return;
    }
  }

  // Finds a velocity that enters none of the planes hit so far: along one plane, along
  // the crease between two, or nothing at all in a three-way corner.
  clipToPlanes(planes) {
    const v = [this.vx, this.vy, this.vz];
    for (let i = 0; i < planes.length; i++) {
      const a = planes[i];
      if (v[0] * a[0] + v[1] * a[1] + v[2] * a[2] >= 0) continue;
      let c = clip(v, a);
      for (let j = 0; j < planes.length; j++) {
        if (j === i) continue;
        const b = planes[j];
        if (c[0] * b[0] + c[1] * b[1] + c[2] * b[2] >= 0) continue;
        c = clip(c, b);
        if (c[0] * a[0] + c[1] * a[1] + c[2] * a[2] >= 0) continue;
        const cx = a[1] * b[2] - a[2] * b[1], cy = a[2] * b[0] - a[0] * b[2], cz = a[0] * b[1] - a[1] * b[0];
        const cl = Math.hypot(cx, cy, cz);
        const along = (cx * v[0] + cy * v[1] + cz * v[2]) / (cl * cl);
        c = [cx * along, cy * along, cz * along];
        for (let k = 0; k < planes.length; k++) {
          if (k === i || k === j) continue;
          const p = planes[k];
          if (c[0] * p[0] + c[1] * p[1] + c[2] * p[2] < 0) {
            this.vx = this.vy = this.vz = 0;
            return false;
          }
        }
      }
      this.vx = c[0];
      this.vy = c[1];
      this.vz = c[2];
      return true;
    }
    return true;
  }

  // Ground movement that climbs anything up to stepHeight instead of stopping at it.
  stepSlideMove(dt) {
    const sx = this.px, sy = this.py, sz = this.pz;
    const svx = this.vx, svy = this.vy, svz = this.vz;
    this.contacts.length = 0;
    this.slideMove(dt, this.contacts, true);
    let blocked = false;
    for (let i = 1; i < this.contacts.length; i += 3) {
      if (this.contacts[i] < T.walkableY) blocked = true;
    }
    if (!blocked) {
      // Only met more ground (the foot of a ramp): turn onto it at the speed held.
      if (this.contacts.length) {
        const now = Math.hypot(this.vx, this.vy, this.vz);
        const keep = now > 1e-6 ? Math.hypot(svx, svy, svz) / now : 0;
        this.vx *= keep;
        this.vy *= keep;
        this.vz *= keep;
      }
      return;
    }

    const ax = this.px, ay = this.py, az = this.pz;
    const avx = this.vx, avy = this.vy, avz = this.vz;
    const plain = (ax - sx) * (ax - sx) + (az - sz) * (az - sz);

    this.px = sx;
    this.py = sy;
    this.pz = sz;
    const rise = T.stepHeight * this.sweep(0, T.stepHeight, 0).fraction;
    this.py += rise;
    this.vx = svx;
    this.vy = svy;
    this.vz = svz;
    this.slideMove(dt, null, true);
    const down = this.sweep(0, -rise, 0);
    this.py -= rise * down.fraction;
    const stepped = (this.px - sx) * (this.px - sx) + (this.pz - sz) * (this.pz - sz);

    if (down.fraction < 1 && down.ny >= T.walkableY && stepped > plain + 1e-8) return;
    this.px = ax;
    this.py = ay;
    this.pz = az;
    this.vx = avx;
    this.vy = avy;
    this.vz = avz;
  }
}
