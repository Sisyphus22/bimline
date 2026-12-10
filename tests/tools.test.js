import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Model } from '../src/model/model.js';
import { addStarterTypes } from '../src/model/types.js';
import { createWallTool } from '../src/tools/wall-tool.js';
import { createOpeningTool } from '../src/tools/opening-tool.js';
import { createSelectTool } from '../src/tools/select-tool.js';

const P = (x, y) => ({ x, y });
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

function setup() {
  const m = new Model();
  const d = addStarterTypes(m);
  m._undo = [];
  const messages = [];
  const ctx = { levelId: m.sortedLevels()[0].id, lastType: { ...d }, status: (s) => messages.push(s), selection: new Set(), pixelSize: 0.01 };
  return { m, d, ctx, messages };
}
const click = (tool, p, mods = {}) => { tool.move(p, mods); tool.down(p, mods); tool.up?.(p, mods); };
const walls = (m) => m.byCategory('wall');

test('the wall tool chains walls until Esc, one undo step per wall', () => {
  const { m, ctx } = setup();
  const t = createWallTool(m, ctx);
  click(t, P(0, 0)); click(t, P(4, 0)); click(t, P(4, 3));
  t.key('Escape');
  assert.equal(walls(m).length, 2);
  m.undo();
  assert.equal(walls(m).length, 1);
});

test('a second click on the same spot does not make a zero-length wall', () => {
  const { m, ctx } = setup();
  const t = createWallTool(m, ctx);
  click(t, P(0, 0)); click(t, P(0.005, 0)); click(t, P(4, 0));
  assert.equal(walls(m).length, 1);
  const w = walls(m)[0];
  assert.deepEqual([w.a, w.b], [P(0, 0), P(4, 0)]);
});

test('typing a length draws a wall that long towards the mouse', () => {
  const { m, ctx } = setup();
  const t = createWallTool(m, ctx);
  click(t, P(0, 0));
  t.move(P(10, 0.2));
  for (const k of ['3', '6', '0', '0', 'Enter']) t.key(k);
  const w = walls(m)[0];
  close(w.b.x, 3.6); close(w.b.y, 0);
});

test('walls use the last-used wall type', () => {
  const { m, ctx } = setup();
  ctx.lastType.wall = m.typesOf('wall').find((t) => t.name === 'Internal stud 90').id;
  const t = createWallTool(m, ctx);
  click(t, P(0, 0)); click(t, P(3, 0));
  assert.equal(m.get(walls(m)[0].typeId).name, 'Internal stud 90');
});

test('the door tool places on the hovered wall and Space flips the swing', () => {
  const { m, ctx } = setup();
  const wt = createWallTool(m, ctx);
  click(wt, P(0, 0)); click(wt, P(6, 0)); wt.key('Escape');
  const t = createOpeningTool(m, ctx, 'door');
  t.move(P(3, 0.05));
  t.key(' ');
  t.down(P(3, 0.05));
  const door = m.byCategory('door')[0];
  close(door.offset, 3);
  assert.equal(door.flipFacing, true);
});

test('the window tool refuses a window too wide for its wall', () => {
  const { m, ctx, messages } = setup();
  const wt = createWallTool(m, ctx);
  click(wt, P(0, 0)); click(wt, P(1.2, 0)); wt.key('Escape');
  const t = createOpeningTool(m, ctx, 'window');
  t.move(P(0.6, 0)); t.down(P(0.6, 0));
  assert.equal(m.byCategory('window').length, 0);
  assert.ok(messages.includes('Too wide for this wall'));
});

test('select picks a wall, Delete removes it, undo brings it back', () => {
  const { m, ctx } = setup();
  const wt = createWallTool(m, ctx);
  click(wt, P(0, 0)); click(wt, P(5, 0)); wt.key('Escape');
  const s = createSelectTool(m, ctx);
  click(s, P(2, 0.05));
  assert.equal(ctx.selection.size, 1);
  s.key('Delete');
  assert.equal(walls(m).length, 0);
  m.undo();
  assert.equal(walls(m).length, 1);
});

test('select picks a door before its wall, and Ctrl adds to the selection', () => {
  const { m, ctx } = setup();
  const wt = createWallTool(m, ctx);
  click(wt, P(0, 0)); click(wt, P(5, 0)); wt.key('Escape');
  const ot = createOpeningTool(m, ctx, 'door');
  ot.move(P(2.5, 0)); ot.down(P(2.5, 0));
  const s = createSelectTool(m, ctx);
  click(s, P(2.5, 0));
  assert.equal(m.get([...ctx.selection][0]).category, 'door');
  click(s, P(4.5, 0), { ctrl: true });
  assert.equal(ctx.selection.size, 2);
});

test('box select takes the walls fully inside the box', () => {
  const { m, ctx } = setup();
  const wt = createWallTool(m, ctx);
  click(wt, P(0, 0)); click(wt, P(4, 0)); click(wt, P(4, 3)); wt.key('Escape');
  const s = createSelectTool(m, ctx);
  s.move(P(-1, -1)); s.down(P(-1, -1)); s.move(P(5, 1)); s.up(P(5, 1));
  assert.equal(ctx.selection.size, 1);
});

test('moving a wall drags the joined neighbour endpoint with it', () => {
  const { m, ctx } = setup();
  const wt = createWallTool(m, ctx);
  click(wt, P(0, 0)); click(wt, P(4, 0)); click(wt, P(4, 3)); wt.key('Escape');
  const [a, b] = walls(m);
  const s = createSelectTool(m, ctx);
  click(s, P(2, 0));
  s.key('m');
  click(s, P(0, 0)); click(s, P(0, 1));
  assert.deepEqual([m.get(a.id).a, m.get(a.id).b], [P(0, 1), P(4, 1)]);
  assert.deepEqual(m.get(b.id).a, P(4, 1));
  assert.deepEqual(m.get(b.id).b, P(4, 3));
  m.undo();
  assert.deepEqual(m.get(b.id).a, P(4, 0));
});
