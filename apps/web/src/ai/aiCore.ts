/**
 * Bimline AI Assistant: the part with no network and no React, so it can be tested on its own.
 *
 * The AI never edits the project directly. It answers with a short JSON list of simple actions
 * ("wall", "room", "door", ...). This file turns those actions into ordinary editor commands, which then go through
 * the same dry run, preview and Apply/Undo as add-ins. Anything the AI sends is treated as untrusted data.
 */
import type { Project } from '@hestia/model';

export type Pt = [number, number];

export type AiAction =
  | { type: 'wall'; ref?: string; from: Pt; to: Pt; height?: number; wallType?: string }
  | { type: 'room'; ref?: string; x: number; y: number; width: number; depth: number; name?: string; height?: number; wallType?: string }
  | { type: 'door' | 'window'; wall?: string; room?: string; side?: 'bottom' | 'right' | 'top' | 'left'; at?: number; width?: number }
  | { type: 'roomLabel'; x: number; y: number; name: string }
  | { type: 'delete'; ids: string[] }
  | { type: 'move'; ids: string[]; dx: number; dy: number }
  | { type: 'rotate'; ids: string[]; angle: number; about: Pt }
  | { type: 'setHeight'; ids: string[]; height: number }
  | { type: 'renameRoom'; id: string; name?: string; number?: string };

export interface AiReply { reply: string; actions: unknown[] }

export interface Conversion {
  commands: unknown[];
  /** One plain-English line per action that was used. */
  done: string[];
  /** Actions that were skipped, and why. */
  skipped: string[];
}

const r2 = (n: number): number => Math.round(n * 100) / 100;
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const pt = (v: unknown): Pt | null => {
  if (Array.isArray(v) && v.length >= 2) {
    const x = num(v[0]);
    const y = num(v[1]);
    return x === null || y === null ? null : [x, y];
  }
  if (v && typeof v === 'object') {
    const o = v as { x?: unknown; y?: unknown };
    const x = num(o.x);
    const y = num(o.y);
    return x === null || y === null ? null : [x, y];
  }
  return null;
};
const str = (v: unknown, max = 80): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 500) : []);

const LIMITS = { coord: 2000, length: 500, height: 100, actions: 120 };

// ---------------------------------------------------------------- what the AI is told about the project

interface WallLike { id: string; kind: string; levelId: string; typeId: string; a: { x: number; y: number }; b: { x: number; y: number }; height?: number }

