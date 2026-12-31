import { wall, stairs, post, picture, wallLantern, crate, ASHLAR, BRICK, SLATE, PLANK, SLAB, SOOT, CANDLE_LIGHT } from './kit.js';
import { barrel, sacks } from './props.js';
import { ALLEY_END } from './core.js';
import { front } from './houses.js';
import { mulberry32 } from '../rng.js';

// The stack: the brick tower that closes the alley, 30 m high. It is solid to 16 m, the
// height of the roof beside it, and hollow above. Its one door opens onto that roof,
// which is reached the way the roofs of the plaza always were: up the alley by kicks, or
// across from the gatehouse. A stair inside goes to the open top, the highest place to
// stand in the city.
//   sill   where the solid foot ends and the hollow tower begins: the roof beside it
//   deck   the floor of the open top; `rim` the sill of its parapet's crenels, `top`
//          the tops of its merlons
export const STACK = { x0: ALLEY_END, x1: ALLEY_END + 4, z0: -32, z1: -20, sill: 16, deck: 28.9, rim: 29.4, top: 30.2, t: 0.5, door: -30.6 };

const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };

export function buildStack(L) {
  const { x0, x1, z0, z1, sill, deck, rim, top, t, door } = STACK;
  L.box([x0, 0, z0], [x1, sill, z1], { ...BRICK, faces: { top: { ...SLAB, tint: 0.55 } } });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0, to: z1, y0: sill, y1: rim, thick: t, style: BRICK,
    openings: [{ at: door, w: 1.4, y0: sill, y1: sill + 2.8, arch: true }] });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0, to: z1, y0: sill, y1: rim, thick: t, style: BRICK,
    openings: [{ at: -27, w: 0.5, y0: 19.4, y1: 21 }, { at: -27, w: 0.5, y0: 24.6, y1: 26.2 }] });
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0 + t, to: x1 - t, y0: sill, y1: rim, thick: t, style: BRICK });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0 + t, to: x1 - t, y0: sill, y1: rim, thick: t, style: BRICK });

  // Outside, to the yard and to the lane: a brick tower's bays up its solid foot, and
  // stone courses round it. Drawn only.
  const rng = mulberry32(2626), course = { ...ASHLAR, tint: 0.82 };
  // (At the foot of the yard face, between them, is the alley's walled-up arch: below.)
  // No house's ledges: the stack is climbed from inside, by its door and no other way.
  for (const [from, to] of [[z0, -28], [-24, z1]]) front(L, rng, 'brick', { axis: 'z', at: x1 + 0.02, from, to, out: 1 }, 4, 0, 0.1, false);
  front(L, rng, 'brick', { axis: 'z', at: x1 + 0.02, from: z0, to: z1, out: 1 }, sill, 4, 0.1, false);
  front(L, rng, 'brick', { axis: 'x', at: z0 - 0.02, from: x0, to: x1, out: -1 }, sill, 0, 0.1, false);
  for (const y of [8, sill, 22.6]) {
    L.trimBox([x1, y - 0.12, z0], [x1 + 0.07, y + 0.12, z1], course);
    L.trimBox([x0, y - 0.12, z0 - 0.07], [x1 + 0.07, y + 0.12, z0], course);
  }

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

  // The head of the tower, in stone against the brick. A course steps out under the
  // parapet; the parapet is merlons, the size of the city wall's; and at each corner a
  // turret stands out from the wall on its own corbel and ends in a pointed cap.
  const stone = { ...ASHLAR, tint: 0.82 }, pale = { ...ASHLAR, tint: 0.95 };
  for (const [out, y0, y1] of [[0.12, deck - 0.75, deck - 0.45], [0.24, deck - 0.45, deck - 0.15]]) {
    L.trimBox([x0 - out, y0, z0 - out], [x1 + out, y1, z0], pale);
    L.trimBox([x0 - out, y0, z1], [x1 + out, y1, z1 + out], pale);
    L.trimBox([x0 - out, y0, z0], [x0, y1, z1], pale);
    L.trimBox([x1, y0, z0], [x1 + out, y1, z1], pale);
  }
  for (let z = z0 + 2; z <= z1 - 2 + 1e-9; z += 2) {
    for (const [xa, xb] of [[x0, x0 + t], [x1 - t, x1]]) L.box([xa, rim, z - 0.5], [xb, top, z + 0.5], stone);
  }
  for (const [za, zb] of [[z0, z0 + t], [z1 - t, z1]]) L.box([(x0 + x1) / 2 - 0.5, rim, za], [(x0 + x1) / 2 + 0.5, top, zb], stone);
  for (const cx of [x0 + 0.25, x1 - 0.25]) {
    for (const cz of [z0 + 0.25, z1 - 0.25]) {
      L.box([cx - 0.5, deck - 2.4, cz - 0.5], [cx + 0.5, top + 1.2, cz + 0.5], stone);
      for (const [h, y] of [[0.38, deck - 2.8], [0.26, deck - 3.2]]) L.trimBox([cx - h, y, cz - h], [cx + h, y + 0.4, cz + h], pale);
      L.trimBox([cx - 0.58, top + 1.0, cz - 0.58], [cx + 0.58, top + 1.2, cz + 0.58], pale);
      L.pyramid([cx, cz], 0.58, top + 1.2, 1.9, SLATE);
    }
  }
  // A course where the solid foot ends and the tower begins.
  L.trimBox([x0 - 0.1, sill - 0.3, z0 - 0.1], [x1 + 0.1, sill, z0], pale);
  L.trimBox([x0 - 0.1, sill - 0.3, z1], [x1 + 0.1, sill, z1 + 0.1], pale);
  L.trimBox([x1, sill - 0.3, z0], [x1 + 0.1, sill, z1], pale);

  // The yard side: the firing arch at its foot, behind a grating.
  picture(L, 'brickArch', { axis: 'z', at: x1 + 0.02, c: -26, y0: 0, w: 4, h: 4, out: 1 });
  L.trimBox([x0 - 0.12, sill - 0.14, door - 0.9], [x0 + 0.02, sill, door + 0.9], { tex: 'ashlar', tile: 2, tint: 1.05 });
}

export const STACK_ZONES = [
  { min: [STACK.x0, STACK.sill, STACK.z0], max: [STACK.x1, STACK.deck - 0.3, STACK.z1], name: 'hall' },
  // The air at the top is the walls' clear air, from far enough round and below the deck
  // that nothing of the yard's smoke is mixed into it.
  { min: [STACK.x0 - 14, STACK.deck - 5, STACK.z0 - 14], max: [STACK.x1 + 14, 60, STACK.z1 + 14], name: 'heights' },
];
