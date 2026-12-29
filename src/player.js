import { TUNING as T } from './tuning.js';
import { PlayerController } from './movement.js';

const SENSITIVITY = 0.0022;
const PITCH_LIMIT = 1.5;
const BASE_FOV = 78;
const SPEED_FOV = 14;       // extra degrees at FOV_FULL_SPEED
const FOV_FULL_SPEED = 22;
const WALL_ROLL = 0.26;     // radians of lean away from a wall being run on
const WALL_FOV = 4;
// Footfalls per second rise gently with speed, so strides lengthen as you go faster:
// about 3.6 m per step at a full run.
const STEP_BASE = 1.3;
const STEP_PER_SPEED = 0.14;
const STEP_MAX = 2.5;
// Each footfall drops the view quickly as the foot plants, then lets it rise slowly.
const BOB_DROP = 0.038;
const BOB_PLANT = 0.22;     // share of the step spent dropping
const BOB_SWAY = 0.015;
const BOB_ROLL = 0.005;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const smooth = (t) => t * t * (3 - 2 * t);

// Input and camera around a PlayerController. Physics runs at a fixed tick; the camera
// is drawn between the last two ticks so motion stays smooth at any frame rate.
export class Player {
  constructor(camera, dom, world, spawn) {
    this.camera = camera;
    this.spawn = spawn;
    this.body = new PlayerController(world, spawn);
    this.keys = new Set();
    this.pad = { forward: 0, strafe: 0, crouch: false }; // written by on-screen controls
    this.jumpPressed = false;
    this.respawn();

    addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Space') this.pressJump();
      if (e.code === 'KeyR') this.respawn();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === dom) this.look(e.movementX * SENSITIVITY, e.movementY * SENSITIVITY);
    });
  }

  // Turns the view right by `dx` radians and down by `dy`.
  look(dx, dy) {
    this.yaw -= dx;
    this.pitch = clamp(this.pitch - dy, -PITCH_LIMIT, PITCH_LIMIT);
  }

  pressJump() {
    this.jumpPressed = true;
  }

  respawn() {
    this.body.reset(this.spawn);
    this.body.events.length = 0;
    this.yaw = this.spawn.yaw;
    this.pitch = 0;
    this.accumulator = 0;
    this.prevX = this.x = this.body.px;
    this.prevY = this.y = this.body.py;
    this.prevZ = this.z = this.body.pz;
    this.eye = T.eyeStand;
    this.roll = 0;
    this.fov = BASE_FOV;
    this.dip = 0;
    this.dipSpeed = 0;
    this.steps = 0;
    this.bobAmount = 0;
    this.bobX = 0;
    this.bobY = 0;
    this.mantleLift = 0;
  }

  get speed() {
    return this.body.speed;
  }

  get state() {
    return this.body.state;
  }

  update(dt) {
    const k = this.keys;
    const input = {
      forward: clamp((k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0) + this.pad.forward, -1, 1),
      strafe: clamp((k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + this.pad.strafe, -1, 1),
      crouchHeld: k.has('ShiftLeft') || k.has('ShiftRight') || k.has('KeyC') || this.pad.crouch,
      jumpPressed: false,
      yaw: this.yaw,
    };

    this.accumulator = Math.min(this.accumulator + dt, 0.1);
    while (this.accumulator >= T.tick) {
      this.prevX = this.body.px;
      this.prevY = this.body.py;
      this.prevZ = this.body.pz;
      input.jumpPressed = this.jumpPressed;
      this.jumpPressed = false;
      this.body.step(T.tick, input);
      this.accumulator -= T.tick;
    }
    const a = this.accumulator / T.tick;
    this.x = lerp(this.prevX, this.body.px, a);
    this.y = lerp(this.prevY, this.body.py, a);
    this.z = lerp(this.prevZ, this.body.pz, a);

    this.updateView(dt, input);
  }

  updateView(dt, input) {
    const body = this.body;
    for (const event of body.events) {
      if (event.type === 'land') this.dipSpeed -= Math.min(event.impact, 16) * 0.11;
      if (event.type === 'mantle') this.dipSpeed -= 0.3;      // hands catch
      if (event.type === 'mantleEnd') this.dipSpeed -= 0.5;   // feet plant
    }
    body.events.length = 0;

    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    this.eye += ((body.crouched ? T.eyeCrouch : T.eyeStand) - this.eye) * ease(16, dt);

    // Landing dip: a stiff damped spring.
    this.dipSpeed += (-180 * this.dip - 22 * this.dipSpeed) * dt;
    this.dip += this.dipSpeed * dt;

    const onWall = body.state === 'wallrun';
    let roll = -input.strafe * 0.012;
    if (onWall) roll = -Math.sign(body.wall.nx * cos - body.wall.nz * sin) * WALL_ROLL;
    this.roll += (roll - this.roll) * ease(12, dt);

    // Pulling up: the view tips down toward the ledge and comes back level on top.
    let pitch = this.pitch;
    this.mantleLift = 0;
    if (body.state === 'mantle') {
      const m = body.mantle;
      this.mantleLift = Math.sin(Math.PI * clamp(m.t / m.duration, 0, 1));
      pitch -= 0.1 * this.mantleLift * Math.min(1, m.gain / 1.2);
    }

    const fov = BASE_FOV + (onWall ? WALL_FOV : 0)
      + SPEED_FOV * clamp((body.speed - T.groundSpeed) / (FOV_FULL_SPEED - T.groundSpeed), 0, 1);
    this.fov += (fov - this.fov) * ease(6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // Footfalls, on the ground and on a wall. One smooth dip per step, swaying side to side.
    const onFoot = (body.state === 'ground' && body.speed > 0.5) || onWall;
    const amount = onFoot ? Math.min(1, body.speed / T.groundSpeed) * (onWall ? 1.4 : 1) : 0;
    this.bobAmount += (amount - this.bobAmount) * ease(10, dt);
    if (onFoot) this.steps += clamp(STEP_BASE + STEP_PER_SPEED * body.speed, STEP_BASE, STEP_MAX) * dt;
    const f = this.steps - Math.floor(this.steps);
    const plant = f < BOB_PLANT ? smooth(f / BOB_PLANT) : 1 - smooth((f - BOB_PLANT) / (1 - BOB_PLANT));
    const side = Math.sin(Math.PI * this.steps) * this.bobAmount;
    this.bobY = -BOB_DROP * plant * this.bobAmount;
    this.bobX = BOB_SWAY * side;

    this.camera.position.set(this.x + cos * this.bobX, this.y + this.eye + this.bobY + this.dip, this.z - sin * this.bobX);
    this.camera.rotation.set(pitch, this.yaw, this.roll + BOB_ROLL * side);
  }
}
