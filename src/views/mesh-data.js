// 3D mesh data for the whole model, as plain arrays (the three.js view only uploads them).
// Walls: each layer quad extruded floor → top; sills and lintels fill above and below openings.
// Doors and windows: frame boxes plus a panel (doors) or glass (windows).
import { add, scale, signedArea } from '../model/geom.js';
import { wallGeometry } from '../model/walls.js';

export const MATERIAL_COLOURS = {
  Brick: '#B8765F', Timber: '#D8B47A', Plasterboard: '#F2F2F2', Plaster: '#F2F2F2',
  'Timber cladding': '#C49A66', Insulation: '#F2E27A', Concrete: '#BDBDBD',
};
const DEFAULT_COLOUR = '#D9D9D9';
const GLASS = { color: '#9EC9E8', opacity: 0.4 };
const WINDOW_FRAME = '#5A6068';
const DOOR_FRAME = '#EDEDED';
const DOOR_PANEL = '#D9C3A0';

class Builder {
  constructor() { this.groups = new Map(); }
  _group(id, category, part, color, opacity) {
    const key = `${id}|${part}|${color}|${opacity}`;
    if (!this.groups.has(key)) this.groups.set(key, { id, category, part, color, opacity, positions: [], indices: [] });
    return this.groups.get(key);
  }
  /** A prism over a 2D polygon from z0 to z1, with flat faces. */
  prism(meta, pts, z0, z1) {
    if (z1 - z0 < 1e-6 || pts.length < 3) return;
    const ring = signedArea(pts) < 0 ? [...pts].reverse() : pts;
    const g = this._group(meta.id, meta.category, meta.part, meta.color, meta.opacity ?? 1);
    const face = (vs) => {
      const base = g.positions.length / 3;
      for (const v of vs) g.positions.push(v[0], v[1], v[2]);
      for (let i = 1; i < vs.length - 1; i++) g.indices.push(base, base + i, base + i + 1);
    };
    face(ring.map((p) => [p.x, p.y, z1]));
    face([...ring].reverse().map((p) => [p.x, p.y, z0]));
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length];
      face([[p.x, p.y, z0], [q.x, q.y, z0], [q.x, q.y, z1], [p.x, p.y, z1]]);
    }
  }
  result() {
    return [...this.groups.values()].map((g) => ({ ...g, positions: new Float32Array(g.positions), indices: new Uint32Array(g.indices) }));
  }
}

/** A rectangle in a wall's frame: along the axis s0..s1, across it o0..o1. */
const rect = (g, s0, s1, o0, o1) => {
  const at = (s, o) => add(add(g.axis.a, scale(g.axis.dir, s)), scale(g.axis.normal, o));
  return [at(s0, o0), at(s1, o0), at(s1, o1), at(s0, o1)];
};

export function meshData(model) {
  const b = new Builder();
  for (const level of model.sortedLevels()) {
    const geo = wallGeometry(model, level.id);
    const z = level.elevation;
    for (const [id, g] of geo) {
      const wall = model.get(id);
      const top = z + wall.height;
      g.layers.forEach((layer, i) => {
        if (layer.fn === 'air') return; // cavities stay open
        const meta = { id, category: 'wall', part: 'layer', color: MATERIAL_COLOURS[layer.material] ?? DEFAULT_COLOUR };
        for (const q of layer.quads) b.prism(meta, q, z, top);
      });
      // sills and lintels, layer by layer, across each opening
      for (const o of model.elements.values()) {
        if (o.hostId !== id) continue;
        const type = model.get(o.typeId);
        const s0 = o.offset - type.width / 2, s1 = o.offset + type.width / 2;
        const bottom = z + (o.category === 'window' ? o.sill : 0);
        const head = bottom + type.height;
        g.layers.forEach((layer, i) => {
          if (layer.fn === 'air') return;
          const color = MATERIAL_COLOURS[layer.material] ?? DEFAULT_COLOUR;
          const pts = rect(g, s0, s1, g.offsets[i], g.offsets[i + 1]);
          if (bottom > z) b.prism({ id, category: 'wall', part: 'sill', color }, pts, z, bottom);
          if (head < top) b.prism({ id, category: 'wall', part: 'lintel', color }, pts, head, top);
        });
        openingMesh(b, o, type, g, bottom, head);
      }
    }
  }
  return b.result();
}

function openingMesh(b, o, type, g, bottom, head) {
  const s0 = o.offset - type.width / 2, s1 = o.offset + type.width / 2;
  const k = g.offsets.length - 1;
  const mid = (g.offsets[0] + g.offsets[k]) / 2;
  const fr = type.frame ?? 0.04;
  if (o.category === 'window') {
    const meta = { id: o.id, category: 'window', part: 'frame', color: WINDOW_FRAME };
    const [o0, o1] = [mid - 0.035, mid + 0.035];
    b.prism(meta, rect(g, s0, s0 + fr, o0, o1), bottom, head);
    b.prism(meta, rect(g, s1 - fr, s1, o0, o1), bottom, head);
    b.prism(meta, rect(g, s0 + fr, s1 - fr, o0, o1), bottom, bottom + fr);
    b.prism(meta, rect(g, s0 + fr, s1 - fr, o0, o1), head - fr, head);
    if ((type.panes ?? 1) > 1) b.prism(meta, rect(g, o.offset - fr / 2, o.offset + fr / 2, o0, o1), bottom + fr, head - fr);
    b.prism({ id: o.id, category: 'window', part: 'glass', ...GLASS }, rect(g, s0 + fr, s1 - fr, mid - 0.004, mid + 0.004), bottom + fr, head - fr);
    return;
  }
  // door: two jambs and a head across the wall, and the closed leaf near the interior face
  const meta = { id: o.id, category: 'door', part: 'frame', color: DOOR_FRAME };
  const [oi, oe] = [g.offsets[k], g.offsets[0]];
  b.prism(meta, rect(g, s0, s0 + fr, oi, oe), bottom, head);
  b.prism(meta, rect(g, s1 - fr, s1, oi, oe), bottom, head);
  b.prism(meta, rect(g, s0 + fr, s1 - fr, oi, oe), head - fr, head);
  const side = o.flipFacing ? oe - 0.06 : oi + 0.02;
  const leaf = { id: o.id, category: 'door', part: 'panel', color: DOOR_PANEL };
  if (type.panel === 'sliding') {
    b.prism(leaf, rect(g, s0 + fr, o.offset + 0.05, side, side + 0.04), bottom, head - fr);
    b.prism({ ...leaf, ...GLASS, part: 'glass' }, rect(g, o.offset - 0.05, s1 - fr, side - 0.05, side - 0.01), bottom, head - fr);
  } else {
    b.prism(leaf, rect(g, s0 + fr, s1 - fr, side, side + 0.04), bottom, head - fr);
  }
}
