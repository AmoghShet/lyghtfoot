import * as THREE from 'three';
import { atmosphere, SKY_GRADIENT_GLSL, NOISE_GLSL } from './atmosphere.js';

const MOON_DIR = new THREE.Vector3(0, 0.45, -1).normalize();

// Rotation-only view transform: the backdrop never translates, so it reads as infinitely far.
const BACKDROP_VERT = /* glsl */ `
varying vec3 vDir;
varying vec2 vUv;
void main() {
  vDir = position;
  vUv = uv;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
}
`;

const DOME_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uMoonDir;
varying vec3 vDir;
${SKY_GRADIENT_GLSL}
${NOISE_GLSL}
float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
void main() {
  vec3 d = normalize(vDir);
  vec3 col = skyGradient(d.y);

  vec2 cp = d.xz / (max(d.y, 0.0) + 0.22);
  float n = fbm(cp * vec2(0.55, 1.4) + vec2(uTime * 0.006, 0.0));
  float bands = step(0.48, n) + step(0.58, n) + step(0.68, n);
  col += uFogTint * 0.05 * bands * smoothstep(0.03, 0.14, d.y);

  vec3 cell = floor(d * 110.0);
  float star = step(0.9975, hash21(cell.xy + cell.z * 37.0)) * step(0.22, d.y) * (1.0 - step(0.5, bands));
  col = mix(col, vec3(0.86, 0.88, 0.80), star * 0.85);

  float m = dot(d, uMoonDir);
  float r = 0.105;
  col += uFogTint * 0.10 * smoothstep(cos(r * 2.6), cos(r), m);
  if (m > cos(r)) {
    vec3 right = normalize(cross(uMoonDir, vec3(0.0, 1.0, 0.0)));
    vec3 up = cross(right, uMoonDir);
    vec2 q = vec2(dot(d, right), dot(d, up)) / r;
    vec3 moon = mix(vec3(0.88, 0.88, 0.76), vec3(0.66, 0.68, 0.58), step(0.52, fbm(q * 2.6 + 4.0)));
    moon *= mix(1.0, 0.84, smoothstep(0.6, 1.0, length(q)));
    col = moon * mix(vec3(1.0), uFogTint, 0.5);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

const SKYLINE_FRAG = /* glsl */ `
uniform sampler2D map;
uniform float uRepeat;
uniform float uStrength;
varying vec3 vDir;
varying vec2 vUv;
${SKY_GRADIENT_GLSL}
void main() {
  if (texture2D(map, vec2(vUv.x * uRepeat, vUv.y)).a < 0.5) discard;
  float y = normalize(vDir).y;
  vec3 ink = vec3(0.10, 0.13, 0.10) * uFogTint;
  gl_FragColor = vec4(mix(skyGradient(y), ink, uStrength * smoothstep(-0.01, 0.07, y)), 1.0);
}
`;

function backdrop(geometry, fragmentShader, uniforms, renderOrder) {
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { uFogTint: atmosphere.uFogTint, ...uniforms },
      vertexShader: BACKDROP_VERT,
      fragmentShader,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = renderOrder;
  return mesh;
}

// A silhouette band of distant rooftops, in direction space (radius 1, y = tan(elevation)).
function skylineRing(map, height, repeat, strength, turn, renderOrder) {
  const geo = new THREE.CylinderGeometry(1, 1, height, 64, 1, true);
  geo.translate(0, height / 2 - 0.03, 0);
  geo.rotateY(turn);
  return backdrop(geo, SKYLINE_FRAG, { map: { value: map }, uRepeat: { value: repeat }, uStrength: { value: strength } }, renderOrder);
}

export function createSky(textures) {
  const group = new THREE.Group();
  group.add(backdrop(new THREE.BoxGeometry(2, 2, 2), DOME_FRAG, { uTime: atmosphere.uTime, uMoonDir: { value: MOON_DIR } }, -30));
  group.add(skylineRing(textures.skyline, 0.26, 5, 0.14, 0.4, -20));
  group.add(skylineRing(textures.skyline, 0.44, 3, 0.26, 2.1, -10));
  return group;
}
