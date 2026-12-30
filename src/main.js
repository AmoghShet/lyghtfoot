import * as THREE from 'three';
import { RetroRenderer } from './renderer.js';
import { createTextures } from './textures.js';
import { createWorldMaterial, createHeldMaterial, setLamps } from './materials.js';
import { buildMeshes } from './meshes.js';
import { onSheets } from './atlas.js';
import { CollisionWorld } from './collision.js';
import { TUNING } from './tuning.js';
import { airAround } from './air.js';
import { atmosphere, blendAtmosphere } from './atmosphere.js';
import { createSky } from './sky.js';
import { createMotes } from './motes.js';
import { createHalos } from './halos.js';
import { buildWorld } from './world/index.js';
import { Player } from './player.js';
import { Sword } from './sword.js';
import { TouchControls } from './touch.js';
import { Input } from './input.js';
import { applyPrompts } from './prompts.js';
import { Breakables, weightOf } from './breakables.js';
import { Debris } from './debris.js';
import { settings, changeLookSpeed, toggleInvert } from './settings.js';


const canvas = document.getElementById('view');
const gate = document.getElementById('gate');
const enterLine = document.querySelector('#gate .enter');
const speedReadout = document.getElementById('speed');
const retro = new RetroRenderer(canvas);
const textures = createTextures();

const materials = new Map();
function materialFor(key) {
  let material = materials.get(key);
  if (!material) {
    if (key.startsWith('sheet:')) {
      const kind = key.slice(6);
      material = createWorldMaterial(textures.sheets[kind], kind === 'glow', kind !== 'plain');
    } else {
      if (!textures[key] || textures.rects[key]) throw new Error(`No repeating texture named "${key}"`);
      material = createWorldMaterial(textures[key], false, false);
    }
    materials.set(key, material);
  }
  return material;
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(78, 1, 0.1, 400);
camera.rotation.order = 'YXZ';

const street = buildWorld();
scene.add(createSky(textures));
// Each chunk of the world is a few meshes. Things that can break are parts of those
// meshes, not meshes of their own: a part is hidden by drawing all its corners at one
// point, and shown again by putting them back.
const chunks = street.chunks.map((chunk) => {
  const sheeted = onSheets(chunk, textures.rects);
  const view = buildMeshes(sheeted, materialFor);
  scene.add(view);
  return { view, parts: sheeted.parts };
});
function showPart(chunk, id, visible) {
  const { view, parts } = chunks[chunk];
  for (const [key, runs] of parts.get(id)) {
    const geometry = view.userData.byKey.get(key).geometry, position = geometry.attributes.position;
    geometry.userData.rest ??= position.array.slice();
    for (const [a, b] of runs) {
      if (visible) position.array.set(geometry.userData.rest.subarray(a * 3, b * 3), a * 3);
      else position.array.fill(0, a * 3, b * 3);
      position.addUpdateRange(a * 3, (b - a) * 3);
    }
    position.needsUpdate = true;
  }
}
setLamps(street.lamps);
scene.add(createHalos(street.halos, textures.halo));
const { motes, streak } = createMotes();
scene.add(motes);

const input = new Input(canvas);
const world = new CollisionWorld(street.brushes);
const player = new Player(camera, world, street.spawn);
const sword = new Sword(textures);
const breakables = new Breakables(world, street.breakables);
const debris = new Debris(scene, { wood: createHeldMaterial(textures.plank), cloth: createHeldMaterial(textures.sack) });
// A thing is drawn until it breaks; a gate it bars is drawn shut until then and open after.
function show(thing) {
  showPart(thing.chunk, thing.id, !thing.broken);
  for (const gate of thing.releases) {
    showPart(gate.chunk, gate.shut, !thing.broken);
    showPart(gate.chunk, gate.open, thing.broken);
  }
}
for (const thing of street.breakables) if (thing.releases.length) show(thing);

const RUSH_FROM = 9.5, RUSH_FULL = 18;   // m/s toward where the player looks: where speed lines begin, and are strongest
const ahead = new THREE.Vector3();
let rush = 0;

// Things have just broken, by a stroke or by being run through: show them gone, throw
// their pieces along `dir` ([x, z]), and kick the view and the controller by the weight
// of the heaviest.
function landed(broken, dir) {
  let heaviest = broken[0];
  for (const thing of broken) {
    show(thing);
    debris.burst(thing, dir, player.speed);
    if (weightOf(thing) > weightOf(heaviest)) heaviest = thing;
  }
  const weight = Math.min(1.8, weightOf(heaviest) + 0.15 * (broken.length - 1));
  player.jolt(weight);
  input.rumble(0.1 + 0.08 * weight, Math.min(1, 0.55 + 0.3 * weight));
}

function strike() {
  const dir = [-Math.sin(player.yaw), -Math.cos(player.yaw)];
  const broken = breakables.strike([player.x, player.y, player.z], dir);
  if (broken.length) landed(broken, dir);
}

// Before each step of the body: anything it is about to run into at ramming speed breaks.
function ram(body) {
  const speed = body.speed;
  const broken = breakables.ram(body, TUNING.tick);
  if (broken.length) landed(broken, [body.vx / speed, body.vz / speed]);
}

function restart() {
  const broken = street.breakables.filter((thing) => thing.broken);
  breakables.restore();
  for (const thing of broken) show(thing);
  debris.clear();
}
new TouchControls(document.getElementById('touch'), input);

function resize() {
  retro.resize(innerWidth, innerHeight);
  camera.aspect = sword.camera.aspect = retro.aspect;
  camera.updateProjectionMatrix();
  sword.camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// The start screen doubles as the pause screen. While it is up the player does not move.
let paused = true;
function pause() {
  paused = true;
  gate.classList.remove('hidden');
  if (document.pointerLockElement === canvas) document.exitPointerLock();
}
function resume() {
  paused = false;
  gate.classList.add('hidden');
}

// The two settings in the menu, worked by click, tap or (from the frame loop) the d-pad.
const lookSpeed = document.getElementById('look-speed'), invert = document.getElementById('invert');
function showSettings() {
  lookSpeed.textContent = `${settings.look.toFixed(2)}\u00d7`;
  invert.textContent = settings.invertY ? 'inverted' : 'normal';
}
const SETTERS = { slower: () => changeLookSpeed(-1), faster: () => changeLookSpeed(1), invert: toggleInvert };
function set(name) {
  SETTERS[name]();
  showSettings();
}
for (const button of gate.querySelectorAll('[data-set]')) {
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    set(button.dataset.set);
  });
}
showSettings();

