import { boxPlanes } from '../../brush.js';
import { slab, SLAB } from '../kit.js';
import { FACE, RING, BED, BARBICAN, BASIN, STONE, MUD, mass } from './plan.js';

const CHAMFER = 12;

// Fills the corner (cx, cz) of a rectangle, out to `c` metres along each of its two
// sides: what is left of the corner is cut at 45 degrees.
function wedge(L, cx, cz, sx, sz, c, y0, y1, style) {
  const k = Math.SQRT1_2;
  L.solid([
    ...boxPlanes([Math.min(cx, cx - sx * c), y0, Math.min(cz, cz - sz * c)], [Math.max(cx, cx - sx * c), y1, Math.max(cz, cz - sz * c)]),
    { n: [-sx * k, 0, -sz * k], d: -(sx * cx + sz * cz - c) * k },
  ], style);
}

export function moat(L) {
  const { x, n, s } = RING.moat;
  slab(L, [-x, n], [x, s], BED - 1, BED, MUD, [[FACE.w + 1, FACE.n + 1, FACE.e - 1, FACE.s - 1]]);
  // The old wall's masonry carried down to the bed.
  L.box([FACE.w, BED, FACE.n], [FACE.w + 1, 0, FACE.s], STONE);
  L.box([FACE.e - 1, BED, FACE.n], [FACE.e, 0, FACE.s], STONE);
  L.box([FACE.w, BED, FACE.n], [FACE.e, 0, FACE.n + 1], STONE);
  // On the south side it stops short under the timber street, which has its own floor.
  L.box([FACE.w, BED, FACE.s - 1], [-3.5, 0, FACE.s], STONE);
  L.box([-3.5, BED, FACE.s - 1], [3.5, -1, FACE.s], STONE);
  L.box([3.5, BED, FACE.s - 1], [FACE.e, 0, FACE.s], STONE);
  // The outer bank: a wall a metre thick with its top at the street.
  L.box([-x - 1, BED - 1, n - 1], [-x, 0, s + 1], STONE);
  L.box([x, BED - 1, n - 1], [x + 1, 0, BASIN.z0 - 1], STONE);
  L.box([x, BED - 1, BASIN.z1 + 1], [x + 1, 0, s + 1], STONE);
  L.box([-x, BED - 1, n - 1], [x, 0, n], STONE);
  L.box([-x, BED - 1, s], [-BARBICAN, 0, s + 1], STONE);
  L.box([-BARBICAN, BED - 1, s], [BARBICAN, -1.3, s + 1], STONE);
  L.box([BARBICAN, BED - 1, s], [x, 0, s + 1], STONE);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) wedge(L, sx * x, sz > 0 ? s : n, sx, sz, CHAMFER, BED - 1, 0, STONE);
  // The moat runs on under the walls round the timber street.
  L.box([-BARBICAN, -1.3, FACE.s], [BARBICAN, -1, s], { ...STONE, hide: ['top'] });
  // The basin: the moat widened into a dock on the east side.
  L.box([BASIN.x0, BED - 1, BASIN.z0], [BASIN.x1, BED, BASIN.z1], MUD);
  L.box([BASIN.x0, BED - 1, BASIN.z0 - 1], [BASIN.x1 + 1, 0, BASIN.z0], STONE);
  L.box([BASIN.x0, BED - 1, BASIN.z1], [BASIN.x1 + 1, 0, BASIN.z1 + 1], STONE);
  L.box([BASIN.x1, BED - 1, BASIN.z0], [BASIN.x1 + 1, 0, BASIN.z1], STONE);
  for (const [x0, z0, x1, z1] of [[124, -62, 128.5, -46], [132, -60, 136.5, -44], [138, -36, 142.5, -24], [126, -34, 130.5, -24], [107, -10, 111.5, 6], [-111.5, -120, -107, -104]]) {
    mass(L, [x0, z0, x1, z1], 1.6, 'hull', BED);
  }
}

// A bridge from a gate in the old wall across the moat: `a` is where along that side,
// `w` its width.
export function bridge(L, side, a, w) {
  const deck = { ...STONE, faces: { top: { ...SLAB, tint: 0.8 } } };
  if (side === 'north') L.box([a - w / 2, -0.6, RING.moat.n], [a + w / 2, 0, FACE.n], deck);
  else if (side === 'east') L.box([FACE.e, -0.6, a - w / 2], [RING.moat.x, 0, a + w / 2], deck);
  else L.box([-RING.moat.x, -0.6, a - w / 2], [FACE.w, 0, a + w / 2], deck);
}