export function projectSummary(p: Project, levelId: string): string {
  const level = p.levels.find((l) => l.id === levelId) ?? p.levels[0];
  const els = Object.values(p.elements) as unknown as Array<Record<string, unknown> & { id: string; kind: string; levelId?: string }>;
  const onLevel = els.filter((e) => e.levelId === level?.id);
  const walls = onLevel.filter((e) => e.kind === 'wall') as unknown as WallLike[];
  const wallIds = new Set(walls.map((w) => w.id));
  const openings = els.filter((e) => (e.kind === 'door' || e.kind === 'window') && wallIds.has(String(e.hostId)));
  const rooms = onLevel.filter((e) => e.kind === 'room');
  const counts = new Map<string, number>();
  for (const e of els) counts.set(e.kind, (counts.get(e.kind) ?? 0) + 1);
  const wt = (id: string): string => p.wallTypes[id]?.name ?? id;
  const thick = (id: string): number => r2((p.wallTypes[id]?.layers ?? []).reduce((s, l) => s + ((l as { thickness?: number }).thickness ?? 0), 0));
  const lines: string[] = [];
  lines.push(`Project: ${p.name || 'Untitled'}. Units: metres. Plan axes: x to the right, y up.`);
  lines.push(`Levels: ${p.levels.map((l) => `${l.name} (elevation ${r2(l.elevation)} m)`).join('; ')}. Working on level: ${level?.name ?? '-'}.`);
  lines.push(`Default wall height: ${r2(p.defaults.wallHeight)} m.`);
  lines.push(`Wall types: ${Object.values(p.wallTypes).slice(0, 40).map((t) => `"${t.name}" ${thick(t.id)} m`).join('; ')}. Default: "${wt(p.defaults.wallTypeId)}".`);
  const ot = Object.values(p.openingTypes);
  lines.push(`Door types: ${ot.filter((t) => t.kind === 'door').slice(0, 20).map((t) => `"${t.name}" ${r2(t.width)}x${r2(t.height)} m`).join('; ') || 'none'}.`);
  lines.push(`Window types: ${ot.filter((t) => t.kind === 'window').slice(0, 20).map((t) => `"${t.name}" ${r2(t.width)}x${r2(t.height)} m`).join('; ') || 'none'}.`);
  lines.push(`Element counts in the whole project: ${[...counts].map(([k, n]) => `${k} ${n}`).join(', ') || 'empty'}.`);
  lines.push(`Walls on this level (${walls.length}${walls.length > 300 ? ', first 300 shown' : ''}): id, start, end, length, height, type`);
  for (const w of walls.slice(0, 300)) {
    const len = Math.hypot(w.b.x - w.a.x, w.b.y - w.a.y);
    lines.push(`- ${w.id}: (${r2(w.a.x)}, ${r2(w.a.y)}) -> (${r2(w.b.x)}, ${r2(w.b.y)}), ${r2(len)} m long, h ${r2(w.height ?? p.defaults.wallHeight)} m, "${wt(w.typeId)}"`);
  }
  lines.push(`Doors and windows on this level (${openings.length}${openings.length > 200 ? ', first 200 shown' : ''}): id, kind, wall, distance of centre from wall start`);
  for (const o of openings.slice(0, 200)) lines.push(`- ${o.id}: ${o.kind} in ${String(o.hostId)} at ${r2(Number(o.offset))} m, type "${p.openingTypes[String(o.typeId)]?.name ?? '?'}"`);
  lines.push(`Rooms on this level (${rooms.length}): id, number, name, point inside`);
  for (const rm of rooms.slice(0, 100)) {
    const point = rm.point as { x: number; y: number } | undefined;
    lines.push(`- ${rm.id}: ${String(rm.number ?? '')} "${String(rm.name ?? '')}" at (${r2(point?.x ?? 0)}, ${r2(point?.y ?? 0)})`);
  }
  return lines.join('\n');
}

export const SYSTEM_PROMPT = `You are the AI Assistant inside Bimline, a BIM app for architecture (similar in spirit to Revit).
You help the user understand and change their building model. Answer in the language the user writes in.

ALWAYS answer with ONE JSON object and nothing else:
{"reply": "short friendly answer for the user", "actions": [ ... ]}

"actions" is a list of changes to PROPOSE (the user previews them and clicks Apply). Leave it empty ([]) when the user
only asks a question, wants an explanation, or the request is unclear (then ask a question in "reply").
Units are metres. Plan axes: x to the right, y up. Put new work near the existing model, or start at (0, 0).

Allowed actions:
- {"type":"wall","ref":"w1","from":[x,y],"to":[x,y],"height":2.8,"wallType":"type name"}   (height and wallType optional)
- {"type":"room","ref":"r1","x":0,"y":0,"width":4,"depth":5,"name":"Bedroom","height":2.8}
    Draws 4 walls (lower-left corner at x,y; width along x, depth along y) and labels the room.
    Its sides are "bottom" (y), "right" (x+width), "top" (y+depth), "left" (x).
- {"type":"door","room":"r1","side":"bottom","at":1.2}  or  {"type":"door","wall":"<wall id or ref>","at":1.2}
- {"type":"window", ...same as door...}
    "at" = distance in metres from the start of that side or wall to the CENTRE of the opening (omit for the middle).
    "width" optional: picks the closest door/window type.
- {"type":"roomLabel","x":2,"y":2,"name":"Kitchen"}    (labels an area that is already enclosed by walls)
- {"type":"delete","ids":["<element id>"]}
- {"type":"move","ids":["<id>"],"dx":1,"dy":0}
- {"type":"rotate","ids":["<id>"],"angle":90,"about":[x,y]}    (degrees, anticlockwise)
- {"type":"setHeight","ids":["<wall id>"],"height":3}
- {"type":"renameRoom","id":"<room id>","name":"Living","number":"101"}

Rules: use only ids from the model summary or refs you created in the same answer. Rooms that share a side should not
draw the shared wall twice: draw the second room with separate "wall" actions instead. Keep "reply" short (1-4 sentences)
and say what you propose. Never invent elements that are not in the summary.`;

