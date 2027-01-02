import { mulberry32 } from '../../rng.js';
import { wall, slab, stairs, windingStairs, slopePlanes, octagonPlanes, along, picture, paving, post, scaffold, shed, wallLantern, brazier, crate, ASHLAR, BRICK, SLATE, PLANK, SLAB, SOOT, IRONWORK, CANDLE_LIGHT } from '../kit.js';
import { houses } from '../houses.js';
import { bollard, barrel, sacks, cart, table, bookcase } from '../props.js';
import { BASIN, BED, STONE } from './plan.js';

// The east side of the ring: the Basin, the town's wharf.
//
//   x:  ring street 120..128 | inner row 128..146 | back street 146..152 (beside the
//       basin it is the wharf) | outer row 152..168 | the outer wall
//   z:  the gate street -134..-126, from the old wall's east gate to the shut gate in
//       the outer wall; the basin -66..-22, with a quay along its north and south sides
//
// The inner row loads from both streets along its whole length: long warehouses, ridge
// along the row, eaves to both streets, a hoist dormer over each. The outer row has one
// front, on the back street: its warehouses stand gable-on to it, a hatch and a beam in
// each gable, and between them stand taller ones with flat roofs and a hoist house on
// the roof's edge. So no two pitched roofs meet in a valley, a tall wall stands wherever
// a slope comes down to a neighbour, and the flat roofs and the ridges between them are
// one line along the row.
const STOREY = 4;
const PITCH = 0.95;          // as the old town's roofs
const ROW_A = [128, 146], ROW_B = [152, 168];
const EAVES = { ...ASHLAR, tint: 0.8 };
const BEAM = { ...PLANK, tint: 0.45 };
const ROPE = { tex: 'flat', tile: 1, tint: [0.36, 0.33, 0.24] };
const CEILING = { tex: 'rafters', tile: 2, tint: 0.7 };
const COPING = { ...ASHLAR, tint: 1.04 };
const HULL = { ...PLANK, tint: 0.5 }, DECK = { ...PLANK, tint: 0.62 }, DARK_BOARD = { ...PLANK, tint: 0.38 };
// The crane stands on a pier of its own, built out into the basin from the wharf, so
// that the wharf runs clear behind it. Its jib is at the height of the tall warehouse
// across the wharf, which its tail is tied back to. The pier stops short of the line
// south from the middle of the entered warehouse's gable, whose doors look this way.
const PIER = { x0: 137.8, x1: BASIN.x1, z0: -50.6, z1: -41.4 };
const CRANE = { x0: 138.2, x1: BASIN.x1, z0: -49.9, z1: -42.1, t: 0.8, floor: 16, eave: 19.2, top: 24.6, axis: -46, tip: 128.5 };
// Water stairs, as the moat's: each goes down west from the wharf, along a wall.
const FLIGHT = { w: 1.2, run: 6.3 };
const WATER_STAIRS = [BASIN.z0, PIER.z0 - FLIGHT.w, BASIN.z1 - FLIGHT.w];   // the north edge of each

const sidesOf = ([x0, z0, x1, z1]) => ({
  north: { axis: 'x', at: z0, from: x0, to: x1, out: -1, name: 'north' },
  south: { axis: 'x', at: z1, from: x0, to: x1, out: 1, name: 'south' },
  west: { axis: 'z', at: x0, from: z0, to: z1, out: -1, name: 'west' },
  east: { axis: 'z', at: x1, from: z0, to: z1, out: 1, name: 'east' },
});
// A box standing out from a face: `a0..a1` along it, `d0..d1` out from it.
const outFrom = ({ axis, at, out }, a0, a1, d0, d1, y0, y1) => along(axis, a0, a1, Math.min(at + out * d0, at + out * d1), Math.max(at + out * d0, at + out * d1), y0, y1);

// How many bays a face has: as near 4 m each as its length allows, and an odd number
// where a column of loading doors stands in the middle one.
function bayCount(length, odd) {
  const count = Math.max(1, Math.round(length / STOREY));
  if (!odd || count % 2 === 1) return count;
  return Math.abs(length / (count - 1) - STOREY) < Math.abs(length / (count + 1) - STOREY) ? count - 1 : count + 1;
}

// A warehouse front, bay by bay and storey by storey, by one rule. With a hoist: the
// loading doors are the middle column, a cart gate under them; the bays either side of
// it have windows, and every second bay out from there. Without: a window in every
// second bay. Nothing is lit: nobody lives in a warehouse.
function dress(L, side, storeys, hoist, proud = 0, real = () => false) {
  const length = side.to - side.from, count = bayCount(length, hoist), bw = length / count, mid = (count - 1) / 2;
  for (let i = 0; i < count; i++) {
    const windowed = hoist ? Math.abs(i - mid) % 2 === 1 : i % 2 === 1;
    for (let s = 0; s < storeys; s++) {
      // (Where the wall has a real door in it, there is no picture of one.)
      if (real(i - mid, s)) continue;
      const tex = hoist && i === mid && s === 0 ? 'brickArch' : windowed ? 'brickBay' : 'brickPlain';
      picture(L, tex, { axis: side.axis, at: side.at + side.out * proud, c: side.from + (i + 0.5) * bw, y0: s * STOREY, w: bw, h: STOREY, out: side.out });
    }
  }
}

// The loading doors of a front, one to each loft, and before each a stage to land goods
// on: joists and boards laid on the ledge that runs under it, and a step above it.
// `lines` are the loft floors.
function stages(L, side, lines, real = false) {
  const c = (side.from + side.to) / 2, half = (side.to - side.from) % 2 === 0 ? 2 : 1.5;
  for (const y of lines) {
    if (!real) picture(L, 'loftHatch', { axis: side.axis, at: side.at + side.out * 0.02, c, y0: y + 0.02, w: 1.3, h: 1.9, out: side.out });
    L.box(...outFrom(side, c - half, c + half, 0, 0.9, y - 0.25, y), { ...PLANK, tint: 0.5, faces: { top: { ...PLANK, tint: 0.66 }, bottom: SOOT } });
  }
}

