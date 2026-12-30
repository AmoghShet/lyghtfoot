import { mulberry32 } from '../rng.js';

export const INK = [18, 22, 14];
export const BONE = [232, 228, 202];
export const STONE = [178, 182, 158];
export const JOINT = [74, 80, 66];
export const STONE_DARK = [112, 118, 100];
export const PLASTER = [172, 176, 152];
export const TIMBER = [36, 38, 28];
export const GROUND = [42, 48, 36];
export const COBBLE = [160, 166, 142];
export const BRICK = [66, 62, 54];
export const BASKET = [124, 120, 100];
export const WOOD = [98, 90, 68];
export const GLASS = [28, 34, 30];
export const SLATE = [56, 62, 54];
export const CRIMSONS = [[204, 24, 38], [152, 12, 26], [238, 62, 62], [112, 8, 20]];
export const EMBERS = [[232, 120, 42], [255, 178, 76], [190, 70, 24], [255, 214, 120]];

export const rgb = ([r, g, b], k = 1) =>
  `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`;
export const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;
export const pick = (rng, list) => list[(rng() * list.length) | 0];

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
}

// One stone/brick/board: flat fill, blocky wash, light top-left edge, dark bottom-right
// edge. The ink joint is left on the top and left sides only so neighbours tile.
export function block(g, x, y, w, h, gap, color, seed) {
  const rng = mulberry32(seed);
  const bx = x + gap, by = y + gap, bw = w - gap, bh = h - gap;
  g.save();
  g.beginPath();
  g.rect(bx, by, bw, bh);
  g.clip();
  g.fillStyle = rgb(color);
  g.fillRect(bx, by, bw, bh);
  const blots = 2 + (((bw * bh) / 90) | 0);
  for (let i = 0; i < blots; i++) {
    const mw = (2 + rng() * bw * 0.6) | 0, mh = (1 + rng() * bh * 0.5) | 0;
    g.fillStyle = rng() < 0.55 ? rgba(INK, 0.05 + rng() * 0.12) : rgba(BONE, 0.04 + rng() * 0.1);
    g.fillRect((bx + rng() * bw - mw / 2) | 0, (by + rng() * bh - mh / 2) | 0, mw, mh);
  }
  g.fillStyle = rgba(BONE, 0.16);
  g.fillRect(bx, by, bw, 1);
  g.fillRect(bx, by, 1, bh);
  g.fillStyle = rgba(INK, 0.28);
  g.fillRect(bx, by + bh - 1, bw, 1);
  g.fillRect(bx + bw - 1, by, 1, bh);
  g.restore();
}

// Running-bond masonry over a W×H region at the origin, seamless in both axes.
export function bond(g, rng, W, H, courseH, minW, maxW, gap, color, vary, joint = INK) {
  g.fillStyle = rgb(joint);
  g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += courseH) {
    const widths = [];
    let sum = 0;
    while (sum < W) {
      let w = (minW + rng() * (maxW - minW)) | 0;
      if (W - sum - w < minW) w = W - sum;
      widths.push(w);
      sum += w;
    }
    let x = (rng() * W) | 0;
    for (const w of widths) {
      const k = 1 - vary / 2 + rng() * vary;
      const seed = (rng() * 1e9) | 0;
      block(g, x, y, w, courseH, gap, color.map((c) => c * k), seed);
      block(g, x - W, y, w, courseH, gap, color.map((c) => c * k), seed);
      x = (x + w) % W;
    }
  }
}

// Equilateral pointed arch: jambs from yBase up to ySpring, then two arcs to the apex.
export function pointedArch(g, x0, x1, yBase, ySpring) {
  const w = x1 - x0;
  g.beginPath();
  g.moveTo(x0, yBase);
  g.lineTo(x0, ySpring);
  g.arc(x1, ySpring, w, Math.PI, (Math.PI * 4) / 3, false);
  g.arc(x0, ySpring, w, (Math.PI * 5) / 3, Math.PI * 2, false);
  g.lineTo(x1, yBase);
  g.closePath();
}

