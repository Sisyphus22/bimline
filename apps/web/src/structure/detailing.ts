/**
 * Bimline steel and concrete detailing (Concrete and Steel tabs). Like in Revit, these tools work ON existing
 * structural elements: rebar goes into a concrete column, beam or footing; a base plate with anchor bolts goes under a
 * steel column. The result is real 3D geometry (a generic model element per host, exported to IFC as
 * IfcReinforcingBar / IfcPlate / IfcMechanicalFastener) that shows in 3D, sections and schedules.
 * No React and no editor here, so it can be tested on its own.
 */
import {
  columnElevationSpan, beamElevationSpan, beamJustifyOffsets, footingElevationSpan, findBeamType, findColumnType, findFootingType,
  type Beam, type Column, type Footing, type Project,
} from '@hestia/model';

type V3 = [number, number, number];

/** Small triangle-mesh builder (world coordinates, metres). */
export class Mesh {
  positions: number[] = [];
  indices: number[] = [];

  private v(p: V3): number {
    this.positions.push(p[0], p[1], p[2]);
    return this.positions.length / 3 - 1;
  }

  /** Cylinder (bar, bolt) from A to B. */
  cylinder(a: V3, b: V3, r: number, sides = 8): void {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(...d);
    if (len < 1e-6) return;
    const w: V3 = [d[0] / len, d[1] / len, d[2] / len];
    const helper: V3 = Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u = norm(cross(w, helper));
    const v = cross(w, u);
    const ring = (o: V3): number[] => Array.from({ length: sides }, (_, i) => {
      const t = (2 * Math.PI * i) / sides;
      const c = Math.cos(t) * r;
      const s = Math.sin(t) * r;
      return this.v([o[0] + u[0] * c + v[0] * s, o[1] + u[1] * c + v[1] * s, o[2] + u[2] * c + v[2] * s]);
    });
    const r0 = ring(a);
    const r1 = ring(b);
    const c0 = this.v(a);
    const c1 = this.v(b);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      this.indices.push(r0[i]!, r0[j]!, r1[j]!, r0[i]!, r1[j]!, r1[i]!);
      this.indices.push(c0, r0[j]!, r0[i]!, c1, r1[i]!, r1[j]!);
    }
  }

  /** Box from a plan rectangle (4 corners, anticlockwise) between z0 and z1. */
  prism(corners: Array<[number, number]>, z0: number, z1: number): void {
    const b = corners.map(([x, y]) => this.v([x, y, z0]));
    const t = corners.map(([x, y]) => this.v([x, y, z1]));
    const n = corners.length;
    for (let i = 1; i < n - 1; i++) this.indices.push(b[0]!, b[i + 1]!, b[i]!, t[0]!, t[i]!, t[i + 1]!);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.indices.push(b[i]!, b[j]!, t[j]!, b[i]!, t[j]!, t[i]!);
    }
  }

  get empty(): boolean { return this.indices.length === 0; }
}

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mm = (v: number): number => v / 1000;

export interface RebarOptions {
  /** Main (longitudinal) bar diameter, mm. */
  barDia: number;
  /** Bars in a column; bottom bars in a beam; bars each way in a footing are set by spacing. */
  bars: number;
  /** Top bars in a beam. */
  topBars: number;
  /** Stirrup / tie diameter, mm. */
  stirrupDia: number;
  /** Stirrup spacing (and footing bar spacing), mm. */
  spacing: number;
  /** Concrete cover, mm. */
  cover: number;
}

export const DEFAULT_REBAR: RebarOptions = { barDia: 16, bars: 4, topBars: 2, stirrupDia: 8, spacing: 150, cover: 40 };

export interface BasePlateOptions {
  /** Plate thickness, mm. */
  thickness: number;
  /** How far the plate sticks out past the column section on each side, mm. */
  margin: number;
  boltDia: number;
  /** 4 or 6 bolts. */
  bolts: number;
  /** Bolt length below the plate (into the concrete), mm. */
  embed: number;
}

export const DEFAULT_PLATE: BasePlateOptions = { thickness: 20, margin: 75, boltDia: 20, bolts: 4, embed: 400 };

export interface GenericPayload {
  levelId: string;
  name: string;
  sourceClass: string;
  color: string;
  mesh: { positions: number[]; indices: number[] };
  outline?: Array<{ x: number; y: number }>;
  ifcProperties?: Array<{ name: string; value: string | number; pset?: string }>;
}

const REBAR_COLOR = '#9c3b2c';
const PLATE_COLOR = '#7b8a90';
const BOLT_COLOR = '#3f454b';

export const isConcrete = (materialId: string | undefined, name = ''): boolean =>
  /concret|concreto|betão|beton/i.test(`${materialId ?? ''} ${name}`);
