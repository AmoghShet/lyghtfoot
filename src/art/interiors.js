import { mulberry32 } from '../rng.js';
import { INK, BONE, STONE, STONE_DARK, PLASTER, TIMBER, WOOD, SLATE, CRIMSONS, rgb, rgba, pick, canvas, block, fillArch, pointedArch, wash, sigil, figure, ashlarField } from './kit.js';

const GILT = [206, 190, 128];
const ROBES = [[204, 206, 182], [150, 40, 44], [92, 100, 88], [176, 160, 120]];

// ---- Surfaces that repeat ----

function tile(rng) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const pale = (x + y) % 2 === 0;
      const k = 0.9 + rng() * 0.2;
      block(g, x * 16, y * 16, 16, 16, 1, (pale ? STONE : SLATE).map((v) => v * k * (pale ? 0.92 : 1.25)), (rng() * 1e9) | 0);
    }
  }
  return c;
}

function plaster(rng) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = rgb(PLASTER, 0.96);
  g.fillRect(0, 0, 64, 64);
  wash(g, rng, 0, 0, 64, 64, 26, 0.9);
  return c;
}

// Fortress masonry: ashlar with the rows of holes its scaffolding stood in, two metres
// apart each way. Some were filled afterwards.
function ashlarHoles(rng) {
  const [c, g] = canvas(128, 128);
  ashlarField(g, rng, 128, 128);
  for (const y of [22, 86]) {
    for (const x of [14, 78]) {
      const filled = rng() < 0.3;
      g.fillStyle = rgb(INK);
      g.fillRect(x + (y > 50 ? 30 : 0), y, 5, 5);
      if (filled) {
        g.fillStyle = rgb(STONE, 1.1);
        g.fillRect(x + (y > 50 ? 30 : 0) + 1, y + 1, 3, 3);
      }
    }
  }
  wash(g, rng, 0, 0, 128, 128, 10, 1.3);
  return c;
}

// The underside of a roof or floor: boards on joists a metre apart.
function rafters(rng) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 8; i++) block(g, 0, i * 8, 64, 8, 1, WOOD.map((v) => v * (0.42 + rng() * 0.14)), (rng() * 1e9) | 0);
  for (const x of [0, 32]) {
    g.fillStyle = rgb(INK);
    g.fillRect(x + 12, 0, 9, 64);
    g.fillStyle = rgb(TIMBER, 1.5);
    g.fillRect(x + 13, 0, 7, 64);
    g.fillStyle = rgba(BONE, 0.12);
    g.fillRect(x + 13, 0, 1, 64);
  }
  return c;
}

// Carved oak panelling: a framed panel with a blind pointed arch.
function panel(rng) {
  const [c, g] = canvas(32, 32);
  g.fillStyle = rgb(WOOD, 0.62);
  g.fillRect(0, 0, 32, 32);
  wash(g, rng, 0, 0, 32, 32, 8, 1.2);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 32, 1);
  g.fillRect(0, 0, 1, 32);
  g.fillRect(4, 4, 24, 25);
  g.fillStyle = rgb(WOOD, 0.5);
  g.fillRect(5, 5, 22, 23);
  fillArch(g, 8, 24, 28, 17, rgb(INK));
  fillArch(g, 9, 23, 28, 18, rgb(WOOD, 0.42));
  g.fillStyle = rgba(BONE, 0.16);
  g.fillRect(1, 1, 31, 1);
  g.fillRect(1, 1, 1, 31);
  g.fillRect(5, 27, 22, 1);
  return c;
}

