import { mulberry32 } from '../rng.js';
import { INK, BONE, STONE, STONE_DARK, TIMBER, WOOD, SLATE, CRIMSONS, rgb, rgba, pick, canvas, block, wash, sigil } from './kit.js';

const IRON = [44, 50, 44];
const CLOTHS = [[204, 200, 176], [176, 172, 150], [92, 100, 88], CRIMSONS[1]];

// A plank door with iron straps and a ring: anything that looks like this can be broken.
function doorLeaf() {
  const rng = mulberry32(4471);
  const [c, g] = canvas(64, 96);
  for (let i = 0; i < 6; i++) {
    const x = Math.round((i * 64) / 6), w = Math.round(((i + 1) * 64) / 6) - x;
    block(g, x, -1, w, 98, 1, WOOD.map((v) => v * (0.7 + rng() * 0.22)), 900 + i);
  }
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 1, 96);
  g.fillRect(63, 0, 1, 96);
  for (const y of [14, 72]) {
    g.fillStyle = rgb(TIMBER, 1.5);
    g.fillRect(0, y, 64, 7);
    g.fillStyle = rgba(BONE, 0.14);
    g.fillRect(0, y, 64, 1);
    g.fillStyle = rgb(INK);
    g.fillRect(0, y + 7, 64, 2);
    g.fillStyle = rgb(STONE_DARK);
    for (let x = 5; x < 64; x += 11) g.fillRect(x, y + 2, 3, 3);
  }
  g.strokeStyle = rgb(STONE_DARK);
  g.lineWidth = 2;
  g.strokeRect(48, 44, 7, 9);
  g.fillStyle = rgb(STONE_DARK);
  g.fillRect(50, 41, 3, 3);
  return c;
}

function barrelSide() {
  const rng = mulberry32(8209);
  const [c, g] = canvas(24, 32);
  for (let i = 0; i < 6; i++) block(g, i * 4, -1, 4, 34, 1, WOOD.map((v) => v * (0.62 + rng() * 0.3)), 40 + i);
  for (const y of [3, 14, 26]) {
    g.fillStyle = rgb(IRON);
    g.fillRect(0, y, 24, 3);
    g.fillStyle = rgba(BONE, 0.2);
    g.fillRect(0, y, 24, 1);
    g.fillStyle = rgb(INK);
    g.fillRect(0, y + 3, 24, 1);
  }
  return c;
}

function barrelTop() {
  const rng = mulberry32(8219);
  const [c, g] = canvas(24, 24);
  for (let i = 0; i < 4; i++) block(g, 0, i * 6, 24, 6, 1, WOOD.map((v) => v * (0.7 + rng() * 0.2)), 60 + i);
  g.strokeStyle = rgb(IRON);
  g.lineWidth = 2;
  g.strokeRect(1, 1, 22, 22);
  return c;
}

function sack() {
  const rng = mulberry32(8221);
  const [c, g] = canvas(32, 24);
  g.fillStyle = rgb([150, 142, 112]);
  g.fillRect(0, 0, 32, 24);
  wash(g, rng, 0, 0, 32, 24, 14, 1.6);
  g.fillStyle = rgba(INK, 0.35);
  for (let x = 3; x < 32; x += 5) g.fillRect(x, 0, 1, 24);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 32, 1);
  g.fillRect(0, 23, 32, 1);
  g.fillRect(0, 0, 1, 24);
  g.fillRect(31, 0, 1, 24);
  g.fillStyle = rgb(WOOD, 0.8);
  g.fillRect(12, 2, 8, 2);
  return c;
}

