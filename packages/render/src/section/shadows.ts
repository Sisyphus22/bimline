/**
 * Bimline: cast shadows in sections and elevations (Revit "Cast Shadows" / classic sciagraphy). The sun comes at 45°
 * from the upper left (or right) and at 45° into the view, so a point at depth d throws onto a surface at depth D a
 * shadow moved sideways and down by (D − d): eaves shade the wall under them, a deep window reveal shades the glass, a
 * column shades the wall behind it.
 *
 * Sloped faces (roof planes) have a depth that changes across them, so each corner moves by its OWN distance, and only
 * the part in front of the receiving surface casts: a hip end throws the shadow of its eave, not of the whole roof.
 * Shadows are local relief: only things close in front of a surface shade it (deep space would need real lighting). In
 * sections nothing is cut-plane lit: the cut does not cast into the rooms.
 */
import { intersection, union, type MultiPolygon, type Vec2 } from '@hestia/geom';
import type { SectionOpening, SectionOrigin, SectionResult } from '@hestia/engine';

export interface ShadowPiece {
  /** Visible region of a surface (t, z). */
  polygons: MultiPolygon;
  /** Depth (distance from the view plane); with `plane`, the nearest depth of the piece. */
  depth: number;
  /** Depth at (t, z) for a sloped face: c + a·t + b·z. */
  plane?: { c: number; a: number; b: number };
  /** Same id on a caster and a receiver = the same thing: it never shades itself. */
  id?: string;
}

/** Nothing further in front than this throws a shadow onto a surface (m). */
export const REACH_ELEVATION = 2.0;
export const REACH_SECTION = 1.0;
const EPS = 0.015;

interface Box { x0: number; y0: number; x1: number; y1: number }
const boxOf = (m: MultiPolygon): Box | null => {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const poly of m) for (const ring of poly) for (const p of ring) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
  return Number.isFinite(x0) ? { x0, y0, x1, y1 } : null;
};
const overlaps = (a: Box, b: Box): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** Area of a multipolygon (outer minus holes, by the shoelace formula). */
export function areaOf(m: MultiPolygon): number {
  let a = 0;
  for (const poly of m) poly.forEach((ring, i) => {
    let s = 0;
    for (let k = 0; k < ring.length; k++) { const p = ring[k]!; const q = ring[(k + 1) % ring.length]!; s += p.x * q.y - q.x * p.y; }
    a += (i === 0 ? 1 : -1) * Math.abs(s / 2);
  });
  return a;
}

const depthAt = (c: ShadowPiece, p: Vec2): number => (c.plane ? c.plane.c + c.plane.a * p.x + c.plane.b * p.y : c.depth);

/** Keeps the part of a ring whose depth is at most `limit` (half-plane clip, since depth is linear in t and z). */
function clipRing(ring: readonly Vec2[], c: ShadowPiece, limit: number): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]!;
    const q = ring[(i + 1) % ring.length]!;
    const dp = depthAt(c, p) - limit;
    const dq = depthAt(c, q) - limit;
    if (dp <= 0) out.push(p);
    if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
      const t = dp / (dp - dq);
      out.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
    }
  }
  return out;
}

/** The shadow of a caster on a surface at depth D: each point moves by its own distance to that surface. */
function shadowOf(c: ShadowPiece, D: number, sx: number, reach: number): MultiPolygon {
  const out: MultiPolygon = [];
  for (const poly of c.polygons) {
    const rings: Vec2[][] = [];
    for (const [i, ring] of poly.entries()) {
      // Holes of a sloped face are dropped (rare, and a hole only lets light through).
      if (i > 0 && c.plane) continue;
      const kept = c.plane ? clipRing(ring, c, D - EPS) : ring;
      if (kept.length < 3) { if (i === 0) break; continue; }
      rings.push(kept.map((p) => {
        const d = Math.min(reach, D - depthAt(c, p));
        return { x: p.x + sx * d, y: p.y - d };
      }));
    }
    if (rings.length) out.push(rings);
  }
  return out;
}

