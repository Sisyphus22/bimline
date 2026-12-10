// Wall geometry: each wall's layers as quads, with L, T and X joins cleaned up layer by layer.
//
// A wall runs a → b. Walking a → b, the exterior is on the left (normal n = perp(dir)).
// Layer boundaries are lines parallel to the axis at offsets along n, exterior → interior:
// boundary 0 is the exterior face and boundary k (k = number of layers) the interior face.
// Each wall end has a "cut line"; every boundary ends where it meets that line, which is how
// mitres and tees are made. Gaps (tees, openings) remove intervals along the axis.

import { add, sub, scale, dot, perp, norm, dist, lineIntersect, near, projectOnSegment } from './geom.js';
import { wallWidth } from './types.js';

export const JOIN_TOL = 0.001;

/** The frame of one wall: axis, layer boundary offsets and (later) cuts and gaps. */
export function wallFrame(model, w) {
  const type = model.get(w.typeId);
  const layers = type.layers;
  const width = wallWidth(type);
  const L = dist(w.a, w.b);
  const d = norm(sub(w.b, w.a));
  const n = perp(d);
  const ext = w.locationLine === 'exterior' ? 0 : w.locationLine === 'interior' ? width : width / 2;
  const offsets = [ext];
  for (const l of layers) offsets.push(offsets[offsets.length - 1] - l.thickness);
  return {
    id: w.id, wall: w, layers, width, a: w.a, b: w.b, d, n, L, offsets,
    cutStart: null, cutEnd: null,
    gaps: layers.map(() => []),
  };
}

const boundaryLine = (f, j) => ({ p: add(f.a, scale(f.n, f.offsets[j])), d: f.d });
const boundaryPoint = (f, j, s) => add(add(f.a, scale(f.n, f.offsets[j])), scale(f.d, s));
const axisParam = (f, p) => dot(sub(p, f.a), f.d);

/** Where boundary j ends at a cut line, as a distance along the axis. */
function cutParam(f, j, cut, fallback) {
  if (!cut) return fallback;
  const bl = boundaryLine(f, j);
  const x = lineIntersect(bl.p, bl.d, cut.p, cut.d);
  return x ? axisParam(f, x) : fallback;
}

/** One wall end, seen from the joint J: its direction away from J and its faces on that side. */
function orient(f, atStart) {
  const k = f.layers.length;
  return {
    f, atStart,
    J: atStart ? f.a : f.b,
    dir: atStart ? f.d : scale(f.d, -1),
    left: atStart ? 0 : k,   // face on the left when walking away from J
    right: atStart ? k : 0,
  };
}

function setCut(o, line) {
  if (o.atStart) o.f.cutStart = line;
  else o.f.cutEnd = line;
}

const perpCutAt = (f, p) => ({ p, d: perp(f.d) });

/** L joint of two wall ends: mitre, butt when collinear, capped butt when very sharp. */
function joinL(o1, o2, J, order) {
  const face = (o, j) => boundaryLine(o.f, j);
  const l1 = face(o1, o1.left), r2 = face(o2, o2.right);
  const r1 = face(o1, o1.right), l2 = face(o2, o2.left);
  const P = lineIntersect(l1.p, l1.d, r2.p, r2.d);
  const Q = lineIntersect(r1.p, r1.d, l2.p, l2.d);
  if (!P || !Q) {
    setCut(o1, perpCutAt(o1.f, J));
    setCut(o2, perpCutAt(o2.f, J));
    return;
  }
  const cap = 3 * Math.max(o1.f.width, o2.f.width);
  if (dist(P, J) > cap || dist(Q, J) > cap) {
    // Very sharp: the first-created wall runs half the other wall's width past J; the other stops at J.
    const [first, other] = order(o1.f) <= order(o2.f) ? [o1, o2] : [o2, o1];
    setCut(first, perpCutAt(first.f, sub(J, scale(first.dir, other.f.width / 2))));
    setCut(other, perpCutAt(other.f, J));
    return;
  }
  const mitre = { p: P, d: sub(Q, P) };
  setCut(o1, mitre);
  setCut(o2, mitre);
}

