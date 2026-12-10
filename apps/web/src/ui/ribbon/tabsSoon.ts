import { ALTURA_PADRAO, LADOS_PADRAO, type ModoMassa, type ToolOptions } from '@hestia/tools';
import { useUi } from '../../editor/state.ts';
import { MASSA_NA_FAIXA } from './massaNaFaixa.ts';
import { act, panel, soon, soonS, split, stack, t, tool, type RibbonItem, type RibbonPanel, type RibbonTab, type RibbonTabId, type Txt } from './model.ts';

/**
 * Abas do Revit que o Bimline ainda não tem por inteiro. Existem para manter a sequência e o roteiro: o que ainda não
 * existe é `soon` (esmaecido, tooltip "ainda não disponível"); quando uma ferramenta nascer, troque o `soon` pela
 * ferramenta. Já têm botões reais: Massa e terreno (ferramenta Massa, os quatro modos, "Mostrar massa" e "Pisos da massa"), alguns
 * botões que reaproveitam ferramentas do Arquitetura (parede, laje, nível, grade...) e Suplementos (ferramentas
 * externas). Os nomes de painel destas abas são aproximados; confira com o Revit antes de implementar.
 */

const tab = (id: RibbonTabId, label: Txt, ...panels: RibbonPanel[]): RibbonTab => ({ id, label, panels });
const p = (id: string, title: Txt, ...names: Array<[Txt, string?]>): RibbonPanel =>
  panel(id, title, ...names.map(([n, icon]) => soon(n, icon)));

/**
 * Botão de modo da massa (ficha T1a, E11): liga a ferramenta `mass` já no modo, pelo mesmo `kind: 'option'` dos modos
 * do telhado. O patch grava SÓ o modo e preserva o perfil, a altura e os lados que o usuário escolheu na barra de
 * opções (ficha U1): `mass` é um getter, lido na hora do clique (o clique espalha o patch sobre as opções atuais),
 * e sem escolha anterior valem os padrões (círculo, 9 m, 6 lados).
 */
const modoMassa = (modo: ModoMassa, label: Txt, icon: string): RibbonItem => ({
  kind: 'option',
  label,
  icon,
  size: 'small',
  test: (o) => (o.mass?.modo ?? 'extrusao') === modo,
  patch: {
    get mass(): NonNullable<ToolOptions['mass']> {
      const atual = useUi.getState().options.mass;
      return { perfil: 'circulo', altura: ALTURA_PADRAO, lados: LADOS_PADRAO, ...atual, modo };
    },
  },
  restart: 'mass',
});

/** Base da aba Suplementos: o renderizador e demais processos externos continuam acessíveis por aqui. */
export const SUPLEMENTOS_TAB: RibbonTab = tab('suplementos', t('Suplementos', 'Add-Ins'), panel('sup-externas', t('Ferramentas externas', 'External Tools'), act('externalTools')));

