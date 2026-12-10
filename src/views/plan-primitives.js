// Turns the model into plan drawing primitives for one level. Pure data: the canvas
// renderer (plan-view.js) and later the PDF export draw these.
//
// Prim = {kind:'poly', pts, weight, fill, id, selected}
//      | {kind:'line', a, b, weight, role?, id, selected}
//      | {kind:'arc', c, r, a0, a1, weight, id, selected}
// weight: 'cut' (bold, cut by the plan's cut plane) or 'thin'.

import { add, sub, scale, cross } from '../model/geom.js';
import { wallGeometry } from '../model/walls.js';
import { openingFrame } from '../model/openings.js';

const HATCH = { Brick: 'brick', Insulation: 'insulation' };

export function planPrimitives(model, levelId, { cutHeight = 1.2, selection = new Set() } = {}) {
  const prims = [];
  const geo = wallGeometry(model, levelId);

  for (const [id, g] of geo) {
    const selected = selection.has(id);
    const push = (p) => prims.push({ ...p, id, selected });
    const k = g.layers.length;
    for (const layer of g.layers) {
      for (const q of layer.quads) push({ kind: 'poly', pts: q, weight: 'thin', fill: HATCH[layer.material] ?? 'none' });
    }
    for (const q of g.layers[0]?.quads ?? []) push({ kind: 'line', a: q[2], b: q[3], weight: 'cut', role: 'face' });
    for (const q of g.layers[k - 1]?.quads ?? []) push({ kind: 'line', a: q[0], b: q[1], weight: 'cut', role: 'face' });
    if (!g.startJoined) push({ kind: 'line', a: g.outline[3], b: g.outline[0], weight: 'cut', role: 'end' });
    if (!g.endJoined) push({ kind: 'line', a: g.outline[1], b: g.outline[2], weight: 'cut', role: 'end' });
  }

  for (const o of model.elements.values()) {
    if ((o.category !== 'door' && o.category !== 'window') || !geo.has(o.hostId)) continue;
    const f = openingFrame(model, o.id, geo);
    const wallSelected = selection.has(o.hostId);
    const selected = selection.has(o.id);
    const half = scale(f.dir, f.width / 2);
    const depth = scale(f.normal, f.depth / 2);
    // jambs belong to the wall: they are where the wall is cut
    for (const s of [-1, 1]) {
      const j = add(f.centre, scale(half, s));
      prims.push({ kind: 'line', a: add(j, depth), b: sub(j, depth), weight: 'cut', role: 'jamb', id: o.hostId, selected: wallSelected });
    }
    const push = (p) => prims.push({ ...p, id: o.id, selected });
    if (o.category === 'window') {
      if (f.sill > cutHeight) continue; // above the cut plane: the wall reads as solid here
      for (const s of [-1, 1]) {
        const off = scale(f.normal, s * f.depth / 2);
        push({ kind: 'line', a: add(sub(f.centre, half), off), b: add(add(f.centre, half), off), weight: 'thin', role: 'frame' });
        const g = scale(f.normal, s * 0.005);
        push({ kind: 'line', a: add(sub(f.centre, half), g), b: add(add(f.centre, half), g), weight: 'thin', role: 'glazing' });
      }
      continue;
    }
    const type = model.get(o.typeId);
    const side = scale(f.normal, o.flipFacing ? 1 : -1); // doors swing to the interior unless flipped
    const face = add(f.centre, scale(side, f.depth / 2));
    if (type.panel === 'sliding') {
      const t = 0.04, w = f.width / 2 + 0.05;
      for (const s of [-1, 1]) {
        const start = add(add(f.centre, scale(f.dir, s * f.width / 2)), scale(f.normal, s * t / 2));
        const end = add(start, scale(f.dir, -s * w));
        const n = scale(f.normal, s * t / 2);
        push({ kind: 'poly', pts: [sub(start, n), sub(end, n), add(end, n), add(start, n)], weight: 'thin', fill: 'none', role: 'panel' });
      }
      continue;
    }
    const leaves = type.panel === 'double'
      ? [{ hinge: -1, w: f.width / 2 }, { hinge: 1, w: f.width / 2 }]
      : [{ hinge: o.flipHand ? 1 : -1, w: f.width }];
    for (const leaf of leaves) {
      const hinge = add(face, scale(f.dir, leaf.hinge * f.width / 2));
      const leafDir = side.x === 0 && side.y === 0 ? f.normal : scale(side, 1 / Math.hypot(side.x, side.y));
      const tip = add(hinge, scale(leafDir, leaf.w));
      push({ kind: 'line', a: hinge, b: tip, weight: 'thin', role: 'leaf' });
      const toJamb = scale(f.dir, -leaf.hinge);
      const angLeaf = Math.atan2(leafDir.y, leafDir.x);
      const angJamb = Math.atan2(toJamb.y, toJamb.x);
      const a0 = cross(leafDir, toJamb) > 0 ? angLeaf : angJamb;
      push({ kind: 'arc', c: hinge, r: leaf.w, a0, a1: a0 + Math.PI / 2, weight: 'thin', role: 'swing' });
    }
  }
  return prims;
}
