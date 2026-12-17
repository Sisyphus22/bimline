import { MASSA_NA_FAIXA } from './massaNaFaixa.ts';
import { act, bi, panel, soon, soonS, split, stack, t, tool, type RibbonTab } from './model.ts';
import { P_CLIPBOARD, P_CREATE, P_GEOMETRY, P_MEASURE, P_MODIFY, P_PROPS, P_SELECT, P_SELECTION_EXTRA, P_VIEW_MOD } from './panelsShared.ts';

/** Abas com ferramentas. Ordem e nomes dos painéis seguem o Revit 2024; o que ainda não existe é `soon` (esmaecido). */

export const TAB_ARQUITETURA: RibbonTab = {
  id: 'arquitetura',
  label: t('Arquitetura', 'Architecture'),
  panels: [
    P_SELECT,
    panel(
      'construir',
      t('Build', 'Build'),
      tool('wall'),
      stack(tool('attachroof', 'small'), tool('detachroof', 'small')),
      // Porta e janela na cortina ficam no menu das esquadrias, com ícone próprio de cortina (distinto da porta e da janela comuns).
      split(tool('door'), [tool('curtainDoor', 'small', { icon: 'curtain' })]),
      split(tool('window'), [act('slidingTopWindow', 'small'), tool('curtainWindow', 'small', { icon: 'curtain' }), tool('curtainGridLine', 'small', { icon: 'grid' })]),
      tool('component', 'large', { label: t('Componente', 'Component') }),
      act('componentLibrary', 'large', t('Biblioteca', 'Library')),
      stack(act('groupComponents', 'small', t('Agrupar', 'Group')), act('ungroupComponents', 'small', t('Desagrupar', 'Ungroup'))),
      act('familyEditor', 'large', t('Criador de componentes', 'Component Creator')),
      stack(act('componentBudget', 'small', t('Orçamento', 'Budget')), act('componentRun', 'small', t('Fila', 'Run'))),
      tool('column', 'large', { label: t('Pilar', 'Column') }),
      split(tool('roof', 'large', { label: t('Telhado', 'Roof'), icon: 'roof' }), [
        tool('roof', 'small', { label: t('Telhado por perímetro', 'Roof by Footprint') }),
        tool('roofextrusion', 'small'),
        soon(t('Telhado por face', 'Roof by Face'), 'roof', 'small'),
      ]),
      tool('ceiling'),
      split(tool('floor', 'large', { label: t('Piso', 'Floor') }), [
        tool('floor', 'small', { label: t('Piso: Arquitetônico', 'Floor: Architectural') }),
        tool('slab', 'small', { label: t('Piso: Estrutural (Laje)', 'Floor: Structural (Slab)') }),
        act('floorByFace', 'small'),
      ]),
      stack(soonS(t('Sistema de fachada cortina', 'Curtain System'), 'curtain'), tool('curtainGridLine', 'small', { label: t('Grade de fachada cortina', 'Curtain Grid') }), soonS(t('Mullion', 'Mullion'), 'curtain')),
    ),
    panel(
      'circulacao',
      t('Circulação', 'Circulation'),
      split(tool('railing', 'large', { label: t('Guarda-corpo', 'Railing') }), [act('railingForHost', 'small', t('Da escada ou rampa selecionada', 'From selected stair or ramp'))]),
      tool('ramp', 'large', { label: t('Rampa', 'Ramp') }),
      split(tool('stairrun', 'large', { label: t('Escada', 'Stair') }), [
        tool('stairrun', 'small', { label: t('Escada por lances', 'Stair by Run') }),
        tool('stair', 'small'),
      ]),
    ),
    panel('modelo', t('Modelo', 'Model'), stack(tool('text', 'small', { label: t('Texto do modelo', 'Model Text') }), bi('modelLine', 'small'), act('groupComponents', 'small', t('Grupo de modelo', 'Model Group')))),
    panel(
      'ambiente',
      t('Ambiente e área', 'Room & Area'),
      tool('room'),
      stack(tool('roomsep', 'small'), act('tagRoom', 'small', t('Etiquetar ambiente', 'Tag Room'))),
      act('areaPlan'),
      stack(act('areaBoundary', 'small'), act('tagArea', 'small')),
    ),
    panel('abertura', t('Abertura', 'Opening'), bi('verticalOpening', 'large', t('Por face', 'By Face')), bi('shaft'), act('wallOpening', 'large', t('Parede', 'Wall')), bi('verticalOpening', 'large', t('Vertical', 'Vertical')), soon(t('Água-furtada', 'Dormer'), 'opening')),
    panel('referencia', t('Referência', 'Datum'), tool('level', 'large', { label: t('Nível (LL)', 'Level (LL)'), icon: 'level' }), stack(act('levels', 'small', t('Gerenciar níveis', 'Manage Levels'))), tool('grid', 'large', { label: t('Grade', 'Grid'), icon: 'grid' })),
    panel('plano-trabalho', t('Plano de trabalho', 'Work Plane'), soon(t('Definir', 'Set'), 'soon'), stack(soonS(t('Exibir', 'Show'), 'eye'), soonS(t('Plano de referência', 'Ref Plane'), 'soon'), soonS(t('Visualizador', 'Viewer'), 'soon'))),
  ],
};

