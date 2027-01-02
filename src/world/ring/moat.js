import { boxPlanes } from '../../brush.js';
import { slab, stairs, slopePlanes, along, picture, wallLantern, lampPost, crate, archOver, ASHLAR, SLAB, SLATE, PLANK, SOOT } from '../kit.js';
import { bollard, barrel } from '../props.js';
import { houses } from '../houses.js';
import { mulberry32 } from '../../rng.js';
import { GATES, WALL_TOWERS, WALL_TURRETS, WALL_FACE } from '../perimeter.js';
import { CANAL, CANAL_BED } from '../east.js';
import { FACE, RING, BED, BARBICAN, BASIN, STONE, MUD, LEAT } from './plan.js';

// The town's moat, dry like the canal that fed it. Its inner side is the old wall, which
// stands in it; its outer side is a bank with the ring street along its top. It is one
// loop: under the three bridges, and under the walls round the timber street, which
// are carried over it on beams.
const CHAMFER = 12;
const STREET_FLOOR = 3.5;   // half the width of the timber street's own floor (core.js)
const COPING = { ...ASHLAR, tint: 1.04 };
const HULL = { ...PLANK, tint: 0.5 }, DARK_BOARD = { ...PLANK, tint: 0.38 };
// The bridges from the old wall's gates: where along their side, and how wide.
const BRIDGES = { north: { at: GATES.north.at, w: 6 }, east: { at: GATES.east.at, w: 12 }, west: { at: GATES.west.at, w: 6 } };
// Water stairs down the bank, one by each way out of the old town: each starts 4 m
// beyond the bridge (or the walls round the timber street) and goes down away from it.
const FLIGHT = { w: 1.2, run: 6.3, clear: 4 };
// The canal's two arches, carried under the lane and the old wall to the moat: the one
// the water came in by, and the one it left by.
export const CULVERTS = {
  head: { half: 1.6, top: CANAL.floor + 2.5 },
  foot: { half: 1.3, top: CANAL.floor + 1.9 },
  x: (CANAL_BED.x0 + CANAL_BED.x1) / 2,
};

// Fills the corner (cx, cz) of a rectangle, out to `c` metres along each of its two
// sides: what is left of the corner is cut at 45 degrees.
function wedge(L, cx, cz, sx, sz, c, y0, y1, style) {
  const k = Math.SQRT1_2;
  L.solid([
    ...boxPlanes([Math.min(cx, cx - sx * c), y0, Math.min(cz, cz - sz * c)], [Math.max(cx, cx - sx * c), y1, Math.max(cz, cz - sz * c)]),
    { n: [-sx * k, 0, -sz * k], d: -(sx * cx + sz * cz - c) * k },
  ], style);
}

// A band of masonry from the bed to the street along x, between z0 and z1, left open
// where something passes through it: each hole is { x0, x1, y0, y1 }.
function footing(L, [x0, x1], [z0, z1], holes) {
  let from = x0;
  for (const h of [...holes].sort((p, q) => p.x0 - q.x0)) {
    L.box([from, BED, z0], [h.x0, 0, z1], STONE);
    if (h.y0 > BED) L.box([h.x0, BED, z0], [h.x1, h.y0, z1], STONE);
    if (h.y1 < 0) L.box([h.x0, h.y1, z0], [h.x1, 0, z1], STONE);
    from = h.x1;
  }
  L.box([from, BED, z0], [x1, 0, z1], STONE);
}

// The stretches of a side's bank, between `a0` and `a1`, that `gaps` leave.
function stretches([a0, a1], gaps) {
  const out = [];
  let from = a0;
  for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (g0 > from) out.push([from, Math.min(g0, a1)]);
    from = Math.max(from, g1);
  }
  if (a1 > from) out.push([from, a1]);
  return out;
}

