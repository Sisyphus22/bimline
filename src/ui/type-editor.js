// Type editor dialog. Every change applies to the type straight away, so all its instances update.
import { el } from './properties.js';
import { wallWidth } from '../model/types.js';

const FUNCTIONS = [
  { value: 'finish', label: 'Finish' },
  { value: 'structure', label: 'Structure' },
  { value: 'insulation', label: 'Insulation' },
  { value: 'air', label: 'Air gap' },
];
const MATERIAL_COLOURS = {
  Brick: '#C9826B', Air: '#FFFFFF', Timber: '#D9B77E', Plasterboard: '#EDEDED', Plaster: '#EDEDED',
  'Timber cladding': '#C8A06A', Insulation: '#F2E27A', Concrete: '#BDBDBD',
};

const mm = (m) => Math.round(m * 10000) / 10;

/** Opens the editor for typeId. app gives: model, ctx (status), refreshPanels(). */
export function openTypeEditor(app, typeId) {
  const { model } = app;
  document.querySelector('.dialog-backdrop')?.remove();
  const backdrop = el('div', { class: 'dialog-backdrop' });
  const dialog = el('div', { class: 'dialog', role: 'dialog' });
  backdrop.append(dialog);
  document.body.append(backdrop);
  let current = typeId;

  const close = () => { backdrop.remove(); window.removeEventListener('keydown', onKey, true); app.refreshPanels(); };
  const onKey = (e) => { if (e.key === 'Escape' && !(e.target instanceof HTMLInputElement)) { e.stopPropagation(); close(); } };
  window.addEventListener('keydown', onKey, true);
  backdrop.addEventListener('pointerdown', (e) => { if (e.target === backdrop) close(); });

  const update = (label, patch) => {
    model.transaction(label, () => model.updateType(current, patch));
    draw();
    app.refreshPanels();
  };
  const mmInput = (value, onSet) => el('input', {
    type: 'text', value: String(mm(value)), class: 'num',
    onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); },
    onchange: (e) => {
      const v = Number(e.target.value) / 1000;
      if (Number.isFinite(v) && v > 0) onSet(v);
      else { app.ctx.status('Type a size in mm'); e.target.value = String(mm(value)); }
    },
  });

  function nameBar(type) {
    const bar = el('div', { class: 'dialog-row' });
    const types = model.typesOf(type.category);
    bar.append(el('label', {}, 'Type'),
      el('select', { onchange: (e) => { current = e.target.value; draw(); } }, ...types.map((t) => el('option', { value: t.id, selected: t.id === current }, t.name))));
    const nameBox = el('input', { type: 'text', placeholder: 'New name', class: 'name' });
    const named = () => nameBox.value.trim();
    const taken = (n) => types.some((t) => t.name === n);
    bar.append(nameBox,
      el('button', {
        onclick: () => {
          const n = named() || `${type.name} copy`;
          if (taken(n)) { app.ctx.status(`There is already a type called “${n}”`); return; }
          current = model.transaction('Duplicate type', () => model.duplicateType(current, n));
          draw(); app.refreshPanels();
        },
      }, 'Duplicate'),
      el('button', {
        onclick: () => {
          const n = named();
          if (!n) { app.ctx.status('Type the new name first'); return; }
          if (taken(n)) { app.ctx.status(`There is already a type called “${n}”`); return; }
          update('Rename type', { name: n });
        },
      }, 'Rename'));
    return bar;
  }

  function wallLayers(type) {
    const layers = type.layers;
    const total = wallWidth(type);
    const strip = el('div', { class: 'layer-strip', title: 'Exterior on the left, interior on the right' },
      ...layers.map((l) => el('div', { style: `flex:${l.thickness};background:${MATERIAL_COLOURS[l.material] ?? '#DDE6EE'}`, title: `${l.name} ${mm(l.thickness)} mm` })));
    const set = (i, patch) => update('Edit layer', { layers: layers.map((l, j) => (j === i ? { ...l, ...patch } : l)) });
    const moveLayer = (i, d) => {
      const next = [...layers];
      const j = i + d;
      if (j < 0 || j >= next.length) return;
      [next[i], next[j]] = [next[j], next[i]];
      update('Move layer', { layers: next });
    };
    const table = el('table', { class: 'layer-table' },
      el('tr', {}, el('th', {}, ''), el('th', {}, 'Function'), el('th', {}, 'Material'), el('th', {}, 'Thickness (mm)'), el('th', {}, '')));
    layers.forEach((l, i) => {
      table.append(el('tr', {},
        el('td', { class: 'idx' }, String(i + 1)),
        el('td', {}, el('select', { onchange: (e) => set(i, { function: e.target.value }) }, ...FUNCTIONS.map((f) => el('option', { value: f.value, selected: f.value === l.function }, f.label)))),
        el('td', {}, el('input', { type: 'text', value: l.material, onchange: (e) => set(i, { material: e.target.value.trim() || l.material, name: e.target.value.trim() || l.name }) })),
        el('td', {}, mmInput(l.thickness, (v) => set(i, { thickness: v }))),
        el('td', { class: 'layer-buttons' },
          el('button', { title: 'Move towards the exterior', disabled: i === 0, onclick: () => moveLayer(i, -1) }, '▲'),
          el('button', { title: 'Move towards the interior', disabled: i === layers.length - 1, onclick: () => moveLayer(i, 1) }, '▼'),
          el('button', { title: 'Remove layer', disabled: layers.length === 1, onclick: () => update('Remove layer', { layers: layers.filter((_, j) => j !== i) }) }, '✕'))));
    });
    return [
      el('div', { class: 'dialog-sub' }, `Layers — exterior first · total ${mm(total)} mm`),
      strip,
      table,
      el('div', { class: 'dialog-row' }, el('button', { onclick: () => update('Add layer', { layers: [...layers, { name: 'Plasterboard', material: 'Plasterboard', thickness: 0.01, function: 'finish' }] }) }, 'Add layer')),
    ];
  }

  function openingSizes(type) {
    const rows = [['Width', 'width'], ['Height', 'height']];
    if (type.category === 'window') rows.push(['Default sill', 'sill']);
    const table = el('table', { class: 'prop-table' });
    for (const [label, key] of rows) table.append(el('tr', {}, el('th', {}, `${label} (mm)`), el('td', {}, mmInput(type[key], (v) => update(`Set ${label.toLowerCase()}`, { [key]: v })))));
    if (type.category === 'door') {
      table.append(el('tr', {}, el('th', {}, 'Panel'), el('td', {}, el('select', { onchange: (e) => update('Set panel', { panel: e.target.value }) },
        ...[['single', 'Single swing'], ['double', 'Double swing'], ['sliding', 'Sliding']].map(([v, t]) => el('option', { value: v, selected: v === type.panel }, t))))));
    }
    return [table];
  }

  function draw() {
    const type = model.get(current);
    dialog.replaceChildren(
      el('div', { class: 'dialog-title' }, el('span', {}, `Edit Type — ${type.name}`), el('button', { class: 'dialog-x', title: 'Close', onclick: close }, '✕')),
      nameBar(type),
      ...(type.category === 'wall' ? wallLayers(type) : openingSizes(type)),
      el('div', { class: 'dialog-foot' }, el('span', { class: 'hint' }, 'Changes apply to every element of this type. Ctrl+Z undoes them.'), el('button', { class: 'primary', onclick: close }, 'Done')),
    );
  }
  draw();
}
