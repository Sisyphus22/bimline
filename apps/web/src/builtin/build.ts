/**
 * Geometry for Bimline's built-in model tools (Systems, Structure, Steel and Concrete tabs): ducts, pipes, trays,
 * conduits, wires, terminals and equipment, trusses, braces, plates, bolts, welds and area rebar. Every result is a
 * generic model element (a real 3D mesh with a plan outline and an IFC class), so it shows in plan, 3D, sections,
 * schedules and IFC export. Pure functions: no React, no editor, so they can be tested on their own.
 */
import type { Vec2 } from '@hestia/geom';
import { Mesh, type GenericPayload } from '../structure/detailing.ts';

export type V3 = [number, number, number];

/** Values the options bar edits. Sizes in millimetres, heights in metres above the level. */
export interface BuiltinValues {
  /** Width (rectangular run, box) in mm. */
  w: number;
  /** Height (rectangular run, box, truss depth) in mm. */
  h: number;
  /** Depth of a box (front to back) in mm; diameter of a round run in mm. */
  d: number;
  /** Height of the centre of a run, or of the base of a box, above the level (m). */
  z: number;
  /** Number of parallel runs. */
  count: number;
  /** Spacing between parallel runs, bars or beams (mm). */
  spacing: number;
}

export interface BuiltinLook {
  name: string;
  color: string;
  opacity?: number;
  /** IFC class written on export (IFCDUCTSEGMENT...). */
  ifc: string;
  predefined?: string;
  /** Pset values written on the element (System, Category...). */
  props?: Array<{ name: string; value: string | number }>;
}

const mm = (v: number): number => v / 1000;

function payload(look: BuiltinLook, levelId: string, mesh: Mesh, outline: Vec2[], extra: Array<{ name: string; value: string | number }> = []): GenericPayload {
  return {
    levelId,
    name: look.name,
    sourceClass: look.ifc,
    color: look.color,
    mesh: { positions: mesh.positions, indices: mesh.indices },
    outline,
    ifcProperties: [
      { name: 'Created by', value: 'Bimline', pset: 'Bimline' },
      ...(look.predefined ? [{ name: 'PredefinedType', value: look.predefined, pset: 'Bimline' }] : []),
      ...[...(look.props ?? []), ...extra].map((p) => ({ ...p, pset: 'Bimline' })),
    ],
    ...(look.opacity !== undefined && look.opacity < 1 ? { opacity: look.opacity } : {}),
  } as GenericPayload;
}

const sub2 = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
const len2 = (v: Vec2): number => Math.hypot(v.x, v.y);

/** Unit normal to the left of a→b in plan. */
function leftNormal(a: Vec2, b: Vec2): Vec2 {
  const d = sub2(b, a);
  const l = len2(d) || 1;
  return { x: -d.y / l, y: d.x / l };
}

/** Plan rectangle (4 corners, anticlockwise) of a band of width `w` along a→b. */
export function band(a: Vec2, b: Vec2, w: number): Vec2[] {
  const n = leftNormal(a, b);
  const h = w / 2;
  return [
    { x: a.x - n.x * h, y: a.y - n.y * h },
    { x: b.x - n.x * h, y: b.y - n.y * h },
    { x: b.x + n.x * h, y: b.y + n.y * h },
    { x: a.x + n.x * h, y: a.y + n.y * h },
  ];
}

/** Offsets a polyline sideways by `off` (corners joined by intersecting the offset segments). */
export function offsetPath(path: readonly Vec2[], off: number): Vec2[] {
  if (Math.abs(off) < 1e-9 || path.length < 2) return path.map((p) => ({ ...p }));
  const segs = path.slice(1).map((b, i) => {
    const a = path[i]!;
    const n = leftNormal(a, b);
    return { a: { x: a.x + n.x * off, y: a.y + n.y * off }, b: { x: b.x + n.x * off, y: b.y + n.y * off } };
  });
  const out: Vec2[] = [segs[0]!.a];
  for (let i = 1; i < segs.length; i++) {
    const s0 = segs[i - 1]!;
    const s1 = segs[i]!;
    const d0 = sub2(s0.b, s0.a);
    const d1 = sub2(s1.b, s1.a);
    const den = d0.x * d1.y - d0.y * d1.x;
    if (Math.abs(den) < 1e-9) { out.push(s0.b); continue; }
    const t = ((s1.a.x - s0.a.x) * d1.y - (s1.a.y - s0.a.y) * d1.x) / den;
    out.push({ x: s0.a.x + d0.x * t, y: s0.a.y + d0.y * t });
  }
  out.push(segs[segs.length - 1]!.b);
  return out;
}

