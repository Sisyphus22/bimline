import { useState, type ReactElement } from 'react';
import {
  defaultNorthArrowFamilyIdOf,
  defaultRevisionCloudFamilyIdOf,
  defaultSpotFamilyIdOf,
  defaultTextFamilyIdOf,
  northArrowFamiliesOf,
  norteVerdadeiroEmGraus,
  revisionCloudFamiliesOf,
  spotFamiliesOf,
  textFamiliesOf,
  type NorthArrowFamily,
  type NorthArrowIndica,
  type RevisionCloudFamily,
  type SpotFamily,
  type TextFamily,
} from '@hestia/model';
import { editor, useProject } from '../../editor/controller.ts';
import { fmtNum, useT } from '../../editor/i18n.ts';
import { useUi } from '../../editor/state.ts';
import { Alternar, Botao, Dica, Lista, Secao } from '../kit/index.ts';
import { FamilyCheck, FamilyRow, FamilyTypeDialog } from './familia/index.ts';
import { NumField, TextField } from '../fields.tsx';
import { convergenciaDaLocalizacao, formDaLocalizacao, normalizarAngulo180 } from './localizacaoForm.ts';
import { abrirLocalizacao } from './localizacaoAberta.ts';

const close = (): void => useUi.setState({ dialog: null, dialogArg: null });
const uid = (prefix: string): string => `${prefix}_${Math.random().toString(36).slice(2, 9)}`;

/** Diálogo de edição de famílias/tipos de Texto (Revit: Text Types). */
export function TextFamiliesDialog(): ReactElement {
  const p = useProject();
  const initialId = useUi.getState().dialogArg || defaultTextFamilyIdOf(p.settings);
  const [list, setList] = useState<TextFamily[]>(() => textFamiliesOf(p.settings));
  const [selId, setSelId] = useState<string>(() => list.find((x) => x.id === initialId)?.id ?? list[0]!.id);
  const draft = list.find((x) => x.id === selId) ?? list[0]!;
  const patch = (k: Partial<TextFamily>): void => setList((xs) => xs.map((x) => (x.id === draft.id ? { ...x, ...k } : x)));
  const duplicate = (): void => {
    const next: TextFamily = { ...draft, id: uid('tf'), name: `${draft.name} (copy)` };
    setList((xs) => [...xs, next]);
    setSelId(next.id);
  };
  const del = (): void => {
    if (list.length <= 1) return;
    const next = list.filter((x) => x.id !== draft.id);
    setList(next);
    setSelId(next[0]!.id);
  };
  const apply = (): void => {
    editor.store.transaction('Update text types', () => {
      for (const f of list) editor.store.exec({ type: 'upsertTextFamily', family: f });
      editor.store.exec({ type: 'setDefaultTextFamily', id: draft.id });
    });
  };
  return (
    <FamilyTypeDialog
      title="Type Properties — Text"
      onClose={close}
      onSubmit={() => { apply(); close(); }}
      size="mid"
      family="Text"
      types={list}
      currentId={draft.id}
      onSelectType={setSelId}
      onDuplicate={duplicate}
      name={{ id: 'tf-name', value: draft.name, onCommit: (v) => patch({ name: v }) }}
      {...{ footer: { onDelete: del, deleteDisabled: list.length <= 1, onApply: apply, onOk: () => { apply(); close(); } } }}
    >
      <FamilyRow label="Font" htmlFor="tf-font">
        <Lista
          id="tf-font"
          value={draft.font}
          onChange={(v) => patch({ font: v })}
          opcoes={[
            { valor: 'Arial Narrow, Arial, sans-serif', rotulo: 'Arial Narrow / Sans-serif' },
            { valor: 'monospace', rotulo: 'Monospace (Technical)' },
            { valor: 'serif', rotulo: 'Serif' },
          ]}
        />
      </FamilyRow>
      <FamilyRow label="Text size" htmlFor="tf-h">
        <NumField id="tf-h" value={draft.textMm} decimals={1} unit="mm" min={0.5} onCommit={(v) => patch({ textMm: v })} />
      </FamilyRow>
      <FamilyRow label="Leader arrowhead" htmlFor="tf-arr">
        <Lista
          id="tf-arr"
          value={draft.leaderArrow}
          onChange={(v) => patch({ leaderArrow: v as TextFamily['leaderArrow'] })}
          opcoes={[
            { valor: 'arrow', rotulo: 'Filled arrow' },
            { valor: 'dot', rotulo: 'Dot' },
            { valor: 'slash', rotulo: 'Oblique tick' },
            { valor: 'none', rotulo: 'None' },
          ]}
        />
      </FamilyRow>
      <FamilyCheck id="tf-bold" checked={draft.bold === true} onChange={(v) => patch({ bold: v })}>Bold</FamilyCheck>
      <FamilyCheck id="tf-italic" checked={draft.italic === true} onChange={(v) => patch({ italic: v })}>Italic</FamilyCheck>
      <FamilyCheck id="tf-under" checked={draft.underline === true} onChange={(v) => patch({ underline: v })}>Sublinhado</FamilyCheck>
      <FamilyCheck id="tf-frame" checked={draft.frame === true} onChange={(v) => patch({ frame: v })}>Show border / frame</FamilyCheck>
      <FamilyCheck id="tf-opaque" checked={draft.opaqueBackground === true} onChange={(v) => patch({ opaqueBackground: v })}>Opaque background (mask behind)</FamilyCheck>
    </FamilyTypeDialog>
  );
}

