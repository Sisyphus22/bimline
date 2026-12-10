import type { Peca } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, criarFamilia, derivado } from './salaAreasComum.ts';

/*
 * Escrivaninha: tampo de 25 mm sobre dois painéis laterais, com uma prateleira de apoio entre eles. Medidas em mm.
 */

const ESP_TAMPO = '25';
const Z_PRATELEIRA = '200';

const PARAMETROS = [
  comprimento('L', 'Width', 1200, 600, 2400),
  comprimento('A', 'Height', 740, 600, 1100),
  comprimento('P', 'Depth', 600, 350, 950),
  chapaCorpo(),
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('hTampo', 'Panel height (up to the top)', `A - ${ESP_TAMPO}`),
];

const PECAS: Peca[] = [
  { id: 'latE', nome: 'Left panel', papel: 'lateral', eixo: 'x', origem: ['0', '0', '0'], tamanho: ['P', 'hTampo'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'latD', nome: 'Right panel', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', '0'], tamanho: ['P', 'hTampo'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'prat', nome: 'Support shelf', papel: 'prateleira', eixo: 'z', origem: ['esp', '0', Z_PRATELEIRA], tamanho: ['L - 2 * esp', 'P'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'tampo', nome: 'Top', papel: 'tampo', eixo: 'z', origem: ['0', '0', 'hTampo'], tamanho: ['L', 'P'], espessura: ESP_TAMPO, material: 'mat_tampo', fita: { n: 'fita_pvc' } },
];

export const FAMILIA_ESCRIVANINHA = criarFamilia({
  id: 'fam_escrivaninha',
  nome: 'Writing desk',
  descricao: 'Writing desk with a 25 mm top on two side panels and a support shelf.',
  parametros: PARAMETROS,
  planos: [],
  pecas: PECAS,
  aninhados: [],
  ferragens: [
    { id: 'minifix', nome: 'Parafuso minifix', quantidade: '8' },
    { id: 'cavilha', nome: 'Dowel', quantidade: '8' },
  ],
  conectores: conectoresDe('movel'),
  tipos: [
    { id: 'esc1000', nome: 'Writing desk 1000', valores: { L: 1000 } },
    { id: 'esc1200', nome: 'Writing desk 1200', valores: { L: 1200 } },
    { id: 'esc1500', nome: 'Writing desk 1500', valores: { L: 1500 } },
  ],
  tipoPadrao: 'esc1200',
});
