// Convex solids ("brushes"): a set of outward planes n·p <= d. The same planes produce
// the faces that are drawn and the volume that is collided with.

export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const normalize = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / l, a[1] / l, a[2] / l];
};

const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const INSIDE = 1e-9;

// In-plane axes for a face: u is the horizontal tangent, v runs up the face.
export function faceAxes(n) {
  const u = Math.abs(n[1]) > 0.999 ? [1, 0, 0] : normalize(cross([0, 1, 0], n));
  return { u, v: cross(n, u) };
}

function clipPolygon(poly, n, d) {
  const out = [];
  for (let k = 0; k < poly.length; k++) {
    const p = poly[k], q = poly[(k + 1) % poly.length];
    const dp = dot(p, n) - d, dq = dot(q, n) - d;
    if (dp <= INSIDE) out.push(p);
    if ((dp <= INSIDE) !== (dq <= INSIDE)) {
      const t = dp / (dp - dq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]);
    }
  }
  return out;
}

function polygonArea(poly) {
  let sx = 0, sy = 0, sz = 0;
  for (let k = 1; k < poly.length - 1; k++) {
    const a = [poly[k][0] - poly[0][0], poly[k][1] - poly[0][1], poly[k][2] - poly[0][2]];
    const b = [poly[k + 1][0] - poly[0][0], poly[k + 1][1] - poly[0][1], poly[k + 1][2] - poly[0][2]];
    const c = cross(a, b);
    sx += c[0];
    sy += c[1];
    sz += c[2];
  }
  return Math.hypot(sx, sy, sz) / 2;
}

// A huge quad on plane i, cut down by every other plane. Counter-clockwise seen from outside.
function facePolygon(planes, i) {
  const { n, d } = planes[i];
  const { u, v } = faceAxes(n);
  const R = 1e4;
  let poly = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, t]) => [
    n[0] * d + (u[0] * s + v[0] * t) * R,
    n[1] * d + (u[1] * s + v[1] * t) * R,
    n[2] * d + (u[2] * s + v[2] * t) * R,
  ]);
  for (let j = 0; j < planes.length && poly.length; j++) {
    if (j !== i) poly = clipPolygon(poly, planes[j].n, planes[j].d);
  }
  return poly.length >= 3 && polygonArea(poly) > 1e-6 ? poly : null;
}

export function createBrush(planes) {
  const faces = [];
  planes.forEach((plane, i) => {
    const verts = facePolygon(planes, i);
    if (verts) faces.push({ n: plane.n, verts });
  });
  if (faces.length < 4) throw new Error('Planes do not enclose a solid');

  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const face of faces) {
    for (const p of face.verts) {
      for (let a = 0; a < 3; a++) {
        min[a] = Math.min(min[a], p[a]);
        max[a] = Math.max(max[a], p[a]);
      }
    }
  }

  // An axis-aligned hull swept against slanted planes needs the brush's bounding planes
  // as well, or it catches on phantom corners past sloped and rotated edges.
  const clip = planes.map(({ n, d }) => ({ nx: n[0], ny: n[1], nz: n[2], d }));
  AXES.forEach((axis, k) => {
    if (planes.some((p) => dot(p.n, axis) > 0.9999)) return;
    const a = k >> 1;
    clip.push({ nx: axis[0], ny: axis[1], nz: axis[2], d: k % 2 === 0 ? max[a] : -min[a] });
  });

  return { faces, min, max, planes: clip };
}

export function boxPlanes(min, max) {
  for (let a = 0; a < 3; a++) {
    if (!(max[a] > min[a])) throw new Error(`Box has no extent on axis ${a}: ${min} .. ${max}`);
  }
  return [
    { n: [1, 0, 0], d: max[0] }, { n: [-1, 0, 0], d: -min[0] },
    { n: [0, 1, 0], d: max[1] }, { n: [0, -1, 0], d: -min[1] },
    { n: [0, 0, 1], d: max[2] }, { n: [0, 0, -1], d: -min[2] },
  ];
}

// Upright box turned about the vertical axis; yaw follows three.js (positive turns +X toward -Z).
export function turnedBoxPlanes([cx, cz], [hx, hz], y0, y1, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const ax = [c, 0, -s], az = [s, 0, c];
  const centre = [cx, 0, cz];
  return [
    { n: ax, d: dot(ax, centre) + hx }, { n: [-ax[0], 0, -ax[2]], d: -dot(ax, centre) + hx },
    { n: az, d: dot(az, centre) + hz }, { n: [-az[0], 0, -az[2]], d: -dot(az, centre) + hz },
    { n: [0, 1, 0], d: y1 }, { n: [0, -1, 0], d: -y0 },
  ];
}

// Gable roof on a rectangle: eaves at y0, ridge at `ridge` running along `axis`.
export function gablePlanes({ x0, x1, z0, z1, y0, ridge, axis }) {
  const rise = ridge - y0;
  const planes = [
    { n: [0, -1, 0], d: -y0 },
    { n: [1, 0, 0], d: x1 }, { n: [-1, 0, 0], d: -x0 },
    { n: [0, 0, 1], d: z1 }, { n: [0, 0, -1], d: -z0 },
  ];
  if (axis === 'x') {
    const run = (z1 - z0) / 2;
    const a = normalize([0, run, rise]), b = normalize([0, run, -rise]);
    planes.push({ n: a, d: dot(a, [0, y0, z1]) }, { n: b, d: dot(b, [0, y0, z0]) });
  } else if (axis === 'z') {
    const run = (x1 - x0) / 2;
    const a = normalize([rise, run, 0]), b = normalize([-rise, run, 0]);
    planes.push({ n: a, d: dot(a, [x1, y0, 0]) }, { n: b, d: dot(b, [x0, y0, 0]) });
  } else {
    throw new Error(`Gable axis must be "x" or "z", got "${axis}"`);
  }
  return planes;
}

export function pyramidPlanes([cx, cz], half, y0, height) {
  const planes = [{ n: [0, -1, 0], d: -y0 }];
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const n = normalize([sx * height, half, sz * height]);
    planes.push({ n, d: dot(n, [cx + sx * half, y0, cz + sz * half]) });
  }
  return planes;
}
