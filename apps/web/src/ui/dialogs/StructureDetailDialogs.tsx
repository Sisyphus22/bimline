import { useState, type ReactElement } from 'react';
import { useUi } from '../../editor/state.ts';
import { editor } from '../../editor/controller.ts';
import { appModelPort } from '../../plugins/appModelPort.ts';
import { DEFAULT_PLATE, DEFAULT_REBAR, basePlateCommands, isSteel, rebarCommands, type BasePlateOptions, type RebarOptions } from '../../structure/detailing.ts';
import { findColumnType } from '@hestia/model';
import { Aviso, Dica, LinhaCampo, Lista, Rodape } from '../kit/index.ts';
import { Dialog } from './Dialog.tsx';

const fechar = (): void => useUi.setState({ dialog: null, dialogArg: null });
const opts = (vals: number[], unit = 'mm'): Array<{ valor: string; rotulo: string }> => vals.map((v) => ({ valor: String(v), rotulo: `${v} ${unit}`.trim() }));
const status = (s: string): void => useUi.setState({ status: s });

let rebarMemory: RebarOptions = { ...DEFAULT_REBAR };
let plateMemory: BasePlateOptions = { ...DEFAULT_PLATE };

function apply(pluginId: string, label: string, commands: unknown[]): string | null {
  const r = appModelPort.apply(pluginId, label, commands);
  return r.ok ? null : r.error;
}

/** Concrete ▸ Rebar: reinforcement for the selected concrete columns, beams and footings (like Revit, it needs a host). */
export function RebarDialog(): ReactElement {
  const sel = useUi((s) => s.selection);
  const [o, setO] = useState<RebarOptions>(rebarMemory);
  const [err, setErr] = useState<string | null>(null);
  const p = editor.store.project;
  const levelId = useUi((s) => s.levelId);
  const isHost = (id: string): boolean => ['column', 'beam', 'footing'].includes(p.elements[id]?.kind ?? '');
  const selected = sel.filter(isHost);
  const [scope, setScope] = useState<'sel' | 'level'>(selected.length ? 'sel' : 'level');
  const hosts = scope === 'sel' ? selected : Object.keys(p.elements).filter((id) => isHost(id) && (p.elements[id] as { levelId?: string }).levelId === levelId);
  const set = (k: keyof RebarOptions) => (v: string): void => setO((x) => ({ ...x, [k]: Number(v) }));
  const run = (): void => {
    rebarMemory = o;
    const r = rebarCommands(p, hosts, o, () => appModelPort.newId('Rebar', 'rb'));
    if (!r.made) { setErr(r.skipped[0] ? `Nothing to reinforce: ${r.skipped[0]}.` : 'Select concrete columns, beams or footings first.'); return; }
    const e = apply('Rebar', `${r.made} element(s)`, r.commands);
    if (e) { setErr(e); return; }
    status(`Rebar added to ${r.made} concrete element(s)${r.skipped.length ? ` (${r.skipped.length} skipped: ${r.skipped[0]})` : ''}. In 3D, set the visual style to Wireframe to see inside the concrete. Ctrl+Z undoes it.`);
    fechar();
  };
  return (
    <Dialog title="Rebar" sub={`${hosts.length} element(s)`} size="narrow" onClose={fechar}
      footer={<Rodape onCancelar={fechar} onOk={run} rotuloOk="Add rebar" okDesabilitado={!hosts.length} />}>
      <LinhaCampo rotulo="Reinforce">{(id) => <Lista id={id} value={scope} opcoes={[{ valor: 'sel', rotulo: `Selected elements (${selected.length})` }, { valor: 'level', rotulo: 'All concrete columns, beams and footings on this level' }]} onChange={(v) => setScope(v as 'sel' | 'level')} />}</LinhaCampo>
      {!hosts.length ? <Aviso nivel="aviso">{scope === 'sel' ? 'Nothing is selected. Select concrete columns, beams or footings, or choose "All … on this level".' : 'There are no columns, beams or footings on this level yet. Place some with Concrete Column, Concrete Beam or Footing first.'}</Aviso> : null}
      <LinhaCampo rotulo="Main bars">{(id) => <Lista id={id} value={String(o.barDia)} opcoes={opts([10, 12, 16, 20, 25, 32])} onChange={set('barDia')} />}</LinhaCampo>
      <LinhaCampo rotulo="Bars (column) / bottom bars (beam)">{(id) => <Lista id={id} value={String(o.bars)} opcoes={opts([2, 3, 4, 6, 8, 10, 12], '')} onChange={set('bars')} />}</LinhaCampo>
      <LinhaCampo rotulo="Top bars (beam)">{(id) => <Lista id={id} value={String(o.topBars)} opcoes={opts([2, 3, 4, 5], '')} onChange={set('topBars')} />}</LinhaCampo>
      <LinhaCampo rotulo="Ties / stirrups">{(id) => <Lista id={id} value={String(o.stirrupDia)} opcoes={opts([6, 8, 10, 12])} onChange={set('stirrupDia')} />}</LinhaCampo>
      <LinhaCampo rotulo="Spacing" dica="Ties and stirrups; also the bar spacing of a footing mesh.">{(id) => <Lista id={id} value={String(o.spacing)} opcoes={opts([100, 125, 150, 200, 250, 300])} onChange={set('spacing')} />}</LinhaCampo>
      <LinhaCampo rotulo="Concrete cover">{(id) => <Lista id={id} value={String(o.cover)} opcoes={opts([20, 25, 30, 40, 50, 65, 75])} onChange={set('cover')} />}</LinhaCampo>
      {err ? <Aviso nivel="erro">{err}</Aviso> : null}
      <Dica>Steel columns and beams are skipped. The rebar is its own element: select it to delete it, or Ctrl+Z.</Dica>
    </Dialog>
  );
}

