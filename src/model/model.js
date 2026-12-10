// The Bimline model: levels, types and elements stored once, as plain data.
// Every view is generated from it. Changes happen inside transactions, and each
// transaction is one undo step.

const newId = (prefix) => `${prefix}-${globalThis.crypto.randomUUID()}`;
const clone = (v) => (v === undefined ? undefined : structuredClone(v));

export class Model {
  static IFC_CLASS = Object.freeze({
    wall: 'IfcWall', door: 'IfcDoor', window: 'IfcWindow', level: 'IfcBuildingStorey',
  });

  constructor({ empty = false } = {}) {
    this.levels = new Map();
    this.types = new Map();
    this.elements = new Map();
    this._undo = [];
    this._redo = [];
    this._tx = null;
    this._listeners = new Set();
    if (!empty) {
      this.transaction('levels', () => {
        this.addLevel({ name: 'Ground Floor', elevation: 0, height: 2.7 });
        this.addLevel({ name: 'Level 2', elevation: 2.7, height: 2.7 });
      });
      this._undo = []; // the starting levels are not an undo step
    }
  }

  // ---- reading ----
  get(id) {
    return this.elements.get(id) ?? this.types.get(id) ?? this.levels.get(id);
  }

  byCategory(cat, levelId) {
    const out = [];
    for (const e of this.elements.values()) {
      if (e.category === cat && (levelId === undefined || e.levelId === levelId || this._hostLevel(e) === levelId)) out.push(e);
    }
    return out;
  }

  typesOf(cat) {
    return [...this.types.values()].filter((t) => t.category === cat);
  }

  sortedLevels() {
    return [...this.levels.values()].sort((a, b) => a.elevation - b.elevation);
  }

  _hostLevel(e) {
    return e.hostId ? this.elements.get(e.hostId)?.levelId : undefined;
  }

  // ---- writing (inside a transaction) ----
  addLevel({ name, elevation, height = 2.7 }) {
    const id = newId('level');
    this._put(this.levels, id, { id, category: 'level', name, elevation, height });
    return id;
  }

  addType(t) {
    const id = newId(`type-${t.category}`);
    this._put(this.types, id, { ...clone(t), id });
    return id;
  }

  duplicateType(id, name) {
    const src = this.types.get(id);
    if (!src) throw new Error(`No type ${id}`);
    return this.addType({ ...clone(src), name });
  }

  updateType(id, patch) {
    const t = this.types.get(id);
    if (!t) throw new Error(`No type ${id}`);
    this._put(this.types, id, { ...clone(t), ...clone(patch), id });
  }

  updateLevel(id, patch) {
    const l = this.levels.get(id);
    this._put(this.levels, id, { ...clone(l), ...clone(patch), id });
  }

  addElement(el) {
    const id = newId(el.category);
    this._put(this.elements, id, { ...clone(el), id });
    return id;
  }

  updateElement(id, patch) {
    const e = this.elements.get(id);
    if (!e) throw new Error(`No element ${id}`);
    this._put(this.elements, id, { ...clone(e), ...clone(patch), id });
  }

  removeElement(id) {
    for (const e of [...this.elements.values()]) if (e.hostId === id) this._put(this.elements, e.id, undefined);
    this._put(this.elements, id, undefined);
  }

  // ---- transactions, undo, events ----
  transaction(label, fn) {
    if (this._tx) return fn(); // nested: join the outer transaction
    this._tx = { label, changes: new Map() };
    let result;
    try {
      result = fn();
    } catch (err) {
      this._rollback(this._tx);
      this._tx = null;
      throw err;
    }
    const tx = this._tx;
    this._tx = null;
    if (tx.changes.size) {
      this._undo.push(tx);
      this._redo = [];
      this._emit(new Set(tx.changes.keys()));
    }
    return result;
  }

  get canUndo() { return this._undo.length > 0; }
  get canRedo() { return this._redo.length > 0; }

  undo() {
    const tx = this._undo.pop();
    if (!tx) return;
    this._apply(tx, 'before');
    this._redo.push(tx);
    this._emit(new Set(tx.changes.keys()));
  }

  redo() {
    const tx = this._redo.pop();
    if (!tx) return;
    this._apply(tx, 'after');
    this._undo.push(tx);
    this._emit(new Set(tx.changes.keys()));
  }

  on(event, cb) {
    if (event !== 'change') throw new Error(`Unknown event ${event}`);
    this._listeners.add(cb);
    return () => this._listeners.delete(cb);
  }

  _put(map, id, value) {
    if (!this._tx) throw new Error('Model changes must happen inside model.transaction()');
    const ch = this._tx.changes;
    if (!ch.has(id)) ch.set(id, { map, before: clone(map.get(id)) });
    if (value === undefined) map.delete(id);
    else map.set(id, value);
    ch.get(id).after = clone(value);
  }

  _apply(tx, which) {
    for (const [id, c] of tx.changes) {
      const v = c[which];
      if (v === undefined) c.map.delete(id);
      else c.map.set(id, clone(v));
    }
  }

  _rollback(tx) {
    this._apply(tx, 'before');
  }

  _emit(ids) {
    for (const cb of this._listeners) cb({ ids });
  }
}