// A hatch in a wall over a street and the beam goods are hoisted by, with its rope.
function hatch(L, side, y) {
  const c = (side.from + side.to) / 2;
  picture(L, 'loftHatch', { axis: side.axis, at: side.at + side.out * 0.02, c, y0: y + 0.3, w: 1.1, h: 1.6, out: side.out });
  L.box(...outFrom(side, c - 0.09, c + 0.09, 0, 1.2, y + 2.1, y + 2.28), BEAM);
  L.trimBox(...outFrom(side, c - 0.02, c + 0.02, 0.98, 1.02, y + 0.6, y + 2.1), ROPE);
}

// A hoist house: on the eaves of a long warehouse it is a dormer, its back in the roof;
// on a flat roof it stands on the roof's edge. Brick, its own small gable to the street.
function hoistHouse(L, side, y, deep) {
  const c = (side.from + side.to) / 2, inward = { ...side, out: -side.out };
  const brick = { ...BRICK, faces: { bottom: null, top: null } };
  L.box(...outFrom(inward, c - 1.5, c + 1.5, 0, deep, y, y + 2.6), brick);
  const [lo, hi] = outFrom(inward, c - 1.5, c + 1.5, 0, deep, 0, 1);
  L.gable({ x0: lo[0], x1: hi[0], z0: lo[2], z1: hi[2], y0: y + 2.6, ridge: y + 2.6 + 1.5 * PITCH, axis: side.axis === 'z' ? 'x' : 'z' },
    { ...SLATE, faces: { bottom: null, north: BRICK, south: BRICK, east: BRICK, west: BRICK } });
  hatch(L, side, y);
}

// Stepped gables, as the old town's brick houses have: at each end of the ridge the wall
// rises above the roof in steps, which are stairs from eave to ridge.
function crowSteps(L, [x0, z0, x1, z1], eave, ridge, axis, gables = 2) {
  const T = 0.5, RISE = 0.9, count = Math.ceil((ridge - eave) / RISE);
  const [a0, a1] = axis === 'x' ? [z0, z1] : [x0, x1], mid = (a0 + a1) / 2, half = (a1 - a0) / 2;
  const ends = (axis === 'x' ? [[x0, x0 + T], [x1 - T, x1]] : [[z0, z0 + T], [z1 - T, z1]]).slice(0, gables);
  for (let i = 0; i < count; i++) {
    const y0 = eave + i * RISE, y1 = Math.min(ridge + 0.5, y0 + RISE + 0.02);
    const w = Math.max(0.5, half * (1 - (i * RISE) / (ridge - eave)) + 0.02);
    for (const [e0, e1] of ends) {
      const lo = axis === 'x' ? [e0, y0, mid - w] : [mid - w, y0, e0], hi = axis === 'x' ? [e1, y1, mid + w] : [mid + w, y1, e1];
      L.box(lo, hi, { ...BRICK, faces: { top: { ...ASHLAR, tint: 0.9 }, bottom: null } });
    }
  }
}

// A warehouse that is not entered: brick, three or four storeys.
//   roof    'z' a long house, ridge along the row; 'x' gable-on to the street; 'flat'
//   faces   what each open side is: 'hoist' a street front with loading doors, 'plain'
//           any other, or [from, to] where only that stretch of it can be seen. A side
//           not named stands against a neighbour
//   hoists  the sides with a hoist house over them (on the eaves, or on a flat roof)
// It says which of its faces are open and where its storeys meet, so that relief.js
// gives it the ledges a house has.
function warehouse(L, box, { storeys = 3, roof, faces, hoists = [] }) {
  const [x0, z0, x1, z1] = box, eave = storeys * STOREY, sides = sidesOf(box);
  const whole = Object.keys(faces).filter((name) => !Array.isArray(faces[name]));
  L.box([x0, 0, z0], [x1, eave, z1], { ...BRICK, faces: { ...Object.fromEntries(whole.map((name) => [name, null])), top: roof === 'flat' ? SLATE : null, bottom: null } });
  const lines = Array.from({ length: storeys - 1 }, (_, s) => (s + 1) * STOREY);
  L.fronts.push({ faces: whole.map((name) => sides[name]), tint: EAVES.tint, lines });
  for (const [name, kind] of Object.entries(faces)) {
    const side = Array.isArray(kind) ? { ...sides[name], from: kind[0], to: kind[1] } : sides[name];
    dress(L, side, storeys, kind === 'hoist', Array.isArray(kind) ? 0.02 : 0);
    if (kind === 'hoist') stages(L, side, lines);
    L.trimBox(...outFrom(side, side.from + 0.02, side.to - 0.02, 0.01, 0.12, eave - 0.3, eave - 0.02), EAVES);
  }
  for (const name of hoists) hoistHouse(L, sides[name], eave, roof === 'flat' ? 2.6 : 4.3);
  if (roof === 'flat') return;
  const span = roof === 'x' ? z1 - z0 : x1 - x0, ridge = eave + (span / 2) * PITCH;
  L.gable({ x0, x1, z0, z1, y0: eave, ridge, axis: roof }, { ...SLATE, faces: { bottom: null, east: BRICK, west: BRICK, north: BRICK, south: BRICK } });
  // A roof that runs into the outer wall ends against it: only its street end is a gable.
  crowSteps(L, box, eave, ridge, roof, x1 === ROW_B[1] ? 1 : 2);
  for (const name of roof === 'x' ? ['west', 'east'] : ['north', 'south']) if (faces[name] && !Array.isArray(faces[name])) hatch(L, sides[name], eave);
}

// The two rows. Each entry is a warehouse's north and south ends along the row.
function rows(L) {
  const [a0, a1] = ROW_A, [b0, b1] = ROW_B;
  const long = (z0, z1, faces) => warehouse(L, [a0, z0, a1, z1], { roof: 'z', faces: { west: 'hoist', east: 'hoist', ...faces }, hoists: ['west', 'east'] });
  long(-167, -147, { north: 'plain', south: [140, 146] });
  long(-114, -96, { north: [140, 146], south: 'plain' });
  long(-14, 6, { north: 'plain', south: 'plain' });
  long(10, 30, { north: 'plain', south: 'plain' });

  // Gable-on, three storeys; and the taller ones between them, flat-roofed.
  const gabled = (z0, z1, faces = {}) => warehouse(L, [b0, z0, b1, z1], { roof: 'x', faces: { west: 'hoist', ...faces } });
  const tall = (z0, z1, faces = {}, hoists = ['west']) => warehouse(L, [b0, z0, b1, z1], { storeys: 4, roof: 'flat', faces: { west: 'hoist', ...faces }, hoists });
  gabled(-170, -158, { north: 'plain' });
  tall(-158, -146);
  gabled(-146, -134, { south: 'plain' });
  gabled(-126, -116, { north: 'plain' });
  tall(-116, -106);
  gabled(-106, -96, { south: 'plain' });
  tall(-92, -80, { north: 'plain' });
  gabled(-80, -68, { south: 'plain' });
  gabled(-64, -52, { north: 'plain' });
  // The one behind the crane has no hoist of its own: the crane serves it.
  tall(-52, -40, {}, []);
  gabled(-40, -29, { south: 'plain' });
  tall(-24, -14, { north: 'plain' });
  gabled(-14, -4);
  tall(-4, 6, { south: 'plain' });
  tall(10, 20, { north: 'plain' });
  gabled(20, 30, { south: 'plain' });
}