export const TAB_ANOTAR: RibbonTab = {
  id: 'anotar',
  label: t('Anotar', 'Annotate'),
  panels: [
    panel(
      'cota',
      t('Cota', 'Dimension'),
      tool('dimension', 'large', { label: t('Alinhada', 'Aligned') }),
      tool('angularDimension', 'large', { label: t('Angular', 'Angular') }),
      stack(tool('linearDimension', 'small', { label: t('Linear', 'Linear') }), tool('radialDimension', 'small', { label: t('Radial', 'Radial') }), tool('diameterDimension', 'small', { label: t('Diâmetro', 'Diameter') })),
      stack(tool('arcLengthDimension', 'small', { label: t('Comprimento de arco', 'Arc Length') }), tool('spotSlope', 'small', { label: t('Inclinação de ponto', 'Spot Slope'), icon: 'spotSlope' })),
      act('cotasAuto'),
      stack(act('dimensionFamilies', 'small', t('Famílias de cotas', 'Dimension Types')), tool('spotElevation', 'small', { label: t('Cota de elevação', 'Spot Elevation'), icon: 'spotElevation' }), tool('spotCoordinate', 'small', { label: t('Coordenada de ponto', 'Spot Coordinate'), icon: 'spotCoordinate' })),
    ),
    panel('detalhe', t('Detalhe', 'Detail'), tool('detailLine'), tool('filledRegion'), tool('component', 'large', { label: t('Componente de detalhe', 'Detail Component') }), tool('revisionCloud', 'large', { label: t('Nuvem de revisão', 'Revision Cloud'), icon: 'revisionCloud' }), stack(soonS(t('Grupo de detalhe', 'Detail Group'), 'layers'), soonS(t('Isolamento', 'Insulation'), 'soon'))),
    panel('texto', t('Texto', 'Text'), tool('text'), stack(soonS(t('Verificar ortografia', 'Spelling'), 'soon'), act('findReplace', 'small'))),
    panel('etiqueta', t('Etiqueta', 'Tag'), tool('tag', 'large', { label: t('Etiquetar por categoria', 'Tag by Category') }), act('tagAll'), act('wallTags'), stack(act('tagFamilies', 'small'), act('numberMarks', 'small')), soon(t('Anotações de viga', 'Beam Annotations'), 'soon'), tool('tag', 'large', { label: t('Multicategoria', 'Multi-Category') }), act('materialTag'), stack(act('tagArea', 'small', t('Etiqueta de área', 'Area Tag')), act('tagRoom', 'small', t('Etiquetar ambiente', 'Room Tag')), soonS(t('Etiqueta de espaço', 'Space Tag'), 'soon')), stack(soonS(t('Referência de vista', 'View Reference'), 'soon'), soonS(t('Número de degrau', 'Tread Number'), 'soon'), soonS(t('Multi-armadura', 'Multi-Rebar'), 'soon')), soon(t('Nota-chave', 'Keynote'), 'soon')),
    panel('preenchimento-cor', t('Preenchimento de cor', 'Color Fill'), soon(t('Legenda de dutos', 'Duct Legend'), 'soon'), soon(t('Legenda de tubos', 'Pipe Legend'), 'soon'), soon(t('Legenda de cores', 'Color Fill Legend'), 'soon')),
    panel('simbolo', t('Símbolo', 'Symbol'), soon(t('Símbolo', 'Symbol'), 'soon'), tool('northArrow', 'large', { label: t('Seta norte', 'North Arrow'), icon: 'northArrow' }), stack(soonS(t('Direção do vão', 'Span Direction'), 'soon'), soonS(t('Viga', 'Beam'), 'beam'), soonS(t('Área', 'Area'), 'soon')), stack(soonS(t('Caminho', 'Path'), 'soon'), soonS(t('Vergalhão', 'Rebar'), 'rebar'), soonS(t('Tela', 'Fabric'), 'soon')), stack(tool('defineNorth', 'small', { label: t('Definir norte', 'Define North'), icon: 'northArrow' }), soonS(t('Caminho da escada', 'Stair Path'), 'soon'))),
  ],
};