/** Finds the JSON object in the AI's text (it may wrap it in ``` fences or add words around it). */
export function parseAiReply(text: string): AiReply {
  const t = text.trim();
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(t)?.[1];
  const candidates = [fenced, t, t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)].filter((c): c is string => !!c && c.includes('{'));
  for (const c of candidates) {
    try {
      const v = JSON.parse(c) as { reply?: unknown; actions?: unknown };
      if (v && typeof v === 'object') {
        return { reply: typeof v.reply === 'string' ? v.reply : '', actions: Array.isArray(v.actions) ? v.actions.slice(0, LIMITS.actions) : [] };
      }
    } catch { /* try the next candidate */ }
  }
  return { reply: t, actions: [] };
}

// ---------------------------------------------------------------- actions -> commands

export interface ConvertEnv {
  project: Project;
  levelId: string;
  /** Asks the host for a new element id (ids invented by the AI are never used). */
  newId: (prefix: string) => string;
}

export function convertActions(raw: unknown[], env: ConvertEnv): Conversion {
  const { project: p, levelId } = env;
  const out: Conversion = { commands: [], done: [], skipped: [] };
  const refs = new Map<string, { id: string; a: { x: number; y: number }; b: { x: number; y: number } }>();
  const roomSides = new Map<string, Record<string, string>>();
  const existingWall = (id: string): { a: { x: number; y: number }; b: { x: number; y: number } } | null => {
    const e = p.elements[id] as unknown as WallLike | undefined;
    return e && e.kind === 'wall' ? { a: e.a, b: e.b } : null;
  };
  const known = (id: string): boolean => id in p.elements || [...refs.values()].some((r) => r.id === id);
  const resolveId = (id: string): string => refs.get(id)?.id ?? id;
  const wallType = (name: unknown): string => {
    const n = str(name).toLowerCase();
    if (n) {
      const all = Object.values(p.wallTypes);
      const hit = all.find((t) => t.id === n || t.name.toLowerCase() === n) ?? all.find((t) => t.name.toLowerCase().includes(n));
      if (hit) return hit.id;
    }
    return p.defaults.wallTypeId in p.wallTypes ? p.defaults.wallTypeId : Object.keys(p.wallTypes)[0]!;
  };
  const height = (v: unknown): number => {
    const h = num(v);
    return h !== null && h > 0.1 && h <= LIMITS.height ? h : p.defaults.wallHeight;
  };
  const inRange = (...v: number[]): boolean => v.every((n) => Math.abs(n) <= LIMITS.coord);
  let roomNo = Object.values(p.elements).filter((e) => e.kind === 'room' && (e as { levelId?: string }).levelId === levelId).length;

  const addWall = (a: Pt, b: Pt, h: number, typeId: string, ref?: string): string | null => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!(len >= 0.05 && len <= LIMITS.length) || !inRange(...a, ...b)) return null;
    const id = env.newId('w');
    out.commands.push({
      type: 'addWall',
      wall: {
        id, kind: 'wall', typeId, levelId, a: { x: a[0], y: a[1] }, b: { x: b[0], y: b[1] },
        baseOffset: 0, topLevelId: null, height: h, topOffset: 0,
        attachBottomToFloor: false, attachTopToFloor: false, attachTopToRoof: false,
        locationLine: 'wallCenter', flipped: false, noJoinStart: false, noJoinEnd: false,
        joinStart: { kind: 'butt', flip: false }, joinEnd: { kind: 'butt', flip: false },
        sag: 0, topProfile: null, mark: '', comments: '',
      },
    });
    if (ref) refs.set(ref, { id, a: { x: a[0], y: a[1] }, b: { x: b[0], y: b[1] } });
    return id;
  };
  const addRoomLabel = (x: number, y: number, name: string, h?: number): void => {
    roomNo += 1;
    const id = env.newId('rm');
    out.commands.push({
      type: 'addRoom',
      room: {
        id, kind: 'room', levelId, name: name || `Room ${roomNo}`, number: String(roomNo), point: { x, y },
        heightOffset: 0, floorFinish: '', wallFinish: '', ceilingFinish: '', labelFields: ['name', 'area'],
        ...(h ? { ceilingHeight: h } : {}),
      },
    });
  };

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const a = item as Record<string, unknown>;
    const type = str(a.type, 20);
    try {
      if (type === 'wall') {
        const from = pt(a.from);
        const to = pt(a.to);
        if (!from || !to) { out.skipped.push('a wall without start and end points'); continue; }
        const id = addWall(from, to, height(a.height), wallType(a.wallType), str(a.ref, 30) || undefined);
        if (id) out.done.push(`Wall from (${r2(from[0])}, ${r2(from[1])}) to (${r2(to[0])}, ${r2(to[1])})`);
        else out.skipped.push('a wall that was too short, too long or too far away');
      } else if (type === 'room') {
        const x = num(a.x) ?? 0;
        const y = num(a.y) ?? 0;
        const w = num(a.width);
        const d = num(a.depth);
        if (w === null || d === null || w < 0.5 || d < 0.5 || w > LIMITS.length || d > LIMITS.length || !inRange(x, y)) { out.skipped.push('a room with a missing or impossible size'); continue; }
        const h = height(a.height);
        const t = wallType(a.wallType);
        const c: Pt[] = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];
        const names = ['bottom', 'right', 'top', 'left'];
        const ref = str(a.ref, 30);
        const sides: Record<string, string> = {};
        for (let i = 0; i < 4; i++) {
          const sideRef = ref ? `${ref}.${names[i]}` : undefined;
          const id = addWall(c[i]!, c[(i + 1) % 4]!, h, t, sideRef);
          if (id) sides[names[i]!] = sideRef ?? id;
        }
        if (ref) roomSides.set(ref, sides);
        addRoomLabel(x + w / 2, y + d / 2, str(a.name, 60), num(a.height) ? h : undefined);
        out.done.push(`Room "${str(a.name, 60) || 'Room'}" ${r2(w)} x ${r2(d)} m at (${r2(x)}, ${r2(y)})`);
      } else if (type === 'door' || type === 'window') {
        let wallKey = str(a.wall, 60);
        const roomRef = str(a.room, 30);
        if (!wallKey && roomRef) wallKey = roomSides.get(roomRef)?.[str(a.side, 10) || 'bottom'] ?? '';
        const geom = refs.get(wallKey) ?? (existingWall(wallKey) ? { id: wallKey, ...existingWall(wallKey)! } : null);
        if (!geom) { out.skipped.push(`a ${type} on a wall that could not be found`); continue; }
        const len = Math.hypot(geom.b.x - geom.a.x, geom.b.y - geom.a.y);
        const types = Object.values(p.openingTypes).filter((t) => t.kind === type);
        const wanted = num(a.width);
        const def = type === 'door' ? p.defaults.doorTypeId : p.defaults.windowTypeId;
        const ot = wanted ? [...types].sort((m, n) => Math.abs(m.width - wanted) - Math.abs(n.width - wanted))[0] : (p.openingTypes[def] ?? types[0]);
        if (!ot) { out.skipped.push(`a ${type}: the project has no ${type} types`); continue; }
        const half = ot.width / 2 + 0.05;
        if (len < 2 * half) { out.skipped.push(`a ${type}: the wall is too short for it`); continue; }
        const at = num(a.at);
        const offset = Math.min(Math.max(at ?? len / 2, half), len - half);
        out.commands.push({
          type: 'addOpening',
          opening: { id: env.newId(type === 'door' ? 'd' : 'j'), kind: type, typeId: ot.id, hostId: geom.id, offset, flipHand: false, flipFacing: false, sillOverride: null, mark: '' },
        });
        out.done.push(`${type === 'door' ? 'Door' : 'Window'} "${ot.name}" in a wall, ${r2(offset)} m from its start`);
      } else if (type === 'roomLabel') {
        const x = num(a.x);
        const y = num(a.y);
        if (x === null || y === null || !inRange(x, y)) { out.skipped.push('a room label without a position'); continue; }
        addRoomLabel(x, y, str(a.name, 60));
        out.done.push(`Room label "${str(a.name, 60) || 'Room'}" at (${r2(x)}, ${r2(y)})`);
      } else if (type === 'delete') {
        const list = ids(a.ids).map(resolveId).filter(known);
        if (!list.length) { out.skipped.push('a delete with no existing elements'); continue; }
        out.commands.push({ type: 'deleteElements', ids: list });
        out.done.push(`Delete ${list.length} element(s)`);
      } else if (type === 'move') {
        const list = ids(a.ids).map(resolveId).filter(known);
        const dx = num(a.dx) ?? 0;
        const dy = num(a.dy) ?? 0;
        if (!list.length || (!dx && !dy) || !inRange(dx, dy)) { out.skipped.push('a move with nothing to move'); continue; }
        out.commands.push({ type: 'transform', ids: list, transform: { kind: 'translate', d: { x: dx, y: dy } } });
        out.done.push(`Move ${list.length} element(s) by (${r2(dx)}, ${r2(dy)}) m`);
      } else if (type === 'rotate') {
        const list = ids(a.ids).map(resolveId).filter(known);
        const angle = num(a.angle);
        const about = pt(a.about) ?? [0, 0];
        if (!list.length || angle === null) { out.skipped.push('a rotation with nothing to rotate'); continue; }
        out.commands.push({ type: 'transform', ids: list, transform: { kind: 'rotate', about: { x: about[0], y: about[1] }, angle: (angle * Math.PI) / 180 } });
        out.done.push(`Rotate ${list.length} element(s) by ${r2(angle)}°`);
      } else if (type === 'setHeight') {
        const list = ids(a.ids).map(resolveId).filter((id) => (p.elements[id]?.kind ?? (([...refs.values()].some((r) => r.id === id)) ? 'wall' : '')) === 'wall');
        const h = num(a.height);
        if (!list.length || h === null || h <= 0.1 || h > LIMITS.height) { out.skipped.push('a height change without walls or a valid height'); continue; }
        out.commands.push({ type: 'updateElements', ids: list, patch: { height: h } });
        out.done.push(`Set ${list.length} wall(s) to ${r2(h)} m high`);
      } else if (type === 'renameRoom') {
        const id = str(a.id, 60);
        if (p.elements[id]?.kind !== 'room') { out.skipped.push('a rename of a room that could not be found'); continue; }
        const patch: Record<string, string> = {};
        if (str(a.name, 60)) patch.name = str(a.name, 60);
        if (str(a.number, 20)) patch.number = str(a.number, 20);
        if (!Object.keys(patch).length) continue;
        out.commands.push({ type: 'updateRoom', id, patch });
        out.done.push(`Rename room to "${patch.name ?? ''}${patch.number ? ` ${patch.number}` : ''}"`);
      } else if (type) {
        out.skipped.push(`"${type}" (not something the assistant can do yet)`);
      }
    } catch (e) {
      out.skipped.push(`${type || 'an action'}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return out;
}