// The warehouse that is entered: the third of the inner row, by the basin. Its loading
// floor is open through from the ring street to the back street, under a cart arch at
// each end; a door gives onto the north quay. Inside it is one hall with the lofts as
// galleries round it, two storeys of them, and a stair up the north wall. Every loft has
// its loading door: over each street, over the quay, and into the lane.
const HALL = { x0: ROW_A[0], x1: ROW_A[1], z0: -92, z1: -72, t: 0.6, eave: 12, lofts: [4, 8], well: [130.6, -85, 143.4, -79] };
function hall(L) {
  const { x0, x1, z0, z1, t, eave, lofts, well } = HALL, box = [x0, z0, x1, z1], sides = sidesOf(box);
  const xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t;
  const inside = { ...BRICK, tint: 0.8, faces: { top: null } }, faced = (name) => ({ ...inside, faces: { [name]: BRICK, top: null } });
  const loftDoors = (at) => lofts.map((y) => ({ at, w: 1.4, y0: y, y1: y + 2.1 }));
  const cartArch = { at: zc, w: 2.8, y0: 0, y1: 3.2, arch: true };
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0, to: z1, y0: 0, y1: eave, thick: t, style: faced('west'), openings: [cartArch, ...loftDoors(zc)] });
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0, to: z1, y0: 0, y1: eave, thick: t, style: faced('east'), openings: [cartArch, ...loftDoors(zc)] });
  wall(L, { axis: 'x', at: z1 - t / 2, from: ix0, to: ix1, y0: 0, y1: eave, thick: t, style: faced('south'),
    openings: [{ at: xc, w: 2, y0: 0, y1: 3.2, arch: true, door: true }, ...loftDoors(xc)] });
  // The door into the lane is tall: whoever comes up the lane by its walls comes in by it.
  const laneDoor = { at: xc, w: 1.6, y0: lofts[1], y1: lofts[1] + 3.2 };
  wall(L, { axis: 'x', at: z0 + t / 2, from: ix0, to: ix1, y0: 0, y1: eave, thick: t, style: faced('north'), openings: [laneDoor] });
  L.ways.push({ from: [x0 - 2.6, zc], to: [x1 + 2.6, zc] });

  // Outside it is a warehouse like its neighbours: the same bays, stages, hoist houses,
  // hatches and stepped gables, and the ledges relief.js gives a house.
  const ridge = eave + ((x1 - x0) / 2) * PITCH;
  L.gable({ x0, x1, z0, z1, y0: eave, ridge, axis: 'z' }, { ...SLATE, faces: { bottom: CEILING, north: BRICK, south: BRICK } });
  crowSteps(L, box, eave, ridge, 'z');
  L.fronts.push({ faces: Object.values(sides), tint: EAVES.tint, lines: lofts });
  const frame = { ...PLANK, tint: 0.4 };
  for (const [name, side] of Object.entries(sides)) {
    const lane = name === 'north';
    dress(L, side, 3, !lane, 0.02, (off, s) => off === 0 && (!lane || s === 2));
    if (!lane) stages(L, side, lofts, true);
    L.trimBox(...outFrom(side, side.from + 0.02, side.to - 0.02, 0.01, 0.12, eave - 0.3, eave - 0.02), EAVES);
    // Each loading door is framed in timber, as the hatches of the other warehouses are.
    const c = (side.from + side.to) / 2;
    for (const { w, y0, y1 } of lane ? [laneDoor] : loftDoors(0)) {
      for (const a of [c - w / 2 - 0.12, c + w / 2]) L.trimBox(...outFrom(side, a, a + 0.12, 0, 0.05, y0, y1 + 0.12), frame);
      L.trimBox(...outFrom(side, c - w / 2, c + w / 2, 0, 0.05, y1, y1 + 0.12), frame);
    }
    if (name === 'west' || name === 'east') hoistHouse(L, side, eave, 4.3);
    else hatch(L, side, eave);
  }

  // Inside. The lofts are galleries round the well the goods go up by: boards on beams,
  // the beams on posts down both sides of the cartway.
  paving(L, 'plank', [ix0, iz0], [ix1, iz1], 2, 0.55);
  const floor = { ...PLANK, tint: 0.7, faces: { bottom: SOOT } }, timber = { ...PLANK, tint: 0.5 }, dark = { ...PLANK, tint: 0.42 };
  const flights = [[131.5, 136.75], [138, 143.25]], stair = [iz0, iz0 + 1.2];
  lofts.forEach((y, i) => {
    slab(L, [ix0, iz0], [ix1, iz1], y - 0.25, y, floor, [well, [flights[i][0], stair[0], flights[i][1], stair[1]]]);
    stairs(L, { min: [flights[i][0], stair[0]], max: [flights[i][1], stair[1]], low: y - 4, high: y, rises: '+x', thick: 0.25, style: { ...PLANK, tint: 0.55 }, open: ['south'], on: y - 4 });
    // The beams the boards lie on: along the well's edges and across the aisles.
    for (const z of [well[1], well[3]]) L.trimBox([ix0, y - 0.55, z - 0.12], [ix1, y - 0.25, z + 0.12], timber);
    for (const x of [well[0], xc, well[2]]) {
      L.trimBox([x - 0.1, y - 0.5, iz0], [x + 0.1, y - 0.25, well[1] - 0.12], dark);
      L.trimBox([x - 0.1, y - 0.5, well[3] + 0.12], [x + 0.1, y - 0.25, iz1], dark);
    }
  });
  for (const x of [well[0], xc, well[2]]) {
    for (const z of [well[1], well[3]]) L.box([x - 0.15, 0, z - 0.15], [x + 0.15, eave - 0.4, z + 0.15], timber);
    L.box([x - 0.18, eave - 0.4, iz0], [x + 0.18, eave, iz1], dark);
  }
  // Two beams across the well at the upper loft: the hoist's, and a way across.
  for (const x of [134.8, 139.2]) L.box([x - 0.2, lofts[1] - 0.4, well[1]], [x + 0.2, lofts[1], well[3]], timber);
  L.trimBox([xc - 0.02, 5.2, zc - 0.02], [xc + 0.02, eave, zc + 0.02], ROPE);
  L.trimBox([xc - 0.15, 4.8, zc - 0.15], [xc + 0.15, 5.2, zc + 0.15], IRONWORK);

  // Three lamps: a lantern on the wall of each aisle, clear of the stair and the doors,
  // and one hung from the roof, high in the well. (The two on the walls hang low enough
  // that the ledge outside, on the wall's other face, does not take them for its own.)
  wallLantern(L, ix1, 2.5, iz0 + 3.2, -1, 0, { radius: 9, color: CANDLE_LIGHT });
  wallLantern(L, ix0, 2.5, iz1 - 2, 1, 0, { radius: 9, color: CANDLE_LIGHT });
  const lamp = [xc + 2.2, 10.6, zc];
  L.lamp(...lamp, 9, CANDLE_LIGHT);
  L.trimBox([lamp[0] - 0.14, lamp[1] - 0.2, zc - 0.14], [lamp[0] + 0.14, lamp[1] + 0.2, zc + 0.14], { tex: 'lampGlass', fit: true });
  L.trimBox([lamp[0] - 0.03, lamp[1] + 0.2, zc - 0.03], [lamp[0] + 0.03, eave, zc + 0.03], IRONWORK);
  L.halo(...lamp, 1.8, [1.0, 0.95, 0.75]);
}

