import type { Peca } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, criarFamilia, derivado } from './salaAreasComum.ts';

/*
 * Armário alto de lavanderia: base sobre rodapé recuado, laterais, topo, fundo, duas portas e três prateleiras reguláveis.
 * Medidas em mm.
 */

const N_PRATELEIRAS = '3';

const PARAMETROS = [
  comprimento('L', 'Width', 800, 350, 2400),
  comprimento('A', 'Height', 1800, 600, 2700),
  comprimento('P', 'Depth', 400, 250, 850),
  comprimento('rodape', 'Kickboard height', 100, 0, 150, 10, 'tipo'),
  chapaCorpo(),
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('nPrat', 'Shelves', N_PRATELEIRAS),
  derivado('zBase', 'Base top height', 'rodape + esp'),
  derivado('vInt', 'Inner vertical opening', 'A - esp - zBase'),
  derivado('hPorta', 'Door height', 'vInt - 4'),
];

const PECAS: Peca[] = [
  { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['0', '0', 'rodape'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zBase'], tamanho: ['P', 'vInt'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zBase'], tamanho: ['P', 'vInt'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'topo', nome: 'Top', papel: 'topo', eixo: 'z', origem: ['0', '0', 'A - esp'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'P - 6', 'zBase'], tamanho: ['L - 2 * esp', 'vInt'], espessura: '6', material: 'mat_fundo' },
  {
    id: 'rodape', nome: 'Kickboard', papel: 'rodape', eixo: 'y', origem: ['esp', '50', '0'],
    tamanho: ['L - 2 * esp', 'rodape'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' }, quando: 'rodape > 0',
  },
  {
    id: 'porta', nome: 'Port', papel: 'porta', eixo: 'y', repetir: '2',
    origem: ['(i - 1) * (L / 2) + 2', '-18', 'zBase + 2'],
    tamanho: ['L / 2 - 4', 'hPorta'], espessura: '18', material: 'mat_porta',
    fita: { n: 'fita_pvc', s: 'fita_pvc', l: 'fita_pvc', o: 'fita_pvc' },
  },
  {
    id: 'puxador', nome: 'Profile handle', papel: 'generica', eixo: 'y', repetir: '2',
    origem: ['i == 1 ? L / 2 - 26 : L / 2 + 14', '-30', 'zBase + clamp(hPorta * 0.45, 200, 950)'],
    tamanho: ['12', 'min(240, max(60, hPorta - 100))'], espessura: '12', material: 'mat_metal',
  },
  {
    id: 'prat', nome: 'Shelf', papel: 'prateleira', eixo: 'z', repetir: 'nPrat',
    origem: ['esp', '0', 'zBase + i * (vInt - esp * nPrat) / (nPrat + 1) + (i - 1) * esp'],
    tamanho: ['L - 2 * esp', 'P - 6'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' },
  },
];

export const FAMILIA_ARMARIO_LAVANDERIA = criarFamilia({
  id: 'fam_armario_lavanderia',
  nome: 'Laundry cabinet',
  descricao: 'Tall laundry cabinet with two doors, three adjustable shelves and a recessed kickboard.',
  parametros: PARAMETROS,
  planos: [],
  pecas: PECAS,
  aninhados: [],
  ferragens: [
    { id: 'dobradica', nome: 'Hinge', quantidade: '(hPorta <= 900 ? 2 : hPorta <= 1600 ? 3 : hPorta <= 2200 ? 4 : 5) * 2' },
    { id: 'puxador', nome: 'Handle', quantidade: '2' },
    { id: 'pino', nome: 'Shelf pin', quantidade: '4 * nPrat' },
  ],
  conectores: conectoresDe('base'),
  tipos: [
    { id: 'lav60', nome: 'Laundry 60', valores: { L: 600 } },
    { id: 'lav80', nome: 'Laundry 80', valores: { L: 800 } },
  ],
  tipoPadrao: 'lav80',
});
