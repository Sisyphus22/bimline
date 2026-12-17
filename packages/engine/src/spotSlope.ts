/**
 * Spot Slope (Revit: Annotate ▸ Dimension ▸ Spot Slope) in plan views: which sloped face is under a point, and its slope.
 * Reads the same resolved geometry as the drawing: roof planes (`resolveAllRoofs`), sloped slabs (`Slab.slope`) and ramp
 * flights (`resolveRampOne`). Flat faces (flat slabs, ramp landings, floors) are not sloped and are ignored.
 */
import { dot, pointInRing, sub, type Vec2 } from '@hestia/geom';
import { levelElevation, slabsOnLevel, type Id, type Project, type Ramp, type Slab } from '@hestia/model';
import { planeHas } from './roofGeom.ts';
import { planeZ, resolveAllRoofs } from './roofs.ts';
import { resolveRampOne } from './ramps.ts';

export type SpotSlopeHostKind = 'roof' | 'slab' | 'ramp';

export interface SpotSlopeHit {
  hostId: Id;
  hostKind: SpotSlopeHostKind;
  /** Rise over run (0.25 = 25 %). */
  slope: number;
  /** Horizontal unit vector pointing DOWN the slope. */
  down: Vec2;
  /** Height of the face at the point (m, project z): picks the face on top when several overlap. */
  z: number;
}

/** Below this the face counts as flat (0.01 %). */
const FLAT = 1e-4;

const unit = (v: Vec2): Vec2 | null => {
  const l = Math.hypot(v.x, v.y);
  return l > 1e-9 ? { x: v.x / l, y: v.y / l } : null;
};

function roofHit(p: Project, roofId: Id, pt: Vec2): SpotSlopeHit | null {
  const rr = resolveAllRoofs(p).find((r) => r.roofId === roofId);
  if (!rr) return null;
  // Over a hip or valley line two planes touch: the steeper one is what the eye reads, so prefer it.
  let best: SpotSlopeHit | null = null;
  for (const pl of rr.planes) {
    if (!planeHas(pl.polygon, pt)) continue;
    const up = unit(pl.up);
    const slope = Math.abs(pl.percent) / 100;
    if (!up || slope < FLAT) continue;
    const down = pl.percent >= 0 ? { x: -up.x, y: -up.y } : up;
    if (!best || slope > best.slope) best = { hostId: roofId, hostKind: 'roof', slope, down, z: planeZ(pl, pt) };
  }
  return best;
}

function slabInside(s: Slab, pt: Vec2): boolean {
  return s.boundary.length >= 3 && pointInRing(pt, s.boundary) && !s.holes.some((h) => h.length >= 3 && pointInRing(pt, h));
}

function slabHit(p: Project, s: Slab, pt: Vec2): SpotSlopeHit | null {
  if (!s.slope) return null;
  const dir = unit(s.slope.dir);
  const slope = Math.abs(s.slope.percent) / 100;
  if (!dir || slope < FLAT) return null;
  // Top = level + offset + percent/100 × distance from the origin along `dir` (see `SlabSlope`): `dir` points uphill.
  const down = s.slope.percent >= 0 ? { x: -dir.x, y: -dir.y } : dir;
  const z = levelElevation(p, s.levelId) + s.heightOffset + (s.slope.percent / 100) * dot(sub(pt, s.slope.origin), dir);
  return { hostId: s.id, hostKind: 'slab', slope, down, z };
}

function rampHit(p: Project, r: Ramp, pt: Vec2): SpotSlopeHit | null {
  const rr = resolveRampOne(p, r);
  if (!rr) return null;
  for (const f of rr.flights) {
    if (f.polygon.length < 3 || !pointInRing(pt, f.polygon)) continue;
    const along = unit(sub(f.end, f.start));
    if (!along || f.length < 1e-6) continue;
    const rise = f.z1 - f.z0;
    const slope = Math.abs(rise) / f.length;
    if (slope < FLAT) continue;
    const down = rise >= 0 ? { x: -along.x, y: -along.y } : along;
    const t = Math.min(1, Math.max(0, dot(sub(pt, f.start), along) / f.length));
    return { hostId: r.id, hostKind: 'ramp', slope, down, z: f.z0 + rise * t };
  }
  return null;
}

/** Live slope of one host at a point (the annotation's `target`); null when the host is gone or flat there. */
export function spotSlopeOfHost(p: Project, hostId: Id, pt: Vec2): SpotSlopeHit | null {
  const el = p.elements[hostId];
  if (!el) return null;
  if (el.kind === 'roof') return roofHit(p, hostId, pt);
  if (el.kind === 'slab') return slabHit(p, el, pt);
  if (el.kind === 'ramp') return rampHit(p, el, pt);
  return null;
}

/**
 * The sloped face under `pt` in the plan of `levelId`: roofs, sloped slabs and ramps of that level; when there is none,
 * roofs of any level (a roof plan shows the roof of the level below). The highest face wins, as seen from above.
 * `preferId` (the element under the cursor) wins when it is sloped there.
 */
export function spotSlopeAt(p: Project, levelId: Id, pt: Vec2, preferId?: Id | null): SpotSlopeHit | null {
  if (preferId) {
    const hit = spotSlopeOfHost(p, preferId, pt);
    if (hit) return hit;
  }
  const top = (hits: Array<SpotSlopeHit | null>): SpotSlopeHit | null =>
    hits.reduce<SpotSlopeHit | null>((best, h) => (h && (!best || h.z > best.z + 1e-6) ? h : best), null);
  const roofsHere = Object.values(p.elements).flatMap((e) => (e.kind === 'roof' && e.levelId === levelId ? [roofHit(p, e.id, pt)] : []));
  const slabs = slabsOnLevel(p, levelId).flatMap((s) => (slabInside(s, pt) ? [slabHit(p, s, pt)] : []));
  const ramps = Object.values(p.elements).flatMap((e) => (e.kind === 'ramp' && e.levelId === levelId ? [rampHit(p, e, pt)] : []));
  const here = top([...roofsHere, ...slabs, ...ramps]);
  if (here) return here;
  return top(Object.values(p.elements).flatMap((e) => (e.kind === 'roof' && e.levelId !== levelId ? [roofHit(p, e.id, pt)] : [])));
}
