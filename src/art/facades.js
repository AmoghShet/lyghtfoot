import { mulberry32 } from '../rng.js';
import { INK, BONE, STONE, STONE_DARK, BRICK, WOOD, GLASS, rgb, rgba, pick, canvas, archPath, archedOpening, wash, ashlarField, brickField, block, figure } from './kit.js';

// House fronts are assembled from these: one picture per bay per storey. A bay is 4 m
// wide and a storey 4 m high, as in the plaza, and the pictures are 128 px square: the
// same 32 px to the metre as everything else. A string course runs along the top of
// each, so stacked storeys read as storeys.
const S = 128;
const GLOW = [[240, 228, 170], [214, 200, 140], [250, 240, 196], [190, 176, 120]];

function course(g, color) {
  g.fillStyle = rgb(color, 1.12);
  g.fillRect(0, 0, S, 8);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 8, S, 1);
  g.fillStyle = rgba(INK, 0.3);
  g.fillRect(0, 9, S, 2);
  g.fillStyle = rgba(BONE, 0.18);
  g.fillRect(0, 0, S, 1);
}

function plinth(g, color) {
  g.fillStyle = rgb(color);
  g.fillRect(0, S - 20, S, 20);
  g.fillStyle = rgb(INK);
  g.fillRect(0, S - 21, S, 1);
  g.fillStyle = rgba(BONE, 0.14);
  g.fillRect(0, S - 20, S, 1);
  g.fillStyle = rgba(INK, 0.25);
  g.fillRect(0, S - 8, S, 1);
}

// Fills an arched opening three times, each smaller: outline, moulding, reveal.
function mouldedArch(g, x0, x1, yBase, ySpring, rise, light) {
  for (const [inset, fill] of [[0, rgb(INK)], [2, light], [6, rgb(INK)]]) {
    const k = 1 - (2 * inset) / (x1 - x0);
    archedOpening(g, x0 + inset, x1 - inset, yBase, ySpring + inset * 0.4, rise * k);
    g.fillStyle = fill;
    g.fill();
  }
}

// Dirt follows water: streaks down the wall under a sill or a ledge.
function streaks(g, rng, x, w, y, reach) {
  for (let i = 0; i < 5; i++) {
    const sx = (x + rng() * w) | 0, len = (reach * (0.35 + rng() * 0.65)) | 0;
    g.fillStyle = rgba(INK, 0.1 + rng() * 0.12);
    g.fillRect(sx, y, 2 + ((rng() * 2) | 0), len);
  }
}

// Small leaded panes over whatever region is clipped.
function panes(g, rng, x, y, w, h, pw, ph, colours, k = 1) {
  for (let py = y; py < y + h; py += ph) {
    for (let px = x; px < x + w; px += pw) {
      g.fillStyle = rgb(pick(rng, colours), k * (0.8 + rng() * 0.5));
      g.fillRect(px, py, pw - 1, ph - 1);
    }
  }
}

// The stone window of the plaza at house size: two lights and a roundel under a pointed
// arch, 1.6 m wide and 2.4 m high. With `glow`, only the glass is drawn, lit: that
// picture is laid over a dark window to light it.
const LANCETS = { x: 38, y: 22, w: 52, h: 80 };
function lancets(g, rng, glow) {
  const { x, y, w, h } = LANCETS;
  const base = y + h - 2, spring = y + 32;
  if (!glow) {
    mouldedArch(g, x, x + w, base, spring, 30, rgb(STONE, 1.1));
    g.fillStyle = rgb(STONE, 1.1);
    g.fillRect(x + w / 2 - 1, spring + 4, 2, base - spring - 4);
  }
  const lights = [[x + 8, x + w / 2 - 2], [x + w / 2 + 2, x + w - 8]];
  g.save();
  g.beginPath();
  for (const [l0, l1] of lights) {
    g.moveTo(l0, base - 2);
    g.lineTo(l0, spring + 22);
    g.arc(l1, spring + 22, l1 - l0, Math.PI, (Math.PI * 4) / 3, false);
    g.arc(l0, spring + 22, l1 - l0, (Math.PI * 5) / 3, Math.PI * 2, false);
    g.lineTo(l1, base - 2);
    g.closePath();
  }
  g.moveTo(x + w / 2 + 6, spring - 4);
  g.arc(x + w / 2, spring - 4, 6, 0, Math.PI * 2);
  g.clip();
  if (glow) {
    panes(g, rng, x, y, w, h, 5, 6, GLOW);
    g.fillStyle = rgba(INK, 0.5);
    g.fillRect(x, base - 30, w, 26 * rng());
  } else {
    g.fillStyle = rgb(INK);
    g.fillRect(x, y, w, h);
    panes(g, rng, x, y, w, h, 5, 6, [GLASS], 1.15);
  }
  g.restore();
  if (!glow) {
    g.fillStyle = rgb(STONE, 1.14);
    g.fillRect(x - 4, base, w + 8, 5);
    g.fillStyle = rgb(INK);
    g.fillRect(x - 4, base + 5, w + 8, 1);
    g.fillStyle = rgba(INK, 0.3);
    g.fillRect(x - 3, base + 6, w + 6, 2);
  }
}

