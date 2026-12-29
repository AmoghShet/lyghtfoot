// Reading a controller, with no browser objects involved beyond the pad snapshot passed
// in, so it can be tested in Node.

export const PAD = {
  moveDead: 0.2,      // stick travel ignored around centre, as a share of full travel
  lookDead: 0.15,
  lookCurve: 1.8,     // above 1 makes small look movements finer
  yawRate: 3.8,       // radians per second at full deflection
  pitchRate: 2.6,
  wakeStick: 0.5,     // stick travel that counts as deliberate use of the controller
};

// Indices follow the browser's "standard" controller layout. Each action lists every
// button that performs it. Jump and slide sit on the shoulders so that both thumbs can
// stay on the sticks; the face buttons do the same jobs for anyone who prefers them.
export const PAD_BUTTONS = {
  jump: [4, 0],
  slide: [6, 1],
  swing: [7, 2],
  restart: [8],
  pause: [9],
};

// Removes the dead zone from a stick as a whole (not per axis, which would make
// diagonals stick to the axes) and rescales what is left to the full range.
export function stick(x, y, dead) {
  const l = Math.hypot(x, y);
  if (l <= dead) return [0, 0];
  const k = Math.min(1, (l - dead) / (1 - dead)) / l;
  return [x * k, y * k];
}

export function padFamily(id) {
  const s = id.toLowerCase();
  if (/054c|dualsense|dualshock|playstation|ps[345]\b/.test(s)) return 'playstation';
  if (/057e|nintendo|switch|joy-con/.test(s)) return 'nintendo';
  if (/045e|xbox|xinput|microsoft/.test(s)) return 'xbox';
  return 'generic';
}

const down = (b) => b !== undefined && (b.pressed || b.value > 0.5);

// pad: { axes, buttons } as the browser reports it. wasDown: the `isDown` returned for the
// previous frame, or null. Look is returned as a rate from -1 to 1 on each axis.
export function readPad(pad, wasDown) {
  const [mx, my] = stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0, PAD.moveDead);
  const [lx, ly] = stick(pad.axes[2] ?? 0, pad.axes[3] ?? 0, PAD.lookDead);
  const curve = (v) => Math.sign(v) * Math.pow(Math.abs(v), PAD.lookCurve);

  const isDown = {}, pressed = [];
  for (const [action, indices] of Object.entries(PAD_BUTTONS)) {
    isDown[action] = indices.some((i) => down(pad.buttons[i]));
    if (isDown[action] && !(wasDown && wasDown[action])) pressed.push(action);
  }

  const moved = Math.hypot(pad.axes[0] ?? 0, pad.axes[1] ?? 0) > PAD.wakeStick
    || Math.hypot(pad.axes[2] ?? 0, pad.axes[3] ?? 0) > PAD.wakeStick;
  return {
    forward: -my,
    strafe: mx,
    lookX: curve(lx),
    lookY: curve(ly),
    isDown,
    pressed,
    deliberate: moved || pressed.length > 0,
  };
}
