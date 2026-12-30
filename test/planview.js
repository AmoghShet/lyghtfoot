// The route tests describe the city in the plan it was first drawn in, before the
// quarters were grown (src/world/plan.js). These two functions say where a point of that
// plan now is in the world, and which point of the plan a place in the world answers to.
import { GROWTH, SEAM, SOUTH, west, east, canalFrame, foundryFrame } from '../src/world/plan.js';
import { CITY } from '../src/world/perimeter.js';

const DRAWN = { west: -76, east: 76, north: -106 };
// Parts of the middle that stand outside x = +-14 and so did not move: the sacristy and
// its booths, the guardroom, the masons' corner, the stack and the alley. [x0, z0, x1, z1]
const FIXED = [[-18, -64, -13, -51], [-16.5, -2.3, -14, 4], [13, -96, 18.2, -83], [14, -32, 26, -20]];
const inside = (x, z, [x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
// Things that kept their size where the plan grew: each is its drawn footprint moved
// whole, by the distance its anchor moved. { box: [x0, z0, x1, z1], by: [dx, dz] }
const moved = (box, anchor, to) => ({ box, by: [to[0] - anchor[0], to[1] - anchor[1]] });
const WX = CITY.west - DRAWN.west, EX = CITY.east - DRAWN.east, NZ = CITY.north - DRAWN.north;
const PLACED = [
  // scaffolds, by the wall they stand against and where they start along it
  moved([-58, -38.6, -56.4, -30.2], [-58, -38.6], [west.x(-58), west.z(-38.6)]),
  moved([67.6, -81.4, 69, -73], [69, -81.4], [east.x(69), east.z(-81.4)]),
  // corner towers
  { box: [-76, -6, -66, 4], by: [WX, 0] }, { box: [66, -6, 76, 4], by: [EX, 0] },
  { box: [-76, -106, -66, -96], by: [WX, NZ] }, { box: [66, -106, 76, -96], by: [EX, NZ] },
  // wall towers and mural stairs, on the walks behind the wall line
  moved([-84, -28.5, -76, -23.5], [-76, -26], [CITY.west, west.z(-26)]),
  moved([76, -64.5, 84, -59.5], [76, -62], [CITY.east, west.z(-62)]),
  moved([-36.5, -114, -31.5, -106], [-34, -106], [west.x(-34), CITY.north]),
  moved([31.5, -114, 36.5, -106], [34, -106], [east.x(34), CITY.north]),
  moved([-84, -62, -76, -43.5], [-76, -60], [CITY.west, west.z(-60)]),
  moved([76, -30, 84, -11.5], [76, -28], [CITY.east, west.z(-28)]),
];
const world = ({ box, by }) => [box[0] + by[0], box[1] + by[1], box[2] + by[0], box[3] + by[1]];
// Parts of the plan drawn through a frame of their own: the foundry with its flue, and
// the canal between its banks.
const FRAMED = [{ box: [26, -62, 54, -36], frame: foundryFrame }, { box: [55.4, -101, 66.6, -1], frame: canalFrame }];
const framedWorld = ({ box, frame }) => [frame.x(box[0]), frame.z(box[1]), frame.x(box[2]), frame.z(box[3])];
const shrink = (v, from) => from + (v - from) / GROWTH;
const NAVE_END = -99;   // north of this, between the seams, is the lane behind the cathedral

export function toWorld(x, z) {
  if (z > SOUTH || FIXED.some((box) => inside(x, z, box))) return [x, z];
  const kept = PLACED.find((thing) => inside(x, z, thing.box));
  if (kept) return [x + kept.by[0], z + kept.by[1]];
  const own = FRAMED.find((part) => inside(x, z, part.box));
  if (own) return [own.frame.x(x), own.frame.z(z)];
  const middle = Math.abs(x) <= SEAM;
  const wx = x < DRAWN.west ? CITY.west + x - DRAWN.west : x > DRAWN.east ? CITY.east + x - DRAWN.east : middle ? x : (x < 0 ? west : east).x(x);
  const wz = z < DRAWN.north ? CITY.north + z - DRAWN.north : middle && z >= NAVE_END ? z : west.z(z);
  return [wx, wz];
}

export function toPlan(x, z) {
  if (z > SOUTH || FIXED.some((box) => inside(x, z, box))) return [x, z];
  const kept = PLACED.find((thing) => inside(x, z, world(thing)));
  if (kept) return [x - kept.by[0], z - kept.by[1]];
  const own = FRAMED.find((part) => inside(x, z, framedWorld(part)));
  if (own) return [own.frame.xBack(x), own.frame.zBack(z)];
  const middle = Math.abs(x) <= SEAM;
  const px = x < CITY.west ? DRAWN.west + x - CITY.west : x > CITY.east ? DRAWN.east + x - CITY.east : middle ? x : shrink(x, x < 0 ? -SEAM : SEAM);
  const pz = z < CITY.north ? DRAWN.north + z - CITY.north : !middle ? shrink(z, SOUTH) : z >= NAVE_END ? z : Math.min(NAVE_END, shrink(z, SOUTH));
  return [px, pz];
}