export const TAB_VISTA: RibbonTab = {
  id: 'vista',
  label: t('Vista', 'View'),
  panels: [
    panel(
      'graficos',
      t('Gráficos', 'Graphics'),
      soon(t('Modelos de vista', 'View Templates'), 'layers'),
      act('graphicsVisibility'),
      act('graphicsVisibility', 'large', t('Filtros', 'Filters')),
      stack(act('thinLines', 'small'), soonS(t('Mostrar linhas ocultas', 'Show Hidden Lines'), 'eye'), soonS(t('Remover linhas ocultas', 'Remove Hidden Lines'), 'hide')),
      soon(t('Perfil de corte', 'Cut Profile'), 'soon'),
      stack(act('grid', 'small'), act('underlay', 'small'), act('roofProjection', 'small')),
    ),
    panel('apresentacao', t('Apresentação', 'Presentation'), act('renderLive', 'large', t('Renderizar', 'Render')), act('renderGallery', 'large', t('Galeria de renderização', 'Render Gallery')), soon(t('Renderização na nuvem', 'Cloud Rendering'), 'render')),
    panel(
      'criar-vistas',
      t('Criar', 'Create'),
      act('view3d'),
      tool('section'),
      soon(t('Chamada', 'Callout'), 'soon'),
      split(act('genElevations', 'large'), [act('genElevations', 'small', t('Gerar 4 elevações', 'Generate 4 Elevations')), soon(t('Elevação (quadro)', 'Elevation (Frame)'), 'soon', 'small')]),
      act('planViews'),
      soon(t('Vista de desenho', 'Drafting View'), 'soon'),
      act('duplicateView'),
      soon(t('Legendas', 'Legends'), 'soon'),
      split(act('schedWalls', 'large', t('Tabelas', 'Schedules')), [
        act('schedWalls', 'small'), act('schedFloors', 'small'), act('schedSlabs', 'small'), act('schedCeilings', 'small'),
        act('schedRoofs', 'small'), act('schedStairs', 'small'), act('schedRooms', 'small'), act('schedOpenings', 'small'), MASSA_NA_FAIXA ? act('schedMass', 'small') : soonS(t('Massas por pavimento', 'Masses by Floor'), 'massSchedule'),
        act('schedColumns', 'small'), act('schedBeams', 'small'), act('schedFootings', 'small'),
      ]),
    ),
    panel(
      'prancha',
      t('Composição de pranchas', 'Sheet Composition'),
      act('newSheet'),
      act('addViewSheet'),
      split(act('publishSheets', 'large'), [act('publishSheets', 'small'), act('sheetsPerLevel', 'small', t('Prancha por nível', 'Sheet per Level'))]),
      stack(act('titleBlock', 'small'), act('revisions', 'small'), soonS(t('Grade guia', 'Guide Grid'), 'grid')),
      soon(t('Linhas de correspondência', 'Matchline'), 'soon'),
      stack(soonS(t('Referência de vista', 'View Reference'), 'soon'), act('addViewSheet', 'small', t('Viewports', 'Viewports'))),
    ),
    panel(
      'janelas',
      t('Janelas', 'Windows'),
      act('switchWindows'),
      act('closeHidden'),
      soon(t('Janelas em cascata', 'Cascade'), 'soon'),
      soon(t('Lado a lado', 'Tile'), 'soon'),
      soon(t('Vistas em abas', 'Tab Views'), 'soon'),
      split(act('browser', 'large', t('Interface do usuário', 'User Interface')), [act('properties', 'small'), act('browser', 'small'), act('propsSide', 'small'), act('browserSide', 'small'), act('resetDock', 'small'), act('shortcutsConfig', 'small'), act('shortcuts', 'small')]),
    ),
  ],
};

