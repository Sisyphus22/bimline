import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Model } from '../src/model/model.js';
import { addStarterTypes, wallWidth } from '../src/model/types.js';

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);
const byName = (m, name) => [...m.types.values()].find((t) => t.name === name);

test('starter library has 5 wall, 4 door and 3 window types', () => {
  const m = new Model();
  const defaults = m.transaction('starter', () => addStarterTypes(m));
  assert.equal(m.typesOf('wall').length, 5);
  assert.equal(m.typesOf('door').length, 4);
  assert.equal(m.typesOf('window').length, 3);
  assert.equal(m.get(defaults.wall).name, 'Brick veneer 250');
  assert.equal(m.get(defaults.door).name, 'Single 820');
  assert.equal(m.get(defaults.window).name, '1800 × 1200');
});

test('wall widths add up from the layers', () => {
  const m = new Model();
  m.transaction('starter', () => addStarterTypes(m));
  close(wallWidth(byName(m, 'Brick veneer 250')), 0.25);
  close(wallWidth(byName(m, 'Double brick 280')), 0.28);
  close(wallWidth(byName(m, 'Weatherboard 120')), 0.12);
  close(wallWidth(byName(m, 'Internal stud 90')), 0.09);
  close(wallWidth(byName(m, 'Internal brick 130')), 0.13);
});

test('veneer layers run exterior to interior with the right functions', () => {
  const m = new Model();
  m.transaction('starter', () => addStarterTypes(m));
  const v = byName(m, 'Brick veneer 250');
  assert.deepEqual(v.layers.map((l) => [l.name, l.thickness, l.function]), [
    ['Brick', 0.11, 'finish'], ['Cavity', 0.04, 'air'], ['Timber frame', 0.09, 'structure'], ['Plasterboard', 0.01, 'finish'],
  ]);
});

test('editing a type changes the width every wall of that type reports', () => {
  const m = new Model();
  const d = m.transaction('starter', () => addStarterTypes(m));
  const lvl = m.sortedLevels()[0].id;
  const w = m.transaction('w', () => m.addElement({ category: 'wall', typeId: d.wall, levelId: lvl, a: { x: 0, y: 0 }, b: { x: 4, y: 0 }, locationLine: 'centre', height: 2.7 }));
  const layers = structuredClone(m.get(d.wall).layers);
  layers[2].thickness = 0.07;
  m.transaction('edit', () => m.updateType(d.wall, { layers }));
  close(wallWidth(m.get(m.get(w).typeId)), 0.23);
});

test('door and window starter sizes', () => {
  const m = new Model();
  m.transaction('starter', () => addStarterTypes(m));
  const s = byName(m, 'Sliding 2400');
  assert.deepEqual([s.width, s.height, s.frame, s.panel], [2.4, 2.1, 0.04, 'sliding']);
  const w = byName(m, '600 × 600');
  assert.deepEqual([w.width, w.height, w.sill, w.frame, w.panes], [0.6, 0.6, 1.5, 0.05, 1]);
});
