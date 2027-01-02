import { wall, octagon, PLANK } from '../kit.js';
import { GRASS, KINDS, mass } from './plan.js';

// The south side of the ring. Blocked out: every mass at its size and height, none dressed.
export function buildSouth(L) {
  L.roughly(() => blockout(L));
}

function blockout(L) {
  // The inn: four ranges round a yard, a way in from the ring street, a gallery round
  // the yard at the first floor.
  mass(L, [36, 34, 50, 52], 8, 'timber');
  mass(L, [64, 34, 78, 52], 8, 'timber');
  mass(L, [50, 48, 64, 52], 8, 'timber');
  wall(L, { axis: 'x', at: 36, from: 50, to: 64, y0: 0, y1: 8, thick: 4, style: KINDS.timber, openings: [{ at: 57, w: 4, y0: 0, y1: 4 }] });
  const boards = { ...PLANK, tint: 0.7 };
  L.box([50, 3.8, 38], [64, 4, 39.5], boards);
  L.box([50, 3.8, 46.5], [64, 4, 48], boards);
  L.box([50, 3.8, 39.5], [51.5, 4, 46.5], boards);
  L.box([62.5, 3.8, 39.5], [64, 4, 46.5], boards);
  mass(L, [84, 34, 118, 52], 6, 'board');           // stables and cart sheds
  // The Shambles: short rows with lanes between, open at both ends.
  for (let i = 0; i < 7; i++) mass(L, [36 + i * 12.2, 58, 44.2 + i * 12.2, 66], 8, 'timber');
  // The tanners: sheds, a yard of pits, drying sheds.
  mass(L, [-124, 34, -98, 52], 6, 'board');
  for (const x of [-91, -84, -77, -70, -64.5]) for (const z of [39, 47]) octagon(L, [x, z], 2.2, 0, 0.9, KINDS.stone);
  mass(L, [-58, 34, -36, 52], 7, 'board');
  for (const [x0, x1] of [[-124, -96], [-92, -62], [-58, -36]]) mass(L, [x0, 58, x1, 66], 8, 'timber');
  // The ropewalk: one long shed against the south wall, open at both ends, with doors
  // to the lane along it.
  wall(L, { axis: 'x', at: 68.25, from: -124, to: 122, y0: 0, y1: 4.6, thick: 0.5, style: KINDS.board,
    openings: Array.from({ length: 7 }, (_, i) => ({ at: -105 + i * 35, w: 3, y0: 0, y1: 3 })) });
  L.box([-124, 4.6, 68], [122, 5, 74], KINDS.board);
  // The mills in the south-east corner, the windmill on its mound in the south-west.
  mass(L, [133, 36, 149, 52], 12, 'stone');
  mass(L, [133, 58, 149, 72], 9, 'stone');
  L.box([-168, 0, 34], [-128, 0.05, 74], GRASS);
  L.pyramid([-148, 54], 12, 0, 5, GRASS);
  octagon(L, [-148, 54], 3.5, 0, 14, KINDS.stone);
}
