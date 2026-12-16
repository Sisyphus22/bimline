import { describe, expect, it } from 'vitest';
import { createEmptyProject, dimensionGeometry, dimensionPoints, dimensionValue, levelDimensions, ProjectStore } from '@hestia/model';
import { makeEnv, P } from './testEnv.ts';
import { createTool } from './registry.ts';
import { linearAxisFor } from './linearDimensionTool.ts';

const clickAt = (tool: ReturnType<typeof createTool>, x: number, y: number): void => {
  tool.move(P(x, y));
  tool.click(P(x, y));
};

function setup(options: Record<string, unknown> = {}) {
  const store = new ProjectStore(createEmptyProject());
  const made = makeEnv(store);
  Object.assign(made.env.options(), options);
  const tool = createTool('linearDimension', made.env);
  tool.start();
  return { ...made, tool };
}

describe('linearAxisFor', () => {
  const pts = [{ x: 0, y: 0 }, { x: 4, y: 3 }];
  it('above or below the points → horizontal; beside them → vertical', () => {
    expect(linearAxisFor(pts, { x: 2, y: 5 })).toBe('horizontal');
    expect(linearAxisFor(pts, { x: 2, y: -2 })).toBe('horizontal');
    expect(linearAxisFor(pts, { x: 6, y: 1 })).toBe('vertical');
    expect(linearAxisFor(pts, { x: -1, y: 2 })).toBe('vertical');
  });
  it('keeps the previous direction in a corner or between the points', () => {
    expect(linearAxisFor(pts, { x: 6, y: 5 }, 'vertical')).toBe('vertical');
    expect(linearAxisFor(pts, { x: 2, y: 1 }, 'horizontal')).toBe('horizontal');
    expect(linearAxisFor(pts, { x: 2, y: 1 })).toBe('horizontal'); // longer side the first time
  });
  it('points sharing an axis can only be measured the other way', () => {
    expect(linearAxisFor([{ x: 1, y: 0 }, { x: 1, y: 5 }], { x: 1, y: 9 })).toBe('vertical');
    expect(linearAxisFor([{ x: 0, y: 2 }, { x: 5, y: 2 }], { x: 9, y: 2 })).toBe('horizontal');
  });
});

describe('Linear dimension tool', () => {
  it('cursor above → horizontal dimension of the X distance, line at the cursor', () => {
    const { store, tool } = setup();
    clickAt(tool, 0, 0);
    clickAt(tool, 4, 3);
    clickAt(tool, 2, 5);
    const dims = levelDimensions(store.project, 'lv_0');
    expect(dims).toHaveLength(1);
    const d = dims[0]!;
    expect(d.mode).toBe('horizontal');
    expect(dimensionValue(store.project, d)).toBeCloseTo(4, 6);
    // The real second point is kept; the dimension line sits at y = 5.
    expect(d.b).toEqual({ x: 4, y: 3 });
    const pts = dimensionPoints(store.project, d);
    const g = dimensionGeometry(pts.a, pts.b, d.offset, 0.1, undefined, undefined, { witnessB: pts.witnessB });
    expect(g.line[0].y).toBeCloseTo(5, 6);
    expect(g.line[1].y).toBeCloseTo(5, 6);
    // Each extension line starts near its own point (not on the projected one).
    expect(g.extensions[0][0].y).toBeGreaterThan(0);
    expect(g.extensions[0][0].y).toBeLessThan(0.5);
    expect(g.extensions[1][0].y).toBeGreaterThan(3);
    expect(g.extensions[1][0].y).toBeLessThan(3.5);
    expect(g.extensions[1][1].y).toBeGreaterThan(5);
  });

  it('cursor to the side → vertical dimension of the Y distance', () => {
    const { store, tool } = setup();
    clickAt(tool, 0, 0);
    clickAt(tool, 4, 3);
    clickAt(tool, 7, 1);
    const d = levelDimensions(store.project, 'lv_0')[0]!;
    expect(d.mode).toBe('vertical');
    expect(dimensionValue(store.project, d)).toBeCloseTo(3, 6);
    const pts = dimensionPoints(store.project, d);
    const g = dimensionGeometry(pts.a, pts.b, d.offset, 0.1, undefined, undefined, { witnessB: pts.witnessB });
    expect(g.line[0].x).toBeCloseTo(7, 6);
    expect(g.line[1].x).toBeCloseTo(7, 6);
  });

  it('Space swaps the direction while placing', () => {
    const { store, tool } = setup();
    clickAt(tool, 0, 0);
    clickAt(tool, 4, 3);
    tool.move(P(2, 5));
    tool.space?.();
    tool.move(P(2, 5));
    tool.click(P(2, 5));
    const d = levelDimensions(store.project, 'lv_0')[0]!;
    expect(d.mode).toBe('vertical');
    expect(dimensionValue(store.project, d)).toBeCloseTo(3, 6);
  });

  it('a dimension line between the points: both extension lines reach it from their own side', () => {
    const { store, tool } = setup();
    clickAt(tool, 0, 0);
    clickAt(tool, 4, 3);
    tool.move(P(2, 5)); // horizontal first
    clickAt(tool, 2, 1.5); // between the points: keeps horizontal
    const d = levelDimensions(store.project, 'lv_0')[0]!;
    expect(d.mode).toBe('horizontal');
    const pts = dimensionPoints(store.project, d);
    const g = dimensionGeometry(pts.a, pts.b, d.offset, 0.1, undefined, undefined, { witnessB: pts.witnessB });
    expect(g.line[0].y).toBeCloseTo(1.5, 6);
    expect(g.extensions[0][1].y).toBeGreaterThan(1.5); // from y=0 upwards, past the line
    expect(g.extensions[1][1].y).toBeLessThan(1.5); // from y=3 downwards, past the line
  });

  it('points on one vertical line cannot become a horizontal dimension', () => {
    const { store, tool } = setup();
    clickAt(tool, 1, 0);
    clickAt(tool, 1, 4);
    tool.move(P(1, 6));
    tool.space?.();
    clickAt(tool, 3, 2);
    const d = levelDimensions(store.project, 'lv_0')[0]!;
    expect(d.mode).toBe('vertical');
    expect(dimensionValue(store.project, d)).toBeCloseTo(4, 6);
  });

  it('continuous string: one straight line of horizontal dimensions over points at different heights', () => {
    const { store, tool } = setup({ dimensionString: 'continuous' });
    clickAt(tool, 0, 0);
    clickAt(tool, 3, 1);
    clickAt(tool, 5, -1);
    tool.move(P(2, 4));
    tool.confirm();
    clickAt(tool, 2, 4);
    const dims = levelDimensions(store.project, 'lv_0');
    expect(dims).toHaveLength(2);
    const values = dims.map((d) => dimensionValue(store.project, d)).sort((a, b) => a - b);
    expect(values[0]).toBeCloseTo(2, 6);
    expect(values[1]).toBeCloseTo(3, 6);
    for (const d of dims) {
      expect(d.mode).toBe('horizontal');
      const pts = dimensionPoints(store.project, d);
      const g = dimensionGeometry(pts.a, pts.b, d.offset, 0.1);
      expect(g.line[0].y).toBeCloseTo(4, 6);
      expect(g.line[1].y).toBeCloseTo(4, 6);
    }
  });
});
