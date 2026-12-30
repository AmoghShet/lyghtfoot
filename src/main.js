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
import { Doors } from './doors.js';
import { Debris } from './debris.js';
import { settings, changeLookSpeed, toggleInvert } from './settings.js';

const SWORD_REACH = 2.6;   // metres from the eye that a stroke carries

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
for (const chunk of street.chunks) scene.add(buildMeshes(onSheets(chunk, textures.rects), materialFor));
setLamps(street.lamps);
scene.add(createHalos(street.halos, textures.halo));
scene.add(createMotes());

const input = new Input(canvas);
const world = new CollisionWorld(street.brushes);
const player = new Player(camera, world, street.spawn);
const sword = new Sword(textures);
const doors = new Doors(world, street.doors);
const debris = new Debris(scene, createHeldMaterial(textures.plank));
// A door is drawn until it breaks; a gate it bars is drawn shut until then and open after.
function showDoor(door) {
  door.view.visible = !door.broken;
  for (const gate of door.releases) {
    gate.view.visible = !door.broken;
    gate.openView.visible = door.broken;
  }
}
for (const door of street.doors) {
  door.view = buildMeshes(onSheets(door.mesh, textures.rects), materialFor);
  scene.add(door.view);
  for (const gate of door.releases) {
    gate.view = buildMeshes(onSheets(gate.mesh, textures.rects), materialFor);
    gate.openView = buildMeshes(onSheets(gate.opened, textures.rects), materialFor);
    scene.add(gate.view, gate.openView);
  }
  showDoor(door);
}

const aim = new THREE.Vector3();
function strike() {
  camera.getWorldDirection(aim);
  const dir = [aim.x, aim.y, aim.z];
  const door = doors.strike([camera.position.x, camera.position.y, camera.position.z], dir, SWORD_REACH);
  if (!door) return;
  showDoor(door);
  debris.burst(door.brush.min, door.brush.max, dir, player.speed);
  player.jolt();
  input.rumble(0.12, 0.8);
}

function restart() {
  doors.restore();
  for (const door of street.doors) showDoor(door);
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
    player.update(dt, { ...intent, restart: confirmed });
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
  retro.render([[scene, camera], [sword.scene, sword.camera]]);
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

window.game = { player, body: player.body, sword, input, doors, world, resume, camera, atmosphere, retro, TUNING };
