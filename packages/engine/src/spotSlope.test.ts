import { describe, expect, it } from 'vitest';
import { ProjectStore, createEmptyProject, makeLevel, makeRamp, makeRoof, makeSlab, type StairLanding, type StairRun } from '@hestia/model';
import { planRamp, type RampPlan } from './rampPlan.ts';
import { spotSlopeAt, spotSlopeOfHost } from './spotSlope.ts';

const rect = (x0: number, y0: number, x1: number, y1: number) => [
  { x: x0, y: y0 },
  { x: x1, y: y0 },
  { x: x1, y: y1 },
  { x: x0, y: y1 },
];

function store(): ProjectStore {
  return new ProjectStore(createEmptyProject());
}

describe('Spot Slope: sloped face under a point (plan)', () => {
  it('shed roof: 30 % rising towards +y → arrow points to −y; outside the roof → null', () => {
    const s = store();
    s.exec({ type: 'addRoof', roof: makeRoof({ id: 'r1', typeId: 'rt_ceramica', levelId: 'lv_0', boundary: rect(0, 0, 8, 6), shape: 'shed', slopePercent: 30, dir: { x: 0, y: 1 } }) });
    const hit = spotSlopeAt(s.project, 'lv_0', { x: 4, y: 3 })!;
    expect(hit.hostId).toBe('r1');
    expect(hit.hostKind).toBe('roof');
    expect(hit.slope).toBeCloseTo(0.3, 9);
    expect(hit.down.x).toBeCloseTo(0, 9);
    expect(hit.down.y).toBeCloseTo(-1, 9);
    expect(hit.z).toBeCloseTo(0.9, 9);
    expect(spotSlopeAt(s.project, 'lv_0', { x: 20, y: 3 })).toBeNull();
  });

  it('gable roof: each side points away from the ridge', () => {
    const s = store();
    s.exec({ type: 'addRoof', roof: makeRoof({ id: 'r1', typeId: 'rt_ceramica', levelId: 'lv_0', boundary: rect(0, 0, 8, 6), shape: 'gable', slopePercent: 30, dir: { x: 1, y: 0 } }) });
    const low = spotSlopeAt(s.project, 'lv_0', { x: 4, y: 1 })!;
    const high = spotSlopeAt(s.project, 'lv_0', { x: 4, y: 5 })!;
    expect(low.down.y).toBeCloseTo(-1, 9);
    expect(high.down.y).toBeCloseTo(1, 9);
    expect(low.slope).toBeCloseTo(0.3, 9);
  });

  it('sloped slab: reads percent and direction; a flat slab is not sloped', () => {
    const s = store();
    const typeId = Object.keys(s.project.slabTypes)[0]!;
    s.exec({ type: 'addSlab', slab: makeSlab({ id: 's1', typeId, levelId: 'lv_0', boundary: rect(0, 0, 10, 4), slope: { origin: { x: 0, y: 0 }, dir: { x: 1, y: 0 }, percent: 2 } }) });
    s.exec({ type: 'addSlab', slab: makeSlab({ id: 's2', typeId, levelId: 'lv_0', boundary: rect(20, 0, 30, 4) }) });
    const hit = spotSlopeAt(s.project, 'lv_0', { x: 5, y: 2 })!;
    expect(hit.hostId).toBe('s1');
    expect(hit.slope).toBeCloseTo(0.02, 9);
    expect(hit.down).toEqual({ x: -1, y: -0 });
    expect(spotSlopeAt(s.project, 'lv_0', { x: 25, y: 2 })).toBeNull();
  });

  it('live update: changing the slab slope changes the value read for the same host', () => {
    const s = store();
    const typeId = Object.keys(s.project.slabTypes)[0]!;
    s.exec({ type: 'addSlab', slab: makeSlab({ id: 's1', typeId, levelId: 'lv_0', boundary: rect(0, 0, 10, 4), slope: { origin: { x: 0, y: 0 }, dir: { x: 0, y: 1 }, percent: 5 } }) });
    expect(spotSlopeOfHost(s.project, 's1', { x: 5, y: 2 })!.slope).toBeCloseTo(0.05, 9);
    s.exec({ type: 'updateElements', ids: ['s1'], patch: { slope: { origin: { x: 0, y: 0 }, dir: { x: 0, y: 1 }, percent: 8 } } });
    expect(spotSlopeOfHost(s.project, 's1', { x: 5, y: 2 })!.slope).toBeCloseTo(0.08, 9);
    expect(spotSlopeOfHost(s.project, 'gone', { x: 5, y: 2 })).toBeNull();
  });

  it('ramp: the flight is sloped 1:12 and points back to its start; the highest face wins over a slab below', () => {
    const s = store();
    const type = { ...s.project.rampTypes.rmt_nbr9050! };
    const plan = planRamp({ start: { x: 0, y: 0 }, dir: { x: 1, y: 0 }, H: 0.5, type, shape: 'straight', turn: 'left', width: 1.5, mode: 'slope', slope: 1 / 12 });
    if ('error' in plan) throw new Error(plan.error);
    const comps = (pl: RampPlan): Array<StairRun | StairLanding> =>
      pl.parts.map((x, i) => (x.kind === 'run' ? { id: `c${i}`, kind: 'run', ...x.run } : { id: `c${i}`, kind: 'landing', ...x.landing }));
    s.exec({ type: 'upsertLevel', level: makeLevel({ id: 'lv_top', name: 'Top', elevation: 0.5 }) });
    s.exec({ type: 'addRamp', ramp: makeRamp({ id: 'rp1', typeId: type.id, levelId: 'lv_0', topLevelId: 'lv_top', components: comps(plan), inputMode: 'slope', slopeTarget: 1 / 12 }) });
    const typeId = Object.keys(s.project.slabTypes)[0]!;
    s.exec({ type: 'addSlab', slab: makeSlab({ id: 's1', typeId, levelId: 'lv_0', heightOffset: -0.3, boundary: rect(-2, -3, 10, 3), slope: { origin: { x: 0, y: 0 }, dir: { x: 0, y: 1 }, percent: 1 } }) });
    const hit = spotSlopeAt(s.project, 'lv_0', { x: 3, y: 0 })!;
    expect(hit.hostId).toBe('rp1');
    expect(hit.slope).toBeCloseTo(1 / 12, 6);
    expect(hit.down.x).toBeCloseTo(-1, 9);
  });
});
