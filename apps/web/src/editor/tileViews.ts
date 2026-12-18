import { editor } from './controller.ts';
import { pedirAlerta } from './alertaPrompt.ts';
import { activeViewOf } from './openViews.ts';
import { MAX_PANES, type PaneView } from './panes.ts';
import { PRESET_IDS, usePanes } from './paneStore.ts';
import { useUi } from './state.ts';
import { isTiled, tabbedLayout, tiledLayout, viewsToTile } from './tileLayout.ts';
import { tabOf } from './viewTabActions.ts';

/**
 * View ▸ Windows ▸ Tile (WT) and Tab Views (TW). Tile shows the open view tabs side by side, up to `MAX_PANES` at once;
 * Tab Views goes back to one view at a time. The layout maths is in `tileLayout.ts`.
 */

const say = (s: string): void => useUi.setState({ status: s });

/** Shows the open views side by side. The active view stays active (top left). */
export function tileViews(): void {
  const ui = useUi.getState();
  const active = activeViewOf(ui);
  if (!active || active.kind === 'render') {
    pedirAlerta('The Render view always fills the whole window. Switch to a plan, 3D view, section or sheet first, then click Tile.');
    return;
  }
  const p = editor.project;
  const open = ui.openViews.filter((v): v is PaneView => v.kind !== 'render' && tabOf(p, v) !== null);
  const { views, total } = viewsToTile(open, active);
  if (views.length < 2) {
    pedirAlerta('Only one view is open. Open two or more views first (double-click them in the Project Browser, or use the view tabs), then click Tile to see them side by side.');
    return;
  }
  const { layout, setLayout } = usePanes.getState();
  const next = tiledLayout(layout, views, PRESET_IDS);
  if (next !== layout) setLayout(next);
  say(
    total > views.length
      ? `Tiled ${views.length} of your ${total} open views (Bimline shows up to ${MAX_PANES} at once: the current one and the tabs next to it). Click a view to work in it.`
      : `Tiled ${views.length} views. Click a view to work in it; Tab Views (TW) puts them back in tabs.`,
  );
}

/** One view at a time again: the active view fills the window; the others are still open as tabs. */
export function tabViews(): void {
  const { layout, setLayout } = usePanes.getState();
  if (!isTiled(layout)) {
    say('Already showing one view at a time. Switch views with the tabs above the drawing.');
    return;
  }
  setLayout(tabbedLayout(layout));
  say('Back to one view at a time. The other views are still open in the tabs.');
}
