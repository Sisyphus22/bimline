import { disciplineLabel, sheetOf, view3dViewOf, view3dViewsOf, type Id, type Project } from '@hestia/model';
import type { OpenView } from './openViews.ts';

/**
 * Bimline: Manage ▸ Manage Project ▸ Starting View. The project remembers one view (a plan, a 3D view, a section or
 * elevation, or a sheet) that opens by itself every time the project is opened, like Revit's Starting View. It is kept
 * in the project file (plugin data of 'bimline'), so it travels with the project. No starting view = the default:
 * the first level's floor plan, as before.
 *
 * Pure functions only (no editor): reading, checking and listing. Applying it on open is in `startingViewApply.ts`.
 */

type Lang = Parameters<typeof disciplineLabel>[0];

export const STARTING_VIEW_PLUGIN = 'bimline';
export const STARTING_VIEW_KEY = 'startingView';

/** A view that can be the starting view (the subset of `OpenView` that the project itself holds). */
export type StartingView =
  | { kind: 'plan'; levelId: Id; planKind?: 'roof' | 'area'; areaPlanId?: Id; planViewId?: Id }
  | { kind: '3d'; viewId?: Id }
  | { kind: 'section'; viewId: Id }
  | { kind: 'sheet'; sheetId: Id };

export type StartingViewGroup = 'Floor Plans' | 'Roof Plans' | 'Area Plans' | '3D Views' | 'Sections' | 'Elevations' | 'Sheets';

/** One of each group, in words ("Roof Plan"), so two views with the same name (a level's floor and roof plan) read apart. */
export const STARTING_VIEW_KIND: Record<StartingViewGroup, string> = {
  'Floor Plans': 'Floor Plan', 'Roof Plans': 'Roof Plan', 'Area Plans': 'Area Plan', '3D Views': '3D View', Sections: 'Section', Elevations: 'Elevation', Sheets: 'Sheet',
};

export interface StartingViewChoice {
  /** Stable key (to use as a <select> value). */
  key: string;
  group: StartingViewGroup;
  label: string;
  view: StartingView;
}

const isId = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 200;

/** Shape check of a stored value (it is plain JSON in the project file, so anything could be there). */
export function asStartingView(x: unknown): StartingView | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  switch (o.kind) {
    case 'plan': {
      if (!isId(o.levelId)) return null;
      if (o.planKind === 'area') return isId(o.areaPlanId) ? { kind: 'plan', levelId: o.levelId, planKind: 'area', areaPlanId: o.areaPlanId } : null;
      if (o.planKind === 'roof') return { kind: 'plan', levelId: o.levelId, planKind: 'roof' };
      if (o.planKind !== undefined && o.planKind !== 'floor') return null;
      return isId(o.planViewId) ? { kind: 'plan', levelId: o.levelId, planViewId: o.planViewId } : { kind: 'plan', levelId: o.levelId };
    }
    case '3d':
      return isId(o.viewId) ? { kind: '3d', viewId: o.viewId } : { kind: '3d' };
    case 'section':
      return isId(o.viewId) ? { kind: 'section', viewId: o.viewId } : null;
    case 'sheet':
      return isId(o.sheetId) ? { kind: 'sheet', sheetId: o.sheetId } : null;
    default:
      return null;
  }
}

/** True when the view still exists in the project (its level, plan, section, 3D view or sheet was not deleted). */
export function startingViewExists(p: Project, v: StartingView): boolean {
  switch (v.kind) {
    case 'plan': {
      if (!p.levels.some((l) => l.id === v.levelId)) return false;
      if (v.planKind === 'area') return (p.areaPlans ?? []).some((a) => a.id === v.areaPlanId && a.levelId === v.levelId);
      if (v.planViewId) return (p.planViews ?? []).some((x) => x.id === v.planViewId && x.levelId === v.levelId);
      return true;
    }
    case '3d':
      return !v.viewId || !!view3dViewOf(p, v.viewId);
    case 'section':
      return p.views.some((x) => x.id === v.viewId);
    case 'sheet':
      return !!sheetOf(p, v.sheetId);
  }
}

