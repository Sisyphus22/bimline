import { describe, expect, it } from 'vitest';
import { createEmptyProject, makeRoof, ProjectStore } from '@hestia/model';
import { clickAt, makeEnv, tool } from './testEnv.ts';
import { sectionLineSlope } from './spotSlopeTool.ts';

const R86 = [{ x: 0, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 6 }, { x: 0, y: 6 }];

describe('sectionLineSlope', () => {
  it('rise over run and the unit vector towards the lower end, whichever end is clicked first', () => {
    const a = sectionLineSlope({ x: 0, y: 0 }, { x: 4, y: 1 })!;
    expect(a.slope).toBeCloseTo(0.25, 12);
    expect(a.down.x).toBeLessThan(0);
    expect(a.down.y).toBeLessThan(0);
    expect(Math.hypot(a.down.x, a.down.y)).toBeCloseTo(1, 12);
    const b = sectionLineSlope({ x: 4, y: 1 }, { x: 0, y: 0 })!;
    expect(b.slope).toBeCloseTo(0.25, 12);
    expect(b.down).toEqual(a.down);
  });
  it('flat and vertical lines have no spot slope', () => {
    expect(sectionLineSlope({ x: 0, y: 2 }, { x: 5, y: 2 })).toBeNull();
    expect(sectionLineSlope({ x: 1, y: 0 }, { x: 1, y: 3 })).toBeNull();
  });
});

describe('Spot Slope tool (plan)', () => {
  function setup() {
    const store = new ProjectStore(createEmptyProject());
    store.exec({ type: 'addRoof', roof: makeRoof({ id: 'r1', typeId: 'rt_ceramica', levelId: 'lv_0', boundary: R86, shape: 'shed', slopePercent: 30, dir: { x: 0, y: 1 } }) });
    const { env } = makeEnv(store);
    return { store, t: tool('spotSlope', env) };
  }

  it('one click on a roof places a slope annotation linked to it, pointing down the slope', () => {
    const { store, t } = setup();
    clickAt(t, 4, 3);
    const spots = store.project.levels.find((l) => l.id === 'lv_0')!.spots ?? [];
    expect(spots).toHaveLength(1);
    const s = spots[0]!;
    expect(s.kind).toBe('slope');
    expect(s.hostId).toBe('r1');
    expect(s.slope).toBeCloseTo(0.3, 9);
    expect(s.slopeDir!.y).toBeCloseTo(-1, 9);
    expect(s.at).toEqual(s.target);
  });

  it('a click where nothing is sloped places nothing', () => {
    const { store, t } = setup();
    clickAt(t, 20, 20);
    expect(store.project.levels.find((l) => l.id === 'lv_0')!.spots ?? []).toHaveLength(0);
  });

  it('the preview shows the arrow and the value while hovering the roof', () => {
    const { t } = setup();
    t.move({ raw: { x: 4, y: 3 }, shift: false, ctrl: false, alt: false });
    const label = t.preview().find((i) => i.kind === 'label');
    expect(label && 'text' in label ? label.text : '').toMatch(/30/);
    expect(t.preview().some((i) => i.kind === 'highlight')).toBe(true);
  });
});
