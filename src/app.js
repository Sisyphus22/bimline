// Bimline app entry: builds the workspace and wires commands.
import { createRibbon } from './ui/ribbon.js';
import { icons } from './ui/icons.js';
import { Model } from './model/model.js';
import { addStarterTypes } from './model/types.js';
import { planPrimitives } from './views/plan-primitives.js';
import { PlanView } from './views/plan-view.js';
import { buildDemoHouse } from './demo.js';
import { createWallTool } from './tools/wall-tool.js';
import { createOpeningTool } from './tools/opening-tool.js';
import { createSelectTool } from './tools/select-tool.js';
import { renderProperties } from './ui/properties.js';
import { renderBrowser } from './ui/browser.js';
import { openTypeEditor } from './ui/type-editor.js';
import { View3D } from './views/view3d.js';
import { FileMenu } from './ui/file-menu.js';
import { host } from './ui/host.js';
import { addLevelAbove } from './model/levels.js';

const KEYS = { v: 'tool-select', w: 'tool-wall', d: 'tool-door', n: 'tool-window' };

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
    this.selection = new Set();
    this.projectName = 'Untitled Project';
    this.projectPath = null;
    this.dirty = false;
    this.model = App.blankModel();
    this.levelId = this.model.sortedLevels()[0].id;
    this.status = document.getElementById('status');
    this.main = document.getElementById('main');

    const canvas = document.createElement('canvas');
    document.getElementById('view-plan').append(canvas);
    this.plan = new PlanView(canvas);
    this.version = 0;
    this.view3d = window.THREE ? new View3D(document.getElementById('view-3d'), this.model, {
      onPick: (id, mods) => {
        if (!(mods.ctrl || mods.shift)) this.selection.clear();
        if (id) { if ((mods.ctrl || mods.shift) && this.selection.has(id)) this.selection.delete(id); else this.selection.add(id); }
        this.refresh();
      },
    }) : null;

    this.ribbon = createRibbon(document.getElementById('ribbon'), TABS, (id) => this.command(id));
    this.ctx = {
      levelId: this.levelId, lastType: App.firstTypes(this.model), selection: this.selection, pixelSize: this.plan.pixelSize(),
      status: (s) => { this.status.textContent = s || 'Ready'; },
      onSelection: () => this.refresh(),
    };
    this.setTool('tool-select');
    this._wirePointer(canvas);

    this.files = new FileMenu(this);
    this._listen();
    window.addEventListener('keydown', (e) => this.key(e));
    this.updateTitle();
    this.refresh();
    this.files.offerRecovery();
    host.initialFile?.().then((f) => { if (f) import('./ui/file-menu.js').then((m) => m.openInto(this, f.bytes, f.name, f.path)); });
  }

  /** A new project: two levels and the starter library, with nothing to undo. */
  static blankModel() {
    const m = new Model();
    addStarterTypes(m);
    m._undo = [];
    return m;
  }

  /** The first type of each category (the default for each tool). */
  static firstTypes(model) {
    const first = (cat) => model.typesOf(cat)[0]?.id;
    return { wall: first('wall'), door: first('door'), window: first('window') };
  }

  _listen() {
    let pending = false;
    const model = this.model;
    model.on('change', () => {
      if (model !== this.model) return; // an old project
      this.version++;
      if (!this.dirty) { this.dirty = true; this.updateTitle(); }
      this.files.changed();
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; this.refresh(); });
    });
  }

  /** Swaps in another project (null for a new one). */
  setModel(model, { name = 'Untitled Project', path = null, dirty = false } = {}) {
    this.tool?.cancel();
    this.model = model ?? App.blankModel();
    this.projectName = name;
    this.projectPath = path;
    this.dirty = dirty;
    this.selection.clear();
    this.levelId = this.model.sortedLevels()[0].id;
    this.ctx.levelId = this.levelId;
    this.ctx.lastType = App.firstTypes(this.model);
    if (this.view3d) { this.view3d.model = this.model; this.view3d.firstFit = true; }
    this.version++;
    this._listen();
    this.setTool('tool-select');
    this.updateTitle();
    this.refresh();
    this.plan.zoomExtents();
    this.view3d?.zoomExtents();
  }

  markSaved(path) {
    this.projectPath = path;
    const base = String(path).split(/[\\/]/).pop().replace(/\.bimline$/i, '');
    if (base) this.projectName = base;
    this.dirty = false;
    this.updateTitle();
  }

  updateTitle() {
    document.getElementById('project-name').textContent = `${this.projectName}${this.dirty ? ' *' : ''}`;
    const title = `${this.projectName}${this.dirty ? ' *' : ''} — Bimline`;
    if (host.setTitle) host.setTitle(title); else document.title = title;
  }

  setTool(id) {
    this.tool?.cancel();
    const make = {
      'tool-select': () => createSelectTool(this.model, this.ctx),
      'tool-wall': () => createWallTool(this.model, this.ctx),
      'tool-door': () => createOpeningTool(this.model, this.ctx, 'door'),
      'tool-window': () => createOpeningTool(this.model, this.ctx, 'window'),
    }[id];
    if (!make) return;
    this.tool = make();
    this.toolId = id;
    this.ribbon.setActive(id);
    this.plan.canvas.style.cursor = this.tool.cursor;
    const hints = {
      'tool-select': 'Click or drag a box to select · Delete removes · M moves',
      'tool-wall': 'Wall: click the start point',
      'tool-door': 'Door: click a wall · Space flips',
      'tool-window': 'Window: click a wall · Space flips',
    };
    this.ctx.status(hints[id]);
    this.refresh();
  }

  _wirePointer(canvas) {
    const at = (e) => { this.ctx.pixelSize = this.plan.pixelSize(); return this.plan.eventToWorld(e); };
    const mods = (e) => ({ ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey });
    canvas.addEventListener('pointermove', (e) => { this.tool.move(at(e), mods(e)); this.drawPreview(); });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      this.tool.down(at(e), mods(e));
      this.drawPreview();
    });
    canvas.addEventListener('pointerup', (e) => {
      if (e.button !== 0) return;
      this.tool.up(at(e), mods(e));
      this.refresh();
    });
  }

  drawPreview() {
    this.plan.render(this.plan.prims, this.tool?.preview() ?? []);
  }

  get toolCategory() {
    return { 'tool-wall': 'wall', 'tool-door': 'door', 'tool-window': 'window' }[this.toolId] ?? null;
  }

  get levelName() { return this.model.get(this.levelId).name; }

  editType(typeId) { openTypeEditor(this, typeId); }

  openPlan(levelId) {
    this.tool.cancel();
    this.levelId = levelId;
    this.ctx.levelId = levelId;
    this.selection.clear();
    if (this.main.className === 'single-3d') this.main.className = 'single-plan';
    this.refresh();
  }

  refreshPanels() {
    renderProperties(document.getElementById('properties'), this);
    renderBrowser(document.getElementById('browser'), this.model, {
      activeId: this.levelId,
      onPlan: (id) => this.openPlan(id),
      on3d: () => { this.main.className = 'single-3d'; },
      onType: (id) => this.editType(id),
    });
  }

  refresh() {
    for (const id of [...this.selection]) if (!this.model.get(id)) this.selection.delete(id);
    this.refreshPanels();
    const key = `${this.version}|${[...this.selection].join(',')}`;
    if (this.view3d && key !== this._key3d) { this._key3d = key; this.view3d.render(this.selection); }
    this.plan.render(planPrimitives(this.model, this.levelId, { selection: this.selection }), this.tool?.preview() ?? []);
    document.getElementById('plan-tab').textContent = `Floor Plan: ${this.model.get(this.levelId).name}`;
  }

  command(id) {
    if (id === 'file-menu') { this.files.toggle(document.querySelector('.ribbon-tab.file') ?? document.getElementById('ribbon')); return; }
    if (id === 'add-level') {
      const lvl = addLevelAbove(this.model);
      this.openPlan(lvl);
      this.ctx.status(`Added ${this.model.get(lvl).name} — its floor plan is open`);
      return;
    }
    if (id === 'view-plan') this.main.className = 'single-plan';
    else if (id === 'view-3d') this.main.className = 'single-3d';
    else if (id === 'view-tile') this.main.className = '';
    else if (id === 'tool-move') { if (this.toolId !== 'tool-select') this.setTool('tool-select'); this.tool.key('m'); }
    else if (id.startsWith('tool-')) this.setTool(id);
  }

  key(e) {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
    const k = e.key;
    if (e.ctrlKey || e.metaKey) {
      const lk = k.toLowerCase();
      if (lk === 's') { e.preventDefault(); this.files.save(e.shiftKey); return; }
      if (lk === 'o') { e.preventDefault(); this.files.open(); return; }
      if (lk === 'n') { e.preventDefault(); this.files.newProject(); return; }
      if (k.toLowerCase() === 'z') { this.tool.cancel(); this.model.undo(); e.preventDefault(); }
      if (k.toLowerCase() === 'y') { this.tool.cancel(); this.model.redo(); e.preventDefault(); }
      return;
    }
    const r = this.tool.key(k);
    if (r === 'exit') { this.setTool('tool-select'); e.preventDefault(); return; }
    if (r === 'handled') { e.preventDefault(); this.refresh(); return; }
    if (KEYS[k.toLowerCase()]) { this.setTool(KEYS[k.toLowerCase()]); return; }
    if (k === 'm' || k === 'M') { this.command('tool-move'); this.refresh(); return; }
    if (k === 'f' || k === 'F') { this.plan.zoomExtents(); this.view3d?.zoomExtents(); }
    this.refresh();
  }

  demo() {
    buildDemoHouse(this.model, App.firstTypes(this.model));
    this.refresh();
    this.plan.zoomExtents();
    this.view3d?.zoomExtents();
  }
}

if (typeof document !== 'undefined') {
  const start = () => { window.bimline = new App(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}
