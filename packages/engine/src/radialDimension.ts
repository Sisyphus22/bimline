import { add, arcFromSagitta, dist, mul, sub, type Arc, type Vec2 } from '@hestia/geom';
import {
  curveMeasureOf,
  detailLineSag,
  planAnnotationsOf,
  wallsOfPlan,
  type AngularDimension,
  type CurveDimensionMeasure,
  type DetailLine,
  type Dimension,
  type Id,
  type Project,
} from '@hestia/model';
import { frameOfWall } from './resolveFrames.ts';

/**
 * Curves that radius, diameter and arc length dimensions measure (Revit: Annotate ▸ Radial / Diameter / Arc Length).
 * A curve is one circle arc of the plan: the two faces or the centre line of a curved wall, or an arc detail line. The
 * dimension keeps the curve's key, so it follows the wall or line when it is moved, stretched or re-curved.
 */
export interface CurveRef {
  /** `${wallId}:face:hi` | `${wallId}:face:lo` | `${wallId}:centro` | `${lineId}:detalhe`. */
  key: string;
  ownerId: Id;
  kind: 'wallFace' | 'wallCenter' | 'detailLine';
  center: Vec2;
  radius: number;
  /** Angle (radians) of the start point, seen from the centre, and the signed sweep to the end point. */
  a0: number;
  sweep: number;
}

const WALL_CURVE = /^(.+):(face:hi|face:lo|centro)$/;
const DETAIL_CURVE = /^(.+):detalhe$/;

/** Arc at depth `s` from the wall's location line (faces and centre are concentric with it). */
function wallCurve(arc: Arc, s: number, key: string, ownerId: Id, kind: CurveRef['kind']): CurveRef | null {
  const radius = arc.radius + arc.k * s;
  if (!(radius > 1e-6)) return null;
  return { key, ownerId, kind, center: arc.center, radius, a0: arc.a0, sweep: arc.sweep };
}

function detailCurve(l: DetailLine): CurveRef | null {
  const sag = detailLineSag(l);
  const arc = sag === 0 ? null : arcFromSagitta(l.a, l.b, sag);
  if (!arc) return null;
  return { key: `${l.id}:detalhe`, ownerId: l.id, kind: 'detailLine', center: arc.center, radius: arc.radius, a0: arc.a0, sweep: arc.sweep };
}

/** Detail lines of the level: the level's own and those of its extra plan views (each view may own its annotations). */
function detailLinesOfLevel(p: Project, levelId: Id): DetailLine[] {
  const own = p.levels.find((l) => l.id === levelId)?.detailLines ?? [];
  const views = (p.planViews ?? []).filter((v) => v.levelId === levelId).flatMap((v) => planAnnotationsOf(v).detailLines ?? []);
  return [...own, ...views];
}

/** The curves of a curved wall: exterior face, interior face and centre line. */
function curvesOfWall(p: Project, wallId: Id): CurveRef[] {
  const f = frameOfWall(p, wallId);
  if (!f?.arc) return [];
  return [
    wallCurve(f.arc, f.sHi, `${wallId}:face:hi`, wallId, 'wallFace'),
    wallCurve(f.arc, f.sLo, `${wallId}:face:lo`, wallId, 'wallFace'),
    wallCurve(f.arc, f.sMid, `${wallId}:centro`, wallId, 'wallCenter'),
  ].filter((c): c is CurveRef => c !== null);
}

/** Every curve of the level that a curve dimension can measure. `can(id)` filters hidden elements. */
export function curveRefsOfLevel(p: Project, levelId: Id, can: (id: Id) => boolean = () => true): CurveRef[] {
  const out: CurveRef[] = [];
  for (const w of wallsOfPlan(p, levelId)) if (w.sag && can(w.id)) out.push(...curvesOfWall(p, w.id));
  for (const l of detailLinesOfLevel(p, levelId)) {
    if (!can(l.id)) continue;
    const c = detailCurve(l);
    if (c) out.push(c);
  }
  return out;
}

/** The curve named by `key`, as it is now; null when the wall/line is gone or no longer curved. */
export function curveRefOf(p: Project, levelId: Id, key: string): CurveRef | null {
  const w = WALL_CURVE.exec(key);
  if (w && p.elements[w[1]!]) return curvesOfWall(p, w[1]!).find((c) => c.key === key) ?? null;
  const d = DETAIL_CURVE.exec(key);
  if (d) {
    const l = detailLinesOfLevel(p, levelId).find((x) => x.id === d[1]);
    return l ? detailCurve(l) : null;
  }
  return null;
}

const dirAt = (angle: number): Vec2 => ({ x: Math.cos(angle), y: Math.sin(angle) });