// The houses on the corners where the gate street meets the ring street: stone, three
// storeys, standing back from both streets by the depth of what is kept at the foot of
// a house wall. Behind each is its yard, walled, with an archway onto the back street.
function corners(L, rng) {
  const [a0, a1] = ROW_A, back = 1.2, yard = 140;
  for (const [z0, z1, gate, against] of [[-147, -134, 1, 'north'], [-126, -114, -1, 'south']]) {
    const hz0 = gate > 0 ? z0 : z0 + back, hz1 = gate > 0 ? z1 - back : z1;
    houses(L, rng, [[a0 + back, hz0, yard, hz1, 3, 'stone', 'flat', { bare: [against, 'east'] }]]);
    // Its back, on the yard: bays of the house's own stone, a slit or a window in each
    // by turns, and none where a door of the back stair is.
    const bw = (hz1 - hz0) / 3;
    for (let i = 0; i < 3; i++) {
      for (let s = 0; s < 3; s++) {
        if (gate < 0 && ((i === 0 && s === 1) || (i === 2 && s === 2))) continue;
        picture(L, s === 0 ? 'stoneSlitG' : (i + s) % 2 ? 'stoneBay' : 'stoneSlit', { axis: 'z', at: yard + 0.02, c: hz0 + (i + 0.5) * bw, y0: s * STOREY, w: bw, h: STOREY, out: 1 });
      }
    }
    // The yard's wall, along the gate street and the back street.
    // (Its face on the gate street is the house's own building line.)
    const stone = { ...ASHLAR, tint: 0.92 }, line = gate > 0 ? hz1 : hz0, far = gate > 0 ? z0 : z1;
    wall(L, { axis: 'x', at: line - gate * 0.3, from: yard, to: a1, y0: 0, y1: 3.6, thick: 0.6, style: stone });
    wall(L, { axis: 'z', at: a1 - 0.3, from: Math.min(line - gate * 0.6, far), to: Math.max(line - gate * 0.6, far), y0: 0, y1: 3.6, thick: 0.6, style: stone,
      openings: [{ at: (line + far) / 2, w: 2, y0: 0, y1: 3.1, arch: true }] });
  }
}

// A timber stair up the back of a building, a flight to each floor: the first against
// the wall and the next outside it coming back, by turns, each over the last but one,
// with a well a hand's width between the two. A landing across both at each end, and a
// door to each floor off its landing. `side` is the wall; the first flight rises along
// it from `a0` to `a1`; there are `floors` flights, the last to the roof.
const STAIR = { w: 1.3, landing: 1.3, well: 0.2 };
// Indoors: the entered warehouse and the crane's tower.
export const RING_EAST_ZONES = [
  { min: [HALL.x0, -1, HALL.z0], max: [HALL.x1, HALL.eave, HALL.z1], name: 'hall' },
  { min: [CRANE.x0, -5, CRANE.z0], max: [CRANE.x1, CRANE.eave, CRANE.z1], name: 'hall' },
];
function backStair(L, side, a0, a1, floors) {
  const { w, landing, well } = STAIR, style = { ...PLANK, tint: 0.55 }, deck = { ...PLANK, tint: 0.62, faces: { bottom: SOOT } }, carry = { ...PLANK, tint: 0.4 };
  const dir = Math.sign(a1 - a0), name = (out) => (side.axis === 'z' ? (out > 0 ? 'east' : 'west') : (out > 0 ? 'south' : 'north'));
  const at = (a, d) => (side.axis === 'x' ? [a, side.at + side.out * d] : [side.at + side.out * d, a]);
  for (let i = 0; i < floors; i++) {
    const y = (i + 1) * STOREY, back = i % 2 === 1, up = back ? -dir : dir, [d0, d1] = back ? [w + well, 2 * w + well] : [0, w];
    const [lo, hi] = outFrom(side, Math.min(a0, a1), Math.max(a0, a1), d0, d1, 0, 1);
    stairs(L, { min: [lo[0], lo[2]], max: [hi[0], hi[2]], low: y - STOREY, high: y, rises: `${up > 0 ? '+' : '-'}${side.axis}`, thick: 0.25, style,
      open: back ? [name(side.out), name(-side.out)] : [name(side.out)], on: i < 2 ? 0 : undefined });
    const head = back ? a0 : a1, l0 = Math.min(head, head + up * landing), l1 = Math.max(head, head + up * landing);
    L.box(...outFrom(side, l0, l1, 0, 2 * w + well + 0.05, y - 0.25, y), deck);
    if (i < floors - 1) picture(L, 'loftHatch', { axis: side.axis, at: side.at + side.out * 0.04, c: (l0 + l1) / 2, y0: y + 0.02, w: 1.1, h: 1.9, out: side.out });
  }
  // The landings hang on a post at each outer corner, from the ground to the highest.
  const tops = [floors - (floors % 2 === 0 ? 1 : 0), floors - (floors % 2 === 0 ? 0 : 1)];   // the highest landing at the a1 end, and at the a0 end
  for (const [a, top] of [[a1 + dir * 0.12, tops[0]], [a1 + dir * (landing - 0.12), tops[0]], [a0 - dir * 0.12, tops[1]], [a0 - dir * (landing - 0.12), tops[1]]]) {
    post(L, ...at(a, 2 * w + well - 0.08), 0, top * STOREY - 0.25, carry);
  }
}

