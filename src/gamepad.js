// Reading a controller, with no browser objects involved beyond the pad snapshot passed
// in, so it can be tested in Node.

export const PAD = {
  moveDead: 0.2,      // stick travel ignored around centre, as a share of full travel
  lookDead: 0.15,
  outerDead: 0.05,    // full deflection is reached this far short of the stick's rim
  lookCurve: 2,       // above 1 makes small look movements finer
  yawRate: 3.84,      // radians per second at full deflection (220 degrees)
  pitchRate: 2.62,    // 150 degrees
  // Holding the look stick against its rim turns faster after a moment, so that turning
  // right round does not take most of a second. It only ever scales a turn being held.
  boostRate: 2.1,     // extra radians per second of yaw
  boostDelay: 0.1,    // seconds at the rim before it starts
  boostRamp: 0.25,    // seconds to reach full
  wakeStick: 0.5,     // stick travel that counts as deliberate use of the controller
};

// Indices follow the browser's "standard" controller layout. Each action lists every
// button that performs it. Jump, slide and sword sit on the shoulders so that both thumbs
// can stay on the sticks; the face buttons do the same jobs for anyone who prefers them.
// Jump is on the right bumper first: slide is held with the left hand, and a jump out of
// a slide should not need the same finger. The left bumper jumps too.
export const PAD_BUTTONS = {
  jump: [5, 4, 0],
  slide: [6, 1],
  swing: [7, 2],
  restart: [8],
  pause: [9],
  // In the menu only.
  slower: [14],
  faster: [15],
  invert: [12],
};

// Removes the dead zone from a stick as a whole (not per axis, which would make
// diagonals stick to the axes) and rescales what is left to the full range.
export function stick(x, y, dead) {
  const l = Math.hypot(x, y);
  if (l <= dead) return [0, 0];
  const k = Math.min(1, (l - dead) / (1 - PAD.outerDead - dead)) / l;
  return [x * k, y * k];
}

// Which maker's button names to show. Browsers describe a controller differently: some
// give the maker's number (with or without leading zeros), some only a name.
export function padFamily(id) {
  const s = id.toLowerCase();
  if (/\b0?54c\b|dualsense|dualshock|playstation|ps[345]\b/.test(s)) return 'playstation';
  if (/\b0?57e\b|nintendo|switch|joy-con|pro controller/.test(s)) return 'nintendo';
  if (/\b0?45e\b|xbox|xinput|microsoft/.test(s)) return 'xbox';
  return 'generic';
}

const down = (b) => b !== undefined && (b.pressed || b.value > 0.5);

// pad: { axes, buttons } as the browser reports it. wasDown: the `isDown` returned for the
// previous frame, or null. Look is returned as a rate from -1 to 1 on each axis.
export function readPad(pad, wasDown) {
  const [mx, my] = stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0, PAD.moveDead);
  let [lx, ly] = stick(pad.axes[2] ?? 0, pad.axes[3] ?? 0, PAD.lookDead);
  // The curve is applied to how far the stick is pushed, not to each axis, so a diagonal
  // push turns along the diagonal.
  const push = Math.hypot(lx, ly);
  if (push > 0) {
    const curved = Math.pow(push, PAD.lookCurve) / push;
    lx *= curved;
    ly *= curved;
  }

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
    lookX: lx,
    lookY: ly,
    atRim: push >= 1,
    isDown,
    pressed,
    deliberate: moved || pressed.length > 0,
  };
}
