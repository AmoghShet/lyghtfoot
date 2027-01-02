import * as THREE from 'three';
import { ZONES } from './air.js';

// How fog thickens with distance. Its density is the zone's, times `low` at the ground
// and `high` from 14 m up; what is lit keeps `1 - lit` of itself however far it is.
export const FOG = { low: 1.3, high: 0.75, power: 1.4, lit: 0.72 };

export const atmosphere = {
  uFogTint: { value: new THREE.Vector3(...ZONES.timber.tint) },
  uFogDensity: { value: ZONES.timber.density },
  uAmbient: { value: ZONES.timber.ambient },
  uTime: { value: 0 },
};

export function blendAtmosphere(target, dt) {
  const k = 1 - Math.exp(-dt * 0.9);
  const tint = atmosphere.uFogTint.value;
  tint.x += (target.tint[0] - tint.x) * k;
  tint.y += (target.tint[1] - tint.y) * k;
  tint.z += (target.tint[2] - tint.z) * k;
  atmosphere.uFogDensity.value += (target.density - atmosphere.uFogDensity.value) * k;
  atmosphere.uAmbient.value += (target.ambient - atmosphere.uAmbient.value) * k;
}

// Fog blends toward this same gradient, so distant geometry dissolves into the sky
// without a seam: pale at street level, dark overhead.
export const SKY_GRADIENT_GLSL = /* glsl */ `
uniform vec3 uFogTint;
vec3 skyGradient(float y) {
  vec3 horizon = vec3(0.80, 0.79, 0.68);
  vec3 mid = vec3(0.38, 0.41, 0.35);
  vec3 zenith = vec3(0.11, 0.13, 0.11);
  vec3 c = mix(horizon, mid, smoothstep(0.05, 0.36, y));
  c = mix(c, zenith, smoothstep(0.30, 0.80, y));
  return c * uFogTint;
}
`;

export const NOISE_GLSL = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y);
}
`;
