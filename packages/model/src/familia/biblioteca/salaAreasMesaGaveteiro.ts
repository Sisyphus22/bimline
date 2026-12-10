import type { Peca } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, criarFamilia, derivado } from './salaAreasComum.ts';

/*
 * Mesa com gaveteiro: tampo de 25 mm sobre um painel lateral (lado direito) e um gaveteiro de três gavetas aninhadas
 * (`fam_gaveta`) no lado esquerdo. As frentes das gavetas ficam à frente do corpo, alinhadas com a frente da mesa.
 * Medidas em mm.
 */

const ESP_TAMPO = '25';

const PARAMETROS = [
  comprimento('L', 'Width', 1400, 700, 2400),
  comprimento('A', 'Height', 740, 550, 1100),
  comprimento('P', 'Depth', 650, 350, 950),
  chapaCorpo(),
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('hGav', 'Height to the underside of the top', `A - ${ESP_TAMPO}`),
  derivado('gavL', 'Pedestal width', '450'),
  derivado('gavP', 'Pedestal depth', 'P - 20'),
  derivado('gavIntL', 'Pedestal inner width', 'gavL - 2 * esp'),
  derivado('gavHInt', 'Pedestal inner height', 'hGav - 2 * esp'),
  derivado('gavGap', 'Gap between drawer fronts', '2'),
  derivado('gavA', 'Drawer front height', '(gavHInt - 2 * gavGap) / 3'),
  derivado('gavProf', 'Drawer box depth', 'clamp(P - 40, 250, 600)'),
];

const PECAS: Peca[] = [
  { id: 'painelD', nome: 'Right side panel', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', '0'], tamanho: ['P', 'hGav'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'tampo', nome: 'Top', papel: 'tampo', eixo: 'z', origem: ['0', '0', 'hGav'], tamanho: ['L', 'P'], espessura: ESP_TAMPO, material: 'mat_tampo', fita: { n: 'fita_pvc' } },
  { id: 'baseGav', nome: 'Pedestal base', papel: 'base', eixo: 'z', origem: ['0', '0', '0'], tamanho: ['gavL', 'gavP'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'topoGav', nome: 'Pedestal top', papel: 'topo', eixo: 'z', origem: ['0', '0', 'hGav - esp'], tamanho: ['gavL', 'gavP'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'latEGav', nome: 'Pedestal left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'esp'], tamanho: ['gavP', 'gavHInt'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'latDGav', nome: 'Pedestal right side', papel: 'lateral', eixo: 'x', origem: ['gavL - esp', '0', 'esp'], tamanho: ['gavP', 'gavHInt'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'fundoGav', nome: 'Pedestal back', papel: 'fundo', eixo: 'y', origem: ['esp', 'gavP - 6', 'esp'], tamanho: ['gavIntL', 'gavHInt'], espessura: '6', material: 'mat_fundo' },
];

export const FAMILIA_MESA_GAVETEIRO = criarFamilia({
  id: 'fam_mesa_gaveteiro',
  nome: 'Desk with pedestal',
  descricao: 'Work desk with a 25 mm top, a side support panel and a three-drawer pedestal with nested drawers.',
  parametros: PARAMETROS,
  planos: [],
  pecas: PECAS,
  aninhados: [
    {
      id: 'gavetas',
      nome: 'Drawer',
      familiaId: 'fam_gaveta',
      repetir: '3',
      valores: { L: 'gavIntL', A: 'gavA', P: 'gavProf' },
      origem: ['esp', '0', 'esp + (i - 1) * (gavA + gavGap)'],
      rotacao: '0',
    },
  ],
  ferragens: [
    { id: 'corredica', nome: 'Telescopic runner', quantidade: '3' },
    { id: 'puxador', nome: 'Handle', quantidade: '3' },
    { id: 'minifix', nome: 'Parafuso minifix', quantidade: '8' },
  ],
  conectores: conectoresDe('movel'),
  tipos: [
    { id: 'mesa1200', nome: 'Desk 1200', valores: { L: 1200 } },
    { id: 'mesa1400', nome: 'Desk 1400', valores: { L: 1400 } },
    { id: 'mesa1600', nome: 'Desk 1600', valores: { L: 1600 } },
  ],
  tipoPadrao: 'mesa1400',
});
