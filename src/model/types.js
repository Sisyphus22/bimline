// The starter library: common Australian wall build-ups and standard door and window sizes.
// Wall layers run exterior → interior. All sizes are in metres.

const L = (name, material, thickness, fn) => ({ name, material, thickness, function: fn });

const WALLS = [
  { name: 'Brick veneer 250', layers: [L('Brick', 'Brick', 0.11, 'finish'), L('Cavity', 'Air', 0.04, 'air'), L('Timber frame', 'Timber', 0.09, 'structure'), L('Plasterboard', 'Plasterboard', 0.01, 'finish')] },
  { name: 'Double brick 280', layers: [L('Brick', 'Brick', 0.11, 'finish'), L('Cavity', 'Air', 0.05, 'air'), L('Brick', 'Brick', 0.11, 'structure'), L('Plaster', 'Plaster', 0.01, 'finish')] },
  { name: 'Weatherboard 120', layers: [L('Weatherboard', 'Timber cladding', 0.02, 'finish'), L('Timber frame', 'Timber', 0.09, 'structure'), L('Plasterboard', 'Plasterboard', 0.01, 'finish')] },
  { name: 'Internal stud 90', layers: [L('Plasterboard', 'Plasterboard', 0.01, 'finish'), L('Timber stud', 'Timber', 0.07, 'structure'), L('Plasterboard', 'Plasterboard', 0.01, 'finish')] },
  { name: 'Internal brick 130', layers: [L('Plaster', 'Plaster', 0.01, 'finish'), L('Brick', 'Brick', 0.11, 'structure'), L('Plaster', 'Plaster', 0.01, 'finish')] },
];

const DOORS = [
  { name: 'Single 820', width: 0.82, height: 2.04, frame: 0.03, panel: 'single' },
  { name: 'Single 920', width: 0.92, height: 2.04, frame: 0.03, panel: 'single' },
  { name: 'Double 1640', width: 1.64, height: 2.04, frame: 0.03, panel: 'double' },
  { name: 'Sliding 2400', width: 2.4, height: 2.1, frame: 0.04, panel: 'sliding' },
];

const WINDOWS = [
  { name: '1800 × 1200', width: 1.8, height: 1.2, sill: 0.9, frame: 0.05, panes: 2 },
  { name: '1200 × 1200', width: 1.2, height: 1.2, sill: 0.9, frame: 0.05, panes: 2 },
  { name: '600 × 600', width: 0.6, height: 0.6, sill: 1.5, frame: 0.05, panes: 1 },
];

/** Adds the starter types and returns the default type id of each category. */
export function addStarterTypes(model) {
  return model.transaction('Starter types', () => {
    const ids = {
      wall: WALLS.map((w) => model.addType({ category: 'wall', ...w })),
      door: DOORS.map((d) => model.addType({ category: 'door', ...d })),
      window: WINDOWS.map((w) => model.addType({ category: 'window', ...w })),
    };
    return { wall: ids.wall[0], door: ids.door[0], window: ids.window[0] };
  });
}

/** Total wall width: the sum of its layers. */
export const wallWidth = (type) => type.layers.reduce((s, l) => s + l.thickness, 0);
