import { layoutTreeOps } from './layoutTree.ts';
import { sameView } from './openViews.ts';
import { MAX_PANES, findPane, leaves, type LayoutNode, type Pane, type PaneId, type PaneLayout, type PaneView } from './panes.ts';

/**
 * View ▸ Windows ▸ Tile and Tab Views (Revit: WT / TW), as pure functions over the pane layout (`panes.ts`).
 * Tile shows the open view tabs side by side; Tab Views goes back to one view at a time, the others staying as tabs.
 * Nothing here touches a store: `tileViews.ts` reads the app state and applies the result.
 */

/** Which open views Tile shows, and how many were open (so the caller can say when some did not fit). */
export interface TileChoice {
  views: PaneView[];
  total: number;
}

/**
 * Views to tile: the active one first, then the other open tabs in tab order, starting with the tab after the active
 * one and wrapping round (so the neighbours of the current tab win when there are more than `max`). Repeated tabs
 * count once; an active view that has no tab (it can happen while a tab is closing) still comes first.
 */
export function viewsToTile(open: readonly PaneView[], active: PaneView, max: number = MAX_PANES): TileChoice {
  const list: PaneView[] = [];
  for (const v of open) if (!list.some((x) => sameView(x, v))) list.push(v);
  const i = list.findIndex((v) => sameView(v, active));
  const ordered = i < 0 ? [active, ...list] : [active, ...list.slice(i + 1), ...list.slice(0, i)];
  return { views: ordered.slice(0, Math.max(1, max)), total: ordered.length };
}

/** A pane locked to a pane that is no longer in the layout is set free (its camera would follow nothing). */
function dropDeadLocks(l: PaneLayout): PaneLayout {
  const ids = new Set(leaves(l.root).map((p) => p.id));
  const fix = (n: LayoutNode): LayoutNode => {
    if (n.kind === 'leaf') {
      const lock = n.pane.sync.lockCameraTo;
      return lock !== null && (!ids.has(lock) || lock === n.pane.id) ? { kind: 'leaf', pane: { ...n.pane, sync: { ...n.pane.sync, lockCameraTo: null } } } : n;
    }
    const first = fix(n.first);
    const second = fix(n.second);
    return first === n.first && second === n.second ? n : { ...n, first, second };
  };
  const root = fix(l.root);
  return root === l.root ? l : { ...l, root };
}

/**
 * Layout that shows `views` side by side: 2 → two columns, 3 → the first one big on the left and two stacked on the
 * right, 4 → a 2×2 grid. The first view (the active one) is the active pane, and nothing is maximized. A pane that
 * already had the same id and view keeps its style and camera. Fewer than two views: the same layout back.
 */
export function tiledLayout(l: PaneLayout, views: readonly PaneView[], ids: readonly PaneId[]): PaneLayout {
  if (views.length < 2 || ids.length < 2) return l;
  const next = layoutTreeOps.applyPreset(l, 'grid', views, ids);
  if (next === l) return l;
  const first = leaves(next.root).find((p) => sameView(p.view, views[0]!));
  return dropDeadLocks({ ...next, activeId: first?.id ?? next.activeId, maximizedId: null });
}

/**
 * Back to one view at a time: only the active pane stays (with its style and camera); the views of the other panes are
 * still open as tabs. A layout that already has one pane comes back unchanged.
 */
export function tabbedLayout(l: PaneLayout): PaneLayout {
  if (leaves(l.root).length < 2) return l;
  const active: Pane | null = findPane(l, l.activeId) ?? leaves(l.root)[0] ?? null;
  if (!active) return l;
  return dropDeadLocks({ root: { kind: 'leaf', pane: active }, activeId: active.id, maximizedId: null });
}

/** The layout is showing more than one view. */
export const isTiled = (l: PaneLayout): boolean => leaves(l.root).length > 1;
