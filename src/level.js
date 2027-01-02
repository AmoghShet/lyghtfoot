import { MeshBuilder } from './meshbuilder.js';
import { CollisionWorld, newTrace } from './collision.js';
import { LAMP_REACH, LAMP_SLOTS } from './lamps.js';
import { createBrush, boxPlanes, turnedBoxPlanes, gablePlanes, pyramidPlanes, faceAxes, dot } from './brush.js';

const CHUNK = 32;          // metres; surfaces are grouped by ground cell so far ones can be skipped
const SAMPLE_LIFT = 0.02;  // light is tested this far off a surface, clear of the surface itself
const FINEST = 1.6;        // a surface no longer than this is not split further along a shadow's edge

const rgbOf = (t) => (typeof t === 'number' ? [t, t, t] : t);

// Faces are addressed by where they point: top, bottom, east (+x), west (-x),
// south (+z), north (-z); anything tilted is a slope, anything turned is a side.
function faceName(n) {
  if (n[1] > 0.999) return 'top';
  if (n[1] < -0.999) return 'bottom';
  if (Math.abs(n[1]) > 0.001) return 'slope';
  if (n[0] > 0.999) return 'east';
  if (n[0] < -0.999) return 'west';
  if (n[2] > 0.999) return 'south';
  if (n[2] < -0.999) return 'north';
  return 'side';
}

