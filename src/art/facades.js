import { mulberry32 } from '../rng.js';
import { INK, BONE, STONE, STONE_DARK, BRICK, WOOD, GLASS, rgb, rgba, pick, canvas, pointedArch, archPath, archedOpening, wash, ashlarField, brickField, block } from './kit.js';

// House fronts are assembled from these: one picture per bay per storey, 96 px to 3 m,
// the same 32 px to the metre as the plaza's fronts. A string course runs along the top
// of each, so stacked storeys read as storeys.

const GLOW = [[240, 228, 170], [214, 200, 140], [250, 240, 196], [190, 176, 120]];

function course(g, W, y, color) {
  g.fillStyle = rgb(color, 1.12);
  g.fillRect(0, y, W, 6);
  g.fillStyle = rgb(INK);
  g.fillRect(0, y + 6, W, 1);
  g.fillStyle = rgba(INK, 0.3);
  g.fillRect(0, y + 7, W, 2);
}

function plinth(g, W, H, color) {
  g.fillStyle = rgb(color);
  g.fillRect(0, H - 14, W, 14);
  g.fillStyle = rgb(INK);
  g.fillRect(0, H - 15, W, 1);
  g.fillStyle = rgba(BONE, 0.14);
  g.fillRect(0, H - 14, W, 1);
}

// Fills the arched opening three times, each smaller: outline, moulding, reveal.
function mouldedArch(g, x0, x1, yBase, ySpring, rise, light) {
  const layers = [[0, rgb(INK)], [2, light], [5, rgb(INK)]];
  for (const [inset, fill] of layers) {
    const k = 1 - (2 * inset) / (x1 - x0);
    archedOpening(g, x0 + inset, x1 - inset, yBase, ySpring + inset * 0.4, rise * k);
    g.fillStyle = fill;
    g.fill();
  }
}

// Small leaded panes over whatever region is clipped.
function panes(g, rng, x, y, w, h, pw, ph, colours, k = 1) {
  for (let py = y; py < y + h; py += ph) {
    for (let px = x; px < x + w; px += pw) {
      const c = pick(rng, colours);
      g.fillStyle = rgb(c, k * (0.8 + rng() * 0.5));
      g.fillRect(px, py, pw - 1, ph - 1);
    }
  }
}

// A two-light window with pointed heads under a hood mould. With `glow`, only the glass
// is drawn, lit: that picture is laid over a dark window to light it.
const TWO_LIGHT = { x: 30, y: 24, w: 36, h: 52 };
function twoLight(g, rng, glow) {
  const { x, y, w, h } = TWO_LIGHT;
  const lw = (w - 10) / 2, spring = y + 4 + lw * 0.866;
  if (!glow) {
    g.fillStyle = rgb(INK);
    g.fillRect(x - 4, y - 5, w + 8, 2);
    g.fillRect(x - 4, y - 5, 2, 7);
    g.fillRect(x + w + 2, y - 5, 2, 7);
    g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle = rgb(STONE, 1.1);
    g.fillRect(x, y, w, h);
    g.fillStyle = rgb(INK);
    g.fillRect(x + 3, y + 3, w - 6, h - 6);
    g.fillStyle = rgb(STONE, 1.1);
    g.fillRect(x + w / 2 - 1, y + 3, 2, h - 6);
  }
  for (const lx of [x + 4, x + w / 2 + 1]) {
    g.save();
    pointedArch(g, lx, lx + lw, y + h - 4, spring);
    g.clip();
    if (glow) {
      panes(g, rng, lx, y, lw + 1, h, 4, 5, GLOW);
      g.fillStyle = rgba(INK, 0.5);
      g.fillRect(lx, y + h - 22, lw + 1, 18 * rng());
    } else {
      g.fillStyle = rgb(INK);
      g.fillRect(lx, y, lw, h);
      panes(g, rng, lx, y, lw + 1, h, 4, 5, [GLASS]);
    }
    g.restore();
  }
  if (!glow) {
    g.fillStyle = rgb(STONE, 1.14);
    g.fillRect(x - 3, y + h, w + 6, 4);
    g.fillStyle = rgb(INK);
    g.fillRect(x - 3, y + h + 4, w + 6, 1);
    g.fillStyle = rgba(INK, 0.3);
    g.fillRect(x - 2, y + h + 5, w + 4, 2);
  }
}

function stoneBay(seed, ground) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(96, 96);
  ashlarField(g, rng, 96, 96);
  course(g, 96, 0, STONE);
  if (ground) plinth(g, 96, 96, STONE_DARK);
  twoLight(g, rng, false);
  return c;
}

function glowLancets() {
  const { x, y, w, h } = TWO_LIGHT;
  const [c, g] = canvas(96, 96);
  twoLight(g, mulberry32(7103), true);
  const [out, og] = canvas(w, h);
  og.drawImage(c, -x, -y);
  return out;
}

