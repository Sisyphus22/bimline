// Snapping for drawing tools. Priority: wall endpoint → wall midpoint → wall face → ortho → 15° angle.
import { dist, sub, add, scale, dot, lerp, projectOnSegment } from '../model/geom.js';
import { wallGeometry } from '../model/walls.js';

export const SNAP_PX = 10; // snap distance on screen, in pixels
const ANGLE_STEP = Math.PI / 12; // 15°
const ANGLE_TOL = (3 * Math.PI) / 180; // within 3°

/**
 * Snaps world point p. Returns {kind: 'endpoint'|'midpoint'|'face'|'ortho'|'angle'|'none', point}.
 * from: the previous point of the tool (enables ortho and angle snaps).
 * exclude: wall ids to ignore (for example the ones being moved).
 */
export function snap(p, { model, levelId, from = null, pixelSize = 0.01, exclude = new Set() }) {
  const tol = SNAP_PX * pixelSize;
  const walls = model.byCategory('wall', levelId).filter((w) => w.levelId === levelId && !exclude.has(w.id));
  let best = null;
  const consider = (kind, point) => {
    const d = dist(p, point);
    if (d <= tol && (!best || d < best.d)) best = { kind, point: { x: point.x, y: point.y }, d };
  };
  const done = () => ({ kind: best.kind, point: best.point });

  for (const w of walls) { consider('endpoint', w.a); consider('endpoint', w.b); }
  if (best) return done();
  for (const w of walls) consider('midpoint', lerp(w.a, w.b, 0.5));
  if (best) return done();
  if (walls.length) {
    for (const [id, g] of wallGeometry(model, levelId)) {
      if (exclude.has(id)) continue;
      const o = g.outline;
      for (const [s, e] of [[o[0], o[1]], [o[2], o[3]]]) consider('face', projectOnSegment(p, s, e).point);
    }
    if (best) return done();
  }

  if (from) {
    const v = sub(p, from);
    if (Math.hypot(v.x, v.y) > 1e-9) {
      const ang = Math.atan2(v.y, v.x);
      const k = Math.round(ang / ANGLE_STEP);
      if (Math.abs(ang - k * ANGLE_STEP) <= ANGLE_TOL) {
        const steps = ((k % 24) + 24) % 24; // 24 steps of 15° in a full turn
        if (steps === 0 || steps === 12) return { kind: 'ortho', point: { x: p.x, y: from.y } };
        if (steps === 6 || steps === 18) return { kind: 'ortho', point: { x: from.x, y: p.y } };
        const dir = { x: Math.cos(k * ANGLE_STEP), y: Math.sin(k * ANGLE_STEP) };
        return { kind: 'angle', point: add(from, scale(dir, dot(v, dir))) };
      }
    }
  }
  return { kind: 'none', point: { x: p.x, y: p.y } };
}
