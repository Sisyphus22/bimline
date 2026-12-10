// Modify tool: click to select (Ctrl or Shift adds), drag a box to select what is fully inside,
// Delete removes, M moves (click a base point, then the destination).
import { snap } from '../views/snap.js';
import { dist, sub, dot, near } from '../model/geom.js';
import { wallGeometry } from '../model/walls.js';
import { openingRange } from '../model/openings.js';
import { hitTest, footprint, HIT_PX } from './hit.js';

const DRAG_PX = 4;

/** Moves the selected elements by delta in one undo step; joined wall ends follow. */
export function moveSelection(model, selection, delta) {
  const ids = [...selection].filter((id) => model.get(id));
  if (!ids.length || (!delta.x && !delta.y)) return;
  model.transaction('Move', () => {
    const moved = ids.map((id) => model.get(id)).filter((e) => e.category === 'wall');
    const movedIds = new Set(moved.map((w) => w.id));
    const ends = moved.flatMap((w) => [w.a, w.b]);
    const shift = (p) => ({ x: p.x + delta.x, y: p.y + delta.y });
    for (const w of moved) model.updateElement(w.id, { a: shift(w.a), b: shift(w.b) });
    const levels = new Set(moved.map((w) => w.levelId));
    for (const w of model.byCategory('wall')) {
      if (movedIds.has(w.id) || !levels.has(w.levelId)) continue;
      const patch = {};
      if (ends.some((e) => near(e, w.a))) patch.a = shift(w.a);
      if (ends.some((e) => near(e, w.b))) patch.b = shift(w.b);
      if (patch.a || patch.b) model.updateElement(w.id, patch);
    }
    // doors and windows slide along their wall (unless the wall itself moved)
    for (const id of ids) {
      const o = model.get(id);
      if ((o.category !== 'door' && o.category !== 'window') || movedIds.has(o.hostId)) continue;
      const host = model.get(o.hostId);
      const geo = wallGeometry(model, host.levelId);
      const g = geo.get(host.id);
      const range = openingRange(model, host.id, model.get(o.typeId).width, geo);
      if (!g || !range) continue;
      const offset = Math.min(range.hi, Math.max(range.lo, o.offset + dot(delta, g.axis.dir)));
      model.updateElement(id, { offset });
    }
  });
}

export function createSelectTool(model, ctx) {
  let downAt = null;
  let box = null;
  let moving = null; // {base: point|null, cursor}
  const tol = () => HIT_PX * ctx.pixelSize;
  const changed = () => ctx.onSelection?.();

  function clickSelect(p, mods) {
    const id = hitTest(model, ctx.levelId, p, tol());
    const add = mods.ctrl || mods.shift;
    if (!add) ctx.selection.clear();
    if (id) {
      if (add && ctx.selection.has(id)) ctx.selection.delete(id);
      else ctx.selection.add(id);
    }
  }

  function boxSelect(a, b, mods) {
    const [x0, x1] = [Math.min(a.x, b.x), Math.max(a.x, b.x)];
    const [y0, y1] = [Math.min(a.y, b.y), Math.max(a.y, b.y)];
    const inside = (q) => q.x >= x0 && q.x <= x1 && q.y >= y0 && q.y <= y1;
    if (!(mods.ctrl || mods.shift)) ctx.selection.clear();
    const geo = wallGeometry(model, ctx.levelId);
    for (const e of model.byCategory('wall', ctx.levelId).concat(model.byCategory('door', ctx.levelId), model.byCategory('window', ctx.levelId))) {
      const pts = footprint(model, ctx.levelId, e.id, geo);
      if (pts.length && pts.every(inside)) ctx.selection.add(e.id);
    }
  }

  const snapMove = (p) => snap(p, {
    model, levelId: ctx.levelId, from: moving?.base ?? null, pixelSize: ctx.pixelSize,
    exclude: moving?.base ? ctx.selection : new Set(),
  }).point;

  return {
    name: 'select',
    cursor: 'default',
    move(p) {
      if (moving) { moving.cursor = snapMove(p); return; }
      if (downAt && dist(downAt, p) > DRAG_PX * ctx.pixelSize) box = { a: downAt, b: p };
    },
    down(p) {
      if (moving) {
        const q = snapMove(p);
        if (!moving.base) { moving.base = q; ctx.status('Move: click the destination'); return; }
        moveSelection(model, ctx.selection, sub(q, moving.base));
        moving = null;
        ctx.status('Moved');
        return;
      }
      downAt = p;
      box = null;
    },
    up(p, mods = {}) {
      if (!downAt) return;
      if (box) boxSelect(box.a, p, mods);
      else clickSelect(p, mods);
      downAt = null;
      box = null;
      changed();
    },
    key(k) {
      if (k === 'Delete' || k === 'Backspace') {
        const ids = [...ctx.selection].filter((id) => model.get(id));
        if (ids.length) model.transaction('Delete', () => { for (const id of ids) if (model.get(id)) model.removeElement(id); });
        ctx.selection.clear();
        changed();
        return 'handled';
      }
      if (k === 'm' || k === 'M') {
        if (!ctx.selection.size) { ctx.status('Select something to move first'); return 'handled'; }
        moving = { base: null, cursor: null };
        ctx.status('Move: click a base point');
        return 'handled';
      }
      if (k === 'Escape') {
        if (moving) { moving = null; ctx.status(''); return 'handled'; }
        ctx.selection.clear();
        changed();
        return 'handled';
      }
    },
    preview() {
      if (box) {
        const { a, b } = box;
        return [{ kind: 'poly', pts: [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }], weight: 'thin', fill: 'none' }];
      }
      if (moving?.base && moving.cursor) return [{ kind: 'line', a: moving.base, b: moving.cursor, weight: 'thin' }];
      return [];
    },
    cancel() { downAt = null; box = null; moving = null; },
  };
}
