import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Model } from '../src/model/model.js';
import { addStarterTypes } from '../src/model/types.js';
import { placeOpening } from '../src/model/openings.js';
import { planPrimitives } from '../src/views/plan-primitives.js';
import { dist } from '../src/model/geom.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

function house() {
  const m = new Model();
  const d = addStarterTypes(m);
  const [g, l2] = m.sortedLevels().map((l) => l.id);
  const wall = m.transaction('w', () => m.addElement({
    category: 'wall', typeId: d.wall, levelId: g, a: { x: 0, y: 0 }, b: { x: 8, y: 0 }, locationLine: 'centre', height: 2.7,
  }));
  return { m, d, g, l2, wall };
}

test('a single door draws one swing arc and a leaf as long as the door is wide', () => {
  const { m, d, g, wall } = house();
  const door = placeOpening(m, wall, d.door, 2).id;
  const prims = planPrimitives(m, g).filter((p) => p.id === door);
  const arcs = prims.filter((p) => p.kind === 'arc');
  assert.equal(arcs.length, 1);
  close(arcs[0].r, 0.82);
  close(Math.abs(arcs[0].a1 - arcs[0].a0), Math.PI / 2);
  const leaf = prims.find((p) => p.kind === 'line' && p.role === 'leaf');
  close(dist(leaf.a, leaf.b), 0.82);
});

test('a window draws two glazing lines as long as the window', () => {
  const { m, d, g, wall } = house();
  const win = placeOpening(m, wall, d.window, 5).id;
  const glazing = planPrimitives(m, g).filter((p) => p.id === win && p.role === 'glazing');
  assert.equal(glazing.length, 2);
  for (const l of glazing) close(dist(l.a, l.b), 1.8);
  close(Math.abs(glazing[0].a.y - glazing[1].a.y), 0.01);
});

test('walls on Level 2 are not drawn on the Ground Floor plan', () => {
  const { m, d, g, l2 } = house();
  const up = m.transaction('w2', () => m.addElement({
    category: 'wall', typeId: d.wall, levelId: l2, a: { x: 0, y: 5 }, b: { x: 8, y: 5 }, locationLine: 'centre', height: 2.7,
  }));
  assert.ok(!planPrimitives(m, g).some((p) => p.id === up));
  assert.ok(planPrimitives(m, l2).some((p) => p.id === up));
});

test('selected walls are flagged, and wall faces are drawn as cut lines', () => {
  const { m, g, wall } = house();
  const prims = planPrimitives(m, g, { selection: new Set([wall]) }).filter((p) => p.id === wall);
  assert.ok(prims.length > 0);
  assert.ok(prims.every((p) => p.selected));
  const cut = prims.filter((p) => p.kind === 'line' && p.weight === 'cut');
  // two faces plus two free ends
  assert.equal(cut.length, 4);
  assert.ok(prims.some((p) => p.kind === 'poly' && p.fill === 'brick'));
});

test('door jambs are drawn as cut lines across the wall', () => {
  const { m, d, g, wall } = house();
  placeOpening(m, wall, d.door, 2);
  const jambs = planPrimitives(m, g).filter((p) => p.id === wall && p.role === 'jamb');
  assert.equal(jambs.length, 2);
  for (const j of jambs) { close(dist(j.a, j.b), 0.25); assert.equal(j.weight, 'cut'); }
});