// Baked light: tops brightest, undersides darkest, walls by compass direction.
export function shadeOf(n) {
  const wall = 0.8 + 0.12 * Math.abs(n[0]) + (n[2] < 0 ? 0.08 * -n[2] : 0);
  return n[1] >= 0 ? wall + (1 - wall) * n[1] : wall + (0.5 - wall) * -n[1];
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const along = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function centreOf(verts) {
  const c = [0, 0, 0];
  for (const v of verts) for (let i = 0; i < 3; i++) c[i] += v[i] / verts.length;
  return c;
}

// The point of a convex polygon nearest to `p`.
function nearestOn(verts, n, p) {
  const flat = along(p, sub(p, n), dot(sub(p, verts[0]), n));
  let side = 0, inside = true, best = null, bestD = Infinity;
  for (let i = 0; i < verts.length; i++) {
    const a = verts[i], b = verts[(i + 1) % verts.length];
    const turn = Math.sign(dot(cross(sub(b, a), sub(flat, a)), n));
    if (turn !== 0 && side !== 0 && turn !== side) inside = false;
    if (turn !== 0) side = turn;
    const ab = sub(b, a);
    const q = along(a, b, Math.min(1, Math.max(0, dot(sub(flat, a), ab) / dot(ab, ab))));
    const d = dot(sub(flat, q), sub(flat, q));
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  return inside ? flat : best;
}

// Cuts a surface in two across the middle of its longer side.
function halve(surface) {
  const { verts, uvs, n } = surface;
  const { u, v } = faceAxes(n);
  const span = (axis) => {
    const along = verts.map((p) => dot(p, axis));
    return [Math.min(...along), Math.max(...along)];
  };
  const [u0, u1] = span(u), [v0, v1] = span(v);
  const axis = u1 - u0 >= v1 - v0 ? u : v;
  const at = axis === u ? (u0 + u1) / 2 : (v0 + v1) / 2;
  const sides = [{ ...surface, verts: [], uvs: [] }, { ...surface, verts: [], uvs: [] }];
  for (let i = 0; i < verts.length; i++) {
    const j = (i + 1) % verts.length;
    const a = dot(verts[i], axis) - at, b = dot(verts[j], axis) - at;
    if (a <= 0) {
      sides[0].verts.push(verts[i]);
      sides[0].uvs.push(uvs[i]);
    }
    if (a >= 0) {
      sides[1].verts.push(verts[i]);
      sides[1].uvs.push(uvs[i]);
    }
    if ((a < 0 && b > 0) || (a > 0 && b < 0)) {
      const t = a / (a - b);
      const cut = along(verts[i], verts[j], t);
      const cutUv = [uvs[i][0] + (uvs[j][0] - uvs[i][0]) * t, uvs[i][1] + (uvs[j][1] - uvs[i][1]) * t];
      for (const side of sides) {
        side.verts.push(cut);
        side.uvs.push(cutUv);
      }
    }
  }
  return sides;
}

function longest(surface) {
  let best = 0;
  for (const a of surface.verts) for (const b of surface.verts) best = Math.max(best, Math.hypot(...sub(a, b)));
  return best;
}

// Every solid added here is both drawn and collided with, from the same planes.
// A style is { tex, tile | fit, tint, show, hide, faces }:
//   tile  repeat the texture every `tile` metres, anchored to the world
//   fit   stretch the texture once across the face
//   show  draw only these faces;  hide  draw all but these
//   faces per-face overrides by name; null leaves that face undrawn
// A null style makes a solid that is collided with but never drawn.
const FLAT = { sx: 1, sz: 1, ox: 0, oz: 0 };

export class LevelBuilder {
  constructor() {
    this.frame = FLAT;
    this.breakables = [];
    this.making = null;
    this.brushes = [];
    this.surfaces = [];
    this.lamps = [];
    this.halos = [];
    this.later = [];
    this.fronts = [];
    this.hung = [];
    this.stood = [];
    this.flights = [];
    this.openings = [];
    this.ways = [];
    this.rough = false;
    this.ray = newTrace();
  }

  // ---- where the plan puts things ----
  // Everything is described in plan coordinates and lands in the world through the
  // current frame: x' = sx * x + ox, z' = sz * z + oz. Heights are never changed.
  map(x, z) {
    return [this.frame.sx * x + this.frame.ox, this.frame.sz * z + this.frame.oz];
  }

  // How much longer the plan is drawn along x or z.
  stretch(axis) {
    return axis === 'x' ? this.frame.sx : this.frame.sz;
  }

  within({ sx, sz, ox, oz }, fn) {
    const was = this.frame;
    this.frame = { sx, sz, ox, oz };
    try {
      return fn();
    } finally {
      this.frame = was;
    }
  }

  // Something that keeps its own size wherever the plan is scaled: it goes, whole, to
  // where the plan now puts (x, z).
  place(x, z, fn) {
    const [X, Z] = this.map(x, z);
    return this.within({ sx: 1, sz: 1, ox: X - x, oz: Z - z }, fn);
  }

  // Inside `fn` coordinates are already where they should be.
  native(fn) {
    return this.within(FLAT, fn);
  }

  put(planes) {
    const { sx, sz, ox, oz } = this.frame;
    if (sx === 1 && sz === 1 && ox === 0 && oz === 0) return planes;
    return planes.map(({ n, d }) => {
      const m = [n[0] / sx, n[1], n[2] / sz], l = Math.hypot(...m);
      return { n: m.map((c) => c / l), d: (d + m[0] * ox + m[2] * oz) / l };
    });
  }

  point(p) {
    const [x, z] = this.map(p[0], p[2]);
    return [x, p[1], z];
  }

  solid(planes, style) {
    const brush = createBrush(this.put(planes));
    brush.unseen = !style;
    brush.rough = this.rough;
    brush.tex = style ? style.tex : null;
    (this.making ? this.making.brushes : this.brushes).push(brush);
    if (style) for (const face of brush.faces) this.drawFace(face, style, this.making ? this.making.surfaces : this.surfaces);
    return brush;
  }

  // Everything added inside `fn` is blocked out: at its size and in its place, and not
  // yet finished. The checks on how a finished thing looks pass over it and count it.
  roughly(fn) {
    this.rough = true;
    fn();
    this.rough = false;
  }

  // Drawn but never collided with. Only for trim too fine to stand on or grab, which
  // would otherwise snag a player moving past it.
  trim(planes, style) {
    for (const face of createBrush(this.put(planes)).faces) this.drawFace(face, style, this.making ? this.making.surfaces : this.surfaces);
  }

  // Everything added inside `fn` is one thing a sword stroke can break: it leaves the
  // world whole, solids and all. `kind` says what it is made of ('door', 'wood',
  // 'cloth'), for whoever shows it breaking. Its solids never block lamp light, so
  // nothing is left in shadow where it stood. A breakable made inside another is part
  // of the outer one.
  breakable(kind, fn) {
    if (this.making) {
      fn();
      return this.making;
    }
    const thing = { kind, brushes: [], surfaces: [], releases: [] };
    this.making = thing;
    try {
      fn();
    } finally {
      this.making = null;
    }
    if (!thing.brushes.length) throw new Error('Something breakable has to have a solid part');
    this.breakables.push(thing);
    return thing;
  }

  // A solid that can be taken out of the world while the game runs. It is drawn on its
  // own so it can be hidden, and it never blocks lamp light: light shows around a door.
  door(min, max, style) {
    return this.breakable('door', () => this.box(min, max, style));
  }

  // A gate too strong to break, held shut by a wooden bar across its far side. The bar
  // is a door like any other (`bar`, from door()); when it breaks, the gate leaves with
  // it. From the near side the gate itself is what a stroke meets, so the bar cannot be
  // reached. `open` draws what is seen once the gate stands open.
  gate(min, max, style, bar, open) {
    const gate = { brush: createBrush(this.put(boxPlanes(min, max))), surfaces: [], opened: [] };
    for (const face of gate.brush.faces) this.drawFace(face, style, gate.surfaces);
    if (open) {
      const all = this.surfaces;
      this.surfaces = gate.opened;
      open();
      this.surfaces = all;
    }
    bar.releases.push(gate);
    return gate;
  }

  // Solids added inside `fn` make up a light fitting: drawn and collided with as usual,
  // but they do not block lamp light, so a lamp can sit inside its own lantern.
  fitting(fn) {
    const first = this.brushes.length;
    fn();
    for (let i = first; i < this.brushes.length; i++) this.brushes[i].fitting = true;
  }

  // A flat picture standing clear of any solid: glass, banners, marks on the ground.
  // p0..p3 run bottom-left, bottom-right, top-right, top-left as seen from its lit side.
  quad(tex, a, b, c, e, [u0, v0, u1, v1] = [0, 0, 1, 1], tint = 1) {
    const [p0, p1, p2, p3] = [a, b, c, e].map((p) => this.point(p));
    const n = cross(sub(p1, p0), sub(p3, p0));
    const l = Math.hypot(...n);
    (this.making ? this.making.surfaces : this.surfaces).push({ tex, verts: [p0, p1, p2, p3], uvs: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], tint: rgbOf(tint), n: n.map((c) => c / l) });
  }

  lamp(px, y, pz, radius, color) {
    const [x, z] = this.map(px, pz);
    this.lamps.push({ x, y, z, radius, color });
  }

  halo(px, y, pz, size, color) {
    const [x, z] = this.map(px, pz);
    this.halos.push({ x, y, z, size, color });
  }

  // Runs `fn(world)` once every solid is in place, just before the level is built. It is
  // for whatever hangs on what is really there: a lantern on its wall, a line between
  // two houses. Such things are drawn and lit but are not solids themselves.
  afterSolids(fn) {
    this.later.push(fn);
  }

  // Everything added so far, ready to draw and collide with.
  build() {
    const light = new CollisionWorld(this.brushes.filter((b) => !b.fitting));
    const solids = this.brushes.length;
    for (const fn of this.later) fn(light);
    this.later.length = 0;
    if (this.brushes.length !== solids) throw new Error('Something hung up after the solids were in place added a solid of its own');
    const chunks = new Map();
    for (const surface of this.surfaces) {
      const c = centreOf(surface.verts);
      const key = `${Math.floor(c[0] / CHUNK)},${Math.floor(c[2] / CHUNK)}`;
      if (!chunks.has(key)) chunks.set(key, new MeshBuilder());
      this.emit(chunks.get(key), surface, light);
    }
    // Breakables are drawn in the same meshes as everything else, each as a part that
    // can be hidden. A gate held by a bar is two parts: shut, and standing open.
    const chunkKeys = [...chunks.keys()];
    const partIn = (id, at, surfaces) => {
      const key = `${Math.floor(at[0] / CHUNK)},${Math.floor(at[2] / CHUNK)}`;
      if (!chunks.has(key)) {
        chunks.set(key, new MeshBuilder());
        chunkKeys.push(key);
      }
      const mesh = chunks.get(key);
      mesh.begin(id);
      for (const surface of surfaces) this.emit(mesh, surface, light);
      mesh.end();
      return chunkKeys.indexOf(key);
    };
    const middle = (min, max) => [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    const breakables = this.breakables.map((thing, i) => {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (const brush of thing.brushes) {
        for (let k = 0; k < 3; k++) {
          min[k] = Math.min(min[k], brush.min[k]);
          max[k] = Math.max(max[k], brush.max[k]);
        }
      }
      const id = `thing${i}`;
      return {
        id, kind: thing.kind, brushes: thing.brushes, min, max, chunk: partIn(id, middle(min, max), thing.surfaces),
        releases: thing.releases.map((gate, j) => {
          const at = middle(gate.brush.min, gate.brush.max);
          partIn(`${id}shut${j}`, at, gate.surfaces);
          return { brush: gate.brush, shut: `${id}shut${j}`, open: `${id}open${j}`, chunk: partIn(`${id}open${j}`, at, gate.opened) };
        }),
      };
    });
    return {
      chunks: [...chunks.values()],
      breakables,
      brushes: [...this.brushes, ...breakables.flatMap((b) => [...b.brushes, ...b.releases.map((gate) => gate.brush)])],
      lamps: this.lamps,
      halos: this.halos,
      // What was put where, for the checks that look for one thing standing in another's way.
      stood: this.stood,
      flights: this.flights,
      openings: this.openings,
      ways: this.ways,
      fronts: this.fronts,
    };
  }

  // Adds a surface to a mesh along with the lamps that light it. Walls and floors stop
  // lamp light, which is what keeps a lit room from glowing through to the street. Where
  // a lamp can see only part of a surface, the surface is cut up so that the lit part and
  // the shadowed part become separate pieces.
  emit(mesh, surface, world, lamps = this.lamps.map((lamp, index) => ({ lamp, index }))) {
    const lit = [];
    let partly = false;
    for (const entry of lamps) {
      const seen = this.sight(surface, entry.lamp, world);
      if (seen === 0) continue;
      lit.push({ ...entry, strength: seen.strength });
      if (seen.share < 1) partly = true;
    }
    if ((partly || lit.length > LAMP_SLOTS) && longest(surface) > FINEST) {
      for (const half of halve(surface)) this.emit(mesh, half, world, lit);
      return;
    }
    if (lit.length > LAMP_SLOTS) {
      throw new Error(`A "${surface.tex}" surface around ${centreOf(surface.verts).map((v) => v.toFixed(1))} is lit by ${lit.length} lamps; the limit is ${LAMP_SLOTS}`);
    }
    const slots = new Array(LAMP_SLOTS).fill(-1);
    lit.sort((p, q) => q.strength - p.strength).forEach((entry, i) => {
      slots[i] = entry.index;
    });
    mesh.poly(surface.tex, surface.verts, surface.uvs, surface.tint, slots);
  }

  // How much of a surface a lamp lights: 0 if it is behind it, out of reach or hidden;
  // otherwise the share of test points it has a clear line to, and how strong it is there.
  sight(surface, lamp, world) {
    const { verts, n } = surface;
    const at = [lamp.x, lamp.y, lamp.z];
    const height = dot(sub(at, verts[0]), n);
    const reach = lamp.radius * LAMP_REACH;
    if (height <= SAMPLE_LIFT || height >= reach) return 0;
    const nearest = nearestOn(verts, n, at);
    const distance = Math.hypot(...sub(at, nearest));
    if (distance >= reach) return 0;

    // The nearest point, and points part-way from it to each corner and the middle, none
    // further from the lamp's foot than the lamp can light.
    const spread = Math.sqrt(reach * reach - height * height);
    const targets = [nearest];
    for (const v of [...verts, centreOf(verts)]) {
      const gap = Math.hypot(...sub(v, nearest));
      if (gap > 0.05) targets.push(along(nearest, v, Math.min(0.95, (0.9 * spread) / gap)));
    }
    let clear = 0;
    for (const t of targets) {
      world.trace(lamp.x, lamp.y, lamp.z, t[0] + n[0] * SAMPLE_LIFT, t[1] + n[1] * SAMPLE_LIFT, t[2] + n[2] * SAMPLE_LIFT, 0, 0, 0, this.ray);
      if (this.ray.startSolid) throw new Error(`The lamp at ${at} is inside a solid`);
      if (this.ray.fraction === 1) clear++;
    }
    if (clear === 0) return 0;
    return { share: clear / targets.length, strength: (1 - distance / lamp.radius) * Math.max(...lamp.color) };
  }

  drawFace(face, style, into) {
    const name = faceName(face.n);
    if (style.show && !style.show.includes(name)) return;
    if (style.hide && style.hide.includes(name)) return;
    let s = style;
    if (style.faces && name in style.faces) {
      if (style.faces[name] === null) return;
      s = { ...style, ...style.faces[name] };
    }
    if (!s.tex) throw new Error(`Style for face "${name}" has no texture`);

    const { u, v } = faceAxes(face.n);
    let uvs = face.verts.map((p) => [dot(p, u), dot(p, v)]);
    if (s.fit) {
      const us = uvs.map((c) => c[0]), vs = uvs.map((c) => c[1]);
      const u0 = Math.min(...us), v0 = Math.min(...vs);
      const du = Math.max(...us) - u0, dv = Math.max(...vs) - v0;
      uvs = uvs.map(([a, b]) => [(a - u0) / du, (b - v0) / dv]);
    } else if (s.tile) {
      uvs = uvs.map(([a, b]) => [a / s.tile, b / s.tile]);
    } else {
      throw new Error(`Style for face "${name}" needs tile or fit`);
    }
    const shade = shadeOf(face.n);
    into.push({ tex: s.tex, verts: face.verts, uvs, tint: rgbOf(s.tint ?? 1).map((c) => c * shade), n: face.n });
  }

  box(min, max, style) {
    return this.solid(boxPlanes(min, max), style);
  }

  trimBox(min, max, style) {
    this.trim(boxPlanes(min, max), style);
  }

  turnedBox(centre, half, y0, y1, yaw, style) {
    return this.solid(turnedBoxPlanes(centre, half, y0, y1, yaw), style);
  }

  gable(spec, style) {
    return this.solid(gablePlanes(spec), style);
  }

  pyramid(centre, half, y0, height, style) {
    return this.solid(pyramidPlanes(centre, half, y0, height), style);
  }
}
