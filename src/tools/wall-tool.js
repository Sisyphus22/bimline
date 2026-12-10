// Wall tool: click, click, click… draws a chain of walls; Esc ends the chain.
// While drawing, type a length in mm and press Enter to place the next wall exactly.
import { snap } from '../views/snap.js';
import { dist, sub, add, scale, norm } from '../model/geom.js';

export const MIN_WALL = 0.01; // shorter clicks are treated as a double click on the same spot

export function createWallTool(model, ctx) {
  let start = null;
  let snapped = null;
  let typed = '';
  const snapAt = (p) => snap(p, { model, levelId: ctx.levelId, from: start, pixelSize: ctx.pixelSize });

  function place(end) {
    if (dist(start, end) < MIN_WALL) return;
    const height = model.get(ctx.levelId)?.height ?? 2.7;
    model.transaction('Wall', () => model.addElement({
      category: 'wall', typeId: ctx.lastType.wall, levelId: ctx.levelId,
      a: { x: start.x, y: start.y }, b: { x: end.x, y: end.y }, locationLine: 'centre', height,
    }));
    start = { x: end.x, y: end.y };
  }

  return {
    name: 'wall',
    cursor: 'crosshair',
    move(p) { snapped = snapAt(p); },
    down(p) {
      snapped = snapAt(p);
      typed = '';
      if (!start) {
        start = { ...snapped.point };
        ctx.status('Click the end of the wall, or type a length in mm');
        return;
      }
      place(snapped.point);
    },
    up() {},
    key(k) {
      if (k === 'Escape') {
        if (typed) { typed = ''; ctx.status(''); return; }
        if (start) { start = null; ctx.status('Wall: click the start point'); return; }
        return 'exit';
      }
      if (!start) return;
      if (/^[0-9]$/.test(k)) { typed += k; ctx.status(`Length: ${typed} mm — Enter to place`); return 'handled'; }
      if (k === 'Backspace') { typed = typed.slice(0, -1); ctx.status(`Length: ${typed} mm`); return 'handled'; }
      if (k === 'Enter' && typed) {
        const length = Number(typed) / 1000;
        typed = '';
        let dir = snapped ? norm(sub(snapped.point, start)) : { x: 1, y: 0 };
        if (!dir.x && !dir.y) dir = { x: 1, y: 0 };
        place(add(start, scale(dir, length)));
        snapped = null;
        return 'handled';
      }
    },
    preview() {
      const prims = [];
      if (snapped) prims.push({ kind: 'marker', c: snapped.point, weight: 'thin', snap: snapped.kind });
      if (start && snapped) prims.push({ kind: 'line', a: start, b: snapped.point, weight: 'thin' });
      return prims;
    },
    cancel() { start = null; typed = ''; snapped = null; },
  };
}