function crop(source, { x, y, w, h }) {
  const [out, g] = canvas(w, h);
  g.drawImage(source, -x, -y);
  return out;
}

function stoneBay(seed, ground) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(S, S);
  ashlarField(g, rng, S, S);
  course(g, STONE);
  if (ground) plinth(g, STONE_DARK);
  lancets(g, rng, false);
  streaks(g, rng, LANCETS.x - 2, LANCETS.w + 4, LANCETS.y + LANCETS.h + 6, ground ? 8 : 20);
  streaks(g, rng, 0, S, 11, 14);
  return c;
}

// A window walled up and never reopened: its outline still shows.
function stoneBlocked(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(S, S);
  ashlarField(g, rng, S, S);
  course(g, STONE);
  const { x, y, w, h } = LANCETS;
  mouldedArch(g, x, x + w, y + h - 2, y + 32, 30, rgb(STONE, 1.1));
  const [infill, ig] = canvas(S, S);
  ashlarField(ig, mulberry32(seed + 1), S, S);
  g.save();
  archedOpening(g, x + 6, x + w - 6, y + h - 2, y + 34, 24);
  g.clip();
  g.drawImage(infill, 9, 5);
  g.fillStyle = rgba(INK, 0.22);
  g.fillRect(0, 0, S, S);
  g.restore();
  g.fillStyle = rgb(STONE, 1.14);
  g.fillRect(x - 4, y + h - 2, w + 8, 5);
  g.fillStyle = rgb(INK);
  g.fillRect(x - 4, y + h + 3, w + 8, 1);
  streaks(g, rng, x - 2, w + 4, y + h + 4, 20);
  return c;
}

// The opening in a gable through which goods are swung into the loft.
function loftHatch() {
  const [c, g] = canvas(36, 52);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 36, 52);
  g.fillStyle = rgb(WOOD, 0.55);
  g.fillRect(1, 1, 34, 50);
  g.fillStyle = rgb([14, 16, 12]);
  g.fillRect(5, 5, 26, 43);
  g.fillStyle = rgb(WOOD, 0.8);
  g.fillRect(1, 46, 34, 5);
  g.fillStyle = rgb(INK);
  g.fillRect(1, 45, 34, 1);
  // A sack waiting on the sill, and the rope it came up on.
  g.fillStyle = rgb([150, 142, 112]);
  g.fillRect(10, 34, 13, 12);
  g.fillStyle = rgb([92, 86, 62]);
  g.fillRect(17, 5, 1, 29);
  return c;
}

function glowLancets() {
  const [c, g] = canvas(S, S);
  lancets(g, mulberry32(7103), true);
  return crop(c, LANCETS);
}

// A narrow light, and an iron ring let into the wall beside it.
function stoneSlit(seed, ground) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(S, S);
  ashlarField(g, rng, S, S);
  course(g, STONE);
  if (ground) plinth(g, STONE_DARK);
  g.fillStyle = rgb(INK);
  g.fillRect(54, 30, 20, 3);
  g.fillRect(56, 34, 16, 60);
  g.fillStyle = rgb(STONE, 1.1);
  g.fillRect(57, 35, 14, 58);
  g.fillStyle = rgb(INK);
  g.fillRect(60, 38, 8, 52);
  g.fillStyle = rgb(GLASS, 1.2);
  g.fillRect(61, 39, 6, 50);
  g.fillStyle = rgb(INK);
  for (let y = 46; y < 88; y += 7) g.fillRect(61, y, 6, 1);
  g.strokeStyle = rgb(INK);
  g.lineWidth = 2;
  g.strokeRect(96, 70, 6, 8);
  g.fillRect(97, 66, 4, 4);
  wash(g, rng, 0, 70, S, 58, 8, 1.4);
  return c;
}

// A shrine set into a house wall, as in the plaza.
function stoneNiche(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(S, S);
  ashlarField(g, rng, S, S);
  course(g, STONE);
  plinth(g, STONE_DARK);
  mouldedArch(g, 42, 86, 104, 56, 26, rgb(STONE, 1.1));
  g.save();
  archedOpening(g, 48, 80, 104, 58, 20);
  g.clip();
  g.fillStyle = rgb([44, 50, 40]);
  g.fillRect(40, 20, 50, 90);
  figure(g, 64, 102, 50, rgb([204, 206, 182]), rgb(INK));
  g.restore();
  g.fillStyle = rgb(STONE, 1.14);
  g.fillRect(38, 104, 52, 5);
  g.fillStyle = rgb(INK);
  g.fillRect(38, 109, 52, 1);
  return c;
}