export const isSteel = (materialId: string | undefined, shape = '', name = ''): boolean =>
  shape === 'i-section' || /aco|steel|aço|metal/i.test(`${materialId ?? ''} ${name}`);

/** Rotates a local (x, y) offset by the element's rotation and moves it to its position. */
const place = (at: { x: number; y: number }, rot: number, x: number, y: number): [number, number] =>
  [at.x + x * Math.cos(rot) - y * Math.sin(rot), at.y + x * Math.sin(rot) + y * Math.cos(rot)];

/** Positions of `n` bars around a rectangle (corners first, then spread along the long sides). */
function rectBars(hw: number, hd: number, n: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
  const extra = Math.max(0, n - 4);
  const alongY = hd >= hw;
  const perSide = Math.ceil(extra / 2);
  for (let s = 0; s < 2; s++) {
    const k = s === 0 ? perSide : extra - perSide;
    for (let i = 1; i <= k; i++) {
      const f = -1 + (2 * i) / (k + 1);
      pts.push(alongY ? [s === 0 ? -hw : hw, f * hd] : [f * hw, s === 0 ? -hd : hd]);
    }
  }
  return pts;
}

export function rebarForColumn(p: Project, c: Column, o: RebarOptions): GenericPayload | null {
  const t = findColumnType(p, c.typeId);
  const { z0, z1 } = columnElevationSpan(p, c);
  const cover = mm(o.cover);
  const rs = mm(o.stirrupDia) / 2;
  const rb = mm(o.barDia) / 2;
  const m = new Mesh();
  const za = z0 + cover;
  const zb = z1 - cover;
  if (zb - za < 0.1) return null;
  if (t.shape === 'round') {
    const R = t.width / 2 - cover - 2 * rs - rb;
    const Rs = t.width / 2 - cover - rs;
    if (R <= rb) return null;
    const n = Math.max(4, o.bars);
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      const [x, y] = place(c.at, c.rotation, R * Math.cos(a), R * Math.sin(a));
      m.cylinder([x, y, za], [x, y, zb], rb);
    }
    for (let z = za; z <= zb + 1e-6; z += mm(o.spacing)) {
      const seg = 12;
      for (let i = 0; i < seg; i++) {
        const a0 = (2 * Math.PI * i) / seg;
        const a1 = (2 * Math.PI * (i + 1)) / seg;
        const [x0, y0] = place(c.at, c.rotation, Rs * Math.cos(a0), Rs * Math.sin(a0));
        const [x1, y1] = place(c.at, c.rotation, Rs * Math.cos(a1), Rs * Math.sin(a1));
        m.cylinder([x0, y0, z], [x1, y1, z], rs, 6);
      }
    }
  } else {
    const hw = t.width / 2 - cover - 2 * rs - rb;
    const hd = t.depth / 2 - cover - 2 * rs - rb;
    if (hw <= 0 || hd <= 0) return null;
    for (const [lx, ly] of rectBars(hw, hd, Math.max(4, o.bars))) {
      const [x, y] = place(c.at, c.rotation, lx, ly);
      m.cylinder([x, y, za], [x, y, zb], rb);
    }
    const sw = t.width / 2 - cover - rs;
    const sd = t.depth / 2 - cover - rs;
    const ring = [[-sw, -sd], [sw, -sd], [sw, sd], [-sw, sd]].map(([lx, ly]) => place(c.at, c.rotation, lx!, ly!));
    for (let z = za; z <= zb + 1e-6; z += mm(o.spacing)) {
      for (let i = 0; i < 4; i++) {
        const a = ring[i]!;
        const b = ring[(i + 1) % 4]!;
        m.cylinder([a[0], a[1], z], [b[0], b[1], z], rs, 6);
      }
    }
  }
  return {
    levelId: c.levelId,
    name: `Rebar ${c.mark || 'column'}: ${Math.max(4, o.bars)} Ø${o.barDia}, ties Ø${o.stirrupDia} @ ${o.spacing}`,
    sourceClass: 'IFCREINFORCINGBAR',
    color: REBAR_COLOR,
    mesh: { positions: m.positions, indices: m.indices },
    ifcProperties: rebarProps(o, `Column ${c.mark || c.id}`),
  };
}

