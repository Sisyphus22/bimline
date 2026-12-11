/**
 * Bimline: cast shadows in sections and elevations (Revit "Cast Shadows" / classic sciagraphy). The sun comes at 45°
 * from the upper left (or right) and at 45° into the view, so a part at depth d throws onto a surface at depth D a
 * copy of itself moved sideways and down by (D − d): eaves shade the wall under them, a deep window reveal shades the
 * glass, a column shades the wall behind it. Works on what the section engine already resolved (visible parts with
 * their depth), so it costs a few polygon operations per surface and is cached per section result.
 */
import { intersection, union, type MultiPolygon, type Vec2 } from '@hestia/geom';
import type { SectionOpening, SectionOrigin, SectionResult } from '@hestia/engine';

export interface ShadowPiece {
  /** Visible region of a surface (t, z). */
  polygons: MultiPolygon;
  depth: number;
  /** Same id on a caster and a receiver = the same thing: it never shades itself. */
  id?: string;
}

/** Nothing further than this throws a shadow onto a surface (m). Keeps the work bounded on big models. */
const MAX_REACH = 8;
const EPS = 0.015;

interface Box { x0: number; y0: number; x1: number; y1: number }
const boxOf = (m: MultiPolygon): Box | null => {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (const poly of m) for (const ring of poly) for (const p of ring) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
  return Number.isFinite(x0) ? { x0, y0, x1, y1 } : null;
};
const overlaps = (a: Box, b: Box): boolean => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const move = (m: MultiPolygon, dx: number, dy: number): MultiPolygon => m.map((poly) => poly.map((ring) => ring.map((p): Vec2 => ({ x: p.x + dx, y: p.y + dy }))));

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

/**
 * Shadow regions on each receiving surface. `casters` are everything that can throw shadow (including the cut, at
 * depth 0); `receivers` the visible surfaces behind the plane. `sun` = 'left' moves shadows to +t (right) and down.
 */
export function castShadows(casters: readonly ShadowPiece[], receivers: readonly ShadowPiece[], sun: 'left' | 'right' = 'left'): MultiPolygon[] {
  const sx = sun === 'left' ? 1 : -1;
  const cs = casters.map((c) => ({ ...c, box: boxOf(c.polygons) })).filter((c) => c.box);
  const out: MultiPolygon[] = [];
  for (const r of receivers) {
    const rb = boxOf(r.polygons);
    if (!rb) continue;
    const moved: MultiPolygon[] = [];
    for (const c of cs) {
      if (r.id !== undefined && c.id === r.id) continue;
      const d = r.depth - c.depth;
      if (d <= EPS || d > MAX_REACH) continue;
      const b = c.box!;
      if (!overlaps({ x0: b.x0 + sx * d, x1: b.x1 + sx * d, y0: b.y0 - d, y1: b.y1 - d }, rb)) continue;
      moved.push(move(c.polygons, sx * d, -d));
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
  const beyond = s.beyond.filter((b) => !b.passive && !skip(b));
  const openings = s.openings.filter((o) => !skip(o));
  const casters: ShadowPiece[] = [
    ...s.cut.filter((c) => !c.sources.length || !c.sources.every(skip)).map((c) => ({ polygons: c.polygons, depth: 0 })),
    ...beyond.map((b) => ({ polygons: b.polygons, depth: b.depth })),
    ...openings.map((o) => ({ polygons: o.polygons, depth: o.depth, id: `o:${o.openingId}` })),
  ];
  const receivers: ShadowPiece[] = [
    ...beyond.map((b) => ({ polygons: b.polygons, depth: b.depth })),
    // The glass and sashes of a window sit back from the wall face: the reveal (head and jamb) shades them.
    ...openings.map((o) => ({ polygons: o.polygons, depth: o.depth + recessOf(o), id: `o:${o.openingId}` })),
  ];
  const shadows = castShadows(casters, receivers, sun);
  cache.set(s, { key: k, shadows });
  return shadows;
}
