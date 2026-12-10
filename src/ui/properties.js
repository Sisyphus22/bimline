// Properties panel: type dropdown, instance rows, Edit Type… (and Flip for walls).
import { propertyRows, applyProperty, flipWalls } from './property-rows.js';

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((k) => k !== null && k !== undefined));
  return n;
};

const CATEGORY_LABEL = { wall: 'Walls', door: 'Doors', window: 'Windows' };

/**
 * Draws the panel. app gives: model, selection, ctx (lastType, status), toolCategory (or null),
 * levelName, editType(typeId).
 */
export function renderProperties(root, app) {
  root.replaceChildren();
  const { model, selection } = app;
  const els = [...selection].map((id) => model.get(id)).filter(Boolean);
  const say = (r) => {
    if (r?.error === 'too-wide') app.ctx.status('That type is too wide for its wall');
    else if (r?.error === 'not-a-number') app.ctx.status('Type a number in mm');
  };

  // nothing selected: the type the active tool will draw with, or the view
  if (!els.length) {
    const cat = app.toolCategory;
    if (cat) {
      const types = model.typesOf(cat);
      const sel = el('select', { class: 'type-select', onchange: (e) => { app.ctx.lastType[cat] = e.target.value; } },
        ...types.map((t) => el('option', { value: t.id, selected: t.id === app.ctx.lastType[cat] }, t.name)));
      root.append(el('div', { class: 'prop-type' }, el('div', { class: 'prop-cat' }, `New ${CATEGORY_LABEL[cat].toLowerCase().slice(0, -1)}`), sel),
        el('div', { class: 'prop-actions' }, el('button', { onclick: () => app.editType(app.ctx.lastType[cat]) }, 'Edit Type…')));
    } else {
      root.append(el('div', { class: 'prop-type' }, el('div', { class: 'prop-cat' }, `Floor Plan: ${app.levelName}`)));
    }
    return;
  }

  const rows = propertyRows(model, selection);
  const typeRow = rows.find((r) => r.key === 'type');
  const cat = new Set(els.map((e) => e.category)).size === 1 ? els[0].category : null;
  const head = el('div', { class: 'prop-type' },
    el('div', { class: 'prop-cat' }, cat ? `${CATEGORY_LABEL[cat] ?? cat} (${els.length})` : `${els.length} elements`));
  if (typeRow) {
    const sel = el('select', { class: 'type-select', onchange: (e) => { say(applyProperty(model, selection, 'type', e.target.value)); app.refreshPanels(); } },
      typeRow.mixed ? el('option', { value: '', selected: true, disabled: true }, '(several types)') : null,
      ...typeRow.options.map((o) => el('option', { value: o.value, selected: o.value === typeRow.value }, o.label)));
    head.append(sel);
  }
  root.append(head);

  const table = el('table', { class: 'prop-table' });
  for (const r of rows) {
    if (r.key === 'type') continue;
    let input;
    const commit = (v) => { say(applyProperty(model, selection, r.key, v)); app.refreshPanels(); };
    if (r.kind === 'select') {
      input = el('select', { onchange: (e) => commit(e.target.value) },
        r.mixed ? el('option', { value: '', selected: true, disabled: true }, '') : null,
        ...r.options.map((o) => el('option', { value: o.value, selected: o.value === r.value }, o.label)));
    } else if (r.kind === 'bool') {
      input = el('input', { type: 'checkbox', checked: !!r.value, onchange: (e) => commit(e.target.checked) });
      if (r.mixed) input.indeterminate = true;
    } else {
      input = el('input', {
        type: 'text', value: r.mixed ? '' : String(r.value ?? ''), placeholder: r.mixed ? 'varies' : '', readonly: r.readonly,
        onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { e.target.value = r.mixed ? '' : String(r.value); e.target.blur(); } },
        onchange: (e) => { if (e.target.value !== '') commit(e.target.value); },
      });
    }
    table.append(el('tr', {}, el('th', {}, r.label + (r.unit ? ` (${r.unit})` : '')), el('td', {}, input)));
  }
  root.append(table);

  const actions = el('div', { class: 'prop-actions' });
  if (typeRow && !typeRow.mixed) actions.append(el('button', { onclick: () => app.editType(typeRow.value) }, 'Edit Type…'));
  if (cat === 'wall') actions.append(el('button', { title: 'Swap the exterior and interior sides', onclick: () => { flipWalls(model, selection); app.refreshPanels(); } }, 'Flip'));
  root.append(actions);
}

export { el };