function shell(L) {
  const { x, n, s } = RING.moat, c = CULVERTS;
  slab(L, [-x, n], [x, s], BED - 1, BED, MUD, [[FACE.w + 1, FACE.n + 1, FACE.e - 1, FACE.s - 1]]);
  // The old wall's masonry carried down to the bed. On the south side it stops short
  // under the timber street, which has its own floor.
  L.box([FACE.w, BED, FACE.n], [FACE.w + 1, 0, FACE.s], STONE);
  L.box([FACE.e - 1, BED, FACE.n], [FACE.e, 0, FACE.s], STONE);
  footing(L, [FACE.w, FACE.e], [FACE.n, FACE.n + 1], [{ x0: c.x - c.head.half, x1: c.x + c.head.half, y0: CANAL.floor, y1: c.head.top }]);
  footing(L, [FACE.w, FACE.e], [FACE.s - 1, FACE.s], [{ x0: -3.5, x1: 3.5, y0: -1, y1: 0 }, { x0: c.x - c.foot.half, x1: c.x + c.foot.half, y0: CANAL.floor, y1: c.foot.top }]);
  // The outer bank: a wall a metre thick with its top at the street.
  L.box([-x - 1, BED - 1, n - 1], [-x, 0, s + 1], STONE);
  L.box([x, BED - 1, n - 1], [x + 1, 0, BASIN.z0 - 1], STONE);
  // South of the basin the bank is pierced by the mouth of the channel to the mills.
  L.box([x, BED - 1, BASIN.z1 + 1], [x + 1, 0, LEAT.mouth[0]], STONE);
  L.box([x, BED - 1, LEAT.mouth[0]], [x + 1, BED, LEAT.mouth[1]], MUD);
  L.box([x, LEAT.top, LEAT.mouth[0]], [x + 1, 0, LEAT.mouth[1]], STONE);
  archOver(L, 'z', [x, x + 1], LEAT.mouth, [BED, LEAT.top], STONE);
  L.box([x, BED - 1, LEAT.mouth[1]], [x + 1, 0, s + 1], STONE);
  L.box([-x, BED - 1, n - 1], [x, 0, n], STONE);
  L.box([-x, BED - 1, s], [-BARBICAN, 0, s + 1], STONE);
  L.box([-BARBICAN, BED - 1, s], [BARBICAN, -1.3, s + 1], STONE);
  L.box([BARBICAN, BED - 1, s], [x, 0, s + 1], STONE);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) wedge(L, sx * x, sz > 0 ? s : n, sx, sz, CHAMFER, BED - 1, 0, STONE);
  // The walls round the timber street are carried over the moat on beams.
  L.box([-BARBICAN, -1.3, FACE.s], [BARBICAN, -1, s], { ...STONE, hide: ['top'] });
  // Between that and the houses and walls above, on either side of the street's own
  // floor, the masonry is carried up: what shows is its face to the moat.
  for (const sx of [-1, 1]) {
    const [x0, x1] = [sx * STREET_FLOOR, sx * BARBICAN].sort((p, q) => p - q);
    L.box([x0, -1, FACE.s], [x1, 0, s], { ...STONE, show: [sx < 0 ? 'west' : 'east'] });
  }
  for (let bx = -10; bx <= 10; bx += 4) L.box([bx - 0.2, -1.55, FACE.s], [bx + 0.2, -1.3, s], { ...PLANK, tint: 0.4, hide: ['top'] });
  wallLantern(L, 8, -2.1, FACE.s, 0, 1, { radius: 7 });
  // The basin: the moat widened into a dock on the east side. What is in it is built
  // with the east side.
  L.box([BASIN.x0, BED - 1, BASIN.z0], [BASIN.x1, BED, BASIN.z1], MUD);
  L.box([BASIN.x0, BED - 1, BASIN.z0 - 1], [BASIN.x1 + 1, 0, BASIN.z0], STONE);
  L.box([BASIN.x0, BED - 1, BASIN.z1], [BASIN.x1 + 1, 0, BASIN.z1 + 1], STONE);
  L.box([BASIN.x1, BED - 1, BASIN.z0], [BASIN.x1 + 1, 0, BASIN.z1], STONE);
}