/** Is the direction of `at` (from the centre) inside the curve's swept angle (with a small tolerance in radians)? */
export function withinSweep(c: Pick<CurveRef, 'center' | 'a0' | 'sweep'>, at: Vec2, tol = 1e-6): boolean {
  const th = Math.atan2(at.y - c.center.y, at.x - c.center.x);
  const s = c.sweep < 0 ? -1 : 1;
  let d = (th - c.a0) * s;
  d = ((d % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (d > Math.PI * 2 - tol) d -= Math.PI * 2;
  return d >= -tol && d <= Math.abs(c.sweep) + tol;
}

/** Distance from `at` to the curve (to the arc itself, or to its nearer end when `at` is outside the swept angle). */
export function distanceToCurve(c: CurveRef, at: Vec2): number {
  if (withinSweep(c, at)) return Math.abs(dist(at, c.center) - c.radius);
  const e0 = add(c.center, mul(dirAt(c.a0), c.radius));
  const e1 = add(c.center, mul(dirAt(c.a0 + c.sweep), c.radius));
  return Math.min(dist(at, e0), dist(at, e1));
}

/** Curves within `tol` of `at`, nearest first. */
export function curvesAt(p: Project, levelId: Id, at: Vec2, tol: number, can?: (id: Id) => boolean): CurveRef[] {
  return curveRefsOfLevel(p, levelId, can)
    .map((c) => ({ c, d: distanceToCurve(c, at) }))
    .filter((x) => x.d <= tol)
    .sort((a, b) => a.d - b.d)
    .map((x) => x.c);
}

/** Smallest distance kept between the curve and an arc length dimension line (m). */
const MIN_ARC_OFFSET = 0.05;

/** Radial extension lines of an arc length dimension: from just off the curve ends to just past the dimension arc. */
function arcLengthLinks(center: Vec2, from: Vec2, to: Vec2, curveRadius: number, radius: number): Array<[Vec2, Vec2]> {
  const out = radius >= curveRadius ? 1 : -1;
  const gap = Math.min(0.03, Math.abs(radius - curveRadius) / 3);
  const over = 0.08;
  const r0 = curveRadius + out * gap;
  const r1 = radius + out * over;
  return [from, to].map((u) => [add(center, mul(u, r0)), add(center, mul(u, r1))] as [Vec2, Vec2]);
}

/**
 * Data of a curve dimension for `curve`, with the leader direction (radius/diameter) or the dimension arc radius (arc
 * length) taken from the point `cursor`.
 */
export function curveDimensionData(curve: CurveRef, measure: CurveDimensionMeasure, cursor: Vec2): AngularDimension {
  const v = sub(cursor, curve.center);
  const l = Math.hypot(v.x, v.y);
  if (measure !== 'arcLength') {
    const u = l > 1e-9 ? { x: v.x / l, y: v.y / l } : dirAt(curve.a0 + curve.sweep / 2);
    return { refA: curve.key, refB: curve.key, center: curve.center, from: u, to: u, radius: curve.radius, side: 'minor', value: 0, measure, curveRadius: curve.radius };
  }
  return arcLengthData(curve, Math.max(MIN_ARC_OFFSET, l));
}

/** Arc length dimension of `curve` drawn on a concentric arc of radius `radius`. */
export function arcLengthData(curve: CurveRef, radius: number): AngularDimension {
  // The dimension arc always runs counter-clockwise from `from` to `to` (the drawing takes the short way between them).
  const start = curve.sweep >= 0 ? curve.a0 : curve.a0 + curve.sweep;
  const from = dirAt(start);
  const to = dirAt(start + Math.abs(curve.sweep));
  const r = Math.max(MIN_ARC_OFFSET, radius);
  return {
    refA: curve.key,
    refB: curve.key,
    center: curve.center,
    from,
    to,
    radius: r,
    side: 'minor',
    value: Math.min(Math.PI, Math.abs(curve.sweep)),
    measure: 'arcLength',
    curveRadius: curve.radius,
    links: arcLengthLinks(curve.center, from, to, curve.radius, r),
  };
}

/**
 * Re-measures a curve dimension from its curve, as it is now: radius/diameter keep the leader direction, arc length keeps
 * the distance between the curve and the dimension arc. A curve that is gone keeps the recorded geometry.
 */
export function resolveCurveDimension(p: Project, levelId: Id, d: Dimension): Dimension {
  const a = d.angular;
  const measure = a ? curveMeasureOf(a) : null;
  if (!a || !measure) return d;
  const curve = curveRefOf(p, levelId, a.refA);
  if (!curve) return d;
  let next: AngularDimension;
  if (measure === 'arcLength') {
    const keep = a.radius - (a.curveRadius ?? a.radius);
    next = arcLengthData(curve, curve.radius + keep);
  } else {
    next = curveDimensionData(curve, measure, add(curve.center, a.to));
  }
  const angular: AngularDimension = { ...a, ...next };
  const tip = measure === 'arcLength' ? add(curve.center, mul(angular.to, angular.radius)) : add(curve.center, mul(angular.to, curve.radius));
  return { ...d, a: curve.center, b: tip, angular };
}
