// Door and window tools: hover a wall, click to place. Space flips which side the door opens to.
import { placeOpening, openingRange } from '../model/openings.js';
import { wallGeometry } from '../model/walls.js';
import { wallsAt, HIT_PX } from './hit.js';
import { add, scale } from '../model/geom.js';

export function createOpeningTool(model, ctx, category) {
  let hover = null;
  let flip = false;
  const find = (p) => wallsAt(model, ctx.levelId, p, HIT_PX * ctx.pixelSize)[0] ?? null;

  return {
    name: category,
    cursor: 'crosshair',
    move(p) { hover = find(p); },
    down(p) {
      hover = find(p);
      if (!hover) { ctx.status(`Click a wall to place the ${category}`); return; }
      const r = placeOpening(model, hover.id, ctx.lastType[category], hover.offset, { flipFacing: flip });
      ctx.status(r.error ? 'Too wide for this wall' : `${category === 'door' ? 'Door' : 'Window'} placed — Space flips, Esc ends`);
    },
    up() {},
    key(k) {
      if (k === ' ') { flip = !flip; ctx.status(flip ? 'Flipped' : 'Not flipped'); return 'handled'; }
      if (k === 'Escape') return 'exit';
    },
    preview() {
      if (!hover) return [];
      const type = model.get(ctx.lastType[category]);
      const geo = wallGeometry(model, ctx.levelId);
      const g = geo.get(hover.id);
      const range = openingRange(model, hover.id, type.width, geo);
      if (!g || !range) return [];
      const offset = Math.min(range.hi, Math.max(range.lo, hover.offset));
      const k = g.offsets.length - 1;
      const at = (s, o) => add(add(g.axis.a, scale(g.axis.dir, s)), scale(g.axis.normal, o));
      const s0 = offset - type.width / 2, s1 = offset + type.width / 2;
      return [{ kind: 'poly', pts: [at(s0, g.offsets[k]), at(s1, g.offsets[k]), at(s1, g.offsets[0]), at(s0, g.offsets[0])], weight: 'thin', fill: 'none' }];
    },
    cancel() { hover = null; },
  };
}
