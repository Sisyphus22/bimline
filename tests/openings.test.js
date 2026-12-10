import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Model } from '../src/model/model.js';
import { addStarterTypes } from '../src/model/types.js';
import { wallGeometry } from '../src/model/walls.js';
import { placeOpening, openingFrame } from '../src/model/openings.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);
const typeNamed = (m, name) => [...m.types.values()].find((t) => t.name === name).id;

function oneWall(length) {
  const m = new Model();
  const d = addStarterTypes(m);
  const lvl = m.sortedLevels()[0].id;
  const wall = m.transaction('w', () => m.addElement({
    category: 'wall', typeId: d.wall, levelId: lvl, a: { x: 0, y: 0 }, b: { x: length, y: 0 }, locationLine: 'centre', height: 2.7,
  }));
  return { m, d, lvl, wall };
}

test('a door cuts every layer of its wall', () => {
  const { m, d, lvl, wall } = oneWall(5);
  const r = placeOpening(m, wall, d.door, 2.5);
  close(r.offset, 2.5);
  const geo = wallGeometry(m, lvl).get(wall);
  for (const layer of geo.layers) {
    assert.equal(layer.quads.length, 2);
    const leftEnd = Math.max(...layer.quads[0].map((p) => p.x));
    const rightStart = Math.min(...layer.quads[1].map((p) => p.x));
    close(rightStart - leftEnd, 0.82);
    close((leftEnd + rightStart) / 2, 2.5);
  }
});

test('an opening dropped near the wall end is clamped inside it', () => {
  const { m, d, wall } = oneWall(5);
  const r = placeOpening(m, wall, d.door, 0.1);
  close(r.offset, 0.05 + 0.41);
  close(m.get(r.id).offset, 0.46);
});

test('an opening too wide for its wall is refused and nothing is added', () => {
  const { m, wall } = oneWall(2);
  const before = m.elements.size;
  const r = placeOpening(m, wall, typeNamed(m, 'Sliding 2400'), 1);
  assert.deepEqual(r, { error: 'too-wide' });
  assert.equal(m.elements.size, before);
});

test('undo after placing removes the door and the wall is whole again', () => {
  const { m, d, lvl, wall } = oneWall(5);
  placeOpening(m, wall, d.door, 2.5);
  m.undo();
  assert.equal(m.byCategory('door').length, 0);
  for (const layer of wallGeometry(m, lvl).get(wall).layers) assert.equal(layer.quads.length, 1);
});

test('a window takes its sill from its type, and its frame sits on the wall centre', () => {
  const { m, d, lvl, wall } = oneWall(5);
  const r = placeOpening(m, wall, d.window, 2);
  const win = m.get(r.id);
  assert.equal(win.category, 'window');
  close(win.sill, 0.9);
  const f = openingFrame(m, r.id, wallGeometry(m, lvl));
  close(f.centre.x, 2); close(f.centre.y, 0);
  close(f.width, 1.8); close(f.depth, 0.25);
  close(f.dir.x, 1); close(f.normal.y, 1);
});

test('openings respect the joined length at an L corner', () => {
  const m = new Model();
  const d = addStarterTypes(m);
  const lvl = m.sortedLevels()[0].id;
  const [a] = m.transaction('w', () => [
    m.addElement({ category: 'wall', typeId: d.wall, levelId: lvl, a: { x: 0, y: 0 }, b: { x: 3, y: 0 }, locationLine: 'centre', height: 2.7 }),
    m.addElement({ category: 'wall', typeId: d.wall, levelId: lvl, a: { x: 0, y: 0 }, b: { x: 0, y: 3 }, locationLine: 'centre', height: 2.7 }),
  ]);
  const r = placeOpening(m, a, d.door, 0);
  // the mitre makes the inner face start at 0.125, so the door centre is at least 0.125 + 0.05 + 0.41
  close(r.offset, 0.125 + 0.05 + 0.41);
});
