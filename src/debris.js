import * as THREE from 'three';
import { TUNING as T } from './tuning.js';

const SHARDS = 16;
const LIFE = 1.3;        // seconds before the pieces are cleared away
const FLING = 5.5;       // m/s along the stroke
const SCATTER = 3;       // m/s of random spread

const plane = new THREE.PlaneGeometry(1, 1);

// The pieces of something just broken: flat boards flung along the stroke, falling and
// tumbling, then cleared away. They are not collided with.
export class Debris {
  constructor(scene, material) {
    this.scene = scene;
    this.material = material;
    this.bursts = [];
  }

  // Scatters boards from all over the box min..max, thrown along the unit vector `dir`.
  burst(min, max, dir, carry) {
    const group = new THREE.Group();
    const shards = [];
    for (let i = 0; i < SHARDS; i++) {
      const mesh = new THREE.Mesh(plane, this.material);
      mesh.position.set(
        min[0] + Math.random() * (max[0] - min[0]),
        min[1] + Math.random() * (max[1] - min[1]),
        min[2] + Math.random() * (max[2] - min[2]),
      );
      mesh.scale.set(0.16 + Math.random() * 0.22, 0.5 + Math.random() * 0.6, 1);
      mesh.rotation.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
      const push = FLING * (0.5 + Math.random()) + carry;
      shards.push({
        mesh,
        vx: dir[0] * push + (Math.random() - 0.5) * SCATTER,
        vy: dir[1] * push + Math.random() * SCATTER,
        vz: dir[2] * push + (Math.random() - 0.5) * SCATTER,
        spinX: (Math.random() - 0.5) * 14,
        spinZ: (Math.random() - 0.5) * 14,
      });
      group.add(mesh);
    }
    this.scene.add(group);
    this.bursts.push({ group, shards, age: 0 });
  }

  update(dt) {
    for (const burst of this.bursts) {
      burst.age += dt;
      for (const s of burst.shards) {
        s.vy -= T.gravity * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.mesh.rotation.x += s.spinX * dt;
        s.mesh.rotation.z += s.spinZ * dt;
      }
      if (burst.age >= LIFE) this.scene.remove(burst.group);
    }
    this.bursts = this.bursts.filter((b) => b.age < LIFE);
  }

  clear() {
    for (const burst of this.bursts) this.scene.remove(burst.group);
    this.bursts = [];
  }
}
