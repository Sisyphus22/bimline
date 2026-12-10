import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Model } from '../src/model/model.js';
import { addStarterTypes } from '../src/model/types.js';
import { placeOpening } from '../src/model/openings.js';
import { meshData } from '../src/views/mesh-data.js';

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b}`);

function bounds(meshes) {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const m of meshes) {
    for (let i = 0; i < m.positions.length; i += 3) {
      const [x, y, z] = [m.positions[i], m.positions[i + 1], m.positions[i + 2]];
      b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x);
      b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z);
    }
  }
  return b;
}

function oneWall(levelIndex = 0) {
  const m = new Model();
  const d = addStarterTypes(m);
  const lvl = m.sortedLevels()[levelIndex].id;
  const wall = m.transaction('w', () => m.addElement({
    category: 'wall', typeId: d.wall, levelId: lvl, a: { x: 0, y: 0 }, b: { x: 5, y: 0 }, locationLine: 'centre', height: 2.7,
  }));
  return { m, d, wall };
}

test('a lone 5 m wall fills its box from the floor to 2.7 m', () => {
  const { m, wall } = oneWall();
  const meshes = meshData(m).filter((x) => x.id === wall);
  assert.ok(meshes.length > 0);
  const b = bounds(meshes);
  close(b.x0, 0); close(b.x1, 5);
  close(b.y0, -0.125); close(b.y1, 0.125);
  close(b.z0, 0); close(b.z1, 2.7);
  for (const x of meshes) {
    assert.ok(x.positions instanceof Float32Array);
    assert.ok(x.indices instanceof Uint32Array);
    assert.equal(x.indices.length % 3, 0);
    assert.match(x.color, /^#[0-9A-F]{6}$/i);
  }
});

test('a window leaves a sill below and a lintel above', () => {
  const { m, d, wall } = oneWall();
  const win = placeOpening(m, wall, d.window, 2.5).id;
  const meshes = meshData(m);
  const sill = meshes.filter((x) => x.id === wall && x.part === 'sill');
  const lintel = meshes.filter((x) => x.id === wall && x.part === 'lintel');
  close(bounds(sill).z1, 0.9);
  close(bounds(sill).z0, 0);
  close(bounds(lintel).z0, 2.1);
  close(bounds(lintel).z1, 2.7);
  const glass = meshes.find((x) => x.id === win && x.part === 'glass');
  assert.equal(glass.color.toUpperCase(), '#9EC9E8');
  close(glass.opacity, 0.4);
});

test('a door has a lintel from its head to the wall top, and no sill', () => {
  const { m, d, wall } = oneWall();
  placeOpening(m, wall, d.door, 2.5);
  const meshes = meshData(m).filter((x) => x.id === wall);
  assert.equal(meshes.filter((x) => x.part === 'sill').length, 0);
  close(bounds(meshes.filter((x) => x.part === 'lintel')).z0, 2.04);
});

test('walls on Level 2 start at 2.7 m', () => {
  const { m, wall } = oneWall(1);
  const b = bounds(meshData(m).filter((x) => x.id === wall));
  close(b.z0, 2.7); close(b.z1, 5.4);
});