/** Convex hull in plan (for the outline of a run with several segments). */
export function hull(pts: readonly Vec2[]): Vec2[] {
  const p = [...pts].sort((a, b) => a.x - b.x || a.y - b.y);
  if (p.length < 3) return p;
  const cross = (o: Vec2, a: Vec2, b: Vec2): number => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lo: Vec2[] = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2]!, lo[lo.length - 1]!, q) <= 0) lo.pop(); lo.push(q); }
  const up: Vec2[] = [];
  for (const q of [...p].reverse()) { while (up.length >= 2 && cross(up[up.length - 2]!, up[up.length - 1]!, q) <= 0) up.pop(); up.push(q); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

/**
 * A run (duct, pipe, tray, conduit, wire) along a plan polyline: one generic per parallel copy, with a joint at each
 * corner. `profile` rect uses w × h; round uses d. Height of the centre = level + z.
 */
export function runGenerics(look: BuiltinLook, profile: 'rect' | 'round', v: BuiltinValues, path: readonly Vec2[], levelId: string, levelZ: number): GenericPayload[] {
  const clean = path.filter((p, i) => i === 0 || len2(sub2(p, path[i - 1]!)) > 1e-4);
  if (clean.length < 2) return [];
  const width = profile === 'rect' ? mm(v.w) : mm(v.d);
  const height = profile === 'rect' ? mm(v.h) : mm(v.d);
  const zc = levelZ + v.z;
  const n = Math.max(1, Math.min(12, Math.round(v.count)));
  const out: GenericPayload[] = [];
  let total = 0;
  for (let i = 1; i < clean.length; i++) total += len2(sub2(clean[i]!, clean[i - 1]!));
  for (let k = 0; k < n; k++) {
    const off = (k - (n - 1) / 2) * mm(v.spacing);
    const pts = offsetPath(clean, off);
    const m = new Mesh();
    const plan: Vec2[] = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1]!;
      const b = pts[i]!;
      const quad = band(a, b, width);
      plan.push(...quad);
      if (profile === 'rect') m.prism(quad.map((q) => [q.x, q.y] as [number, number]), zc - height / 2, zc + height / 2);
      else m.cylinder([a.x, a.y, zc], [b.x, b.y, zc], width / 2, 12);
    }
    // Joints (elbows) at the inner corners so the run reads as one piece.
    for (let i = 1; i < pts.length - 1; i++) {
      const c = pts[i]!;
      const r = width / 2;
      const sq: Array<[number, number]> = [[c.x - r, c.y - r], [c.x + r, c.y - r], [c.x + r, c.y + r], [c.x - r, c.y + r]];
      if (profile === 'rect') m.prism(sq, zc - height / 2, zc + height / 2);
      else m.cylinder([c.x, c.y, zc - r], [c.x, c.y, zc + r], r, 12);
    }
    const size = profile === 'rect' ? `${Math.round(v.w)}x${Math.round(v.h)}` : `Ø${Math.round(v.d)}`;
    out.push(payload(look, levelId, m, hull(plan), [
      { name: 'Size', value: size },
      { name: 'Length', value: Math.round(total * 1000) / 1000 },
      { name: 'Offset', value: Math.round(v.z * 1000) / 1000 },
      { name: 'Route', value: JSON.stringify(pts.map((q) => [Math.round(q.x * 1000) / 1000, Math.round(q.y * 1000) / 1000])) },
    ]));
  }
  return out;
}

/** A box or upright cylinder placed at a point (terminal, fitting, equipment, fixture, device). */
export function pointGeneric(look: BuiltinLook, shape: 'box' | 'cyl', v: BuiltinValues, at: Vec2, rot: number, levelId: string, levelZ: number): GenericPayload {
  const m = new Mesh();
  const z0 = levelZ + v.z;
  const z1 = z0 + mm(v.h);
  let outline: Vec2[];
  if (shape === 'cyl') {
    const r = mm(v.d) / 2;
    m.cylinder([at.x, at.y, z0], [at.x, at.y, z1], r, 16);
    outline = Array.from({ length: 16 }, (_, i) => ({ x: at.x + Math.cos((i / 16) * 2 * Math.PI) * r, y: at.y + Math.sin((i / 16) * 2 * Math.PI) * r }));
  } else {
    const hw = mm(v.w) / 2;
    const hd = mm(v.d) / 2;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    outline = ([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]] as const).map(([x, y]) => ({ x: at.x + x * c - y * s, y: at.y + x * s + y * c }));
    m.prism(outline.map((q) => [q.x, q.y] as [number, number]), z0, z1);
  }
  const size = shape === 'cyl' ? `Ø${Math.round(v.d)}x${Math.round(v.h)}` : `${Math.round(v.w)}x${Math.round(v.d)}x${Math.round(v.h)}`;
  return payload(look, levelId, m, outline, [{ name: 'Size', value: size }, { name: 'Elevation', value: Math.round(v.z * 1000) / 1000 }]);
}