// What stands in the yards and at the ends of the lanes: each is off the streets, in a
// place of its own. Nothing here stands in the ring street, the back street or the gate
// street.
function yards(L) {
  const [, b1] = ROW_B;
  // The north corner house is under repair: scaffolding up its back, in its yard, and
  // what the masons left by it. The south one has its back stair.
  scaffold(L, { axis: 'z', at: 140, from: -146.6, out: 1, stages: [9.6, 6.4, 3.2] });
  for (const z of [-137.4, -136.6]) L.box([141.2, 0, z - 0.1], [144.6, 0.16, z + 0.1], DARK_BOARD);
  for (const k of [0, 1]) L.box([141.3 + k * 0.1, 0.16 + k * 0.34, -137.7], [144.5 + k * 0.1, 0.5 + k * 0.34, -136.3], { ...PLANK, tint: 0.6 - k * 0.06, faces: { west: DARK_BOARD, east: DARK_BOARD } });
  barrel(L, 144.6, -145.9, 0);
  backStair(L, { axis: 'z', at: 140, out: 1 }, -116, -121.25, 3);
  barrel(L, 144.7, -114.7, 0);
  barrel(L, 144.6, -123.5, 0);
  // The court in the outer row, south of the crane: the stair to the lofts of the tall
  // warehouse on its south side, and on up to the hoist on its roof. The landing at its
  // third loft is level with the eaves across the court.
  backStair(L, { axis: 'x', at: -24, out: -1 }, 157, 162.25, 4);
  cart(L, 165.6, -27.6, 0.3, 'barrels');
  // Each lane of the outer row ends at the outer wall in a lean-to.
  for (const z of [-96, -68, 6]) shed(L, [b1 - 2.8, z], [b1, z + 4]);
  // In the corner at each end of the row, where it meets the outer wall, the end
  // warehouse has scaffolding up: three stages, the highest against the wall. It stands
  // off the warehouse by the depth of the ledges, which run on behind it.
  scaffold(L, { axis: 'x', at: -170.66, from: b1 - 8.4, out: -1, stages: [3.2, 6.4, 9.6] });
  scaffold(L, { axis: 'x', at: 30.66, from: b1 - 8.4, out: 1, stages: [3.2, 6.4, 9.6] });
  barrel(L, b1 - 3.3, -95.4, 0);
  barrel(L, b1 - 3.3, 9.4, 0);
  sacks(L, b1 - 3.5, -64.7, 0.2);

  // Landed on the quays and not yet carried in: against the gable walls, the quay's own
  // width left clear along the basin. On each quay the crates are stacked as they came
  // off the hoist, one, two and three high in a row: each a vault above the last, for as
  // long as they stand, and the ledge a vault above the highest.
  const crates = (x, z) => [0, 1, 2].forEach((k) => {
    for (let n = 0; n <= k; n++) crate(L, x + k * 1.15, z, 1.05, 0, n * 1.05);
  });
  for (const x of [129.8, 130.6, 131.4]) barrel(L, x, -71.45, 0);
  barrel(L, 130.2, -71.5, 0.95);
  crates(140, -71.42);
  sacks(L, 144.4, -71.3, 0.1);
  for (const x of [129.8, 130.6, 131.4]) barrel(L, x, -14.55, 0);
  barrel(L, 130.2, -14.5, 0.95);
  cart(L, 133, -15.4, 1.45, 'sacks');
  crates(136, -14.58);
  sacks(L, 141.4, -14.7, 0.2);
  sacks(L, 142.6, -14.65, 1.2);
  brazier(L, 144.6, -14.7);
}

// What the entered warehouse holds: on the loading floor in both aisles and on the
// lofts, the cartway and the stair left clear.
function stores(L) {
  const { x0, x1, z0, z1, t, lofts } = HALL, ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t;
  // The north aisle: shelving on the wall east of the stair's foot, sacks and casks.
  bookcase(L, { axis: 'x', at: iz0, from: 138.4, to: 143.4, out: 1, h: 2.4, tex: 'stores' });
  sacks(L, 140, -87.4, 0.2);
  sacks(L, 141.4, -87.2, 1.3);
  for (const x of [143.9, 144.7]) barrel(L, x, -86.2, 0);
  barrel(L, 144.3, -86.3, 0.95);
  crate(L, 129.4, -87.4, 1.0, 0.2);
  crate(L, 129.4, -88.6, 0.9, 0.5);
  // The south aisle: the table goods are weighed at, by the door to the quay.
  table(L, [131.2, -76.6], [133.4, -75.6], { h: 0.9, goods: ['goodsWares', 'goodsFood'] });
  bookcase(L, { axis: 'x', at: iz1, from: 139.6, to: 144.6, out: -1, h: 2.4, tex: 'stores' });
  for (const x of [129.5, 130.3]) barrel(L, x, -73.3, 0);
  sacks(L, 141.6, -77.6, 0.6);
  crate(L, 144.5, -77.8, 1.0, 0.1);
  picture(L, 'toolRack', { axis: 'z', at: ix0 + 0.03, c: -76, y0: 1.4, w: 1.8, h: 0.9, out: 1 });
  // The lofts.
  const [low, high] = lofts;
  sacks(L, 141.5, -87, 0.4, low);
  sacks(L, 140.2, -86.6, 1.1, low);
  crate(L, 129.6, -86.8, 1.0, 0.3, low);
  for (const x of [143.8, 144.6]) barrel(L, x, -73.4, low);
  crate(L, 130, -74, 0.9, 0.2, low);
  crate(L, 129.7, -73.6, 1.0, 0.1, high);
  sacks(L, 144.2, -74.2, 0.3, high);
  barrel(L, 129.6, -89.8, high);
  barrel(L, 130.4, -89.9, high);
  // In the crane's foot, by the door, and in its head, in the corner the stair does not
  // come up in: what the wheel's men kept there.
  barrel(L, CRANE.x1 - CRANE.t - 0.5, CRANE.z1 - CRANE.t - 0.5, 0);
  sacks(L, CRANE.x1 - CRANE.t - 0.6, CRANE.z1 - CRANE.t - 1.5, 1.4);
  barrel(L, CRANE.x1 - CRANE.t - 0.5, CRANE.z0 + CRANE.t + 0.5, CRANE.floor);
  crate(L, CRANE.x1 - CRANE.t - 1.5, CRANE.z0 + CRANE.t + 0.55, 0.9, 0.2, CRANE.floor);
}