/** Diálogo de edição de famílias/tipos de Cota de Elevação e Coordenada de Ponto (Revit: Spot Elevation / Coordinate). */
export function SpotFamiliesDialog(): ReactElement {
  const p = useProject();
  const initialId = useUi.getState().dialogArg || defaultSpotFamilyIdOf(p.settings, 'elevation');
  const [list, setList] = useState<SpotFamily[]>(() => spotFamiliesOf(p.settings));
  const [selId, setSelId] = useState<string>(() => list.find((x) => x.id === initialId)?.id ?? list[0]!.id);
  const [basePt, setBasePt] = useState(() => p.settings.projectBasePoint ?? { x: 0, y: 0, z: 0 });
  const [surveyPt, setSurveyPt] = useState(() => p.settings.surveyPoint ?? { x: 0, y: 0, z: 0, trueNorthDeg: 0 });
  const draft = list.find((x) => x.id === selId) ?? list[0]!;
  const patch = (k: Partial<SpotFamily>): void => setList((xs) => xs.map((x) => (x.id === draft.id ? { ...x, ...k } : x)));
  const duplicate = (): void => {
    const next: SpotFamily = { ...draft, id: uid('sf'), name: `${draft.name} (copy)` };
    setList((xs) => [...xs, next]);
    setSelId(next.id);
  };
  const del = (): void => {
    const sameKind = list.filter((x) => x.kind === draft.kind);
    if (sameKind.length <= 1) return;
    const next = list.filter((x) => x.id !== draft.id);
    setList(next);
    setSelId(next.find((x) => x.kind === draft.kind)?.id ?? next[0]!.id);
  };
  const apply = (): void => {
    editor.store.transaction('Update spot dimension types', () => {
      for (const f of list) editor.store.exec({ type: 'upsertSpotFamily', family: f });
      editor.store.exec({ type: 'setDefaultSpotFamily', kind: draft.kind, id: draft.id });
      editor.store.exec({ type: 'setSettings', patch: { projectBasePoint: basePt, surveyPoint: surveyPt } });
    });
  };
  const sameKindCount = list.filter((x) => x.kind === draft.kind).length;
  return (
    <FamilyTypeDialog
      title={draft.kind === 'elevation' ? 'Type Properties — Spot Elevation' : 'Type Properties — Spot Coordinate'}
      onClose={close}
      onSubmit={() => { apply(); close(); }}
      size="mid"
      family={draft.kind === 'elevation' ? 'Spot Elevation' : 'Spot Coordinate'}
      types={list.filter((x) => x.kind === draft.kind)}
      currentId={draft.id}
      onSelectType={setSelId}
      onDuplicate={duplicate}
      name={{ id: 'sf-name', value: draft.name, onCommit: (v) => patch({ name: v }) }}
      {...{ footer: { onDelete: del, deleteDisabled: sameKindCount <= 1, onApply: apply, onOk: () => { apply(); close(); } } }}
    >
      <FamilyRow label="Symbol in plan" htmlFor="sf-psym">
        <Lista
          id="sf-psym"
          value={draft.planSymbol}
          onChange={(v) => patch({ planSymbol: v as SpotFamily['planSymbol'] })}
          opcoes={[
            { valor: 'target-bw', rotulo: 'B&W circular target (NBR)' },
            { valor: 'crosshair', rotulo: 'Crosshair' },
            { valor: 'circle', rotulo: 'Plain circle' },
          ]}
        />
      </FamilyRow>
      <FamilyRow label="Symbol in section" htmlFor="sf-ssym">
        <Lista
          id="sf-ssym"
          value={draft.sectionSymbol}
          onChange={(v) => patch({ sectionSymbol: v as SpotFamily['sectionSymbol'] })}
          opcoes={[
            { valor: 'triangle-bw', rotulo: 'Inverted triangle B&W (NBR)' },
            { valor: 'triangle-open', rotulo: 'Hollow triangle' },
            { valor: 'arrow', rotulo: 'Simple arrow' },
          ]}
        />
      </FamilyRow>
      <FamilyRow label="Reference base" htmlFor="sf-base">
        <Lista
          id="sf-base"
          value={draft.base}
          onChange={(v) => patch({ base: v as SpotFamily['base'] })}
          opcoes={[
            { valor: 'relative', rotulo: 'Relative: to the level (elevation) and the project base point (coordinate)' },
            { valor: 'project', rotulo: 'True: Location system (E/N, zero elevation)' },
            { valor: 'survey', rotulo: 'Survey point (without it, the Location system)' },
          ]}
        />
      </FamilyRow>
      <FamilyRow label="Symbol size" htmlFor="sf-sz"><NumField id="sf-sz" value={draft.symbolMm} decimals={1} unit="mm" min={1.5} onCommit={(v) => patch({ symbolMm: v })} /></FamilyRow>
      <FamilyRow label="Text height" htmlFor="sf-th"><NumField id="sf-th" value={draft.textMm} decimals={1} unit="mm" min={1} onCommit={(v) => patch({ textMm: v })} /></FamilyRow>
      <FamilyRow label="Prefix" htmlFor="sf-pre"><TextField id="sf-pre" value={draft.prefix} onCommit={(v) => patch({ prefix: v })} /></FamilyRow>
      <FamilyCheck id="sf-ldr" checked={draft.showLeader} onChange={(v) => patch({ showLeader: v })}>Show leader by default</FamilyCheck>
      <FamilyRow label="PBP (X / Y / Z)" htmlFor="sf-pbpx">
        <div className="dlg-row-nowrap">
          <NumField id="sf-pbpx" value={basePt.x} decimals={2} unit="m" onCommit={(x) => setBasePt((s) => ({ ...s, x }))} />
          <NumField id="sf-pbpy" value={basePt.y} decimals={2} unit="m" onCommit={(y) => setBasePt((s) => ({ ...s, y }))} />
          <NumField id="sf-pbpz" value={basePt.z} decimals={2} unit="m" onCommit={(z) => setBasePt((s) => ({ ...s, z }))} />
        </div>
      </FamilyRow>
      <FamilyRow label="Survey (X / Y / Z)" htmlFor="sf-surx">
        <div className="dlg-row-nowrap">
          <NumField id="sf-surx" value={surveyPt.x} decimals={2} unit="m" onCommit={(x) => setSurveyPt((s) => ({ ...s, x }))} />
          <NumField id="sf-sury" value={surveyPt.y} decimals={2} unit="m" onCommit={(y) => setSurveyPt((s) => ({ ...s, y }))} />
          <NumField id="sf-surz" value={surveyPt.z} decimals={2} unit="m" onCommit={(z) => setSurveyPt((s) => ({ ...s, z }))} />
        </div>
      </FamilyRow>
    </FamilyTypeDialog>
  );
}