/** Square member between two 3D points (truss chord, brace). */
function member(m: Mesh, a: V3, b: V3, size: number): void {
  m.cylinder(a, b, size / Math.SQRT2, 4);
}

/** Flat (Pratt) truss along a→b: top and bottom chords, verticals and diagonals. Bottom chord at level + z. */
export function trussGeneric(look: BuiltinLook, v: BuiltinValues, a: Vec2, b: Vec2, levelId: string, levelZ: number): GenericPayload | null {
  const L = len2(sub2(b, a));
  if (L < 0.5) return null;
  const depth = mm(v.h);
  const size = mm(v.w);
  const z0 = levelZ + v.z;
  const z1 = z0 + depth;
  const panels = Math.max(2, Math.round(L / Math.max(depth, 0.6)));
  const at = (t: number): Vec2 => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const m = new Mesh();
  member(m, [a.x, a.y, z0], [b.x, b.y, z0], size);
  member(m, [a.x, a.y, z1], [b.x, b.y, z1], size);
  for (let i = 0; i <= panels; i++) {
    const p = at(i / panels);
    member(m, [p.x, p.y, z0], [p.x, p.y, z1], size * 0.8);
    if (i < panels) {
      const q = at((i + 1) / panels);
      // Diagonals point to the middle (Pratt): rising towards the centre on each half.
      if (i < panels / 2) member(m, [p.x, p.y, z1], [q.x, q.y, z0], size * 0.8);
      else member(m, [p.x, p.y, z0], [q.x, q.y, z1], size * 0.8);
    }
  }
  return payload(look, levelId, m, band(a, b, Math.max(size, 0.1)), [
    { name: 'Span', value: Math.round(L * 1000) / 1000 },
    { name: 'Depth', value: Math.round(depth * 1000) / 1000 },
    { name: 'Panels', value: panels },
  ]);
}

/** Diagonal brace from a (at the level + base) up to b (at the level + z). */
export function braceGeneric(look: BuiltinLook, v: BuiltinValues, a: Vec2, b: Vec2, levelId: string, levelZ: number): GenericPayload | null {
  if (len2(sub2(b, a)) < 0.2) return null;
  const size = mm(v.w);
  const m = new Mesh();
  member(m, [a.x, a.y, levelZ], [b.x, b.y, levelZ + v.z], size);
  const L = Math.hypot(len2(sub2(b, a)), v.z);
  return payload(look, levelId, m, band(a, b, Math.max(size, 0.08)), [{ name: 'Length', value: Math.round(L * 1000) / 1000 }, { name: 'Size', value: `${Math.round(v.w)}x${Math.round(v.w)}` }]);
}

/** Weld bead along a plan line at level + z. */
export function weldGeneric(look: BuiltinLook, v: BuiltinValues, a: Vec2, b: Vec2, levelId: string, levelZ: number): GenericPayload | null {
  if (len2(sub2(b, a)) < 0.01) return null;
  const m = new Mesh();
  const z = levelZ + v.z;
  m.cylinder([a.x, a.y, z], [b.x, b.y, z], mm(v.d) / 2, 6);
  return payload(look, levelId, m, band(a, b, Math.max(mm(v.d), 0.02)), [{ name: 'Length', value: Math.round(len2(sub2(b, a)) * 1000) / 1000 }, { name: 'Size', value: `a${Math.round(v.d)}` }]);
}

