import { describe, expect, it } from 'vitest';
import { buildTemplate, ProjectStore, type Command, type Project } from '@hestia/model';
import {
  asStartingView,
  describeStartingView,
  STARTING_VIEW_KEY,
  STARTING_VIEW_PLUGIN,
  startingViewAsOpenView,
  startingViewChoices,
  startingViewExists,
  startingViewKey,
  startingViewOf,
  storedStartingView,
  type StartingView,
} from './startingView.ts';

function storeWith(v: unknown): ProjectStore {
  const store = new ProjectStore(buildTemplate('house2'));
  store.exec({ type: 'setPluginData', pluginId: STARTING_VIEW_PLUGIN, key: STARTING_VIEW_KEY, value: v, schema: 1 } as unknown as Command);
  return store;
}

describe('asStartingView', () => {
  it('accepts every kind of view the project holds', () => {
    expect(asStartingView({ kind: 'plan', levelId: 'lv_0' })).toEqual({ kind: 'plan', levelId: 'lv_0' });
    expect(asStartingView({ kind: 'plan', levelId: 'lv_0', planKind: 'floor' })).toEqual({ kind: 'plan', levelId: 'lv_0' });
    expect(asStartingView({ kind: 'plan', levelId: 'lv_0', planKind: 'roof' })).toEqual({ kind: 'plan', levelId: 'lv_0', planKind: 'roof' });
    expect(asStartingView({ kind: 'plan', levelId: 'lv_0', planKind: 'area', areaPlanId: 'ap_1' })).toEqual({ kind: 'plan', levelId: 'lv_0', planKind: 'area', areaPlanId: 'ap_1' });
    expect(asStartingView({ kind: 'plan', levelId: 'lv_0', planViewId: 'pv_1' })).toEqual({ kind: 'plan', levelId: 'lv_0', planViewId: 'pv_1' });
    expect(asStartingView({ kind: '3d' })).toEqual({ kind: '3d' });
    expect(asStartingView({ kind: '3d', viewId: 'v3_1' })).toEqual({ kind: '3d', viewId: 'v3_1' });
    expect(asStartingView({ kind: 'section', viewId: 'sv_1' })).toEqual({ kind: 'section', viewId: 'sv_1' });
    expect(asStartingView({ kind: 'sheet', sheetId: 'sh_1' })).toEqual({ kind: 'sheet', sheetId: 'sh_1' });
  });

  it('rejects anything else (the value is plain JSON in the file)', () => {
    for (const bad of [null, 'plan', 3, [], { kind: 'render' }, { kind: 'face', elementId: 'x' }, { kind: 'plan' }, { kind: 'plan', levelId: 'lv_0', planKind: 'area' }, { kind: 'plan', levelId: 'lv_0', planKind: 'weird' }, { kind: 'section' }, { kind: 'sheet', sheetId: '' }]) {
      expect(asStartingView(bad)).toBeNull();
    }
  });

  it('drops extra fields', () => {
    expect(asStartingView({ kind: 'section', viewId: 'sv_1', evil: '<script>' })).toEqual({ kind: 'section', viewId: 'sv_1' });
  });
});

