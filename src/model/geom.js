// 2D vector helpers. Points and vectors are {x, y} in metres.

export const vec = (x, y) => ({ x, y });
export const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a, s) => ({ x: a.x * s, y: a.y * s });
export const dot = (a, b) => a.x * b.x + a.y * b.y;
export const cross = (a, b) => a.x * b.y - a.y * b.x;
export const len = (a) => Math.hypot(a.x, a.y);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

export function norm(a) {
  const l = len(a);
  return l === 0 ? { x: 0, y: 0 } : { x: a.x / l, y: a.y / l };
}

/** Left normal: the vector rotated +90°. */
export const perp = (v) => ({ x: -v.y, y: v.x });

/** Intersection of line p + s·d with line q + t·e, or null when (nearly) parallel. */
export function lineIntersect(p, d, q, e) {
  const den = cross(d, e);
  if (Math.abs(den) < 1e-12 * (len(d) * len(e) || 1)) return null;
  const s = cross(sub(q, p), e) / den;
  return { x: p.x + d.x * s, y: p.y + d.y * s };
}

/** Closest point to p on segment a–b: its parameter t (0..1), the point, and the distance. */
export function projectOnSegment(p, a, b) {
  const ab = sub(b, a);
  const l2 = dot(ab, ab);
  let t = l2 === 0 ? 0 : dot(sub(p, a), ab) / l2;
  t = Math.max(0, Math.min(1, t));
  const point = { x: a.x + ab.x * t, y: a.y + ab.y * t };
  return { t, point, dist: dist(p, point) };
}

/** Absolute area of a simple polygon. */
export function polygonArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s) / 2;
}

/** Signed area: positive when counter-clockwise. */
export function signedArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    s += a.x * b.y - b.x * a.y;
  }
  return s / 2;
}

export const near = (a, b, tol = 0.001) => dist(a, b) <= tol;
