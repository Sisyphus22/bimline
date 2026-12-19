/**
 * Bimline: small Manage / Annotate dialogs that turn greyed-out Revit buttons into working ones — Find/Replace,
 * Project Information, IDs of Selection, Select by ID, saved selections (Save / Load / Edit), Purge Unused and Starting View.
 */
import { useMemo, useState, type ReactElement } from 'react';
import type { Command, Project } from '@hestia/model';
import { editor, useProject } from '../../editor/controller.ts';
import { useUi } from '../../editor/state.ts';
import { useI18n } from '../../editor/i18n.ts';
import { activeViewOf, sameView, type OpenView } from '../../editor/openViews.ts';
import { describeStartingView, STARTING_VIEW_KIND, startingViewAsOpenView, startingViewChoices, startingViewExists, startingViewKey, storedStartingView } from '../../editor/startingView.ts';
import { setStartingView } from '../../editor/startingViewApply.ts';
import { Aviso, Dica, LinhaCampo, Rodape } from '../kit/index.ts';
import { Dialog } from './Dialog.tsx';

const close = (): void => useUi.setState({ dialog: null, dialogArg: null });
const status = (s: string): void => useUi.setState({ status: s });
const BIMLINE = 'bimline';

function Input({ id, value, onChange, placeholder, testId }: { id?: string; value: string; onChange: (v: string) => void; placeholder?: string; testId?: string }): ReactElement {
  return <input id={id} className="input" style={{ width: '100%' }} value={value} placeholder={placeholder} data-testid={testId} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />;
}

function runAll(label: string, cmds: Command[]): void {
  if (cmds.length) editor.store.transaction(label, () => { for (const c of cmds) editor.store.exec(c); });
}

const dataOf = <T,>(p: Project, key: string): T | undefined => p.plugins?.data?.[BIMLINE]?.values?.[key] as T | undefined;
const setData = (key: string, value: unknown, label: string): void =>
  editor.store.exec({ type: 'setPluginData', pluginId: BIMLINE, key, value, schema: 1 } as unknown as Command, label);

// ---------------------------------------------------------------- Find / Replace

interface Hit { kind: 'text' | 'room' | 'roomNumber'; levelId: string; id: string; text: string }

function findHits(p: Project, find: string, matchCase: boolean): Hit[] {
  if (!find) return [];
  const has = (s: string): boolean => (matchCase ? s.includes(find) : s.toLowerCase().includes(find.toLowerCase()));
  const out: Hit[] = [];
  for (const l of p.levels) for (const tx of l.texts ?? []) if (has(tx.text)) out.push({ kind: 'text', levelId: l.id, id: tx.id, text: tx.text });
  for (const e of Object.values(p.elements)) {
    if (e.kind !== 'room') continue;
    if (has(e.name)) out.push({ kind: 'room', levelId: e.levelId, id: e.id, text: e.name });
    if (e.number && has(e.number)) out.push({ kind: 'roomNumber', levelId: e.levelId, id: e.id, text: e.number });
  }
  return out;
}

const replaceIn = (s: string, find: string, rep: string, matchCase: boolean): string =>
  s.replace(new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), matchCase ? 'g' : 'gi'), rep);

export function FindReplaceDialog(): ReactElement {
  const p = useProject();
  const [find, setFind] = useState('');
  const [rep, setRep] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const hits = useMemo(() => findHits(p, find, matchCase), [p, find, matchCase]);
  const levelName = (id: string): string => p.levels.find((l) => l.id === id)?.name ?? id;
  const replaceAll = (): void => {
    const cmds: Command[] = hits.map((h) => {
      const text = replaceIn(h.text, find, rep, matchCase);
      if (h.kind === 'text') return { type: 'updateText', levelId: h.levelId, id: h.id, patch: { text: text.trim() ? text : h.text } } as Command;
      return { type: 'updateRoom', id: h.id, patch: h.kind === 'room' ? { name: text } : { number: text } } as Command;
    });
    runAll('Find and Replace', cmds);
    status(`${cmds.length} replacement${cmds.length === 1 ? '' : 's'} made. Ctrl+Z undoes them.`);
    close();
  };
  return (
    <Dialog title="Find and Replace" sub="Text notes, room names and room numbers on every level" size="narrow" onClose={close}
      footer={<Rodape onCancelar={close} onOk={replaceAll} rotuloOk={`Replace all (${hits.length})`} okDesabilitado={!hits.length} />}>
      <LinhaCampo rotulo="Find">{(id) => <Input id={id} value={find} onChange={setFind} testId="fr-find" />}</LinhaCampo>
      <LinhaCampo rotulo="Replace with">{(id) => <Input id={id} value={rep} onChange={setRep} testId="fr-replace" />}</LinhaCampo>
      <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} /> Match case</label>
      {find && !hits.length ? <Aviso nivel="aviso">Nothing found.</Aviso> : null}
      {hits.length ? (
        <div style={{ maxHeight: 220, overflow: 'auto', border: '1px solid var(--line)', padding: 6, marginTop: 6 }}>
          {hits.slice(0, 200).map((h) => (
            <div key={`${h.kind}-${h.id}`} style={{ display: 'flex', gap: 8, fontSize: 12 }}>
              <span style={{ color: 'var(--fg-soft)', minWidth: 110 }}>{h.kind === 'text' ? 'Text' : h.kind === 'room' ? 'Room name' : 'Room number'} · {levelName(h.levelId)}</span>
              <span>{h.text}</span>
            </div>
          ))}
        </div>
      ) : null}
    </Dialog>
  );
}