function books(rng) {
  const [c, g] = canvas(64, 64);
  const spines = [CRIMSONS[1], CRIMSONS[3], [70, 74, 58], [58, 54, 40], [150, 146, 122], [84, 92, 80], [112, 96, 60]];
  g.fillStyle = rgb([14, 16, 12]);
  g.fillRect(0, 0, 64, 64);
  for (let shelf = 0; shelf < 4; shelf++) {
    const y1 = shelf * 16 + 14;
    let x = 0;
    while (x < 64) {
      const w = 2 + ((rng() * 3) | 0), h = 8 + ((rng() * 5) | 0);
      if (rng() < 0.08) {
        x += w + 2;
        continue;
      }
      g.fillStyle = rgb(pick(rng, spines), 0.8 + rng() * 0.4);
      g.fillRect(x, y1 - h, Math.min(w, 64 - x), h);
      if (w > 2 && rng() < 0.5) {
        g.fillStyle = rgba(BONE, 0.5);
        g.fillRect(x, y1 - h + 2, Math.min(w, 64 - x), 1);
      }
      x += w + 1;
    }
    g.fillStyle = rgb(WOOD, 0.7);
    g.fillRect(0, y1, 64, 2);
    g.fillStyle = rgba(BONE, 0.2);
    g.fillRect(0, y1, 64, 1);
  }
  return c;
}

// Warehouse shelving: crocks, boxes, bolts of cloth and small sacks.
function stores(rng) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = rgb([14, 16, 12]);
  g.fillRect(0, 0, 64, 64);
  const cloths = [CRIMSONS[1], [92, 100, 88], [176, 172, 150], [70, 74, 58]];
  for (let shelf = 0; shelf < 4; shelf++) {
    const y1 = shelf * 16 + 14;
    let x = 1;
    while (x < 60) {
      const kind = rng();
      if (kind < 0.3) {
        const w = 5 + ((rng() * 3) | 0), h = 7 + ((rng() * 4) | 0);
        g.fillStyle = rgb([92, 72, 52], 0.8 + rng() * 0.4);
        g.fillRect(x, y1 - h, w, h);
        g.fillStyle = rgb([150, 130, 96]);
        g.fillRect(x + 1, y1 - h, w - 2, 1);
        x += w + 2;
      } else if (kind < 0.55) {
        const w = 7 + ((rng() * 4) | 0), h = 6 + ((rng() * 5) | 0);
        g.fillStyle = rgb(WOOD, 0.7 + rng() * 0.3);
        g.fillRect(x, y1 - h, w, h);
        g.fillStyle = rgb(INK);
        g.fillRect(x, y1 - h + 2, w, 1);
        x += w + 2;
      } else if (kind < 0.8) {
        const w = 9 + ((rng() * 4) | 0);
        for (let i = 0; i < 3; i++) {
          g.fillStyle = rgb(pick(rng, cloths));
          g.fillRect(x, y1 - 3 - i * 3, w, 2);
        }
        x += w + 2;
      } else {
        const w = 6;
        g.fillStyle = rgb([150, 142, 112], 0.8 + rng() * 0.3);
        g.fillRect(x, y1 - 8, w, 8);
        g.fillStyle = rgb(WOOD);
        g.fillRect(x + 2, y1 - 9, 2, 1);
        x += w + 2;
      }
    }
    g.fillStyle = rgb(WOOD, 0.7);
    g.fillRect(0, y1, 64, 2);
    g.fillStyle = rgba(BONE, 0.2);
    g.fillRect(0, y1, 64, 1);
  }
  return c;
}

// A runner: 2 m wide across the picture, repeating every metre along its length.
function carpet(rng) {
  const [c, g] = canvas(64, 32);
  g.fillStyle = rgb(CRIMSONS[1]);
  g.fillRect(0, 0, 64, 32);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = rgba(rng() < 0.5 ? INK : CRIMSONS[2], 0.08 + rng() * 0.1);
    g.fillRect((rng() * 64) | 0, (rng() * 32) | 0, (2 + rng() * 6) | 0, 1);
  }
  for (const [x, w] of [[0, 7], [57, 7]]) {
    g.fillStyle = rgb(CRIMSONS[3]);
    g.fillRect(x, 0, w, 32);
  }
  g.fillStyle = rgba(BONE, 0.55);
  g.fillRect(7, 0, 1, 32);
  g.fillRect(56, 0, 1, 32);
  for (const y of [8, 24]) {
    g.fillRect(2, y, 3, 1);
    g.fillRect(59, y, 3, 1);
  }
  g.strokeStyle = rgba(BONE, 0.4);
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(32, 5);
  g.lineTo(40, 16);
  g.lineTo(32, 27);
  g.lineTo(24, 16);
  g.closePath();
  g.stroke();
  return c;
}

