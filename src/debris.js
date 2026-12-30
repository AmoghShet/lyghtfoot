import * as THREE from 'three';
import { TUNING as T } from './tuning.js';

const LIFE = 2.4;        // seconds before the pieces are cleared away
const FADE = 0.5;        // the last of that, over which they shrink to nothing
const FLING = 4;         // m/s along the stroke, before the swordsman's own speed is added
const BURST = 3.2;       // m/s outward from the middle of what broke
const MOST = 260;        // pieces in the air at once; the oldest go first

// A piece is a box. Its faces are shaded as the world's are (there is no light at run
// time), in three depths of colour so that the pieces of one thing are not all alike.
const blocks = [1.05, 0.85, 0.66].map((shade) => {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const tint = [];
  for (const face of [0.92, 0.82, 1, 0.55, 0.78, 0.88]) for (let i = 0; i < 4; i++) tint.push(face * shade, face * shade, face * shade);
  geometry.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
  return geometry;
});
const rand = (a, b) => a + Math.random() * (b - a);

// The pieces of something just broken. Boards and splinters burst outward from where it
// stood, are carried along the stroke with the speed of whoever broke it, fall, strike
// the ground it stood on, skid and lie there a moment, then are cleared away. They are
// not collided with.
export class Debris {
  // `materials` is { wood, cloth }: what the pieces of each kind of thing are drawn with.
  constructor(scene, materials) {
    this.scene = scene;
    this.materials = materials;
    this.pieces = [];
  }

  add(material, at, size, velocity, floor) {
    if (this.pieces.length >= MOST) this.scene.remove(this.pieces.shift().mesh);
    const mesh = new THREE.Mesh(blocks[(Math.random() * blocks.length) | 0], material);
    mesh.position.set(...at);
    mesh.scale.set(...size);
    mesh.rotation.set(rand(0, 6.28), rand(0, 6.28), rand(0, 6.28));
    this.scene.add(mesh);
    this.pieces.push({ mesh, size, floor, age: 0, v: velocity, spin: [rand(-11, 11), rand(-6, 6), rand(-11, 11)], lying: false });
  }

  // Breaks `thing` (its box is min..max) along the level direction `dir` ([x, z]);
  // `carry` is how fast whoever broke it was moving.
  burst(thing, dir, carry) {
    const { min, max } = thing;
    const span = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    const mid = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    const volume = span[0] * span[1] * span[2], longest = Math.max(...span);
    const cloth = thing.kind === 'cloth';
    const material = cloth ? this.materials.cloth : this.materials.wood;
    const along = FLING + carry * 0.7;
    const thrown = (at, lift) => {
      const out = [at[0] - mid[0], at[2] - mid[2]], l = Math.hypot(...out) || 1, push = rand(0.3, 1) * BURST;
      return [dir[0] * along * rand(0.5, 1.2) + (out[0] / l) * push, rand(1, lift), dir[1] * along * rand(0.5, 1.2) + (out[1] / l) * push];
    };
    const anywhere = () => [rand(min[0], max[0]), rand(min[1], max[1]), rand(min[2], max[2])];
    // The big pieces: boards as long as the thing allows, or rags of sacking.
    const boards = Math.round(Math.min(26, 8 + volume * 9));
    for (let i = 0; i < boards; i++) {
      const at = anywhere();
      const size = cloth ? [rand(0.14, 0.3), 0.02, rand(0.14, 0.3)] : [rand(0.07, 0.16), rand(0.25, Math.min(1.1, longest * 0.8)), rand(0.025, 0.05)];
      this.add(material, at, size, thrown(at, 5), min[1]);
    }
    // And the small ones, which go further and faster.
    for (let i = 0; i < boards; i++) {
      const at = anywhere(), s = rand(0.03, 0.08);
      const v = thrown(at, 7);
      this.add(material, at, [s, s * rand(1, 3), s * 0.6], [v[0] * 1.5, v[1], v[2] * 1.5], min[1]);
    }
  }

  update(dt) {
    for (const p of this.pieces) {
      p.age += dt;
      const m = p.mesh;
      if (!p.lying) {
        p.v[1] -= T.gravity * dt;
        m.position.x += p.v[0] * dt;
        m.position.y += p.v[1] * dt;
        m.position.z += p.v[2] * dt;
        m.rotation.x += p.spin[0] * dt;
        m.rotation.y += p.spin[1] * dt;
        m.rotation.z += p.spin[2] * dt;
        const rest = p.floor + 0.03;
        if (m.position.y < rest && p.v[1] < 0) {
          // It lands: one short bounce, then it skids and lies flat.
          m.position.y = rest;
          if (p.v[1] < -3) {
            p.v[1] *= -0.28;
            p.v[0] *= 0.55;
            p.v[2] *= 0.55;
            p.spin = p.spin.map((s) => s * 0.4);
          } else {
            p.lying = true;
            m.rotation.x = Math.PI / 2;
            m.rotation.z = 0;
          }
        }
      }
      const left = LIFE - p.age;
      if (left < FADE) m.scale.set(...p.size.map((s) => s * Math.max(0, left / FADE)));
    }
    while (this.pieces.length && this.pieces[0].age >= LIFE) this.scene.remove(this.pieces.shift().mesh);
  }

  clear() {
    for (const p of this.pieces) this.scene.remove(p.mesh);
    this.pieces = [];
  }
}
