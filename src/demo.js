// A small demo house for checking the views: a 12 × 8 m brick veneer shell with internal walls,
// doors and windows.
import { placeOpening } from './model/openings.js';

export function buildDemoHouse(model, defaults) {
  const lvl = model.sortedLevels()[0].id;
  const internal = model.typesOf('wall').find((t) => t.name === 'Internal stud 90').id;
  const wall = (a, b, typeId = defaults.wall) => model.addElement({
    category: 'wall', typeId, levelId: lvl, a: { x: a[0], y: a[1] }, b: { x: b[0], y: b[1] }, locationLine: 'centre', height: 2.7,
  });
  const ids = model.transaction('Demo house', () => {
    // walls run a→b with the exterior on the left, so a clockwise chain keeps the brick outside
    const s = wall([0, 0], [0, 8]);
    const w = wall([0, 8], [12, 8]);
    const e = wall([12, 8], [12, 0]);
    const n = wall([12, 0], [0, 0]);
    const i1 = wall([5, 0], [5, 8], internal);
    const i2 = wall([5, 4], [12, 4], internal);
    return { s, w, e, n, i1, i2 };
  });
  const sliding = model.typesOf('door').find((t) => t.name === 'Sliding 2400').id;
  const small = model.typesOf('window').find((t) => t.name === '600 × 600').id;
  placeOpening(model, ids.n, defaults.door, 9);
  placeOpening(model, ids.w, sliding, 3);
  placeOpening(model, ids.n, defaults.window, 3);
  placeOpening(model, ids.e, defaults.window, 2);
  placeOpening(model, ids.e, small, 6);
  placeOpening(model, ids.i1, defaults.door, 6);
  placeOpening(model, ids.i2, defaults.door, 2);
  return ids;
}