function stoneSlit(seed, ground) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(96, 96);
  ashlarField(g, rng, 96, 96);
  course(g, 96, 0, STONE);
  if (ground) plinth(g, 96, 96, STONE_DARK);
  g.fillStyle = rgb(INK);
  g.fillRect(41, 30, 14, 2);
  g.fillRect(42, 33, 12, 40);
  g.fillStyle = rgb(STONE, 1.1);
  g.fillRect(43, 34, 10, 38);
  g.fillStyle = rgb(INK);
  g.fillRect(45, 36, 6, 34);
  g.fillStyle = rgb(GLASS, 1.2);
  g.fillRect(46, 37, 4, 32);
  g.fillStyle = rgb(INK);
  for (let y = 43; y < 68; y += 6) g.fillRect(46, y, 4, 1);
  // An iron ring let into the wall beside it.
  g.strokeStyle = rgb(INK);
  g.lineWidth = 1;
  g.strokeRect(70.5, 52.5, 4, 5);
  g.fillRect(71, 50, 3, 2);
  wash(g, rng, 0, 60, 96, 36, 6, 1.4);
  return c;
}

// A shop's front: a wide arch, small panes above a board that folds down as a counter.
function stoneShop(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(96, 96);
  ashlarField(g, rng, 96, 96);
  course(g, 96, 0, STONE);
  plinth(g, 96, 96, STONE_DARK);
  mouldedArch(g, 12, 84, 96, 46, 20, rgb(STONE, 1.1));
  g.save();
  archedOpening(g, 18, 78, 96, 48, 17);
  g.clip();
  g.fillStyle = rgb(INK);
  g.fillRect(18, 26, 60, 70);
  panes(g, rng, 20, 30, 57, 38, 7, 7, [GLASS], 1.25);
  g.fillStyle = rgb(WOOD, 0.5);
  for (const x of [33, 47, 61]) g.fillRect(x, 28, 2, 40);
  g.fillStyle = rgb(WOOD, 0.95);
  g.fillRect(18, 67, 60, 3);
  g.fillStyle = rgb(INK);
  g.fillRect(18, 70, 60, 1);
  for (let i = 0; i < 3; i++) block(g, 18, 71 + i * 9, 60, 9, 1, WOOD.map((v) => v * (0.5 + rng() * 0.12)), 311 + i);
  g.fillStyle = rgb(STONE_DARK);
  for (const x of [24, 47, 70]) {
    g.fillRect(x, 75, 2, 2);
    g.fillRect(x, 89, 2, 2);
  }
  g.restore();
  return c;
}

// A doorway walled up with brick.
function stoneBricked(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(96, 96);
  ashlarField(g, rng, 96, 96);
  course(g, 96, 0, STONE);
  plinth(g, 96, 96, STONE_DARK);
  mouldedArch(g, 28, 68, 96, 46, 24, rgb(STONE, 1.1));
  const [infill, ig] = canvas(64, 96);
  brickField(ig, rng, 64, 96);
  g.save();
  archedOpening(g, 33, 63, 96, 48, 18);
  g.clip();
  g.drawImage(infill, 24, 0);
  g.fillStyle = rgba(BONE, 0.1);
  g.fillRect(24, 0, 64, 96);
  wash(g, rng, 30, 30, 36, 66, 8, 1.6);
  g.restore();
  g.fillStyle = rgb(STONE, 1.12);
  g.fillRect(24, 90, 48, 6);
  g.fillStyle = rgb(INK);
  g.fillRect(24, 89, 48, 1);
  return c;
}

const BRICK_WINDOW = { x: 36, y: 30, w: 24, h: 42 };
function brickWindow(g, rng, glow) {
  const { x, y, w, h } = BRICK_WINDOW;
  if (glow) {
    panes(g, rng, x, y, w, h, 6, 7, GLOW);
    g.fillStyle = rgba(INK, 0.45);
    g.fillRect(x, y, w, 8 + 10 * rng());
    return;
  }
  // Bricks on end over the opening, a stone sill under it.
  g.fillStyle = rgb(INK);
  g.fillRect(x - 5, y - 9, w + 10, 9);
  for (let bx = x - 4; bx < x + w + 4; bx += 4) {
    g.fillStyle = rgb(BRICK, 1.25 + rng() * 0.5);
    g.fillRect(bx, y - 8, 3, 7);
  }
  g.fillStyle = rgb(INK);
  g.fillRect(x - 2, y - 1, w + 4, h + 2);
  panes(g, rng, x, y, w, h, 6, 7, [GLASS], 1.1);
  g.fillStyle = rgb(WOOD, 0.5);
  g.fillRect(x + w / 2 - 1, y, 2, h);
  g.fillStyle = rgb(STONE_DARK, 1.2);
  g.fillRect(x - 4, y + h + 1, w + 8, 4);
  g.fillStyle = rgb(INK);
  g.fillRect(x - 4, y + h + 5, w + 8, 1);
  // Shutters: the left folded flat to the wall, the right standing part open.
  const shutter = (sx, sw) => {
    g.fillStyle = rgb(INK);
    g.fillRect(sx - 1, y - 1, sw + 2, h + 2);
    for (let i = 0; i < sw; i += 3) {
      g.fillStyle = rgb(WOOD, 0.55 + rng() * 0.2);
      g.fillRect(sx + i, y, 2, h);
    }
    g.fillStyle = rgb(INK);
    g.fillRect(sx, y + 8, sw, 2);
    g.fillRect(sx, y + h - 10, sw, 2);
  };
  shutter(x - 13, 10);
  shutter(x + w + 3, 6);
}

