import * as THREE from 'three';
import { LAMP_SLOTS } from './lamps.js';

// One mesh per texture key from a MeshBuilder's accumulated triangles.
export function buildMeshes(builder, materialFor) {
  const out = new THREE.Group();
  out.userData.byKey = new Map();
  for (const [key, g] of builder.groups) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
    geo.setAttribute('tint', new THREE.Float32BufferAttribute(g.tint, 3));
    if (g.lamps.length) {
      const slots = new THREE.InterleavedBuffer(new Float32Array(g.lamps), LAMP_SLOTS);
      geo.setAttribute('lampA', new THREE.InterleavedBufferAttribute(slots, 4, 0));
      geo.setAttribute('lampB', new THREE.InterleavedBufferAttribute(slots, 4, 4));
    }
    geo.setIndex(g.idx);
    const mesh = new THREE.Mesh(geo, materialFor(key));
    // See-through textures draw after the solid ones they sit in front of.
    if (mesh.material.defines && mesh.material.defines.CUTOUT) mesh.renderOrder = 1;
    out.add(mesh);
    out.userData.byKey.set(key, mesh);
  }
  return out;
}
