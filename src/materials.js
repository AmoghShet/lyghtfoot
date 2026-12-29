import * as THREE from 'three';
import { atmosphere, SKY_GRADIENT_GLSL, NOISE_GLSL } from './atmosphere.js';

export const MAX_LAMPS = 16;

const lampUniforms = {
  uLampPos: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4(0, -1000, 0, 1)) },
  uLampCol: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector3()) },
};

export function setLamps(lamps) {
  if (lamps.length > MAX_LAMPS) throw new Error(`${lamps.length} lamps exceeds MAX_LAMPS (${MAX_LAMPS})`);
  lamps.forEach((l, i) => {
    lampUniforms.uLampPos.value[i].set(l.x, l.y, l.z, l.radius);
    lampUniforms.uLampCol.value[i].set(...l.color);
  });
}

const WORLD_VERT = /* glsl */ `
attribute vec3 tint;
varying vec2 vUv;
varying vec3 vTint;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vTint = tint;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const WORLD_FRAG = /* glsl */ `
uniform sampler2D map;
uniform vec4 uLampPos[MAX_LAMPS];
uniform vec3 uLampCol[MAX_LAMPS];
uniform float uFogDensity;
uniform float uAmbient;
uniform float uEmissive;
varying vec2 vUv;
varying vec3 vTint;
varying vec3 vWorld;
${SKY_GRADIENT_GLSL}
${NOISE_GLSL}
void main() {
  vec4 tex = texture2D(map, vUv);
  if (tex.a < 0.5) discard;
  vec3 col = tex.rgb * vTint;

  if (uEmissive < 0.5) {
    vec2 wp = vWorld.xz + vWorld.y * vec2(0.37, 0.23);
    float wash = vnoise(wp * 0.11) * 0.7 + vnoise(wp * 0.45) * 0.3;
    wash = floor(wash * 5.0) / 4.0;
    vec3 light = vec3(uAmbient * mix(0.62, 1.06, clamp(wash, 0.0, 1.0)));
    for (int i = 0; i < MAX_LAMPS; i++) {
      float a = clamp(1.0 - distance(uLampPos[i].xyz, vWorld) / uLampPos[i].w, 0.0, 1.0);
      a = floor(a * a * 5.0 + 0.5) / 5.0;
      light += uLampCol[i] * a;
    }
    col *= light;
  }

  vec3 toFrag = vWorld - cameraPosition;
  float dist = length(toFrag);
  float density = uFogDensity * mix(1.3, 0.75, smoothstep(0.0, 14.0, vWorld.y));
  float fog = 1.0 - exp(-pow(dist * density, 1.4));
  fog *= mix(1.0, 0.72, uEmissive);
  gl_FragColor = vec4(mix(col, skyGradient(toFrag.y / dist), fog), 1.0);
}
`;

export function createWorldMaterial(map, emissive) {
  return new THREE.ShaderMaterial({
    defines: { MAX_LAMPS },
    uniforms: {
      map: { value: map },
      uEmissive: { value: emissive ? 1 : 0 },
      uFogTint: atmosphere.uFogTint,
      uFogDensity: atmosphere.uFogDensity,
      uAmbient: atmosphere.uAmbient,
      ...lampUniforms,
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
