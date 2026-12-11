import { useEffect, useState, type ReactElement } from 'react';
import { newId } from '@hestia/model';
import type { PluginToolEvent, PluginToolReply } from '@hestia/tools';
import { editor, useProject } from '../../editor/controller.ts';
import { lastPlanViewport } from '../../editor/planViewportRef.ts';
import { useUi } from '../../editor/state.ts';
import {
  calibratedWidth, canvasToFittingJpeg, deleteImageCmd, imageFileToCanvas, openPdf, pdfRealWidth, pickFile, setImageCmd, setUnderlaysCmd, underlaysOf,
  type PdfDoc, type Underlay,
} from '../../insert/underlay.ts';
import { pedirAlerta } from '../../editor/alertaPrompt.ts';
import { Aviso, Dica, LinhaCampo, Rodape } from '../kit/index.ts';
import { Dialog } from './Dialog.tsx';

const close = (): void => useUi.setState({ dialog: null, dialogArg: null });
const status = (s: string): void => useUi.setState({ status: s });

/** What the picker chose, waiting for the Place dialog. */
let pending: { name: string; source: 'image' | 'pdf'; canvas?: HTMLCanvasElement; pdf?: PdfDoc } | null = null;

/** Insert ▸ Link Image / Image: pick a picture, then place it. */
export async function startLinkImage(): Promise<void> {
  const f = await pickFile('image/png,image/jpeg,image/gif,image/bmp,image/webp,.png,.jpg,.jpeg,.gif,.bmp,.webp');
  if (!f) return;
  try {
    status(`Reading ${f.name}…`);
    pending = { name: f.name, source: 'image', canvas: await imageFileToCanvas(f) };
    useUi.setState({ dialog: 'underlayPlace', dialogArg: null });
  } catch (e) { pedirAlerta(e instanceof Error ? e.message : String(e)); }
}

/** Insert ▸ Link PDF / Import PDF: pick a PDF, choose the page and scale, then place it. */
export async function startLinkPdf(): Promise<void> {
  const f = await pickFile('application/pdf,.pdf');
  if (!f) return;
  try {
    status(`Reading ${f.name}…`);
    pending = { name: f.name, source: 'pdf', pdf: await openPdf(f) };
    useUi.setState({ dialog: 'underlayPlace', dialogArg: null });
  } catch (e) { pedirAlerta(`This PDF could not be opened: ${e instanceof Error ? e.message : String(e)}`); }
}

const num = (s: string, d: number): number => { const v = Number(s.replace(',', '.')); return Number.isFinite(v) && v > 0 ? v : d; };

function Input({ id, value, onChange, testId }: { id?: string; value: string; onChange: (v: string) => void; testId?: string }): ReactElement {
  return <input id={id} className="input" style={{ width: 120 }} value={value} data-testid={testId} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />;
}

