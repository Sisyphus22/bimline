/**
 * Bimline: cast shadows in sections and elevations (Revit "Cast Shadows" / classic sciagraphy). The sun comes at 45°
 * from the upper left (or right) and at 45° into the view, so a point at depth d throws onto a surface at depth D a
 * shadow moved sideways and down by (D − d): eaves shade the wall under them, a deep window reveal shades the glass, a
 * column shades the wall behind it.
 *
 * Roofs cast from their real 3D undersides (t, d, z): each point moves by its OWN distance to the surface, and only the
 * part in front of it casts. That is exact for any roof shape, hips with unequal slopes and faces seen end-on included:
 * an eave throws an even band under it, with the corners filled by the hip ends.
 * Shadows are local relief: only things close in front of a surface shade it (deep space would need real lighting). In
 * sections nothing is cut-plane lit: the cut does not cast into the rooms.
 */
import { intersection, union, type MultiPolygon, type Vec2 } from '@hestia/geom';
import type { RoofShadowFace, SectionOpening, SectionOrigin, SectionResult } from '@hestia/engine';

export interface ShadowPiece {
  /** Visible region of a surface (t, z). */
  polygons: MultiPolygon;
  /** Depth (distance from the view plane); with `plane`, the nearest depth of the piece. */
  depth: number;
  /** Depth at (t, z) for a sloped face: c + a·t + b·z. */
  plane?: { c: number; a: number; b: number };
  /** Same id on a caster and a receiver = the same thing: it never shades itself. */
  id?: string;
  /** A receiving wall face at a slant to the view: depth at t is c + a·t. */
  face?: { c: number; a: number };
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

/** Receiver depth at t: its own face line for a slanted wall, else constant. */
const faceOf = (r: ShadowPiece): { c: number; a: number } => r.face ?? { c: r.depth, a: 0 };

/** Keeps the part of a ring where `k` ≥ 0 (k linear over the ring: a half-plane clip). */
function clipBy<P>(ring: readonly P[], k: (p: P) => number, mix: (p: P, q: P, u: number) => P): P[] {
  const out: P[] = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]!;
    const q = ring[(i + 1) % ring.length]!;
    const kp = k(p);
    const kq = k(q);
    if (kp >= 0) out.push(p);
    if ((kp > 0 && kq < 0) || (kp < 0 && kq > 0)) out.push(mix(p, q, kp / (kp - kq)));
  }
  return out;
}

/**
 * The sun ray from a point at (t, z, depth d) goes +sx·k along t, −k in z and +k in depth until it meets the receiving face
 * (depth c + a·t): k = (c + a·t − d) / (1 − a·sx). Only points between EPS and `reach` in front cast; each moves by its own k.
 */
function project<P>(ring: readonly P[], tz: (p: P) => Vec2, d: (p: P) => number, mix: (p: P, q: P, u: number) => P, face: { c: number; a: number }, sx: number, reach: number): Vec2[] | null {
  const den = 1 - face.a * sx;
  if (den < 0.1) return null; // sun grazing the face: no sensible shadow
  const k = (p: P): number => { const v = tz(p); return (face.c + face.a * v.x - d(p)) / den; };
  let kept = clipBy(ring, (p) => k(p) - EPS, mix);
  if (kept.length < 3) return null;
  kept = clipBy(kept, (p) => reach - k(p), mix);
  if (kept.length < 3) return null;
  const pts = kept.map((p) => { const v = tz(p); const kk = k(p); return { x: v.x + sx * kk, y: v.y - kk }; });
  return Math.abs(areaOf([[pts]])) > 1e-6 ? pts : null;
}

const mix2 = (p: Vec2, q: Vec2, u: number): Vec2 => ({ x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u });
type P3 = { t: number; d: number; z: number };
const mix3 = (p: P3, q: P3, u: number): P3 => ({ t: p.t + (q.t - p.t) * u, d: p.d + (q.d - p.d) * u, z: p.z + (q.z - p.z) * u });

/** The shadow of a caster (flat or sloped, in (t, z)) on a receiving face. */
function shadowOf(c: ShadowPiece, face: { c: number; a: number }, sx: number, reach: number): MultiPolygon {
  const out: MultiPolygon = [];
  for (const poly of c.polygons) {
    const rings: Vec2[][] = [];
    for (const [i, ring] of poly.entries()) {
      const r = project(ring, (p) => p, (p) => depthAt(c, p), mix2, face, sx, reach);
      if (!r) { if (i === 0) break; continue; }
      rings.push(r);
    }
    if (rings.length) out.push(rings);
  }
  return out;
}

