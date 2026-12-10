import { describe, expect, it } from 'vitest';
import { areaRebarGeneric, beamSystemLines, equivalentDiameter, offsetPath, pointGeneric, routeOf, runGenerics, trussGeneric } from './build.ts';
import { BUILTINS } from './catalog.ts';

const look = { name: 'Duct', color: '#888', ifc: 'IFCDUCTSEGMENT' };
const V = { w: 400, h: 300, d: 100, z: 2.8, count: 1, spacing: 150 };

describe('built-in model tools', () => {
  it('a duct along an L route is one element with a joint and keeps its route', () => {
    const [g, ...rest] = runGenerics(look, 'rect', V, [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 3 }], 'L1', 0);
    expect(rest).toHaveLength(0);
    expect(g!.mesh.indices.length).toBeGreaterThan(0);
    const zs = g!.mesh.positions.filter((_, i) => i % 3 === 2);
    expect(Math.min(...zs)).toBeCloseTo(2.65);
    expect(Math.max(...zs)).toBeCloseTo(2.95);
    expect(routeOf(g!.ifcProperties)).toEqual([{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 3 }]);
    expect(g!.ifcProperties!.find((p) => p.name === 'Length')!.value).toBe(8);
  });
  it('parallel pipes make one element per pipe, side by side', () => {
    const gs = runGenerics(look, 'round', { ...V, d: 50, count: 3, spacing: 150 }, [{ x: 0, y: 0 }, { x: 4, y: 0 }], 'L1', 3);
    expect(gs).toHaveLength(3);
    const ys = gs.map((g) => g.outline!.reduce((s, p) => s + p.y, 0) / g.outline!.length);
    expect(ys[0]).toBeCloseTo(-0.15);
    expect(ys[2]).toBeCloseTo(0.15);
  });
  it('offsets a corner by intersecting the sides', () => {
    const o = offsetPath([{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }], 1);
    expect(o[1]!.x).toBeCloseTo(3);
    expect(o[1]!.y).toBeCloseTo(1);
  });
  it('places a box at the base elevation', () => {
    const g = pointGeneric(look, 'box', { ...V, w: 600, d: 600, h: 60, z: 2.94 }, { x: 1, y: 1 }, 0, 'L1', 10);
    const zs = g.mesh.positions.filter((_, i) => i % 3 === 2);
    expect(Math.min(...zs)).toBeCloseTo(12.94);
    expect(Math.max(...zs)).toBeCloseTo(13.0);
  });
  it('builds a truss with chords and web members', () => {
    const g = trussGeneric(look, { ...V, w: 100, h: 1200, z: 3 }, { x: 0, y: 0 }, { x: 12, y: 0 }, 'L1', 0)!;
    expect(Number(g.ifcProperties!.find((p) => p.name === 'Panels')!.value)).toBe(10);
  });
  it('lays bars both ways inside a slab', () => {
    const sq = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }];
    const g = areaRebarGeneric(look, { ...V, d: 12, spacing: 200, h: 25 }, sq, [], 3, 0.2, 'L1', false)!;
    expect(Number(g.ifcProperties!.find((p) => p.name === 'Bars')!.value)).toBe(40);
  });
  it('beam system spans the short side', () => {
    const lines = beamSystemLines({ x: 0, y: 0 }, { x: 6, y: 4 }, 1200);
    expect(lines).toHaveLength(6);
    expect(lines[0]!.a.x).toBe(0);
    expect(lines[0]!.b.y).toBe(4);
  });
  it('flex duct size has the same air flow', () => {
    expect(equivalentDiameter(400, 300)).toBe(378);
  });
  it('every catalog entry has its own id and fields', () => {
    for (const [k, d] of Object.entries(BUILTINS)) { expect(d.id).toBe(k); expect(d.fields.length).toBeGreaterThan(0); }
  });
});
