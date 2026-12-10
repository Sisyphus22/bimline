import { act, bi, panel, stack, t, tool, type RibbonTab } from './model.ts';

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
      bi('truss'),
      bi('brace'),
      bi('beamSystem'),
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
        bi('areaRebar', 'small'),
        bi('pathRebar', 'small'),
        act('rebar', 'small', t('Cobrimento', 'Cover')),
      ),
    ),
    panel(
      'est-modelo',
      t('Modelo', 'Model'),
      tool('component', 'large', { label: t('Componente', 'Component'), icon: 'component' }),
      stack(
        tool('text', 'small', { label: t('Texto do modelo', 'Model Text') }),
        bi('modelLine', 'small'),
        act('groupComponents', 'small', t('Grupo de modelos', 'Model Group')),
      ),
    ),
    panel(
      'est-abertura',
      t('Abertura', 'Opening'),
      bi('shaft'),
      stack(
        bi('verticalOpening', 'small', t('Por face', 'By Face')),
        act('wallOpening', 'small'),
        bi('verticalOpening', 'small', t('Vertical', 'Vertical')),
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