export function fillArch(g, x0, x1, yBase, ySpring, style) {
  pointedArch(g, x0, x1, yBase, ySpring);
  g.fillStyle = style;
  g.fill();
}

// A pointed arch lower than the equilateral one: jambs meet the spring line at x0 and x1
// and the two arcs meet `rise` above it. Leaves the path open at the spring line.
export function archPath(g, x0, x1, ySpring, rise) {
  const w = x1 - x0;
  const c = (rise * rise - (w * w) / 4) / w, R = w / 2 + c;
  g.beginPath();
  g.moveTo(x0, ySpring);
  g.arc(x0 + R, ySpring, R, Math.PI, Math.atan2(-rise, -c) + Math.PI * 2);
  g.arc(x1 - R, ySpring, R, Math.atan2(-rise, c) + Math.PI * 2, Math.PI * 2);
}

// An arched opening: jambs from yBase up to the spring line, then the arch.
export function archedOpening(g, x0, x1, yBase, ySpring, rise) {
  archPath(g, x0, x1, ySpring, rise);
  g.lineTo(x1, yBase);
  g.lineTo(x0, yBase);
  g.closePath();
}

// Blocky stains over a region: what keeps a flat fill from looking flat.
export function wash(g, rng, x, y, w, h, count, strength = 1) {
  for (let i = 0; i < count; i++) {
    const mw = (3 + rng() * w * 0.3) | 0, mh = (2 + rng() * h * 0.16) | 0;
    g.fillStyle = rng() < 0.6 ? rgba(INK, (0.03 + rng() * 0.1) * strength) : rgba(BONE, (0.03 + rng() * 0.1) * strength);
    g.fillRect((x + rng() * (w - mw)) | 0, (y + rng() * (h - mh)) | 0, mw, mh);
  }
}

export const ashlarField = (g, rng, W, H) => bond(g, rng, W, H, 16, 24, 48, 1, STONE, 0.14, JOINT);
export const brickField = (g, rng, W, H) => bond(g, rng, W, H, 8, 18, 28, 1, BRICK, 0.4);

// The sigil: an upturned crescent cradling a lozenge. `s` is the crescent's radius.
export function sigil(g, cx, cy, s, ink, ground) {
  g.fillStyle = ink;
  g.beginPath();
  g.arc(cx, cy, s, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = ground;
  g.beginPath();
  g.arc(cx, cy - s * 0.45, s * 0.9, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(cx, cy - s * 1.2);
  g.lineTo(cx + s * 0.45, cy - s * 0.55);
  g.lineTo(cx, cy + s * 0.1);
  g.lineTo(cx - s * 0.45, cy - s * 0.55);
  g.closePath();
  g.fill();
}

// A robed, hooded figure standing on yFoot, as in the street shrines.
export function figure(g, cx, yFoot, h, robe, shade) {
  const w = h * 0.34;
  g.fillStyle = robe;
  g.beginPath();
  g.moveTo(cx - w, yFoot);
  g.lineTo(cx + w, yFoot);
  g.lineTo(cx + w * 0.62, yFoot - h * 0.74);
  g.lineTo(cx - w * 0.62, yFoot - h * 0.74);
  g.closePath();
  g.fill();
  g.beginPath();
  g.ellipse(cx, yFoot - h * 0.84, w * 0.7, h * 0.17, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = shade;
  g.beginPath();
  g.ellipse(cx, yFoot - h * 0.81, w * 0.36, h * 0.1, 0, 0, Math.PI * 2);
  g.fill();
  g.fillRect(Math.round(cx - w * 0.45), Math.round(yFoot - h * 0.6), 1, Math.round(h * 0.58));
  g.fillRect(Math.round(cx), Math.round(yFoot - h * 0.62), 1, Math.round(h * 0.6));
  g.fillRect(Math.round(cx + w * 0.45), Math.round(yFoot - h * 0.6), 1, Math.round(h * 0.58));
}
