import { wall, slab, stairs, slopePlanes, span, candles, brazier, wallLantern, picture, lay, paving, octagon, octagonPlanes, crate, scaffold, shed, ASHLAR, BACKDROP, SLATE, SLAB, PLANK, SOOT, IRONWORK, CANDLE_LIGHT, FLAME_HALO } from './kit.js';
import { west as WEST, east as EAST } from './plan.js';
import { pew, table, bench, bookcase, tomb, altar, barrel, sacks, banner, runner, booth, deadTree, OAK, BOARD, DARK_BOARD } from './props.js';
import { CATHEDRAL_Z } from './core.js';
import { CRYPT_HOLES } from './crypt.js';
import { ledge } from './relief.js';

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
const BUTTRESS = 7.8;
const SILL = GALLERY + 0.9;                              // of the gallery windows
const STEPS = [-64, -82];                              // the buttresses a gallery window opens onto
const BAYS = [-55, -61, -67, -73, -79, -85];          // centres of the arcade openings
const PIERS = [-58, -64, -70, -76, -82, -88];         // lines between them
// One running jump apart (7.4 m at a run), starting one jump from the south gallery.
const CHANDELIERS = [-62, -69.4, -76.8, -84.2];
const TOWER = { x0: 7, x1: 11.5, z0: -52, z1: -47, top: 34, t: 0.6 };

const DARK = { ...ASHLAR, tint: 0.8 };
const FLOOR = { ...SLAB, tint: 0.72, show: ['top'] };
const TIMBER = { ...PLANK, tint: 0.55 };
const CHANDELIER_LIGHT = [0.62, 0.5, 0.28];
export const SACRISTY = 6.05;   // a ledge a run-up reaches only out of a slide
const CEILING = { tex: 'rafters', tile: 2, tint: 0.62 };
const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };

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
    openings: [{ at: -4, w: 1.4, y0: BEAMS, y1: 14.8, arch: true }, { at: 4, w: 1.4, y0: BEAMS, y1: 14.8, arch: true }] });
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
    { at: xc, w: 1.5, y0: 0, y1: 3.2, door: side < 0, arch: true },
    { at: xc, w: 1.5, y0: GALLERY, y1: GALLERY + 3.2, arch: true },
  ];
  const toNave = [{ at: zc - 0.75, w: 1.5, y0: BEAMS, y1: 15.8, arch: true }];
  // Directly above the passage doorway, which then serves as a rest half-way up.
  if (side > 0) toNave.push({ at: zc - 0.75, w: 1.5, y0: 17.6, y1: 20.8, arch: true });
  // The west tower's belfry opens south, over the plaza. Its west face has the turret's
  // roof against it.
  const south = side < 0 ? [{ at: xc, w: 2, y0: 26, y1: 30, arch: true }] : [];
  wall(L, { axis: 'x', at: z0 + t / 2, from: x0, to: x1, y0: 0, y1: top, thick: t, style: stone, openings: north });
  wall(L, { axis: 'x', at: z1 - t / 2, from: x0, to: x1, y0: 0, y1: top, thick: t, style: stone, openings: south });
  wall(L, { axis: 'z', at: inner, from: z0 + t, to: z1 - t, y0: 0, y1: top, thick: t, style: stone, openings: toNave });
  wall(L, { axis: 'z', at: outer, from: z0 + t, to: z1 - t, y0: 0, y1: top, thick: t, style: stone });
  // The plaza's own paving runs a metre under the tower's south end.
  L.box([x0, -1, z0], [x1, 0, CATHEDRAL_Z], FLOOR);
  L.box([side > 0 ? 8 : x0, -1, CATHEDRAL_Z], [side > 0 ? x1 : -8, 0, z1], FLOOR);
  L.box([x0, top - 0.5, z0], [x1, top, z1], { ...ASHLAR, faces: { bottom: SOOT } });
  L.pyramid([xc, zc], 2.25, top, 11, SLATE);
  L.quad('glassRed', [xc - 0.6, 17.5, z1 + 0.04], [xc + 0.6, 17.5, z1 + 0.04], [xc + 0.6, 20.3, z1 + 0.04], [xc - 0.6, 20.3, z1 + 0.04]);
  for (const y of [3.4, 9.4, 15.8, 22.5]) wallLantern(L, xc, y, z1 - t, 0, -1, { radius: 7 });
  // The bell hangs above the highest opening; its rope runs down the middle of the shaft.
  L.box([x0 + t, 32.6, zc - 0.2], [x1 - t, 33, zc + 0.2], DARK_BOARD);
  octagon(L, [xc, zc], 0.85, 30.9, 32.6, { tex: 'bell', fit: true, faces: { bottom: SOOT } });
  L.trimBox([xc - 0.02, 1.2, zc - 0.02], [xc + 0.02, 30.9, zc + 0.02], ROPE);

  // The turret beside it, as before: too tall to be a way round.
  const [f0, f1] = span(side * 11.5, side * 14);
  L.box([f0, 0, z0], [f1, 26, CATHEDRAL_Z], BACKDROP);
  L.trimBox([f0 - 0.12, 25.6, z0 - 0.12], [f1 + 0.12, 26, CATHEDRAL_Z + 0.12], { ...ASHLAR, tint: 0.9 });
  L.gable({ x0: f0 - 0.12, x1: f1 + 0.12, z0: z0 - 0.12, z1: CATHEDRAL_Z + 0.12, y0: 26, ridge: 29.2, axis: 'z' }, { ...SLATE, faces: { north: stone, south: stone, bottom: SOOT } });
}

