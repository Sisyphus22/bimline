/**
 * Bimline: ribbon actions added to turn greyed-out Revit buttons into working ones. Kept apart from `actions.ts` (which
 * is already long); `ACTIONS` spreads this table.
 */
import { newId, type Command, type Generic, type OpeningType } from '@hestia/model';
import { createAreaPlanAction, openAreaPlan, addMissingTagsAction } from '../../editor/areaPlanActions.ts';
import { editor } from '../../editor/controller.ts';
import { pedirAlerta } from '../../editor/alertaPrompt.ts';
import { useUi } from '../../editor/state.ts';
import { equivalentDiameter, routeOf, runGenerics } from '../../builtin/build.ts';
import { BUILTINS } from '../../builtin/catalog.ts';
import { levelElevation } from '@hestia/model';
import type { ActionDef } from './actions.ts';
import { t } from './model.ts';

export const EXTRA_ACTION_IDS = ['wallOpening', 'convertFlexDuct', 'areaPlan', 'areaBoundary', 'tagArea'] as const;
export type ExtraActionId = (typeof EXTRA_ACTION_IDS)[number];

const say = (s: string): void => useUi.setState({ status: s });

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

export const EXTRA_ACTIONS: Record<ExtraActionId, ActionDef> = {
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
