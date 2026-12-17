import { describe, expect, it } from 'vitest';
import { createEmptyProject, formatSpotSlope, makeSlab, ProjectStore, type SpotAnnotation } from '@hestia/model';
import { spotSlopeGeometry } from './extraAnnotations.ts';

const rect = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 4 }, { x: 0, y: 4 }];

function project(percent: number) {
  const s = new ProjectStore(createEmptyProject('en'));
  const typeId = Object.keys(s.project.slabTypes)[0]!;
  s.exec({ type: 'addSlab', slab: makeSlab({ id: 's1', typeId, levelId: 'lv_0', boundary: rect, slope: { origin: { x: 0, y: 0 }, dir: { x: 1, y: 0 }, percent } }) });
  return s.project;
}

const spot = (extra: Partial<SpotAnnotation> = {}): SpotAnnotation => ({
  id: 'sp1', kind: 'slope', target: { x: 5, y: 2 }, at: { x: 5, y: 2 }, slope: 0.02, slopeDir: { x: -1, y: 0 }, hostId: 's1', ...extra,
});

describe('formatSpotSlope', () => {
  const p = createEmptyProject('en');
  it('percent, degrees and 1:x ratio', () => {
    expect(formatSpotSlope(p, 1 / 12, 'percent')).toMatch(/^8[.,]33%$/);
    expect(formatSpotSlope(p, 1, 'degrees')).toMatch(/^45[.,]00°$/);
    expect(formatSpotSlope(p, 1 / 12, 'ratio')).toBe('1:12');
    expect(formatSpotSlope(p, 0.3, 'ratio')).toMatch(/^1:3[.,]3$/);
    expect(formatSpotSlope(p, 0.3)).toMatch(/30/); // project units (percent by default)
  });
});

describe('spotSlopeGeometry', () => {
  it('plan: reads the live slope of the host, arrow of 14 paper-mm centred on `at`, pointing down', () => {
    const p = project(5); // the slab is now 5 %, the stored value says 2 %
    const g = spotSlopeGeometry(p, spot(), 100, false)!;
    expect(g.live).toBe(true);
    expect(g.slope).toBeCloseTo(0.05, 9);
    expect(Math.hypot(g.tip.x - g.tail.x, g.tip.y - g.tail.y)).toBeCloseTo(1.4, 9); // 14 mm × 1:100
    expect(g.tip.x).toBeLessThan(g.tail.x); // down = −x
    expect(g.textAt.y).toBeGreaterThan(2); // text above the arrow
    expect(g.textRotation).toBeCloseTo(0, 9);
  });

  it('arrow up flips the arrow; the format changes only the text', () => {
    const p = project(5);
    const g = spotSlopeGeometry(p, spot({ slopeArrowUp: true, slopeFormat: 'ratio' }), 100, false)!;
    expect(g.tip.x).toBeGreaterThan(g.tail.x);
    expect(g.text).toBe('1:20');
  });

  it('host gone → the stored value; section → always the stored value, lifted above the line', () => {
    const p = project(5);
    const gone = spotSlopeGeometry(p, spot({ hostId: 'nope' }), 100, false)!;
    expect(gone.live).toBe(false);
    expect(gone.slope).toBeCloseTo(0.02, 9);
    const sec = spotSlopeGeometry(p, spot({ hostId: undefined, slope: 0.5, slopeDir: { x: -0.894427191, y: -0.447213595 } }), 50, true)!;
    expect(sec.slope).toBeCloseTo(0.5, 9);
    const mid = { x: (sec.tip.x + sec.tail.x) / 2, y: (sec.tip.y + sec.tail.y) / 2 };
    expect(mid.y).toBeGreaterThan(2); // offset above the sloped line
    expect(spotSlopeGeometry(p, spot({ hostId: undefined, slope: undefined }), 100, true)).toBeNull();
  });
});