// Lanterns on the walls, each in the middle of a block: none at a corner or a fork,
// none before a door.
function lights(L) {
  const [, a1] = ROW_A, [b0] = ROW_B;
  wallLantern(L, 160, 3.4, -134, 0, 1);
  wallLantern(L, a1, 3.4, -161, 1, 0);
  wallLantern(L, b0, 3.4, -107.5, -1, 0);
  wallLantern(L, a1, 3.4, -78, 1, 0);
  wallLantern(L, 133.4, 3.4, -72, 0, 1);
  wallLantern(L, 133, 3.2, -96, 0, 1, { radius: 7 });
  wallLantern(L, a1, 3.4, -8, 1, 0);
  wallLantern(L, b0, 3.4, 21.7, -1, 0);
}

// Underfoot: the quays and the wharf are flagged, which the streets are not; and a line
// of flags runs down the middle of each street and lane, for the water.
function floors(L) {
  const [a0, a1] = ROW_A, [b0, b1] = ROW_B, mid = (a1 + b0) / 2;
  paving(L, 'slab', [a0, HALL.z1], [b0, BASIN.z0], 3, 0.8);
  paving(L, 'slab', [a1, BASIN.z0], [b0, BASIN.z1], 3, 0.8);
  paving(L, 'slab', [a0, BASIN.z1], [b0, -14], 3, 0.8);
  for (const [z0, z1] of [[-175, HALL.z1], [-14, 34]]) paving(L, 'slab', [mid - 0.4, z0], [mid + 0.4, z1], 3, 0.6, 0.024);
  paving(L, 'slab', [a0, -130.4], [b1, -129.6], 3, 0.6, 0.026);
  for (const z of [-94, 8]) paving(L, 'slab', [a0, z - 0.4], [b1 - 2.8, z + 0.4], 3, 0.6, 0.026);
  paving(L, 'slab', [b0, -66.4], [b1 - 2.8, -65.6], 3, 0.6, 0.024);
}

// A prism with eight sides lying on its side, its axle along z: a drum.
function drumPlanes(cx, cy, r, z0, z1) {
  const planes = [{ n: [0, 0, 1], d: z1 }, { n: [0, 0, -1], d: -z0 }];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, n = [Math.round(Math.cos(a) * 1e6) / 1e6, Math.round(Math.sin(a) * 1e6) / 1e6, 0];
    planes.push({ n, d: n[0] * cx + n[1] * cy + r });
  }
  return planes;
}

// A raking timber or rod from one point to another in the plane z = `z`, `t` thick.
function strut(L, [xa, ya], [xb, yb], z, t, style) {
  const up = xb > xa === yb > ya;
  L.trim(slopePlanes({ min: [Math.min(xa, xb), z - t / 2], max: [Math.max(xa, xb), z + t / 2], low: Math.min(ya, yb) - t, high: Math.max(ya, yb), rises: up ? '+x' : '-x', thick: t }), style);
}

// The basin's edges, as the moat's are: a stone coping low enough to step over at a
// run, mooring posts behind it every 12 m, and water stairs down the walls. Coping and
// posts give way to the stairs and to the crane's pier.
function basin(L) {
  const { x0, x1, z0, z1 } = BASIN, style = { ...ASHLAR, tint: 0.85 };
  L.box([x0, 0, z0 - 0.4], [x1 + 0.4, 0.3, z0], COPING);
  L.box([x0, 0, z0 - 1], [x0 + 0.4, 0.3, z0 - 0.4], COPING);
  L.box([x0, 0, z1], [x1 + 0.4, 0.3, z1 + 0.4], COPING);
  L.box([x0, 0, z1 + 0.4], [x0 + 0.4, 0.3, z1 + 1], COPING);
  const gaps = [...WATER_STAIRS.map((z) => [z - 0.1, z + FLIGHT.w + 0.1]), [PIER.z0, PIER.z1]].sort((p, q) => p[0] - q[0]);
  let from = z0;
  for (const [g0, g1] of [...gaps, [z1, z1]]) {
    if (g0 - from > 0.05) L.box([x1, 0, from], [x1 + 0.4, 0.3, g0], COPING);
    from = Math.max(from, g1);
  }
  for (const z of WATER_STAIRS) stairs(L, { min: [x1 - FLIGHT.run, z], max: [x1, z + FLIGHT.w], low: BED, high: 0, rises: '+x', base: BED - 1, style });
  for (const x of [132, 144]) {
    bollard(L, x, z0 - 0.75);
    bollard(L, x, z1 + 0.75);
  }
  // The wharf is the back street and is left clear: along it boats tied up to iron rings
  // in the wall's face.
  for (let z = -60; z < z1 - 2; z += 12) {
    if (gaps.some(([g0, g1]) => z > g0 - 1.5 && z < g1 + 1.5)) continue;
    L.trimBox([x1 - 0.1, -0.5, z - 0.05], [x1, -0.4, z + 0.05], IRONWORK);
    L.trimBox([x1 - 0.06, -0.86, z - 0.18], [x1 - 0.02, -0.5, z + 0.18], IRONWORK);
  }
}

