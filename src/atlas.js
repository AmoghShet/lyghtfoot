import { MeshBuilder } from './meshbuilder.js';

const SHEET_W = 1024;
const GUTTER = 1;

export function hasHoles(source) {
  const pixels = source.getContext('2d').getImageData(0, 0, source.width, source.height).data;
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 128) return true;
  return false;
}

// Pictures that fit one surface are packed onto shared sheets, so that however many
// different pictures a stretch of the city uses it is drawn in three calls: plain,
// see-through, glowing. Returns the sheets as canvases and where each picture went.
export function packSheets(pictures, glowing) {
  const kinds = { plain: [], cutout: [], glow: [] };
  for (const [name, source] of Object.entries(pictures)) {
    kinds[glowing.has(name) ? 'glow' : hasHoles(source) ? 'cutout' : 'plain'].push({ name, source });
  }
  const sheets = {}, rects = {};
  for (const [kind, list] of Object.entries(kinds)) {
    list.sort((a, b) => b.source.height - a.source.height);
    let x = 0, y = 0, shelf = 0;
    for (const item of list) {
      const w = item.source.width + 2 * GUTTER, h = item.source.height + 2 * GUTTER;
      if (w > SHEET_W) throw new Error(`Picture "${item.name}" is wider than a sheet`);
      if (x + w > SHEET_W) {
        x = 0;
        y += shelf;
        shelf = 0;
      }
      item.x = x + GUTTER;
      item.y = y + GUTTER;
      x += w;
      shelf = Math.max(shelf, h);
    }
    const sheet = document.createElement('canvas');
    sheet.width = SHEET_W;
    sheet.height = Math.max(1, y + shelf);
    const g = sheet.getContext('2d');
    g.imageSmoothingEnabled = false;
    for (const { name, source, x: px, y: py } of list) {
      // Each picture's edge is repeated into its gutter, so a sample that lands a hair
      // outside it never picks up its neighbour.
      for (const [ox, oy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(source, px + ox, py + oy);
      g.clearRect(px, py, source.width, source.height);
      g.drawImage(source, px, py);
      rects[name] = {
        sheet: kind,
        u0: px / sheet.width, du: source.width / sheet.width,
        v0: 1 - (py + source.height) / sheet.height, dv: source.height / sheet.height,
      };
    }
    sheets[kind] = sheet;
  }
  return { sheets, rects };
}

// A copy of a mesh in which every packed picture's triangles have moved to its sheet.
export function onSheets(builder, rects) {
  const out = new MeshBuilder();
  const moved = new Map();
  for (const [key, from] of builder.groups) {
    const rect = rects[key];
    if (!rect) {
      out.groups.set(key, from);
      moved.set(key, { to: key, base: 0 });
      continue;
    }
    const to = out.group(`sheet:${rect.sheet}`);
    const base = to.pos.length / 3;
    moved.set(key, { to: `sheet:${rect.sheet}`, base });
    for (const v of from.pos) to.pos.push(v);
    for (const v of from.tint) to.tint.push(v);
    for (const v of from.lamps) to.lamps.push(v);
    for (const i of from.idx) to.idx.push(base + i);
    for (let i = 0; i < from.uv.length; i += 2) {
      const u = from.uv[i], v = from.uv[i + 1];
      if (u < -1e-4 || u > 1.0001 || v < -1e-4 || v > 1.0001) {
        throw new Error(`"${key}" is a picture that fits one surface; it cannot be repeated across one`);
      }
      to.uv.push(rect.u0 + u * rect.du, rect.v0 + v * rect.dv);
    }
  }
  for (const [id, runs] of builder.parts) {
    const there = new Map();
    for (const [key, list] of runs) {
      const { to, base } = moved.get(key);
      if (!there.has(to)) there.set(to, []);
      for (const [a, b] of list) there.get(to).push([a + base, b + base]);
    }
    out.parts.set(id, there);
  }
  return out;
}
