import * as THREE from 'three';

export const ZONES = {
  timber: { tint: [0.84, 0.95, 0.84], density: 0.03, ambient: 0.8 },
  plaza: { tint: [1.0, 0.98, 0.9], density: 0.026, ambient: 0.95 },
  alley: { tint: [0.6, 0.6, 0.56], density: 0.034, ambient: 0.55 },
  nave: { tint: [0.74, 0.66, 0.56], density: 0.012, ambient: 0.42 },
  hall: { tint: [0.78, 0.7, 0.58], density: 0.016, ambient: 0.45 },
  crypt: { tint: [0.62, 0.66, 0.62], density: 0.03, ambient: 0.34 },
  forge: { tint: [0.92, 0.62, 0.42], density: 0.018, ambient: 0.48 },
  yard: { tint: [0.9, 0.8, 0.66], density: 0.03, ambient: 0.72 },
  grave: { tint: [0.72, 0.84, 0.86], density: 0.036, ambient: 0.62 },
  market: { tint: [0.9, 0.96, 0.84], density: 0.028, ambient: 0.85 },
  cloister: { tint: [0.8, 0.9, 0.82], density: 0.03, ambient: 0.7 },
};

export const atmosphere = {
  uFogTint: { value: new THREE.Vector3(...ZONES.timber.tint) },
  uFogDensity: { value: ZONES.timber.density },
  uAmbient: { value: ZONES.timber.ambient },
  uTime: { value: 0 },
};

export function blendAtmosphere(zoneName, dt) {
  const zone = ZONES[zoneName];
  if (!zone) throw new Error(`Unknown zone "${zoneName}"`);
  const k = 1 - Math.exp(-dt * 1.8);
  const tint = atmosphere.uFogTint.value;
  tint.x += (zone.tint[0] - tint.x) * k;
  tint.y += (zone.tint[1] - tint.y) * k;
  tint.z += (zone.tint[2] - tint.z) * k;
  atmosphere.uFogDensity.value += (zone.density - atmosphere.uFogDensity.value) * k;
  atmosphere.uAmbient.value += (zone.ambient - atmosphere.uAmbient.value) * k;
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