export function UnderlayPlaceDialog(): ReactElement {
  const p = useProject();
  const levelId = useUi((s) => s.levelId);
  const [page, setPage] = useState('1');
  const [scale, setScale] = useState('100');
  const [width, setWidth] = useState('20');
  const [opacity, setOpacity] = useState('60');
  const [preview, setPreview] = useState<{ url: string; canvas: HTMLCanvasElement; widthPt?: number } | null>(pending?.canvas ? { url: pending.canvas.toDataURL('image/jpeg', 0.6), canvas: pending.canvas } : null);
  const [busy, setBusy] = useState(false);
  const isPdf = pending?.source === 'pdf';
  useEffect(() => {
    if (!isPdf || !pending?.pdf) return;
    let live = true;
    setBusy(true);
    void pending.pdf.render(num(page, 1)).then((r) => { if (live) setPreview({ url: r.canvas.toDataURL('image/jpeg', 0.6), canvas: r.canvas, widthPt: r.widthPt }); }).finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [isPdf, page]);
  if (!pending) return <Dialog title="Link Image" onClose={close} footer={<Rodape onFechar={close} />}><Aviso nivel="aviso">Choose a file first (Insert ▸ Link Image or Link PDF).</Aviso></Dialog>;
  const realW = isPdf && preview?.widthPt ? pdfRealWidth(preview.widthPt, num(scale, 100)) : num(width, 20);
  const used = underlaysOf(p).length;
  const place = (): void => {
    if (!preview || !pending) return;
    const id = newId('ul').replace(/[^a-z0-9]/gi, '').slice(0, 20);
    const data = canvasToFittingJpeg(preview.canvas);
    const v = lastPlanViewport();
    const aspect = preview.canvas.width / preview.canvas.height;
    const h = realW / aspect;
    const cx = v?.cx ?? 0;
    const cy = v?.cy ?? 0;
    const u: Underlay = { id, levelId, name: isPdf ? `${pending.name} · page ${num(page, 1)}` : pending.name, x: cx - realW / 2, y: cy - h / 2, width: realW, aspect, opacity: Math.min(1, num(opacity, 60) / 100), source: pending.source };
    try {
      editor.store.transaction(`Link ${isPdf ? 'PDF' : 'Image'}`, () => {
        editor.store.exec(setImageCmd(id, data));
        editor.store.exec(setUnderlaysCmd([...underlaysOf(editor.store.project), u]));
      });
    } catch (e) {
      pedirAlerta(`${e instanceof Error ? e.message : String(e)} The project can hold about 4 MB of pictures; remove one in Manage ▸ Manage Images.`);
      return;
    }
    pending = null;
    if (useUi.getState().view !== 'plan') useUi.setState({ view: 'plan' });
    status(`${u.name} placed under the plan, ${realW.toFixed(2)} m wide. Manage ▸ Manage Images moves it, scales it to two points, or removes it.`);
    close();
  };
  return (
    <Dialog title={isPdf ? 'Link PDF' : 'Link Image'} sub={pending.name} size="narrow" onClose={() => { pending = null; close(); }}
      footer={<Rodape onCancelar={() => { pending = null; close(); }} onOk={place} rotuloOk="Place" okDesabilitado={!preview || busy} />}>
      {preview ? <img src={preview.url} alt="" style={{ maxWidth: '100%', maxHeight: 200, display: 'block', margin: '0 auto 8px', border: '1px solid var(--line)' }} /> : <Dica>Reading the page…</Dica>}
      {isPdf ? (
        <>
          <LinhaCampo rotulo={`Page (1–${pending.pdf?.pages ?? 1})`}>{(id) => <Input id={id} value={page} onChange={setPage} />}</LinhaCampo>
          <LinhaCampo rotulo="Drawing scale 1:" dica="The scale the PDF was drawn at, so it comes in at real size.">{(id) => <Input id={id} value={scale} onChange={setScale} testId="ul-scale" />}</LinhaCampo>
        </>
      ) : (
        <LinhaCampo rotulo="Real width (m)" dica="How wide the area in the picture is in real life. You can fix it later with two points.">{(id) => <Input id={id} value={width} onChange={setWidth} testId="ul-width" />}</LinhaCampo>
      )}
      <LinhaCampo rotulo="Opacity (%)">{(id) => <Input id={id} value={opacity} onChange={setOpacity} />}</LinhaCampo>
      <Dica>{`Comes in ${realW.toFixed(2)} m wide, centred in the plan view of this level. ${used ? `${used} picture(s) already in the project.` : ''}`}</Dica>
    </Dialog>
  );
}

/** Two clicks on the plan; the measured distance comes back to Manage Images. */
function startCalibrate(id: string): void {
  close();
  editor.startPluginTool({
    id: 'bimline:calibrate', title: 'Scale picture',
    prompts: [{ key: 'ab', kind: 'line', label: 'Click two points on the picture whose real distance you know.' }],
    messages: { failed: 'Scaling stopped.', nothingToPick: '' },
  }, {
    send(ev: PluginToolEvent): Promise<PluginToolReply> {
      if (ev.type === 'point' && ev.complete) {
        const ab = ((ev.collected as Record<string, unknown>)?.ab ?? []) as Array<{ x: number; y: number }>;
        const d = ab.length === 2 ? Math.hypot(ab[1]!.x - ab[0]!.x, ab[1]!.y - ab[0]!.y) : 0;
        setTimeout(() => { editor.setTool('select'); useUi.setState({ dialog: 'manageImages', dialogArg: `calib:${id}:${d}` }); }, 0);
        return Promise.resolve({ done: true });
      }
      return Promise.resolve({});
    },
    apply: () => ({ ok: true, applied: 0 }),
  });
}

export function ManageImagesDialog(): ReactElement {
  const p = useProject();
  const arg = useUi((s) => s.dialogArg) ?? '';
  const list = underlaysOf(p);
  const calib = /^calib:([^:]+):([\d.]+)$/.exec(arg);
  const [real, setReal] = useState('');
  const levelName = (id: string): string => p.levels.find((l) => l.id === id)?.name ?? id;
  const update = (id: string, patch: Partial<Underlay>, label = 'Edit Image'): void =>
    editor.store.exec(setUnderlaysCmd(underlaysOf(editor.store.project).map((u) => (u.id === id ? { ...u, ...patch } : u))), label);
  const remove = (id: string): void => editor.store.transaction('Remove Image', () => {
    editor.store.exec(setUnderlaysCmd(underlaysOf(editor.store.project).filter((u) => u.id !== id)));
    try { editor.store.exec(deleteImageCmd(id)); } catch { /* already gone */ }
  });
  const field = (u: Underlay, k: 'x' | 'y' | 'width', label: string): ReactElement => (
    <label style={{ display: 'inline-flex', gap: 4, alignItems: 'center', marginRight: 8 }}>{label}
      <input className="input" style={{ width: 70 }} defaultValue={u[k].toFixed(2)} onKeyDown={(e) => e.stopPropagation()} onBlur={(e) => { const v = Number(e.target.value.replace(',', '.')); if (Number.isFinite(v) && (k !== 'width' || v > 0) && Math.abs(v - u[k]) > 1e-6) update(u.id, { [k]: v }); }} />
    </label>
  );
  if (calib) {
    const u = list.find((x) => x.id === calib[1]);
    const measured = Number(calib[2]);
    const ok = (): void => {
      if (!u) return;
      const w = calibratedWidth(u, measured, Number(real.replace(',', '.')));
      // Keep the first clicked point steady: scale around the picture's bottom-left corner.
      update(u.id, { width: w }, 'Scale Image');
      status(`${u.name} scaled: now ${w.toFixed(2)} m wide.`);
      useUi.setState({ dialogArg: null });
    };
    return (
      <Dialog title="Scale Picture" size="narrow" onClose={close} footer={<Rodape onCancelar={() => useUi.setState({ dialogArg: null })} onOk={ok} rotuloOk="Scale" okDesabilitado={!u || !(Number(real.replace(',', '.')) > 0)} />}>
        <Dica>{`You measured ${measured.toFixed(3)} m on the picture.`}</Dica>
        <LinhaCampo rotulo="It really is (m)">{(id) => <Input id={id} value={real} onChange={setReal} />}</LinhaCampo>
      </Dialog>
    );
  }
  return (
    <Dialog title="Manage Images" sub="Pictures and PDF pages under the plans" size="wide" onClose={close} footer={<Rodape onFechar={close} />}>
      {!list.length ? <Aviso nivel="aviso">No pictures yet. Use Insert ▸ Link Image or Link PDF.</Aviso> : list.map((u) => (
        <div key={u.id} style={{ borderBottom: '1px solid var(--line)', padding: '6px 0' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <b style={{ flex: 1 }}>{u.name}</b><span style={{ color: 'var(--fg-soft)' }}>{levelName(u.levelId)}</span>
          </div>
          <div style={{ marginTop: 4 }}>
            {field(u, 'x', 'X (m)')}{field(u, 'y', 'Y (m)')}{field(u, 'width', 'Width (m)')}
            <label style={{ display: 'inline-flex', gap: 4, alignItems: 'center', marginRight: 8 }}>Opacity
              <input type="range" min={0} max={100} defaultValue={Math.round(u.opacity * 100)} onPointerUp={(e) => update(u.id, { opacity: Number((e.target as HTMLInputElement).value) / 100 })} onKeyUp={(e) => update(u.id, { opacity: Number((e.target as HTMLInputElement).value) / 100 })} />
            </label>
            <button className="btn small" onClick={() => startCalibrate(u.id)} title="Click two points on the plan, then type their real distance">Scale by 2 points</button>{' '}
            <button className="btn small" onClick={() => update(u.id, { opacity: u.opacity > 0 ? 0 : 0.6 })}>{u.opacity > 0 ? 'Hide' : 'Show'}</button>{' '}
            <button className="btn small" onClick={() => remove(u.id)}>Remove</button>
          </div>
        </div>
      ))}
      <Dica>Pictures are kept in the project file. Clicks pass through them to the drawing, so you can trace over them.</Dica>
    </Dialog>
  );
}