// A stall's counter from above: boards with wares laid out.
function goods(seed, kind) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(64, 32);
  for (let i = 0; i < 4; i++) block(g, 0, i * 8, 64, 8, 1, WOOD.map((v) => v * (0.7 + rng() * 0.2)), seed + i);
  const disc = (x, y, r, fill) => {
    g.fillStyle = rgb(INK);
    g.beginPath();
    g.arc(x, y, r + 1, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  if (kind === 'food') {
    for (const [x, y] of [[8, 9], [19, 8], [13, 21]]) {
      disc(x, y, 5, rgb([176, 150, 98]));
      g.fillStyle = rgba(INK, 0.5);
      g.fillRect(x - 3, y, 6, 1);
    }
    g.fillStyle = rgb(INK);
    g.fillRect(30, 4, 30, 24);
    g.fillStyle = rgb(WOOD, 0.5);
    g.fillRect(31, 5, 28, 22);
    for (let i = 0; i < 16; i++) disc(34 + (i % 6) * 5 + (rng() * 2), 8 + ((i / 6) | 0) * 7 + rng() * 2, 2, rgb(i % 3 ? [150, 30, 36] : [124, 132, 84]));
  } else {
    for (let i = 0; i < 4; i++) {
      g.fillStyle = rgb(INK);
      g.fillRect(3, 3 + i * 7, 26, 6);
      g.fillStyle = rgb(CLOTHS[i]);
      g.fillRect(4, 4 + i * 7, 24, 4);
      g.fillStyle = rgba(INK, 0.3);
      g.fillRect(24, 4 + i * 7, 4, 4);
    }
    for (const [x, y, r] of [[40, 10, 6], [54, 9, 4], [47, 23, 5], [58, 22, 3]]) {
      disc(x, y, r, rgb([88, 70, 52]));
      disc(x, y, r - 2, rgb([20, 22, 18]));
    }
  }
  return c;
}

// Trade signs: a picture of the trade, since few in this city read.
function sign(kind) {
  const [c, g] = canvas(24, 24);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 24, 24);
  g.fillStyle = rgb(WOOD, 0.62);
  g.fillRect(1, 1, 22, 22);
  g.fillStyle = rgb(BONE, 0.92);
  if (kind === 'boot') {
    g.fillRect(8, 4, 6, 12);
    g.fillRect(8, 14, 12, 5);
    g.fillStyle = rgb(INK);
    g.fillRect(8, 19, 12, 1);
  } else if (kind === 'loaf') {
    g.beginPath();
    g.ellipse(12, 13, 8, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = rgb(INK);
    for (const x of [8, 12, 16]) g.fillRect(x, 10, 1, 5);
  } else if (kind === 'fish') {
    g.beginPath();
    g.ellipse(10, 12, 7, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(16, 12);
    g.lineTo(21, 7);
    g.lineTo(21, 17);
    g.closePath();
    g.fill();
    g.fillStyle = rgb(INK);
    g.fillRect(6, 11, 1, 1);
  } else if (kind === 'key') {
    g.beginPath();
    g.arc(7, 12, 4, 0, Math.PI * 2);
    g.fill();
    g.fillRect(10, 11, 11, 2);
    g.fillRect(17, 13, 2, 4);
    g.fillRect(20, 13, 1, 3);
    g.fillStyle = rgb(WOOD, 0.62);
    g.fillRect(6, 11, 2, 2);
  } else if (kind === 'bottle') {
    g.fillRect(9, 10, 7, 11);
    g.fillRect(11, 4, 3, 7);
    g.fillStyle = rgb(CRIMSONS[1]);
    g.fillRect(10, 14, 5, 6);
  } else {
    throw new Error(`No trade sign "${kind}"`);
  }
  return c;
}

// Washing on a line: see-through between the pieces.
function laundry() {
  const rng = mulberry32(8231);
  const [c, g] = canvas(128, 40);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 2, 128, 1);
  let x = 4;
  while (x < 112) {
    const kind = rng(), fill = pick(rng, CLOTHS);
    const w = kind < 0.4 ? 20 : kind < 0.7 ? 12 : 8, h = kind < 0.4 ? 26 + rng() * 8 : kind < 0.7 ? 20 : 12;
    g.fillStyle = rgb(INK);
    g.fillRect(x - 1, 3, w + 2, h + 1);
    g.fillStyle = rgb(fill, 0.9 + rng() * 0.15);
    g.fillRect(x, 3, w, h);
    g.fillStyle = rgba(INK, 0.18);
    for (let fx = x + 3; fx < x + w; fx += 5) g.fillRect(fx, 5, 1, h - 3);
    if (kind >= 0.4 && kind < 0.7) {
      // A shirt: arms out along the line.
      g.fillStyle = rgb(INK);
      g.fillRect(x - 6, 3, 6, 8);
      g.fillRect(x + w, 3, 6, 8);
      g.fillStyle = rgb(fill);
      g.fillRect(x - 5, 3, 5, 6);
      g.fillRect(x + w, 3, 5, 6);
    }
    g.fillStyle = rgb(WOOD);
    g.fillRect(x + 1, 1, 1, 3);
    g.fillRect(x + w - 2, 1, 1, 3);
    x += w + 8 + ((rng() * 10) | 0);
  }
  return c;
}

// A bare tree: trunk and branches only.
function deadTree() {
  const rng = mulberry32(8237);
  const [c, g] = canvas(128, 160);
  g.strokeStyle = rgb([30, 32, 24]);
  g.lineCap = 'round';
  const limb = (x, y, angle, len, width) => {
    const x1 = x + Math.cos(angle) * len, y1 = y - Math.sin(angle) * len;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x1, y1);
    g.stroke();
    if (width < 1.2 || len < 6) return;
    const forks = width > 4 ? 3 : 2;
    for (let i = 0; i < forks; i++) {
      limb(x1, y1, angle + (rng() - 0.5) * 1.5, len * (0.62 + rng() * 0.2), width * 0.62);
    }
  };
  limb(64, 160, Math.PI / 2 + 0.06, 46, 9);
  return c;
}

// Iron railings with spear heads.
function railing() {
  const [c, g] = canvas(64, 40);
  g.fillStyle = rgb(IRON, 0.7);
  for (let x = 2; x < 64; x += 6) {
    g.fillRect(x, 5, 2, 35);
    g.fillRect(x - 1, 3, 4, 3);
    g.fillRect(x, 0, 2, 3);
  }
  g.fillRect(0, 10, 64, 2);
  g.fillRect(0, 32, 64, 2);
  return c;
}