/** The near core face of a host wall, seen from a stem going in direction dir. */
function nearSide(host, dir) {
  const k = host.layers.length;
  const isFinish = (i) => host.layers[i].function === 'finish';
  if (dot(dir, host.n) > 0) {
    let i = 0;
    while (i < k && isFinish(i)) i++;
    if (i === k) return { outer: 0, core: 0, finish: [] };
    return { outer: 0, core: i, finish: [...Array(i).keys()] };
  }
  let j = k - 1;
  while (j >= 0 && isFinish(j)) j--;
  if (j < 0) return { outer: k, core: k, finish: [] };
  const finish = [];
  for (let i = j + 1; i < k; i++) finish.push(i);
  return { outer: k, core: j + 1, finish };
}

/** T joint: the stem stops at the host's near core face; the host's near finish layers open. */
function joinT(stem, hosts, cutHost = hosts[0]) {
  const side = nearSide(cutHost, stem.dir);
  setCut(stem, boundaryLine(cutHost, side.core));
  const kS = stem.f.layers.length;
  for (const host of hosts) {
    const s = nearSide(host, stem.dir);
    if (!s.finish.length) continue;
    const params = [];
    for (const sj of [0, kS]) {
      const sl = boundaryLine(stem.f, sj);
      for (const hj of [s.outer, s.core]) {
        const hl = boundaryLine(host, hj);
        const x = lineIntersect(sl.p, sl.d, hl.p, hl.d);
        if (x) params.push(axisParam(host, x));
      }
    }
    if (params.length < 2) continue;
    const gap = [Math.min(...params), Math.max(...params)];
    for (const i of s.finish) host.gaps[i].push(gap);
  }
}

/** Groups wall ends that meet, and finds hosts for ends that land mid-wall. */
function findJoints(frames) {
  const ends = [];
  for (const f of frames) {
    if (f.L < JOIN_TOL) continue;
    ends.push(orient(f, true), orient(f, false));
  }
  const clusters = [];
  for (const e of ends) {
    const c = clusters.find((c) => near(c.J, e.J, JOIN_TOL));
    if (c) c.ends.push(e);
    else clusters.push({ J: e.J, ends: [e] });
  }
  for (const c of clusters) {
    const mine = new Set(c.ends.map((e) => e.f));
    c.hosts = frames.filter((f) => {
      if (mine.has(f) || f.L < JOIN_TOL) return false;
      const pr = projectOnSegment(c.J, f.a, f.b);
      return pr.dist <= JOIN_TOL && pr.t * f.L > JOIN_TOL && (1 - pr.t) * f.L > JOIN_TOL;
    });
  }
  return clusters;
}

/** Splits [start, end] of one layer by its gaps and returns the quads. */
function layerQuads(f, i, s0, s1) {
  const gaps = f.gaps[i].map(([a, b]) => [Math.min(a, b), Math.max(a, b)]).sort((x, y) => x[0] - y[0]);
  const merged = [];
  for (const g of gaps) {
    const last = merged[merged.length - 1];
    if (last && g[0] <= last[1]) last[1] = Math.max(last[1], g[1]);
    else merged.push([...g]);
  }
  const cuts = [{ lo: 'start' }];
  for (const g of merged) {
    cuts[cuts.length - 1].hi = g[0];
    cuts.push({ lo: g[1] });
  }
  cuts[cuts.length - 1].hi = 'end';

  const quads = [];
  for (const piece of cuts) {
    const span = (j) => {
      const from = piece.lo === 'start' ? s0[j] : Math.max(piece.lo, s0[j]);
      const toRaw = piece.hi === 'end' ? s1[j] : Math.min(piece.hi, s1[j]);
      return [from, Math.max(from, toRaw)];
    };
    const [fa, ta] = span(i);
    const [fb, tb] = span(i + 1);
    if (ta - fa < 1e-9 && tb - fb < 1e-9) continue;
    // counter-clockwise: along the inner boundary, then back along the outer one
    quads.push([boundaryPoint(f, i + 1, fb), boundaryPoint(f, i + 1, tb), boundaryPoint(f, i, ta), boundaryPoint(f, i, fa)]);
  }
  return quads;
}