// ---------------------------------------------------------------- Project Information

export const PROJECT_INFO_FIELDS = ['Client', 'Project number', 'Address', 'Status', 'Author', 'Issue date'] as const;
export type ProjectInfo = Partial<Record<(typeof PROJECT_INFO_FIELDS)[number], string>>;

export function ProjectInfoDialog(): ReactElement {
  const p = useProject();
  const [name, setName] = useState(p.name);
  const [info, setInfo] = useState<ProjectInfo>(dataOf<ProjectInfo>(p, 'projectInfo') ?? {});
  const save = (): void => {
    editor.store.transaction('Project Information', () => {
      if (name.trim() && name !== p.name) editor.store.exec({ type: 'setProjectName', name: name.trim() } as Command);
      setData('projectInfo', info, 'Project Information');
    });
    status('Project information saved.');
    close();
  };
  return (
    <Dialog title="Project Information" size="narrow" onClose={close} footer={<Rodape onCancelar={close} onOk={save} rotuloOk="Save" />}>
      <LinhaCampo rotulo="Project name">{(id) => <Input id={id} value={name} onChange={setName} />}</LinhaCampo>
      {PROJECT_INFO_FIELDS.map((f) => <LinhaCampo key={f} rotulo={f}>{(id) => <Input id={id} value={info[f] ?? ''} onChange={(v) => setInfo((x) => ({ ...x, [f]: v }))} />}</LinhaCampo>)}
      <Dica>Saved in the project file.</Dica>
    </Dialog>
  );
}

// ---------------------------------------------------------------- IDs of Selection / Select by ID

export function SelectionIdsDialog(): ReactElement {
  const sel = useUi((s) => s.selection);
  const text = sel.join(', ');
  return (
    <Dialog title="IDs of Selection" sub={`${sel.length} element(s)`} size="narrow" onClose={close}
      footer={<Rodape onFechar={close} extras={sel.length ? <button className="btn" onClick={() => { void navigator.clipboard?.writeText(text); status('IDs copied.'); }}>Copy</button> : undefined} />}>
      {sel.length ? <textarea className="input" readOnly value={text} style={{ width: '100%', minHeight: 90 }} /> : <Aviso nivel="aviso">Nothing is selected.</Aviso>}
    </Dialog>
  );
}

export function SelectByIdDialog(): ReactElement {
  const p = useProject();
  const [text, setText] = useState('');
  const ids = text.split(/[\s,;]+/).filter(Boolean);
  const found = ids.filter((id) => p.elements[id]);
  const go = (): void => {
    useUi.setState({ selection: found });
    status(`${found.length} element(s) selected${found.length < ids.length ? `; ${ids.length - found.length} ID(s) not found` : ''}.`);
    close();
  };
  return (
    <Dialog title="Select by ID" size="narrow" onClose={close} footer={<Rodape onCancelar={close} onOk={go} rotuloOk="Select" okDesabilitado={!found.length} />}>
      <LinhaCampo rotulo="IDs (comma separated)">{(id) => <Input id={id} value={text} onChange={setText} testId="sel-ids" />}</LinhaCampo>
      {ids.length ? <Dica>{found.length} of {ids.length} found.</Dica> : null}
    </Dialog>
  );
}

// ---------------------------------------------------------------- Saved selections

