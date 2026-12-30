import { PAD, readPad, padFamily } from './gamepad.js';
import { settings } from './settings.js';

const MOUSE_SENSITIVITY = 0.0022;
const MOUSE_WAKE_PX = 8;     // captured mouse travel, within MOUSE_WAKE_MS, that counts as using the mouse
const MOUSE_WAKE_MS = 100;
const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyC', 'KeyR']);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Gathers keyboard and mouse, touch and controller into one answer per frame: which way
// to move and look, and what was pressed. It also tracks which device is in use, which is
// simply the last one that did something deliberate, and announces when that changes.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.device = matchMedia('(pointer: coarse)').matches
      || (navigator.maxTouchPoints > 0 && /Mobi|Android/i.test(navigator.userAgent)) ? 'touch' : 'keys';
    this.family = 'generic';
    this.watchers = [];
    this.keys = new Set();
    this.touch = { forward: 0, strafe: 0, crouch: false };
    this.lookX = 0;
    this.lookY = 0;
    this.pressed = new Set();
    this.padDown = null;
    this.rimTime = 0;
    this.mouseTravel = 0;
    this.mouseSince = 0;

    addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
      if (e.repeat || !GAME_KEYS.has(e.code)) return;
      this.keys.add(e.code);
      this.use('keys');
      if (e.code === 'Space') this.press('jump');
      if (e.code === 'KeyR') this.press('restart');
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    const letGo = () => {
      this.keys.clear();
      this.touch.forward = this.touch.strafe = 0;
      this.touch.crouch = false;
    };
    addEventListener('blur', letGo);
    addEventListener('pagehide', letGo);
    document.addEventListener('visibilitychange', letGo);
    addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== canvas) return;
      this.look(e.movementX * MOUSE_SENSITIVITY, e.movementY * MOUSE_SENSITIVITY);
      // A nudged mouse should not take over from a controller; a real movement should.
      if (e.timeStamp - this.mouseSince > MOUSE_WAKE_MS) {
        this.mouseSince = e.timeStamp;
        this.mouseTravel = 0;
      }
      this.mouseTravel += Math.hypot(e.movementX, e.movementY);
      if (this.mouseTravel >= MOUSE_WAKE_PX) this.use('keys');
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || document.pointerLockElement !== canvas) return;
      this.use('keys');
      this.press('swing');
    });
    addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') this.use('touch');
      if (e.pointerType === 'mouse') this.use('keys');
    }, true);
  }

  onDeviceChange(fn) {
    this.watchers.push(fn);
  }

  use(device, family = this.family) {
    if (device === this.device && family === this.family) return;
    this.device = device;
    this.family = family;
    for (const fn of this.watchers) fn(device, family);
  }

  // Turn the view right by dx radians and down by dy, at the player's chosen speed.
  look(dx, dy) {
    this.lookX += dx * settings.look;
    this.lookY += dy * settings.look * (settings.invertY ? -1 : 1);
  }

  press(action) {
    this.pressed.add(action);
  }

  // Everything that happened since the last call, as one intent for this frame.
  frame(dt) {
    const k = this.keys;
    let forward = (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0) + this.touch.forward;
    let strafe = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + this.touch.strafe;
    let crouchHeld = k.has('ShiftLeft') || k.has('ShiftRight') || k.has('KeyC') || this.touch.crouch;

    const pad = this.firstPad();
    if (pad) {
      const state = readPad(pad, this.padDown);
      this.padDown = state.isDown;
      if (state.deliberate) this.use('pad', padFamily(pad.id));
      forward += state.forward;
      strafe += state.strafe;
      crouchHeld ||= state.isDown.slide;
      this.rimTime = state.atRim ? this.rimTime + dt : 0;
      const boost = PAD.boostRate * clamp((this.rimTime - PAD.boostDelay) / PAD.boostRamp, 0, 1);
      this.look(state.lookX * (PAD.yawRate + boost) * dt, state.lookY * PAD.pitchRate * dt);
      for (const action of state.pressed) this.press(action);
    } else {
      this.padDown = null;
    }

    const intent = {
      forward: clamp(forward, -1, 1),
      strafe: clamp(strafe, -1, 1),
      crouchHeld,
      lookX: this.lookX,
      lookY: this.lookY,
      jump: this.pressed.has('jump'),
      swing: this.pressed.has('swing'),
      restart: this.pressed.has('restart'),
      pause: this.pressed.has('pause'),
      slower: this.pressed.has('slower'),
      faster: this.pressed.has('faster'),
      invert: this.pressed.has('invert'),
    };
    this.lookX = this.lookY = 0;
    this.pressed.clear();
    return intent;
  }

  // A short buzz on the controller, where it has motors.
  rumble(seconds, strength) {
    const pad = this.firstPad();
    if (this.device !== 'pad' || !pad || !pad.vibrationActuator) return;
    pad.vibrationActuator.playEffect('dual-rumble', { duration: seconds * 1000, strongMagnitude: strength, weakMagnitude: strength }).catch(() => {});
  }

  firstPad() {
    if (!navigator.getGamepads) return null;
    for (const pad of navigator.getGamepads()) {
      if (pad && pad.connected) return pad;
    }
    return null;
  }
}
