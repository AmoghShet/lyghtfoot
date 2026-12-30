import { wall, slab, stairs, slopePlanes, span, candles, brazier, wallLantern, ASHLAR, BACKDROP, SLATE, SLAB, PLANK, SOOT, IRONWORK, CANDLE_LIGHT, FLAME_HALO } from './kit.js';
import { CATHEDRAL_Z } from './core.js';
import { CRYPT_HOLES } from './crypt.js';

// The cathedral, front at z = CATHEDRAL_Z facing the plaza, running north to z = -97.
//
//   across (x)   nave -6..6 | arcade walls 6..7 | aisles 7..12.2 | outer walls 12.2..13
//   heights      aisle floor 0, galleries over the aisles and across the south end at 5.6,
//                aisle roofs 9.5..10.5 outside, roof beams 12.6, wall passage 12.6,
//                nave eave 17, ridge 24.5, towers 34
//
// Ways up, easiest first: stairs in each aisle to the galleries; out of a gallery window
// onto a buttress and up to the aisle roof; the hollow towers, climbed by kicking from
// wall to wall, with doorways at 5.6 (gallery), 12.6 (the passage across the front, which
// opens onto the roof beams), 17.6 (east tower only: the nave roof) and 26 (west tower
// only: the belfry windows). The nave roof has no easy way: it is the towers or a jump
// round a tower from the plaza roofs. A stair at the north end of the west aisle goes
// down to the crypt (crypt.js).
export const NAVE = { x: 6, wallX: 7, aisleX: 12.2, outerX: 13, south: -52, north: -96, eave: 17, ridge: 24.5 };
const GALLERY = 5.6;
const BEAMS = 12.6;
const AISLE_EAVE = 9.5;
const BAYS = [-55, -61, -67, -73, -79, -85];          // centres of the arcade openings
const PIERS = [-58, -64, -70, -76, -82, -88];         // lines between them
// One running jump apart (7.4 m at a run), starting one jump from the south gallery.
const CHANDELIERS = [-62, -69.4, -76.8, -84.2];
const TOWER = { x0: 7, x1: 11.5, z0: -52, z1: -47, top: 34, t: 0.6 };

const DARK = { ...ASHLAR, tint: 0.8 };
const FLOOR = { ...SLAB, tint: 0.72, show: ['top'] };
const TIMBER = { ...PLANK, tint: 0.55 };
const CHANDELIER_LIGHT = [0.62, 0.5, 0.28];

