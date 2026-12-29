import * as THREE from 'three';

// One mesh per texture key from a MeshBuilder's accumulated triangles.
export function buildMeshes(builder, materialFor) {
  const out = new THREE.Group();
  for (const [key, g] of builder.groups) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2));
    geo.setAttribute('tint', new THREE.Float32BufferAttribute(g.tint, 3));
    geo.setIndex(g.idx);
    out.add(new THREE.Mesh(geo, materialFor(key)));
  }
  return out;
}
