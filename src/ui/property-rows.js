// What the Properties panel and Project Browser show, as plain data (the panels only draw it).
import { dist } from '../model/geom.js';
import { openingRange } from '../model/openings.js';

const LOCATION_LINES = [
  { value: 'exterior', label: 'Exterior face' },
  { value: 'centre', label: 'Wall centre' },
  { value: 'interior', label: 'Interior face' },
];

const mm = (m) => Math.round(m * 10000) / 10; // metres → mm, to 0.1 mm

/** Row definitions per category: how to read each value from an element. */
function definitions(model, category) {
  const typeRow = {
    key: 'type', label: 'Type', kind: 'select',
    options: model.typesOf(category).map((t) => ({ value: t.id, label: t.name })),
    read: (e) => e.typeId,
  };
  if (category === 'wall') {
    return [
      typeRow,
      { key: 'levelId', label: 'Base level', kind: 'select', options: model.sortedLevels().map((l) => ({ value: l.id, label: l.name })), read: (e) => e.levelId },
      { key: 'locationLine', label: 'Location line', kind: 'select', options: LOCATION_LINES, read: (e) => e.locationLine },
      { key: 'height', label: 'Height', kind: 'number', unit: 'mm', read: (e) => mm(e.height) },
      { key: 'length', label: 'Length', kind: 'number', unit: 'mm', readonly: true, read: (e) => mm(dist(e.a, e.b)) },
    ];
  }
  if (category === 'door') {
    return [
      typeRow,
      { key: 'flipFacing', label: 'Opens outwards', kind: 'bool', read: (e) => !!e.flipFacing },
      { key: 'flipHand', label: 'Hinge on the other side', kind: 'bool', read: (e) => !!e.flipHand },
    ];
  }
  if (category === 'window') {
    return [
      typeRow,
      { key: 'sill', label: 'Sill height', kind: 'number', unit: 'mm', read: (e) => mm(e.sill) },
      { key: 'flipFacing', label: 'Flip facing', kind: 'bool', read: (e) => !!e.flipFacing },
    ];
  }
  return [];
}

const same = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-6 : a === b);

/**
 * Rows for the selected elements. With several elements of one category, a value that differs
 * between them has mixed: true. Different categories give a single count row.
 */
export function propertyRows(model, selection) {
  const els = [...selection].map((id) => model.get(id)).filter(Boolean);
  if (!els.length) return [];
  const cats = new Set(els.map((e) => e.category));
  if (cats.size > 1) return [{ key: 'count', label: 'Selected', kind: 'text', readonly: true, value: `${els.length} elements`, mixed: false }];
  return definitions(model, els[0].category).map(({ read, ...row }) => {
    const values = els.map(read);
    const mixed = values.some((v) => !same(v, values[0]));
    return { ...row, value: mixed ? null : values[0], mixed };
  });
}

/** Applies one value to every selected element in one undo step. Numbers come in mm. */
export function applyProperty(model, selection, key, value) {
  const els = [...selection].map((id) => model.get(id)).filter(Boolean);
  if (!els.length) return { ok: true };
  const row = definitions(model, els[0].category).find((r) => r.key === key);
  if (!row || row.readonly) return { error: 'read-only' };

  if (key === 'type') {
    const type = model.get(value);
    const offsets = new Map();
    for (const e of els) {
      if (e.category !== 'door' && e.category !== 'window') continue;
      const range = openingRange(model, e.hostId, type.width);
      if (!range) return { error: 'too-wide' };
      offsets.set(e.id, Math.min(range.hi, Math.max(range.lo, e.offset)));
    }
    model.transaction('Change type', () => {
      for (const e of els) model.updateElement(e.id, offsets.has(e.id) ? { typeId: value, offset: offsets.get(e.id) } : { typeId: value });
    });
    return { ok: true };
  }

  const stored = row.kind === 'number' ? Number(value) / 1000 : value;
  if (row.kind === 'number' && !(Number.isFinite(stored) && stored > 0)) return { error: 'not-a-number' };
  model.transaction(`Set ${row.label.toLowerCase()}`, () => {
    for (const e of els) model.updateElement(e.id, { [key]: stored });
  });
  return { ok: true };
}

/**
 * Flips walls so their exterior faces the other way. Doors and windows stay where they are
 * and keep opening the same way.
 */
export function flipWalls(model, selection) {
  const walls = [...selection].map((id) => model.get(id)).filter((e) => e?.category === 'wall');
  if (!walls.length) return;
  model.transaction('Flip wall', () => {
    for (const w of walls) {
      const L = dist(w.a, w.b);
      model.updateElement(w.id, { a: w.b, b: w.a });
      for (const o of model.elements.values()) {
        if (o.hostId !== w.id) continue;
        const patch = { offset: L - o.offset, flipFacing: !o.flipFacing };
        if (o.category === 'door') patch.flipHand = !o.flipHand;
        model.updateElement(o.id, patch);
      }
    }
  });
}

/** The Project Browser tree: views, then types by category. */
export function browserTree(model) {
  const typeGroup = (cat, label) => ({
    id: `types-${cat}`, label, kind: 'group',
    children: model.typesOf(cat).map((t) => ({ id: t.id, label: t.name, kind: 'type' })),
  });
  return [
    {
      id: 'views', label: 'Views', kind: 'group', children: [
        { id: 'plans', label: 'Floor Plans', kind: 'group', children: model.sortedLevels().map((l) => ({ id: l.id, label: l.name, kind: 'plan' })) },
        { id: 'views-3d', label: '3D Views', kind: 'group', children: [{ id: 'view-3d', label: '{3D}', kind: '3d' }] },
      ],
    },
    { id: 'types', label: 'Types', kind: 'group', children: [typeGroup('wall', 'Walls'), typeGroup('door', 'Doors'), typeGroup('window', 'Windows')] },
  ];
}
