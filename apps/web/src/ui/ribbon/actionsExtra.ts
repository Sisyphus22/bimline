/**
 * Bimline: ribbon actions added to turn greyed-out Revit buttons into working ones. Kept apart from `actions.ts` (which
 * is already long); `ACTIONS` spreads this table.
 */
import { newId, type Command, type Generic, type OpeningType } from '@hestia/model';
import { createAreaPlanAction, openAreaPlan, addMissingTagsAction } from '../../editor/areaPlanActions.ts';
import { editor } from '../../editor/controller.ts';
import { pedirAlerta } from '../../editor/alertaPrompt.ts';
import { useUi, type DialogKind } from '../../editor/state.ts';
import { hideSelectionInView } from '../../editor/viewVisibility.ts';
import { criarPlantaDeDisciplina, duplicarPlanta } from '../../editor/planViewActions.ts';
import { activeViewOf } from '../../editor/openViews.ts';
import { activateView, closeTab } from '../../editor/viewTabActions.ts';
import { tabViews, tileViews } from '../../editor/tileViews.ts';
import { planViewIdDe } from '../../editor/viewIdentity.ts';
import { DEFAULT_DISCIPLINE } from '@hestia/model';
import { equivalentDiameter, routeOf, runGenerics } from '../../builtin/build.ts';
import { BUILTINS } from '../../builtin/catalog.ts';
import { levelElevation } from '@hestia/model';
import type { ActionDef } from './actions.ts';
import { t } from './model.ts';
import { startLinkImage, startLinkPdf } from '../dialogs/UnderlayDialogs.tsx';
import { ICONE_ROTEIRO_POR_ROTULO } from '../iconesRoteiro.ts';

export const EXTRA_ACTION_IDS = [
  'wallOpening', 'convertFlexDuct', 'areaPlan', 'areaBoundary', 'tagArea',
  'hideInView', 'overrideGraphics', 'matchType', 'planViews', 'duplicateView', 'switchWindows', 'closeHidden', 'tileViews', 'tabViews',
  'titleBlock', 'revisions', 'findReplace', 'projectInfo', 'purgeUnused', 'selectionIds', 'selectById', 'warnings',
  'selSave', 'selLoad', 'selEdit', 'loadFamily', 'placeMass', 'wallsByFace', 'siteComponent', 'materialTag',
  'slidingTopWindow', 'inPlaceMass', 'floorByFace', 'linkImage', 'linkPdf', 'importImage', 'importPdf', 'manageImages', 'startingView', 'decal',
] as const;
export type ExtraActionId = (typeof EXTRA_ACTION_IDS)[number];

const say = (s: string): void => useUi.setState({ status: s });
const dialog = (d: DialogKind, arg: string | null = null) => (): void => useUi.setState({ dialog: d, dialogArg: arg });
const needSel = (): false | ReturnType<typeof t> => (useUi.getState().selection.length ? false : t('Selecione algo primeiro.', 'Select something first.'));

/** Match Type: every selected element of the same kind as the FIRST selected one takes its type. */
function matchType(): void {
  const s = useUi.getState();
  const p = editor.store.project;
  const [first, ...rest] = s.selection.map((id) => p.elements[id]).filter(Boolean);
  const typeId = (first as { typeId?: string } | undefined)?.typeId;
  if (!first || !typeId || rest.length === 0) { pedirAlerta('Select the element whose type you want first, then the elements to change (Ctrl+click).'); return; }
  const ids = rest.filter((e) => e!.kind === first.kind && (e as { typeId?: string }).typeId !== typeId).map((e) => e!.id);
  if (!ids.length) { say('Nothing to change: the other selected elements already have that type, or are a different kind.'); return; }
  editor.store.exec({ type: 'updateElements', ids, patch: { typeId } } as Command, 'Match Type');
  say(`${ids.length} element(s) changed to the type of the first one.`);
}