/** Bolt group: `count` bolts (2, 4 or 6) in a grid around the point, axis vertical. */
export function boltsGeneric(look: BuiltinLook, v: BuiltinValues, at: Vec2, rot: number, levelId: string, levelZ: number): GenericPayload {
  const m = new Mesh();
  const n = [2, 4, 6].includes(Math.round(v.count)) ? Math.round(v.count) : 4;
  const sx = mm(v.spacing) / 2;
  const cols = n === 2 ? 1 : 2;
  const rows = n / cols;
  const z0 = levelZ + v.z;
  const z1 = z0 + mm(v.h);
  const r = mm(v.d) / 2;
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  const pts: Vec2[] = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = cols === 1 ? 0 : (i === 0 ? -sx : sx);
    const y = rows === 1 ? 0 : -sx + (2 * sx * j) / (rows - 1);
    const p = { x: at.x + x * c - y * s, y: at.y + x * s + y * c };
    pts.push(p);
    m.cylinder([p.x, p.y, z0], [p.x, p.y, z1], r, 8);
    // Nut and washer on top.
    m.cylinder([p.x, p.y, z1 - 0.005], [p.x, p.y, z1 + mm(v.d) * 0.8], r * 1.7, 6);
  }
  const outline = hull(pts.flatMap((p) => [{ x: p.x - r * 2, y: p.y - r * 2 }, { x: p.x + r * 2, y: p.y - r * 2 }, { x: p.x + r * 2, y: p.y + r * 2 }, { x: p.x - r * 2, y: p.y + r * 2 }]));
  return payload(look, levelId, m, outline, [{ name: 'Bolts', value: n }, { name: 'Diameter', value: `M${Math.round(v.d)}` }]);
}

/** Crossing points of a horizontal or vertical line with a polygon (even-odd), sorted. */
function cuts(poly: readonly Vec2[], c: number, axis: 'x' | 'y'): number[] {
  const out: number[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]!;
    const q = poly[(i + 1) % poly.length]!;
    const pa = axis === 'y' ? p.y : p.x;
    const qa = axis === 'y' ? q.y : q.x;
    if ((pa <= c && qa > c) || (qa <= c && pa > c)) {
      const t = (c - pa) / (qa - pa);
      out.push(axis === 'y' ? p.x + (q.x - p.x) * t : p.y + (q.y - p.y) * t);
    }
  }
  return out.sort((a, b) => a - b);
}

/** Shrinks a polygon by `d` towards its centroid (good enough for cover on convex-ish slabs). */
function inset(poly: readonly Vec2[], d: number): Vec2[] {
  const c = poly.reduce((s, p) => ({ x: s.x + p.x / poly.length, y: s.y + p.y / poly.length }), { x: 0, y: 0 });
  return poly.map((p) => {
    const v = sub2(p, c);
    const l = len2(v) || 1;
    const k = Math.max(0, (l - d * Math.SQRT2) / l);
    return { x: c.x + v.x * k, y: c.y + v.y * k };
  });
}

/**
 * Area rebar or fabric in a slab or floor: bars both ways at `spacing`, clipped to the boundary (minus cover), at
 * `zBottom + cover` (bottom layer) and, if `topLayer`, also near the top.
 */
export function areaRebarGeneric(look: BuiltinLook, v: BuiltinValues, boundary: readonly Vec2[], holes: readonly Vec2[][], zTop: number, thickness: number, levelId: string, topLayer: boolean): GenericPayload | null {
  if (boundary.length < 3) return null;
  const cover = mm(v.h > 0 ? v.h : 25);
  const poly = inset(boundary, cover);
  const r = mm(v.d) / 2;
  const step = Math.max(0.05, mm(v.spacing));
  const xs = poly.map((p) => p.x);
  const ys = poly.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const m = new Mesh();
  let bars = 0;
  const zBottom = zTop - thickness;
  const layers = topLayer ? [zBottom + cover + r, zTop - cover - 3 * r] : [zBottom + cover + r];
  const inHole = (p: Vec2): boolean => holes.some((h) => cuts(h, p.y, 'y').filter((x) => x < p.x).length % 2 === 1);
  for (const z of layers) {
    for (let y = y0 + step / 2; y < y1; y += step) {
      const c = cuts(poly, y, 'y');
      for (let i = 0; i + 1 < c.length; i += 2) {
        const a = { x: c[i]!, y };
        const b = { x: c[i + 1]!, y };
        if (inHole({ x: (a.x + b.x) / 2, y })) continue;
        m.cylinder([a.x, y, z], [b.x, y, z], r, 6);
        bars++;
      }
    }
    for (let x = x0 + step / 2; x < x1; x += step) {
      const c = cuts(poly, x, 'x');
      for (let i = 0; i + 1 < c.length; i += 2) {
        if (inHole({ x, y: (c[i]! + c[i + 1]!) / 2 })) continue;
        m.cylinder([x, c[i]!, z + 2 * r], [x, c[i + 1]!, z + 2 * r], r, 6);
        bars++;
      }
    }
  }
  if (bars === 0) return null;
  return payload(look, levelId, m, [...poly], [{ name: 'Bars', value: bars }, { name: 'Bar diameter', value: v.d }, { name: 'Spacing', value: v.spacing }, { name: 'Layers', value: layers.length }]);
}

