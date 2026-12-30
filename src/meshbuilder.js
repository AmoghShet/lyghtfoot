// Baked directional shade for free-standing boxes; there is no runtime normal lighting.
const SHADE = { top: 1.0, bottom: 0.5, x: 0.92, z: 0.8 };

const rgbOf = (t) => (typeof t === 'number' ? [t, t, t] : t);
const scaled = (t, k) => rgbOf(t).map((c) => c * k);

// Accumulates textured triangles per texture key as plain arrays. Knows nothing about
// the renderer, so levels can be built and tested without one.
export class MeshBuilder {
  constructor() {
    this.groups = new Map();
    // Triangles added between begin(id) and end() are remembered as that part: for each
    // texture key, the runs of vertices that belong to it. Whoever draws the mesh can
    // then hide one part and show it again without a mesh of its own.
    this.parts = new Map();
    this.part = null;
  }

  begin(id) {
    if (this.part !== null) throw new Error('A part is already being added');
    this.part = id;
    if (!this.parts.has(id)) this.parts.set(id, new Map());
  }

  end() {
    this.part = null;
  }

  group(key) {
    let g = this.groups.get(key);
    if (!g) {
      g = { pos: [], uv: [], tint: [], lamps: [], idx: [] };
      this.groups.set(key, g);
    }
    return g;
  }

  // Convex polygon as a fan; verts and uvs are parallel arrays. `lamps`, for world
  // surfaces only, is the list of lamp numbers that light this polygon (see level.js).
  poly(key, verts, uvs, tint = 1, lamps) {
    const g = this.group(key);
    const base = g.pos.length / 3;
    const t = rgbOf(tint);
    for (let i = 0; i < verts.length; i++) {
      g.pos.push(...verts[i]);
      g.uv.push(...uvs[i]);
      g.tint.push(...t);
      if (lamps) g.lamps.push(...lamps);
    }
    for (let i = 1; i < verts.length - 1; i++) g.idx.push(base, base + i, base + i + 1);
    if (this.part === null) return;
    const runs = this.parts.get(this.part);
    if (!runs.has(key)) runs.set(key, []);
    const list = runs.get(key), last = list[list.length - 1];
    if (last && last[1] === base) last[1] = base + verts.length;
    else list.push([base, base + verts.length]);
  }

  // p0..p3 run bottom-left, bottom-right, top-right, top-left; uv = [u0, v0, u1, v1].
  quad(key, p0, p1, p2, p3, [u0, v0, u1, v1] = [0, 0, 1, 1], tint = 1) {
    this.poly(key, [p0, p1, p2, p3], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], tint);
  }

  tri(key, p0, p1, p2, uvs = [[0, 0], [1, 0], [0.5, 1]], tint = 1) {
    this.poly(key, [p0, p1, p2], uvs, tint);
  }

  box(key, [x0, y0, z0], [x1, y1, z1], { tint = 1, bottom = false } = {}) {
    this.quad(key, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], undefined, scaled(tint, SHADE.top));
    if (bottom) this.quad(key, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], undefined, scaled(tint, SHADE.bottom));
    this.quad(key, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], undefined, scaled(tint, SHADE.z));
    this.quad(key, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], undefined, scaled(tint, SHADE.z * 1.12));
    this.quad(key, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], undefined, scaled(tint, SHADE.x));
    this.quad(key, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], undefined, scaled(tint, SHADE.x * 0.94));
  }
}