function duplicateView(): void {
  const s = useUi.getState();
  const store = editor.store;
  if (s.view === 'plan' && (s.planKind ?? 'floor') === 'floor') {
    const pv = planViewIdDe(s);
    const id = pv ? duplicarPlanta(store, pv) : criarPlantaDeDisciplina(store, s.levelId, DEFAULT_DISCIPLINE);
    say(id ? 'View duplicated: find the copy under Floor Plans in the Project Browser.' : 'This view could not be duplicated.');
    return;
  }
  if (s.view === '3d' && s.view3dViewId) {
    store.exec({ type: 'duplicateView3d', id: s.view3dViewId } as Command, 'Duplicate View');
    say('3D view duplicated: see 3D Views in the Project Browser.');
    return;
  }
  pedirAlerta('Duplicate View works on floor plans and saved 3D views. Open one first.');
}

/** Makes sure the project has an empty wall-opening type (a door type with no leaf) and returns its id. */
function ensureWallOpeningType(): string | null {
  const p = editor.store.project;
  const existing = Object.values(p.openingTypes).find((o) => o.kind === 'door' && o.leaves === 0);
  if (existing) return existing.id;
  const base = Object.values(p.openingTypes).find((o) => o.kind === 'door');
  if (!base) return null;
  const ot: OpeningType = { ...base, id: newId('ot'), name: 'Wall Opening 900 x 2100', code: 'OP-01', description: 'Empty opening (no door leaf)', width: 0.9, height: 2.1, sill: 0, leaves: 0 as OpeningType['leaves'] };
  editor.store.exec({ type: 'upsertOpeningType', openingType: ot } as Command, 'Add wall opening type');
  return ot.id;
}

/**
 * Val's window: three panes side by side; the bottom row is fixed glass, the top row slides X-O-X (the two side sashes
 * slide over the fixed middle one). Built as a window composition so plan, sections, elevations, 3D and IFC all follow.
 */
export const SLIDING_TOP_ID = 'ot_bl_xox';
export function slidingTopWindowType(base: OpeningType, width = 1.8, height = 2.1, sill = 0.1, bottomLight = 0.9): OpeningType {
  const FRAME = { presetId: 'prf_alu_l25' };
  const DIV = { presetId: 'prf_alu_divisor_25' };
  const glass = (id: string) => ({ kind: 'cell' as const, id, content: { kind: 'glass' as const, glass: { kind: 'clear' as const, thickness: 0.006, mounting: 'rebate' as const } } });
  const pane = Math.max(0.2, (width - 2 * 0.03 - 2 * 0.025) / 3);
  return {
    ...base,
    id: SLIDING_TOP_ID, kind: 'window', name: `Sliding Top Window ${Math.round(width * 100)} x ${Math.round(height * 100)}`, code: 'J-XOX',
    description: 'Three panes: fixed glass along the bottom; on top the two side sashes slide over the fixed middle one.',
    width, height, sill, leaves: 3, plan: 'sliding', slidingSides: true, frameMaterialId: 'mat_aluminio',
    nominalRef: 'opening',
    composition: {
      version: 1,
      nominal: { ref: 'opening', width, height },
      frame: { style: 'rebate', profile: FRAME, depthMode: 'core' },
      layout: {
        kind: 'split', id: 'rows', axis: 'rows', divider: DIV,
        children: [
          { size: { mode: 'fixed', value: bottomLight }, node: { kind: 'split', id: 'bottom', axis: 'cols', divider: DIV, children: [
            { size: { mode: 'fixed', value: pane }, node: glass('fix-l') },
            { size: { mode: 'fill' }, node: glass('fix-m') },
            { size: { mode: 'fixed', value: pane }, node: glass('fix-r') },
          ] } },
          { size: { mode: 'fill' }, node: { kind: 'cell', id: 'top', content: { kind: 'leaf', family: 'window_sliding', plan: 'sliding', leaves: 3, options: { slidingSides: true } } } },
        ],
      },
    },
  } as OpeningType;
}

