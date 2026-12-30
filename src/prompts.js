// What to call each action on each device. Anything on screen that names a control
// carries data-prompt="<action>" and is filled from here whenever the device changes.

const KEYS = {
  move: 'W A S D',
  look: 'mouse',
  jump: 'Space',
  slide: 'Shift: one press, one slide; hold to keep sliding',
  sword: 'click',
  restart: 'R, twice',
  restartKey: 'R',
  pause: 'Esc (also frees the mouse pointer)',
  enter: 'Click to enter, or press a button on a controller',
  lookSpeed: 'click \u2212 or +',
  invert: 'click to change',
};

const TOUCH = {
  move: 'left thumb, anywhere on the left half',
  look: 'drag anywhere on the right half',
  jump: 'Jump button',
  slide: 'Slide button: one press, one slide; hold to keep sliding',
  sword: 'Sword button',
  restart: 'Restart button, twice',
  restartKey: 'Restart',
  pause: 'Menu button',
  enter: 'Tap to enter, or press a button on a controller',
  lookSpeed: 'tap \u2212 or +',
  invert: 'tap to change',
};

// Names as printed on each family of controller, for the buttons in gamepad.js.
const pad = (n) => ({
  move: 'left stick',
  look: 'right stick',
  jump: `${n.rightBumper}  or  ${n.bottom}  (also ${n.leftBumper})`,
  slide: `${n.leftTrigger}  (or ${n.right}): one press, one slide; hold to keep sliding`,
  sword: `${n.rightTrigger}  or  ${n.left}`,
  restart: `${n.back}, twice`,
  restartKey: n.back,
  pause: n.start,
  enter: `Press ${n.bottom} to enter`,
  lookSpeed: 'd-pad left / right',
  invert: 'd-pad up',
});

const PADS = {
  xbox: pad({ rightBumper: 'RB', leftBumper: 'LB', leftTrigger: 'LT', rightTrigger: 'RT', bottom: 'A', right: 'B', left: 'X', back: 'View', start: 'Menu' }),
  playstation: pad({ rightBumper: 'R1', leftBumper: 'L1', leftTrigger: 'L2', rightTrigger: 'R2', bottom: 'Cross', right: 'Circle', left: 'Square', back: 'Create', start: 'Options' }),
  nintendo: pad({ rightBumper: 'R', leftBumper: 'L', leftTrigger: 'ZL', rightTrigger: 'ZR', bottom: 'B', right: 'A', left: 'Y', back: 'Minus', start: 'Plus' }),
  generic: pad({ rightBumper: 'right bumper', leftBumper: 'left bumper', leftTrigger: 'left trigger', rightTrigger: 'right trigger', bottom: 'bottom face button', right: 'right face button', left: 'left face button', back: 'Select', start: 'Start' }),
};

export function promptsFor(device, family) {
  if (device === 'keys') return KEYS;
  if (device === 'touch') return TOUCH;
  if (device === 'pad') {
    if (!PADS[family]) throw new Error(`No prompts for controller family "${family}"`);
    return PADS[family];
  }
  throw new Error(`No prompts for device "${device}"`);
}

export function applyPrompts(root, device, family) {
  const table = promptsFor(device, family);
  for (const el of root.querySelectorAll('[data-prompt]')) {
    const text = table[el.dataset.prompt];
    if (text === undefined) throw new Error(`No prompt named "${el.dataset.prompt}" for ${device}`);
    el.textContent = text;
  }
}
