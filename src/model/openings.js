// Doors and windows: hosted in a wall, placed by their centre's distance along the wall.
import { add, scale } from './geom.js';
import { wallGeometry } from './walls.js';

export const END_CLEARANCE = 0.05; // keep openings 50 mm clear of the built wall ends

/** The range of centre offsets where an opening of this width fits, or null if it can't fit. */
export function openingRange(model, wallId, width, geo) {
  const wall = model.get(wallId);
  const g = (geo ?? wallGeometry(model, wall.levelId)).get(wallId);
  if (!g) return null;
  const lo = g.start + END_CLEARANCE + width / 2;
  const hi = g.end - END_CLEARANCE - width / 2;
  return lo <= hi + 1e-9 ? { lo, hi: Math.max(lo, hi) } : null;
}

/**
 * Places a door or window of typeId in wallId near offsetWanted (metres from the wall's start).
 * Returns {offset, id}, or {error: 'too-wide'} when it can't fit (and adds nothing).
 */
export function placeOpening(model, wallId, typeId, offsetWanted, extra = {}) {
  const type = model.get(typeId);
  const range = openingRange(model, wallId, type.width);
  if (!range) return { error: 'too-wide' };
  const offset = Math.min(range.hi, Math.max(range.lo, offsetWanted));
  const el = { category: type.category, typeId, hostId: wallId, offset, flipFacing: false, ...extra };
  if (type.category === 'door') el.flipHand = extra.flipHand ?? false;
  if (type.category === 'window') el.sill = extra.sill ?? type.sill;
  const id = model.transaction(`Place ${type.category}`, () => model.addElement(el));
  return { offset, id };
}

/** Where an opening sits: its centre on the wall's centre line, the wall direction and normal, and its size. */
export function openingFrame(model, openingId, geom) {
  const o = model.get(openingId);
  const g = geom.get(o.hostId);
  const type = model.get(o.typeId);
  const k = g.offsets.length - 1;
  const mid = (g.offsets[0] + g.offsets[k]) / 2;
  const centre = add(add(g.axis.a, scale(g.axis.dir, o.offset)), scale(g.axis.normal, mid));
  return {
    centre, dir: g.axis.dir, normal: g.axis.normal,
    width: type.width, height: type.height, depth: g.width,
    sill: o.category === 'window' ? o.sill : 0,
    hostId: o.hostId,
  };
}
