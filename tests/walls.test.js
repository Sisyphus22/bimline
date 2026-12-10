import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Model } from '../src/model/model.js';
import { addStarterTypes } from '../src/model/types.js';
import { wallGeometry } from '../src/model/walls.js';
import { polygonArea, dist, projectOnSegment, sub, dot, norm } from '../src/model/geom.js';

function setup(walls) {
  const m = new Model();
  const d = addStarterTypes(m);
  const lvl = m.sortedLevels()[0].id;
  const ids = m.transaction('walls', () => walls.map(([a, b]) => m.addElement({
    category: 'wall', typeId: d.wall, levelId: lvl, a: { x: a[0], y: a[1] }, b: { x: b[0], y: b[1] }, locationLine: 'centre', height: 2.7,
  })));
  return { m, ids, geo: wallGeometry(m, lvl) };
}
const totalArea = (geo) => [...geo.values()].flatMap((g) => g.layers.flatMap((l) => l.quads)).reduce((s, q) => s + polygonArea(q), 0);
const hasVertex = (outline, p, tol = 1e-6) => outline.some((v) => dist(v, p) <= tol);
const close = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b} (±${eps})`);

test('L joins with no gap or overlap', () => {
  const { ids, geo } = setup([[[5, 0], [0, 0]], [[0, 0], [0, 4]]]);
  close(totalArea(geo), 2.25, 1e-6);
  for (const id of ids) {
    assert.ok(hasVertex(geo.get(id).outline, { x: -0.125, y: -0.125 }), 'outer mitre point');
    assert.ok(hasVertex(geo.get(id).outline, { x: 0.125, y: 0.125 }), 'inner mitre point');
  }
});

test('layer boundaries meet layer boundaries at an L', () => {
  const { ids, geo } = setup([[[5, 0], [0, 0]], [[0, 0], [0, 4]]]);
  const cavA = geo.get(ids[0]).layers.find((l) => l.name === 'Cavity').quads[0];
  const cavB = geo.get(ids[1]).layers.find((l) => l.name === 'Cavity').quads[0];
  const shared = cavA.filter((p) => cavB.some((q) => dist(p, q) <= 1e-6));
  assert.equal(shared.length, 2);
  for (const p of shared) close(p.x, p.y, 1e-6); // on the mitre line y = x
});

test('T stem stops at the near core face and the finish layer opens for it', () => {
  const { ids, geo } = setup([[[0, 0], [6, 0]], [[3, 0], [3, -4]]]);
  const stem = geo.get(ids[1]);
  for (const layer of stem.layers) for (const q of layer.quads) assert.ok(Math.max(...q.map((p) => p.y)) <= -0.115 + 1e-9);
  const topYs = stem.layers.flatMap((l) => l.quads.flatMap((q) => q.map((p) => p.y)));
  close(Math.max(...topYs), -0.115, 1e-9);
  const plaster = geo.get(ids[0]).layers.find((l) => l.name === 'Plasterboard').quads;
  assert.equal(plaster.length, 2);
  const xs = plaster.map((q) => q.map((p) => p.x));
  close(Math.max(...xs[0]), 2.875, 1e-9);
  close(Math.min(...xs[1]), 3.125, 1e-9);
  // the brick on the far side is not touched
  assert.equal(geo.get(ids[0]).layers.find((l) => l.name === 'Brick').quads.length, 1);
});

test('ends 1 mm apart still join', () => {
  const { ids, geo } = setup([[[5, 0], [0, 0]], [[0.0008, 0], [0.0008, 4]]]);
  for (const id of ids) assert.ok(hasVertex(geo.get(id).outline, { x: -0.125, y: -0.125 }, 0.002), 'mitred, not square');
});

test('collinear walls butt cleanly', () => {
  const { geo } = setup([[[0, 0], [3, 0]], [[3, 0], [6, 0]]]);
  close(totalArea(geo), 6 * 0.25, 1e-6);
});

test('a very sharp corner is capped, so no long spike appears', () => {
  const { ids, m, geo } = setup([[[0, 0], [5, 0]], [[0, 0], [5, 0.5]]]);
  for (const id of ids) {
    const w = m.get(id);
    const dir = norm(sub(w.b, w.a));
    for (const v of geo.get(id).outline) {
      const t = dot(sub(v, w.a), dir);
      const off = Math.abs((v.x - w.a.x) * dir.y - (v.y - w.a.y) * dir.x);
      assert.ok(off <= 0.125 + 1e-6, `vertex ${off} off its axis`);
      assert.ok(t >= -0.75, `vertex at t=${t}`);
    }
  }
});

test('three walls at a point: the straight pair runs through, the third tees in', () => {
  const { ids, geo } = setup([[[0, 0], [3, 0]], [[3, 0], [6, 0]], [[3, 0], [3, -4]]]);
  // 6 m of through wall, minus the 250 × 10 mm plasterboard gap, plus the stem from y = −0.115 to −4
  close(totalArea(geo), 1.5 - 0.0025 + 0.25 * (4 - 0.115), 1e-9);
  const stemTop = Math.max(...geo.get(ids[2]).layers.flatMap((l) => l.quads.flatMap((q) => q.map((p) => p.y))));
  close(stemTop, -0.115, 1e-9);
});

test('a lone wall is a plain rectangle per layer', () => {
  const { ids, geo } = setup([[[0, 0], [5, 0]]]);
  const g = geo.get(ids[0]);
  assert.equal(g.layers.length, 4);
  close(polygonArea(g.outline), 5 * 0.25, 1e-9);
  const p = projectOnSegment({ x: 2, y: 0.125 }, g.axis.a, g.axis.b);
  close(p.dist, 0.125, 1e-9);
});
