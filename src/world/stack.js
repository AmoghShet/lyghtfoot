import { wall, stairs, slopePlanes, picture, wallLantern, crate, BRICK, PLANK, SLAB, SLATE, SOOT, IRONWORK, CANDLE_LIGHT } from './kit.js';
import { barrel, sacks } from './props.js';
import { ALLEY_END } from './core.js';
import { east } from './plan.js';
import { BACK_HOUSE } from './east.js';
import { eaveOf } from './houses.js';

// The stack: the brick tower that closes the alley, 30 m high, the foundry's. It is solid
// to 9.5 m and hollow above. Its only door is a hoist door in its north face, with its
// sill at 9.5 m. A stair inside goes to the open top, the highest place to stand in the
// city.
export const STACK = { x0: ALLEY_END, x1: ALLEY_END + 4, z0: -32, z1: -20, sill: 9.5, deck: 28.9, top: 30, t: 0.5, door: ALLEY_END + 2 };

// The catslide: the house that backs onto the yard north of the stack has its south roof
// carried on down over a lean-to, as back roofs are, to a flat roof `flat` high over the
// coal hole at the end. The whole slope is the house's own roof pitch. The flat ends
// across a lane from the stack's north face, and the door is 6.5 m above it: a run-up
// reaches that only at 15.5 m/s, which a slide down this roof gives and nothing on the
// level does.
const HOUSE = { x0: east.x(BACK_HOUSE[0]), x1: east.x(BACK_HOUSE[2]), south: east.z(BACK_HOUSE[3]), eave: eaveOf('brick', 3) };
const LANE = 4.5, FLAT_RUN = 4, PITCH = 0.95;
export const CATSLIDE = {
  ...HOUSE,
  foot: STACK.z0 - LANE - FLAT_RUN,                                                   // where the slope meets the flat
  end: STACK.z0 - LANE,                                                               // the flat's edge over the lane
  flat: HOUSE.eave - PITCH * (STACK.z0 - LANE - FLAT_RUN - HOUSE.south),
};
if (CATSLIDE.flat < 2.4 || CATSLIDE.flat > 3.9) throw new Error(`The catslide would end ${CATSLIDE.flat.toFixed(2)} m up: too low to be a roof or too high to pull up onto`);
if (Math.abs(STACK.sill - CATSLIDE.flat - 6.5) > 0.06) throw new Error(`The stack's sill should be 6.5 m above the catslide's flat roof (${CATSLIDE.flat.toFixed(2)} m)`);

const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };
const TIMBER = { ...PLANK, tint: 0.5 };

export function buildStack(L) {
  tower(L);
  catslide(L);
}