// A shop's front: a wide arch, small panes above a board that folds down as a counter.
function stoneShop(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(S, S);
  ashlarField(g, rng, S, S);
  course(g, STONE);
  plinth(g, STONE_DARK);
  mouldedArch(g, 12, 116, S, 60, 34, rgb(STONE, 1.1));
  g.save();
  archedOpening(g, 19, 109, S, 62, 30);
  g.clip();
  g.fillStyle = rgb(INK);
  g.fillRect(12, 20, 104, 108);
  panes(g, rng, 20, 32, 89, 58, 8, 8, [GLASS], 1.25);
  g.fillStyle = rgb(WOOD, 0.5);
  for (const x of [41, 63, 85]) g.fillRect(x, 28, 3, 64);
  g.fillStyle = rgb(WOOD, 0.95);
  g.fillRect(12, 90, 104, 4);
  g.fillStyle = rgb(INK);
  g.fillRect(12, 94, 104, 1);
  for (let i = 0; i < 3; i++) block(g, 12, 95 + i * 11, 104, 11, 1, WOOD.map((v) => v * (0.5 + rng() * 0.12)), 311 + i);
  g.fillStyle = rgb(STONE_DARK);
  for (const x of [28, 62, 98]) {
    g.fillRect(x, 100, 3, 3);
    g.fillRect(x, 120, 3, 3);
  }
  g.restore();
  return c;
}

// A doorway walled up with brick: 1.4 m wide, 3 m to the point.
function stoneBricked(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(S, S);
  ashlarField(g, rng, S, S);
  course(g, STONE);
  plinth(g, STONE_DARK);
  mouldedArch(g, 40, 88, S, 58, 28, rgb(STONE, 1.1));
  const [infill, ig] = canvas(64, S);
  brickField(ig, rng, 64, S);
  g.save();
  archedOpening(g, 46, 82, S, 60, 21);
  g.clip();
  g.drawImage(infill, 32, 0);
  g.fillStyle = rgba(BONE, 0.1);
  g.fillRect(32, 0, 64, S);
  wash(g, rng, 44, 36, 40, 92, 10, 1.6);
  g.restore();
  g.fillStyle = rgb(STONE, 1.12);
  g.fillRect(34, S - 7, 60, 7);
  g.fillStyle = rgb(INK);
  g.fillRect(34, S - 8, 60, 1);
  return c;
}

// An archway closed by an iron gate, darkness behind it.
function gateway(seed, field, light, bandColour) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(S, S);
  field(g, rng, S, S);
  course(g, bandColour);
  mouldedArch(g, 20, 108, S, 62, 34, light);
  g.save();
  archedOpening(g, 27, 101, S, 64, 30);
  g.clip();
  g.fillStyle = rgb([12, 14, 10]);
  g.fillRect(20, 20, 88, 108);
  g.fillStyle = rgb(STONE_DARK, 0.7);
  for (let x = 30; x < 101; x += 7) g.fillRect(x, 20, 2, 108);
  g.fillRect(27, 70, 74, 3);
  g.fillRect(27, 112, 74, 3);
  g.fillStyle = rgb(STONE_DARK);
  g.fillRect(62, 70, 4, 45);
  g.restore();
  g.fillStyle = rgb(STONE, 1.05);
  g.fillRect(60, 24, 8, 10);
  g.strokeStyle = rgb(INK);
  g.lineWidth = 1;
  g.strokeRect(59.5, 23.5, 9, 11);
  return c;
}

