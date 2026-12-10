/**
 * Runs a built-in model tool on the editor's interactive tool host (the same one add-in tools use), but in-process:
 * clicks come in with the app's snaps, the preview is drawn as dashed lines, and the result is applied to the project
 * as one undo step.
 */
import type { Vec2 } from '@hestia/geom';
import { findBeamType, levelElevation, makeBeam, newId, type Command, type Floor, type Project, type Slab } from '@hestia/model';
import type { PluginToolDraft, PluginToolEvent, PluginToolPrompt, PluginToolReply } from '@hestia/tools';
import { create } from 'zustand';
import { editor } from '../editor/controller.ts';
import { useUi } from '../editor/state.ts';
import type { GenericPayload } from '../structure/detailing.ts';
import {
  areaRebarGeneric, band, beamSystemLines, boltsGeneric, braceGeneric, inside, pathRebarGeneric, pointGeneric, rectFrom, runGenerics,
  shaftGeneric, trussGeneric, weldGeneric, type BuiltinValues,
} from './build.ts';
import { BUILTINS, type BuiltinDef } from './catalog.ts';

const STORE_KEY = 'bimline.builtin.values';

function loadSaved(): Record<string, BuiltinValues> {
  try { return JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as Record<string, BuiltinValues>; } catch { return {}; }
}

interface BuiltinState {
  /** Built-in tool running now (null = none). */
  active: string | null;
  values: Record<string, BuiltinValues>;
  setValue: (id: string, key: keyof BuiltinValues, v: number) => void;
}

export const useBuiltin = create<BuiltinState>((set, get) => ({
  active: null,
  values: loadSaved(),
  setValue: (id, key, v) => {
    const def = BUILTINS[id];
    if (!def) return;
    const values = { ...get().values, [id]: { ...def.defaults, ...get().values[id], [key]: v } };
    set({ values });
    try { localStorage.setItem(STORE_KEY, JSON.stringify(values)); } catch { /* private mode */ }
  },
}));

export const valuesOf = (id: string): BuiltinValues => ({ ...BUILTINS[id]!.defaults, ...useBuiltin.getState().values[id] });

const promptsFor = (def: BuiltinDef): PluginToolPrompt[] => {
  switch (def.mode) {
    case 'run': case 'pathRebar': return [{ key: 'path', kind: 'polyline', label: def.hint }];
    case 'point': case 'bolts': return [{ key: 'at', kind: 'point', label: def.hint }];
    case 'areaRebar': case 'shorten': return [{ key: 'el', kind: 'pick-element', label: def.hint }];
    default: return [{ key: 'ab', kind: 'line', label: def.hint }];
  }
};

const toGeneric = (g: GenericPayload): Command => ({ type: 'addGeneric', generic: { id: newId('bi'), kind: 'generic', ...g } } as unknown as Command);

const thicknessOf = (p: Project, e: Floor | Slab): number => {
  const t = e.kind === 'floor' ? p.floorTypes[e.typeId] : p.slabTypes[e.typeId];
  const s = (t?.layers ?? []).reduce((a, l) => a + (l.thickness ?? 0), 0);
  return s > 0 ? s : 0.2;
};

