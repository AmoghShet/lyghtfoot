import { wall, stairs, slopePlanes, picture, wallLantern, crate, BRICK, PLANK, SLAB, SOOT, IRONWORK, CANDLE_LIGHT } from './kit.js';
import { barrel, sacks } from './props.js';
import { ALLEY_END } from './core.js';

const CHUTE_Z0 = -27.5, CHUTE_Z1 = -25.1;

// The stack: the brick tower that closes the alley, 30 m high, the foundry's. It is solid
// to 6.5 m and hollow above. Its only door is a hoist door on the yard side, with its
// sill at 6.5 m: higher than any run-up reaches off flat ground. A stair inside goes to
// the open top, the highest place to stand in the city.
export const STACK = { x0: ALLEY_END, x1: ALLEY_END + 4, z0: -32, z1: -20, sill: 6.5, deck: 28.9, top: 30, t: 0.5, door: (CHUTE_Z0 + CHUTE_Z1) / 2 };

// The coal chute: coal comes off the barges onto a staging 8 m up, and goes down a plank
// chute to the foot of the stack. The chute falls 8 m in 8 m and ends 8.5 m short of the
// wall (any nearer, and a leap from the staging would reach the door). Sliding down it is the one way to carry enough speed into that wall: about
// 17 m/s at the foot, where the door needs 15.5 m/s at the jump.
// The staging stands beside the head of the chute, not behind it. Anyone who comes at a
// slope this steep with speed flies clear over it and gains nothing; stepping onto it
// from the side, running down and then dropping into a slide always works.
export const CHUTE = { z0: CHUTE_Z0, z1: CHUTE_Z1, foot: 34.5, head: 42.5, top: 8 };
export const STAGING = { x0: 41, x1: 47.5, z0: -24.9, z1: -22.1, turn: 53.7 };

const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };
const TIMBER = { ...PLANK, tint: 0.5 };

export function buildStack(L) {
  tower(L);
  chute(L);
}

function tower(L) {
  const { x0, x1, z0, z1, sill, deck, top, t, door } = STACK;
  L.box([x0, 0, z0], [x1, sill, z1], { ...BRICK, faces: { top: { ...SLAB, tint: 0.55 } } });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0, to: z1, y0: sill, y1: top, thick: t, style: BRICK });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0, to: z1, y0: sill, y1: top, thick: t, style: BRICK,
    openings: [{ at: door, w: 3, y0: sill, y1: sill + 3.6, arch: true }, { at: -28, w: 0.5, y0: 13.4, y1: 15 }, { at: -28, w: 0.5, y0: 24.6, y1: 26.2 }] });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0 + t, to: x1 - t, y0: sill, y1: top, thick: t, style: BRICK });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0 + t, to: x1 - t, y0: sill, y1: top, thick: t, style: BRICK });

  // Inside: four flights, two side by side, with a landing at each end.
  const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t;
  const north = iz0 + 1.4, south = iz1 - 1.4, mid = (ix0 + ix1) / 2;
  const west = [ix0, mid - 0.1], east = [mid + 0.1, ix1];
  const rise = (deck - sill) / 4;
  const boards = { ...PLANK, tint: 0.6 };
  for (let i = 0; i < 4; i++) {
    const [a, b] = i % 2 ? east : west;
    const low = sill + i * rise;
    stairs(L, { min: [a, north], max: [b, south], low, high: low + rise, rises: i % 2 ? '+z' : '-z', thick: 0.3, style: boards });
    if (i < 3) {
      const [la, lb] = i % 2 ? [south, iz1] : [iz0, north];
      L.box([ix0, low + rise - 0.3, la], [ix1, low + rise, lb], { ...boards, faces: { bottom: SOOT } });
    }
  }
  // The top: a deck with the last flight coming up through it, inside a parapet.
  const lead = { ...SLAB, tint: 0.7, faces: { bottom: SOOT } };
  const hole = south - 4.2;
  L.box([ix0, deck - 0.3, iz0], [mid, deck, iz1], lead);
  L.box([mid, deck - 0.3, iz0], [ix1, deck, hole], lead);
  L.box([mid, deck - 0.3, south], [ix1, deck, iz1], lead);
  crate(L, ix0 + 0.6, iz0 + 0.7, 0.8, 0.3, deck);
  barrel(L, ix0 + 0.5, iz1 - 0.6, deck);
  L.trimBox([ix0 + 0.2, deck, -26.4], [ix0 + 0.75, deck + 0.16, -25.85], ROPE);

  wallLantern(L, mid, sill + 2.3, iz1, 0, -1, { radius: 9, color: CANDLE_LIGHT });
  wallLantern(L, mid, sill + rise + 2.2, iz0, 0, 1, { radius: 9, color: CANDLE_LIGHT });
  wallLantern(L, mid, sill + 2 * rise + 2.2, iz1, 0, -1, { radius: 9, color: CANDLE_LIGHT });
  wallLantern(L, mid, sill + 3 * rise + 2.2, iz0, 0, 1, { radius: 9, color: CANDLE_LIGHT });
  barrel(L, ix1 - 0.5, iz0 + 0.5, sill);
  sacks(L, ix1 - 0.7, iz0 + 1.5, 0.4, sill);
  crate(L, ix1 - 0.6, north + 0.9, 0.9, 0.2, sill);

  // The yard side: the firing arch at its foot behind a grating, and the hoist over the door.
  picture(L, 'brickArch', { axis: 'z', at: x1 + 0.02, c: door, y0: 0, w: 4, h: 4, out: 1 });
  L.trimBox([x1 - 0.02, sill - 0.14, door - 1.7], [x1 + 0.12, sill, door + 1.7], { tex: 'ashlar', tile: 2, tint: 1.05 });
  L.trimBox([x1 - 0.3, sill + 3.95, door - 0.09], [x1 + 1.3, sill + 4.13, door + 0.09], TIMBER);
  L.trimBox([x1 + 1.07, sill + 2.9, door - 0.03], [x1 + 1.13, sill + 3.95, door + 0.03], ROPE);
  L.trimBox([x1 + 1.02, sill + 2.7, door - 0.08], [x1 + 1.18, sill + 2.9, door + 0.08], IRONWORK);
}