function front(L) {
  const z0 = CATHEDRAL_Z - 4, z1 = CATHEDRAL_Z;
  const tunnel = { ...ASHLAR, faces: { east: { tint: 0.6 }, west: { tint: 0.6 }, top: null } };
  L.box([-7, 0, z0], [-2, 7, z1], tunnel);
  L.box([2, 0, z0], [7, 7, z1], tunnel);
  // The drawn opening is a pointed arch; unseen blocks fill its shoulders.
  for (const sx of [-1, 1]) {
    for (const [inner, outer, y] of [[1.5, 2, 4.8], [0.9, 1.5, 5.7], [0.3, 0.9, 6.3]]) {
      const [x0, x1] = span(sx * inner, sx * outer);
      L.box([x0, y, z0], [x1, 7, z1], null);
    }
  }
  L.box([-7, 7, z0], [7, BEAMS, z1], { ...ASHLAR, faces: { bottom: SOOT, top: { ...SLAB, tint: 0.6 } } });
  // The passage inside the wall, tower to tower, with two windows onto the roof beams.
  L.box([-7, BEAMS, z1 - 1.5], [7, 16, z1], { ...ASHLAR, faces: { north: DARK, top: null, bottom: null } });
  wall(L, { axis: 'x', at: z0 + 0.5, from: -7, to: 7, y0: BEAMS, y1: 16, thick: 1, style: DARK,
    openings: [{ at: -4, w: 1.4, y0: BEAMS, y1: 14.8 }, { at: 4, w: 1.4, y0: BEAMS, y1: 14.8 }] });
  L.box([-7, 16, z0], [7, NAVE.eave, z1], { ...ASHLAR, faces: { bottom: SOOT, top: null } });
  wallLantern(L, 0, 14, z1 - 1.5, 0, -1, { radius: 7 });

  // Double door, and the fixed boards above it behind the arch.
  L.door([-2, 0, z1 - 0.7], [0, 4.8, z1 - 0.5], { tex: 'doorLeaf', fit: true });
  L.door([0, 0, z1 - 0.7], [2, 4.8, z1 - 0.5], { tex: 'doorLeaf', fit: true });
  L.box([-2, 4.8, z1 - 0.75], [2, 7, z1 - 0.45], TIMBER);
  L.box([-2, -1, z0], [2, 0, z1], FLOOR);

  const zg = z1 + 0.04;
  L.quad('gateArch', [-2, 0, zg], [2, 0, zg], [2, 7, zg], [-2, 7, zg]);
  L.quad('gateArch', [2, 0, z0 - 0.04], [-2, 0, z0 - 0.04], [-2, 7, z0 - 0.04], [2, 7, z0 - 0.04]);
  for (const x of [-5, 5]) {
    L.quad('gothicWindow', [x - 2, 0, zg], [x + 2, 0, zg], [x + 2, 8, zg], [x - 2, 8, zg]);
    L.quad('glassRed', [x - 0.75, 9.5, zg], [x + 0.75, 9.5, zg], [x + 0.75, 12.5, zg], [x - 0.75, 12.5, zg]);
  }
  L.quad('rose', [-2.3, 12.3, zg + 0.02], [2.3, 12.3, zg + 0.02], [2.3, 16.9, zg + 0.02], [-2.3, 16.9, zg + 0.02]);
  brazier(L, -4.2, z1 + 1.7);
  brazier(L, 4.2, z1 + 1.7);
}

// A hollow tower: four walls round a shaft 3.3 m by 3.8 m, climbed by kicking between
// them. Every doorway's sill is the top of the wall below it, so it can be pulled up onto,
// and the doorways are tall, so a climber arriving a little high still passes through.
function tower(L, side) {
  const { z0, z1, top, t } = TOWER;
  const [x0, x1] = span(side * TOWER.x0, side * TOWER.x1);
  const inner = side > 0 ? x0 + t / 2 : x1 - t / 2, outer = side > 0 ? x1 - t / 2 : x0 + t / 2;
  const xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
  const stone = { ...ASHLAR, faces: { top: null } };

  const north = [
    { at: xc, w: 1.5, y0: 0, y1: 2.6, door: side < 0 },
    { at: xc, w: 1.5, y0: GALLERY, y1: GALLERY + 3.2 },
  ];
  const toNave = [{ at: zc - 0.75, w: 1.5, y0: BEAMS, y1: 15.8 }];
  // Directly above the passage doorway, which then serves as a rest half-way up.
  if (side > 0) toNave.push({ at: zc - 0.75, w: 1.5, y0: 17.6, y1: 20.8 });
  const south = [], away = [];
  if (side < 0) {
    south.push({ at: xc, w: 2, y0: 26, y1: 30 });
    away.push({ at: zc, w: 2, y0: 26, y1: 30 });
  }
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: 0, y1: top, thick: t, style: stone, openings: north });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: top, thick: t, style: stone, openings: south });
  wall(L, { axis: 'z', at: inner, from: z0 + t, to: z1 - t, y0: 0, y1: top, thick: t, style: stone, openings: toNave });
  wall(L, { axis: 'z', at: outer, from: z0 + t, to: z1 - t, y0: 0, y1: top, thick: t, style: stone, openings: away });
  L.box([x0, -1, z0], [x1, 0, z1], FLOOR);
  L.box([x0, top - 0.5, z0], [x1, top, z1], { ...ASHLAR, faces: { bottom: SOOT } });
  L.pyramid([xc, zc], 2.25, top, 11, SLATE);
  L.quad('glassRed', [xc - 0.6, 17.5, z1 + 0.04], [xc + 0.6, 17.5, z1 + 0.04], [xc + 0.6, 20.3, z1 + 0.04], [xc - 0.6, 20.3, z1 + 0.04]);
  for (const y of [3.4, 9.4, 15.8, 22.5, 29]) wallLantern(L, xc, y, z1 - t, 0, -1, { radius: 7 });

  // The turret beside it, as before: too tall to be a way round.
  const [f0, f1] = span(side * 11.5, side * 14);
  L.box([f0, 0, z0], [f1, 26, CATHEDRAL_Z], BACKDROP);
}