function headstone(seed) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(24, 36);
  g.fillStyle = rgb(STONE, 0.8 + rng() * 0.2);
  g.fillRect(0, 0, 24, 36);
  wash(g, rng, 0, 0, 24, 36, 12, 1.8);
  g.strokeStyle = rgb(INK);
  g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, 23, 35);
  g.strokeStyle = rgba(INK, 0.6);
  g.beginPath();
  g.arc(12, 11, 8, Math.PI, 0);
  g.stroke();
  sigil(g, 12, 12, 4, rgba(INK, 0.7), rgb(STONE, 0.9));
  g.fillStyle = rgba(INK, 0.55);
  for (let y = 21; y < 30; y += 3) g.fillRect(5, y, 14 - ((rng() * 5) | 0), 1);
  g.fillStyle = rgba([60, 78, 48], 0.7);
  for (let i = 0; i < 10; i++) g.fillRect((rng() * 22) | 0, 30 + ((rng() * 5) | 0), 3, 2);
  return c;
}

// A smith's tools hung on a board.
function toolRack() {
  const [c, g] = canvas(64, 32);
  for (let i = 0; i < 4; i++) block(g, 0, i * 8, 64, 8, 1, WOOD.map((v) => v * (0.5 + i * 0.03)), 70 + i);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 3, 64, 2);
  const iron = rgb(STONE_DARK, 0.9), handle = rgb(WOOD, 1.05);
  // hammers
  for (const x of [8, 20]) {
    g.fillStyle = handle;
    g.fillRect(x, 6, 2, 20);
    g.fillStyle = rgb(INK);
    g.fillRect(x - 4, 5, 10, 6);
    g.fillStyle = iron;
    g.fillRect(x - 3, 6, 8, 4);
  }
  // tongs
  g.strokeStyle = iron;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(31, 5);
  g.lineTo(36, 28);
  g.moveTo(37, 5);
  g.lineTo(32, 28);
  g.stroke();
  // ladle
  g.fillStyle = iron;
  g.fillRect(48, 5, 2, 16);
  g.beginPath();
  g.arc(49, 24, 5, 0, Math.PI);
  g.fill();
  // a file
  g.fillRect(58, 6, 3, 18);
  g.fillStyle = handle;
  g.fillRect(58, 24, 3, 5);
  return c;
}

// A bell's side: bronze, with a moulded lip.
function bell() {
  const rng = mulberry32(8243);
  const [c, g] = canvas(32, 32);
  g.fillStyle = rgb([92, 86, 58]);
  g.fillRect(0, 0, 32, 32);
  wash(g, rng, 0, 0, 32, 32, 14, 1.6);
  g.fillStyle = rgb(INK);
  for (const y of [4, 7, 25]) g.fillRect(0, y, 32, 1);
  g.fillStyle = rgb([128, 120, 80]);
  g.fillRect(0, 26, 32, 6);
  g.fillStyle = rgba(BONE, 0.2);
  g.fillRect(3, 0, 3, 32);
  return c;
}

// An iron-bound gate: plates, rivets and a barred squint. Nothing a sword gets through.
function ironGate() {
  const rng = mulberry32(8281);
  const [c, g] = canvas(64, 96);
  g.fillStyle = rgb(IRON, 0.85);
  g.fillRect(0, 0, 64, 96);
  wash(g, rng, 0, 0, 64, 96, 26, 1.8);
  g.fillStyle = rgb(INK);
  g.fillRect(31, 0, 2, 96);
  for (const y of [0, 24, 48, 72, 95]) g.fillRect(0, y, 64, 1);
  g.fillRect(0, 0, 1, 96);
  g.fillRect(63, 0, 1, 96);
  g.fillStyle = rgb(STONE_DARK, 0.9);
  for (let y = 4; y < 96; y += 8) {
    for (const x of [3, 27, 35, 59]) g.fillRect(x, y, 2, 2);
  }
  g.fillStyle = rgb(INK);
  g.fillRect(10, 30, 12, 12);
  g.fillStyle = rgb(STONE_DARK, 0.8);
  for (const x of [13, 17]) g.fillRect(x, 30, 1, 12);
  g.fillStyle = rgba(BONE, 0.14);
  for (const y of [1, 25, 49, 73]) g.fillRect(1, y, 62, 1);
  return c;
}

export function propPictures() {
  return {
    doorLeaf: doorLeaf(), barrelSide: barrelSide(), barrelTop: barrelTop(), sack: sack(),
    goodsFood: goods(8251, 'food'), goodsWares: goods(8263, 'wares'),
    signBoot: sign('boot'), signLoaf: sign('loaf'), signFish: sign('fish'), signKey: sign('key'), signBottle: sign('bottle'),
    laundry: laundry(), deadTree: deadTree(), railing: railing(),
    headstone: headstone(8269), headstoneOld: headstone(8273), toolRack: toolRack(), bell: bell(), ironGate: ironGate(),
  };
}
