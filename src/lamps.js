// Lamp light falls off with distance and is then cut into bands, so past a certain share
// of its radius a lamp adds nothing at all. The level uses that to decide which lamps can
// matter to a surface; the shader uses the same band count.
export const LAMP_BANDS = 5;
export const LAMP_REACH = 1 - Math.sqrt(0.5 / LAMP_BANDS);

// How many lamps one surface can be lit by.
export const LAMP_SLOTS = 8;
