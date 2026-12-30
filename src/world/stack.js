import { wall, carve, stairs, post, picture, wallLantern, crate, BRICK, PLANK, SLAB, SOOT, CANDLE_LIGHT } from './kit.js';
import { barrel, sacks } from './props.js';
import { ALLEY_END } from './core.js';

// The stack: the brick tower that closes the alley, 30 m high. It is solid to 16 m, the
// height of the roof beside it, and hollow above. Its one door opens onto that roof,
// which is reached the way the roofs of the plaza always were: up the alley by kicks, or
// across from the gatehouse. A stair inside goes to the open top, the highest place to
// stand in the city.
export const STACK = { x0: ALLEY_END, x1: ALLEY_END + 4, z0: -32, z1: -20, sill: 16, deck: 28.9, top: 30, t: 0.5, door: -30.6 };
// The ash hole: a low way through the foot of the stack, from the end of the alley to the
// yard behind it. It is 1.3 m high: there is room to crouch or to slide, not to stand.
export const ASH_HOLE = { z0: -25.6, z1: -24.2, top: 1.3 };

const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };

export function buildStack(L) {
  const { x0, x1, z0, z1, sill, deck, top, t, door } = STACK;
  carve(L, [x0, 0, z0], [x1, sill, z1], { min: [x0, 0, ASH_HOLE.z0], max: [x1, ASH_HOLE.top, ASH_HOLE.z1] },
    { ...BRICK, faces: { top: { ...SLAB, tint: 0.55 } } }, { wall: { ...BRICK, tint: 0.38 }, ceiling: SOOT, floor: SOOT });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0, to: z1, y0: sill, y1: top, thick: t, style: BRICK,
    openings: [{ at: door, w: 1.4, y0: sill, y1: sill + 2.8, arch: true }] });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0, to: z1, y0: sill, y1: top, thick: t, style: BRICK,
    openings: [{ at: -27, w: 0.5, y0: 19.4, y1: 21 }, { at: -27, w: 0.5, y0: 24.6, y1: 26.2 }] });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0 + t, to: x1 - t, y0: sill, y1: top, thick: t, style: BRICK });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0 + t, to: x1 - t, y0: sill, y1: top, thick: t, style: BRICK });

  // Inside: three flights, side by side in turn, with a landing at each end. The first
  // rises from just inside the door.
  const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t;
  const north = iz0 + 1.4, south = iz1 - 1.4, mid = (ix0 + ix1) / 2;
  const west = [ix0, mid - 0.1], east = [mid + 0.1, ix1];
  const rise = (deck - sill) / 3;
  const boards = { ...PLANK, tint: 0.6 };
  for (let i = 0; i < 3; i++) {
    const [a, b] = i % 2 ? west : east;
    const low = sill + i * rise;
    stairs(L, { min: [a, north], max: [b, south], low, high: low + rise, rises: i % 2 ? '-z' : '+z', thick: 0.3, style: boards, open: [i % 2 ? 'east' : 'west'] });
    if (i < 2) {
      const [la, lb] = i % 2 ? [iz0, north] : [south, iz1];
      L.box([ix0, low + rise - 0.3, la], [ix1, low + rise, lb], { ...boards, faces: { bottom: SOOT } });
    }
  }
  // A row of posts up the middle, from the floor to the deck: the flights' inner
  // stringers and the landings hang on them.
  for (const z of [north + 0.07, (north + south) / 2, south - 0.07]) post(L, mid, z, sill, deck - 0.3, { ...boards, tint: 0.42 });
  // The top: a deck with the last flight coming up through it, inside a parapet.
  const lead = { ...SLAB, tint: 0.7, faces: { bottom: SOOT } };
  const hole = south - 4.9;
  L.box([ix0, deck - 0.3, iz0], [mid, deck, iz1], lead);
  L.box([mid, deck - 0.3, iz0], [ix1, deck, hole], lead);
  L.box([mid, deck - 0.3, south], [ix1, deck, iz1], lead);
  crate(L, ix0 + 0.6, iz1 - 0.7, 0.8, 0.3, deck);
  barrel(L, ix0 + 0.5, iz0 + 0.6, deck);
  L.trimBox([ix0 + 0.2, deck, -26.4], [ix0 + 0.75, deck + 0.16, -25.85], ROPE);

  wallLantern(L, mid, sill + 2.3, iz1, 0, -1, { radius: 9, color: CANDLE_LIGHT });
  wallLantern(L, mid, sill + rise + 2.2, iz1, 0, -1, { radius: 9, color: CANDLE_LIGHT });
  wallLantern(L, mid, sill + 2 * rise + 2.2, iz0, 0, 1, { radius: 9, color: CANDLE_LIGHT });
  barrel(L, ix0 + 0.5, -24, sill);
  sacks(L, ix0 + 0.6, -26, 0.4, sill);
  crate(L, ix0 + 0.6, -22.4, 0.9, 0.2, sill);

  // The yard side: the firing arch at its foot, behind a grating.
  picture(L, 'brickArch', { axis: 'z', at: x1 + 0.02, c: -28.7, y0: 0, w: 4, h: 4, out: 1 });
  L.trimBox([x0 - 0.12, sill - 0.14, door - 0.9], [x0 + 0.02, sill, door + 0.9], { tex: 'ashlar', tile: 2, tint: 1.05 });
}

export const STACK_ZONES = [
  { min: [STACK.x0, -1, ASH_HOLE.z0 - 0.2], max: [STACK.x1 + 0.3, ASH_HOLE.top + 0.2, ASH_HOLE.z1 + 0.2], name: 'alley' },
  { min: [STACK.x0, STACK.sill, STACK.z0], max: [STACK.x1, STACK.deck - 0.3, STACK.z1], name: 'hall' },
  // The air at the top is the walls' clear air, from far enough round and below the deck
  // that nothing of the yard's smoke is mixed into it.
  { min: [STACK.x0 - 14, STACK.deck - 5, STACK.z0 - 14], max: [STACK.x1 + 14, 60, STACK.z1 + 14], name: 'heights' },
];
