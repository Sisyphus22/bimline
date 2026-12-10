import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Model } from '../src/model/model.js';
import { addStarterTypes } from '../src/model/types.js';
import { placeOpening } from '../src/model/openings.js';
import { wallGeometry } from '../src/model/walls.js';
import { propertyRows, applyProperty, browserTree, flipWalls } from '../src/ui/property-rows.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

function setup() {
  const m = new Model();
  const d = addStarterTypes(m);
  const lvl = m.sortedLevels()[0].id;
  const wall = (a, b, height = 2.7) => m.transaction('w', () => m.addElement({
    category: 'wall', typeId: d.wall, levelId: lvl, a: { x: a[0], y: a[1] }, b: { x: b[0], y: b[1] }, locationLine: 'centre', height,
  }));
  return { m, d, lvl, wall };
}
const row = (rows, key) => rows.find((r) => r.key === key);

test('one wall shows its type, location line and height in mm', () => {
  const { m, wall } = setup();
  const w = wall([0, 0], [5, 0]);
  const rows = propertyRows(m, new Set([w]));
  assert.ok(row(rows, 'type'));
  assert.ok(row(rows, 'locationLine'));
  const h = row(rows, 'height');
  assert.equal(h.value, 2700);
  assert.equal(h.unit, 'mm');
  assert.equal(h.kind, 'number');
});

test('setting the height stores metres and undoes in one step', () => {
  const { m, wall } = setup();
  const w = wall([0, 0], [5, 0]);
  applyProperty(m, new Set([w]), 'height', 3000);
  close(m.get(w).height, 3.0);
  m.undo();
  close(m.get(w).height, 2.7);
});

test('two walls with different heights show mixed', () => {
  const { m, wall } = setup();
  const a = wall([0, 0], [5, 0]);
  const b = wall([0, 3], [5, 3], 3.0);
  const h = row(propertyRows(m, new Set([a, b])), 'height');
  assert.equal(h.mixed, true);
  assert.equal(row(propertyRows(m, new Set([a, b])), 'type').mixed, false);
});

test('changing a window to 600 × 600 keeps its place on the wall', () => {
  const { m, d, wall } = setup();
  const w = wall([0, 0], [5, 0]);
  const win = placeOpening(m, w, d.window, 2.2).id;
  const small = m.typesOf('window').find((t) => t.name === '600 × 600').id;
  applyProperty(m, new Set([win]), 'type', small);
  assert.equal(m.get(win).typeId, small);
  close(m.get(win).offset, 2.2);
});

test('a door type too wide for its wall is refused', () => {
  const { m, d, wall } = setup();
  const w = wall([0, 0], [1.5, 0]);
  const door = placeOpening(m, w, d.door, 0.75).id;
  const sliding = m.typesOf('door').find((t) => t.name === 'Sliding 2400').id;
  assert.deepEqual(applyProperty(m, new Set([door]), 'type', sliding), { error: 'too-wide' });
  assert.equal(m.get(door).typeId, d.door);
});

test('flipping a wall swaps its sides and keeps its doors where they are', () => {
  const { m, d, lvl, wall } = setup();
  const w = wall([0, 0], [5, 0]);
  const door = placeOpening(m, w, d.door, 1.5).id;
  flipWalls(m, new Set([w]));
  assert.deepEqual([m.get(w).a, m.get(w).b], [{ x: 5, y: 0 }, { x: 0, y: 0 }]);
  close(m.get(door).offset, 3.5);
  const g = wallGeometry(m, lvl).get(w);
  close(g.axis.normal.y, -1); // the brick now faces −y
  assert.equal(m.get(door).flipFacing, true); // the door still swings the same way
});

test('the browser lists a floor plan per level and the types', () => {
  const { m } = setup();
  const find = (nodes, label) => {
    for (const n of nodes) {
      if (n.label === label) return n;
      const f = find(n.children ?? [], label);
      if (f) return f;
    }
    return null;
  };
  const tree = browserTree(m);
  const plans = find(tree, 'Floor Plans');
  assert.deepEqual(plans.children.map((c) => c.label), ['Ground Floor', 'Level 2']);
  assert.ok(plans.children.every((c) => c.kind === 'plan'));
  assert.ok(find(find(tree, 'Walls').children, 'Brick veneer 250'));
});