export const TABS_SOON: RibbonTab[] = [
  tab('aco', t('Aço', 'Steel'),
    panel('aco-estrutura', t('Estrutura de aço', 'Steel Framing'), act('steelColumn', 'large'), act('steelBeam', 'large')),
    panel('aco-conexao', t('Conexão', 'Connection'), act('steelConnection', 'large'), act('steelConnectionAll', 'large')),
    p('aco-fabricacao', t('Elementos de fabricação', 'Fabrication Elements'), [t('Chapa', 'Plate')], [t('Parafusos', 'Bolts')], [t('Soldas', 'Welds')]),
    p('aco-modificadores', t('Modificadores', 'Modifiers'), [t('Corte de canto', 'Corner Cut')], [t('Entalhe oblíquo', 'Notch Skewed')], [t('Encurtar', 'Shorten')], [t('Corte por contorno', 'Contour Cut')]),
    p('aco-cortes', t('Cortes paramétricos', 'Parametric Cuts'), [t('Entalhe', 'Notch')], [t('Meia-esquadria', 'Miter')], [t('Cortar através', 'Cut Through')], [t('Cortar por', 'Cut By')]),
    panel('aco-plano', t('Plano de trabalho', 'Work Plane'), soon(t('Definir', 'Set'), 'soon'), stack(soonS(t('Exibir', 'Show'), 'eye'), soonS(t('Plano de referência', 'Ref Plane'), 'soon'), soonS(t('Visualizador', 'Viewer'), 'soon'))),
  ),
  tab('premoldado', t('Concreto', 'Concrete'),
    panel('con-estrutura', t('Concreto', 'Concrete'), act('concColumn', 'large'), act('concBeam', 'large'), act('concFooting', 'large'), act('concSlab', 'large')),
    panel('con-armadura', t('Armadura', 'Reinforcement'), act('rebar', 'large'), stack(soonS(t('Caminho', 'Path'), 'soon'), soonS(t('Deformado', 'Morphed'), 'soon'), soonS(t('Área', 'Area'), 'soon')), stack(soonS(t('Área de tela', 'Fabric Area'), 'soon'), soonS(t('Folha de tela', 'Fabric Sheet'), 'soon'), soonS(t('Cobrimento', 'Cover'), 'soon'))),
    p('con-config', t('Configurações', 'Settings'), [t('Configurações de cobrimento', 'Cover Settings')], [t('Configurações de armadura', 'Reinforcement Settings')]),
    p('con-detalhe', t('Detalhamento de pré-moldado', 'Precast Detailing'), [t('Dividir', 'Split')], [t('Peças de montagem', 'Mounting Parts')], [t('Armadura', 'Reinforcement')], [t('Tela personalizada', 'Custom Fabric Sheet')], [t('Desenhos de fábrica', 'Shop Drawings')], [t('Exportar CAM', 'CAM Export')]),
    p('con-pre-config', t('Configurações de pré-moldado', 'Precast Settings'), [t('Configuração', 'Configuration')], [t('Configuração CFS', 'CFS Config')]),
    panel('con-plano', t('Plano de trabalho', 'Work Plane'), soon(t('Definir', 'Set'), 'soon'), stack(soonS(t('Exibir', 'Show'), 'eye'), soonS(t('Plano de referência', 'Ref Plane'), 'soon'), soonS(t('Visualizador', 'Viewer'), 'soon'))),
  ),
  tab('sistemas', t('Sistemas', 'Systems'),
    panel('sis-hvac', t('HVAC', 'HVAC'), soon(t('Duto', 'Duct')), soon(t('Duto provisório', 'Duct Placeholder')), soon(t('Conexão de duto', 'Duct Fitting')), soon(t('Acessório de duto', 'Duct Accessory')), soon(t('Converter em flexível', 'Convert to Flex Duct')), soon(t('Duto flexível', 'Flex Duct')), soon(t('Terminal de ar', 'Air Terminal'))),
    p('sis-fabricacao', t('Fabricação', 'Fabrication'), [t('Peça de fabricação', 'Fabrication Part')], [t('Roteamento multiponto', 'Multi-Point Routing')]),
    p('sis-detalhe', t('Detalhamento MEP', 'MEP Detailing'), [t('Reforço de duto', 'Ductwork Stiffener')]),
    p('sis-pid', t('Colaboração P&ID', 'P&ID Collaboration'), [t('Modelador P&ID', 'P&ID Modeler')]),
    p('sis-mecanico', t('Mecânico', 'Mechanical'), [t('Equipamento mecânico', 'Mechanical Equipment')], [t('Dispositivo de controle', 'Mechanical Control Device')]),
    p('sis-hidraulica', t('Hidráulica e tubulação', 'Plumbing & Piping'), [t('Tubo', 'Pipe')], [t('Tubo provisório', 'Pipe Placeholder')], [t('Tubos paralelos', 'Parallel Pipes')], [t('Conexão de tubo', 'Pipe Fitting')], [t('Acessório de tubo', 'Pipe Accessory')], [t('Tubo flexível', 'Flex Pipe')], [t('Equipamento hidráulico', 'Plumbing Equipment')], [t('Aparelho sanitário', 'Plumbing Fixture')], [t('Sprinkler', 'Sprinkler')]),
    // Elétrico: a Luminária já funciona (coloca uma instância da categoria Iluminação pela Biblioteca); o resto segue o roteiro.
    panel('sis-eletrico', t('Elétrico', 'Electrical'), soon(t('Fio', 'Wire')), soon(t('Bandeja', 'Cable Tray')), soon(t('Eletroduto', 'Conduit')), soon(t('Eletrodutos paralelos', 'Parallel Conduits')), soon(t('Conexão de bandeja', 'Cable Tray Fitting')), soon(t('Conexão de eletroduto', 'Conduit Fitting')), soon(t('Equipamento elétrico', 'Electrical Equipment')), soon(t('Dispositivo', 'Device')), act('lightFixture', 'large', t('Luminária', 'Lighting Fixture'))),
    panel('sis-modelo', t('Modelo', 'Model'), tool('component', 'large', { label: t('Componente', 'Component') })),
    panel('sis-plano', t('Plano de trabalho', 'Work Plane'), soon(t('Definir', 'Set'), 'soon'), stack(soonS(t('Exibir', 'Show'), 'eye'), soonS(t('Plano de referência', 'Ref Plane'), 'soon'), soonS(t('Visualizador', 'Viewer'), 'soon'))),
  ),
  tab('analisar', t('Analisar', 'Analyze'),
    p('ana-analitico', t('Modelo analítico estrutural', 'Structural Analytical Model'), [t('Membro', 'Member')], [t('Painel', 'Panel')], [t('Vínculo', 'Link')], [t('Condições de contorno', 'Boundary Conditions')], [t('Cargas', 'Loads')], [t('Automação analítica', 'Analytical Automation')]),
    p('ana-espacos', t('Espaços', 'Spaces'), [t('Espaço', 'Space')], [t('Separador de espaço', 'Space Separator')], [t('Etiqueta de espaço', 'Space Tag')], [t('Nomear espaços', 'Space Naming')]),
    p('ana-zonas', t('Zonas', 'Zoning'), [t('Por croqui', 'By Sketch')], [t('Por espaço', 'By Space')]),
    panel('ana-relatorios', t('Relatórios e tabelas', 'Reports & Schedules'), soon(t('Cargas de aquecimento e resfriamento', 'Heating and Cooling Loads')), soon(t('Tabelas de painel', 'Panel Schedules')), act('schedWalls', 'large', t('Tabelas/Quantitativos', 'Schedule/Quantities')), soon(t('Relatório de perda em dutos', 'Duct Pressure Loss Report')), soon(t('Relatório de perda em tubos', 'Pipe Pressure Loss Report'))),
    p('ana-mep', t('Conexões MEP', 'MEP Connections'), [t('Verificar dutos', 'Check Duct Systems')], [t('Verificar tubos', 'Check Pipe Systems')], [t('Verificar circuitos', 'Check Circuits')], [t('Mostrar desconexões', 'Show Disconnects')]),
    p('ana-cor', t('Preenchimento de cor', 'Color Fill'), [t('Legenda de cores', 'Color Fill Legend')]),
    p('ana-energia', t('Otimização de energia', 'Energy Optimization'), [t('Configurações de energia', 'Energy Settings')], [t('Criar modelo de energia', 'Create Energy Model')]),
    p('ana-eletrica', t('Análise elétrica', 'Electrical Analysis'), [t('Análise elétrica', 'Electrical Analysis')]),
    p('ana-rotas', t('Análise de rotas', 'Route Analysis'), [t('Caminho de percurso', 'Path of Travel')], [t('Rede de rotas', 'Route Network')]),
    p('ana-estrutural', t('Análise estrutural', 'Structural Analysis'), [t('Explorador de resultados', 'Results Explorer')]),
  ),
  tab('massa', t('Massa e terreno', 'Massing & Site'),
    panel('mas-massa', t('Modelo de massa', 'Conceptual Mass'),
      ...(MASSA_NA_FAIXA
        ? [
            tool('mass', 'large', { label: t('Massa', 'Mass'), icon: 'mass' }),
            modoMassa('extrusao', t('Extrusão', 'Extrusion'), 'massExtrude'),
            modoMassa('mistura', t('Mistura', 'Blend'), 'massBlend'),
            modoMassa('loft', t('Loft', 'Loft'), 'massLoft'),
            modoMassa('bulbo', t('Bulbo', 'Bulb'), 'massBulb'),
            act('showMass'),
          ]
        : [
            soon(t('Massa', 'Mass'), 'mass'),
            soonS(t('Extrusão', 'Extrusion'), 'massExtrude'),
            soonS(t('Mistura', 'Blend'), 'massBlend'),
            soonS(t('Loft', 'Loft'), 'massLoft'),
            soonS(t('Bulbo', 'Bulb'), 'massBulb'),
            soon(t('Mostrar massa', 'Show Mass'), 'massShow'),
          ]),
      soon(t('Massa no local', 'In-Place Mass'), 'massInPlace'),
      soon(t('Colocar massa', 'Place Mass'), 'massPlace'),
    ),
    panel('mas-por-massa', t('Modelo por massa', 'Model by Face'), ...(MASSA_NA_FAIXA ? [act('pisosDaMassa'), act('paredesDaMassa')] : [soon(t('Pisos da massa', 'Floors from Mass'), 'massFloors'), soon(t('Paredes da massa', 'Walls from Mass'), 'massWalls')]), soon(t('Telhado por face', 'Roof by Face'), 'massRoofFace'), soon(t('Parede por face', 'Wall by Face'), 'massWallFace'), soon(t('Forro por face', 'Ceiling by Face'), 'massCeilFace'), soon(t('Piso por face', 'Floor by Face'), 'massFloorFace')),
    // Terreno, lote e análise (frente do terreno): Topografia e Editar terreno, Rótulo de curva e Cota de ponto já funcionam; o resto é das fichas T3, P3 a P5 e U2.
    panel('mas-terreno', t('Terreno', 'Site Modeling'),
      split(tool('terrain', 'large', { label: t('Topografia', 'Toposurface'), icon: 'terrTopo' }), [act('terrenoPontos', 'small'), act('terrenoCurvas', 'small'), act('importTerreno', 'small')], t('Topografia', 'Toposurface')),
      act('editTerreno'),
      // Região de terreno (ficha T3): UM ToolId (`terrainRegion`) com três predefinições; a "Região de terreno" do menu abre a ferramenta e o papel se escolhe na barra de opções.
      split(act('regiaoSubdivisao'), [tool('terrainRegion', 'small', { label: t('Região de terreno', 'Terrain Region'), icon: 'terrRegion' })], t('Subdivisão', 'Subregion')),
      split(act('regiaoPlataforma'), [act('regiaoPlataformaElemento')], t('Plataforma', 'Building Pad')),
      act('regiaoNivelada'),
      soon(t('Componente de terreno', 'Site Component'), 'terrSiteComp')),
    // Linhas de propriedade (ficha P3): a ferramenta `lot` (Desenhar) e o diálogo Por tabela…; Índices do lote (ficha P4) abre a tabela; Envelope legal (P5) segue `soon`.
    panel('mas-lote', t('Lote', 'Lot'), split(tool('lot', 'large', { label: t('Linhas de propriedade', 'Property Line'), icon: 'lotLines' }), [act('loteDesenhar', 'small'), act('lotePorTabela', 'small')], t('Linhas de propriedade', 'Property Line')), act('indicesLote'), soon(t('Envelope legal', 'Legal Envelope'), 'lotEnvelope')),
    panel('mas-analise', t('Análise do terreno', 'Site Analysis'),
      act('corteAterro'),
      act('mapaCorteAterro'),
      tool('terrainLabel', 'large', { label: t('Rótulo de curva', 'Contour Label'), icon: 'terrContourLabel' }),
      tool('terrainSpot', 'large', { label: t('Cota de ponto', 'Spot Elevation'), icon: 'terrSpot' })),
  ),
  tab('colaborar', t('Colaborar', 'Collaborate'),
    panel('col-comunicar', t('Comunicar', 'Communicate'),
      act('collabSession', 'large', t('Colaborar', 'Collaborate')),
      act('collabShare', 'large', t('Compartilhar link', 'Share Link')),
      act('collabJoin', 'large', t('Entrar na sessão', 'Join Session')),
      act('collabPeers', 'large', t('Participantes', 'Participants')),
    ),
    panel('col-sincronizar', t('Sincronizar', 'Synchronize'),
      act('collabSync', 'large', t('Sincronizar', 'Synchronize')),
      act('collabActivity', 'large', t('Histórico da sessão', 'Session History')),
    ),
    panel('col-gerenciar', t('Gerenciar colaboração', 'Manage Collaboration'),
      act('collabWorksets', 'large', t('Conjuntos de trabalho', 'Worksets')),
      soon(t('Opções de design', 'Design Options'), 'designOptions'),
    ),
    p('col-modelos', t('Gerenciar modelos', 'Manage Models'), [t('Mostrar histórico', 'Show History')], [t('Restaurar backup', 'Restore Backup')], [t('Configurações de publicação', 'Publish Settings')], [t('Gerenciar cenários', 'Manage Scenarios')]),
    p('col-coordenar', t('Coordenar', 'Coordinate'), [t('Copiar/monitorar', 'Copy/Monitor')], [t('Revisão de coordenação', 'Coordination Review')], [t('Configurações de coordenação', 'Coordination Settings')], [t('Reconciliar hospedagem', 'Reconcile Hosting')], [t('Verificar interferências', 'Interference Check')], [t('Mudanças do modelo de coordenação', 'Coordination Model Changes')], [t('Questões', 'Issues')]),
    p('col-compartilhar', t('Compartilhar', 'Share'), [t('Vistas compartilhadas', 'Shared Views')]),
  ),
  // Aba Suplementos: parte FIXA (gerenciador de plugins de integração, docs/plugins) + painéis contribuídos por manifestos
  // (ADR 0057). Os painéis dos suplementos ativos entram em tempo de execução via `withPluginPanels` (`pluginRibbon.ts`);
  // sem nenhum suplemento ativa, a aba é só "Ferramentas externas", como antes.
  SUPLEMENTOS_TAB,
];
