import type { Command, Project } from '@hestia/model';
import { editor } from './controller.ts';
import { activeViewOf, sameView } from './openViews.ts';
import { useUi } from './state.ts';
import { STARTING_VIEW_KEY, STARTING_VIEW_PLUGIN, startingViewAsOpenView, startingViewOf, type StartingView } from './startingView.ts';
import { activateView } from './viewTabActions.ts';

/**
 * Bimline: Starting View, the part that touches the editor. `applyStartingView` runs every time a project is opened
 * (hooked on `editor.load` by `installStartingView`): with a starting view set, that view opens alone in the tabs
 * instead of the first floor plan. Reloading the page (F5) still brings back the views you had open, because the
 * session restore runs after this.
 */

/** Opens the project's starting view, if it has one that still exists. Returns true when it opened it. */
export function applyStartingView(p: Project): boolean {
  const v = startingViewOf(p);
  if (!v) return false;
  const tab = startingViewAsOpenView(v);
  activateView(tab);
  const active = activeViewOf(useUi.getState());
  if (!active || !sameView(active, tab)) return false;
  // Like Revit: only the starting view is open, not the first floor plan as well.
  useUi.setState({ openViews: [tab] });
  return true;
}

let installed = false;

/** Hooks `applyStartingView` on every project open (once). */
export function installStartingView(): void {
  if (installed) return;
  installed = true;
  editor.onProjectOpened(applyStartingView);
}

/** Sets (or clears, with null) the starting view. One undo step. */
export function setStartingView(v: StartingView | null): void {
  const cmd = v
    ? { type: 'setPluginData', pluginId: STARTING_VIEW_PLUGIN, key: STARTING_VIEW_KEY, value: v, schema: 1 }
    : { type: 'deletePluginData', pluginId: STARTING_VIEW_PLUGIN, key: STARTING_VIEW_KEY, schema: 1 };
  editor.store.exec(cmd as unknown as Command, 'Starting View');
}
