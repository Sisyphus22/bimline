import { describe, expect, it } from 'vitest';
import { PluginIdIssuer, ProjectStore, applyPluginBatch, createEmptyProject, makeBeam, makeColumn, makeFooting } from '@hestia/model';
import { DEFAULT_PLATE, DEFAULT_REBAR, basePlateCommands, rebarCommands } from './detailing.ts';

const PID = 'Rebar';

function setup() {
  const store = new ProjectStore(createEmptyProject('en'));
  const lv = store.project.levels[0]!.id;
  store.exec({ type: 'addColumn', column: makeColumn({ id: 'c1', typeId: 'ct_conc_30x30', levelId: lv, at: { x: 0, y: 0 }, mark: 'C1' }) } as never);
  store.exec({ type: 'addColumn', column: makeColumn({ id: 'c2', typeId: 'ct_steel_w250', levelId: lv, at: { x: 5, y: 0 }, mark: 'C2' }) } as never);
  store.exec({ type: 'addColumn', column: makeColumn({ id: 'c3', typeId: 'ct_round_30', levelId: lv, at: { x: 0, y: 5 } }) } as never);
  store.exec({ type: 'addBeam', beam: makeBeam({ id: 'b1', typeId: 'bt_conc_20x50', levelId: lv, a: { x: 0, y: 0 }, b: { x: 5, y: 0 }, zOffset: 2.8 }) } as never);
  store.exec({ type: 'addFooting', footing: makeFooting({ id: 'f1', typeId: 'ft_iso_100x100', levelId: lv, at: { x: 0, y: 0 } }) } as never);
  const issuer = new PluginIdIssuer();
  const newId = () => issuer.issue(PID, 'rb');
  const opts = (commands: unknown[]) => ({ pluginId: PID, label: 'Rebar', commands, isIssuedId: (id: string) => issuer.has(PID, id) });
  return { store, newId, opts };
}

describe('Concrete: rebar', () => {
  it('reinforces concrete columns, beams and footings, skips steel, and applies as one step', () => {
    const { store, newId, opts } = setup();
    const r = rebarCommands(store.project, ['c1', 'c2', 'c3', 'b1', 'f1'], DEFAULT_REBAR, newId);
    expect(r.made).toBe(4);
    expect(r.skipped.join()).toMatch(/not concrete/);
    for (const c of r.commands as Array<{ generic: { mesh: { positions: number[]; indices: number[] } } }>) {
      expect(c.generic.mesh.indices.length % 3).toBe(0);
      expect(Math.max(...c.generic.mesh.indices)).toBeLessThan(c.generic.mesh.positions.length / 3);
    }
    const before = Object.keys(store.project.elements).length;
    expect(applyPluginBatch(store, opts(r.commands)).ok).toBe(true);
    expect(Object.keys(store.project.elements).length).toBe(before + 4);
    // the column bars stay inside the 30×30 column
    const col = Object.values(store.project.elements).find((e) => e.kind === 'generic' && (e as { name: string }).name.startsWith('Rebar C1')) as unknown as { mesh: { positions: number[] } };
    const xs = col.mesh.positions.filter((_, i) => i % 3 === 0);
    expect(Math.max(...xs.map(Math.abs))).toBeLessThan(0.15);
  });
});

describe('Steel: base plate and anchor bolts', () => {
  it('adds a plate and bolts under steel columns only', () => {
    const { store, newId, opts } = setup();
    const r = basePlateCommands(store.project, ['c1', 'c2'], DEFAULT_PLATE, newId);
    expect(r.made).toBe(1);
    expect(r.commands).toHaveLength(2);
    expect(applyPluginBatch(store, opts(r.commands)).ok).toBe(true);
  });
});
