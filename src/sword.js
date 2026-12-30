import * as THREE from 'three';
import { MeshBuilder } from './meshbuilder.js';
import { createHeldMaterial } from './materials.js';
import { buildMeshes } from './meshes.js';

const REST = { px: 0.44, py: -0.62, pz: -0.72, rx: -0.38, rz: 0.5 };
const SWING_SECONDS = 0.42;
const CUT_FROM = 0.1;       // the blade cuts between these two shares of the swing: from
const CUT_TO = 0.62;        // the moment it starts forward until it has begun to come back
const AGAIN_FROM = 0.5;     // a press this late in a swing is kept, and starts the next
const BLADE_LENGTH = 1.06;
const TRAIL = 6;

const smooth = (a, b, t) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

// Modelled along +Y from the guard; diamond cross-section so it never goes edge-on.
function buildSword(b) {
  const wBase = 0.031, wShoulder = 0.022, yShoulder = 0.96, thick = 0.007;
  const v = yShoulder / BLADE_LENGTH;
  for (const z of [thick, -thick]) {
    b.quad('blade', [-wBase, 0, 0], [0, 0, z], [0, yShoulder, z], [-wShoulder, yShoulder, 0], [0, 0, 0.5, v]);
    b.quad('blade', [0, 0, z], [wBase, 0, 0], [wShoulder, yShoulder, 0], [0, yShoulder, z], [0.5, 0, 1, v]);
    b.tri('blade', [-wShoulder, yShoulder, 0], [0, yShoulder, z], [0, BLADE_LENGTH, 0], [[0, v], [0.5, v], [0.25, 1]]);
    b.tri('blade', [0, yShoulder, z], [wShoulder, yShoulder, 0], [0, BLADE_LENGTH, 0], [[0.5, v], [1, v], [0.75, 1]]);
  }
  const STEEL = [0.24, 0.26, 0.24], GRIP = [0.13, 0.11, 0.09];
  b.box('flat', [-0.13, -0.03, -0.02], [0.13, 0, 0.02], { tint: STEEL, bottom: true });
  b.box('flat', [-0.15, -0.075, -0.018], [-0.11, -0.01, 0.018], { tint: STEEL, bottom: true });
  b.box('flat', [0.11, -0.075, -0.018], [0.15, -0.01, 0.018], { tint: STEEL, bottom: true });
  b.box('flat', [-0.017, -0.2, -0.015], [0.017, -0.03, 0.015], { tint: GRIP });
  b.box('flat', [-0.03, -0.25, -0.02], [0.03, -0.2, 0.02], { tint: STEEL, bottom: true });
}

export class Sword {
  constructor(textures) {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.01, 10);
    this.time = 0;
    this.swingT = -1;
    this.again = false;
    this.history = [];

    const b = new MeshBuilder();
    buildSword(b);
    this.pivot = buildMeshes(b, (key) => {
      if (!textures[key]) throw new Error(`No texture named "${key}"`);
      return createHeldMaterial(textures[key]);
    });
    this.scene.add(this.pivot);

    this.trailPos = new Float32Array(TRAIL * 6);
    this.trailAlpha = new Float32Array(TRAIL * 2);
    const index = [];
    for (let i = 0; i < TRAIL - 1; i++) {
      const a = i * 2;
      index.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.trailPos, 3));
    geo.setAttribute('alpha', new THREE.BufferAttribute(this.trailAlpha, 1));
    geo.setIndex(index);
    this.trail = new THREE.Mesh(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: 'attribute float alpha; varying float vAlpha; void main() { vAlpha = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying float vAlpha; void main() { gl_FragColor = vec4(0.95, 0.97, 0.92, vAlpha); }',
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.trail.frustumCulled = false;
    this.trail.visible = false;
    this.scene.add(this.trail);

  }

  swing() {
    if (this.swingT < 0) this.swingT = 0;
    else if (this.swingT >= AGAIN_FROM) this.again = true;
  }

  // Returns true while the blade is cutting.
  update(dt, player) {
    this.time += dt;
    let cutting = false;
    let { px, py, pz, rx, rz } = REST;
    px += player.bobX * 0.5;
    py += player.bobY * 0.45 + Math.sin(this.time * 1.4) * 0.004;
    // Stays upright while the view leans on a wall; drops away while pulling up.
    rz -= player.roll * 0.8;
    py -= 0.16 * player.mantleLift;
    rx -= 0.25 * player.mantleLift;

    let slashing = false;
    if (this.swingT >= 0) {
      this.swingT += dt / SWING_SECONDS;
      cutting = this.swingT >= CUT_FROM && this.swingT < CUT_TO;
      if (this.swingT >= 1) {
        this.swingT = this.again ? 0 : -1;
        this.again = false;
      } else {
        const t = this.swingT;
        const wind = smooth(0, 0.1, t), slash = smooth(0.08, 0.42, t), recover = smooth(0.55, 1, t);
        const pre = wind * (1 - slash), amt = slash * (1 - recover);
        rz += -0.5 * pre + 0.75 * amt;
        rx += 0.1 * pre - 0.12 * amt;
        px += 0.04 * pre - 0.36 * amt;
        py += 0.2 * pre + 0.4 * amt;
        slashing = t > 0.08 && t < 0.58;
      }
    }
    this.pivot.position.set(px, py, pz);
    this.pivot.rotation.set(rx, 0, rz);
    this.updateTrail(slashing);
    return cutting;
  }

  updateTrail(active) {
    if (!active) {
      this.history.length = 0;
      this.trail.visible = false;
      return;
    }
    this.pivot.updateMatrix();
    this.history.unshift([
      new THREE.Vector3(0, 0.4, 0).applyMatrix4(this.pivot.matrix),
      new THREE.Vector3(0, BLADE_LENGTH, 0).applyMatrix4(this.pivot.matrix),
    ]);
    if (this.history.length > TRAIL) this.history.length = TRAIL;
    const n = this.history.length;
    for (let i = 0; i < TRAIL; i++) {
      const [base, tip] = this.history[Math.min(i, n - 1)];
      this.trailPos.set([base.x, base.y, base.z, tip.x, tip.y, tip.z], i * 6);
      const a = i < n ? Math.pow(1 - i / TRAIL, 2) * 0.5 : 0;
      this.trailAlpha[i * 2] = a * 0.4;
      this.trailAlpha[i * 2 + 1] = a;
    }
    this.trail.geometry.attributes.position.needsUpdate = true;
    this.trail.geometry.attributes.alpha.needsUpdate = true;
    this.trail.visible = n > 1;
  }
}
