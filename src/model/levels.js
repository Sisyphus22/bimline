// Levels: storeys of the building.

/** Adds a storey on top of the highest level, as tall as it, in one undo step. Returns its id. */
export function addLevelAbove(model) {
  const levels = model.sortedLevels();
  const top = levels.at(-1);
  const elevation = Math.round((top.elevation + top.height) * 1e6) / 1e6;
  const taken = new Set(levels.map((l) => l.name));
  let n = levels.length + 1;
  while (taken.has(`Level ${n}`)) n++;
  return model.transaction('Add level', () => model.addLevel({ name: `Level ${n}`, elevation, height: top.height }));
}
