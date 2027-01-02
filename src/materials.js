import * as THREE from 'three';
import { atmosphere, FOG, SKY_GRADIENT_GLSL, NOISE_GLSL } from './atmosphere.js';
import { LAMP_BANDS } from './lamps.js';

// Every lamp in the level, one texel column each: row 0 is position and radius, row 1 is
// colour. Surfaces carry the numbers of the lamps that reach them.
const uLamps = { value: null };

export function setLamps(lamps) {
  const width = Math.max(1, lamps.length);
  const data = new Float32Array(width * 2 * 4);
  lamps.forEach((l, i) => {
    data.set([l.x, l.y, l.z, l.radius], i * 4);
    data.set([...l.color, 0], (width + i) * 4);
  });
  const texture = new THREE.DataTexture(data, width, 2, THREE.RGBAFormat, THREE.FloatType);
  texture.needsUpdate = true;
  uLamps.value = texture;
}

const WORLD_VERT = /* glsl */ `
attribute vec3 tint;
attribute vec4 lampA;
attribute vec4 lampB;
varying vec2 vUv;
varying vec3 vTint;
varying vec3 vWorld;
flat varying vec4 vLampA;
flat varying vec4 vLampB;
void main() {
  vUv = uv;
  vTint = tint;
  vLampA = lampA;
  vLampB = lampB;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const WORLD_FRAG = /* glsl */ `
uniform sampler2D map;
uniform highp sampler2D uLamps;
uniform float uFogDensity;
uniform float uAmbient;
uniform float uEmissive;
varying vec2 vUv;
varying vec3 vTint;
varying vec3 vWorld;
flat varying vec4 vLampA;
flat varying vec4 vLampB;
${SKY_GRADIENT_GLSL}
${NOISE_GLSL}
vec3 lampLight(float slot) {
  if (slot < -0.5) return vec3(0.0);
  int i = int(slot + 0.5);
  vec4 lamp = texelFetch(uLamps, ivec2(i, 0), 0);
  float a = clamp(1.0 - distance(lamp.xyz, vWorld) / lamp.w, 0.0, 1.0);
  a = floor(a * a * LAMP_BANDS + 0.5) / LAMP_BANDS;
  return texelFetch(uLamps, ivec2(i, 1), 0).rgb * a;
}
void main() {
  vec4 tex = texture2D(map, vUv);
  #ifdef CUTOUT
  if (tex.a < 0.5) discard;
  #endif
  vec3 col = tex.rgb * vTint;

  if (uEmissive < 0.5) {
    vec2 wp = vWorld.xz + vWorld.y * vec2(0.37, 0.23);
    float wash = vnoise(wp * 0.11) * 0.7 + vnoise(wp * 0.45) * 0.3;
    wash = floor(wash * 5.0) / 4.0;
    vec3 light = vec3(uAmbient * mix(0.62, 1.06, clamp(wash, 0.0, 1.0)));
    for (int k = 0; k < 4; k++) light += lampLight(vLampA[k]) + lampLight(vLampB[k]);
    col *= light;
  }

  vec3 toFrag = vWorld - cameraPosition;
  float dist = length(toFrag);
  float density = uFogDensity * mix(${FOG.low.toFixed(3)}, ${FOG.high.toFixed(3)}, smoothstep(0.0, 14.0, vWorld.y));
  float fog = 1.0 - exp(-pow(dist * density, ${FOG.power.toFixed(3)}));
  fog *= mix(1.0, ${FOG.lit.toFixed(3)}, uEmissive);
  gl_FragColor = vec4(mix(col, skyGradient(toFrag.y / dist), fog), 1.0);
}
`;

// `cutout` is for textures with see-through parts. Everything else is drawn without the
// discard test, which lets phone graphics chips skip surfaces hidden behind others.
export function createWorldMaterial(map, emissive, cutout) {
  return new THREE.ShaderMaterial({
    defines: cutout ? { LAMP_BANDS: LAMP_BANDS.toFixed(1), CUTOUT: 1 } : { LAMP_BANDS: LAMP_BANDS.toFixed(1) },
    uniforms: {
      map: { value: map },
      uEmissive: { value: emissive ? 1 : 0 },
      uFogTint: atmosphere.uFogTint,
      uFogDensity: atmosphere.uFogDensity,
      uAmbient: atmosphere.uAmbient,
      uLamps,
    },
    vertexShader: WORLD_VERT,
    fragmentShader: WORLD_FRAG,
    side: THREE.DoubleSide,
  });
}

const HELD_VERT = /* glsl */ `
attribute vec3 tint;
varying vec2 vUv;
varying vec3 vTint;
void main() {
  vUv = uv;
  vTint = tint;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const HELD_FRAG = /* glsl */ `
uniform sampler2D map;
uniform vec3 uFogTint;
uniform float uAmbient;
varying vec2 vUv;
varying vec3 vTint;
void main() {
  vec3 col = texture2D(map, vUv).rgb * vTint;
  gl_FragColor = vec4(col * mix(vec3(1.0), uFogTint, 0.5) * (0.72 + 0.36 * uAmbient), 1.0);
}
`;

// Unfogged, for things held in front of the camera; still follows the zone's light.
export function createHeldMaterial(map) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, uFogTint: atmosphere.uFogTint, uAmbient: atmosphere.uAmbient },
    vertexShader: HELD_VERT,
    fragmentShader: HELD_FRAG,
    side: THREE.DoubleSide,
  });
}