/** Rebar along a plan path (path reinforcement): bars across the path at `spacing`, each `w` mm long, at level + z. */
export function pathRebarGeneric(look: BuiltinLook, v: BuiltinValues, path: readonly Vec2[], levelId: string, levelZ: number): GenericPayload | null {
  if (path.length < 2) return null;
  const m = new Mesh();
  const r = mm(v.d) / 2;
  const step = Math.max(0.05, mm(v.spacing));
  const half = mm(v.w) / 2;
  const z = levelZ + v.z;
  let bars = 0;
  const plan: Vec2[] = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!;
    const b = path[i]!;
    const L = len2(sub2(b, a));
    const n = leftNormal(a, b);
    plan.push(...band(a, b, half * 2));
    for (let s = step / 2; s < L; s += step) {
      const t = s / L;
      const c = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      m.cylinder([c.x - n.x * half, c.y - n.y * half, z], [c.x + n.x * half, c.y + n.y * half, z], r, 6);
      bars++;
    }
    // Two distribution bars along the path.
    for (const o of [-half * 0.8, half * 0.8]) m.cylinder([a.x + n.x * o, a.y + n.y * o, z + 2 * r], [b.x + n.x * o, b.y + n.y * o, z + 2 * r], r, 6);
  }
  if (bars === 0) return null;
  return payload(look, levelId, m, hull(plan), [{ name: 'Bars', value: bars }, { name: 'Bar diameter', value: v.d }, { name: 'Spacing', value: v.spacing }]);
}

/** Transparent box that marks a shaft (vertical opening) from the level up by h. */
export function shaftGeneric(look: BuiltinLook, rect: readonly Vec2[], heightM: number, levelId: string, levelZ: number): GenericPayload {
  const m = new Mesh();
  m.prism(rect.map((q) => [q.x, q.y] as [number, number]), levelZ, levelZ + heightM);
  return payload(look, levelId, m, [...rect], [{ name: 'Height', value: Math.round(heightM * 1000) / 1000 }]);
}

/** Axis-aligned rectangle (anticlockwise) from two opposite corners. */
export function rectFrom(a: Vec2, b: Vec2): Vec2[] {
  const [x0, x1] = [Math.min(a.x, b.x), Math.max(a.x, b.x)];
  const [y0, y1] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
  return [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
}

/** Point-in-polygon (even-odd). */
export function inside(poly: readonly Vec2[], p: Vec2): boolean {
  return cuts(poly, p.y, 'y').filter((x) => x < p.x).length % 2 === 1;
}

/**
 * Beam layout for a beam system in a rectangle: beams span the SHORT direction, spaced along the long one, edges
 * included. Returns the beam centre lines.
 */
export function beamSystemLines(a: Vec2, b: Vec2, spacingMm: number): Array<{ a: Vec2; b: Vec2 }> {
  const r = rectFrom(a, b);
  const w = r[1]!.x - r[0]!.x;
  const h = r[2]!.y - r[1]!.y;
  if (w < 0.3 || h < 0.3) return [];
  const step = Math.max(0.3, mm(spacingMm));
  const alongX = w >= h; // long side along X → beams run in Y
  const long = alongX ? w : h;
  const n = Math.max(1, Math.round(long / step));
  const out: Array<{ a: Vec2; b: Vec2 }> = [];
  for (let i = 0; i <= n; i++) {
    const t = (long * i) / n;
    if (alongX) out.push({ a: { x: r[0]!.x + t, y: r[0]!.y }, b: { x: r[0]!.x + t, y: r[3]!.y } });
    else out.push({ a: { x: r[0]!.x, y: r[0]!.y + t }, b: { x: r[1]!.x, y: r[0]!.y + t } });
  }
  return out;
}

/** Route (plan polyline) stored on a run by `runGenerics`; null if the element has none. */
export function routeOf(props: ReadonlyArray<{ name: string; value: unknown }> | undefined): Vec2[] | null {
  const r = props?.find((p) => p.name === 'Route')?.value;
  if (typeof r !== 'string') return null;
  try {
    const a = JSON.parse(r) as Array<[number, number]>;
    return Array.isArray(a) && a.length >= 2 ? a.map(([x, y]) => ({ x, y })) : null;
  } catch { return null; }
}

/** Round duct diameter with the same air flow as a w × h rectangular duct (Huebscher), mm. */
export const equivalentDiameter = (w: number, h: number): number => Math.round((1.3 * Math.pow(w * h, 0.625)) / Math.pow(w + h, 0.25));
