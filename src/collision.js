// Traces stop this far short of a surface so the next trace always starts in the open.
export const SKIN = 0.001;

export function newTrace() {
  return { fraction: 1, nx: 0, ny: 0, nz: 0, startSolid: false };
}

const CELL = 8;          // metres; solids are filed under every ground cell they overlap
const SPAN = 4096;       // cells per axis that the key can tell apart
const cellOf = (v) => Math.floor(v / CELL);
const keyOf = (ix, iz) => (ix + SPAN / 2) * SPAN + iz + SPAN / 2;

// Sweeps an axis-aligned box against the solids near its path, Quake 3 style: each plane
// is pushed out by the box's extent along its normal, which turns the sweep into a
// segment-vs-planes clip.
export class CollisionWorld {
  constructor(brushes) {
    this.cells = new Map();
    this.sweep = 0;
    this.found = [];
    for (const brush of brushes) this.add(brush);
  }

  add(brush) {
    brush.swept = 0;
    this.eachCell(brush, (key) => {
      const list = this.cells.get(key);
      if (list) list.push(brush);
      else this.cells.set(key, [brush]);
    });
  }

  remove(brush) {
    this.eachCell(brush, (key) => {
      const list = this.cells.get(key);
      const i = list ? list.indexOf(brush) : -1;
      if (i < 0) throw new Error('That solid is not in the collision world');
      list.splice(i, 1);
    });
  }

  eachCell(brush, fn) {
    const x0 = cellOf(brush.min[0]), x1 = cellOf(brush.max[0]);
    const z0 = cellOf(brush.min[2]), z1 = cellOf(brush.max[2]);
    if (x0 < -SPAN / 2 || x1 >= SPAN / 2 || z0 < -SPAN / 2 || z1 >= SPAN / 2) throw new Error('Solid lies outside the collision grid');
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) fn(keyOf(ix, iz));
  }

  // (sx,sy,sz) -> (ex,ey,ez) are box centres; (hx,hy,hz) its half extents. Writes into `out`.
  trace(sx, sy, sz, ex, ey, ez, hx, hy, hz, out) {
    out.fraction = 1;
    out.nx = out.ny = out.nz = 0;
    out.startSolid = false;

    const minX = Math.min(sx, ex) - hx - SKIN, maxX = Math.max(sx, ex) + hx + SKIN;
    const minY = Math.min(sy, ey) - hy - SKIN, maxY = Math.max(sy, ey) + hy + SKIN;
    const minZ = Math.min(sz, ez) - hz - SKIN, maxZ = Math.max(sz, ez) + hz + SKIN;

    for (const brush of this.near(minX, maxX, minZ, maxZ)) {
      const lo = brush.min, hi = brush.max;
      if (lo[0] > maxX || hi[0] < minX || lo[1] > maxY || hi[1] < minY || lo[2] > maxZ || hi[2] < minZ) continue;

      let enter = -1, leave = 1, startsOutside = false, missed = false, hit = null;
      for (const p of brush.planes) {
        const dist = p.d + Math.abs(p.nx) * hx + Math.abs(p.ny) * hy + Math.abs(p.nz) * hz;
        const d1 = sx * p.nx + sy * p.ny + sz * p.nz - dist;
        const d2 = ex * p.nx + ey * p.ny + ez * p.nz - dist;
        if (d1 > 0) startsOutside = true;
        if (d1 > 0 && (d2 >= SKIN || d2 >= d1)) {
          missed = true;
          break;
        }
        if (d1 <= 0 && d2 <= 0) continue;
        if (d1 > d2) {
          const f = Math.max(0, (d1 - SKIN) / (d1 - d2));
          if (f > enter) {
            enter = f;
            hit = p;
          }
        } else {
          const f = Math.min(1, (d1 + SKIN) / (d1 - d2));
          if (f < leave) leave = f;
        }
      }
      if (missed) continue;
      if (!startsOutside) {
        out.startSolid = true;
        out.fraction = 0;
        return out;
      }
      if (enter < leave && enter > -1 && enter < out.fraction) {
        out.fraction = enter;
        out.nx = hit.nx;
        out.ny = hit.ny;
        out.nz = hit.nz;
      }
    }
    return out;
  }

  // Every solid filed under the cells this span touches, each once.
  near(minX, maxX, minZ, maxZ) {
    const found = this.found;
    found.length = 0;
    const sweep = ++this.sweep;
    const x0 = cellOf(minX), x1 = cellOf(maxX), z0 = cellOf(minZ), z1 = cellOf(maxZ);
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const list = this.cells.get(keyOf(ix, iz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const brush = list[i];
          if (brush.swept === sweep) continue;
          brush.swept = sweep;
          found.push(brush);
        }
      }
    }
    return found;
  }
}
