// How large the city is drawn. The first slice and the cathedral stand as they were
// built. The quarters either side of them are drawn GROWTH times larger in plan,
// measured from where they meet the middle (x = -14 and x = +14) and from the south
// wall, so every street, yard and square is that much wider and everything standing in
// them that much further apart. Heights, doors, furniture and the shafts that are
// climbed by kicks keep their size.
export const GROWTH = 1.35;
export const SEAM = 14, SOUTH = 4;

const grow = (v, from) => from + GROWTH * (v - from);
export const west = { ax: -SEAM, az: SOUTH, x: (x) => grow(x, -SEAM), z: (z) => grow(z, SOUTH) };
export const east = { ax: SEAM, az: SOUTH, x: (x) => grow(x, SEAM), z: (z) => grow(z, SOUTH) };
export const inQuarter = (L, quarter, fn) => L.scaled(GROWTH, quarter.ax, quarter.az, fn);

// A box given in a quarter's plan, as it lies in the world.
export const grown = (quarter, [x0, y0, z0], [x1, y1, z1]) => ({ min: [quarter.x(x0), y0, quarter.z(z0)], max: [quarter.x(x1), y1, quarter.z(z1)] });