function body(L) {
  const { south, north, eave, ridge } = NAVE;
  L.gable({ x0: -7, x1: 7, z0: north, z1: CATHEDRAL_Z, y0: eave, ridge, axis: 'z' },
    { ...SLATE, faces: { south: { ...ASHLAR, tint: 0.9 }, north: { ...ASHLAR, tint: 0.9 }, bottom: { ...CEILING, tint: 1.3 } } });
  slab(L, [-14, north - 1], [14, south], -1, 0, FLOOR, [CRYPT_HOLES.cathedral]);
  paving(L, 'tile', [-6, north], [6, south], 2, 0.78, 0.012);

  // North end: a flat wall behind the altar.
  L.box([-13, 0, north - 1], [13, eave, north], { ...ASHLAR, faces: { south: DARK, top: SLATE } });
  L.box([-5, 0, north], [5, 0.3, north + 6], { ...SLAB, tint: 0.85 });
  L.box([-4, 0.3, north], [4, 0.6, north + 5], { ...SLAB, tint: 0.9 });
  L.quad('rose', [-2.6, 7.5, north + 0.04], [2.6, 7.5, north + 0.04], [2.6, 12.7, north + 0.04], [-2.6, 12.7, north + 0.04]);
  for (const x of [-4.4, 4.4]) L.quad('glassRed', [x - 0.8, 6.5, north + 0.04], [x + 0.8, 6.5, north + 0.04], [x + 0.8, 10.5, north + 0.04], [x - 0.8, 10.5, north + 0.04]);
  candles(L, -3, north + 3.6, 0.6, 9);
  candles(L, 3, north + 3.6, 0.6, 9);

  for (const side of [-1, 1]) {
    const face = side > 0 ? 'east' : 'west';
    // Arcade wall: arches at the floor, gallery openings above, clerestory to the eave.
    const arches = BAYS.map((z) => ({ at: z, w: 4.4, y0: 0, y1: 4.6, arch: true }));
    const openings = BAYS.map((z) => ({ at: z, w: 4.4, y0: GALLERY, y1: 9, arch: true }));
    const choir = [{ at: -92, w: 2, y0: 0, y1: 3.6, arch: true }, { at: -92, w: 2, y0: GALLERY, y1: 8.6, arch: true }];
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
    const low = BAYS.filter((z) => z !== -73 && !stairBays.includes(z)).map((z) => ({ at: z, w: 1.4, y0: 1.2, y1: 4.4, arch: true }));
    const high = STEPS.map((z) => ({ at: z, w: 1.4, y0: SILL, y1: 8.8, arch: true }));
    // The wall stops just under the roof's edge, so the two do not share a face.
    wall(L, { axis: 'z', at: side * 12.6, from: north, to: south, y0: 0, y1: AISLE_EAVE - 0.42, thick: 0.8,
      style: { ...DARK, faces: { [face]: ASHLAR, top: null } },
      openings: [...low, ...high, { at: -73, w: 2, y0: 0, y1: 3.6, door: true, arch: true }] });
    // The buttress under a gallery window stops at its sill: the window opens onto its head.
    for (const z of PIERS) {
      const [b0, b1] = span(side * 13, side * 14.2);
      L.box([b0, 0, z - 0.6], [b1, STEPS.includes(z) ? SILL : BUTTRESS, z + 0.6], { ...ASHLAR, tint: 1.04 });
    }

    // Gallery floor over the aisle, with the stair coming up through it.
    const [a0, a1] = span(side * 7, side * 12.2);
    const [s0, s1] = span(side * 10.6, side * 12.2);
    const flight = side < 0
      ? { min: [s0, -62.6], max: [s1, -54], rises: '-z', hole: [s0, -62.6, s1, -57], open: ['east'] }
      : { min: [s0, -94], max: [s1, -85.4], rises: '+z', hole: [s0, -91, s1, -85.4], open: ['west'] };
    slab(L, [a0, north], [a1, south], GALLERY - 0.4, GALLERY, { ...PLANK, tint: 0.7, faces: { bottom: CEILING } }, [flight.hole]);
    stairs(L, { min: flight.min, max: flight.max, low: 0, high: GALLERY, rises: flight.rises, thick: 0.3, style: { ...ASHLAR, tint: 0.9 }, open: flight.open });

    // Aisle roof: a lean-to against the clerestory, walkable outside.
    L.solid(slopePlanes({ min: [a0 - (side < 0 ? 0.8 : 0), north], max: [a1 + (side > 0 ? 0.8 : 0), south], low: AISLE_EAVE, high: 10.5, rises: side < 0 ? '+x' : '-x', thick: 0.4 }),
      { ...SLATE, faces: { slope: SLATE, bottom: CEILING } });

    for (const z of [-58, -70, -82]) candles(L, side * 7.45, z + 1, 0, 7);
    // The east aisle's stair starts where the west aisle has its last candles: these
    // stand in the corner beside its foot.
    if (side < 0) candles(L, -11.6, -93, 0, 7);
    else candles(L, 7.28, -95.55, 0, 7);
    wallLantern(L, side * 7, GALLERY + 2.2, -64, side, 0, { radius: 7, color: CANDLE_LIGHT });
    wallLantern(L, side * 7, GALLERY + 2.2, -82, side, 0, { radius: 7, color: CANDLE_LIGHT });
  }

  // Gallery across the south end, joining the two sides above the entrance. The two
  // piers under its edge are flush with it: a wall to run up from the nave floor.
  L.box([-6, GALLERY - 0.4, south - 4], [6, GALLERY, south], { ...PLANK, tint: 0.7, faces: { bottom: CEILING } });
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

// What stands in the building. The middle of the nave, the aisles' lanes and every way
// in are left clear; the rest is as a church is: benches, a pulpit, a screen before the
// choir, the altar and its painting, tombs along the walls, books in the galleries.
function furnish(L) {
  const { south, north } = NAVE;

  // Pier mouldings: a base and a capital round every pier, and a shaft up its nave face
  // to the roof beams. Drawn only: they stand a hand's width proud of the stone.
  const stub = [south - 0.4, north + 1.5];
  for (const side of [-1, 1]) {
    const [m0, m1] = span(side * 5.9, side * 7.1);
    for (const z of [...PIERS, ...stub]) {
      const half = PIERS.includes(z) ? 0.88 : 0.48;
      for (const [y0, y1, tint] of [[0, 0.4, 0.92], [1.72, 1.96, 1.14], [GALLERY, GALLERY + 0.3, 0.92], [6.12, 6.36, 1.14]]) {
        L.trimBox([m0, y0, z - half], [m1, y1, z + half], { ...ASHLAR, tint });
      }
    }
    for (const z of PIERS) {
      const [s0, s1] = span(side * 5.86, side * 6);
      L.trimBox([s0, 0.4, z - 0.22], [s1, BEAMS - 0.6, z + 0.22], { tex: 'ashlar', tile: 2, tint: 1.1 });
    }
    for (const z of [-64, -76, -88]) banner(L, { axis: 'z', at: side * 5.86, c: z, top: 12, w: 1, out: -side });
  }

  // A plinth and a sill course along the inside of the aisle walls, broken at the doors.
  for (const side of [-1, 1]) {
    const [c0, c1] = span(side * 12.2, side * 12.13);
    for (const [za, zb] of [[north, -74], [-72, south]]) {
      L.trimBox([c0, 0, za], [c1, 0.36, zb], { ...ASHLAR, tint: 0.7 });
      L.trimBox([c0, 1.06, za], [c1, 1.2, zb], { ...ASHLAR, tint: 1.08 });
    }
  }

  // The north end, from the green: the one great wall in the city with open ground in
  // front of it and nothing run along it, so it is the one most built out. Buttresses of
  // two heights, each with a foot to start from, a ledge from the lower to the taller, a
  // gallery under the rose and a turret at each corner make a way up that goes from side
  // to side, a tier at a time. No ledge has another close over it, and every pull from
  // a ledge is onto something a run along it meets side on (see relief.js).
  const F = north - 1, TIER = 3.25, face = { axis: 'x', at: F, out: -1 };
  const mass = { ...ASHLAR, tint: 0.9, faces: { top: { ...SLAB, tint: 0.95 } } };
  picture(L, 'gothicWindow', { axis: 'x', at: F - 0.03, c: 0, y0: TIER, w: 3, h: 6, out: -1 });
  picture(L, 'rose', { axis: 'x', at: F - 0.04, c: 0, y0: 10, w: 5, h: 5, out: -1 });
  ledge(L, face, -3.1, 3.1, TIER);
  ledge(L, face, -3.1, 3.1, 3 * TIER);
  for (const s of [-1, 1]) {
    const [i0, i1] = span(s * 3.1, s * 4.9), [o0, o1] = span(s * 11.2, s * 13), [b0, b1] = span(s * 4.9, s * 11.2), [u0, u1] = span(s * 5.8, s * 11.2), [p0, p1] = span(s * 5.8, s * 6.4);
    // Each buttress has a foot that stands further out, as high as the first ledge.
    for (const [x0, x1, top] of [[i0, i1, 3 * TIER], [o0, o1, 2 * TIER]]) {
      L.box([x0, 0, F - 1.2], [x1, top, F], mass);
      L.box([x0, 0, F - 1.8], [x1, TIER, F - 1.2], mass);
    }
    ledge(L, face, b0, b1, 2 * TIER);
    ledge(L, face, u0, u1, 4 * TIER);
    // The upper ledge's near end stands on a pier that comes down to head height above
    // the inner buttress: a face to jump at from there, clear of anyone on the ledge below.
    L.box([p0, 10.3, F - 1.2], [p1, 4 * TIER - 0.5, F - 0.6], { ...mass, faces: { bottom: SOOT } });
    L.box([p0, 10.3, F - 0.6], [p1, 4 * TIER - 0.5, F], { ...mass, faces: { bottom: SOOT, top: null } });
    L.box([p0, 4 * TIER - 0.5, F - 1.2], [p1, 4 * TIER, F - 0.6], mass);
    L.trimBox([p0 + 0.15, 9.8, F - 0.7], [p1 - 0.15, 10.3, F], { ...ASHLAR, tint: 0.85 });
    // The corner turret, corbelled out over the lower buttress: its top is a step below the roof.
    L.box([o0, 4 * TIER - 0.5, F - 0.6], [o1, 5 * TIER, F], mass);
    for (const x of [o0 + 0.3, o1 - 0.3]) L.trimBox([x - 0.15, 4 * TIER - 1.1, F - 0.4], [x + 0.15, 4 * TIER - 0.5, F], { ...ASHLAR, tint: 0.9 });
    picture(L, 'gothicWindow', { axis: 'x', at: F - 0.03, c: s * 8.05, y0: 1.6, w: 1.9, h: 3.8, out: -1 });
    picture(L, 'niche', { axis: 'x', at: F - 0.03, c: s * 8.05, y0: 2 * TIER + 0.4, w: 1.1, h: 2.2, out: -1, tint: 0.9 });
  }

  // Carpet from the door to the altar steps; grave slabs let into the floor.
  runner(L, 0, north + 6, south, 2);
  for (const [x, z] of [[-9.2, -70.5], [-8.6, -86], [8.8, -57.5], [9.4, -69.5], [8.4, -81], [-3.4, -58], [3.6, -85.6]]) {
    lay(L, 'ledger', [x - 0.55, z - 1.1], [x + 0.55, z + 1.1], 0.016, '-z');
  }

  // Benches either side of the middle. Some have gone for firewood.
  for (let row = 0; row < 15; row++) {
    const z = -60.5 - row * 1.45;
    if (row !== 5 && row !== 6) pew(L, -5.2, -1.5, z);
    if (row !== 11) pew(L, 1.5, row === 12 ? 3.6 : 5.2, z);
  }

  // Pulpit against the last pier on the east side, with its stair and sounding board.
  octagon(L, [5.05, -82], 0.34, 0, 0.75, { ...ASHLAR, tint: 1.05 });
  octagon(L, [5.05, -82], 0.88, 0.75, 1.6, { ...OAK, faces: { top: BOARD, bottom: SOOT } });
  stairs(L, { min: [1.9, -82.4], max: [4.2, -81.6], low: 0, high: 1.6, rises: '+x', thick: 0.2, style: DARK_BOARD });
  L.trim(octagonPlanes(5.05, -82, 0.95, 3.9, 4.05), OAK);
  L.trimBox([5.4, 1.6, -82.04], [5.86, 3.9, -81.96], DARK_BOARD);

  // The screen before the choir: panelled below, open above, a loft along its top.
  const zs = -88;
  for (const [x0, x1] of [[-6, -1.3], [1.3, 6]]) {
    L.box([x0, 0, zs - 0.1], [x1, 1.2, zs + 0.1], OAK);
    for (let i = 0; i <= 5; i++) {
      const x = x0 + 0.06 + ((x1 - x0 - 0.12) * i) / 5;
      L.box([x - 0.06, 1.2, zs - 0.1], [x + 0.06, 2.6, zs + 0.1], OAK);
    }
  }
  L.box([-6, 2.6, zs - 0.45], [6, 3, zs + 0.45], { ...OAK, faces: { top: BOARD, bottom: CEILING } });
  banner(L, { axis: 'x', at: zs + 0.45, c: -3.6, top: 2.6, w: 0.7, out: 1 });
  banner(L, { axis: 'x', at: zs + 0.45, c: 3.6, top: 2.6, w: 0.7, out: 1 });

  // Choir: stalls against the arcade walls, then the altar on its steps and the painted
  // panels behind it.
  for (const side of [-1, 1]) {
    const [b0, b1] = span(side * 5.95, side * 5.8), [s0, s1] = span(side * 5.8, side * 5.3);
    L.box([b0, 0, -89.9], [b1, 1.9, -88.5], OAK);
    L.box([s0, 0, -89.9], [s1, 0.5, -88.5], { ...BOARD, faces: { north: OAK, south: OAK } });
  }
  altar(L, [-1.6, north + 0.9], [1.6, north + 1.9], 1.1, 0.6);
  L.box([-3.1, 0.6, north], [3.1, 5.8, north + 0.25], { ...OAK, tint: 0.6, faces: { south: { tex: 'reredos', fit: true } } });

  // Under the south gallery: the font, a table for offerings, the organ.
  octagon(L, [-3.2, -54], 0.8, 0, 0.16, { ...ASHLAR, tint: 0.9 });
  octagon(L, [-3.2, -54], 0.34, 0.16, 0.7, { ...ASHLAR, tint: 1.05 });
  octagon(L, [-3.2, -54], 0.62, 0.7, 1.05, { ...ASHLAR, tint: 1.12 });
  L.trim(octagonPlanes(-3.2, -54, 0.46, 1.05, 1.06), SOOT);
  L.box([2.4, 0, south - 0.9], [5.8, 4.4, south], { ...OAK, tint: 0.6, faces: { north: { tex: 'organ', fit: true } } });
  bench(L, [3.2, south - 1.9], [5, south - 1.5]);

  // West aisle: a tomb under a window, a confessional against the wall between two
  // windows, a press of books.
  tomb(L, -11.5, -66.6, '-z');
  L.box([-12.2, 0, -77.1], [-11, 2.5, -74.9], OAK);
  L.trimBox([-12.2, 2.5, -77.2], [-10.92, 2.62, -74.8], { ...OAK, tint: 1.15 });
  bookcase(L, { axis: 'z', at: -12.2, from: -84.4, to: -82.4, out: 1 });
  picture(L, 'tapestry', { axis: 'z', at: -12.17, c: -70, y0: 1.3, w: 1.7, h: 2.55, out: 1 });
  picture(L, 'tapestryNight', { axis: 'z', at: -12.17, c: -88, y0: 1.3, w: 1.7, h: 2.55, out: 1 });

  // East aisle: two tombs, a side altar at its north end, stores by the tower door.
  tomb(L, 11.5, -61, '-z');
  tomb(L, 11.5, -79, '-z');
  altar(L, [7.5, north + 0.1], [9.7, north + 0.8], 1);
  picture(L, 'tapestryNight', { axis: 'x', at: north + 0.03, c: 8.6, y0: 1.5, w: 1.7, h: 2.55, out: 1 });
  picture(L, 'tapestry', { axis: 'z', at: 12.17, c: -64, y0: 1.3, w: 1.7, h: 2.55, out: -1 });
  bookcase(L, { axis: 'z', at: 12.2, from: -71, to: -69, out: -1 });
  crate(L, 11.5, -53, 1.0, 0.15);
  sacks(L, 11.4, -54.4, 0.3);
  barrel(L, -7.6, -53.4, 0);

  // Galleries: books along the outer walls, a table to read them at, stores.
  for (const [side, bays] of [[-1, [-70, -76]], [1, [-58, -70, -76]]]) {
    for (const z of bays) bookcase(L, { axis: 'z', at: side * 12.2, from: z - 2, to: z + 2, out: -side, y: GALLERY, h: 2 });
  }
  table(L, [10.2, -66.6], [11.2, -62], { h: 0.8, y: GALLERY });
  bench(L, [9.5, -66], [9.9, -62.6], 0.45, GALLERY);
  crate(L, -11.4, -65.5, 1.0, 0.2, GALLERY);
  crate(L, -11.5, -64.3, 0.8, -0.3, GALLERY);
  sacks(L, -11.4, -86, 0.2, GALLERY);
  // The singers' benches on the south gallery.
  bench(L, [-4.6, south - 1.2], [-1.2, south - 0.8], 0.45, GALLERY);
  bench(L, [1.2, south - 1.2], [4.6, south - 0.8], 0.45, GALLERY);

  candles(L, -1.9, -53.6, 0, 6);
}

// The building from the lanes round it. Mouldings are drawn only; the buttress tops and
// the roofs are left exactly as they were, because they are part of the ways up.
function outside(L) {
  const { south, north, eave } = NAVE;
  for (const side of [-1, 1]) {
    // Aisle wall: a plinth, a sill course between the buttresses, a shrine in the face
    // of every other buttress, spouts at the eave.
    const [p0, p1] = span(side * 13, side * 13.09);
    L.trimBox([p0, 0, north], [p1, 0.5, south], { ...ASHLAR, tint: 0.72 });
    L.trimBox([p0, 1.06, north], [p1, 1.2, south], { ...ASHLAR, tint: 1.1 });
    PIERS.forEach((z, i) => {
      const [b0, b1] = span(side * 12.94, side * 14.3);
      const head = STEPS.includes(z) ? SILL : BUTTRESS;
      if (head === BUTTRESS) L.trimBox([b0, head, z - 0.68], [b1, head + 0.22, z + 0.68], { ...ASHLAR, tint: 1.14 });
      else L.trimBox([b0, head - 0.22, z - 0.68], [b1, head - 0.02, z + 0.68], { ...ASHLAR, tint: 1.14 });
      L.trimBox([b0, 3.9, z - 0.66], [b1, 4.1, z + 0.66], { ...ASHLAR, tint: 1.1 });
      if (i % 2 === 0) picture(L, 'niche', { axis: 'z', at: side * 14.23, c: z, y0: 0.6, w: 1.1, h: 2.2, out: side });
      const [g0, g1] = span(side * 13, side * 13.8);
      L.trimBox([g0, 9.05, z + 2.9], [g1, 9.25, z + 3.1], { ...ASHLAR, tint: 0.8 });
      // A pinnacle on every buttress except the two that are steps to the aisle roof.
      if (!STEPS.includes(z)) L.pyramid([side * 13.6, z], 0.6, BUTTRESS, 3.2, ASHLAR);
    });
    // Clerestory: a strip up the wall over every pier, a corbel course under the eave.
    const [c0, c1] = span(side * 7, side * 7.14);
    for (const z of PIERS) L.trimBox([c0, 10.6, z - 0.3], [c1, eave - 0.4, z + 0.3], { ...ASHLAR, tint: 1.1 });
    L.trimBox([c0, eave - 0.4, north], [c1, eave - 0.1, south], { ...ASHLAR, tint: 1.16 });
    wallLantern(L, side * 13, 4.6, -74.7, side, 0, { radius: 8 });
  }
  // Traders' booths in the bays of the west aisle that have no window to climb through.
  // The sacristy: a lean-to in the first bay, 6.05 m to its flat roof. A run-up at a run
  // gets a hand to 5.85 m; one that leaves the ground straight out of a slide (12.5 m/s)
  // gets to 6.2 m. Cloister Street ends at its wall; the booth against it is the slow way
  // onto the same roof. From the roof the aisle roof is a pull-up away.
  L.box([-15.5, 0, -57.4], [-13, SACRISTY, -52], { ...ASHLAR, tint: 0.95, faces: { top: { ...SLAB, tint: 0.7 } } });
  picture(L, 'stoneGate', { axis: 'z', at: -15.52, c: -53.6, y0: 0, w: 3.2, h: 4, out: -1, tint: 0.95 });
  L.trimBox([-15.62, SACRISTY - 0.3, -57.4], [-15.51, SACRISTY - 0.02, -52], { ...ASHLAR, tint: 1.12 });
  booth(L, [-17.7, -57.4], [-15.5, -55.2], 'west', 'goodsWares', 2.9);
  booth(L, [-15.2, -63], [-13, -59], 'west', 'goodsFood', 2.9);

  // The masons' corner, north-east: their lodge, cut stone, and a scaffold on the aisle.
  shed(L, [13, -95], [15.6, -91], 3.2);
  for (const [x, z, s] of [[16.6, -93.6, 0.9], [16.4, -92.2, 0.7], [17.5, -93.2, 0.8]]) L.box([x - s / 2, 0, z - s / 2], [x + s / 2, s, z + s / 2], { tex: 'ashlar', tile: 2, tint: 1.1 });
  scaffold(L, { axis: 'z', at: 13, from: -86.4, out: 1, stages: [4.4], depth: 1.5 });
  // The green behind the choir: grass from the cathedral to the lane under the north
  // wall, a path up the middle to the flight onto the wall, a cross where the path
  // widens, and a few trees. Open ground, with room to run.
  const [gx0, gx1, gz0, gz1] = [WEST.x(-20) + 0.6, EAST.x(19) - 0.6, WEST.z(-106) + 5, NAVE.north - 3.5];
  paving(L, 'grass', [gx0, gz0], [-1.2, gz1], 2, 0.9, 0.03);
  paving(L, 'grass', [1.2, gz0], [gx1, gz1], 2, 0.9, 0.03);
  paving(L, 'slab', [-1.2, gz0], [1.2, gz1], 3, 0.75, 0.03);
  const cz = (gz0 + gz1) / 2 - 3;
  L.box([-1.3, 0, cz - 1.3], [1.3, 0.35, cz + 1.3], { ...ASHLAR, tint: 0.95 });
  L.box([-0.8, 0.35, cz - 0.8], [0.8, 0.7, cz + 0.8], ASHLAR);
  L.box([-0.3, 0.7, cz - 0.3], [0.3, 5.2, cz + 0.3], { tex: 'ashlar', tile: 2.4 });
  L.box([-1, 4, cz - 0.2], [1, 4.5, cz + 0.2], { tex: 'ashlar', tile: 2.4, tint: 1.08 });
  L.pyramid([0, cz], 0.3, 5.2, 0.8, ASHLAR);
  for (const [x, z, h] of [[gx0 + 5, gz0 + 6, 8], [gx1 - 6, gz0 + 12, 7], [gx0 + 8, gz1 - 9, 6.5], [gx1 - 4, gz1 - 5, 7.5], [-9, cz + 4, 7]]) deadTree(L, x, z, h);
  bench(L, [-4.6, cz - 0.3], [-2.6, cz + 0.3]);
  bench(L, [2.6, cz - 0.3], [4.6, cz + 0.3]);
  // It is the old burial ground: the cross stands on a paved square, the oldest graves
  // lie nearest the choir under slabs worn level with the grass, and a low wall with a
  // gate at the path keeps it from the lane. The wall is low enough to vault at a run.
  paving(L, 'slab', [-3.2, cz - 3.2], [-1.2, cz + 3.2], 3, 0.8, 0.04);
  paving(L, 'slab', [1.2, cz - 3.2], [3.2, cz + 3.2], 3, 0.8, 0.04);
  for (const [x, z] of [[-17.2, 3.4], [-13.4, 3.1], [-10, 3.6], [-6.3, 3.2], [5.2, 3.5], [8.8, 3.1], [12.3, 3.7], [16.4, 3.3], [-11.8, 8.2], [6.9, 8.6], [14.1, 8.1]]) {
    lay(L, 'ledger', [x - 0.55, gz1 - z - 1.1], [x + 0.55, gz1 - z + 1.1], 0.045, '-z', 0.82);
  }
  tomb(L, -18.6, gz1 - 9.4);
  tomb(L, 18.2, gz1 - 9);
  const bound = { ...ASHLAR, tint: 0.88, faces: { top: { ...SLAB, tint: 0.75 } } };
  for (const [xa, xb] of [[WEST.x(-20), -2.5], [2.5, gx1]]) {
    L.box([xa, 0, gz0 - 0.25], [xb, 0.9, gz0 + 0.25], bound);
    for (const z of [gz0 - 0.29, gz0 + 0.25]) L.trimBox([xa, 0.78, z], [xb, 0.9, z + 0.04], { ...ASHLAR, tint: 1 });
  }
  for (const x of [-2.2, 2.2, gx1 + 0.3]) {
    const h = Math.abs(x) < 3 ? 2.4 : 1.3;
    L.box([x - 0.3, 0, gz0 - 0.3], [x + 0.3, h, gz0 + 0.3], { ...ASHLAR, tint: 0.95 });
    L.trimBox([x - 0.36, h - 0.14, gz0 - 0.36], [x + 0.36, h, gz0 + 0.36], { ...ASHLAR, tint: 1.06 });
    L.pyramid([x, gz0], 0.34, h, 0.35, ASHLAR);
  }
}

export function buildCathedral(L) {
  front(L);
  tower(L, -1);
  tower(L, 1);
  body(L);
  furnish(L);
  outside(L);
}

export const CATHEDRAL_ZONES = [
  { min: [-13, -8, -97], max: [13, NAVE.eave, CATHEDRAL_Z - 0.5], name: 'nave' },
  { min: [-11.5, -8, -52], max: [-7, 34, -47], name: 'nave' },
  { min: [7, -8, -52], max: [11.5, 34, -47], name: 'nave' },
];