/** Diálogo de edição de famílias/tipos de Nuvem de Revisão (Revit: Revision Cloud). */
export function RevisionCloudFamiliesDialog(): ReactElement {
  const p = useProject();
  const initialId = useUi.getState().dialogArg || defaultRevisionCloudFamilyIdOf(p.settings);
  const [list, setList] = useState<RevisionCloudFamily[]>(() => revisionCloudFamiliesOf(p.settings));
  const [selId, setSelId] = useState<string>(() => list.find((x) => x.id === initialId)?.id ?? list[0]!.id);
  const draft = list.find((x) => x.id === selId) ?? list[0]!;
  const patch = (k: Partial<RevisionCloudFamily>): void => setList((xs) => xs.map((x) => (x.id === draft.id ? { ...x, ...k } : x)));
  const duplicate = (): void => {
    const next: RevisionCloudFamily = { ...draft, id: uid('rcf'), name: `${draft.name} (copy)` };
    setList((xs) => [...xs, next]);
    setSelId(next.id);
  };
  const del = (): void => {
    if (list.length <= 1) return;
    const next = list.filter((x) => x.id !== draft.id);
    setList(next);
    setSelId(next[0]!.id);
  };
  const apply = (): void => {
    editor.store.transaction('Update revision cloud types', () => {
      for (const f of list) editor.store.exec({ type: 'upsertRevisionCloudFamily', family: f });
      editor.store.exec({ type: 'setDefaultRevisionCloudFamily', id: draft.id });
    });
  };
  return (
    <FamilyTypeDialog
      title="Type Properties — Revision Cloud"
      onClose={close}
      onSubmit={() => { apply(); close(); }}
      size="mid"
      family="Revision Cloud"
      types={list}
      currentId={draft.id}
      onSelectType={setSelId}
      onDuplicate={duplicate}
      name={{ id: 'rc-name', value: draft.name, onCommit: (v) => patch({ name: v }) }}
      {...{ footer: { onDelete: del, deleteDisabled: list.length <= 1, onApply: apply, onOk: () => { apply(); close(); } } }}
    >
      <FamilyRow label="Arc length" htmlFor="rc-arc"><NumField id="rc-arc" value={draft.arcLengthMm} decimals={1} unit="mm" min={2} onCommit={(v) => patch({ arcLengthMm: v })} /></FamilyRow>
      <FamilyRow label="Line weight" htmlFor="rc-lw"><NumField id="rc-lw" value={draft.lineWidthPx} decimals={1} unit="px" min={0.5} onCommit={(v) => patch({ lineWidthPx: v })} /></FamilyRow>
      <FamilyRow label="Cloud colour" htmlFor="rc-col"><input id="rc-col" className="input" type="color" value={draft.color} onChange={(e) => patch({ color: e.target.value })} /></FamilyRow>
    </FamilyTypeDialog>
  );
}

