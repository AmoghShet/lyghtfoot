import * as THREE from 'three';
import { RetroRenderer } from './renderer.js';
import { createTextures } from './textures.js';
import { createWorldMaterial, setLamps } from './materials.js';
import { buildMeshes } from './meshes.js';
import { CollisionWorld } from './collision.js';
import { TUNING } from './tuning.js';
import { atmosphere, blendAtmosphere } from './atmosphere.js';
import { createSky } from './sky.js';
import { createMotes } from './motes.js';
import { buildStreet } from './street.js';
import { Player } from './player.js';
import { Sword } from './sword.js';
import { TouchControls } from './touch.js';

const EMISSIVE = new Set(['glassRed', 'rose', 'furnace', 'lampGlass']);

const canvas = document.getElementById('view');
const gate = document.getElementById('gate');
const hint = document.getElementById('hint');
const speedReadout = document.getElementById('speed');
const retro = new RetroRenderer(canvas);
const textures = createTextures();

const materials = new Map();
function materialFor(key) {
  let material = materials.get(key);
  if (!material) {
    if (!textures[key]) throw new Error(`No texture named "${key}"`);
    material = createWorldMaterial(textures[key], EMISSIVE.has(key));
    materials.set(key, material);
  }
  return material;
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(78, 1, 0.1, 400);
camera.rotation.order = 'YXZ';

const street = buildStreet();
scene.add(createSky(textures));
scene.add(buildMeshes(street.mesh, materialFor));
setLamps(street.lamps);
for (const halo of street.halos) {
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: textures.halo,
      color: new THREE.Color().setRGB(...halo.color),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    }),
  );
  sprite.position.set(halo.x, halo.y, halo.z);
  sprite.scale.setScalar(halo.size);
  scene.add(sprite);
}
scene.add(createMotes());

const player = new Player(camera, canvas, new CollisionWorld(street.brushes), street.spawn);
const sword = new Sword(textures, canvas);

function resize() {
  retro.resize(innerWidth, innerHeight);
  camera.aspect = sword.camera.aspect = retro.aspect;
  camera.updateProjectionMatrix();
  sword.camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// A phone or tablet plays with on-screen controls; anything with a mouse captures the
// pointer so that moving it turns the view.
const onTouch = matchMedia('(pointer: coarse)').matches
  || (navigator.maxTouchPoints > 0 && /Mobi|Android/i.test(navigator.userAgent));
document.body.classList.toggle('touch', onTouch);
if (onTouch) {
  new TouchControls(document.getElementById('touch'), player, sword);
  gate.addEventListener('click', () => gate.classList.add('hidden'));
} else {
  const lockRefused = () => {
    hint.textContent = 'Blocked';
    hint.nextElementSibling.textContent = 'the browser refused to capture the mouse here; open this address in a normal browser window';
  };
  document.addEventListener('pointerlockerror', lockRefused);
  gate.addEventListener('click', () => Promise.resolve(canvas.requestPointerLock()).catch(lockRefused));
  document.addEventListener('pointerlockchange', () => {
    gate.classList.toggle('hidden', document.pointerLockElement === canvas);
  });
}

let last = performance.now();
let readoutAge = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  atmosphere.uTime.value += dt;
  player.update(dt);
  blendAtmosphere(street.zoneAt(player.x, player.y, player.z), dt);
  sword.update(dt, player);
  readoutAge += dt;
  if (readoutAge > 0.1) {
    readoutAge = 0;
    speedReadout.textContent = player.speed.toFixed(1);
  }
  retro.render([[scene, camera], [sword.scene, sword.camera]]);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.game = { player, body: player.body, sword, camera, atmosphere, retro, TUNING };
