import { describe, expect, it } from 'vitest';
import { leaves, type LayoutNode, type Pane, type PaneLayout, type PaneView } from './panes.ts';
import { isTiled, tabbedLayout, tiledLayout, viewsToTile } from './tileLayout.ts';

const PLAN0: PaneView = { kind: 'plan', levelId: 'lv_0' };
const PLAN1: PaneView = { kind: 'plan', levelId: 'lv_1' };
const V3D: PaneView = { kind: '3d' };
const SEC: PaneView = { kind: 'section', viewId: 'sv_a' };
const SHEET: PaneView = { kind: 'sheet', sheetId: 'sh_1' };
const IDS = ['p1', 'p2', 'p3', 'p4'];

function pane(id: string, view: PaneView, over: Partial<Pane> = {}): Pane {
  return { id, view, style: {}, sync: { followLevel: true, followSelection: true, lockCameraTo: null }, camera3d: null, camera2d: null, ...over };
}
const leaf = (p: Pane): LayoutNode => ({ kind: 'leaf', pane: p });
function shape(n: LayoutNode): string {
  return n.kind === 'leaf' ? n.pane.id : `${n.direction}(${shape(n.first)},${shape(n.second)})`;
}
const single = (p: Pane): PaneLayout => ({ root: leaf(p), activeId: p.id, maximizedId: null });

describe('viewsToTile', () => {
  it('puts the active view first, then the tabs after it, wrapping round', () => {
    const r = viewsToTile([PLAN0, PLAN1, V3D, SEC], V3D);
    expect(r.views).toEqual([V3D, SEC, PLAN0, PLAN1]);
    expect(r.total).toBe(4);
  });

  it('keeps at most four, preferring the tabs next to the active one, and reports how many were open', () => {
    const r = viewsToTile([PLAN0, PLAN1, V3D, SEC, SHEET], PLAN1);
    expect(r.views).toEqual([PLAN1, V3D, SEC, SHEET]);
    expect(r.total).toBe(5);
  });

  it('counts repeated tabs once and adds the active view when it has no tab', () => {
    const r = viewsToTile([PLAN0, PLAN0, V3D], SEC);
    expect(r.views).toEqual([SEC, PLAN0, V3D]);
    expect(r.total).toBe(3);
  });

  it('gives just the active view when it is the only tab', () => {
    expect(viewsToTile([PLAN0], PLAN0)).toEqual({ views: [PLAN0], total: 1 });
  });
});

describe('tiledLayout', () => {
  it('two views side by side, the active one on the left and active', () => {
    const l = tiledLayout(single(pane('p1', PLAN0)), [PLAN0, V3D], IDS);
    expect(shape(l.root)).toBe('row(p1,p2)');
    expect(leaves(l.root).map((p) => p.view)).toEqual([PLAN0, V3D]);
    expect(l.activeId).toBe('p1');
    expect(l.maximizedId).toBeNull();
  });

  it('three views: the active one big on the left, two stacked on the right', () => {
    const l = tiledLayout(single(pane('p1', PLAN0)), [PLAN0, V3D, SEC], IDS);
    expect(shape(l.root)).toBe('row(p1,column(p2,p3))');
  });

  it('four views: a 2×2 grid', () => {
    const l = tiledLayout(single(pane('p1', PLAN0)), [PLAN0, V3D, SEC, PLAN1], IDS);
    expect(shape(l.root)).toBe('column(row(p1,p2),row(p3,p4))');
    expect(leaves(l.root).map((p) => p.view)).toEqual([PLAN0, V3D, SEC, PLAN1]);
  });

  it('makes the pane with the active view the active pane, even when another pane was active before', () => {
    const before: PaneLayout = { root: { kind: 'split', direction: 'row', ratio: 0.5, first: leaf(pane('p1', PLAN1)), second: leaf(pane('p2', V3D)) }, activeId: 'p2', maximizedId: 'p2' };
    const l = tiledLayout(before, [V3D, PLAN1, SEC], IDS);
    const active = leaves(l.root).find((p) => p.id === l.activeId);
    expect(active?.view).toEqual(V3D);
    expect(l.maximizedId).toBeNull();
  });

  it('keeps the style and camera of a pane that keeps its place and view', () => {
    const p1 = pane('p1', PLAN0, { style: { thinLines: true }, camera2d: { zoom: 40, center: { x: 1, y: 2 } } });
    const l = tiledLayout(single(p1), [PLAN0, V3D], IDS);
    expect(leaves(l.root)[0]).toBe(p1);
  });

  it('does nothing with fewer than two views', () => {
    const before = single(pane('p1', PLAN0));
    expect(tiledLayout(before, [PLAN0], IDS)).toBe(before);
    expect(tiledLayout(before, [], IDS)).toBe(before);
  });

  it('frees a camera lock that points to a pane that is gone', () => {
    const before: PaneLayout = {
      root: { kind: 'split', direction: 'row', ratio: 0.5, first: leaf(pane('p1', PLAN0)), second: leaf(pane('p2', PLAN1, { sync: { followLevel: true, followSelection: true, lockCameraTo: 'p1' } })) },
      activeId: 'p1',
      maximizedId: null,
    };
    // p1 now shows another view (new pane), p2 keeps its view and its lock to p1, which still exists.
    const kept = tiledLayout(before, [V3D, PLAN1], IDS);
    expect(leaves(kept.root)[1]!.sync.lockCameraTo).toBe('p1');
    const tabbed = tabbedLayout({ ...before, activeId: 'p2' });
    expect(leaves(tabbed.root)[0]!.sync.lockCameraTo).toBeNull();
  });
});

describe('tabbedLayout', () => {
  it('keeps only the active pane, with its style and camera', () => {
    const p2 = pane('p2', V3D, { style: { shadows: true } });
    const before: PaneLayout = { root: { kind: 'split', direction: 'row', ratio: 0.5, first: leaf(pane('p1', PLAN0)), second: leaf(p2) }, activeId: 'p2', maximizedId: null };
    const l = tabbedLayout(before);
    expect(shape(l.root)).toBe('p2');
    expect(leaves(l.root)[0]).toBe(p2);
    expect(l.activeId).toBe('p2');
    expect(isTiled(l)).toBe(false);
    expect(isTiled(before)).toBe(true);
  });

  it('clears the maximized pane and leaves a single-pane layout as it is', () => {
    const before: PaneLayout = { root: { kind: 'split', direction: 'column', ratio: 0.5, first: leaf(pane('p1', PLAN0)), second: leaf(pane('p2', SEC)) }, activeId: 'p1', maximizedId: 'p1' };
    expect(tabbedLayout(before).maximizedId).toBeNull();
    const one = single(pane('p1', PLAN0));
    expect(tabbedLayout(one)).toBe(one);
  });
});