// A barge aground on the basin's bed, of the kind that lies in the moat and the canal:
// 8 m by 3, its deck a vault above the mud, a cabin at the stern. (cx, cz) is its middle
// and `bow` the way it points: '-z', '+x' and so on. `mast` steps one forward of the
// hold, its sail furled on the yard: drawn only, like any pole.
function barge(L, cx, cz, bow, { mast = false } = {}) {
  const alongZ = bow[1] === 'z', s = bow[0] === '-' ? -1 : 1, deck = BED + 1.3;
  const at = (l, b) => (alongZ ? [cx + b, cz + s * l] : [cx + s * l, cz + b]);
  const span = (l0, l1, b0, b1, y0, y1) => {
    const [xa, za] = at(l0, b0), [xb, zb] = at(l1, b1);
    return [[Math.min(xa, xb), y0, Math.min(za, zb)], [Math.max(xa, xb), y1, Math.max(za, zb)]];
  };
  const hull = { ...HULL, faces: { top: DECK } };
  L.box(...span(-4, 2.6, -1.5, 1.5, BED, deck), hull);
  // The bow, drawn in to the stem.
  const k = alongZ ? [0, 0, s] : [s, 0, 0], across = alongZ ? [1, 0, 0] : [0, 0, 1], c = [cx, 0, cz];
  const dotc = (n, l, b) => n[0] * (c[0] + k[0] * l + across[0] * b) + n[2] * (c[2] + k[2] * l + across[2] * b);
  const planes = [{ n: [0, 1, 0], d: deck }, { n: [0, -1, 0], d: -BED }, { n: k, d: dotc(k, 4, 0) }, { n: k.map((v) => -v), d: -dotc(k, 2.6, 0) }];
  for (const side of [-1, 1]) {
    const raw = [side * 1.4 * across[0] + 1.1 * k[0], 0, side * 1.4 * across[2] + 1.1 * k[2]], l = Math.hypot(raw[0], raw[2]), n = raw.map((v) => v / l);
    planes.push({ n, d: dotc(n, 2.6, side * 1.5) });
  }
  L.solid(planes, hull);
  // A strake along each side, the hold's cover amidships, the cabin aft with its door.
  for (const b of [-1.5, 1.47]) L.trimBox(...span(-4, 2.6, b - 0.03, b + 0.06, deck - 0.28, deck - 0.1), DARK_BOARD);
  L.box(...span(-1.6, 1.4, -0.9, 0.9, deck, deck + 0.3), { ...PLANK, tint: 0.46, faces: { top: { ...PLANK, tint: 0.56 } } });
  L.box(...span(-3.7, -2.2, -1.1, 1.1, deck, deck + 1.1), DARK_BOARD);
  L.trimBox(...span(-3.8, -2.1, -1.2, 1.2, deck + 1.1, deck + 1.16), { ...PLANK, tint: 0.3 });
  L.trimBox(...span(-4.02, -3.9, -0.05, 0.05, deck - 0.6, deck + 0.9), DARK_BOARD);
  L.trimBox(...span(-3.9, -3.2, -0.04, 0.04, deck + 0.82, deck + 0.9), DARK_BOARD);
  if (mast) {
    const [mx, mz] = at(1.9, 0), cloth = { tex: 'flat', tile: 1, tint: [0.5, 0.47, 0.38] };
    L.trim(octagonPlanes(mx, mz, 0.09, deck, deck + 6), BEAM);
    L.trimBox(...span(1.86, 1.94, -1.5, 1.5, deck + 4.9, deck + 4.98), BEAM);
    L.trimBox(...span(1.8, 2.0, -1.2, 1.2, deck + 4.68, deck + 4.9), cloth);
  }
  return { deck, at };
}

// Four barges where the water left them: three in a line down the basin, waiting their
// turn under the crane between stone mooring posts, each a jump from the next and the
// first a jump from the north quay; the fourth across the foot of the line by the south
// quay, a plank from its cabin roof up to the coping. The two that wait have their masts
// up; the one under the jib and the one at the quay have theirs down.
function barges(L) {
  const x = 129, { axis } = CRANE;
  // What each carries is stowed to one side, so there is a way along the other from
  // stem to stern: a crate or sacks on the hold's cover, a cask on the foredeck.
  const laden = (b, load) => {
    const [hx, hz] = b.at(0.2, -0.35), [fx, fz] = b.at(2.05, -0.8);
    if (load === 'crate') crate(L, hx, hz, 0.9, 0.2, b.deck + 0.3);
    else if (load === 'sacks') sacks(L, hx, hz, 0.3, b.deck + 0.3);
    else barrel(L, hx, hz, b.deck + 0.3);
    barrel(L, fx, fz, b.deck);
    return b;
  };
  laden(barge(L, x, axis - 12, '-z', { mast: true }), 'crate');
  laden(barge(L, x, axis, '-z'), 'crate');
  laden(barge(L, x, axis + 12, '-z', { mast: true }), 'sacks');
  const last = laden(barge(L, x - 2, BASIN.z1 - 5, '-x'), 'barrel');
  const [px] = last.at(-2.95, 0);
  L.solid(slopePlanes({ min: [px - 0.3, BASIN.z1 - 3.9], max: [px + 0.3, BASIN.z1 + 0.4], low: last.deck + 1.1, high: 0.3, rises: '+z', thick: 0.08 }), { ...PLANK, tint: 0.6 });
  for (const z of [axis - 6, axis + 6]) {
    L.solid(octagonPlanes(x - 2.6, z, 0.3, BED, BED + 2.6), { ...ASHLAR, tint: 0.7 });
    L.trim(octagonPlanes(x - 2.6, z, 0.36, BED + 2.2, BED + 2.35), IRONWORK);
  }
}