/** Computes the cuts and gaps of every wall on a level (before openings). */
export function wallFrames(model, levelId) {
  const walls = model.byCategory('wall', levelId).filter((w) => w.levelId === levelId);
  const frames = walls.map((w) => wallFrame(model, w));
  const index = new Map(frames.map((f, i) => [f, i]));
  const order = (f) => index.get(f);

  for (const c of findJoints(frames)) {
    if (c.hosts.length) {
      for (const e of c.ends) joinT(e, c.hosts);
      continue;
    }
    if (c.ends.length === 2) {
      joinL(c.ends[0], c.ends[1], c.J, order);
    } else if (c.ends.length >= 3) {
      // the most collinear pair runs through; the others tee into it
      let best = null;
      for (let i = 0; i < c.ends.length; i++) {
        for (let j = i + 1; j < c.ends.length; j++) {
          const v = dot(c.ends[i].dir, c.ends[j].dir);
          if (!best || v < best.v) best = { i, j, v };
        }
      }
      const p1 = c.ends[best.i], p2 = c.ends[best.j];
      joinL(p1, p2, c.J, order);
      for (const [k, e] of c.ends.entries()) if (k !== best.i && k !== best.j) joinT(e, [p1.f, p2.f], p1.f);
    }
  }
  return frames;
}

/** Turns frames into geometry. extraGaps(frame) may add gaps (for openings) before quads are made. */
export function framesToGeometry(frames, extraGaps) {
  const out = new Map();
  for (const f of frames) {
    if (f.L < JOIN_TOL) continue;
    const k = f.layers.length;
    const s0 = [], s1 = [];
    for (let j = 0; j <= k; j++) {
      s0.push(cutParam(f, j, f.cutStart, 0));
      s1.push(cutParam(f, j, f.cutEnd, f.L));
    }
    if (extraGaps) for (const g of extraGaps(f, s0, s1)) for (const gl of f.gaps) gl.push(g);
    const layers = f.layers.map((l, i) => ({
      name: l.name, fn: l.function, material: l.material, thickness: l.thickness,
      quads: layerQuads(f, i, s0, s1),
    }));
    const outline = [boundaryPoint(f, k, s0[k]), boundaryPoint(f, k, s1[k]), boundaryPoint(f, 0, s1[0]), boundaryPoint(f, 0, s0[0])];
    out.set(f.id, {
      layers, outline,
      axis: { a: f.a, b: f.b, dir: f.d, normal: f.n, length: f.L },
      width: f.width, offsets: f.offsets,
      start: Math.max(...s0), end: Math.min(...s1), // the clear, fully-built length along the axis
      startJoined: !!f.cutStart, endJoined: !!f.cutEnd,
    });
  }
  return out;
}

/** The doors and windows hosted in each wall, as {hostId → [element…]}. */
export function openingsByHost(model) {
  const map = new Map();
  for (const e of model.elements.values()) {
    if ((e.category === 'door' || e.category === 'window') && e.hostId) {
      if (!map.has(e.hostId)) map.set(e.hostId, []);
      map.get(e.hostId).push(e);
    }
  }
  return map;
}

/**
 * Wall geometry for a level: Map<wallId, {layers:[{name, fn, material, quads}], outline, axis,
 * width, offsets, start, end}>. Doors and windows cut every layer of their host wall.
 */
export function wallGeometry(model, levelId) {
  const hosted = openingsByHost(model);
  return framesToGeometry(wallFrames(model, levelId), (f) => (hosted.get(f.id) ?? []).map((o) => {
    const w = model.get(o.typeId)?.width ?? 0;
    return [o.offset - w / 2, o.offset + w / 2];
  }));
}