export function SavedSelectionsDialog(): ReactElement {
  const p = useProject();
  const sel = useUi((s) => s.selection);
  const mode = useUi((s) => s.dialogArg) ?? 'load';
  const sets = dataOf<Record<string, string[]>>(p, 'selections') ?? {};
  const [name, setName] = useState(`Selection ${Object.keys(sets).length + 1}`);
  const write = (next: Record<string, string[]>, label: string): void => setData('selections', next, label);
  const load = (n: string): void => {
    const ids = (sets[n] ?? []).filter((id) => p.elements[id]);
    useUi.setState({ selection: ids });
    status(`"${n}": ${ids.length} element(s) selected.`);
    close();
  };
  const names = Object.keys(sets);
  return (
    <Dialog title={mode === 'save' ? 'Save Selection' : mode === 'edit' ? 'Edit Selections' : 'Load Selection'} size="narrow" onClose={close}
      footer={mode === 'save'
        ? <Rodape onCancelar={close} onOk={() => { write({ ...sets, [name.trim() || 'Selection']: [...sel] }, 'Save Selection'); status(`Selection "${name}" saved (${sel.length}).`); close(); }} rotuloOk="Save" okDesabilitado={!sel.length} />
        : <Rodape onFechar={close} />}>
      {mode === 'save' ? (
        <>
          <LinhaCampo rotulo="Name">{(id) => <Input id={id} value={name} onChange={setName} />}</LinhaCampo>
          {sel.length ? <Dica>{sel.length} element(s) will be saved.</Dica> : <Aviso nivel="aviso">Select something first.</Aviso>}
        </>
      ) : names.length === 0 ? <Aviso nivel="aviso">No saved selections yet. Select elements and use Manage ▸ Selection ▸ Save.</Aviso> : (
        names.map((n) => (
          <div key={n} style={{ display: 'flex', gap: 6, alignItems: 'center', padding: '3px 0' }}>
            <span style={{ flex: 1 }}>{n} <span style={{ color: 'var(--fg-soft)' }}>({sets[n]!.length})</span></span>
            <button className="btn small" onClick={() => load(n)}>Select</button>
            {mode === 'edit' ? (
              <>
                <button className="btn small" disabled={!sel.length} title="Replace with the current selection" onClick={() => write({ ...sets, [n]: [...sel] }, 'Edit Selection')}>Update</button>
                <button className="btn small" onClick={() => { const next = { ...sets }; delete next[n]; write(next, 'Delete Selection'); }}>Delete</button>
              </>
            ) : null}
          </div>
        ))
      )}
    </Dialog>
  );
}

// ---------------------------------------------------------------- Purge Unused

type TypeMap = 'wallTypes' | 'floorTypes' | 'slabTypes' | 'ceilingTypes' | 'roofTypes' | 'stairTypes' | 'rampTypes';
const PURGE: Array<{ map: TypeMap; kind: string; del: string; label: string }> = [
  { map: 'wallTypes', kind: 'wall', del: 'deleteWallType', label: 'Wall types' },
  { map: 'floorTypes', kind: 'floor', del: 'deleteFloorType', label: 'Floor types' },
  { map: 'slabTypes', kind: 'slab', del: 'deleteSlabType', label: 'Slab types' },
  { map: 'ceilingTypes', kind: 'ceiling', del: 'deleteCeilingType', label: 'Ceiling types' },
  { map: 'roofTypes', kind: 'roof', del: 'deleteRoofType', label: 'Roof types' },
  { map: 'stairTypes', kind: 'stair', del: 'deleteStairType', label: 'Stair types' },
  { map: 'rampTypes', kind: 'ramp', del: 'deleteRampType', label: 'Ramp types' },
];

/** Types no element uses (and that are not the current default of a tool). Exported for tests. */
export function unusedTypes(p: Project, keep: ReadonlySet<string>): Array<{ map: TypeMap; del: string; label: string; ids: string[]; names: string[] }> {
  const used = new Set<string>();
  for (const e of Object.values(p.elements)) { const t = (e as { typeId?: string }).typeId; if (t) used.add(t); }
  return PURGE.map((g) => {
    const all = Object.values((p[g.map] ?? {}) as Record<string, { id: string; name: string }>);
    const left = all.filter((t) => !used.has(t.id) && !keep.has(t.id));
    // Always leave at least one type of each kind.
    const ids = left.length === all.length ? left.slice(1) : left;
    return { map: g.map, del: g.del, label: g.label, ids: ids.map((t) => t.id), names: ids.map((t) => t.name) };
  }).filter((g) => g.ids.length > 0);
}