export function rebarForBeam(p: Project, b: Beam, o: RebarOptions): GenericPayload | null {
  const t = findBeamType(p, b.typeId);
  const { z0, z1 } = beamElevationSpan(p, b, t);
  const { sMid, width } = beamJustifyOffsets(b, t);
  const len = Math.hypot(b.b.x - b.a.x, b.b.y - b.a.y);
  const cover = mm(o.cover);
  if (len < 2 * cover + 0.1) return null;
  const ux = (b.b.x - b.a.x) / len;
  const uy = (b.b.y - b.a.y) / len;
  const nx = -uy;
  const ny = ux;
  const pt = (s: number, lat: number): [number, number] => [b.a.x + ux * s + nx * (sMid + lat), b.a.y + uy * s + ny * (sMid + lat)];
  const rs = mm(o.stirrupDia) / 2;
  const rb = mm(o.barDia) / 2;
  const hw = width / 2 - cover - 2 * rs - rb;
  if (hw <= 0 || z1 - z0 < 2 * cover + 4 * rb) return null;
  const m = new Mesh();
  const s0 = cover;
  const s1 = len - cover;
  const zBot = z0 + cover + 2 * rs + rb;
  const zTop = z1 - cover - 2 * rs - rb;
  const row = (n: number, z: number): void => {
    const k = Math.max(2, n);
    for (let i = 0; i < k; i++) {
      const lat = -hw + (2 * hw * i) / (k - 1);
      const [ax, ay] = pt(s0, lat);
      const [bx, by] = pt(s1, lat);
      m.cylinder([ax, ay, z], [bx, by, z], rb);
    }
  };
  row(o.bars, zBot);
  row(o.topBars, zTop);
  const sw = width / 2 - cover - rs;
  const za = z0 + cover + rs;
  const zb = z1 - cover - rs;
  for (let s = s0; s <= s1 + 1e-6; s += mm(o.spacing)) {
    const [lx, ly] = pt(s, -sw);
    const [rx, ry] = pt(s, sw);
    const c: V3[] = [[lx, ly, za], [rx, ry, za], [rx, ry, zb], [lx, ly, zb]];
    for (let i = 0; i < 4; i++) m.cylinder(c[i]!, c[(i + 1) % 4]!, rs, 6);
  }
  return {
    levelId: b.levelId,
    name: `Rebar ${b.mark || 'beam'}: ${Math.max(2, o.bars)} Ø${o.barDia} bottom, ${Math.max(2, o.topBars)} Ø${o.barDia} top, stirrups Ø${o.stirrupDia} @ ${o.spacing}`,
    sourceClass: 'IFCREINFORCINGBAR',
    color: REBAR_COLOR,
    mesh: { positions: m.positions, indices: m.indices },
    ifcProperties: rebarProps(o, `Beam ${b.mark || b.id}`),
  };
}

export function rebarForFooting(p: Project, f: Footing, o: RebarOptions): GenericPayload | null {
  const t = findFootingType(p, f.typeId);
  const { z0 } = footingElevationSpan(p, f, t);
  const cover = mm(o.cover);
  const rb = mm(o.barDia) / 2;
  const hw = t.width / 2 - cover;
  const hl = t.length / 2 - cover;
  if (hw <= 0.05 || hl <= 0.05) return null;
  const m = new Mesh();
  const at = { x: f.at.x + (f.eccentricityX ?? 0), y: f.at.y + (f.eccentricityY ?? 0) };
  const step = mm(o.spacing);
  const z1 = z0 + cover + rb;
  const z2 = z1 + 2 * rb;
  for (let x = -hw; x <= hw + 1e-6; x += step) {
    const [ax, ay] = place(at, f.rotation, x, -hl);
    const [bx, by] = place(at, f.rotation, x, hl);
    m.cylinder([ax, ay, z1], [bx, by, z1], rb);
  }
  for (let y = -hl; y <= hl + 1e-6; y += step) {
    const [ax, ay] = place(at, f.rotation, -hw, y);
    const [bx, by] = place(at, f.rotation, hw, y);
    m.cylinder([ax, ay, z2], [bx, by, z2], rb);
  }
  return {
    levelId: f.levelId,
    name: `Rebar ${f.mark || 'footing'}: mesh Ø${o.barDia} @ ${o.spacing} each way`,
    sourceClass: 'IFCREINFORCINGBAR',
    color: REBAR_COLOR,
    mesh: { positions: m.positions, indices: m.indices },
    ifcProperties: rebarProps(o, `Footing ${f.mark || f.id}`),
  };
}

function rebarProps(o: RebarOptions, host: string): GenericPayload['ifcProperties'] {
  return [
    { name: 'Host', value: host, pset: 'Bimline_Rebar' },
    { name: 'NominalDiameter', value: o.barDia, pset: 'Pset_ReinforcingBarCommon' },
    { name: 'StirrupDiameter', value: o.stirrupDia, pset: 'Bimline_Rebar' },
    { name: 'Spacing', value: o.spacing, pset: 'Bimline_Rebar' },
    { name: 'Cover', value: o.cover, pset: 'Bimline_Rebar' },
  ];
}