function currentAreaPlan(): string | null {
  const s = useUi.getState();
  return s.view === 'plan' && s.planKind === 'area' ? s.areaPlanId : null;
}

function openOrCreateAreaPlan(): string {
  const s = useUi.getState();
  const p = editor.store.project;
  const existing = (p.areaPlans ?? []).find((a) => a.levelId === s.levelId);
  const id = existing?.id ?? createAreaPlanAction(editor.store, s.levelId);
  openAreaPlan(editor.store, id);
  return id;
}

const RAW_EXTRA: Record<ExtraActionId, ActionDef> = {
  linkImage: { label: t('Vincular imagem', 'Link Image'), icon: 'link', hint: t('Põe uma imagem sob a planta, em escala, para traçar por cima.', 'Puts a picture under the plan, at real size, to trace over.'), run: () => { void startLinkImage(); } },
  linkPdf: { label: t('Vincular PDF', 'Link PDF'), icon: 'link', hint: t('Põe uma página de PDF sob a planta, na escala do desenho.', 'Puts a PDF page under the plan, at the drawing scale.'), run: () => { void startLinkPdf(); } },
  importImage: { label: t('Imagem', 'Image'), icon: 'sheet', hint: t('Põe uma imagem sob a planta, em escala.', 'Puts a picture under the plan, at real size.'), run: () => { void startLinkImage(); } },
  importPdf: { label: t('Importar PDF', 'Import PDF'), icon: 'sheet', hint: t('Põe uma página de PDF sob a planta.', 'Puts a PDF page under the plan.'), run: () => { void startLinkPdf(); } },
  manageImages: { label: t('Gerenciar imagens', 'Manage Images'), icon: 'sheet', hint: t('Move, escala por dois pontos, oculta ou remove imagens e PDFs.', 'Move, scale by two points, hide or remove pictures and PDFs.'), run: dialog('manageImages') },
  startingView: {
    label: t('Vista inicial', 'Starting View'), icon: 'eye',
    hint: t('Escolhe a vista que abre sozinha sempre que o projeto é aberto.', 'Chooses the view that opens by itself every time this project is opened.'),
    run: dialog('startingView'),
  },
  decal: { label: t('Decalque', 'Decal'), icon: 'sheet', hint: t('Imagem numa face: selecione o elemento e abra o Estúdio da face.', 'A picture on a face: select the element and open the Face Studio.'), run: () => { void import('./actions.ts').then((m) => (useUi.getState().selection.length ? m.ACTIONS.openFaceStudio.run() : pedirAlerta('Select a wall or other element first, then Decal opens its Face Studio, where you can put a picture on the face.'))); } },
  hideInView: { label: t('Ocultar em vista', 'Hide in View'), icon: 'hide', hint: t('Oculta os elementos selecionados nesta vista.', 'Hides the selected elements in this view.'), disabled: needSel, run: () => { hideSelectionInView(); say('Hidden in this view. Use Reveal Hidden (lightbulb) to bring them back.'); } },
  overrideGraphics: { label: t('Substituir gráficos', 'Override Graphics'), icon: 'layers', hint: t('Cores, linhas e transparência por categoria nesta vista.', 'Colours, lines and transparency per category in this view.'), run: () => { void import('./actions.ts').then((m) => m.ACTIONS.graphicsVisibility.run()); } },
  matchType: { label: t('Corresp. tipo', 'Match Type'), icon: 'sametype', hint: t('Os selecionados recebem o tipo do primeiro selecionado.', 'The selected elements take the type of the first one selected.'), run: matchType },
  planViews: {
    label: t('Vistas de planta', 'Plan Views'), icon: 'plan', hint: t('Nova planta de piso deste nível.', 'New floor plan of this level.'),
    run: () => { criarPlantaDeDisciplina(editor.store, useUi.getState().levelId, DEFAULT_DISCIPLINE); say('New floor plan added: see Floor Plans in the Project Browser.'); },
  },
  duplicateView: { label: t('Duplicar vista', 'Duplicate View'), icon: 'copy', hint: t('Cópia da vista atual.', 'A copy of the current view.'), run: duplicateView },
  switchWindows: {
    label: t('Alternar janelas', 'Switch Windows'), icon: 'tabs', hint: t('Vai para a próxima aba de vista aberta.', 'Goes to the next open view tab.'),
    run: () => { const s = useUi.getState(); const a = activeViewOf(s); const i = s.openViews.findIndex((v) => JSON.stringify(v) === JSON.stringify(a)); const n = s.openViews[(i + 1) % Math.max(1, s.openViews.length)]; if (n) activateView(n); },
  },
  closeHidden: {
    label: t('Fechar ocultas', 'Close Hidden'), icon: 'close', hint: t('Fecha todas as abas menos a atual.', 'Closes every view tab except the current one.'),
    run: () => { const s = useUi.getState(); const a = JSON.stringify(activeViewOf(s)); for (const v of s.openViews) if (JSON.stringify(v) !== a) closeTab(v); },
  },
  tileViews: {
    label: t('Lado a lado', 'Tile'), icon: 'tile', shortcut: 'tileViews',
    hint: t('Mostra as vistas abertas lado a lado (até 4).', 'Shows the open views side by side (up to 4 at once).'),
    run: tileViews,
  },
  tabViews: {
    label: t('Vistas em abas', 'Tab Views'), icon: 'tabs', shortcut: 'tabViews',
    hint: t('Volta a uma vista por vez; as outras ficam nas abas.', 'Back to one view at a time; the others stay open in the tabs.'),
    run: tabViews,
  },
  titleBlock: { label: t('Carimbo', 'Title Block'), icon: 'sheet', hint: t('Carimbo e dados da prancha atual.', 'Title block and data of the current sheet.'), run: () => (useUi.getState().view === 'sheet' ? dialog('sheet')() : pedirAlerta('Open a sheet first (View ▸ Sheet, or a sheet in the Project Browser).')) },
  revisions: { label: t('Revisões', 'Revisions'), icon: 'revisionCloud', hint: t('Emite uma revisão na prancha.', 'Issues a revision on a sheet.'), run: () => {
    const s = useUi.getState();
    const id = s.view === 'sheet' && s.sheetId ? s.sheetId : editor.store.project.sheets?.[0]?.id;
    if (id) useUi.setState({ dialog: 'revision', dialogArg: id });
    else pedirAlerta('There are no sheets yet. Make one with View ▸ Sheet, then add revisions to it.');
  } },
  findReplace: { label: t('Localizar/substituir', 'Find/Replace'), icon: 'search', hint: t('Procura e troca texto em notas e ambientes.', 'Finds and replaces text in notes and rooms.'), run: dialog('findReplace') },
  projectInfo: { label: t('Informações do projeto', 'Project Information'), icon: 'info', hint: t('Nome, cliente, endereço, número...', 'Name, client, address, number...'), run: dialog('projectInfo') },
  purgeUnused: { label: t('Limpar não usados', 'Purge Unused'), icon: 'delete', hint: t('Remove os tipos que nada usa.', 'Removes types nothing uses.'), run: dialog('purge') },
  selectionIds: { label: t('IDs da seleção', 'IDs of Selection'), icon: 'info', hint: t('Mostra os IDs dos selecionados.', 'Shows the IDs of the selected elements.'), run: dialog('selectionIds') },
  selectById: { label: t('Selecionar por ID', 'Select by ID'), icon: 'select', hint: t('Seleciona elementos pelos IDs.', 'Selects elements by their IDs.'), run: dialog('selectById') },
  warnings: { label: t('Avisos', 'Warnings'), icon: 'warning', hint: t('Lista os avisos do modelo.', 'Lists the model warnings.'), run: () => { window.dispatchEvent(new Event('bimline:open-warnings')); } },
  selSave: { label: t('Salvar', 'Save'), icon: 'save', hint: t('Salva a seleção atual com um nome.', 'Saves the current selection under a name.'), disabled: needSel, run: dialog('savedSelections', 'save') },
  selLoad: { label: t('Carregar', 'Load'), icon: 'open', hint: t('Seleciona de novo uma seleção salva.', 'Selects a saved selection again.'), run: dialog('savedSelections', 'load') },
  selEdit: { label: t('Editar', 'Edit'), icon: 'edit', hint: t('Atualiza ou apaga seleções salvas.', 'Updates or deletes saved selections.'), run: dialog('savedSelections', 'edit') },
  loadFamily: { label: t('Carregar família', 'Load Family'), icon: 'open', hint: t('Abre a biblioteca de componentes.', 'Opens the component library.'), run: () => { useUi.setState({ status: 'Component library' }); void import('./actions.ts').then((m) => m.ACTIONS.componentLibrary.run()); } },
  slidingTopWindow: {
    label: t('Janela de correr superior', 'Sliding Top Window'), icon: 'window',
    hint: t('Três vidros: fixos embaixo; em cima as laterais correm sobre a do meio.', 'Three panes: fixed glass below; on top the side sashes slide over the fixed middle one.'),
    run: () => {
      const p = editor.store.project;
      if (!p.openingTypes[SLIDING_TOP_ID]) {
        const base = p.openingTypes['ot_j120'] ?? Object.values(p.openingTypes).find((o) => o.kind === 'window');
        if (!base) { pedirAlerta('This project has no window types to base the new one on.'); return; }
        try { editor.store.exec({ type: 'upsertOpeningType', openingType: slidingTopWindowType(base) } as Command, 'Add Sliding Top Window type'); }
        catch (e) { pedirAlerta(e instanceof Error ? e.message : String(e)); return; }
      }
      useUi.setState((s) => ({ options: { ...s.options, windowTypeId: SLIDING_TOP_ID } }));
      editor.setTool('window');
      say('Sliding Top Window: click on a wall. Width, height and sill are in Properties (Edit Type).');
    },
  },
  inPlaceMass: { label: t('Massa no local', 'In-Place Mass'), icon: 'massInPlace', hint: t('Desenha uma massa no lugar, neste nível.', 'Draws a mass in place, on this level.'), run: () => editor.setTool('mass') },
  floorByFace: { label: t('Piso por face', 'Floor by Face'), icon: 'floor', hint: t('Pisos nos pavimentos da massa selecionada.', 'Floors at each level of the selected mass.'), run: () => { void import('./actions.ts').then((m) => m.ACTIONS.pisosDaMassa.run()); } },
  placeMass: { label: t('Colocar massa', 'Place Mass'), icon: 'massPlace', hint: t('Desenha uma massa conceitual.', 'Draws a conceptual mass.'), run: () => editor.setTool('mass') },
  wallsByFace: { label: t('Parede por face', 'Wall by Face'), icon: 'massWallFace', hint: t('Paredes nas faces da massa selecionada.', 'Walls on the faces of the selected mass.'), run: () => { void import('./actions.ts').then((m) => m.ACTIONS.paredesDaMassa.run()); } },
  siteComponent: { label: t('Componente de terreno', 'Site Component'), icon: 'terrSiteComp', hint: t('Coloca um componente (árvore, banco...) no terreno.', 'Places a component (tree, bench...) on the site.'), run: () => editor.setTool('component') },
  materialTag: { label: t('Etiqueta de material', 'Material Tag'), icon: 'tag', hint: t('Etiqueta o elemento clicado.', 'Tags the element you click.'), run: () => editor.setTool('tag') },
  wallOpening: {
    label: t('Abertura na parede', 'Wall Opening'), icon: 'opening',
    hint: t('Vão retangular vazio numa parede.', 'An empty rectangular opening in a wall (no door leaf).'),
    run: () => {
      const id = ensureWallOpeningType();
      if (!id) { pedirAlerta('This project has no door types to base the opening on.'); return; }
      useUi.setState((s) => ({ options: { ...s.options, doorTypeId: id } }));
      editor.setTool('door');
      say('Wall Opening: click on a wall. Change its size in Properties.');
    },
  },
  convertFlexDuct: {
    label: t('Converter em flexível', 'Convert to Flex Duct'), icon: 'flexDuct',
    hint: t('Troca os dutos selecionados por dutos flexíveis redondos de mesma vazão.', 'Replaces the selected ducts with round flex ducts of the same air flow.'),
    run: () => {
      const p = editor.store.project;
      const sel = useUi.getState().selection.map((id) => p.elements[id]).filter((e): e is Generic => e?.kind === 'generic' && e.sourceClass === 'IFCDUCTSEGMENT' && !!routeOf(e.ifcProperties));
      if (sel.length === 0) { pedirAlerta('Select one or more ducts drawn with the Duct tool first.'); return; }
      const flex = BUILTINS.flexDuct!;
      const cmds: Command[] = [];
      for (const e of sel) {
        const route = routeOf(e.ifcProperties)!;
        const size = String(e.ifcProperties?.find((x) => x.name === 'Size')?.value ?? '');
        const off = Number(e.ifcProperties?.find((x) => x.name === 'Offset')?.value ?? flex.defaults.z);
        const m = /^(\d+)x(\d+)$/.exec(size);
        const d = m ? equivalentDiameter(Number(m[1]), Number(m[2])) : Number(/Ø(\d+)/.exec(size)?.[1] ?? flex.defaults.d);
        const gens = runGenerics(flex.look, 'round', { ...flex.defaults, d, z: off }, route, e.levelId, levelElevation(p, e.levelId));
        cmds.push({ type: 'deleteElements', ids: [e.id] } as Command);
        for (const g of gens) cmds.push({ type: 'addGeneric', generic: { id: newId('bi'), kind: 'generic', ...g } } as unknown as Command);
      }
      editor.store.transaction('Convert to Flex Duct', () => { for (const c of cmds) editor.store.exec(c); });
      say(`${sel.length} duct${sel.length === 1 ? '' : 's'} converted to flex duct.`);
    },
  },
  areaPlan: {
    label: t('Área', 'Area'), icon: 'room',
    hint: t('Abre (ou cria) a planta de área deste nível.', 'Opens (or creates) the area plan of this level.'),
    run: () => { openOrCreateAreaPlan(); say('Area plan open: rooms show as areas; use Area Boundary and Tag Area.'); },
  },
  areaBoundary: {
    label: t('Limite de área', 'Area Boundary'), icon: 'roomsep',
    hint: t('Linhas que dividem as áreas (na planta de área).', 'Lines that split areas (in the area plan).'),
    run: () => { if (!currentAreaPlan()) openOrCreateAreaPlan(); editor.setTool('roomsep'); },
  },
  tagArea: {
    label: t('Etiquetar área', 'Tag Area'), icon: 'tag',
    hint: t('Etiqueta todas as áreas sem etiqueta na planta de área.', 'Tags every untagged area in the area plan.'),
    run: () => {
      const id = currentAreaPlan() ?? openOrCreateAreaPlan();
      const n = addMissingTagsAction(editor.store, id);
      say(n > 0 ? `${n} area tag${n === 1 ? '' : 's'} added.` : 'Every area already has a tag.');
    },
  },
};

/** The roadmap icons were drawn for these exact Revit button names: use them where there is one. */
export const EXTRA_ACTIONS: Record<ExtraActionId, ActionDef> = Object.fromEntries(
  Object.entries(RAW_EXTRA).map(([k, d]) => [k, { ...d, icon: ICONE_ROTEIRO_POR_ROTULO[typeof d.label === 'string' ? d.label : d.label.en] ?? d.icon }]),
) as Record<ExtraActionId, ActionDef>;
