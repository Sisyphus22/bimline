import type { Peca } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, criarFamilia, derivado } from './salaAreasComum.ts';

/*
 * Rack baixo: base sobre quatro pés, laterais, dois divisórios formando três nichos abertos, portas nos nichos laterais e
 * tampo. Profundidade inteira (sem fundo). Medidas em mm.
 */

const ALTURA_PE = '60';
const SECAO_PE = '50';
const ESP_TAMPO = '25';

const PARAMETROS = [
  comprimento('L', 'Width', 1800, 800, 3000),
  comprimento('A', 'Height', 500, 300, 1000),
  comprimento('P', 'Depth', 400, 250, 750),
  chapaCorpo(),
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('zBase', 'Base top height', `${ALTURA_PE} + esp`),
  derivado('hCorpo', 'Body height (without top)', `A - ${ESP_TAMPO}`),
  derivado('hNicho', 'Niche height', 'hCorpo - zBase'),
  derivado('vInt', 'Inner space between sides', 'L - 2 * esp'),
  derivado('vNicho', 'Width of each niche', '(vInt - 2 * esp) / 3'),
];

const PECAS: Peca[] = [
  {
    id: 'pe', nome: 'Foot', papel: 'bloco', eixo: 'z', repetir: '4',
    origem: [`i <= 2 ? 0 : L - ${SECAO_PE}`, `(i == 1 || i == 3) ? 0 : P - ${SECAO_PE}`, '0'],
    tamanho: [SECAO_PE, SECAO_PE], espessura: ALTURA_PE, material: 'corpo',
  },
  { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['0', '0', ALTURA_PE], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zBase'], tamanho: ['P', 'hNicho'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zBase'], tamanho: ['P', 'hNicho'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'div1', nome: 'Divider 1', papel: 'divisoria', eixo: 'x', origem: ['esp + vNicho', '0', 'zBase'], tamanho: ['P', 'hNicho'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'div2', nome: 'Divider 2', papel: 'divisoria', eixo: 'x', origem: ['2 * esp + 2 * vNicho', '0', 'zBase'], tamanho: ['P', 'hNicho'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'portaE', nome: 'Left door', papel: 'porta', eixo: 'y', origem: ['esp', '-18', 'zBase'], tamanho: ['vNicho', 'hNicho'], espessura: '18', material: 'mat_porta', fita: { n: 'fita_pvc', s: 'fita_pvc', l: 'fita_pvc', o: 'fita_pvc' } },
  { id: 'puxadorE', nome: 'Left handle', papel: 'generica', eixo: 'y', origem: ['esp + vNicho - 24', '-28', 'zBase + hNicho - 14 - min(120, max(30, hNicho - 30))'], tamanho: ['10', 'min(120, max(30, hNicho - 30))'], espessura: '10', material: 'mat_metal' },
  { id: 'portaD', nome: 'Right door', papel: 'porta', eixo: 'y', origem: ['L - esp - vNicho', '-18', 'zBase'], tamanho: ['vNicho', 'hNicho'], espessura: '18', material: 'mat_porta', fita: { n: 'fita_pvc', s: 'fita_pvc', l: 'fita_pvc', o: 'fita_pvc' } },
  { id: 'puxadorD', nome: 'Right handle', papel: 'generica', eixo: 'y', origem: ['L - esp - vNicho + 14', '-28', 'zBase + hNicho - 14 - min(120, max(30, hNicho - 30))'], tamanho: ['10', 'min(120, max(30, hNicho - 30))'], espessura: '10', material: 'mat_metal' },
  { id: 'tampo', nome: 'Top', papel: 'tampo', eixo: 'z', origem: ['0', '0', 'hCorpo'], tamanho: ['L', 'P'], espessura: ESP_TAMPO, material: 'mat_tampo', fita: { n: 'fita_pvc' } },
];

export const FAMILIA_RACK = criarFamilia({
  id: 'fam_rack',
  nome: 'Rack',
  descricao: 'Low TV unit with three open niches, doors on the side niches, a top and block feet.',
  parametros: PARAMETROS,
  planos: [],
  pecas: PECAS,
  aninhados: [],
  ferragens: [
    { id: 'dobradica', nome: 'Hinge', quantidade: '(hNicho <= 900 ? 2 : hNicho <= 1600 ? 3 : hNicho <= 2200 ? 4 : 5) * 2' },
    { id: 'puxador', nome: 'Handle', quantidade: '2' },
    { id: 'pe', nome: 'Adjustable foot', quantidade: '4' },
  ],
  conectores: conectoresDe('movel'),
  tipos: [
    { id: 'rack140', nome: 'Rack 1400', valores: { L: 1400 } },
    { id: 'rack180', nome: 'Rack 1800', valores: { L: 1800 } },
    { id: 'rack200', nome: 'Rack 2000', valores: { L: 2000 } },
  ],
  tipoPadrao: 'rack180',
});