function tower(L) {
  const { x0, x1, z0, z1, sill, deck, top, t, door } = STACK;
  L.box([x0, 0, z0], [x1, sill, z1], { ...BRICK, faces: { top: { ...SLAB, tint: 0.55 } } });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0, to: z1, y0: sill, y1: top, thick: t, style: BRICK });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0, to: z1, y0: sill, y1: top, thick: t, style: BRICK,
    openings: [{ at: -27, w: 0.5, y0: 15.4, y1: 17 }, { at: -27, w: 0.5, y0: 24.6, y1: 26.2 }] });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0 + t, to: x1 - t, y0: sill, y1: top, thick: t, style: BRICK,
    openings: [{ at: door, w: 2.4, y0: sill, y1: sill + 3.4, arch: true }] });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0 + t, to: x1 - t, y0: sill, y1: top, thick: t, style: BRICK });

  // Inside: four flights, two side by side, with a landing at each end. The first rises
  // from just inside the door.
  const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t;
  const north = iz0 + 1.4, south = iz1 - 1.4, mid = (ix0 + ix1) / 2;
  const west = [ix0, mid - 0.1], east = [mid + 0.1, ix1];
  const rise = (deck - sill) / 4;
  const boards = { ...PLANK, tint: 0.6 };
  for (let i = 0; i < 4; i++) {
    const [a, b] = i % 2 ? west : east;
    const low = sill + i * rise;
    stairs(L, { min: [a, north], max: [b, south], low, high: low + rise, rises: i % 2 ? '-z' : '+z', thick: 0.3, style: boards, open: [i % 2 ? 'east' : 'west'] });
    if (i < 3) {
      const [la, lb] = i % 2 ? [iz0, north] : [south, iz1];
      L.box([ix0, low + rise - 0.3, la], [ix1, low + rise, lb], { ...boards, faces: { bottom: SOOT } });
    }
  }
  // The top: a deck with the last flight coming up through it, inside a parapet.
  const lead = { ...SLAB, tint: 0.7, faces: { bottom: SOOT } };
  const hole = north + 4.2;
  L.box([mid, deck - 0.3, iz0], [ix1, deck, iz1], lead);
  L.box([ix0, deck - 0.3, hole], [mid, deck, iz1], lead);
  L.box([ix0, deck - 0.3, iz0], [mid, deck, north], lead);
  crate(L, ix1 - 0.6, iz1 - 0.7, 0.8, 0.3, deck);
  barrel(L, ix1 - 0.5, iz0 + 0.6, deck);
  L.trimBox([ix1 - 0.75, deck, -26.4], [ix1 - 0.2, deck + 0.16, -25.85], ROPE);

  wallLantern(L, mid, sill + 2.3, iz1, 0, -1, { radius: 9, color: CANDLE_LIGHT });
  wallLantern(L, mid, sill + rise + 2.2, iz1, 0, -1, { radius: 9, color: CANDLE_LIGHT });
  wallLantern(L, mid, sill + 2 * rise + 2.2, iz0, 0, 1, { radius: 9, color: CANDLE_LIGHT });
  wallLantern(L, mid, sill + 3 * rise + 2.2, iz1, 0, -1, { radius: 9, color: CANDLE_LIGHT });
  barrel(L, ix0 + 0.5, iz0 + 0.5, sill);
  sacks(L, ix0 + 0.6, iz0 + 1.5, 0.4, sill);
  crate(L, ix0 + 0.6, south + 0.75, 0.9, 0.2, sill);

  // The yard side: the firing arch at its foot behind a grating. The north side: the
  // hoist over the door.
  picture(L, 'brickArch', { axis: 'z', at: x1 + 0.02, c: -26, y0: 0, w: 4, h: 4, out: 1 });
  L.trimBox([door - 1.4, sill - 0.14, z0 - 0.12], [door + 1.4, sill, z0 + 0.02], { tex: 'ashlar', tile: 2, tint: 1.05 });
  L.trimBox([door - 0.09, sill + 3.75, z0 - 1.3], [door + 0.09, sill + 3.93, z0 + 0.3], TIMBER);
  L.trimBox([door - 0.03, sill + 2.8, z0 - 1.13], [door + 0.03, sill + 3.75, z0 - 1.07], ROPE);
  L.trimBox([door - 0.08, sill + 2.6, z0 - 1.18], [door + 0.08, sill + 2.8, z0 - 1.02], IRONWORK);
}

function catslide(L) {
  const { x0, x1, south, eave, foot, end, flat } = CATSLIDE;
  const brick = { ...BRICK, tint: 0.92 };
  // The lean-to under the roof and the coal hole at its end are one mass of brick.
  L.solid(slopePlanes({ min: [x0, south], max: [x1, foot], low: flat, high: eave, rises: '-z', base: 0 }),
    { ...brick, faces: { slope: SLATE } });
  L.box([x0, 0, foot], [x1, flat, end], { ...brick, faces: { top: { ...SLAB, tint: 0.62 } } });
  // A course along the roof's foot, the coal hole's grating toward the yard, and blind
  // bays down each flank.
  L.trimBox([x0 - 0.06, flat - 0.22, foot], [x1 + 0.06, flat - 0.02, end + 0.06], { tex: 'ashlar', tile: 2, tint: 0.9 });
  picture(L, 'brickArch', { axis: 'x', at: end + 0.02, c: (x0 + x1) / 2, y0: 0, w: 2.6, h: 2.6, out: 1, tint: 0.9 });
  for (const [x, out] of [[x0 - 0.02, -1], [x1 + 0.02, 1]]) {
    picture(L, 'brickPlain', { axis: 'z', at: x, c: south + 2.4, y0: 0, w: 4, h: 4, out, tint: 0.92 });
  }
  wallLantern(L, x1, 2.2, (foot + end) / 2, 1, 0, { radius: 8 });
}

export const STACK_ZONES = [
  { min: [STACK.x0, STACK.sill, STACK.z0], max: [STACK.x1, STACK.deck - 0.3, STACK.z1], name: 'hall' },
  // The air at the top is the walls' clear air, from far enough round and below the deck
  // that nothing of the yard's smoke is mixed into it.
  { min: [STACK.x0 - 14, STACK.deck - 5, STACK.z0 - 14], max: [STACK.x1 + 14, 60, STACK.z1 + 14], name: 'heights' },
];