// A stone coping along the bank's edge, low enough to step over at a run, and mooring
// posts behind it every 12 m; every third post is a lamp post, which is what lights the
// ring street. All give way to the bridges, the stairs and the basin.
function edge(L, flights) {
  const { x, n, s } = RING.moat, b = BRIDGES, by = (side) => flights.filter((f) => f.side === side).map((f) => [f.head - 0.1, f.head + FLIGHT.w + 0.1]);
  const sides = [
    { axis: 'x', at: n, out: -1, run: [-x + CHAMFER, x - CHAMFER], gaps: [[b.north.at - b.north.w / 2, b.north.at + b.north.w / 2], ...by('north')] },
    { axis: 'x', at: s, out: 1, run: [-x + CHAMFER, x - CHAMFER], gaps: [[-BARBICAN, BARBICAN], ...by('south')] },
    { axis: 'z', at: -x, out: -1, run: [n + CHAMFER, s - CHAMFER], gaps: [[b.west.at - b.west.w / 2, b.west.at + b.west.w / 2], ...by('west')] },
    { axis: 'z', at: x, out: 1, run: [n + CHAMFER, s - CHAMFER], gaps: [[b.east.at - b.east.w / 2, b.east.at + b.east.w / 2], [BASIN.z0 - 1, BASIN.z1 + 1], ...by('east')] },
  ];
  for (const { axis, at, out, run, gaps } of sides) {
    const [c0, c1] = [at, at + out * 0.4].sort((p, q) => p - q);
    for (const [a0, a1] of stretches(run, gaps)) {
      if (axis === 'x') L.box([a0, 0, c0], [a1, 0.3, c1], COPING);
      else L.box([c0, 0, a0], [c1, 0.3, a1], COPING);
      for (let a = Math.ceil((a0 + 2) / 12) * 12; a <= a1 - 2; a += 12) {
        const post = a % 36 === 0 ? lampPost : bollard;
        if (axis === 'x') post(L, a, at + out * 0.75);
        else post(L, at + out * 0.75, a);
      }
    }
  }
  // Along each cut corner, with a lamp post at its middle.
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const zc = sz > 0 ? s : n, k = Math.SQRT1_2;
      L.turnedBox([sx * (x - CHAMFER / 2) + sx * 0.2 * k, zc - sz * (CHAMFER / 2) + sz * 0.2 * k], [CHAMFER * k, 0.2], 0, 0.3, sx * sz * Math.PI / 4, COPING);
      lampPost(L, sx * (x - CHAMFER / 2) + sx * 0.75 * k, zc - sz * (CHAMFER / 2) + sz * 0.75 * k);
    }
  }
}

// A flight of water stairs down the bank, inside the moat, from `head` (at the street)
// to the bed, going down in the direction `down` along its side.
function waterStairs(L, { side, head, down }) {
  const { x, n, s } = RING.moat, style = { ...ASHLAR, tint: 0.85 };
  const [a0, a1] = down > 0 ? [head, head + FLIGHT.run] : [head - FLIGHT.run, head];
  const spec = { low: BED, high: 0, base: BED - 1, style };
  if (side === 'north') stairs(L, { ...spec, min: [a0, n], max: [a1, n + FLIGHT.w], rises: down > 0 ? '-x' : '+x' });
  else if (side === 'south') stairs(L, { ...spec, min: [a0, s - FLIGHT.w], max: [a1, s], rises: down > 0 ? '-x' : '+x' });
  else if (side === 'west') stairs(L, { ...spec, min: [-x, a0], max: [-x + FLIGHT.w, a1], rises: down > 0 ? '-z' : '+z' });
  else stairs(L, { ...spec, min: [x - FLIGHT.w, a0], max: [x, a1], rises: down > 0 ? '-z' : '+z' });
}

function bridges(L) {
  const { x, n } = RING.moat, b = BRIDGES;
  const deck = { ...ASHLAR, tint: 0.8, faces: { bottom: SOOT, top: { ...SLAB, tint: 0.85 } } }, parapet = { ...ASHLAR, tint: 1.05 };
  // North and west: a deck with a parapet down each side.
  L.box([b.north.at - 3, -0.6, n], [b.north.at + 3, 0, FACE.n], deck);
  for (const px of [b.north.at - 3, b.north.at + 2.6]) L.box([px, 0, n], [px + 0.4, 0.9, FACE.n], parapet);
  L.box([-x, -0.6, b.west.at - 3], [FACE.w, 0, b.west.at + 3], deck);
  for (const pz of [b.west.at - 3, b.west.at + 2.6]) L.box([-x, 0, pz], [FACE.w, 0.9, pz + 0.4], parapet);
  // East: a wider deck with a house down each side, as bridges into a town had, and a
  // parapet at each end of each house.
  const z0 = b.east.at - 6, z1 = b.east.at + 6, h0 = FACE.e + 1.3, h1 = x - 2;
  L.box([FACE.e, -0.6, z0], [x, 0, z1], deck);
  houses(L, mulberry32(26), [
    [h0, z0, h1, z0 + 3.2, 2, 'plaster', 'x', { edge: false, shops: false, jetty: ['north'] }],
    [h0, z1 - 3.2, h1, z1, 2, 'plaster', 'x', { edge: false, shops: false, jetty: ['south'] }],
  ]);
  for (const pz of [z0, z1 - 0.4]) {
    L.box([FACE.e, 0, pz], [h0, 0.9, pz + 0.4], parapet);
    L.box([h1, 0, pz], [x, 0.9, pz + 0.4], parapet);
  }
  // A lamp post on the bank at the end of each parapet.
  for (const s of [-1, 1]) {
    lampPost(L, b.north.at + s * 2.8, n - 0.2);
    lampPost(L, -x - 0.2, b.west.at + s * 2.8);
    lampPost(L, x + 0.2, b.east.at + s * 5.8);
  }
}