/** Builds the commands for one finished input. Exported for tests. */
export function buildCommands(def: BuiltinDef, v: BuiltinValues, input: { path?: Vec2[]; at?: Vec2; a?: Vec2; b?: Vec2; elementId?: string; rot?: number }, p: Project, levelId: string): { commands: Command[]; message?: string } {
  const z = levelElevation(p, levelId);
  const g = (x: GenericPayload | null): Command[] => (x ? [toGeneric(x)] : []);
  switch (def.mode) {
    case 'run': return { commands: runGenerics(def.look, def.profile ?? 'rect', v, input.path ?? [], levelId, z).map(toGeneric) };
    case 'pathRebar': return { commands: g(pathRebarGeneric(def.look, v, input.path ?? [], levelId, z)) };
    case 'point': return { commands: input.at ? [toGeneric(pointGeneric(def.look, def.shape ?? 'box', v, input.at, input.rot ?? 0, levelId, z))] : [] };
    case 'bolts': return { commands: input.at ? [toGeneric(boltsGeneric(def.look, v, input.at, input.rot ?? 0, levelId, z))] : [] };
    case 'truss': return { commands: input.a && input.b ? g(trussGeneric(def.look, v, input.a, input.b, levelId, z)) : [] };
    case 'brace': return { commands: input.a && input.b ? g(braceGeneric(def.look, v, input.a, input.b, levelId, z)) : [] };
    case 'weld': return { commands: input.a && input.b ? g(weldGeneric(def.look, v, input.a, input.b, levelId, z)) : [] };
    case 'beamSystem': {
      if (!input.a || !input.b) return { commands: [] };
      const type = findBeamType(p, useUi.getState().options.beamTypeId ?? '');
      const lines = beamSystemLines(input.a, input.b, v.spacing);
      return { commands: lines.map((l) => ({ type: 'addBeam', beam: makeBeam({ id: newId('bm'), typeId: type.id, levelId, a: l.a, b: l.b }) } as unknown as Command)), message: `${lines.length} beams (${type.name}).` };
    }
    case 'shaft': {
      if (!input.a || !input.b) return { commands: [] };
      const rect = rectFrom(input.a, input.b);
      if (rect[1]!.x - rect[0]!.x < 0.05 || rect[2]!.y - rect[1]!.y < 0.05) return { commands: [] };
      const h = v.h / 1000;
      const c = { x: (rect[0]!.x + rect[2]!.x) / 2, y: (rect[0]!.y + rect[2]!.y) / 2 };
      const cmds: Command[] = [toGeneric(shaftGeneric(def.look, rect, h, levelId, z))];
      let cut = 0;
      for (const e of Object.values(p.elements)) {
        if (e.kind !== 'floor' && e.kind !== 'slab') continue;
        const ez = levelElevation(p, e.levelId) + e.heightOffset;
        if (ez < z - 0.01 || ez > z + h + 0.01 || !inside(e.boundary, c)) continue;
        cmds.push({ type: 'updateElements', ids: [e.id], patch: { holes: [...e.holes, rect] } } as Command);
        cut++;
      }
      return { commands: cmds, message: `Shaft placed; it cuts ${cut} floor${cut === 1 ? '' : 's'}/slab${cut === 1 ? '' : 's'}.` };
    }
    case 'areaRebar': {
      const e = input.elementId ? p.elements[input.elementId] : undefined;
      if (!e || (e.kind !== 'floor' && e.kind !== 'slab')) return { commands: [], message: 'Pick a floor or a slab.' };
      const top = levelElevation(p, e.levelId) + e.heightOffset;
      return { commands: g(areaRebarGeneric(def.look, v, e.boundary, e.holes, top, thicknessOf(p, e), e.levelId, Math.round(v.count) >= 2)) };
    }
    case 'shorten': {
      const e = input.elementId ? p.elements[input.elementId] : undefined;
      if (!e || e.kind !== 'beam') return { commands: [], message: 'Pick a beam.' };
      const L = Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y);
      const s = v.w / 1000;
      if (L <= 2 * s + 0.05) return { commands: [], message: 'That beam is too short to shorten.' };
      const ux = (e.b.x - e.a.x) / L;
      const uy = (e.b.y - e.a.y) / L;
      return { commands: [{ type: 'updateElements', ids: [e.id], patch: { a: { x: e.a.x + ux * s, y: e.a.y + uy * s }, b: { x: e.b.x - ux * s, y: e.b.y - uy * s } } } as Command] };
    }
  }
}

