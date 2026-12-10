// Hit-testing in plan: which element is under a point.
import { sub, dot, projectOnSegment, dist } from '../model/geom.js';
import { wallGeometry } from '../model/walls.js';
import { openingFrame } from '../model/openings.js';

export const HIT_PX = 6;

export function pointInPolygon(p, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function nearPolygon(p, pts, tol) {
  if (pointInPolygon(p, pts)) return true;
  for (let i = 0; i < pts.length; i++) if (projectOnSegment(p, pts[i], pts[(i + 1) % pts.length]).dist <= tol) return true;
  return false;
}

/** The four corners of an opening in plan. */
export function openingCorners(f) {
  const w = f.width / 2, d = f.depth / 2;
  return [[-w, -d], [w, -d], [w, d], [-w, d]].map(([s, o]) => ({
    x: f.centre.x + f.dir.x * s + f.normal.x * o,
    y: f.centre.y + f.dir.y * s + f.normal.y * o,
  }));
}

/** Walls under p: [{id, offset}] where offset is the distance along the wall. */
export function wallsAt(model, levelId, p, tol, geo = wallGeometry(model, levelId)) {
  const hits = [];
  for (const [id, g] of geo) {
    if (!nearPolygon(p, g.outline, tol)) continue;
    const s = dot(sub(p, g.axis.a), g.axis.dir);
    hits.push({ id, offset: Math.min(g.axis.length, Math.max(0, s)) });
  }
  return hits;
}

/** The element under p: doors and windows win over the walls they sit in. */
export function hitTest(model, levelId, p, tol) {
  const geo = wallGeometry(model, levelId);
  for (const o of model.elements.values()) {
    if ((o.category !== 'door' && o.category !== 'window') || !geo.has(o.hostId)) continue;
    if (nearPolygon(p, openingCorners(openingFrame(model, o.id, geo)), tol)) return o.id;
  }
  const walls = wallsAt(model, levelId, p, tol, geo);
  if (!walls.length) return null;
  // the wall whose axis is nearest
  const byAxis = walls.map((w) => ({ w, d: dist(p, projectOnSegment(p, geo.get(w.id).axis.a, geo.get(w.id).axis.b).point) }));
  byAxis.sort((a, b) => a.d - b.d);
  return byAxis[0].w.id;
}

/** Points that describe an element's footprint (for box select). */
export function footprint(model, levelId, id, geo = wallGeometry(model, levelId)) {
  const e = model.get(id);
  if (e.category === 'wall') return geo.get(id)?.outline ?? [];
  if (geo.has(e.hostId)) return openingCorners(openingFrame(model, id, geo));
  return [];
}