// Everything on screen that names a control follows the device in use.
function showDevice(device, family) {
  document.body.dataset.device = device;
  applyPrompts(document, device, family);
}
input.onDeviceChange((device, family) => {
  showDevice(device, family);
  // A mouse cannot look around until the page has captured its pointer.
  if (device === 'keys' && document.pointerLockElement !== canvas) pause();
});
showDevice(input.device, input.family);
player.update(0, input.frame(0)); // place the camera behind the start screen

const lockRefused = () => {
  enterLine.textContent = 'The browser refused to capture the mouse here. Open this address in a normal browser window.';
};
// Phones dim and lock a screen nobody is touching, and Android can hide its bars and hold
// the screen sideways. iPhones offer a page neither; iPads lose controller buttons in full
// screen, so only Android is asked.
function settleIn() {
  if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {});
  if (!/Android/.test(navigator.userAgent) || document.fullscreenElement) return;
  document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    .then(() => screen.orientation.lock('landscape'))
    .catch(() => {});
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && !paused && navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {});
});
if (window.visualViewport) visualViewport.addEventListener('resize', resize);

gate.addEventListener('click', () => {
  if (input.device === 'touch') settleIn();
  if (input.device === 'keys') Promise.resolve(canvas.requestPointerLock()).catch(lockRefused);
  else resume();
});
document.addEventListener('pointerlockerror', lockRefused);
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement === canvas) resume();
  else if (input.device === 'keys') pause();
});

// Restart throws away where you are, so it takes two presses.
const RESTART_WINDOW = 2;
let restartArmed = 0;
const notice = document.getElementById('notice');
const stats = new URLSearchParams(location.search).has('stats') ? document.getElementById('stats') : null;
let frames = 0, statsAge = 0;

const outside = (p) => {
  const { min, max } = street.bounds;
  return p.x < min[0] || p.x > max[0] || p.y < min[1] || p.y > max[1] || p.z < min[2] || p.z > max[2];
};

let last = performance.now();
let readoutAge = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  atmosphere.uTime.value += dt;
  const intent = input.frame(dt);
  if (paused) {
    for (const name of Object.keys(SETTERS)) if (intent[name]) set(name);
    if (input.device === 'pad' && (intent.jump || intent.pause)) resume();
  } else if (intent.pause) {
    pause();
  } else {
    const confirmed = intent.restart && restartArmed > 0;
    if (intent.restart) restartArmed = confirmed ? 0 : RESTART_WINDOW;
    else restartArmed = Math.max(0, restartArmed - dt);
    notice.hidden = restartArmed === 0;
    if (confirmed) restart();
    player.update(dt, { ...intent, restart: confirmed }, ram);
    // Nothing in the level leads out of it; if a player gets out all the same, bring them back.
    if (outside(player)) player.respawn();
    if (intent.swing) sword.swing();
  }
  blendAtmosphere(airAround(street.zoneAt, player.x, player.y, player.z), dt);
  if (sword.update(dt, player)) strike();
  debris.update(dt);
  readoutAge += dt;
  if (readoutAge > 0.1) {
    readoutAge = 0;
    speedReadout.textContent = player.speed.toFixed(1);
  }
  // The look of speed: motes draw out into streaks, and lines show at the picture's edges
  // once the player is moving faster than a run the way they are looking.
  const { vx, vy, vz } = player.body;
  streak(vx, vy, vz);
  camera.getWorldDirection(ahead);
  const onward = vx * ahead.x + vy * ahead.y + vz * ahead.z;
  const wanted = Math.min(1, Math.max(0, (onward - RUSH_FROM) / (RUSH_FULL - RUSH_FROM)));
  rush += (wanted - rush) * (1 - Math.exp(-dt * 8));
  retro.render([[scene, camera], [sword.scene, sword.camera]], paused ? 0 : rush, atmosphere.uTime.value);
  if (stats) {
    frames++;
    statsAge += dt;
    if (statsAge >= 0.5) {
      stats.textContent = `${Math.round(frames / statsAge)} fps  ${(1000 * statsAge / frames).toFixed(1)} ms  ${retro.drawCalls} draws`;
      frames = statsAge = 0;
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.game = { player, body: player.body, sword, input, breakables, world, resume, camera, atmosphere, retro, TUNING };