export function PurgeDialog(): ReactElement {
  const p = useProject();
  const o = useUi((s) => s.options);
  const keep = new Set(Object.values(o).filter((v): v is string => typeof v === 'string'));
  const groups = unusedTypes(p, keep);
  const [off, setOff] = useState<Set<string>>(new Set());
  const chosen = groups.flatMap((g) => g.ids.filter((id) => !off.has(id)).map((id) => ({ del: g.del, id })));
  const purge = (): void => {
    const done: string[] = [];
    editor.store.transaction('Purge Unused', () => {
      for (const c of chosen) {
        try { editor.store.exec({ type: c.del, id: c.id } as unknown as Command); done.push(c.id); } catch { /* still used somewhere: skip */ }
      }
    });
    status(`${done.length} unused type${done.length === 1 ? '' : 's'} removed. Ctrl+Z brings them back.`);
    close();
  };
  return (
    <Dialog title="Purge Unused" sub="Types that nothing in the model uses" size="narrow" onClose={close}
      footer={<Rodape onCancelar={close} onOk={purge} rotuloOk={`Purge (${chosen.length})`} okDesabilitado={!chosen.length} perigo />}>
      {!groups.length ? <Aviso nivel="aviso">Nothing to purge: every type is in use.</Aviso> : groups.map((g) => (
        <div key={g.map} style={{ marginBottom: 6 }}>
          <b>{g.label}</b>
          {g.ids.map((id, i) => (
            <label key={id} style={{ display: 'flex', gap: 6, alignItems: 'center', paddingLeft: 10 }}>
              <input type="checkbox" checked={!off.has(id)} onChange={(e) => setOff((s) => { const n = new Set(s); if (e.target.checked) n.delete(id); else n.add(id); return n; })} />
              {g.names[i]}
            </label>
          ))}
        </div>
      ))}
      <Dica>One type of each kind is always kept. Materials and families are not purged yet.</Dica>
    </Dialog>
  );
}

// ---------------------------------------------------------------- Starting View

const STARTING_DEFAULT = '__default__';

/** Manage ▸ Starting View: the view that opens by itself every time this project is opened. */
export function StartingViewDialog(): ReactElement {
  const p = useProject();
  const lang = useI18n((s) => s.lang);
  // The active view as text (a stable value for the store selector).
  const activeJson = useUi((s) => { const a = activeViewOf(s); return a ? JSON.stringify(a) : null; });
  const choices = useMemo(() => startingViewChoices(p, lang), [p, lang]);
  const stored = storedStartingView(p);
  const storedOk = stored ? startingViewExists(p, stored) : true;
  const [key, setKey] = useState<string>(stored && storedOk ? startingViewKey(stored) : STARTING_DEFAULT);
  const groups = useMemo(() => {
    const m = new Map<string, typeof choices>();
    for (const c of choices) m.set(c.group, [...(m.get(c.group) ?? []), c]);
    return [...m.entries()];
  }, [choices]);
  const active = activeJson ? (JSON.parse(activeJson) as OpenView) : null;
  const current = active ? choices.find((c) => sameView(startingViewAsOpenView(c.view), active)) : undefined;
  const ok = (): void => {
    const chosen = key === STARTING_DEFAULT ? null : (choices.find((c) => c.key === key)?.view ?? null);
    setStartingView(chosen);
    status(chosen ? `Starting view set: ${describeStartingView(p, chosen, lang)}. It opens every time this project is opened. Save the project to keep it.` : 'Starting view cleared: the project opens on the first floor plan.');
    close();
  };
  return (
    <Dialog title="Starting View" sub="The view that opens every time this project is opened" size="narrow" onClose={close}
      footer={<Rodape onCancelar={close} onOk={ok} rotuloOk="OK" />}>
      <LinhaCampo rotulo="Starting view">
        {(id) => (
          <select id={id} className="input" style={{ width: '100%' }} value={key} data-testid="starting-view-select" onChange={(e) => setKey(e.target.value)}>
            <option value={STARTING_DEFAULT}>&lt;Default&gt; first floor plan</option>
            {groups.map(([g, list]) => (
              <optgroup key={g} label={g}>
                {list.map((c) => <option key={c.key} value={c.key}>{STARTING_VIEW_KIND[c.group]}: {c.label}</option>)}
              </optgroup>
            ))}
          </select>
        )}
      </LinhaCampo>
      <div style={{ display: 'flex', gap: 8, margin: '4px 0 8px' }}>
        <button className="btn" data-testid="starting-view-current" disabled={!current} onClick={() => current && setKey(current.key)}
          title={current ? `Use ${current.label}` : 'The view you are in now cannot be a starting view'}>Use current view</button>
      </div>
      {!storedOk ? <Aviso nivel="aviso">The starting view that was set has been deleted, so the project opens on the first floor plan. Pick another one.</Aviso> : null}
      <Dica>Saved in the project file, so it travels with the project. Reloading the page (F5) still brings back the views you had open.</Dica>
    </Dialog>
  );
}