// The old wall as the ring sees it. Under each of its towers and turrets a foot stands
// out into the moat, from the bed to the gallery's wall, under a roof of its own. A foot
// gives way to whatever goes through the wall at that place: a gate's bridge, a culvert,
// the walls round the timber street. And the gallery's loops, which the wall walk sees
// from inside every 12 m, show on this face wherever no foot stands.
const FOOT = { deep: 3.6, tower: 3.4, turret: 3, top: 24.4, rise: 1.1, plinth: 0.4 };
function oldWallFace(L) {
  const { old, raised, seam, gallery } = WALL_FACE;
  const sides = {
    west: { axis: 'z', at: FACE.w, out: -1, run: [FACE.n, FACE.s], back: 'east', up: '+x', gaps: [[GATES.west.at, BRIDGES.west.w / 2]] },
    east: { axis: 'z', at: FACE.e, out: 1, run: [FACE.n, FACE.s], back: 'west', up: '-x', gaps: [[GATES.east.at, BRIDGES.east.w / 2]] },
    north: { axis: 'x', at: FACE.n, out: -1, run: [FACE.w, FACE.e], back: 'south', up: '+z', gaps: [[GATES.north.at, BRIDGES.north.w / 2], [CULVERTS.x, CULVERTS.head.half]] },
    south: { axis: 'x', at: FACE.s, out: 1, run: [FACE.w, FACE.e], back: 'north', up: '-z', gaps: [[0, BARBICAN], [CULVERTS.x, CULVERTS.foot.half]] },
  };
  const feet = [...WALL_TOWERS.map(([name, a]) => [name, a, FOOT.tower]), ...WALL_TURRETS.map(([name, a]) => [name, a, FOOT.turret])]
    .filter(([name, a, half]) => sides[name].gaps.every(([c, g]) => Math.abs(a - c) > half + g + 1.5));
  for (const [name, a, half] of feet) {
    const { axis, at, out, back, up } = sides[name], [b0, b1] = [at, at + out * FOOT.deep].sort((p, q) => p - q);
    L.box(...along(axis, a - half, a + half, b0, b1, BED, seam), { ...old, hide: ['bottom', 'top', back] });
    // It stands on a plinth a hand's breadth wider, as high as the street across the moat.
    const [p0, p1] = [at, at + out * (FOOT.deep + FOOT.plinth)].sort((p, q) => p - q);
    L.box(...along(axis, a - half - FOOT.plinth, a + half + FOOT.plinth, p0, p1, BED, 0), { ...old, tint: 0.58, hide: ['bottom', back], faces: { top: { ...SLAB, tint: 0.7 } } });
    L.box(...along(axis, a - half, a + half, b0, b1, seam, FOOT.top - 0.6), { ...raised, hide: ['bottom', 'top', back] });
    // Its head is weathered to a slope under slates, which stop clear of the gallery's eaves above them.
    const [lo, hi] = along(axis, a - half, a + half, b0, b1, 0, 0);
    const clear = 0.6, pitch = FOOT.rise / (FOOT.deep + 0.2 - clear), under = 0.25;
    L.solid(slopePlanes({ min: [lo[0], lo[2]], max: [hi[0], hi[2]], low: FOOT.top + 0.2 * pitch - under, high: FOOT.top + FOOT.rise + clear * pitch - under, rises: up, base: FOOT.top - 0.6 }),
      { ...raised, hide: ['bottom', back], faces: { slope: { ...SLAB, tint: 0.7 } } });
    const [r0, r1] = [at + out * clear, at + out * (FOOT.deep + 0.2)].sort((p, q) => p - q);
    const [slo, shi] = along(axis, a - half - 0.2, a + half + 0.2, r0, r1, 0, 0);
    L.solid(slopePlanes({ min: [slo[0], slo[2]], max: [shi[0], shi[2]], low: FOOT.top, high: FOOT.top + FOOT.rise, rises: up, thick: under }), { ...SLATE, faces: { slope: SLATE, bottom: SOOT } });
    for (const [y0, tint] of [[BED + 8, 0.7], [seam + 1.5, 0.8]]) picture(L, 'stoneSlit', { axis, at: at + out * (FOOT.deep + 0.03), c: a, y0, w: 3.4, h: 3.4, out, tint });
  }
  // Two courses stand a hand's width proud of the face, as they do on the face the city
  // sees: where the old stone ends and the raised wall begins, and under the gallery.
  for (const { axis, at, out, run } of Object.values(sides)) {
    const [c0, c1] = [at, at + out * 0.1].sort((p, q) => p - q);
    for (const [y0, y1] of [[seam - 0.12, seam + 0.12], [gallery - 0.9, gallery - 0.5]]) L.trimBox(...along(axis, run[0], run[1], c0, c1, y0, y1), { ...ASHLAR, tint: 0.95 });
  }
  for (const [name, { axis, at, out, run, gaps }] of Object.entries(sides)) {
    const taken = [...feet.filter((f) => f[0] === name).map(([, a, half]) => [a, half]), ...(name === 'south' ? [gaps[0]] : [])];
    for (let a = Math.ceil((run[0] + 4) / 12) * 12; a < run[1] - 4; a += 12) {
      if (taken.some(([c, half]) => Math.abs(a - c) < half + 1.9)) continue;
      picture(L, 'stoneSlit', { axis, at: at + out * 0.03, c: a, y0: gallery, w: 3.4, h: 3.4, out, tint: 0.74 });
    }
  }
}

