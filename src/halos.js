import * as THREE from 'three';

const VERT = /* glsl */ `
attribute vec3 centre;
attribute vec3 glow;
attribute float size;
varying vec2 vUv;
varying vec3 vGlow;
void main() {
  vUv = uv;
  vGlow = glow;
  vec4 at = viewMatrix * vec4(centre, 1.0);
  at.xy += position.xy * size;
  gl_Position = projectionMatrix * at;
}
`;

const FRAG = /* glsl */ `
uniform sampler2D map;
varying vec2 vUv;
varying vec3 vGlow;
void main() {
  vec4 tex = texture2D(map, vUv);
  gl_FragColor = vec4(tex.rgb * tex.a * vGlow, 1.0);
}
`;

// The soft glow round every lamp: flat squares that always face the camera, all drawn
// in one go however many lamps the level has.
export function createHalos(halos, map) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.setAttribute('centre', new THREE.InstancedBufferAttribute(new Float32Array(halos.flatMap((h) => [h.x, h.y, h.z])), 3));
  geometry.setAttribute('glow', new THREE.InstancedBufferAttribute(new Float32Array(halos.flatMap((h) => h.color)), 3));
  geometry.setAttribute('size', new THREE.InstancedBufferAttribute(new Float32Array(halos.map((h) => h.size)), 1));
  geometry.instanceCount = halos.length;
  const material = new THREE.ShaderMaterial({
    uniforms: { map: { value: map } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const mesh = new THREE.Mesh(geometry, material);
  // The squares are placed in the shader, so the mesh has no bounds of its own to cull by.
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}
