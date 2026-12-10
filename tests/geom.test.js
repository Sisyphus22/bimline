import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lineIntersect, polygonArea, projectOnSegment, perp, near, len, sub } from '../src/model/geom.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

test('lineIntersect finds the crossing point', () => {
  const p = lineIntersect({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: -1 }, { x: 0, y: 1 });
  close(p.x, 2); close(p.y, 0);
});

test('lineIntersect returns null for parallel lines', () => {
  assert.equal(lineIntersect({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 2, y: 0 }), null);
});

test('polygonArea of the unit square is 1, either winding', () => {
  close(polygonArea([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]), 1);
  close(polygonArea([{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 0, y: 0 }]), 1);
});

test('projectOnSegment gives t, the point and the distance', () => {
  const r = projectOnSegment({ x: 1, y: 1 }, { x: 0, y: 0 }, { x: 2, y: 0 });
  close(r.t, 0.5); close(r.dist, 1); close(r.point.x, 1); close(r.point.y, 0);
});

test('perp is the left normal and near uses a 1 mm tolerance', () => {
  assert.deepEqual(perp({ x: 1, y: 0 }), { x: -0, y: 1 });
  assert.ok(near({ x: 0, y: 0 }, { x: 0.0008, y: 0 }));
  assert.ok(!near({ x: 0, y: 0 }, { x: 0.002, y: 0 }));
  close(len(sub({ x: 3, y: 4 }, { x: 0, y: 0 })), 5);
});
