import { act, panel, soon, soonS, stack, t, tool, type RibbonTab } from './model.ts';

export const TAB_ESTRUTURA: RibbonTab = {
  id: 'estrutura',
  label: t('Estrutura', 'Structure'),
  panels: [
    panel(
      'est-estrutura',
      t('Estrutura', 'Structure'),
      tool('beam', 'large', { label: t('Viga', 'Beam'), icon: 'beam' }),
      act('structWall', 'large'),
      tool('column', 'large', { label: t('Pilar', 'Column'), icon: 'column' }),
      act('concSlab', 'large', t('Piso estrutural', 'Structural Floor')),
      soon(t('Treliça', 'Truss'), 'truss'),
      soon(t('Contraventamento', 'Brace'), 'brace'),
      soon(t('Sistema de vigas', 'Beam System'), 'beamsystem'),
    ),
    panel(
      'est-fundacao',
      t('Fundação', 'Foundation'),
      tool('footing', 'large', { label: t('Isolada', 'Isolated'), icon: 'footing' }),
      act('foundationWall', 'large', t('Parede', 'Wall')),
      act('concSlab', 'large', t('Laje', 'Slab')),
    ),
    panel(
      'est-conexao',
      t('Conexão', 'Connection'),
      act('steelConnection', 'large'),
    ),
    panel(
      'est-armadura',
      t('Armadura', 'Reinforcement'),
      act('rebar', 'large'),
      stack(
        soonS(t('Área', 'Area'), 'soon'),
        soonS(t('Caminho', 'Path'), 'soon'),
        soonS(t('Cobrimento', 'Cover'), 'soon'),
      ),
    ),
    panel(
      'est-modelo',
      t('Modelo', 'Model'),
      tool('component', 'large', { label: t('Componente', 'Component'), icon: 'component' }),
      stack(
        soonS(t('Texto do modelo', 'Model Text'), 'text'),
        soonS(t('Linha do modelo', 'Model Line'), 'detailLine'),
        soonS(t('Grupo de modelos', 'Model Group'), 'layers'),
      ),
    ),
    panel(
      'est-abertura',
      t('Abertura', 'Opening'),
      soon(t('Shaft', 'Shaft'), 'shaft'),
      stack(
        soonS(t('Por face', 'By Face'), 'opening'),
        soonS(t('Parede', 'Wall'), 'opening'),
        soonS(t('Vertical', 'Vertical'), 'opening'),
      ),
    ),
    panel(
      'est-referencia',
      t('Referência', 'Datum'),
      act('levelTool', 'large', t('Nível', 'Level')),
      tool('grid', 'large', { label: t('Eixo', 'Grid'), icon: 'grid' }),
    ),
  ],
};