/** Diálogo de edição de famílias/tipos de Seta Norte (Revit: North Arrow). */
export function NorthArrowFamiliesDialog(): ReactElement {
  const { t, lang } = useT();
  const p = useProject();
  const form = formDaLocalizacao(p);
  const convergencia = convergenciaDaLocalizacao(form);
  const norteAtual = norteVerdadeiroEmGraus(p);
  const norteQuadricula = convergencia === null ? null : normalizarAngulo180(norteAtual - convergencia);
  const initialId = useUi.getState().dialogArg || defaultNorthArrowFamilyIdOf(p.settings);
  const [list, setList] = useState<NorthArrowFamily[]>(() => northArrowFamiliesOf(p.settings));
  const [selId, setSelId] = useState<string>(() => list.find((x) => x.id === initialId)?.id ?? list[0]!.id);
  const draft = list.find((x) => x.id === selId) ?? list[0]!;
  const patch = (k: Partial<NorthArrowFamily>): void => setList((xs) => xs.map((x) => (x.id === draft.id ? { ...x, ...k } : x)));
  const duplicate = (): void => {
    const next: NorthArrowFamily = { ...draft, id: uid('naf'), name: `${draft.name} (copy)` };
    setList((xs) => [...xs, next]);
    setSelId(next.id);
  };
  const del = (): void => {
    if (list.length <= 1) return;
    const next = list.filter((x) => x.id !== draft.id);
    setList(next);
    setSelId(next[0]!.id);
  };
  const apply = (): void => {
    editor.store.transaction('Update north arrow types', () => {
      for (const f of list) editor.store.exec({ type: 'upsertNorthArrowFamily', family: f });
      editor.store.exec({ type: 'setDefaultNorthArrowFamily', id: draft.id });
    });
  };
  return (
    <FamilyTypeDialog
      title="Type Properties — North Arrow"
      onClose={close}
      onSubmit={() => { apply(); close(); }}
      size="mid"
      family="North Arrow"
      types={list}
      currentId={draft.id}
      onSelectType={setSelId}
      onDuplicate={duplicate}
      name={{ id: 'na-name', value: draft.name, onCommit: (v) => patch({ name: v }) }}
      {...{ footer: { onDelete: del, deleteDisabled: list.length <= 1, onApply: apply, onOk: () => { apply(); close(); } } }}
    >
      <FamilyRow label="Graphic style" htmlFor="na-sty">
        <Lista
          id="na-sty"
          value={draft.style}
          onChange={(v) => patch({ style: v as NorthArrowFamily['style'] })}
          opcoes={[
            { valor: 'nbr-minimal', rotulo: 'NBR Minimal (circle + arrow)' },
            { valor: 'compass', rotulo: 'B&W compass (half filled)' },
            { valor: 'wind-rose', rotulo: 'Compass rose (N/S/E/W)' },
          ]}
        />
      </FamilyRow>
      <FamilyRow label={t('ui_loc_na_indica')} htmlFor="na-indica">
        <Lista
          id="na-indica"
          value={draft.indica ?? 'verdadeiro'}
          onChange={(v) => patch({ indica: v as NorthArrowIndica })}
          opcoes={[
            { valor: 'verdadeiro', rotulo: t('ui_loc_na_indica_verdadeiro') },
            { valor: 'projeto', rotulo: t('ui_loc_na_indica_projeto') },
          ]}
        />
      </FamilyRow>
      <FamilyRow label={t('ui_loc_na_mostrar_angulo')} htmlFor="na-ang">
        <Alternar id="na-ang" checked={draft.mostrarAngulo === true} onChange={(v) => patch({ mostrarAngulo: v })} ariaLabel={t('ui_loc_na_mostrar_angulo')} />
      </FamilyRow>
      <FamilyRow label="Diameter on paper" htmlFor="na-d"><NumField id="na-d" value={draft.diameterMm} decimals={1} unit="mm" min={4} onCommit={(v) => patch({ diameterMm: v })} /></FamilyRow>
      <FamilyRow label="Symbol colour" htmlFor="na-col"><input id="na-col" className="input" type="color" value={draft.color} onChange={(e) => patch({ color: e.target.value })} /></FamilyRow>
      <FamilyCheck id="na-card" checked={draft.showCardinals} onChange={(v) => patch({ showCardinals: v })}>Show cardinal points (S / E / W)</FamilyCheck>
      <Secao titulo={t('ui_loc_na_localizacao')}>
        <Dica>{t('ui_loc_na_norte_atual', { graus: fmtNum(norteAtual, 1, lang) })}</Dica>
        {convergencia !== null && norteQuadricula !== null ? (
          <>
            <Dica>{t('ui_loc_na_quadricula', { graus: fmtNum(norteQuadricula, 1, lang) })}</Dica>
            <Dica>{t('ui_loc_na_convergencia', { graus: fmtNum(convergencia, 4, lang) })}</Dica>
          </>
        ) : (
          <Dica>{t('ui_loc_norte_sem_utm')}</Dica>
        )}
        {form.latitude !== null && form.longitude !== null ? (
          <Dica>{t('ui_loc_na_latlon', { lat: fmtNum(form.latitude, 6, lang), lon: fmtNum(form.longitude, 6, lang) })}</Dica>
        ) : (
          <Dica>{t('ui_loc_na_sem_latlon')}</Dica>
        )}
        <Botao onClick={() => { close(); abrirLocalizacao(); }}>{t('ui_loc_na_editar_localizacao')}</Botao>
        <Dica>{t('ui_loc_na_dica')}</Dica>
      </Secao>
    </FamilyTypeDialog>
  );
}