function awning(rng) {
  const [c, g] = canvas(32, 32);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = rgb(i % 2 ? [196, 190, 164] : CRIMSONS[1]);
    g.fillRect(i * 8, 0, 8, 32);
  }
  wash(g, rng, 0, 0, 32, 32, 14, 1.4);
  return c;
}

function grass(rng) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = rgb([64, 78, 50]);
  g.fillRect(0, 0, 64, 64);
  wash(g, rng, 0, 0, 64, 64, 30, 1.2);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = rng() < 0.5 ? rgb([44, 56, 36]) : rgb([86, 100, 62]);
    g.fillRect((rng() * 64) | 0, (rng() * 64) | 0, 1, 1 + ((rng() * 3) | 0));
  }
  return c;
}

function earth(rng) {
  const [c, g] = canvas(64, 64);
  g.fillStyle = rgb([104, 100, 82]);
  g.fillRect(0, 0, 64, 64);
  wash(g, rng, 0, 0, 64, 64, 40, 1.6);
  for (let i = 0; i < 90; i++) {
    const x = (rng() * 64) | 0, y = (rng() * 64) | 0, s = 1 + ((rng() * 3) | 0);
    g.fillStyle = rgb([104, 100, 82], 0.55 + rng() * 0.8);
    g.fillRect(x, y, s + 1, s);
    g.fillStyle = rgba(INK, 0.5);
    g.fillRect(x, y + s, s + 1, 1);
  }
  return c;
}

// ---- Pictures that fit one surface ----

// The altarpiece: three painted panels in a gilt frame.
function reredos() {
  const rng = mulberry32(8111);
  const [c, g] = canvas(192, 160);
  g.fillStyle = rgb(WOOD, 0.4);
  g.fillRect(0, 0, 192, 160);
  wash(g, rng, 0, 0, 192, 160, 30, 1.2);
  const leaf = (x0, x1, top, big) => {
    const spring = top + (x1 - x0) * 0.6;
    fillArch(g, x0 - 3, x1 + 3, 146, spring - 2, rgb(INK));
    fillArch(g, x0 - 2, x1 + 2, 146, spring - 1, rgb(GILT));
    fillArch(g, x0, x1, 144, spring, rgb(CRIMSONS[3]));
    g.save();
    pointedArch(g, x0, x1, 144, spring);
    g.clip();
    for (let i = 0; i < 24; i++) {
      g.fillStyle = rgba(GILT, 0.5 + rng() * 0.4);
      g.fillRect((x0 + rng() * (x1 - x0)) | 0, (top + rng() * 60) | 0, 1, 1);
    }
    g.fillStyle = rgb([34, 40, 30]);
    g.fillRect(x0, 132, x1 - x0, 12);
    const xm = (x0 + x1) / 2;
    if (big) {
      sigil(g, xm, 46, 12, rgb(GILT), rgb(CRIMSONS[3]));
      figure(g, xm, 140, 78, rgb(ROBES[0]), rgb(INK));
    } else {
      figure(g, xm - 10, 140, 54, rgb(ROBES[2]), rgb(INK));
      figure(g, xm + 10, 140, 58, rgb(ROBES[3]), rgb(INK));
    }
    g.restore();
  };
  leaf(10, 58, 34, false);
  leaf(68, 124, 12, true);
  leaf(134, 182, 34, false);
  // Pinnacles between the leaves, and a row of small arches along the foot.
  g.fillStyle = rgb(GILT);
  for (const x of [63, 129]) {
    g.fillRect(x - 1, 20, 3, 126);
    g.beginPath();
    g.moveTo(x - 4, 22);
    g.lineTo(x + 0.5, 6);
    g.lineTo(x + 5, 22);
    g.closePath();
    g.fill();
  }
  g.fillStyle = rgb(INK);
  g.fillRect(0, 147, 192, 13);
  for (let x = 4; x < 188; x += 12) fillArch(g, x, x + 9, 159, 154, rgb(GILT, 0.8));
  g.strokeStyle = rgb(INK);
  g.lineWidth = 2;
  g.strokeRect(1, 1, 190, 158);
  return c;
}

