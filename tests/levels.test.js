import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Model } from '../src/model/model.js';
import { addLevelAbove } from '../src/model/levels.js';

test('Level adds a storey above the top one in one undo step', () => {
  const m = new Model();
  const id = addLevelAbove(m);
  const l = m.get(id);
  assert.equal(l.name, 'Level 3');
  assert.equal(l.elevation, 5.4);
  assert.equal(l.height, 2.7);
  assert.equal(m.sortedLevels().at(-1).id, id);
  m.undo();
  assert.equal(m.sortedLevels().length, 2);
});
