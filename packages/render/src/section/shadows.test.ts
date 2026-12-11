import { describe, expect, it } from 'vitest';
import { areaOf, castShadows } from './shadows.ts';

const box = (x0: number, y0: number, x1: number, y1: number) => [[[{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }]]];

describe('cast shadows in sections and elevations', () => {
  it('an eave 0.6 m in front of a wall shades a band under it, moved right and down by 0.6', () => {
    const wall = { polygons: box(0, 0, 6, 3), depth: 1 };
    const eave = { polygons: box(-0.5, 3, 6.5, 3.2), depth: 0.4 };
    const [shade] = castShadows([eave], [wall], 'left');
    expect(shade).toBeDefined();
    // The eave moved by (0.6, -0.6) covers z 2.4..2.6 over the wall, from x 0.1 to 6.
    expect(areaOf(shade!)).toBeCloseTo(0.2 * 5.9, 1);
  });
  it('a sloped roof face only shades with its eave: a band, not a wedge', () => {
    const wall = { polygons: box(0, 0, 6, 3), depth: 1 };
    // Hip end seen from the front: eave at z 3 is 0.5 m in front of the wall, and it slopes back 1 m per metre up.
    const roof = { polygons: [[[{ x: -0.5, y: 3 }, { x: 6.5, y: 3 }, { x: 3, y: 5 }]]], depth: 0.5, plane: { c: -2.5, a: 0, b: 1 } };
    const [shade] = castShadows([roof], [wall], 'left');
    expect(shade).toBeDefined();
    const ys = shade!.flat(2).map((p) => p.y);
    expect(Math.min(...ys)).toBeCloseTo(2.5);
    expect(Math.max(...ys)).toBeCloseTo(3);
  });
  it('things far in front cast nothing (only local relief)', () => {
    expect(castShadows([{ polygons: box(0, 0, 1, 1), depth: 0 }], [{ polygons: box(0, 0, 6, 3), depth: 5 }])).toHaveLength(0);
  });
  it('nothing behind casts on something in front', () => {
    expect(castShadows([{ polygons: box(0, 0, 1, 1), depth: 3 }], [{ polygons: box(0, 0, 1, 1), depth: 1 }])).toHaveLength(0);
  });
  it('sun from the right moves the shadow left', () => {
    const wall = { polygons: box(0, 0, 6, 3), depth: 1 };
    const post = { polygons: box(2, 0, 2.2, 3), depth: 0.5 };
    const [l] = castShadows([post], [wall], 'left');
    const [r] = castShadows([post], [wall], 'right');
    const minX = (m: typeof l) => Math.min(...m!.flat(2).map((p) => p.x));
    expect(minX(l)).toBeCloseTo(2.5);
    expect(minX(r)).toBeCloseTo(1.5);
  });
});

// ---- on a real elevation: a box of walls with windows (the window glass sits back from the wall face) ----
import { computeSection } from '@hestia/engine';
import { ProjectStore, createEmptyProject, makeWall } from '@hestia/model';
import { LIGHT } from '../plan/types.ts';
import { buildSectionDrawList } from './build.ts';

function elevation(castShadows?: boolean) {
  const store = new ProjectStore(createEmptyProject());
  const walls: Array<[number, number, number, number]> = [[0, 0, 6, 0], [6, 0, 6, 4], [6, 4, 0, 4], [0, 4, 0, 0]];
  walls.forEach(([ax, ay, bx, by], i) => store.exec({ type: 'addWall', wall: makeWall({ id: `w${i}`, a: { x: ax, y: ay }, b: { x: bx, y: by }, typeId: 'wt_alv14', levelId: 'lv_0', height: 2.8 }) }));
  store.exec({ type: 'addOpening', opening: { id: 'j1', kind: 'window', typeId: 'ot_j120', hostId: 'w0', offset: 3, flipHand: false, flipFacing: false, sillOverride: null, mark: '' } });
  if (castShadows !== undefined) store.exec({ type: 'setSectionGraphics', patch: { castShadows } });
  const p = store.project;
  return buildSectionDrawList({ project: p, section: computeSection(p, { a: { x: -1, y: -3 }, b: { x: 7, y: -3 }, depth: 12 }), viewport: { cx: 3, cy: 1.5, zoom: 60, width: 800, height: 600 }, theme: LIGHT, dark: false, showGrid: false });
}
const shadowFills = (d: ReturnType<typeof elevation>) => d.fills.filter((f) => f.color === '#1e2630' && f.alpha === 0.2);

describe('shadows on an elevation', () => {
  it('the window reveal throws a shadow on the window, on by default', () => {
    expect(shadowFills(elevation()).length).toBeGreaterThan(0);
  });
  it('can be switched off for sections and elevations', () => {
    expect(shadowFills(elevation(false))).toHaveLength(0);
  });
});
