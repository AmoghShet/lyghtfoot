import { wall, windingStairs, span, wallLantern, brazier, crate, ASHLAR, BACKDROP, SLAB, SOOT } from './kit.js';
import { barrel, banner } from './props.js';
import { BLOCK_BACK, GATE_TOP } from './core.js';

// The city wall. Inside it runs a walk at the height of the gatehouse top, which makes
// one circuit of the whole city; outside it a taller curtain, too high to climb from the
// walk, is what the player cannot get past. Corner towers hold stairs from the street to
// the walk.
export const CITY = { west: -76, east: 76, north: -106, south: 4 };
const WALK = 4;            // width of the walk
const CURTAIN = 4;         // thickness of the outer curtain
const CURTAIN_TOP = 30;
const TOWER = 10;          // corner tower footprint
const TOWER_TOP = 16;
const STAIR = 1.7;         // width of the stair inside a corner tower

const WALK_STYLE = { ...ASHLAR, faces: { top: { ...SLAB, tint: 0.85 } } };

export function buildPerimeter(L) {
  const { west, east, north, south } = CITY;
  const w0 = west - WALK, e1 = east + WALK, n0 = north - WALK, s1 = south + WALK;

  // South: the gatehouse line carried on to both corners.
  L.box([w0, 0, south], [-BLOCK_BACK, GATE_TOP, s1], WALK_STYLE);
  L.box([BLOCK_BACK, 0, south], [e1, GATE_TOP, s1], WALK_STYLE);
  L.box([w0 - CURTAIN, 0, s1], [-BLOCK_BACK, CURTAIN_TOP, s1 + CURTAIN], BACKDROP);
  L.box([BLOCK_BACK, 0, s1], [e1 + CURTAIN, CURTAIN_TOP, s1 + CURTAIN], BACKDROP);
  // West and east.
  L.box([w0, 0, north], [west, GATE_TOP, south], WALK_STYLE);
  L.box([east, 0, north], [e1, GATE_TOP, south], WALK_STYLE);
  L.box([w0 - CURTAIN, 0, n0 - CURTAIN], [w0, CURTAIN_TOP, s1], BACKDROP);
  L.box([e1, 0, n0 - CURTAIN], [e1 + CURTAIN, CURTAIN_TOP, s1], BACKDROP);
  // North.
  L.box([w0, 0, n0], [e1, GATE_TOP, north], WALK_STYLE);
  L.box([w0, 0, n0 - CURTAIN], [e1, CURTAIN_TOP, n0], BACKDROP);

  // The watch's fires along the walk, their stores beside them, and the city's colours
  // on the wall where the lanes run under it.
  for (const z of [-22, -52, -82]) {
    brazier(L, w0 + 0.5, z, GATE_TOP);
    brazier(L, e1 - 0.5, z + 14, GATE_TOP);
  }
  for (const x of [-48, -16, 16, 48]) brazier(L, x, n0 + 0.5, GATE_TOP);
  crate(L, w0 + 0.7, -36, 1.0, 0.2, GATE_TOP);
  barrel(L, w0 + 0.6, -37.4, GATE_TOP);
  crate(L, e1 - 0.7, -60, 1.0, 0.4, GATE_TOP);
  barrel(L, 30, n0 + 0.6, GATE_TOP);
  barrel(L, 30.9, n0 + 0.7, GATE_TOP);
  crate(L, -32, n0 + 0.7, 1.0, 0.1, GATE_TOP);
  for (const x of [-56, -36, 36, 56]) banner(L, { axis: 'x', at: north, c: x, top: 9.6, w: 1.4, out: 1 });
  for (const x of [-46, -26, 26, 46, 62]) L.box([x - 0.6, 0, north], [x + 0.6, GATE_TOP - 0.6, north + 0.7], { ...ASHLAR, tint: 1.04 });

  // Corner towers: hollow, with stairs winding from the street up to the walk.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const [x0, x1] = span(sx > 0 ? east : west, (sx > 0 ? east : west) - sx * TOWER);
      const [z0, z1] = sz > 0 ? [south - TOWER, south] : [north, north + TOWER];
      const t = 0.6;
      const inX = sx > 0 ? x0 + t / 2 : x1 - t / 2;      // the wall facing into the city, running along z
      const inZ = sz > 0 ? z0 + t / 2 : z1 - t / 2;      // the wall facing into the city, running along x
      const xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
      const stone = { ...ASHLAR, faces: { top: null } };
      wall(L, { axis: 'z', at: inX, from: z0, to: z1, y0: 0, y1: TOWER_TOP, thick: t, style: stone,
        openings: [{ at: zc, w: 1.8, y0: 0, y1: 2.8, arch: true }] });
      wall(L, { axis: 'x', at: inZ, from: x0, to: x1, y0: 0, y1: TOWER_TOP, thick: t, style: stone,
        openings: [{ at: xc, w: 1.8, y0: 0, y1: 2.8, arch: true }] });
      // The walls that back onto the walks, each with a doorway at the top of the stair,
      // which ends in the corner where the two walks meet.
      const outX = sx > 0 ? x1 - t / 2 : x0 + t / 2, outZ = sz > 0 ? z1 - t / 2 : z0 + t / 2;
      const landX = sx > 0 ? x1 - t - STAIR / 2 : x0 + t + STAIR / 2, landZ = sz > 0 ? z1 - t - STAIR / 2 : z0 + t + STAIR / 2;
      wall(L, { axis: 'z', at: outX, from: z0, to: z1, y0: 0, y1: TOWER_TOP, thick: t, style: stone,
        openings: [{ at: landZ, w: STAIR - 0.1, y0: GATE_TOP, y1: GATE_TOP + 2.6, arch: true }] });
      wall(L, { axis: 'x', at: outZ, from: x0, to: x1, y0: 0, y1: TOWER_TOP, thick: t, style: stone,
        openings: [{ at: landX, w: STAIR - 0.1, y0: GATE_TOP, y1: GATE_TOP + 2.6, arch: true }] });
      L.box([x0, TOWER_TOP - 0.4, z0], [x1, TOWER_TOP, z1], { ...ASHLAR, faces: { bottom: SOOT, top: { ...SLAB, tint: 0.85 } } });
      L.box([x0, -1, z0], [x1, 0, z1], { ...SLAB, tint: 0.7, show: ['top'] });
      const start = sz > 0 ? (sx < 0 ? 0 : 1) : (sx > 0 ? 2 : 3);
      windingStairs(L, { min: [x0 + t, z0 + t], max: [x1 - t, z1 - t], y0: 0, y1: GATE_TOP, width: STAIR, rise: GATE_TOP / 4, start, style: { ...ASHLAR, tint: 0.9 } });
      wallLantern(L, xc, 3, sz > 0 ? z1 - t : z0 + t, 0, -sz, { radius: 9 });
      wallLantern(L, sx > 0 ? x1 - t : x0 + t, 8.5, zc, -sx, 0, { radius: 9 });
    }
  }
}
