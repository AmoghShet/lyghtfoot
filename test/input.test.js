// Headless input tests: `node test/input.test.js`. Controller reading and prompt tables.
import { readFileSync } from 'node:fs';
import { PAD, PAD_BUTTONS, stick, padFamily, readPad } from '../src/gamepad.js';
import { promptsFor } from '../src/prompts.js';

let failed = 0;
function check(name, ok, detail) {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
}
const f = (n) => n.toFixed(2);

// A controller snapshot shaped like the browser's: 4 axes, 17 buttons.
function pad({ axes = [0, 0, 0, 0], down = [] } = {}) {
  return { axes, buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })) };
}

{
  const [x, y] = stick(0.1, 0.1, PAD.moveDead);
  check('stick drift inside the dead zone is ignored', x === 0 && y === 0);
  const [fx, fy] = stick(1, 0, PAD.moveDead);
  check('full stick travel reads as full', Math.abs(fx - 1) < 1e-9 && fy === 0);
  const [dx, dy] = stick(0.5, 0.5, PAD.moveDead);
  check('a diagonal keeps its direction', Math.abs(dx - dy) < 1e-9 && dx > 0.3, `${f(dx)}, ${f(dy)}`);
}

{
  const idle = readPad(pad({ axes: [0.08, -0.05, 0.1, 0.02] }), null);
  check('a resting controller is not deliberate input', !idle.deliberate && idle.forward === 0 && idle.lookX === 0);
  const push = readPad(pad({ axes: [0, -1, 0, 0] }), null);
  check('left stick up is forward', Math.abs(push.forward - 1) < 1e-9 && push.deliberate);
  const look = readPad(pad({ axes: [0, 0, 0.5, 0] }), null);
  const half = (0.5 - PAD.lookDead) / (1 - PAD.outerDead - PAD.lookDead);
  const diagonal = readPad(pad({ axes: [0, 0, 0.6, 0.6] }), null);
  check('a diagonal look push turns along the diagonal', Math.abs(diagonal.lookX - diagonal.lookY) < 1e-9 && diagonal.lookX > 0);
  check('a stick held at its rim is noticed', readPad(pad({ axes: [0, 0, 1, 0] }), null).atRim && !look.atRim);
  check('look is finer near the centre of the stick', look.lookX > 0 && look.lookX < half, `${f(look.lookX)} at half travel`);
}

{
  const first = readPad(pad({ down: [PAD_BUTTONS.jump[0]] }), null);
  check('a button going down is a press', first.pressed.includes('jump') && first.deliberate);
  const held = readPad(pad({ down: [PAD_BUTTONS.jump[0]] }), first.isDown);
  check('holding it is not another press', !held.pressed.includes('jump') && held.isDown.jump);
  const alt = readPad(pad({ down: [PAD_BUTTONS.jump[1]] }), null);
  check('either jump button jumps', alt.pressed.includes('jump'));
  const slide = readPad(pad({ down: [PAD_BUTTONS.slide[0]] }), null);
  check('slide is read as held', slide.isDown.slide);
}

{
  const cases = [
    ['Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 'xbox'],
    ['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'playstation'],
    ['Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'nintendo'],
    ['Some Unknown Pad (Vendor: 1234 Product: 5678)', 'generic'],
    ['54c-ce6-Wireless Controller', 'playstation'],
    ['45e-b13-Controller', 'xbox'],
    ['57e-2009-Pro Controller', 'nintendo'],
    ['Wireless Controller Extended Gamepad', 'generic'],
  ];
  const wrong = cases.filter(([id, want]) => padFamily(id) !== want);
  check('controller families are told apart by what the browser reports', wrong.length === 0, wrong.map(([id]) => id).join('; '));
}

{
  // Every prompt the page asks for exists for every device and controller family.
  const wanted = [...readFileSync(new URL('../index.html', import.meta.url), 'utf8').matchAll(/data-prompt="([a-zA-Z]+)"/g)].map((m) => m[1]);
  const tables = [['keys'], ['touch'], ['pad', 'xbox'], ['pad', 'playstation'], ['pad', 'nintendo'], ['pad', 'generic']];
  const missing = [];
  for (const [device, family] of tables) {
    const table = promptsFor(device, family);
    for (const key of wanted) if (typeof table[key] !== 'string' || !table[key]) missing.push(`${family ?? device}.${key}`);
  }
  check('every prompt on the page has text for every device', wanted.length >= 8 && missing.length === 0, missing.join(', ') || `${wanted.length} prompts x ${tables.length} devices`);
  check('controller prompts use that controller\'s own names', promptsFor('pad', 'playstation').jump.startsWith('R1') && promptsFor('pad', 'xbox').jump.startsWith('RB') && promptsFor('pad', 'nintendo').jump.startsWith('R '));
}

console.log(failed ? `\n${failed} FAILED` : '\nall passed');
process.exit(failed ? 1 : 0);