function brickBay(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(96, 96);
  brickField(g, rng, 96, 96);
  course(g, 96, 0, STONE_DARK);
  brickWindow(g, rng, false);
  wash(g, rng, 0, 0, 96, 96, 5, 1.5);
  return c;
}

function glowPanes() {
  const { x, y, w, h } = BRICK_WINDOW;
  const [c, g] = canvas(96, 96);
  brickWindow(g, mulberry32(7211), true);
  const [out, og] = canvas(w, h);
  og.drawImage(c, -x, -y);
  return out;
}

function brickPlain(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(96, 96);
  brickField(g, rng, 96, 96);
  course(g, 96, 0, STONE_DARK);
  // Iron ties holding the wall to the floor beams behind it.
  g.strokeStyle = rgb(INK);
  g.lineWidth = 2;
  for (const x of [22, 74]) {
    g.beginPath();
    g.moveTo(x - 4, 36);
    g.lineTo(x + 4, 46);
    g.moveTo(x + 4, 36);
    g.lineTo(x - 4, 46);
    g.stroke();
  }
  g.fillStyle = rgb(STONE_DARK, 1.2);
  g.fillRect(43, 52, 10, 3);
  g.fillStyle = rgb(INK);
  g.fillRect(45, 55, 6, 14);
  wash(g, rng, 0, 0, 96, 96, 9, 1.8);
  return c;
}

// A cart arch closed by an iron gate.
function brickArch(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(96, 96);
  brickField(g, rng, 96, 96);
  course(g, 96, 0, STONE_DARK);
  mouldedArch(g, 16, 80, 96, 54, 22, rgb(BRICK, 1.7));
  g.save();
  archedOpening(g, 21, 75, 96, 56, 19);
  g.clip();
  g.fillStyle = rgb([12, 14, 10]);
  g.fillRect(16, 30, 64, 66);
  g.fillStyle = rgb(STONE_DARK, 0.7);
  for (let x = 24; x < 75; x += 6) g.fillRect(x, 30, 1, 66);
  g.fillRect(21, 60, 54, 2);
  g.fillRect(21, 86, 54, 2);
  g.fillStyle = rgb(STONE_DARK);
  g.fillRect(47, 60, 3, 28);
  g.restore();
  g.fillStyle = rgb(STONE, 1.05);
  g.fillRect(45, 30, 6, 8);
  g.strokeStyle = rgb(INK);
  g.lineWidth = 1;
  g.strokeRect(44.5, 29.5, 7, 9);
  return c;
}

// The stone round the head of an arched opening, laid over the square opening behind:
// the hole is see-through. The arch rises 0.6 of its width, so the picture is 128 x 77.
function archHead(seed, field, light) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(128, 77);
  field(g, rng, 128, 77);
  const shape = (inset) => {
    const k = 1 - (2 * inset) / 128;
    archPath(g, inset, 128 - inset, 78, 77 * k);
    g.closePath();
  };
  // Outline and moulding are drawn outward from the opening by widening the stroke.
  shape(0);
  g.lineJoin = 'round';
  g.strokeStyle = rgb(INK);
  g.lineWidth = 16;
  g.stroke();
  g.strokeStyle = light;
  g.lineWidth = 12;
  g.stroke();
  g.strokeStyle = rgb(INK);
  g.lineWidth = 3;
  g.stroke();
  g.globalCompositeOperation = 'destination-out';
  shape(0);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  return c;
}

export function facadePictures() {
  return {
    stoneBay: stoneBay(6101, false), stoneBayG: stoneBay(6103, true),
    stoneSlit: stoneSlit(6107, false), stoneSlitG: stoneSlit(6109, true),
    stoneShop: stoneShop(6113), stoneBricked: stoneBricked(6121),
    brickBay: brickBay(6131), brickPlain: brickPlain(6133), brickArch: brickArch(6143),
    archStone: archHead(6151, ashlarField, rgb(STONE, 1.1)), archBrick: archHead(6163, brickField, rgb(BRICK, 1.7)),
    glowLancets: glowLancets(), glowPanes: glowPanes(),
  };
}

// Where the glass sits in a bay picture, as shares of its width and height from the top
// left: the place to lay the lit glass over.
const share = ({ x, y, w, h }) => [x / 96, y / 96, (x + w) / 96, (y + h) / 96];
export const GLASS_AT = {
  stoneBay: { glow: 'glowLancets', at: share(TWO_LIGHT) },
  stoneBayG: { glow: 'glowLancets', at: share(TWO_LIGHT) },
  brickBay: { glow: 'glowPanes', at: share(BRICK_WINDOW) },
};
