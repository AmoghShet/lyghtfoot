// Every part of the city has its own air: the colour the fog and sky take, how thick the
// fog is, and how much light there is without a lamp. Out of doors the air at a spot is
// the mix of the districts within REACH of it, so it drifts from one to the next over a
// street's length. An enclosed place has its own air from wall to wall; the change at
// its door is spread over time instead.
export const ZONES = {
  // the first slice
  timber: { tint: [0.84, 0.95, 0.84], density: 0.03, ambient: 0.8 },      // green damp
  plaza: { tint: [1.0, 0.98, 0.9], density: 0.026, ambient: 0.95 },       // warm bone
  alley: { tint: [0.6, 0.6, 0.56], density: 0.034, ambient: 0.55, enclosed: true },       // soot
  // out of doors
  market: { tint: [1.0, 0.86, 0.58], density: 0.026, ambient: 0.9 },      // lamplit amber
  lanes: { tint: [0.86, 0.9, 0.58], density: 0.032, ambient: 0.72 },      // sour yellow-green
  cloister: { tint: [0.62, 0.88, 0.86], density: 0.03, ambient: 0.74 },   // pale cold teal
  close: { tint: [0.92, 0.72, 0.8], density: 0.03, ambient: 0.7 },        // dusk rose, round the cathedral
  grave: { tint: [0.58, 0.72, 0.94], density: 0.04, ambient: 0.6 },       // cold blue
  yard: { tint: [1.0, 0.68, 0.46], density: 0.034, ambient: 0.72 },       // forge smoke
  canal: { tint: [0.5, 0.82, 0.7], density: 0.036, ambient: 0.62 },       // green water murk
  heights: { tint: [0.86, 0.9, 1.0], density: 0.016, ambient: 0.9 },      // clear cold air on the walls
  // indoors and under ground
  nave: { tint: [0.74, 0.66, 0.56], density: 0.012, ambient: 0.42, enclosed: true },
  hall: { tint: [0.78, 0.7, 0.58], density: 0.016, ambient: 0.45, enclosed: true },
  crypt: { tint: [0.62, 0.66, 0.62], density: 0.03, ambient: 0.34, enclosed: true },
  forge: { tint: [0.92, 0.62, 0.42], density: 0.018, ambient: 0.62, enclosed: true },
};

const REACH = 13, RISE = 4, SAMPLES = 48;
const AROUND = Array.from({ length: SAMPLES }, (_, i) => {
  const r = REACH * Math.sqrt((i + 0.5) / SAMPLES), a = i * 2.39996323;
  return [Math.cos(a) * r, RISE * ((((i * 7) % SAMPLES) / (SAMPLES - 1)) * 2 - 1), Math.sin(a) * r];
});
const air = { tint: [0, 0, 0], density: 0, ambient: 0 };

function zoneNamed(name) {
  const zone = ZONES[name];
  if (!zone) throw new Error(`Unknown zone "${name}"`);
  return zone;
}

export function airAround(zoneAt, x, y, z) {
  const here = zoneNamed(zoneAt(x, y, z));
  if (here.enclosed) return here;
  let n = 1, r = here.tint[0], g = here.tint[1], b = here.tint[2], density = here.density, ambient = here.ambient;
  for (const [dx, dy, dz] of AROUND) {
    const zone = zoneNamed(zoneAt(x + dx, y + dy, z + dz));
    if (zone.enclosed) continue;
    n++;
    r += zone.tint[0];
    g += zone.tint[1];
    b += zone.tint[2];
    density += zone.density;
    ambient += zone.ambient;
  }
  air.tint[0] = r / n;
  air.tint[1] = g / n;
  air.tint[2] = b / n;
  air.density = density / n;
  air.ambient = ambient / n;
  return air;
}
