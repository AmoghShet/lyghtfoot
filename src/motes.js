import * as THREE from 'three';
import { atmosphere } from './atmosphere.js';
import { mulberry32 } from './rng.js';

const COUNT = 520;

// Where a mote is: drifting, and wrapped into a box centred on the camera so the field
// is endless.
const PLACE = /* glsl */ `
attribute vec3 seed;
uniform float uTime;
uniform vec3 uBox;
vec3 place() {
  vec3 p = seed * uBox;
  p.x += sin(uTime * 0.3 + seed.y * 20.0) * 0.5;
  p.y -= uTime * 0.22 * (0.5 + seed.x);
  p.z += uTime * 0.12;
  return mod(p - cameraPosition, uBox) - uBox * 0.5 + cameraPosition;
}
`;

const VERT = /* glsl */ `
${PLACE}
void main() {
  vec4 mv = viewMatrix * vec4(place(), 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = -mv.z < 3.5 ? 2.0 : 1.0;
}
`;

const FRAG = /* glsl */ `
uniform vec3 uFogTint;
void main() {
  gl_FragColor = vec4(vec3(0.84, 0.85, 0.76) * uFogTint, 0.75);
}
`;

// At speed each mote draws out into a short line that reaches from it back toward the
// eye, against the way the eye is going. (Drawn the other way, as the trail of where the
// mote had just been, it reads as running away from the eye.) `tail` is 0 at the mote and
// 1 at the far end of its streak; `uStreak` is that whole streak, in metres.
const STREAK_VERT = /* glsl */ `
${PLACE}
attribute float tail;
uniform vec3 uStreak;
varying float vTail;
void main() {
  vTail = tail;
  gl_Position = projectionMatrix * viewMatrix * vec4(place() + uStreak * tail, 1.0);
}
`;

const STREAK_FRAG = /* glsl */ `
uniform vec3 uFogTint;
varying float vTail;
void main() {
  gl_FragColor = vec4(vec3(0.84, 0.85, 0.76) * uFogTint, 0.32 * (1.0 - vTail));
}
`;

const STREAK_FROM = 12, STREAK_FULL = 22;    // m/s: where streaks begin (the top of a good slide), and where they are longest
const STREAK_SECONDS = 0.016;                // the longest streak is this much of the eye's travel

// Returns the motes, and `streak(vx, vy, vz)` to tell them how fast the eye is moving.
export function createMotes() {
  const rng = mulberry32(42);
  const seeds = new Float32Array(COUNT * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = rng();
  const uniforms = {
    uTime: atmosphere.uTime, uFogTint: atmosphere.uFogTint,
    uBox: { value: new THREE.Vector3(26, 12, 26) }, uStreak: { value: new THREE.Vector3() },
  };
  const dots = new THREE.BufferGeometry();
  dots.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(COUNT * 3), 3));
  dots.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 3));
  const points = new THREE.Points(dots, new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false }));

  // Two ends to every streak, both at the same mote.
  const ends = new Float32Array(COUNT * 6), tails = new Float32Array(COUNT * 2);
  for (let i = 0; i < COUNT; i++) {
    ends.set(seeds.subarray(i * 3, i * 3 + 3), i * 6);
    ends.set(seeds.subarray(i * 3, i * 3 + 3), i * 6 + 3);
    tails[i * 2 + 1] = 1;
  }
  const lines = new THREE.BufferGeometry();
  lines.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(COUNT * 6), 3));
  lines.setAttribute('seed', new THREE.Float32BufferAttribute(ends, 3));
  lines.setAttribute('tail', new THREE.Float32BufferAttribute(tails, 1));
  const streaks = new THREE.LineSegments(lines, new THREE.ShaderMaterial({ uniforms, vertexShader: STREAK_VERT, fragmentShader: STREAK_FRAG, transparent: true, depthWrite: false }));

  const motes = new THREE.Group();
  motes.add(points, streaks);
  for (const part of motes.children) part.frustumCulled = false;
  const streak = (vx, vy, vz) => {
    const speed = Math.hypot(vx, vy, vz);
    // A square root, so that they are there soon after they begin: on a straight ramp a
    // slide's half metre a second over the threshold would draw a single pixel.
    const share = Math.sqrt(Math.min(1, Math.max(0, (speed - STREAK_FROM) / (STREAK_FULL - STREAK_FROM))));
    uniforms.uStreak.value.set(vx, vy, vz).multiplyScalar(-STREAK_SECONDS * share);
    streaks.visible = share > 0;
  };
  return { motes, streak };
}
