import { MeshBuilder } from './meshbuilder.js';
import { createBrush, boxPlanes, turnedBoxPlanes, gablePlanes, pyramidPlanes, faceAxes, dot } from './brush.js';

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
function shadeOf(n) {
  const wall = 0.8 + 0.12 * Math.abs(n[0]) + (n[2] < 0 ? 0.08 * -n[2] : 0);
  return n[1] >= 0 ? wall + (1 - wall) * n[1] : wall + (0.5 - wall) * -n[1];
}

// Every solid added here is both drawn and collided with, from the same planes.
// A style is { tex, tile | fit, tint, show, hide, faces }:
//   tile  repeat the texture every `tile` metres, anchored to the world
//   fit   stretch the texture once across the face
//   show  draw only these faces;  hide  draw all but these
//   faces per-face overrides by name; null leaves that face undrawn
// A null style makes a solid that is collided with but never drawn.
export class LevelBuilder {
  constructor() {
    this.mesh = new MeshBuilder();
    this.brushes = [];
  }

  solid(planes, style) {
    const brush = createBrush(planes);
    this.brushes.push(brush);
    if (style) for (const face of brush.faces) this.drawFace(face, style);
    return brush;
  }

  // Drawn but never collided with. Only for trim too fine to stand on or grab, which
  // would otherwise snag a player moving past it.
  trim(planes, style) {
    for (const face of createBrush(planes).faces) this.drawFace(face, style);
  }

  drawFace(face, style) {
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
    this.mesh.poly(s.tex, face.verts, uvs, rgbOf(s.tint ?? 1).map((c) => c * shade));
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
