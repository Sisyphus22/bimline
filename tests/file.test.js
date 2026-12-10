import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { Model } from '../src/model/model.js';
import { addStarterTypes } from '../src/model/types.js';
import { placeOpening } from '../src/model/openings.js';
import { serialize, deserialize, saveZip, openZip, BimlineFileError } from '../src/model/file.js';
import { openInto } from '../src/ui/file-menu.js';

globalThis.JSZip = createRequire(import.meta.url)('../vendor/jszip.min.js');

function house() {
  const m = new Model();
  const d = addStarterTypes(m);
  const lvl = m.sortedLevels()[0].id;
  const thin = m.transaction('dup', () => m.duplicateType(d.wall, 'Brick veneer 230'));
  const [a] = m.transaction('walls', () => [
    m.addElement({ category: 'wall', typeId: d.wall, levelId: lvl, a: { x: 0, y: 0 }, b: { x: 6, y: 0 }, locationLine: 'centre', height: 2.7 }),
    m.addElement({ category: 'wall', typeId: thin, levelId: lvl, a: { x: 6, y: 0 }, b: { x: 6, y: 4 }, locationLine: 'exterior', height: 2.7 }),
  ]);
  placeOpening(m, a, d.door, 2);
  placeOpening(m, a, d.window, 4.5);
  return m;
}

test('a project survives a save and open round trip', async () => {
  const m = house();
  const bytes = await saveZip(m);
  assert.ok(bytes instanceof Uint8Array);
  const back = await openZip(bytes);
  assert.deepEqual(serialize(back), serialize(m));
  assert.equal(back.canUndo, false);
});

test('rejects foreign file', async () => {
  const junk = new Uint8Array(500).map((_, i) => (i * 37) % 256);
  await assert.rejects(openZip(junk), BimlineFileError);
});

test('rejects newer version', () => {
  const obj = { ...serialize(house()), version: 2 };
  assert.throws(() => deserialize(obj), (e) => e instanceof BimlineFileError && e.message === 'This project was made with a newer version of Bimline.');
});

test('rejects a damaged project', () => {
  const obj = serialize(house());
  obj.elements[0].typeId = 'type-missing';
  assert.throws(() => deserialize(obj), BimlineFileError);
});

test('a failed open leaves the project untouched', async () => {
  const m = house();
  const messages = [];
  const app = { model: m, ctx: { status: (s) => messages.push(s) }, setModel: () => { throw new Error('should not be called'); } };
  const ok = await openInto(app, new Uint8Array([1, 2, 3, 4]), 'broken.bimline');
  assert.equal(ok, false);
  assert.equal(app.model, m);
  assert.equal(m.byCategory('wall').length, 2);
  assert.match(messages.at(-1), /^Could not open broken\.bimline: /);
});

import { FileMenu } from '../src/ui/file-menu.js';

function fakeApp(dirty) {
  const app = { model: house(), dirty, projectName: 'House', projectPath: null, calls: 0, ctx: { status: () => {} } };
  app.setModel = () => { app.calls++; };
  return app;
}

test('New asks before throwing away unsaved changes', async () => {
  const cancel = fakeApp(true);
  await new FileMenu(cancel, { ask: async () => 'cancel' }).newProject();
  assert.equal(cancel.calls, 0);
  const discard = fakeApp(true);
  await new FileMenu(discard, { ask: async () => 'discard' }).newProject();
  assert.equal(discard.calls, 1);
});

test('New does not ask when nothing changed', async () => {
  let asked = false;
  const app = fakeApp(false);
  await new FileMenu(app, { ask: async () => { asked = true; return 'cancel'; } }).newProject();
  assert.equal(asked, false);
  assert.equal(app.calls, 1);
});