// The crane: a brick tower on its pier, a treadwheel at its foot, a stair round its
// walls to the floor the jib goes out from, a timber head and a pointed cap.
function crane(L) {
  const { x0, x1, z0, z1, t, floor, eave, top, axis, tip } = CRANE, p = PIER;
  const xc = (x0 + x1) / 2, ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t, w = 1.2;
  L.box([p.x0, BED - 1, p.z0], [p.x1, 0, p.z1], { ...STONE, faces: { top: { ...SLAB, tint: 0.8 }, bottom: null } });
  L.box([p.x0, 0, p.z0], [p.x1, 0.3, p.z0 + 0.4], COPING);
  L.box([p.x0, 0, p.z1 - 0.4], [p.x1, 0.3, p.z1], COPING);
  L.box([p.x0, 0, p.z0 + 0.4], [p.x0 + 0.4, 0.3, p.z1 - 0.4], COPING);
  for (const z of [p.z0 + 0.75, p.z1 - 0.75]) bollard(L, p.x0 + 0.75, z);

  // The tower: brick to the jib's floor, with the door on the wharf's side.
  const brick = { ...BRICK, tint: 0.9, faces: { top: { ...PLANK, tint: 0.6 } } };
  wall(L, { axis: 'z', at: x1 - t / 2, from: z0, to: z1, y0: 0, y1: floor, thick: t, style: brick, openings: [{ at: axis, w: 2, y0: 0, y1: 3.6, arch: true }] });
  wall(L, { axis: 'z', at: x0 + t / 2, from: z0, to: z1, y0: 0, y1: floor, thick: t, style: brick });
  wall(L, { axis: 'x', at: z0 + t / 2, from: ix0, to: ix1, y0: 0, y1: floor, thick: t, style: brick });
  wall(L, { axis: 'x', at: z1 - t / 2, from: ix0, to: ix1, y0: 0, y1: floor, thick: t, style: brick });
  // Its head is timber, a storey of it, open east and west where the jib goes through.
  const frame = { tex: 'timber', tile: 3.2, faces: { top: null } }, slot = [{ at: axis, w: 1.6, y0: floor, y1: floor + 2.4 }], h = 0.4;
  wall(L, { axis: 'z', at: x0 + h / 2, from: z0, to: z1, y0: floor, y1: eave, thick: h, style: frame, openings: slot });
  wall(L, { axis: 'z', at: x1 - h / 2, from: z0, to: z1, y0: floor, y1: eave, thick: h, style: frame, openings: slot });
  wall(L, { axis: 'x', at: z0 + h / 2, from: x0 + h, to: x1 - h, y0: floor, y1: eave, thick: h, style: frame });
  wall(L, { axis: 'x', at: z1 - h / 2, from: x0 + h, to: x1 - h, y0: floor, y1: eave, thick: h, style: frame });
  L.pyramid([xc, axis], (x1 - x0) / 2, eave, top - eave, { ...SLATE, faces: { bottom: CEILING } });
  // Outside: bays of brick up the tower as on a warehouse, a window to every second
  // one, and stone courses round it. The wharf's side has the door at its foot.
  const course = { ...ASHLAR, tint: 0.82 };
  for (const name of ['north', 'south', 'west', 'east']) {
    const side = sidesOf([x0, z0, x1, z1])[name], bw = (side.to - side.from) / 2;
    for (let s = name === 'east' ? 1 : 0; s < 4; s++) {
      for (let i = 0; i < 2; i++) {
        picture(L, (s + i) % 2 ? 'brickBay' : 'brickPlain', { axis: side.axis, at: side.at + side.out * 0.02, c: side.from + (i + 0.5) * bw, y0: s * STOREY, w: bw, h: STOREY, out: side.out, tint: 0.9 });
      }
    }
    for (const y of [8, floor]) L.trimBox(...outFrom(side, side.from - 0.07, side.to + 0.07, 0, 0.07, y - 0.24, y), course);
  }

  // Inside: the stair winds up round the walls from beside the door, six flights to the
  // jib's floor; in the well between them stand the two treadwheels on their axle.
  paving(L, 'plank', [ix0, iz0], [ix1, iz1], 2, 0.55);
  windingStairs(L, { min: [ix0, iz0], max: [ix1, iz1], y0: 0, y1: floor, width: w, rise: floor / 6, start: 2, style: { ...PLANK, tint: 0.55 } });
  slab(L, [ix0, iz0], [ix1, iz1], floor - 0.25, floor, { ...PLANK, tint: 0.6, faces: { bottom: SOOT } }, [[ix0, iz0 + w, ix0 + w, iz1]]);
  const wheel = { ...PLANK, tint: 0.45 };
  for (const [za, zb] of [[axis - 1.7, axis - 0.8], [axis + 0.8, axis + 1.7]]) {
    L.solid(drumPlanes(xc, 1.9, 1.6, za, zb), wheel);
    for (const [z, out] of [[za - 0.02, -1], [zb + 0.02, 1]]) picture(L, 'wheel', { axis: 'x', at: z, c: xc, y0: 0.3, w: 3.2, h: 3.2, out });
  }
  L.solid(drumPlanes(xc, 1.9, 0.28, axis - 0.8, axis + 0.8), BEAM);
  L.trimBox([xc - 0.02, 2.1, axis - 0.02], [xc + 0.02, floor - 0.25, axis + 0.02], ROPE);
  wallLantern(L, ix1, 3, axis + 2.1, -1, 0, { radius: 8, color: CANDLE_LIGHT });
  wallLantern(L, xc, floor + 2, iz1 + t - h, 0, -1, { radius: 8, color: CANDLE_LIGHT });

  // The jib: one timber through the tower at its floor. Its head is out over the basin,
  // strutted from the wall below; its tail goes back over the wharf into the wall of
  // the warehouse the crane serves. Nothing stands on it: it is a way out over the basin.
  const timber = { ...PLANK, tint: 0.45 };
  L.box([tip, floor - 0.5, axis - 0.3], [x0, floor, axis + 0.3], timber);
  L.box([x1, floor - 0.5, axis - 0.3], [ROW_B[0], floor, axis + 0.3], timber);
  strut(L, [x0, floor - 5], [x0 - 5, floor - 0.5], axis, 0.3, timber);
  strut(L, [x1, floor - 3.5], [x1 + 3.2, floor - 0.5], axis, 0.3, timber);
  // The block under its head, the rope from it, and the hook a load is slung from.
  L.trimBox([tip + 0.3, floor - 0.9, axis - 0.2], [tip + 0.7, floor - 0.5, axis + 0.2], IRONWORK);
  L.trimBox([tip + 0.48, BED + 3.3, axis - 0.02], [tip + 0.52, floor - 0.9, axis + 0.02], ROPE);
  L.trimBox([tip + 0.35, BED + 2.9, axis - 0.15], [tip + 0.65, BED + 3.3, axis + 0.15], IRONWORK);
}

export function buildEast(L) {
  const rng = mulberry32(22);
  rows(L);
  hall(L);
  corners(L, rng);
  basin(L);
  barges(L);
  crane(L);
  yards(L);
  stores(L);
  lights(L);
  floors(L);
}