/** Steel ▸ Connection: base plate with anchor bolts under steel columns (selected ones, or every steel column on the level). */
export function BasePlateDialog(): ReactElement {
  const sel = useUi((s) => s.selection);
  const levelId = useUi((s) => s.levelId);
  const all = useUi((s) => s.dialogArg) === 'all';
  const [o, setO] = useState<BasePlateOptions>(plateMemory);
  const [err, setErr] = useState<string | null>(null);
  const p = editor.store.project;
  const steelCol = (id: string): boolean => {
    const e = p.elements[id];
    if (e?.kind !== 'column') return false;
    const t = findColumnType(p, e.typeId);
    return isSteel(t.materialId, t.shape, t.name);
  };
  const hosts = all
    ? Object.keys(p.elements).filter((id) => steelCol(id) && (p.elements[id] as { levelId?: string }).levelId === levelId)
    : sel.filter(steelCol);
  const set = (k: keyof BasePlateOptions) => (v: string): void => setO((x) => ({ ...x, [k]: Number(v) }));
  const run = (): void => {
    plateMemory = o;
    const r = basePlateCommands(p, hosts, o, () => appModelPort.newId('Steel Connection', 'sc'));
    if (!r.made) { setErr('Select steel columns first.'); return; }
    const e = apply('Steel Connection', `base plates (${r.made})`, r.commands);
    if (e) { setErr(e); return; }
    status(`Base plate and anchor bolts added under ${r.made} steel column(s). See them in 3D. Ctrl+Z undoes it.`);
    fechar();
  };
  return (
    <Dialog title={all ? 'Connection Automation' : 'Connection: Base Plate'} sub={`${hosts.length} steel column(s)`} size="narrow" onClose={fechar}
      footer={<Rodape onCancelar={fechar} onOk={run} rotuloOk="Add connection" okDesabilitado={!hosts.length} />}>
      {!hosts.length ? (
        <Aviso nivel="aviso">{all ? 'There are no steel columns on this level. Place some with Steel ▸ Steel Column first.' : <>Select one or more <b>steel</b> columns first (click them, Ctrl+click to add more), or use <b>Connection Automation</b> for every steel column on this level.</>}</Aviso>
      ) : null}
      <LinhaCampo rotulo="Plate thickness">{(id) => <Lista id={id} value={String(o.thickness)} opcoes={opts([10, 12, 16, 20, 25, 30, 40])} onChange={set('thickness')} />}</LinhaCampo>
      <LinhaCampo rotulo="Plate edge past column">{(id) => <Lista id={id} value={String(o.margin)} opcoes={opts([50, 75, 100, 125, 150])} onChange={set('margin')} />}</LinhaCampo>
      <LinhaCampo rotulo="Anchor bolts">{(id) => <Lista id={id} value={String(o.bolts)} opcoes={[{ valor: '4', rotulo: '4 bolts' }, { valor: '6', rotulo: '6 bolts' }]} onChange={set('bolts')} />}</LinhaCampo>
      <LinhaCampo rotulo="Bolt size">{(id) => <Lista id={id} value={String(o.boltDia)} opcoes={[16, 20, 24, 30].map((v) => ({ valor: String(v), rotulo: `M${v}` }))} onChange={set('boltDia')} />}</LinhaCampo>
      <LinhaCampo rotulo="Embedment into concrete">{(id) => <Lista id={id} value={String(o.embed)} opcoes={opts([200, 300, 400, 500, 600])} onChange={set('embed')} />}</LinhaCampo>
      {err ? <Aviso nivel="erro">{err}</Aviso> : null}
      <Dica>Concrete columns are skipped. The plate and the bolts are separate elements and export to IFC as plate and fasteners.</Dica>
    </Dialog>
  );
}
