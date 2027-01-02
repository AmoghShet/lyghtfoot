// A picture of the built world from straight above, for looking at a plan as it stands.
//   node tools/overhead.mjs out.png [x0 z0 x1 z1] [metres per pixel]
// Lighter is higher; ground is dark grey; anything below the street is brown.
import zlib from 'node:zlib';
import fs from 'node:fs';
import { buildWorld } from '../src/world/index.js';
import { CollisionWorld, newTrace } from '../src/collision.js';

const [out, ...rest] = process.argv.slice(2);
if (!out) throw new Error('Say where to write the picture: node tools/overhead.mjs out.png [x0 z0 x1 z1] [metres per pixel]');
const level = buildWorld(), world = new CollisionWorld(level.brushes);
const [X0, Z0, X1, Z1] = rest.length >= 4 ? rest.slice(0, 4).map(Number) : [level.bounds.min[0], level.bounds.min[2], level.bounds.max[0], level.bounds.max[2]];
const CELL = Number(rest[4] ?? (rest.length === 1 ? rest[0] : 0.75)), TOP = 90, BOTTOM = -14;
const W = Math.round((X1 - X0) / CELL), H = Math.round((Z1 - Z0) / CELL);
const h = new Float32Array(W * H), tr = newTrace();
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const x = X0 + (i + 0.5) * CELL, z = Z0 + (j + 0.5) * CELL;
  world.trace(x, TOP, z, x, BOTTOM, z, 0.02, 0.02, 0.02, tr);
  h[j * W + i] = tr.fraction >= 1 ? BOTTOM : TOP - (TOP - BOTTOM) * tr.fraction;
}
const px = Buffer.alloc(W * H * 4);
const at = (i, j) => h[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))];
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
  const v = at(i, j);
  let r, g, b;
  if (v <= BOTTOM + 0.1) [r, g, b] = [14, 14, 16];
  else if (v < -0.6) [r, g, b] = [92, 78, 58];
  else if (v < 0.35) [r, g, b] = [66, 62, 56];
  else {
    const k = Math.min(1, v / 45);
    r = 96 + 140 * k; g = 88 + 138 * k; b = 78 + 132 * k;
  }
  const step = Math.max(Math.abs(v - at(i + 1, j)), Math.abs(v - at(i, j + 1)), Math.abs(v - at(i - 1, j)), Math.abs(v - at(i, j - 1)));
  const edge = step > 2 ? 0.5 : step > 0.6 ? 0.78 : 1;
  const o = (j * W + i) * 4;
  px[o] = r * edge; px[o + 1] = g * edge; px[o + 2] = b * edge; px[o + 3] = 255;
}
const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const byte of buf) c = crcTable[(c ^ byte) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let j = 0; j < H; j++) px.copy(raw, j * (W * 4 + 1) + 1, j * W * 4, (j + 1) * W * 4);
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
console.log(`${out}: ${W} x ${H} px, x ${X0}..${X1}, z ${Z0}..${Z1}, ${CELL} m a pixel, north up; ${level.brushes.length} solids`);