function altarCloth() {
  const rng = mulberry32(8123);
  const [c, g] = canvas(96, 32);
  g.fillStyle = rgb(CRIMSONS[0]);
  g.fillRect(0, 0, 96, 32);
  for (let x = 6; x < 96; x += 14) {
    g.fillStyle = rgba(CRIMSONS[3], 0.4 + rng() * 0.25);
    g.fillRect(x, 5, 3 + ((rng() * 3) | 0), 27);
  }
  g.fillStyle = rgb(BONE, 0.9);
  g.fillRect(0, 0, 96, 4);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 4, 96, 1);
  g.fillStyle = rgb(CRIMSONS[0]);
  g.fillRect(36, 6, 24, 22);
  sigil(g, 48, 19, 7, rgb(BONE), rgb(CRIMSONS[0]));
  g.fillStyle = rgb(GILT);
  for (let x = 1; x < 96; x += 3) g.fillRect(x, 29, 1, 3);
  return c;
}

function tapestry(seed, night) {
  const rng = mulberry32(seed);
  const [c, g] = canvas(64, 96);
  g.fillStyle = rgb([186, 178, 150]);
  g.fillRect(0, 0, 64, 96);
  g.fillStyle = rgb(night ? [38, 46, 44] : CRIMSONS[3]);
  g.fillRect(5, 7, 54, 82);
  // A city under a pale moon, a company of figures before it.
  g.fillStyle = rgb(BONE);
  g.beginPath();
  g.arc(night ? 44 : 20, 24, 8, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = rgb(night ? [20, 26, 22] : [70, 10, 18]);
  for (let x = 6; x < 58; x += 7) {
    const h = 14 + ((rng() * 22) | 0);
    g.fillRect(x, 66 - h, 6, h);
    if (rng() < 0.6) {
      g.beginPath();
      g.moveTo(x - 1, 66 - h);
      g.lineTo(x + 3, 58 - h - rng() * 8);
      g.lineTo(x + 7, 66 - h);
      g.closePath();
      g.fill();
    }
  }
  g.fillStyle = rgb(night ? [58, 66, 54] : [128, 20, 30]);
  g.fillRect(5, 66, 54, 23);
  for (const [x, h, r] of [[16, 20, 0], [27, 23, 1], [38, 21, 3], [49, 19, 2]]) figure(g, x, 86, h, rgb(ROBES[r]), rgb(INK));
  for (let i = 0; i < 60; i++) {
    g.fillStyle = rgba(INK, 0.1 + rng() * 0.12);
    g.fillRect((5 + rng() * 54) | 0, (7 + rng() * 82) | 0, (2 + rng() * 8) | 0, 1);
  }
  g.strokeStyle = rgb(INK);
  g.lineWidth = 1;
  g.strokeRect(4.5, 6.5, 55, 83);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 0, 64, 3);
  g.fillStyle = rgb(GILT);
  for (let x = 1; x < 64; x += 3) g.fillRect(x, 92, 1, 4);
  return c;
}

