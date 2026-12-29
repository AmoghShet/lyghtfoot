import * as THREE from 'three';
import { atmosphere } from './atmosphere.js';
import { mulberry32 } from './rng.js';

const COUNT = 520;

const VERT = /* glsl */ `
attribute vec3 seed;
uniform float uTime;
uniform vec3 uBox;
void main() {
  vec3 p = seed * uBox;
  p.x += sin(uTime * 0.3 + seed.y * 20.0) * 0.5;
  p.y -= uTime * 0.22 * (0.5 + seed.x);
  p.z += uTime * 0.12;
  // Wrap into a box centred on the camera so the field is endless.
  p = mod(p - cameraPosition, uBox) - uBox * 0.5 + cameraPosition;
  vec4 mv = viewMatrix * vec4(p, 1.0);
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

export function createMotes() {
  const rng = mulberry32(42);
  const seeds = new Float32Array(COUNT * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = rng();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(COUNT * 3), 3));
  geo.setAttribute('seed', new THREE.Float32BufferAttribute(seeds, 3));
  const points = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { uTime: atmosphere.uTime, uFogTint: atmosphere.uFogTint, uBox: { value: new THREE.Vector3(26, 12, 26) } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
    }),
  );
  points.frustumCulled = false;
  return points;
}