function body(L) {
  const { south, north, eave, ridge } = NAVE;
  L.gable({ x0: -7, x1: 7, z0: north, z1: CATHEDRAL_Z, y0: eave, ridge, axis: 'z' },
    { ...SLATE, faces: { south: { ...ASHLAR, tint: 0.9 }, north: { ...ASHLAR, tint: 0.9 }, bottom: SOOT } });
  slab(L, [-14, north - 1], [14, south], -1, 0, FLOOR, [CRYPT_HOLES.cathedral]);

  // North end: a flat wall behind the altar.
  L.box([-13, 0, north - 1], [13, eave, north], { ...ASHLAR, faces: { south: DARK, top: SLATE } });
  L.box([-5, 0, north], [5, 0.3, north + 6], { ...SLAB, tint: 0.85 });
  L.box([-4, 0.3, north], [4, 0.6, north + 5], { ...SLAB, tint: 0.9 });
  L.box([-1.6, 0.6, north + 1], [1.6, 1.7, north + 2], { ...ASHLAR, tint: 1.1 });
  L.quad('rose', [-2.6, 7.5, north + 0.04], [2.6, 7.5, north + 0.04], [2.6, 12.7, north + 0.04], [-2.6, 12.7, north + 0.04]);
  for (const x of [-4.4, 4.4]) L.quad('glassRed', [x - 0.8, 6.5, north + 0.04], [x + 0.8, 6.5, north + 0.04], [x + 0.8, 10.5, north + 0.04], [x - 0.8, 10.5, north + 0.04]);
  candles(L, -3, north + 3.6, 0.6, 9);
  candles(L, 3, north + 3.6, 0.6, 9);

  for (const side of [-1, 1]) {
    const face = side > 0 ? 'east' : 'west';
    // Arcade wall: arches at the floor, gallery openings above, clerestory to the eave.
    const arches = BAYS.map((z) => ({ at: z, w: 4.4, y0: 0, y1: 4.6 }));
    const openings = BAYS.map((z) => ({ at: z, w: 4.4, y0: GALLERY, y1: 9 }));
    const choir = [{ at: -92, w: 2, y0: 0, y1: 3 }, { at: -92, w: 2, y0: GALLERY, y1: 8.6 }];
    wall(L, { axis: 'z', at: side * 6.5, from: north, to: south, y0: 0, y1: eave, thick: 1, style: { ...ASHLAR, faces: { top: null } },
      openings: [...arches, ...openings, ...choir] });
    for (const z of BAYS) {
      for (const x of [side * 7.04, side * 5.96]) {
        const flip = (x > side * 6.5) === (side > 0) ? side : -side;
        L.quad('glassRed', [x, 11.4, z + flip * 0.8], [x, 11.4, z - flip * 0.8], [x, 15.6, z - flip * 0.8], [x, 15.6, z + flip * 0.8]);
      }
    }

    // Outer wall of the aisle: windows low down, a side door, gallery windows above two
    // of the buttresses.
    const stairBays = side < 0 ? [-55, -61] : [-85];
    const low = BAYS.filter((z) => z !== -73 && !stairBays.includes(z)).map((z) => ({ at: z, w: 1.4, y0: 1.2, y1: 4.4 }));
    const high = [-64, -82].map((z) => ({ at: z, w: 1.4, y0: GALLERY + 0.9, y1: 8.8 }));
    wall(L, { axis: 'z', at: side * 12.6, from: north, to: south, y0: 0, y1: AISLE_EAVE, thick: 0.8,
      style: { ...DARK, faces: { [face]: ASHLAR, top: null } },
      openings: [...low, ...high, { at: -73, w: 2, y0: 0, y1: 2.8, door: true }] });
    for (const z of PIERS) {
      const [b0, b1] = span(side * 13, side * 14.2);
      L.box([b0, 0, z - 0.6], [b1, 7.8, z + 0.6], { ...ASHLAR, tint: 1.04 });
    }

    // Gallery floor over the aisle, with the stair coming up through it.
    const [a0, a1] = span(side * 7, side * 12.2);
    const [s0, s1] = span(side * 10.6, side * 12.2);
    const flight = side < 0
      ? { min: [s0, -62.6], max: [s1, -54], rises: '-z', hole: [s0, -62.6, s1, -57] }
      : { min: [s0, -94], max: [s1, -85.4], rises: '+z', hole: [s0, -91, s1, -85.4] };
    slab(L, [a0, north], [a1, south], GALLERY - 0.4, GALLERY, { ...PLANK, tint: 0.7, faces: { bottom: SOOT } }, [flight.hole]);
    stairs(L, { min: flight.min, max: flight.max, low: 0, high: GALLERY, rises: flight.rises, thick: 0.3, style: { ...ASHLAR, tint: 0.9 } });

    // Aisle roof: a lean-to against the clerestory, walkable outside.
    L.solid(slopePlanes({ min: [a0 - (side < 0 ? 0.8 : 0), north], max: [a1 + (side > 0 ? 0.8 : 0), south], low: AISLE_EAVE, high: 10.5, rises: side < 0 ? '+x' : '-x', thick: 0.4 }),
      { ...SLATE, faces: { bottom: SOOT } });

    for (const z of [-58, -70, -82]) candles(L, side * 7.45, z + 1, 0, 7);
    candles(L, side * 11.6, -93, 0, 7);
    wallLantern(L, side * 7, GALLERY + 2.2, -64, side, 0, { radius: 7, color: CANDLE_LIGHT });
    wallLantern(L, side * 7, GALLERY + 2.2, -82, side, 0, { radius: 7, color: CANDLE_LIGHT });
  }

  // Gallery across the south end, joining the two sides above the entrance. The two
  // piers under its edge are flush with it: a wall to run up from the nave floor.
  L.box([-6, GALLERY - 0.4, south - 4], [6, GALLERY, south], { ...PLANK, tint: 0.7, faces: { bottom: SOOT } });
  for (const x of [-4.6, 3.4]) L.box([x, 0, south - 4], [x + 1.2, GALLERY - 0.4, south - 3.2], DARK);

  // Roof beams: one across at every pier line, and two running the length of the nave
  // from the windows of the wall passage.
  for (const z of PIERS) L.box([-6, BEAMS - 0.6, z - 0.3], [6, BEAMS, z + 0.3], TIMBER);
  for (const x of [-4, 4]) L.box([x - 0.3, BEAMS - 0.6, north], [x + 0.3, BEAMS, south], TIMBER);

  // Chandeliers down the middle, hung low enough to step onto from the galleries.
  for (const z of CHANDELIERS) {
    L.fitting(() => {
      L.box([-1.3, GALLERY - 0.25, z - 1.3], [1.3, GALLERY, z + 1.3], { ...IRONWORK, faces: { top: { ...PLANK, tint: 0.5 } } });
    });
    L.trimBox([-0.04, GALLERY, z - 0.04], [0.04, BEAMS - 0.6, z + 0.04], IRONWORK);
    L.lamp(0, GALLERY + 0.9, z, 15, CHANDELIER_LIGHT);
    L.halo(0, GALLERY + 0.6, z, 2.2, FLAME_HALO);
  }
}

export function buildCathedral(L) {
  front(L);
  tower(L, -1);
  tower(L, 1);
  body(L);
}

export const CATHEDRAL_ZONES = [
  { min: [-13, -2, -97], max: [13, NAVE.eave, CATHEDRAL_Z - 0.5], name: 'nave' },
  { min: [-11.5, -2, -52], max: [-7, 34, -47], name: 'nave' },
  { min: [7, -2, -52], max: [11.5, 34, -47], name: 'nave' },
];