function organ() {
  const rng = mulberry32(8147);
  const [c, g] = canvas(128, 144);
  g.fillStyle = rgb(WOOD, 0.4);
  g.fillRect(0, 0, 128, 144);
  wash(g, rng, 0, 0, 128, 144, 24, 1.2);
  // Three towers of pipes with flats between; the mouths step with the pipe lengths.
  const rank = (x0, n, top, step) => {
    for (let i = 0; i < n; i++) {
      const mid = Math.abs(i - (n - 1) / 2), y = top + mid * step;
      const x = x0 + i * 5;
      g.fillStyle = rgb(INK);
      g.fillRect(x, y - 1, 5, 104 - y);
      g.fillStyle = rgb([150, 156, 140], 0.85 + rng() * 0.3);
      g.fillRect(x + 1, y, 3, 102 - y);
      g.fillStyle = rgba(BONE, 0.5);
      g.fillRect(x + 1, y, 1, 102 - y);
      g.fillStyle = rgb(INK);
      g.fillRect(x + 1, 84 - mid * 2, 3, 2);
    }
  };
  rank(6, 5, 20, 5);
  rank(34, 5, 44, -3);
  rank(52, 5, 8, 6);
  rank(80, 5, 44, -3);
  rank(98, 5, 20, 5);
  g.fillStyle = rgb(GILT);
  for (const [x, w, y] of [[4, 29, 14], [50, 29, 2], [96, 29, 14]]) g.fillRect(x, y, w, 3);
  g.fillStyle = rgb(INK);
  g.fillRect(0, 103, 128, 2);
  // The case below the pipes: panels either side of the keys.
  for (let x = 4; x < 124; x += 20) {
    g.fillStyle = rgb(INK);
    g.fillRect(x, 109, 16, 31);
    g.fillStyle = rgb(WOOD, 0.5);
    g.fillRect(x + 1, 110, 14, 29);
    fillArch(g, x + 3, x + 13, 138, 122, rgb(WOOD, 0.36));
  }
  g.fillStyle = rgb(INK);
  g.fillRect(44, 109, 40, 31);
  g.fillStyle = rgb(BONE, 0.85);
  g.fillRect(47, 120, 34, 3);
  g.fillRect(47, 126, 34, 3);
  g.fillStyle = rgb(INK);
  for (let x = 49; x < 81; x += 3) g.fillRect(x, 120, 1, 9);
  return c;
}

// A carved figure lying on a tomb, seen from above.
function effigy() {
  const rng = mulberry32(8161);
  const [c, g] = canvas(32, 72);
  g.fillStyle = rgb(STONE, 0.9);
  g.fillRect(0, 0, 32, 72);
  wash(g, rng, 0, 0, 32, 72, 16, 1.2);
  g.strokeStyle = rgb(INK);
  g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, 31, 71);
  g.strokeRect(2.5, 2.5, 27, 67);
  g.fillStyle = rgb(STONE, 1.08);
  g.fillRect(8, 5, 16, 10);
  g.fillStyle = rgb(INK);
  g.fillRect(8, 15, 16, 1);
  g.fillStyle = rgb(STONE, 1.16);
  g.beginPath();
  g.ellipse(16, 11, 5, 6, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(9, 18);
  g.lineTo(23, 18);
  g.lineTo(21, 64);
  g.lineTo(11, 64);
  g.closePath();
  g.fill();
  g.fillStyle = rgba(INK, 0.4);
  for (const x of [13, 16, 19]) g.fillRect(x, 32, 1, 31);
  g.fillStyle = rgb(INK);
  g.fillRect(14, 10, 4, 3);
  g.fillStyle = rgb(STONE, 1.22);
  g.beginPath();
  g.moveTo(16, 21);
  g.lineTo(20, 26);
  g.lineTo(16, 31);
  g.lineTo(12, 26);
  g.closePath();
  g.fill();
  g.fillRect(11, 64, 4, 4);
  g.fillRect(17, 64, 4, 4);
  return c;
}

