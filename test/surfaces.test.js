import { buildWorld } from '../src/world/index.js';
import { CollisionWorld, newTrace } from '../src/collision.js';

// Two surfaces drawn in the same plane, facing the same way, over the same spot flicker
// against each other on screen wherever they differ in texture or shade. This finds
// every such spot in the city that can be seen: one buried in a solid does not count.
const CELL = 0.25;
const level = buildWorld();
const world = new CollisionWorld(level.brushes);
const probe = newTrace();
const seen = new Map();
const clashes = new Map();

function axisOf(n) {
  for (let a = 0; a < 3; a++) if (Math.abs(n[a]) > 0.999) return a;
  return -1;
}

let triangles = 0;
for (const chunk of level.chunks) {
  for (const [tex, g] of chunk.groups) {
    for (let i = 0; i < g.idx.length; i += 3) {
      const p = [0, 1, 2].map((k) => [g.pos[g.idx[i + k] * 3], g.pos[g.idx[i + k] * 3 + 1], g.pos[g.idx[i + k] * 3 + 2]]);
      const e1 = p[1].map((v, k) => v - p[0][k]), e2 = p[2].map((v, k) => v - p[0][k]);
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const len = Math.hypot(...n);
      if (len < 1e-9) continue;
      const axis = axisOf(n.map((v) => v / len));
      if (axis < 0) continue;
      triangles++;
      const [u, v] = [0, 1, 2].filter((a) => a !== axis);
      const plane = `${axis}${n[axis] > 0 ? '+' : '-'}${Math.round(p[0][axis] * 500)}`;
      const shade = Math.round(g.tint[g.idx[i] * 3 + 1] * 40);
      const us = p.map((q) => q[u]), vs = p.map((q) => q[v]);
      const inside = (a, b) => {
        let sign = 0;
        for (let k = 0; k < 3; k++) {
          const j = (k + 1) % 3;
          const c = (us[j] - us[k]) * (b - vs[k]) - (vs[j] - vs[k]) * (a - us[k]);
          if (Math.abs(c) < 1e-9) continue;
          if (sign !== 0 && Math.sign(c) !== sign) return false;
          sign = Math.sign(c);
        }
        return true;
      };
      for (let iu = Math.floor(Math.min(...us) / CELL); iu <= Math.floor(Math.max(...us) / CELL); iu++) {
        for (let iv = Math.floor(Math.min(...vs) / CELL); iv <= Math.floor(Math.max(...vs) / CELL); iv++) {
          // Sampled off-centre, so that a point never sits on the seam between two pieces
          // of one surface.
          if (!inside((iu + 0.37) * CELL, (iv + 0.61) * CELL)) continue;
          const key = `${plane}:${iu},${iv}`;
          const mine = `${tex} ${shade}`;
          const other = seen.get(key);
          if (other === undefined) {
            seen.set(key, mine);
            continue;
          }
          if (other === mine) continue;
          const at = [0, 0, 0];
          at[axis] = p[0][axis] + Math.sign(n[axis]) * 0.03;
          at[u] = (iu + 0.37) * CELL;
          at[v] = (iv + 0.61) * CELL;
          world.trace(at[0], at[1], at[2], at[0], at[1], at[2], 0, 0, 0, probe);
          if (probe.startSolid) continue;
          const name = `${other} under ${mine} on ${'xyz'[axis]}${n[axis] > 0 ? '+' : '-'} at ${'xyz'[axis]}=${p[0][axis].toFixed(2)}`;
          if (!clashes.has(name)) clashes.set(name, { cells: 0, at });
          clashes.get(name).cells++;
        }
      }
    }
  }
}

const list = [...clashes.entries()].sort((a, b) => b[1].cells - a[1].cells);
for (const [name, { cells, at }] of list.slice(0, 40)) console.log(`  ${name}: ${(cells * CELL * CELL).toFixed(1)} m2 around ${at.map((v) => v.toFixed(1))}`);
if (list.length) {
  console.log(`FAIL ${list.length} places where two surfaces lie in the same plane  (${triangles} triangles checked)`);
  process.exit(1);
}
console.log(`ok   no two surfaces lie in the same plane over the same spot  (${triangles} triangles checked)\n\nall passed`);
