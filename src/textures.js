import * as THREE from 'three';
import { mulberry32 } from './rng.js';

const INK = [18, 22, 14];
const BONE = [232, 228, 202];
const STONE = [178, 182, 158];
const JOINT = [74, 80, 66];
const STONE_DARK = [112, 118, 100];
const PLASTER = [172, 176, 152];
const TIMBER = [36, 38, 28];
const GROUND = [42, 48, 36];
const COBBLE = [160, 166, 142];
const BRICK = [66, 62, 54];
const BASKET = [124, 120, 100];
const WOOD = [98, 90, 68];
const GLASS = [28, 34, 30];
const SLATE = [56, 62, 54];
const CRIMSONS = [[204, 24, 38], [152, 12, 26], [238, 62, 62], [112, 8, 20]];
const EMBERS = [[232, 120, 42], [255, 178, 76], [190, 70, 24], [255, 214, 120]];

const rgb = ([r, g, b], k = 1) =>
  `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`;
const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`;
const pick = (rng, list) => list[(rng() * list.length) | 0];

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
}

// One stone/brick/board: flat fill, blocky wash, light top-left edge, dark bottom-right
// edge. The ink joint is left on the top and left sides only so neighbours tile.
function block(g, x, y, w, h, gap, color, seed) {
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
function bond(g, rng, W, H, courseH, minW, maxW, gap, color, vary, joint = INK) {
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
function pointedArch(g, x0, x1, yBase, ySpring) {
  const w = x1 - x0;
  g.beginPath();
  g.moveTo(x0, yBase);
  g.lineTo(x0, ySpring);
  g.arc(x1, ySpring, w, Math.PI, (Math.PI * 4) / 3, false);
  g.arc(x0, ySpring, w, (Math.PI * 5) / 3, Math.PI * 2, false);
  g.lineTo(x1, yBase);
  g.closePath();
}

function fillArch(g, x0, x1, yBase, ySpring, style) {
  pointedArch(g, x0, x1, yBase, ySpring);
  g.fillStyle = style;
  g.fill();
}

function slab(rng) {
  const [c, g] = canvas(128, 128);
  bond(g, rng, 128, 128, 64, 44, 84, 3, STONE.map((v) => v * 0.9), 0.2);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = rgba(INK, 0.5 + rng() * 0.4);
    g.fillRect((rng() * 128) | 0, (rng() * 128) | 0, (1 + rng() * 5) | 0, 1);
  }
  return c;
}

function ashlar(rng) {
  const [c, g] = canvas(128, 128);
  bond(g, rng, 128, 128, 16, 24, 48, 1, STONE, 0.14, JOINT);
  return c;
}

function brick(rng) {
  const [c, g] = canvas(128, 128);
  bond(g, rng, 128, 128, 8, 18, 28, 1, BRICK, 0.4);
  return c;
}

function basket(rng) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 64, 64);
  for (let cy = 0; cy < 4; cy++) {
    for (let cx = 0; cx < 4; cx++) {
      const x = cx * 16, y = cy * 16;
      const across = (cx + cy) % 2 === 0;
      for (let i = 0; i < 2; i++) {
        const k = 0.8 + rng() * 0.4;
        const col = BASKET.map((v) => v * k);
        const seed = (rng() * 1e9) | 0;
        if (across) block(g, x, y + i * 8, 16, 8, 1, col, seed);
        else block(g, x + i * 8, y, 8, 16, 1, col, seed);
      }
    }
  }
  return c;
}

function cobble(rng) {
  const [c, g] = canvas(128, 128);
  g.fillStyle = rgb(GROUND);
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 70; i++) {
    const w = (4 + rng() * 24) | 0, h = (3 + rng() * 14) | 0;
    const x = (rng() * 128) | 0, y = (rng() * 128) | 0;
    g.fillStyle = rng() < 0.5 ? rgba(INK, 0.25 * rng()) : rgba(COBBLE, 0.1 * rng());
    for (const ox of [0, -128]) for (const oy of [0, -128]) g.fillRect(x + ox, y + oy, w, h);
  }
  for (let gy = 0; gy < 8; gy++) {
    for (let gx = 0; gx < 8; gx++) {
      if (rng() < 0.3) continue;
      const cx = gx * 16 + 8 + (rng() - 0.5) * 8, cy = gy * 16 + 8 + (rng() - 0.5) * 8;
      const r = 4.5 + rng() * 2.5, rot = rng() * Math.PI;
      const fill = rgb(COBBLE, 0.72 + rng() * 0.4);
      for (const ox of [-128, 0, 128]) {
        for (const oy of [-128, 0, 128]) {
          g.beginPath();
          for (let i = 0; i < 6; i++) {
            const a = rot + (i * Math.PI) / 3;
            g.lineTo(cx + ox + Math.cos(a) * r, cy + oy + Math.sin(a) * r * 0.85);
          }
          g.closePath();
          g.fillStyle = fill;
          g.fill();
          g.strokeStyle = rgb(INK);
          g.lineWidth = 1;
          g.stroke();
        }
      }
    }
  }
  return c;
}

function plank(rng) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 4; i++) {
    const y = (rng() * 64) | 0;
    const col = WOOD.map((v) => v * (0.8 + rng() * 0.35));
    const seed = (rng() * 1e9) | 0;
    block(g, i * 16, y, 16, 64, 2, col, seed);
    block(g, i * 16, y - 64, 16, 64, 2, col, seed);
    g.fillStyle = rgb(INK);
    g.fillRect(i * 16 + 5, (y + 5) % 64, 2, 2);
    g.fillRect(i * 16 + 11, (y + 5) % 64, 2, 2);
  }
  return c;
}

function crate() {
  const [c, g] = canvas(32, 32);
  g.fillStyle = rgb(WOOD, 0.9);
  g.fillRect(0, 0, 32, 32);
  g.fillStyle = rgb(INK);
  for (let y = 8; y < 32; y += 8) g.fillRect(0, y, 32, 1);
  g.strokeStyle = rgb(WOOD, 0.62);
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(4, 28);
  g.lineTo(28, 4);
  g.stroke();
  g.fillStyle = rgb(WOOD, 0.7);
  g.fillRect(0, 0, 32, 4);
  g.fillRect(0, 28, 32, 4);
  g.fillRect(0, 0, 4, 32);
  g.fillRect(28, 0, 4, 32);
  g.strokeStyle = rgb(INK);
  g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, 31, 31);
  g.strokeRect(4.5, 4.5, 23, 23);
  return c;
}

// A plank door with iron straps and a ring, for doors that can be broken down.
function doorLeaf() {
  const rng = mulberry32(4471);
  const [c, g] = canvas(32, 48);
  for (let i = 0; i < 4; i++) block(g, i * 8, -1, 8, 50, 1, WOOD.map((v) => v * (0.72 + rng() * 0.2)), 900 + i);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 1, 48);
  g.fillRect(31, 0, 1, 48);
  for (const y of [7, 36]) {
    g.fillStyle = rgb(TIMBER, 1.5);
    g.fillRect(0, y, 32, 4);
    g.fillStyle = rgb(INK);
    g.fillRect(0, y + 4, 32, 1);
    g.fillStyle = rgb(STONE_DARK);
    for (let x = 3; x < 32; x += 8) g.fillRect(x, y + 1, 2, 2);
  }
  g.strokeStyle = rgb(STONE_DARK);
  g.lineWidth = 1;
  g.strokeRect(24.5, 22.5, 4, 5);
  return c;
}

// A small mullioned window in a stone surround; `lit` gives it lamplight behind the glass.
function smallWindow(lit) {
  const rng = mulberry32(lit ? 5527 : 5531);
  const [c, g] = canvas(16, 24);
  g.fillStyle = rgb(STONE_DARK);
  g.fillRect(0, 0, 16, 24);
  g.fillStyle = rgb(INK);
  g.fillRect(1, 1, 14, 22);
  const warm = [[236, 190, 108], [214, 160, 84], [250, 214, 140], [190, 132, 66]];
  for (let y = 2; y < 22; y += 5) {
    for (let x = 2; x < 14; x += 4) {
      g.fillStyle = lit ? rgb(pick(rng, warm)) : rgb(GLASS, 0.8 + rng() * 0.5);
      g.fillRect(x, y, 3, 4);
    }
  }
  g.fillStyle = rgb(INK);
  g.fillRect(7, 1, 2, 22);
  g.fillStyle = rgb(STONE, 1.05);
  g.fillRect(0, 22, 16, 2);
  return c;
}

function roof(rng) {
  const [c, g] = canvas(32, 32);
  g.fillStyle = rgb(SLATE);
  g.fillRect(0, 0, 32, 32);
  for (let row = 0; row < 4; row++) {
    const y = row * 8;
    for (let x = row % 2 ? 4 : 0; x < 32; x += 8) {
      g.fillStyle = rgb(SLATE, 0.75 + rng() * 0.5);
      g.fillRect(x + 1, y + 1, 7, 7);
      g.fillStyle = rgb(INK);
      g.fillRect(x, y, 1, 8);
    }
    g.fillStyle = rgb(INK);
    g.fillRect(0, y, 32, 1);
  }
  return c;
}

function timberBay(rng, kind) {
  const [c, g] = canvas(96, 96);
  g.fillStyle = rgb(PLASTER, 0.9 + rng() * 0.15);
  g.fillRect(0, 0, 96, 96);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = rng() < 0.6 ? rgba(INK, 0.03 + rng() * 0.1) : rgba(BONE, 0.03 + rng() * 0.1);
    g.fillRect((rng() * 96) | 0, (rng() * 96) | 0, (3 + rng() * 26) | 0, (2 + rng() * 14) | 0);
  }
  const beam = rgb(TIMBER);
  g.fillStyle = beam;
  g.strokeStyle = beam;
  g.lineWidth = 5;
  const frame = () => {
    g.fillStyle = beam;
    g.fillRect(0, 0, 96, 3);
    g.fillRect(0, 93, 96, 3);
    g.fillRect(0, 0, 3, 96);
    g.fillRect(93, 0, 3, 96);
  };
  const line = (x0, y0, x1, y1) => {
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
  };
  if (kind === 'window') {
    g.fillRect(0, 18, 96, 4);
    g.fillRect(0, 74, 96, 4);
    line(4, 74, 26, 22);
    line(92, 74, 70, 22);
    g.fillRect(28, 22, 40, 52);
    const lit = rng() < 0.35;
    for (let py = 0; py < 3; py++) {
      for (let px = 0; px < 2; px++) {
        g.fillStyle = lit ? rgb([150, 150, 112], 0.8 + rng() * 0.3) : rgb(GLASS, 0.8 + rng() * 0.6);
        g.fillRect(31 + px * 18, 25 + py * 16, 16, 14);
      }
    }
  } else if (kind === 'brace') {
    g.fillRect(46, 0, 5, 96);
    line(3, 93, 46, 3);
    line(93, 93, 50, 3);
    g.fillRect(0, 46, 96, 4);
  } else if (kind === 'door') {
    g.fillRect(26, 14, 44, 82);
    g.fillStyle = rgb(WOOD, 0.55);
    g.fillRect(30, 18, 36, 78);
    g.fillStyle = rgb(INK);
    for (let x = 36; x < 66; x += 6) g.fillRect(x, 18, 1, 78);
    g.fillRect(30, 40, 36, 2);
    g.fillRect(30, 76, 36, 2);
    g.fillStyle = rgb(STONE_DARK);
    g.fillRect(60, 58, 2, 3);
    g.fillStyle = beam;
    g.fillRect(0, 10, 96, 4);
  } else if (kind === 'plain') {
    g.fillRect(30, 0, 4, 96);
    g.fillRect(62, 0, 4, 96);
    g.fillRect(0, 46, 96, 4);
  } else {
    throw new Error(`Unknown timber bay kind "${kind}"`);
  }
  frame();
  return c;
}

function gothicWindow(rng) {
  const [c, g] = canvas(128, 256);
  bond(g, rng, 128, 256, 16, 24, 48, 1, STONE, 0.14, JOINT);
  g.fillStyle = rgb(STONE_DARK);
  g.fillRect(0, 238, 128, 18);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 236, 128, 2);
  g.fillRect(0, 26, 128, 2);
  g.fillRect(0, 36, 128, 2);
  g.fillStyle = rgb(STONE, 1.12);
  g.fillRect(0, 28, 128, 8);

  fillArch(g, 28, 100, 218, 112, rgb(INK));
  fillArch(g, 31, 97, 216, 113, rgb(STONE, 1.1));
  fillArch(g, 36, 92, 214, 116, rgb(INK));
  const glass = rgb(GLASS);
  fillArch(g, 40, 61, 210, 124, glass);
  fillArch(g, 67, 88, 210, 124, glass);
  g.beginPath();
  g.arc(64, 96, 8, 0, Math.PI * 2);
  g.fillStyle = glass;
  g.fill();
  g.fillStyle = rgba(STONE, 0.22);
  for (let y = 132; y < 210; y += 10) {
    g.fillRect(40, y, 21, 1);
    g.fillRect(67, y, 21, 1);
  }
  g.fillRect(50, 124, 1, 86);
  g.fillRect(77, 124, 1, 86);
  g.fillStyle = rgb(STONE, 1.12);
  g.fillRect(26, 218, 76, 6);
  g.fillStyle = rgb(INK);
  g.fillRect(26, 224, 76, 2);
  return c;
}

function gothicDoor(rng) {
  const [c, g] = canvas(128, 256);
  bond(g, rng, 128, 256, 16, 24, 48, 1, STONE, 0.14, JOINT);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 26, 128, 2);
  g.fillRect(0, 36, 128, 2);
  g.fillStyle = rgb(STONE, 1.12);
  g.fillRect(0, 28, 128, 8);

  fillArch(g, 18, 110, 256, 150, rgb(INK));
  fillArch(g, 21, 107, 256, 151, rgb(STONE, 1.1));
  fillArch(g, 26, 102, 256, 153, rgb(INK));
  fillArch(g, 28, 100, 256, 154, rgb(STONE_DARK));
  fillArch(g, 33, 95, 256, 156, rgb(INK));
  g.save();
  pointedArch(g, 35, 93, 256, 157);
  g.clip();
  g.fillStyle = rgb(WOOD, 0.58);
  g.fillRect(35, 90, 58, 166);
  g.fillStyle = rgba(INK, 0.8);
  for (let x = 41; x < 93; x += 7) g.fillRect(x, 90, 1, 166);
  g.fillStyle = rgb(INK);
  g.fillRect(63, 90, 2, 166);
  for (const y of [176, 212, 244]) {
    g.fillRect(35, y, 58, 3);
    g.fillStyle = rgb(STONE_DARK);
    for (let x = 39; x < 93; x += 9) g.fillRect(x, y + 1, 1, 1);
    g.fillStyle = rgb(INK);
  }
  g.restore();
  g.fillStyle = rgb(STONE_DARK);
  g.fillRect(58, 204, 3, 4);
  g.fillRect(67, 204, 3, 4);
  return c;
}

function niche(rng) {
  const [c, g] = canvas(64, 128);
  g.fillStyle = rgb(STONE, 1.04);
  g.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 30; i++) {
    g.fillStyle = rng() < 0.6 ? rgba(INK, 0.04 + rng() * 0.1) : rgba(BONE, 0.05 + rng() * 0.1);
    g.fillRect((rng() * 64) | 0, (rng() * 128) | 0, (3 + rng() * 18) | 0, (2 + rng() * 12) | 0);
  }
  g.strokeStyle = rgb(INK);
  g.lineWidth = 2;
  g.strokeRect(1, 1, 62, 126);
  g.beginPath();
  g.moveTo(6, 30);
  g.lineTo(32, 5);
  g.lineTo(58, 30);
  g.closePath();
  g.stroke();
  fillArch(g, 12, 52, 110, 54, rgb(INK));
  fillArch(g, 15, 49, 110, 56, rgb([44, 50, 40]));

  const robe = rgb([204, 206, 182]);
  g.fillStyle = robe;
  g.beginPath();
  g.moveTo(21, 110);
  g.lineTo(43, 110);
  g.lineTo(39, 68);
  g.lineTo(25, 68);
  g.closePath();
  g.fill();
  g.beginPath();
  g.ellipse(32, 60, 8, 11, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = rgb(INK);
  g.beginPath();
  g.ellipse(32, 62, 4, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = rgba(INK, 0.45);
  for (const x of [27, 32, 37]) g.fillRect(x, 76, 1, 33);
  g.fillStyle = robe;
  g.fillRect(28, 80, 8, 4);
  g.strokeStyle = rgb(INK);
  g.lineWidth = 1;
  g.strokeRect(28.5, 80.5, 7, 3);

  g.fillStyle = rgb(STONE_DARK);
  g.fillRect(6, 110, 52, 14);
  g.fillStyle = rgb(INK);
  g.fillRect(6, 110, 52, 2);
  g.fillRect(6, 116, 52, 1);
  return c;
}

function gateArch(rng) {
  const [c, g] = canvas(64, 112);
  bond(g, rng, 64, 112, 16, 20, 36, 1, STONE, 0.14, JOINT);
  fillArch(g, 0, 64, 113, 64, rgb(INK));
  g.globalCompositeOperation = 'destination-out';
  pointedArch(g, 3, 61, 113, 65);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  return c;
}

function glassRed(rng) {
  const [c, g] = canvas(32, 64);
  g.save();
  pointedArch(g, 2, 30, 64, 26);
  g.clip();
  for (let y = 0; y < 64; y += 6) {
    for (let x = 0; x < 32; x += 6) {
      g.fillStyle = rgb(pick(rng, CRIMSONS));
      g.fillRect(x, y, 6, 6);
    }
  }
  g.fillStyle = rgb(INK);
  for (let y = 5; y < 64; y += 6) g.fillRect(0, y, 32, 1);
  for (let x = 5; x < 32; x += 6) g.fillRect(x, 0, 1, 64);
  g.fillRect(15, 0, 2, 64);
  g.restore();
  pointedArch(g, 2, 30, 64, 26);
  g.strokeStyle = rgb(INK);
  g.lineWidth = 2;
  g.stroke();
  return c;
}

function rose(rng) {
  const [c, g] = canvas(64, 64);
  for (let i = 0; i < 12; i++) {
    g.beginPath();
    g.moveTo(32, 32);
    g.arc(32, 32, 30, (i * Math.PI) / 6, ((i + 1) * Math.PI) / 6);
    g.closePath();
    g.fillStyle = rgb(pick(rng, CRIMSONS));
    g.fill();
    g.strokeStyle = rgb(INK);
    g.lineWidth = 2;
    g.stroke();
  }
  g.strokeStyle = rgb(INK);
  for (const r of [30, 20, 9]) {
    g.beginPath();
    g.arc(32, 32, r, 0, Math.PI * 2);
    g.lineWidth = r === 30 ? 3 : 2;
    g.stroke();
  }
  g.beginPath();
  g.arc(32, 32, 5, 0, Math.PI * 2);
  g.fillStyle = rgb(CRIMSONS[2]);
  g.fill();
  return c;
}

function furnace(rng) {
  const [c, g] = canvas(32, 32);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 32, 32);
  for (let y = 3; y < 29; y += 4) {
    for (let x = 3; x < 29; x += 4) {
      g.fillStyle = rgb(pick(rng, EMBERS));
      g.fillRect(x, y, 4, 4);
    }
  }
  g.fillStyle = rgb(INK);
  for (let x = 7; x < 29; x += 6) g.fillRect(x, 0, 2, 32);
  g.fillRect(0, 15, 32, 2);
  return c;
}

function lampGlass() {
  const [c, g] = canvas(16, 24);
  g.fillStyle = rgb([246, 244, 222]);
  g.fillRect(0, 0, 16, 24);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 16, 1);
  g.fillRect(0, 23, 16, 1);
  g.fillRect(0, 0, 1, 24);
  g.fillRect(15, 0, 1, 24);
  g.fillRect(7, 0, 2, 24);
  return c;
}

// Original sigil: an upturned crescent cradling a lozenge, three drops beneath.
function banner() {
  const [c, g] = canvas(32, 96);
  g.fillStyle = rgb(CRIMSONS[0]);
  g.fillRect(2, 4, 28, 92);
  g.fillStyle = rgba(CRIMSONS[3], 0.55);
  g.fillRect(2, 4, 3, 92);
  g.fillRect(9, 4, 2, 92);
  g.fillRect(22, 4, 3, 92);
  g.fillStyle = rgba(CRIMSONS[2], 0.4);
  g.fillRect(14, 4, 3, 92);
  const pale = rgb(BONE);
  g.fillStyle = pale;
  g.beginPath();
  g.arc(16, 36, 9, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = rgb(CRIMSONS[0]);
  g.beginPath();
  g.arc(16, 32, 8, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = pale;
  g.beginPath();
  g.moveTo(16, 25);
  g.lineTo(20, 31);
  g.lineTo(16, 37);
  g.lineTo(12, 31);
  g.closePath();
  g.fill();
  g.fillRect(15, 50, 2, 6);
  g.fillRect(15, 60, 2, 5);
  g.fillRect(15, 69, 2, 3);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 32, 5);
  g.globalCompositeOperation = 'destination-out';
  g.beginPath();
  g.moveTo(2, 97);
  g.lineTo(16, 80);
  g.lineTo(30, 97);
  g.closePath();
  g.fill();
  g.globalCompositeOperation = 'source-over';
  return c;
}

function wheel() {
  const [c, g] = canvas(32, 32);
  g.strokeStyle = rgb([26, 28, 22]);
  g.lineWidth = 3;
  g.beginPath();
  g.arc(16, 16, 13.5, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4;
    g.beginPath();
    g.moveTo(16 - Math.cos(a) * 13, 16 - Math.sin(a) * 13);
    g.lineTo(16 + Math.cos(a) * 13, 16 + Math.sin(a) * 13);
    g.stroke();
  }
  g.fillStyle = rgb([26, 28, 22]);
  g.beginPath();
  g.arc(16, 16, 3.5, 0, Math.PI * 2);
  g.fill();
  return c;
}

function debris(rng) {
  const [c, g] = canvas(64, 64);
  for (let i = 0; i < 260; i++) {
    const a = rng() * Math.PI * 2, r = Math.pow(rng(), 0.7) * 30;
    g.fillStyle = rng() < 0.6 ? rgb(INK, 1 + rng()) : rgb(COBBLE, 0.7 + rng() * 0.4);
    g.fillRect((32 + Math.cos(a) * r) | 0, (32 + Math.sin(a) * r) | 0, 1 + ((rng() * 2) | 0), 1);
  }
  return c;
}

function skyline(rng) {
  const W = 512, H = 128;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#000';
  const tri = (x0, y0, x1, y1, x2, y2) => {
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.lineTo(x2, y2);
    g.closePath();
    g.fill();
  };
  let x = 0;
  while (x < W) {
    const w = (10 + rng() * 26) | 0, h = (20 + rng() * 40) | 0;
    const top = H - h, kind = rng();
    g.fillRect(x, top, w, h);
    if (kind < 0.45) {
      tri(x - 1, top, x + w + 1, top, x + w / 2, top - w * 0.7);
    } else if (kind < 0.72) {
      const sw = Math.max(4, w * 0.35), sx = x + w / 2;
      g.fillRect(sx - sw / 2, top - 14, sw, 14);
      tri(sx - sw / 2 - 1, top - 14, sx + sw / 2 + 1, top - 14, sx, top - 32 - rng() * 22);
    } else if (kind < 0.86) {
      g.fillRect(x + 2, top - 6, 3, 6);
      g.fillRect(x + w - 6, top - 9, 3, 9);
    } else {
      for (let cx = x; cx < x + w; cx += 4) g.fillRect(cx, top - 2, 2, 2);
    }
    x += w - 1;
  }
  return c;
}

function halo() {
  const [c, g] = canvas(64, 64);
  const img = g.createImageData(64, 64);
  const steps = [[5, 255], [10, 150], [17, 80], [25, 38], [31, 14]];
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const r = Math.hypot(x - 31.5, y - 31.5);
      const step = steps.find(([radius]) => r < radius);
      const i = (y * 64 + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = step ? step[1] : 0;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

function blade(rng) {
  const [c, g] = canvas(16, 128);
  g.fillStyle = rgb([232, 236, 230]);
  g.fillRect(0, 0, 8, 128);
  g.fillStyle = rgb([176, 184, 182]);
  g.fillRect(8, 0, 8, 128);
  g.fillStyle = rgb([248, 250, 242]);
  g.fillRect(0, 0, 2, 128);
  g.fillStyle = rgb([198, 204, 200]);
  g.fillRect(14, 0, 2, 128);
  for (let i = 0; i < 10; i++) {
    g.fillStyle = rgba([255, 255, 255], 0.3 + rng() * 0.4);
    g.fillRect(2, (rng() * 128) | 0, 6, (2 + rng() * 6) | 0);
    g.fillStyle = rgba(INK, 0.05 + rng() * 0.1);
    g.fillRect(8, (rng() * 128) | 0, 6, (2 + rng() * 8) | 0);
  }
  g.fillStyle = rgb([34, 40, 44]);
  g.fillRect(5, 82, 6, 46);
  g.fillStyle = rgb([150, 160, 160]);
  for (let y = 86; y < 126; y += 6) {
    g.fillRect(6, y, 1, 1);
    g.fillRect(7, y + 1, 2, 1);
    g.fillRect(9, y, 1, 1);
  }
  return c;
}

function flat() {
  const [c, g] = canvas(2, 2);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 2, 2);
  return c;
}

function toTexture(source, repeat) {
  const t = new THREE.CanvasTexture(source);
  const pixels = source.getContext('2d').getImageData(0, 0, source.width, source.height).data;
  t.userData.cutout = false;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] < 128) {
      t.userData.cutout = true;
      break;
    }
  }
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  return t;
}

export function createTextures() {
  const rng = mulberry32(1887);
  const tiled = {
    slab: slab(rng), ashlar: ashlar(rng), brick: brick(rng), basket: basket(rng),
    cobble: cobble(rng), plank: plank(rng), roof: roof(rng), skyline: skyline(rng), flat: flat(),
  };
  const fitted = {
    timberWindow: timberBay(rng, 'window'), timberBrace: timberBay(rng, 'brace'),
    timberDoor: timberBay(rng, 'door'), timberPlain: timberBay(rng, 'plain'),
    gothicWindow: gothicWindow(rng), gothicDoor: gothicDoor(rng), niche: niche(rng),
    gateArch: gateArch(rng), glassRed: glassRed(rng), rose: rose(rng), furnace: furnace(rng),
    lampGlass: lampGlass(), banner: banner(), wheel: wheel(), debris: debris(rng),
    crate: crate(), halo: halo(), blade: blade(rng), doorLeaf: doorLeaf(),
    windowDark: smallWindow(false), windowLit: smallWindow(true),
  };
  const out = {};
  for (const [name, source] of Object.entries(tiled)) out[name] = toTexture(source, true);
  for (const [name, source] of Object.entries(fitted)) out[name] = toTexture(source, false);
  return out;
}