/**
 * Shadow regions on each receiving surface. `casters` are everything that can throw shadow; `receivers` the visible
 * surfaces. `sun` = 'left' moves shadows to +t (right) and down.
 */
export function castShadows(casters: readonly ShadowPiece[], receivers: readonly ShadowPiece[], sun: 'left' | 'right' = 'left', reach = REACH_ELEVATION): MultiPolygon[] {
  const sx = sun === 'left' ? 1 : -1;
  const cs = casters.map((c) => ({ ...c, box: boxOf(c.polygons) })).filter((c) => c.box);
  const out: MultiPolygon[] = [];
  for (const r of receivers) {
    const rb = boxOf(r.polygons);
    if (!rb) continue;
    const moved: MultiPolygon[] = [];
    for (const c of cs) {
      if (r.id !== undefined && c.id === r.id) continue;
      const near = r.depth - c.depth;
      if (near <= EPS || near > reach + 1e-9) continue;
      const b = c.box!;
      if (!overlaps({ x0: Math.min(b.x0, b.x0 + sx * near), x1: Math.max(b.x1, b.x1 + sx * near), y0: b.y0 - near, y1: b.y1 }, rb)) continue;
      const sh = shadowOf(c, r.depth, sx, reach);
      if (sh.length) moved.push(sh);
    }
    if (!moved.length) continue;
    try {
      const shade = intersection(r.polygons, moved.length === 1 ? moved[0]! : union(...moved));
      if (shade.length && areaOf(shade) > 1e-5) out.push(shade);
    } catch { /* degenerate polygon: no shadow on this surface */ }
  }
  return out;
}

/** How far the glass of a window is set back from the wall face the view looks at (m); 0 without a model. */
export function recessOf(o: SectionOpening): number {
  const m = o.model;
  if (!m || !m.parts?.length) return 0;
  const half = m.thickness / 2;
  let best = Infinity;
  for (const p of m.parts) {
    if (p.material !== 'glass' && p.role !== 'leaf') continue;
    const d = o.viewSide < 0 ? p.box.s0 + half : half - p.box.s1;
    if (d >= 0 && d < best) best = d;
  }
  return Number.isFinite(best) ? Math.min(best, m.thickness) : 0;
}

const cache = new WeakMap<SectionResult, { key: string; shadows: MultiPolygon[] }>();

/** Shadows of a whole section/elevation result, cached by result, sun side and hidden set. */
export function sectionShadows(s: SectionResult, sun: 'left' | 'right', skip: (o: SectionOrigin) => boolean, key: string): MultiPolygon[] {
  const hit = cache.get(s);
  const k = `${sun}|${key}`;
  if (hit && hit.key === k) return hit.shadows;
  const isSection = s.cut.length > 0;
  const beyond = s.beyond.filter((b) => !b.passive && !skip(b));
  const openings = s.openings.filter((o) => !skip(o));
  // The cut plane is not a light source's obstacle (the front of the building is cut away), so the cut never casts.
  const casters: ShadowPiece[] = [
    ...beyond.map((b): ShadowPiece => ({ polygons: b.polygons, depth: b.depth, ...(b.depthPlane ? { plane: b.depthPlane } : {}) })),
    ...openings.map((o) => ({ polygons: o.polygons, depth: o.depth, id: `o:${o.openingId}` })),
  ];
  // Roof planes seen at a slant don't receive (their depth changes across them); walls, floors and openings do.
  const receivers: ShadowPiece[] = [
    ...beyond.filter((b) => b.roofId === undefined && !b.depthPlane).map((b) => ({ polygons: b.polygons, depth: b.depth })),
    // The glass and sashes of a window sit back from the wall face: the reveal (head and jamb) shades them.
    ...openings.map((o) => ({ polygons: o.polygons, depth: o.depth + recessOf(o), id: `o:${o.openingId}` })),
  ];
  const shadows = castShadows(casters, receivers, sun, isSection ? REACH_SECTION : REACH_ELEVATION);
  cache.set(s, { key: k, shadows });
  return shadows;
}