export const TAB_GERENCIAR: RibbonTab = {
  id: 'gerenciar',
  label: t('Gerenciar', 'Manage'),
  panels: [
    panel(
      'configuracoes',
      t('Configurações', 'Settings'),
      act('materials'),
      soon(t('Estilos de objeto', 'Object Styles'), 'soon'),
      stack(act('projectInfo', 'small'), soonS(t('Parâmetros do projeto', 'Project Parameters'), 'soon'), act('units', 'small')),
      stack(soonS(t('Parâmetros compartilhados', 'Shared Parameters'), 'soon'), soonS(t('Parâmetros globais', 'Global Parameters'), 'soon'), soonS(t('Snaps', 'Snaps'), 'soon')),
      stack(soonS(t('Transferir padrões', 'Transfer Standards'), 'soon'), act('purgeUnused', 'small'), act('numberMarks', 'small', t('Numeração', 'Numbering'))),
      stack(act('structuralEditType', 'small', t('Configurações estruturais', 'Structural Settings')), soonS(t('Configurações MEP', 'MEP Settings'), 'soon'), soonS(t('Modelos de tabela de painel', 'Panel Schedule Templates'), 'soon')),
      stack(act('lineWeights', 'small'), act('lineStyles', 'small'), act('penSets', 'small')),
    ),
    panel('gerenciar-projeto', t('Gerenciar projeto', 'Manage Project'), act('manageCad', 'large', t('Gerenciar CAD', 'Manage CAD')), act('localizacao', 'large'), act('manageCad', 'large', t('Gerenciar links', 'Manage Links')), act('manageImages'), soon(t('Vista inicial', 'Starting View'), 'eye')),
    panel('localizacao-proj', t('Localização do projeto', 'Project Location'), stack(act('localizacao', 'small', t('Coordenadas', 'Coordinates')), act('localizacao', 'small', t('Posição', 'Position')))),
    panel('opcoes-projeto', t('Opções de design', 'Design Options'), soon(t('Opções de design', 'Design Options'), 'designOptions'), stack(soonS(t('Adicionar ao conjunto', 'Add to Set'), 'soon'), soonS(t('Escolher para editar', 'Pick to Edit'), 'soon'))),
    panel('generativo', t('Design generativo', 'Generative Design'), soon(t('Criar estudo', 'Create Study'), 'soon'), soon(t('Explorar resultados', 'Explore Outcomes'), 'soon')),
    panel('fases', t('Fases', 'Phasing'), soon(t('Fases', 'Phases'), 'soon')),
    panel('selecao', t('Seleção', 'Selection'), stack(act('selSave', 'small'), act('selLoad', 'small'), act('selEdit', 'small'))),
    panel('consulta', t('Consulta', 'Inquiry'), stack(act('selectionIds', 'small'), act('selectById', 'small'), act('warnings', 'small'))),
    panel('macros', t('Macros', 'Macros'), stack(act('pluginManager', 'small', t('Gerenciador de suplementos', 'Add-Ins Manager')), act('externalTools', 'small', t('Gerenciador de macros', 'Macro Manager')), soonS(t('Segurança de macros', 'Macro Security'), 'soon'))),
    panel('programacao-visual', t('Programação visual', 'Visual Programming'), soon(t('Editor de scripts', 'Script Editor'), 'soon'), soon(t('Executor de scripts', 'Script Player'), 'soon')),
  ],
};

export const TAB_MODIFICAR: RibbonTab = {
  id: 'modificar',
  label: t('Modificar', 'Modify'),
  panels: [P_SELECT, P_PROPS, P_CLIPBOARD, P_GEOMETRY, P_MODIFY, P_VIEW_MOD, P_MEASURE, P_CREATE, P_SELECTION_EXTRA],
};

/**
 * Aba Inserir: por enquanto só o Importar CAD (DXF) funciona; o resto segue `soon` (o roteiro do Revit). O "Vincular CAD"
 * depende de um arquivo externo estável, que o projeto portátil do Bimline não tem — fica para depois.
 */
export const TAB_INSERIR: RibbonTab = {
  id: 'inserir',
  label: t('Inserir', 'Insert'),
  panels: [
    panel(
      'ins-vincular',
      t('Vincular', 'Link'),
      act('linkRevit', 'large'),
      act('linkIfc', 'large'),
      act('linkCad', 'large'),
      act('linkTopo', 'large'),
      soon(t('Nuvem de pontos', 'Point Cloud')),
      soon(t('Marcação DWF', 'DWF Markup'), 'sheet'),
      act('decal'),
      soon(t('Modelo de coordenação', 'Coordination Model'), 'link'),
      act('linkPdf'),
      act('linkImage'),
      soon(t('Propriedades estendidas', 'Extended Properties'), 'soon'),
    ),
    panel(
      'ins-importar',
      t('Importar', 'Import'),
      act('importCad', 'large', t('Importar CAD (DXF)', 'Import CAD')),
      act('manageCad', 'large', t('Gerenciar CAD', 'Manage CAD')),
      act('importTerreno', 'large', t('Importar levantamento', 'Import Survey')),
      soon(t('Importar gbXML', 'Import gbXML'), 'open'),
      act('importPdf'),
      act('importImage'),
    ),
    panel('ins-moveis', t('Móveis', 'Furniture'), act('importFurniture', 'large'), act('myBlocks', 'large'), tool('furniture', 'large', { label: t('Colocar móvel', 'Place furniture'), icon: 'component' })),
    panel(
      'ins-biblioteca',
      t('Carregar da biblioteca', 'Load from Library'),
      act('loadFamily'),
      act('componentLibrary', 'large', t('Carregar família online', 'Load Online Family')),
      act('myBlocks', 'large', t('Carregar como grupo', 'Load as Group')),
      soon(t('Inserir de arquivo', 'Insert from File'), 'open'),
    ),
  ],
};
