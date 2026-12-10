import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Model } from '../src/model/model.js';

const wallType = { category: 'wall', name: 'Test', layers: [{ name: 'Core', material: 'Brick', thickness: 0.2, function: 'structure' }] };
const wallAt = (typeId, levelId) => ({ category: 'wall', typeId, levelId, a: { x: 0, y: 0 }, b: { x: 5, y: 0 }, locationLine: 'centre', height: 2.7 });

test('a new model has Ground Floor and Level 2', () => {
  const m = new Model();
  const names = [...m.levels.values()].map((l) => l.name);
  assert.deepEqual(names, ['Ground Floor', 'Level 2']);
  const l2 = [...m.levels.values()][1];
  assert.equal(l2.elevation, 2.7);
});

test('undo removes an added element and redo brings it back', () => {
  const m = new Model();
  const lvl = [...m.levels.keys()][0];
  let typeId, id;
  m.transaction('type', () => { typeId = m.addType(wallType); });
  m.transaction('wall', () => { id = m.addElement(wallAt(typeId, lvl)); });
  assert.ok(m.get(id));
  m.undo();
  assert.equal(m.get(id), undefined);
  assert.ok(m.canRedo);
  m.redo();
  assert.equal(m.get(id).b.x, 5);
});

test('updateElement is undoable', () => {
  const m = new Model();
  const lvl = [...m.levels.keys()][0];
  const typeId = m.transaction('t', () => m.addType(wallType));
  const id = m.transaction('w', () => m.addElement(wallAt(typeId, lvl)));
  m.transaction('h', () => m.updateElement(id, { height: 3 }));
  assert.equal(m.get(id).height, 3);
  m.undo();
  assert.equal(m.get(id).height, 2.7);
});

test('removing a wall removes its hosted door, and undo restores both', () => {
  const m = new Model();
  const lvl = [...m.levels.keys()][0];
  const typeId = m.transaction('t', () => m.addType(wallType));
  const wall = m.transaction('w', () => m.addElement(wallAt(typeId, lvl)));
  const door = m.transaction('d', () => m.addElement({ category: 'door', typeId: 'x', hostId: wall, offset: 2 }));
  m.transaction('rm', () => m.removeElement(wall));
  assert.equal(m.get(door), undefined);
  m.undo();
  assert.ok(m.get(wall));
  assert.ok(m.get(door));
});

test('duplicateType gives a new id and a deep copy', () => {
  const m = new Model();
  const a = m.transaction('t', () => m.addType(wallType));
  const b = m.transaction('dup', () => m.duplicateType(a, 'Copy'));
  assert.notEqual(a, b);
  assert.equal(m.get(b).name, 'Copy');
  m.transaction('edit', () => m.updateType(b, { layers: [{ name: 'Core', material: 'Brick', thickness: 0.3, function: 'structure' }] }));
  assert.equal(m.get(a).layers[0].thickness, 0.2);
  m.get(b).layers[0].thickness = 9; // mutating a returned object must not leak into the source
  assert.equal(m.get(a).layers[0].thickness, 0.2);
});

test('the change event fires once per transaction with the touched ids', () => {
  const m = new Model();
  const events = [];
  m.on('change', (e) => events.push(e));
  const lvl = [...m.levels.keys()][0];
  m.transaction('two', () => {
    const t = m.addType(wallType);
    m.addElement(wallAt(t, lvl));
  });
  assert.equal(events.length, 1);
  assert.equal(events[0].ids.size, 2);
});

test('byCategory filters by category and level, and IFC classes are mapped', () => {
  const m = new Model();
  const [g, l2] = [...m.levels.keys()];
  m.transaction('w', () => {
    const t = m.addType(wallType);
    m.addElement(wallAt(t, g));
    m.addElement(wallAt(t, l2));
  });
  assert.equal(m.byCategory('wall').length, 2);
  assert.equal(m.byCategory('wall', l2).length, 1);
  assert.equal(Model.IFC_CLASS.wall, 'IfcWall');
  assert.equal(Model.IFC_CLASS.level, 'IfcBuildingStorey');
});