/** Preview: the route so far plus the cursor, or the box outline under the cursor. */
function draft(def: BuiltinDef, v: BuiltinValues, pts: Vec2[], cursor: Vec2 | null, rot: number): PluginToolDraft {
  const lines: PluginToolDraft['lines'] = [];
  const ring = (r: Vec2[]): void => r.forEach((q, i) => lines.push({ a: q, b: r[(i + 1) % r.length]!, dashed: true }));
  const all = cursor ? [...pts, cursor] : pts;
  if (def.mode === 'run' || def.mode === 'pathRebar') {
    const w = (def.profile === 'round' ? v.d : def.mode === 'pathRebar' ? v.w : v.w) / 1000;
    for (let i = 1; i < all.length; i++) {
      lines.push({ a: all[i - 1]!, b: all[i]!, dashed: false });
      ring(band(all[i - 1]!, all[i]!, Math.max(w, 0.01)));
    }
  } else if ((def.mode === 'point' || def.mode === 'bolts') && cursor) {
    const hw = (def.shape === 'cyl' ? v.d : def.mode === 'bolts' ? v.spacing + v.d * 2 : v.w) / 2000;
    const hd = (def.shape === 'cyl' || def.mode === 'bolts' ? hw * 2000 : v.d) / 2000;
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    ring(([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]] as const).map(([x, y]) => ({ x: cursor.x + x * c - y * s, y: cursor.y + x * s + y * c })));
  } else if (all.length === 2) {
    const [a, b] = all as [Vec2, Vec2];
    if (def.mode === 'shaft' || def.mode === 'beamSystem') {
      ring(rectFrom(a, b));
      if (def.mode === 'beamSystem') for (const l of beamSystemLines(a, b, v.spacing)) lines.push({ a: l.a, b: l.b, dashed: false });
    } else lines.push({ a, b, dashed: false });
  }
  return { lines, points: pts, labels: [] };
}

/** Starts a built-in tool by its id. */
export function startBuiltin(id: string): void {
  const def = BUILTINS[id];
  if (!def) return;
  let pts: Vec2[] = [];
  let rot = 0;
  useBuiltin.setState({ active: id });
  const reply = (r: PluginToolReply): Promise<PluginToolReply> => Promise.resolve(r);
  const commit = (input: Parameters<typeof buildCommands>[2]): PluginToolReply => {
    const p = editor.store.project;
    const levelId = useUi.getState().levelId;
    const r = buildCommands(def, valuesOf(id), input, p, levelId);
    pts = [];
    if (r.commands.length === 0) return { draft: { lines: [], points: [], labels: [] }, message: r.message ?? def.hint };
    return { commit: { label: def.label, commands: r.commands }, draft: { lines: [], points: [], labels: [] }, ...(r.message ? { message: r.message } : {}) };
  };
  editor.startPluginTool({
    id: `bimline:${id}`,
    title: def.label,
    prompts: promptsFor(def),
    messages: { failed: `${def.label} stopped because of an error.`, nothingToPick: 'Nothing there to pick.' },
  }, {
    send(ev: PluginToolEvent): Promise<PluginToolReply> {
      const pt = ev.point as Vec2 | undefined;
      switch (ev.type) {
        case 'start': return reply({ message: def.hint });
        case 'cancel': pts = []; return reply({ draft: { lines: [], points: [], labels: [] } });
        case 'key':
          if (ev.key === 'Space') { rot += Math.PI / 2; return reply({ message: `Turned to ${Math.round((rot * 180) / Math.PI) % 360}°.` }); }
          return reply({});
        case 'move': return reply({ draft: draft(def, valuesOf(id), pts, pt ?? null, rot) });
        case 'point': {
          const collected = (ev.collected ?? {}) as Record<string, unknown>;
          if (!ev.complete) {
            const so = collected[ev.key as string];
            pts = Array.isArray(so) ? (so as Vec2[]) : pt ? [pt] : pts;
            return reply({ draft: draft(def, valuesOf(id), pts, null, rot) });
          }
          const val = collected[ev.key as string];
          if (ev.kind === 'polyline') return reply(commit({ path: (val as Vec2[]) ?? [] }));
          if (ev.kind === 'line') { const ab = (val as Vec2[]) ?? []; return reply(commit({ a: ab[0], b: ab[1] })); }
          if (ev.kind === 'pick-element') return reply(commit({ elementId: ev.elementId as string }));
          return reply(commit({ at: pt, rot }));
        }
        default: return reply({});
      }
    },
    apply(label: string, commands: unknown[]) {
      try {
        editor.store.transaction(label, () => { for (const c of commands) editor.store.exec(c as Command); });
        return { ok: true, applied: commands.length };
      } catch (e) {
        return { ok: false, error: e instanceof Error ? e.message : String(e) };
      }
    },
  });
}

/** Clears the active built-in when another tool takes over. */
useUi.subscribe((s, prev) => { if (s.tool !== prev.tool && s.tool !== 'plugin' && useBuiltin.getState().active) useBuiltin.setState({ active: null }); });
