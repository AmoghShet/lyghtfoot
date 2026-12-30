// How large each part of the city is drawn. The first slice and the cathedral stand as
// they were built. Everything else is described in the plan it was first drawn in and
// lands in the world through a frame: x' = sx * x + ox, z' = sz * z + oz.
//
// The two quarters are drawn GROWTH times larger, measured from where they meet the
// middle (x = -14 and x = +14) and from the south wall, so their streets and yards are
// that much wider. That is right for streets. It is wrong for some of what stands in
// them, and those have frames of their own:
//   the canal    as wide as it was drawn (10 m), as long as the quarter, its east bank
//                where the quarter puts it
//   the foundry  the size it was drawn, its south-east corner where the quarter puts
//                it: so it draws back from the cathedral and the churchyard
// Heights, doors, furniture and the flue that is climbed by kicks keep their size
// everywhere (see LevelBuilder.place).
export const GROWTH = 1.35;
export const SEAM = 14, SOUTH = 4;

const frame = (sx, sz, ox, oz) => ({
  sx, sz, ox, oz,
  x: (x) => sx * x + ox, z: (z) => sz * z + oz,
  xBack: (x) => (x - ox) / sx, zBack: (z) => (z - oz) / sz,
});
export const west = frame(GROWTH, GROWTH, -SEAM * (1 - GROWTH), SOUTH * (1 - GROWTH));
export const east = frame(GROWTH, GROWTH, SEAM * (1 - GROWTH), SOUTH * (1 - GROWTH));
export const canalFrame = frame(1, GROWTH, east.x(66) - 66, east.oz);
export const foundryFrame = frame(1, 1, east.x(50) - 50, east.z(-36) + 36);
export const draw = (L, { sx, sz, ox, oz }, fn) => L.within({ sx, sz, ox, oz }, fn);
export const inQuarter = draw;

// A box given in a frame's plan, as it lies in the world.
export const grown = (f, [x0, y0, z0], [x1, y1, z1]) => ({ min: [f.x(x0), y0, f.z(z0)], max: [f.x(x1), y1, f.z(z1)] });