/** Base plate and anchor bolts under a steel column (two elements: the plate and the bolts). */
export function basePlateForColumn(p: Project, c: Column, o: BasePlateOptions): { plate: GenericPayload; bolts: GenericPayload } | null {
  const t = findColumnType(p, c.typeId);
  const { z0 } = columnElevationSpan(p, c);
  const th = mm(o.thickness);
  const hw = t.width / 2 + mm(o.margin);
  const hd = t.depth / 2 + mm(o.margin);
  if (hw <= 0 || hd <= 0) return null;
  const corners = ([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]] as Array<[number, number]>).map(([x, y]) => place(c.at, c.rotation, x, y));
  const plate = new Mesh();
  plate.prism(corners, z0 - th, z0);
  const bolts = new Mesh();
  const rb = mm(o.boltDia) / 2;
  const ex = hw - Math.max(mm(o.margin) / 2, 2 * rb);
  const ey = hd - Math.max(mm(o.margin) / 2, 2 * rb);
  const pts: Array<[number, number]> = [[-ex, -ey], [ex, -ey], [ex, ey], [-ex, ey]];
  if (o.bolts >= 6) pts.push([-ex, 0], [ex, 0]);
  for (const [lx, ly] of pts) {
    const [x, y] = place(c.at, c.rotation, lx, ly);
    bolts.cylinder([x, y, z0 - th - mm(o.embed)], [x, y, z0 + 3 * rb], rb, 10);
    // nut and washer on top of the plate
    const n = 1.6 * rb;
    bolts.prism([[x - n, y - n], [x + n, y - n], [x + n, y + n], [x - n, y + n]], z0, z0 + 1.6 * rb);
  }
  const ring = corners.map(([x, y]) => ({ x, y }));
  return {
    plate: {
      levelId: c.levelId, name: `Base plate ${c.mark || 'column'}: ${Math.round(2 * hw * 1000)}×${Math.round(2 * hd * 1000)}×${o.thickness} mm`,
      sourceClass: 'IFCPLATE', color: PLATE_COLOR, mesh: { positions: plate.positions, indices: plate.indices }, outline: ring,
      ifcProperties: [{ name: 'Host', value: `Column ${c.mark || c.id}`, pset: 'Bimline_Connection' }, { name: 'Thickness', value: o.thickness, pset: 'Bimline_Connection' }],
    },
    bolts: {
      levelId: c.levelId, name: `Anchor bolts ${c.mark || 'column'}: ${pts.length} × M${o.boltDia}, ${o.embed} mm embedment`,
      sourceClass: 'IFCMECHANICALFASTENER', color: BOLT_COLOR, mesh: { positions: bolts.positions, indices: bolts.indices },
      ifcProperties: [{ name: 'Host', value: `Column ${c.mark || c.id}`, pset: 'Bimline_Connection' }, { name: 'NominalDiameter', value: o.boltDia, pset: 'Pset_MechanicalFastenerCommon' }],
    },
  };
}

export interface DetailResult { commands: unknown[]; made: number; skipped: string[] }

/** Builds `addGeneric` commands for rebar in the given elements (concrete columns, beams and footings only). */
export function rebarCommands(p: Project, ids: readonly string[], o: RebarOptions, newId: () => string): DetailResult {
  const out: DetailResult = { commands: [], made: 0, skipped: [] };
  for (const id of ids) {
    const e = p.elements[id];
    let g: GenericPayload | null = null;
    if (e?.kind === 'column') {
      const t = findColumnType(p, e.typeId);
      if (!isConcrete(t.materialId, t.name)) { out.skipped.push(`${t.name} is not concrete`); continue; }
      g = rebarForColumn(p, e, o);
    } else if (e?.kind === 'beam') {
      const t = findBeamType(p, e.typeId);
      if (!isConcrete(t.materialId, t.name)) { out.skipped.push(`${t.name} is not concrete`); continue; }
      g = rebarForBeam(p, e, o);
    } else if (e?.kind === 'footing') {
      g = rebarForFooting(p, e, o);
    } else continue;
    if (!g) { out.skipped.push('an element too small for this cover and bar size'); continue; }
    out.commands.push({ type: 'addGeneric', generic: { id: newId(), kind: 'generic', ...g } });
    out.made += 1;
  }
  return out;
}

/** Builds `addGeneric` commands for a base plate and anchor bolts under each steel column given. */
export function basePlateCommands(p: Project, ids: readonly string[], o: BasePlateOptions, newId: () => string): DetailResult {
  const out: DetailResult = { commands: [], made: 0, skipped: [] };
  for (const id of ids) {
    const e = p.elements[id];
    if (e?.kind !== 'column') continue;
    const t = findColumnType(p, e.typeId);
    if (!isSteel(t.materialId, t.shape, t.name)) { out.skipped.push(`${t.name} is not steel`); continue; }
    const r = basePlateForColumn(p, e, o);
    if (!r) continue;
    out.commands.push({ type: 'addGeneric', generic: { id: newId(), kind: 'generic', ...r.plate } });
    out.commands.push({ type: 'addGeneric', generic: { id: newId(), kind: 'generic', ...r.bolts } });
    out.made += 1;
  }
  return out;
}
