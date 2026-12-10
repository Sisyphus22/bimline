// Bimline app entry: builds the workspace and wires commands.
import { createRibbon } from './ui/ribbon.js';
import { icons } from './ui/icons.js';

const TABS = [
  {
    id: 'architecture', label: 'Architecture',
    groups: [
      { label: 'Select', buttons: [{ id: 'tool-select', label: 'Modify', icon: icons.modify, key: 'V' }] },
      {
        label: 'Build', buttons: [
          { id: 'tool-wall', label: 'Wall', icon: icons.wall, key: 'W' },
          { id: 'tool-door', label: 'Door', icon: icons.door, key: 'D' },
          { id: 'tool-window', label: 'Window', icon: icons.window, key: 'N' },
        ],
      },
      { label: 'Datum', buttons: [{ id: 'add-level', label: 'Level', icon: icons.level }] },
      { label: 'Modify', buttons: [{ id: 'tool-move', label: 'Move', icon: icons.move, key: 'M' }] },
    ],
  },
  {
    id: 'view', label: 'View',
    groups: [{
      label: 'Windows', buttons: [
        { id: 'view-plan', label: 'Plan', icon: icons.plan },
        { id: 'view-3d', label: '3D', icon: icons.view3d },
        { id: 'view-tile', label: 'Side by side', icon: icons.tile },
      ],
    }],
  },
];

export function boot() {
  const status = document.getElementById('status');
  const main = document.getElementById('main');
  const ribbon = createRibbon(document.getElementById('ribbon'), TABS, (id) => {
    if (id === 'view-plan') main.className = 'single-plan';
    else if (id === 'view-3d') main.className = 'single-3d';
    else if (id === 'view-tile') main.className = '';
    else if (id.startsWith('tool-')) ribbon.setActive(id);
    status.textContent = id;
  });
  ribbon.setActive('tool-select');
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