function chute(L) {
  const { z0, z1, foot, head, top } = CHUTE;
  const boards = { ...PLANK, tint: 0.72, faces: { bottom: SOOT } };
  // The lowest stretch stands on the ground, boarded in; above it the chute is carried on trestles.
  const split = foot + 3;
  L.solid(slopePlanes({ min: [foot, z0], max: [split, z1], low: 0, high: 3, rises: '+x', base: 0 }), { ...PLANK, tint: 0.72 });
  L.solid(slopePlanes({ min: [split, z0], max: [head, z1], low: 3, high: top, rises: '+x', thick: 0.3 }), boards);
  // Its sides: a board down the far side all the way, and down the near side as far as
  // the staging; a back board closes the head.
  const side = (za, zb, to) => L.solid(slopePlanes({ min: [foot, za], max: [to, zb], low: 1.1, high: to - foot + 1.1, rises: '+x', thick: 1.4 }), TIMBER);
  side(z0 - 0.12, z0, head);
  side(z1, z1 + 0.12, STAGING.x0);
  L.box([head, top - 0.3, z0 - 0.12], [head + 0.14, top + 1.1, z1], TIMBER);
  L.box([STAGING.x0, top - 0.3, z1], [head + 0.14, top, STAGING.z0], boards);

  // The staging, and the two flights up to it from the quay side.
  const s = STAGING;
  L.box([s.x0, top - 0.3, s.z0], [s.x1, top, s.z1], boards);
  const half = (s.z1 - s.z0) / 2 - 0.1;
  const steps = { ...PLANK, tint: 0.6 };
  stairs(L, { min: [s.x1, s.z0], max: [s.turn - 1.2, s.z0 + half], low: 0, high: top / 2, rises: '+x', thick: 0.3, style: steps });
  L.box([s.turn - 1.2, top / 2 - 0.3, s.z0], [s.turn, top / 2, s.z1], boards);
  stairs(L, { min: [s.x1, s.z1 - half], max: [s.turn - 1.2, s.z1], low: top / 2, high: top, rises: '-x', thick: 0.3, style: steps });

  const post = (x, z, y0, y1) => L.trimBox([x - 0.09, y0, z - 0.09], [x + 0.09, y1, z + 0.09], TIMBER);
  const under = (x) => x - foot - 0.3;
  for (const z of [z0 + 0.09, z1 - 0.09]) {
    for (const x of [split + 2, split + 4.2]) post(x, z, 0, under(x));
    L.trimBox([split + 2, 2.4, z - 0.05], [split + 4.2, 2.56, z + 0.05], TIMBER);
  }
  post(head - 0.1, z0 + 0.09, 0, top - 0.4);
  for (const z of [s.z0 + 0.09, s.z1 - 0.09]) {
    for (const x of [s.x0 + 0.1, s.x1 - 0.1]) post(x, z, 0, top - 0.3);
    post(s.turn - 0.1, z, 0, top / 2 - 0.3);
    L.trimBox([s.x0 + 0.1, 3.6, z - 0.05], [s.x1 - 0.1, 3.76, z + 0.05], TIMBER);
  }
  for (const x of [s.x0 + 0.1, s.x1 - 0.1]) L.trimBox([x - 0.05, 3.6, s.z0], [x + 0.05, 3.76, s.z1], TIMBER);
  // Rails: along the staging's open south side and its west end; the north side is open
  // where it meets the chute.
  const rail = (a, b) => {
    L.trimBox([Math.min(a[0], b[0]) - 0.04, top + 0.95, Math.min(a[1], b[1]) - 0.04], [Math.max(a[0], b[0]) + 0.04, top + 1.03, Math.max(a[1], b[1]) + 0.04], TIMBER);
    for (const [x, z] of [a, b]) post(x, z, top, top + 1);
  };
  rail([s.x0 + 0.1, s.z1 - 0.1], [s.x1 - 1.6, s.z1 - 0.1]);
  rail([s.x0 + 0.1, s.z0 + 1.3], [s.x0 + 0.1, s.z1 - 0.1]);
  rail([head + 0.3, s.z0 + 0.1], [s.x1 - 0.1, s.z0 + 0.1]);
  // What is on the staging: coal waiting to go down, and a lantern to work by.
  sacks(L, s.x1 - 0.7, s.z0 + 0.55, 0.3, top);
  barrel(L, s.x0 + 0.55, s.z1 - 0.55, top);
  post(s.x1 - 0.1, s.z0 + 0.09, top, top + 2.4);
  wallLantern(L, s.x1 - 0.1, top + 1.9, s.z0 + 0.09, -1, 0, { radius: 9 });
}

export const STACK_ZONES = [
  { min: [STACK.x0, STACK.sill, STACK.z0], max: [STACK.x1, STACK.deck - 0.3, STACK.z1], name: 'hall' },
  // The air at the top is the walls' clear air, from far enough round and below the deck
  // that nothing of the yard's smoke is mixed into it.
  { min: [STACK.x0 - 14, STACK.deck - 5, STACK.z0 - 14], max: [STACK.x1 + 14, 60, STACK.z1 + 14], name: 'heights' },
];