describe('starting view in a project', () => {
  it('is the default (null) when nothing was set', () => {
    const p = buildTemplate('house2');
    expect(storedStartingView(p)).toBeNull();
    expect(startingViewOf(p)).toBeNull();
    expect(describeStartingView(p, null)).toMatch(/first floor plan/);
  });

  it('reads back what was set, and clearing it is one undo step', () => {
    const lv = buildTemplate('house2').levels[1]!;
    const store = storeWith({ kind: 'plan', levelId: lv.id });
    expect(startingViewOf(store.project)).toEqual({ kind: 'plan', levelId: lv.id });
    store.exec({ type: 'deletePluginData', pluginId: STARTING_VIEW_PLUGIN, key: STARTING_VIEW_KEY, schema: 1 } as unknown as Command);
    expect(startingViewOf(store.project)).toBeNull();
    store.undo();
    expect(startingViewOf(store.project)).toEqual({ kind: 'plan', levelId: lv.id });
    expect(storeWith({ kind: '3d' }).project.plugins?.data?.[STARTING_VIEW_PLUGIN]?.values?.[STARTING_VIEW_KEY]).toEqual({ kind: '3d' });
  });

  it('falls back to the default when the view was deleted, but still remembers what was set', () => {
    const lv = buildTemplate('house2').levels[1]!;
    const store = storeWith({ kind: 'plan', levelId: 'lv_gone' });
    expect(storedStartingView(store.project)).toEqual({ kind: 'plan', levelId: 'lv_gone' });
    expect(startingViewOf(store.project)).toBeNull();
    const ok = storeWith({ kind: 'plan', levelId: lv.id, planKind: 'roof' });
    expect(startingViewOf(ok.project)).toEqual({ kind: 'plan', levelId: lv.id, planKind: 'roof' });
  });

  it('checks each kind against the project', () => {
    const p = buildTemplate('house2');
    expect(startingViewExists(p, { kind: '3d' })).toBe(true);
    expect(startingViewExists(p, { kind: '3d', viewId: 'nope' })).toBe(false);
    expect(startingViewExists(p, { kind: 'sheet', sheetId: 'nope' })).toBe(false);
    expect(startingViewExists(p, { kind: 'section', viewId: 'nope' })).toBe(false);
    expect(startingViewExists(p, { kind: 'plan', levelId: p.levels[0]!.id, planViewId: 'nope' })).toBe(false);
    expect(startingViewExists(p, { kind: 'plan', levelId: p.levels[0]!.id, planKind: 'area', areaPlanId: 'nope' })).toBe(false);
  });

  it('survives saving and opening the file (it is plain JSON)', () => {
    const lv = buildTemplate('house2').levels[0]!;
    const store = storeWith({ kind: 'plan', levelId: lv.id, planKind: 'roof' });
    const reopened = JSON.parse(JSON.stringify(store.project)) as Project;
    expect(startingViewOf(reopened)).toEqual({ kind: 'plan', levelId: lv.id, planKind: 'roof' });
  });
});

describe('startingViewChoices', () => {
  it('lists plans, roof plans, 3D, sections, elevations and sheets with unique keys', () => {
    const p = buildTemplate('house2');
    const list = startingViewChoices(p);
    const groups = new Set(list.map((c) => c.group));
    expect(groups.has('Floor Plans')).toBe(true);
    expect(groups.has('Roof Plans')).toBe(true);
    expect(groups.has('3D Views')).toBe(true);
    expect(list.filter((c) => c.group === 'Floor Plans' && !('planViewId' in c.view)).map((c) => c.label)).toEqual(p.levels.map((l) => l.name));
    expect(new Set(list.map((c) => c.key)).size).toBe(list.length);
    for (const c of list) {
      expect(startingViewExists(p, c.view)).toBe(true);
      expect(startingViewKey(c.view)).toBe(c.key);
      expect(asStartingView(JSON.parse(JSON.stringify(c.view)))).toEqual(c.view);
    }
    const sections = p.views.filter((v) => v.kind === 'section').length;
    const elevations = p.views.filter((v) => v.kind === 'elevation').length;
    expect(list.filter((c) => c.group === 'Sections')).toHaveLength(sections);
    expect(list.filter((c) => c.group === 'Elevations')).toHaveLength(elevations);
    expect(list.filter((c) => c.group === 'Sheets')).toHaveLength((p.sheets ?? []).length);
  });

  it('describes a chosen view in plain words', () => {
    const p = buildTemplate('house2');
    const l = p.levels[0]!;
    expect(describeStartingView(p, { kind: 'plan', levelId: l.id })).toBe(`Floor Plan: ${l.name}`);
    expect(describeStartingView(p, { kind: 'plan', levelId: l.id, planKind: 'roof' })).toBe(`Roof Plan: ${l.name}`);
    expect(describeStartingView(p, { kind: '3d' })).toBe('3D View: Default 3D');
    expect(describeStartingView(p, { kind: 'section', viewId: 'nope' })).toMatch(/no longer exists/);
  });
});

describe('startingViewAsOpenView', () => {
  it('gives the same tab the editor uses for that view', () => {
    const cases: [StartingView, unknown][] = [
      [{ kind: 'plan', levelId: 'lv_0' }, { kind: 'plan', levelId: 'lv_0' }],
      [{ kind: 'plan', levelId: 'lv_0', planKind: 'roof' }, { kind: 'plan', levelId: 'lv_0', planKind: 'roof' }],
      [{ kind: '3d' }, { kind: '3d' }],
      [{ kind: 'sheet', sheetId: 'sh_1' }, { kind: 'sheet', sheetId: 'sh_1' }],
    ];
    for (const [v, tab] of cases) expect(startingViewAsOpenView(v)).toEqual(tab);
  });
});
