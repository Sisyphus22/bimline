// Bimline app entry: builds the workspace and wires commands.
import { createRibbon } from './ui/ribbon.js';
import { icons } from './ui/icons.js';
import { Model } from './model/model.js';
import { addStarterTypes } from './model/types.js';
import { planPrimitives } from './views/plan-primitives.js';
import { PlanView } from './views/plan-view.js';
import { buildDemoHouse } from './demo.js';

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

export class App {
  constructor() {
    this.model = new Model();
    this.defaults = addStarterTypes(this.model);
    this.model._undo = []; // the starter library is not an undo step
    this.levelId = this.model.sortedLevels()[0].id;
    this.selection = new Set();
    this.status = document.getElementById('status');
    this.main = document.getElementById('main');

    const canvas = document.createElement('canvas');
    document.getElementById('view-plan').append(canvas);
    this.plan = new PlanView(canvas);

    this.ribbon = createRibbon(document.getElementById('ribbon'), TABS, (id) => this.command(id));
    this.ribbon.setActive('tool-select');

    let pending = false;
    this.model.on('change', () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; this.refresh(); });
    });
    window.addEventListener('keydown', (e) => this.key(e));
    this.refresh();
  }

  refresh() {
    this.plan.render(planPrimitives(this.model, this.levelId, { selection: this.selection }), this.preview ?? []);
    document.getElementById('plan-tab').textContent = `Floor Plan: ${this.model.get(this.levelId).name}`;
  }

  command(id) {
    if (id === 'view-plan') this.main.className = 'single-plan';
    else if (id === 'view-3d') this.main.className = 'single-3d';
    else if (id === 'view-tile') this.main.className = '';
    else if (id.startsWith('tool-')) this.ribbon.setActive(id);
    this.status.textContent = id;
  }

  key(e) {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (e.key === 'f' || e.key === 'F') this.plan.zoomExtents();
    if (e.ctrlKey && e.key.toLowerCase() === 'z') { this.model.undo(); e.preventDefault(); }
    if (e.ctrlKey && e.key.toLowerCase() === 'y') { this.model.redo(); e.preventDefault(); }
  }

  demo() {
    buildDemoHouse(this.model, this.defaults);
    this.refresh();
    this.plan.zoomExtents();
  }
}

if (typeof document !== 'undefined') {
  const start = () => { window.bimline = new App(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}