const CASEMENT = { x: 44, y: 34, w: 40, h: 64 };
function casement(g, rng, glow) {
  const { x, y, w, h } = CASEMENT;
  if (glow) {
    panes(g, rng, x, y, w, h, 7, 8, GLOW);
    g.fillStyle = rgba(INK, 0.45);
    g.fillRect(x, y, w, 10 + 14 * rng());
    return;
  }
  // Bricks on end over the opening, a stone sill under it.
  g.fillStyle = rgb(INK);
  g.fillRect(x - 6, y - 11, w + 12, 11);
  for (let bx = x - 5; bx < x + w + 5; bx += 5) {
    g.fillStyle = rgb(BRICK, 1.25 + rng() * 0.5);
    g.fillRect(bx, y - 10, 4, 9);
  }
  g.fillStyle = rgb(INK);
  g.fillRect(x - 2, y - 1, w + 4, h + 2);
  panes(g, rng, x, y, w, h, 7, 8, [GLASS], 1.1);
  g.fillStyle = rgb(WOOD, 0.5);
  g.fillRect(x + w / 2 - 1, y, 3, h);
  g.fillRect(x, y + 22, w, 2);
  g.fillStyle = rgb(STONE_DARK, 1.2);
  g.fillRect(x - 5, y + h + 1, w + 10, 5);
  g.fillStyle = rgb(INK);
  g.fillRect(x - 5, y + h + 6, w + 10, 1);
  // Shutters: the left folded flat to the wall, the right standing part open.
  const shutter = (sx, sw) => {
    g.fillStyle = rgb(INK);
    g.fillRect(sx - 1, y - 1, sw + 2, h + 2);
    for (let i = 0; i < sw; i += 4) {
      g.fillStyle = rgb(WOOD, 0.55 + rng() * 0.2);
      g.fillRect(sx + i, y, 3, h);
    }
    g.fillStyle = rgb(INK);
    g.fillRect(sx, y + 10, sw, 2);
    g.fillRect(sx, y + h - 12, sw, 2);
  };
  shutter(x - 19, 14);
  shutter(x + w + 4, 9);
}

function brickBay(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(S, S);
  brickField(g, rng, S, S);
  course(g, STONE_DARK);
  casement(g, rng, false);
  streaks(g, rng, CASEMENT.x - 4, CASEMENT.w + 8, CASEMENT.y + CASEMENT.h + 7, 22);
  // Soot above the window, where the smoke comes out.
  g.fillStyle = rgba(INK, 0.16);
  g.fillRect(CASEMENT.x + 4, 12, CASEMENT.w - 8, CASEMENT.y - 24);
  wash(g, rng, 0, 0, S, S, 7, 1.5);
  return c;
}

function glowPanes() {
  const [c, g] = canvas(S, S);
  casement(g, mulberry32(7211), true);
  return crop(c, CASEMENT);
}

function brickPlain(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(S, S);
  brickField(g, rng, S, S);
  course(g, STONE_DARK);
  // Iron ties holding the wall to the floor beams behind it.
  g.strokeStyle = rgb(INK);
  g.lineWidth = 2;
  for (const x of [30, 98]) {
    g.beginPath();
    g.moveTo(x - 5, 46);
    g.lineTo(x + 5, 60);
    g.moveTo(x + 5, 46);
    g.lineTo(x - 5, 60);
    g.stroke();
  }
  g.fillStyle = rgb(STONE_DARK, 1.2);
  g.fillRect(57, 66, 14, 4);
  g.fillStyle = rgb(INK);
  g.fillRect(60, 70, 8, 20);
  wash(g, rng, 0, 0, S, S, 12, 1.8);
  return c;
}

// The stone round the head of an arched opening, laid over the square opening behind:
// the hole is see-through. The arch rises 0.6 of its width, so the picture is 128 x 77.
function archHead(seed, field, light) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(128, 77);
  field(g, rng, 128, 77);
  archPath(g, 0, 128, 78, 77);
  g.closePath();
  // Outline and moulding are drawn outward from the opening by widening the stroke.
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
  g.fill();
  g.globalCompositeOperation = 'source-over';
  return c;
}

export function facadePictures() {
  return {
    stoneBay: stoneBay(6101, false), stoneBayG: stoneBay(6103, true),
    stoneSlit: stoneSlit(6107, false), stoneSlitG: stoneSlit(6109, true),
    stoneShop: stoneShop(6113), stoneBricked: stoneBricked(6121), stoneNiche: stoneNiche(6127),
    stoneBlocked: stoneBlocked(6173), loftHatch: loftHatch(),
    stoneGate: gateway(6129, ashlarField, rgb(STONE, 1.1), STONE),
    brickBay: brickBay(6131), brickPlain: brickPlain(6133),
    brickArch: gateway(6143, brickField, rgb(BRICK, 1.7), STONE_DARK),
    archStone: archHead(6151, ashlarField, rgb(STONE, 1.1)), archBrick: archHead(6163, brickField, rgb(BRICK, 1.7)),
    glowLancets: glowLancets(), glowPanes: glowPanes(),
  };
}

// Where the glass sits in a bay picture, as shares of its width and height from the top
// left: the place to lay the lit glass over.
const share = ({ x, y, w, h }) => [x / S, y / S, (x + w) / S, (y + h) / S];
export const GLASS_AT = {
  stoneBay: { glow: 'glowLancets', at: share(LANCETS) },
  stoneBayG: { glow: 'glowLancets', at: share(LANCETS) },
  brickBay: { glow: 'glowPanes', at: share(CASEMENT) },
};