// Barges aground on the moat's bed, by the old wall, out of the way of anyone running
// the moat's length.
function barges(L) {
  [[109.5, -2], [-109.5, -98]].forEach(([x, z], i) => {
    const deck = BED + 1.3;
    L.box([x - 1.5, BED, z - 4], [x + 1.5, deck, z + 4], { ...HULL, faces: { top: { ...PLANK, tint: 0.62 } } });
    L.box([x - 1.1, deck, z + 2.2], [x + 1.1, deck + 1.1, z + 3.7], DARK_BOARD);
    crate(L, x - 0.5, z - 2.4, 0.9, 0.2 + i * 0.3, deck);
    barrel(L, x + 0.7, z - 0.6, deck);
  });
}

// The way under the lane and the old wall from one of the canal's arches to the moat:
// a floor at the canal's own level, two walls and a roof. A sill in the moat makes the
// half-metre up to it two steps.
function culvert(L, { half, top }, zEnd, zMoat, out) {
  // The canal's end wall is 0.675 m thick; the floor begins under its arch.
  const x = CULVERTS.x, floor = CANAL.floor, [z0, z1] = [zEnd + out * 0.675, zMoat - out].sort((p, q) => p - q);
  L.box([x - half, floor - 1, Math.min(zEnd, z0)], [x + half, floor, Math.max(zEnd, z1)], { ...SLAB, tint: 0.5, show: ['top'] });
  L.box([x - half - 0.4, floor, z0], [x - half, top, z1], { ...STONE, show: ['east'] });
  L.box([x + half, floor, z0], [x + half + 0.4, top, z1], { ...STONE, show: ['west'] });
  L.box([x - half, top, z0], [x + half, top + 0.2, z1], { ...STONE, show: ['bottom'] });
  const [s0, s1] = [zMoat, zMoat + out * 0.6].sort((p, q) => p - q);
  L.box([x - half, BED, s0], [x + half, (BED + floor) / 2, s1], STONE);
  // Its mouth in the old wall's foot is arched, as the canal's own end is.
  archOver(L, 'x', [zMoat, zMoat - out].sort((p, q) => p - q), [x - half, x + half], [floor, top], STONE);
}

export function buildMoat(L) {
  const { x, n, s } = RING.moat, b = BRIDGES;
  const flights = [
    { side: 'north', head: b.north.at + b.north.w / 2 + FLIGHT.clear, down: 1 },
    { side: 'east', head: b.east.at + b.east.w / 2 + FLIGHT.clear, down: 1 },
    { side: 'west', head: b.west.at + b.west.w / 2 + FLIGHT.clear, down: 1 },
    { side: 'south', head: BARBICAN + FLIGHT.clear, down: 1 },
  ];
  shell(L);
  edge(L, flights.map((f) => ({ ...f, head: f.head - (f.down > 0 ? 0 : FLIGHT.w) })));
  for (const f of flights) waterStairs(L, f);
  bridges(L);
  oldWallFace(L);
  barges(L);
  // The canal's ends are opened in east.js.
  culvert(L, CULVERTS.head, CANAL_BED.z0, FACE.n, -1);
  culvert(L, CULVERTS.foot, CANAL_BED.z1, FACE.s, 1);
  // A lantern in each gate's passage, on its wall.
  wallLantern(L, b.north.at - GATES.north.half, 3.2, FACE.n + 3, 1, 0, { radius: 7 });
  wallLantern(L, FACE.e - 4, 3.2, b.east.at - GATES.east.half, 0, 1, { radius: 7 });
  wallLantern(L, FACE.w + 4, 3.2, b.west.at - GATES.west.half, 0, 1, { radius: 7 });
  wallLantern(L, -GATES.street.half, 3.2, 32, 1, 0, { radius: 7 });
}
