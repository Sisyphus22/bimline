// .bimline project files: a zip holding model.json. JSZip comes from the global JSZip (vendored).
import { Model } from './model.js';

export const FORMAT = 'bimline';
export const VERSION = 1;

export class BimlineFileError extends Error {
  constructor(message) {
    super(message);
    this.name = 'BimlineFileError';
  }
}

const clone = (v) => structuredClone(v);

/** The whole model as plain JSON-ready data. */
export function serialize(model) {
  return {
    format: FORMAT,
    version: VERSION,
    levels: [...model.levels.values()].map(clone),
    types: [...model.types.values()].map(clone),
    elements: [...model.elements.values()].map(clone),
  };
}

const isPoint = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.y);

function check(obj) {
  if (!obj || typeof obj !== 'object' || obj.format !== FORMAT || !Number.isInteger(obj.version)) {
    throw new BimlineFileError('This is not a Bimline project.');
  }
  if (obj.version > VERSION) throw new BimlineFileError('This project was made with a newer version of Bimline.');
  const damaged = (why) => { throw new BimlineFileError(`The project file is damaged (${why}).`); };
  for (const key of ['levels', 'types', 'elements']) if (!Array.isArray(obj[key])) damaged(`no ${key}`);
  const levels = new Set(obj.levels.map((l) => l?.id));
  const types = new Map(obj.types.map((t) => [t?.id, t]));
  const elements = new Map(obj.elements.map((e) => [e?.id, e]));
  if (!obj.levels.length) damaged('no levels');
  for (const l of obj.levels) if (typeof l?.id !== 'string' || !Number.isFinite(l.elevation) || !(l.height > 0)) damaged('a level');
  for (const t of obj.types) {
    if (typeof t?.id !== 'string') damaged('a type');
    if (t.category === 'wall' && !(Array.isArray(t.layers) && t.layers.length && t.layers.every((l) => l.thickness > 0))) damaged(`wall type ${t.name}`);
    if ((t.category === 'door' || t.category === 'window') && !(t.width > 0 && t.height > 0)) damaged(`type ${t.name}`);
  }
  for (const e of obj.elements) {
    if (typeof e?.id !== 'string') damaged('an element');
    if (types.get(e.typeId)?.category !== e.category) damaged(`${e.category} ${e.id} has no type`);
    if (e.category === 'wall') {
      if (!levels.has(e.levelId) || !isPoint(e.a) || !isPoint(e.b) || !(e.height > 0)) damaged(`wall ${e.id}`);
    } else if (e.category === 'door' || e.category === 'window') {
      if (elements.get(e.hostId)?.category !== 'wall' || !Number.isFinite(e.offset)) damaged(`${e.category} ${e.id}`);
    }
  }
}

/** Builds a Model from serialized data, or throws BimlineFileError. Opening is not an undo step. */
export function deserialize(obj) {
  check(obj);
  const m = new Model({ empty: true });
  m.transaction('Open', () => {
    for (const l of obj.levels) m._put(m.levels, l.id, clone(l));
    for (const t of obj.types) m._put(m.types, t.id, clone(t));
    for (const e of obj.elements) m._put(m.elements, e.id, clone(e));
  });
  m._undo = [];
  m._redo = [];
  return m;
}

function zipLib() {
  const JSZip = globalThis.JSZip;
  if (!JSZip) throw new Error('JSZip is not loaded');
  return JSZip;
}

/** A .bimline file's bytes. */
export async function saveZip(model) {
  const zip = new (zipLib())();
  zip.file('model.json', JSON.stringify(serialize(model)));
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } });
}

/** Opens a .bimline file's bytes, or rejects with BimlineFileError. */
export async function openZip(bytes) {
  let zip;
  try {
    zip = await zipLib().loadAsync(bytes);
  } catch {
    throw new BimlineFileError('This is not a Bimline project.');
  }
  const entry = zip.file('model.json');
  if (!entry) throw new BimlineFileError('This is not a Bimline project.');
  let obj;
  try {
    obj = JSON.parse(await entry.async('string'));
  } catch {
    throw new BimlineFileError('The project file is damaged (unreadable model).');
  }
  return deserialize(obj);
}