/** Shadow of a roof underside (3D, in (t, d, z)) on a receiving face. */
const shadowOfFace = (f: RoofShadowFace, face: { c: number; a: number }, sx: number, reach: number): Vec2[] | null =>
  project(f.ring, (p) => ({ x: p.t, y: p.z }), (p) => p.d, mix3, face, sx, reach);

/**
 * Shadow regions on each receiving surface. `casters` are everything that can throw shadow; `receivers` the visible
 * surfaces; `roofFaces` roof undersides in 3D. `sun` = 'left' moves shadows to +t (right) and down.
 */
export function castShadows(casters: readonly ShadowPiece[], receivers: readonly ShadowPiece[], sun: 'left' | 'right' = 'left', reach = REACH_ELEVATION, roofFaces: readonly RoofShadowFace[] = []): MultiPolygon[] {
  const sx = sun === 'left' ? 1 : -1;
  const cs = casters.map((c) => ({ ...c, box: boxOf(c.polygons) })).filter((c) => c.box);
  const out: MultiPolygon[] = [];
  for (const r of receivers) {
    const rb = boxOf(r.polygons);
    if (!rb) continue;
    const face = faceOf(r);
    // Depth range of the receiver over its width.
    const dA = face.c + face.a * rb.x0;
    const dB = face.c + face.a * rb.x1;
    const rNear = Math.min(dA, dB);
    const rFar = Math.max(dA, dB);
    const moved: MultiPolygon[] = [];
    for (const c of cs) {
      if (r.id !== undefined && c.id === r.id) continue;
      if (rFar - c.depth <= EPS || rNear - c.depth > reach + 1e-9) continue;
      const b = c.box!;
      const far = rFar - c.depth;
      if (!overlaps({ x0: Math.min(b.x0, b.x0 + sx * far), x1: Math.max(b.x1, b.x1 + sx * far), y0: b.y0 - far, y1: b.y1 }, rb)) continue;
      const sh = shadowOf(c, face, sx, reach);
      if (sh.length) moved.push(sh);
    }
    for (const f of roofFaces) {
      const sh = shadowOfFace(f, face, sx, reach);
      if (!sh) continue;
      const fb = boxOf([[sh]]);
      if (fb && overlaps(fb, rb)) moved.push([[sh]]);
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
  // Roofs cast from their 3D undersides (elevations only: in a section the cut-away building is lit from the cut, and a
  // roof over the room would shade every back wall); their visible faces don't cast a second time.
  const roofFaces = !isSection ? (s.roofShadowFaces ?? []).filter((f) => !skip({ roofId: f.roofId })) : [];
  const casters: ShadowPiece[] = [
    ...beyond.filter((b) => b.roofId === undefined).map((b): ShadowPiece => ({ polygons: b.polygons, depth: b.depth, ...(b.depthPlane ? { plane: b.depthPlane } : b.faceDepth ? { plane: { ...b.faceDepth, b: 0 } } : {}) })),
    ...openings.map((o) => ({ polygons: o.polygons, depth: o.depth, id: `o:${o.openingId}` })),
  ];
  // Roof planes seen at a slant don't receive (their depth changes across them); walls, floors and openings do.
  // A window in a slanted wall takes the slant of that wall (the wall face whose depth over the window is the window's).
  const slanted = beyond.filter((b) => b.faceDepth && b.wallId !== undefined).map((b) => ({ f: b.faceDepth!, box: boxOf(b.polygons) }));
  const slantOf = (o: SectionOpening): { c: number; a: number; near: number } | undefined => {
    const ob = boxOf(o.polygons);
    if (!ob) return undefined;
    const tm = (ob.x0 + ob.x1) / 2;
    for (const w of slanted) {
      if (!w.box || tm < w.box.x0 || tm > w.box.x1) continue;
      const near = Math.min(w.f.c + w.f.a * ob.x0, w.f.c + w.f.a * ob.x1);
      if (Math.abs(near - o.depth) < 0.3) return { ...w.f, near };
    }
    return undefined;
  };
  const receivers: ShadowPiece[] = [
    ...beyond.filter((b) => b.roofId === undefined && !b.depthPlane).map((b) => ({ polygons: b.polygons, depth: b.depth, ...(b.faceDepth ? { face: b.faceDepth } : {}) })),
    // The glass and sashes of a window sit back from the wall face: the reveal (head and jamb) shades them.
    ...openings.map((o): ShadowPiece => {
      const depth = o.depth + recessOf(o);
      const face = slantOf(o);
      return { polygons: o.polygons, depth, id: `o:${o.openingId}`, ...(face ? { face: { c: face.c + depth - face.near, a: face.a } } : {}) };
    }),
  ];
  const shadows = castShadows(casters, receivers, sun, isSection ? REACH_SECTION : REACH_ELEVATION, roofFaces);
  cache.set(s, { key: k, shadows });
  return shadows;
}
