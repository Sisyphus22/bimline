import { describe, expect, it } from 'vitest';
import { angularDimensionGeometry, createEmptyProject, dimensionText, dimensionValue, dimensionIssue, levelDimensions, makeWall, ProjectStore, unitsOf, type Wall } from '@hestia/model';
import { curveRefsOfLevel, frameOfWall, resolveAngularDimension } from '@hestia/engine';
import { makeEnv, P } from './testEnv.ts';
import { createTool } from './registry.ts';

const clickAt = (tool: ReturnType<typeof createTool>, x: number, y: number): void => {
  tool.move(P(x, y));
  tool.click(P(x, y));
};

/** Curved wall from (−3,0) to (3,0) bulging up by 1 m: a circle of radius 5 centred at (0,−4). */
function curvedWall(): ProjectStore {
  const store = new ProjectStore(createEmptyProject());
  store.exec({ type: 'addWall', wall: makeWall({ id: 'w1', typeId: 'wt_alv14', levelId: 'lv_0', a: { x: -3, y: 0 }, b: { x: 3, y: 0 }, sag: 1 }) });
  return store;
}

/** Radius of the wall's centre line (location line moved to the middle of the wall). */
const centreRadius = (store: ProjectStore): number => {
  const f = frameOfWall(store.project, 'w1')!;
  return f.arc!.radius + f.arc!.k * f.sMid;
};

describe('Radial, Diameter and Arc Length dimensions', () => {
  it('lists the faces and the centre line of a curved wall', () => {
    const store = curvedWall();
    const curves = curveRefsOfLevel(store.project, 'lv_0');
    expect(curves.map((c) => c.key).sort()).toEqual(['w1:centro', 'w1:face:hi', 'w1:face:lo']);
    for (const c of curves) {
      expect(c.center.x).toBeCloseTo(0, 6);
      expect(c.center.y).toBeCloseTo(-4, 6);
    }
    const radii = curves.map((c) => c.radius).sort((a, b) => a - b);
    expect(radii[2]! - radii[0]!).toBeCloseTo(frameOfWall(store.project, 'w1')!.thickness, 6);
  });

  it('Radial: click the wall, then place; shows R and the radius', () => {
    const store = curvedWall();
    const { env } = makeEnv(store);
    const tool = createTool('radialDimension', env);
    tool.start();
    const r = centreRadius(store);
    clickAt(tool, 0, -4 + r);
    clickAt(tool, 2, 0);
    const dims = levelDimensions(store.project, 'lv_0');
    expect(dims).toHaveLength(1);
    const d = dims[0]!;
    expect(d.angular?.measure).toBe('radius');
    expect(d.angular?.refA).toBe('w1:centro');
    expect(dimensionIssue(d)).toBeNull();
    expect(dimensionValue(store.project, d)).toBeCloseTo(r, 3);
    expect(dimensionText(store.project, d, unitsOf(store.project))).toMatch(/^R /);
    const g = angularDimensionGeometry(d)!;
    expect(g.arc).toHaveLength(2);
    expect(Math.hypot(g.end.x - 0, g.end.y + 4)).toBeCloseTo(r, 6);
    // The leader points towards the placement click.
    expect(g.end.x).toBeGreaterThan(0);
  });

  it('Diameter: shows Ø and twice the radius, line across the circle', () => {
    const store = curvedWall();
    const { env } = makeEnv(store);
    const tool = createTool('diameterDimension', env);
    tool.start();
    const r = centreRadius(store);
    clickAt(tool, 0, -4 + r);
    clickAt(tool, 0, 3);
    const d = levelDimensions(store.project, 'lv_0')[0]!;
    expect(d.angular?.measure).toBe('diameter');
    expect(dimensionValue(store.project, d)).toBeCloseTo(2 * r, 3);
    expect(dimensionText(store.project, d, unitsOf(store.project))).toMatch(/^Ø /);
    const g = angularDimensionGeometry(d)!;
    expect(Math.hypot(g.end.x - g.start.x, g.end.y - g.start.y)).toBeCloseTo(2 * r, 6);
  });

  it('Arc Length: measures along the arc, drawn at the distance chosen with the cursor', () => {
    const store = curvedWall();
    const { env } = makeEnv(store);
    const tool = createTool('arcLengthDimension', env);
    tool.start();
    const r = centreRadius(store);
    clickAt(tool, 0, -4 + r);
    clickAt(tool, 0, 2);
    const d = levelDimensions(store.project, 'lv_0')[0]!;
    expect(d.angular?.measure).toBe('arcLength');
    const sweep = 2 * Math.asin(3 / 5);
    expect(dimensionValue(store.project, d)).toBeCloseTo(r * sweep, 2);
    expect(dimensionIssue(d)).toBeNull();
    const g = angularDimensionGeometry(d)!;
    for (const q of g.arc) expect(Math.hypot(q.x, q.y + 4)).toBeCloseTo(6, 6);
    // Two radial extension lines join the wall ends to the dimension arc.
    expect(g.extensions).toHaveLength(2);
    // The value sits outside the dimension arc.
    expect(Math.hypot(g.textAt.x, g.textAt.y + 4)).toBeGreaterThan(6);
  });

  it('follows the wall when its curve changes', () => {
    const store = curvedWall();
    const { env } = makeEnv(store);
    const tool = createTool('radialDimension', env);
    tool.start();
    clickAt(tool, 0, -4 + centreRadius(store));
    clickAt(tool, 1, 1);
    const d = levelDimensions(store.project, 'lv_0')[0]!;
    const w1 = store.project.elements['w1'] as Wall;
    // Sag of 3 m on a 6 m chord: a half circle of radius 3 around the origin.
    const changed = { ...store.project, elements: { ...store.project.elements, w1: { ...w1, sag: 3 } } };
    const resolved = resolveAngularDimension(changed, 'lv_0', d);
    expect(resolved.angular!.center.y).toBeCloseTo(0, 6);
    expect(dimensionValue(changed, resolved)).toBeCloseTo(3, 1);
  });

  it('measures an arc detail line, including a half circle', () => {
    const store = new ProjectStore(createEmptyProject());
    store.exec({ type: 'addDetailLine', levelId: 'lv_0', item: { id: 'dl1', a: { x: 2, y: 0 }, b: { x: -2, y: 0 }, sag: 2 } });
    const { env } = makeEnv(store);
    const tool = createTool('arcLengthDimension', env);
    tool.start();
    clickAt(tool, 0, -2);
    clickAt(tool, 0, -3);
    const d = levelDimensions(store.project, 'lv_0')[0]!;
    expect(d.angular?.refA).toBe('dl1:detalhe');
    expect(dimensionValue(store.project, d)).toBeCloseTo(Math.PI * 2, 2);
    const g = angularDimensionGeometry(d)!;
    // The dimension arc is on the same side as the line (below the chord), not the opposite half.
    const mid = g.arc[Math.floor(g.arc.length / 2)]!;
    expect(mid.y).toBeLessThan(-2.9);
  });

  it('does nothing when the click is not on a curve', () => {
    const store = new ProjectStore(createEmptyProject());
    store.exec({ type: 'addWall', wall: makeWall({ id: 'w1', typeId: 'wt_alv14', levelId: 'lv_0', a: { x: -3, y: 0 }, b: { x: 3, y: 0 } }) });
    const { env } = makeEnv(store);
    const tool = createTool('radialDimension', env);
    tool.start();
    clickAt(tool, 0, 0);
    clickAt(tool, 1, 1);
    expect(levelDimensions(store.project, 'lv_0')).toHaveLength(0);
  });
});