/** The value stored in the project, as written (shape-checked), or null. It may point to a view that was deleted. */
export function storedStartingView(p: Project): StartingView | null {
  return asStartingView(p.plugins?.data?.[STARTING_VIEW_PLUGIN]?.values?.[STARTING_VIEW_KEY]);
}

/** The starting view to open: the stored one if it still exists; null = default (first floor plan). */
export function startingViewOf(p: Project): StartingView | null {
  const v = storedStartingView(p);
  return v && startingViewExists(p, v) ? v : null;
}

/** Stable key of a starting view (same view = same key). */
export function startingViewKey(v: StartingView): string {
  switch (v.kind) {
    case 'plan':
      return v.planKind === 'area' ? `area:${v.areaPlanId}` : v.planKind === 'roof' ? `roof:${v.levelId}` : v.planViewId ? `planView:${v.planViewId}` : `plan:${v.levelId}`;
    case '3d':
      return v.viewId ? `3d:${v.viewId}` : '3d';
    case 'section':
      return `section:${v.viewId}`;
    case 'sheet':
      return `sheet:${v.sheetId}`;
  }
}

/** The starting view as an open view tab. */
export function startingViewAsOpenView(v: StartingView): OpenView {
  return v.kind === 'plan' && v.planKind === undefined && !v.planViewId ? { kind: 'plan', levelId: v.levelId } : { ...v };
}

/** Every view of the project that can be chosen, grouped like the Project Browser. */
export function startingViewChoices(p: Project, lang: Lang = 'en'): StartingViewChoice[] {
  const out: StartingViewChoice[] = [];
  const add = (group: StartingViewGroup, label: string, view: StartingView): void => {
    out.push({ key: startingViewKey(view), group, label, view });
  };
  const levelName = (id: Id): string => p.levels.find((l) => l.id === id)?.name ?? id;
  for (const l of p.levels) {
    add('Floor Plans', l.name, { kind: 'plan', levelId: l.id });
    for (const pv of p.planViews ?? []) if (pv.levelId === l.id) add('Floor Plans', `${pv.name} (${disciplineLabel(lang, pv.discipline)})`, { kind: 'plan', levelId: l.id, planViewId: pv.id });
  }
  for (const l of p.levels) add('Roof Plans', l.name, { kind: 'plan', levelId: l.id, planKind: 'roof' });
  for (const a of p.areaPlans ?? []) if (p.levels.some((l) => l.id === a.levelId)) add('Area Plans', `${a.name} (${levelName(a.levelId)})`, { kind: 'plan', levelId: a.levelId, planKind: 'area', areaPlanId: a.id });
  add('3D Views', 'Default 3D', { kind: '3d' });
  for (const v of view3dViewsOf(p)) add('3D Views', v.name, { kind: '3d', viewId: v.id });
  for (const v of p.views) if (v.kind === 'section') add('Sections', v.name, { kind: 'section', viewId: v.id });
  for (const v of p.views) if (v.kind === 'elevation') add('Elevations', v.name, { kind: 'section', viewId: v.id });
  for (const s of p.sheets ?? []) add('Sheets', `${s.number} - ${s.name}`, { kind: 'sheet', sheetId: s.id });
  return out;
}

/** Short description of a view for messages, e.g. "Floor Plan: Level 1" or "Sheet: A101 - Plans". */
export function describeStartingView(p: Project, v: StartingView | null, lang: Lang = 'en'): string {
  if (!v) return 'the first floor plan (default)';
  const c = startingViewChoices(p, lang).find((x) => x.key === startingViewKey(v));
  if (!c) return 'a view that no longer exists';
  return `${STARTING_VIEW_KIND[c.group]}: ${c.label}`;
}