// A grave slab let into a floor or wall.
function ledger() {
  const rng = mulberry32(8167);
  const [c, g] = canvas(32, 64);
  g.fillStyle = rgb(STONE_DARK, 0.92);
  g.fillRect(0, 0, 32, 64);
  wash(g, rng, 0, 0, 32, 64, 18, 1.5);
  g.strokeStyle = rgb(INK);
  g.lineWidth = 1;
  g.strokeRect(0.5, 0.5, 31, 63);
  g.strokeStyle = rgba(INK, 0.7);
  g.strokeRect(3.5, 3.5, 25, 57);
  sigil(g, 16, 18, 6, rgba(INK, 0.75), rgb(STONE_DARK, 0.92));
  g.fillStyle = rgba(INK, 0.6);
  for (let y = 32; y < 56; y += 4) {
    for (let x = 7; x < 25; x += 1 + ((rng() * 4) | 0)) g.fillRect(x, y, 1 + ((rng() * 2) | 0), 2);
  }
  return c;
}

// A recess stacked with skulls.
function ossuary() {
  const rng = mulberry32(8171);
  const [c, g] = canvas(64, 64);
  g.fillStyle = rgb(STONE, 0.7);
  g.fillRect(0, 0, 64, 64);
  fillArch(g, 4, 60, 64, 26, rgb(INK));
  g.save();
  pointedArch(g, 6, 58, 64, 27);
  g.clip();
  g.fillStyle = rgb([16, 18, 14]);
  g.fillRect(0, 0, 64, 64);
  for (let row = 0; row < 6; row++) {
    const y = 60 - row * 9;
    for (let x = (row % 2) * 4 + 6; x < 60; x += 9) {
      const k = 0.7 + rng() * 0.35;
      g.fillStyle = rgb(BONE, k);
      g.fillRect(x, y - 7, 7, 6);
      g.fillRect(x + 1, y - 1, 5, 2);
      g.fillStyle = rgb(INK);
      g.fillRect(x + 1, y - 5, 2, 2);
      g.fillRect(x + 4, y - 5, 2, 2);
      g.fillRect(x + 3, y - 2, 1, 1);
    }
  }
  g.restore();
  return c;
}

// A faded wall painting: a procession under an arcade.
function fresco() {
  const rng = mulberry32(8179);
  const [c, g] = canvas(192, 96);
  g.fillStyle = rgb(PLASTER, 1.04);
  g.fillRect(0, 0, 192, 96);
  g.fillStyle = rgb([120, 44, 44]);
  g.fillRect(0, 6, 192, 4);
  g.fillRect(0, 84, 192, 5);
  for (let x = 4; x < 188; x += 26) {
    g.strokeStyle = rgb([120, 44, 44]);
    g.lineWidth = 2;
    pointedArch(g, x, x + 22, 84, 30);
    g.stroke();
  }
  let i = 0;
  for (let x = 15; x < 188; x += 26) {
    const robe = ROBES[(i * 3 + 1) % 4].map((v) => v * 0.9 + 22);
    figure(g, x, 83, 46 + ((i * 5) % 8), rgb(robe), rgb([60, 56, 44]));
    i++;
  }
  // Where the plaster has come away.
  for (let k = 0; k < 46; k++) {
    g.fillStyle = rgb(PLASTER, 0.86 + rng() * 0.2);
    g.fillRect((rng() * 192) | 0, (rng() * 96) | 0, (3 + rng() * 16) | 0, (2 + rng() * 8) | 0);
  }
  wash(g, rng, 0, 0, 192, 96, 30, 1.2);
  return c;
}

export function interiorSurfaces(rng) {
  return {
    tile: tile(rng), plaster: plaster(rng), rafters: rafters(rng), panel: panel(rng), books: books(rng),
    carpet: carpet(rng), awning: awning(rng), grass: grass(rng), earth: earth(rng), ashlarHoles: ashlarHoles(rng), stores: stores(rng),
  };
}

export function interiorPictures() {
  return {
    reredos: reredos(), altarCloth: altarCloth(), tapestry: tapestry(8131, false), tapestryNight: tapestry(8137, true),
    organ: organ(), effigy: effigy(), ledger: ledger(), ossuary: ossuary(), fresco: fresco(),
  };
}
