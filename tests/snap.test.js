import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Model } from '../src/model/model.js';
import { addStarterTypes } from '../src/model/types.js';
import { snap } from '../src/views/snap.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

function withWall() {
  const m = new Model();
  const d = addStarterTypes(m);
  const levelId = m.sortedLevels()[0].id;
  m.transaction('w', () => m.addElement({ category: 'wall', typeId: d.wall, levelId, a: { x: 0, y: 0 }, b: { x: 5, y: 0 }, locationLine: 'centre', height: 2.7 }));
  return { m, levelId };
}

test('snaps to a nearby wall endpoint first', () => {
  const { m, levelId } = withWall();
  const s = snap({ x: 5.004, y: 0.003 }, { model: m, levelId, pixelSize: 0.01 });
  assert.equal(s.kind, 'endpoint');
  assert.deepEqual(s.point, { x: 5, y: 0 });
});

test('snaps to a wall midpoint', () => {
  const { m, levelId } = withWall();
  const s = snap({ x: 2.53, y: 0.02 }, { model: m, levelId, pixelSize: 0.01 });
  assert.equal(s.kind, 'midpoint');
  assert.deepEqual(s.point, { x: 2.5, y: 0 });
});

test('snaps onto a wall face', () => {
  const { m, levelId } = withWall();
  const s = snap({ x: 1.2, y: 0.13 }, { model: m, levelId, pixelSize: 0.01 });
  assert.equal(s.kind, 'face');
  close(s.point.x, 1.2); close(s.point.y, 0.125);
});

test('ortho from a start point when nothing else is near', () => {
  const m = new Model();
  const levelId = m.sortedLevels()[0].id;
  const s = snap({ x: 3, y: 0.05 }, { model: m, levelId, from: { x: 0, y: 0 }, pixelSize: 0.01 });
  assert.equal(s.kind, 'ortho');
  close(s.point.x, 3); close(s.point.y, 0);
});

test('15° angle snap within 3°', () => {
  const m = new Model();
  const levelId = m.sortedLevels()[0].id;
  const a = (46.5 * Math.PI) / 180;
  const s = snap({ x: 4 * Math.cos(a), y: 4 * Math.sin(a) }, { model: m, levelId, from: { x: 0, y: 0 }, pixelSize: 0.001 });
  assert.equal(s.kind, 'angle');
  close(Math.atan2(s.point.y, s.point.x), Math.PI / 4, 1e-9);
});

test('no snap far from everything', () => {
  const m = new Model();
  const levelId = m.sortedLevels()[0].id;
  const s = snap({ x: 3.3, y: 1.7 }, { model: m, levelId, pixelSize: 0.01 });
  assert.equal(s.kind, 'none');
  assert.deepEqual(s.point, { x: 3.3, y: 1.7 });
});
