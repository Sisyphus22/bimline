import type { Peca } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, criarFamilia, derivado, inteiro } from './salaAreasComum.ts';

/*
 * Estante aberta: laterais, base, topo, fundo encaixado e prateleiras distribuídas igualmente. O fundo fica entre as
 * laterais, e as prateleiras param nele. Medidas em mm.
 */

const PARAMETROS = [
  comprimento('L', 'Width', 800, 250, 2400),
  comprimento('A', 'Height', 1800, 300, 2700),
  comprimento('P', 'Depth', 300, 200, 750),
  chapaCorpo(),
  inteiro('nPrat', 'Shelves', 3, 1, 8),
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('vInt', 'Inner vertical opening', 'A - 2 * esp'),
];

const PECAS: Peca[] = [
  { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['0', '0', '0'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'esp'], tamanho: ['P', 'vInt'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'esp'], tamanho: ['P', 'vInt'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'topo', nome: 'Top', papel: 'topo', eixo: 'z', origem: ['0', '0', 'A - esp'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' } },
  { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'P - 6', 'esp'], tamanho: ['L - 2 * esp', 'vInt'], espessura: '6', material: 'mat_fundo' },
  {
    id: 'prat', nome: 'Shelf', papel: 'prateleira', eixo: 'z', repetir: 'nPrat',
    origem: ['esp', '0', 'esp + i * (vInt - esp * nPrat) / (nPrat + 1) + (i - 1) * esp'],
    tamanho: ['L - 2 * esp', 'P - 6'], espessura: 'esp', material: 'corpo', fita: { n: 'fita_pvc' },
  },
];

export const FAMILIA_ESTANTE = criarFamilia({
  id: 'fam_estante',
  nome: 'Bookcase',
  descricao: 'Open bookcase with sides, base, top, back and evenly spaced adjustable shelves.',
  parametros: PARAMETROS,
  planos: [],
  pecas: PECAS,
  aninhados: [],
  ferragens: [
    { id: 'pino', nome: 'Shelf pin', quantidade: '4 * nPrat' },
    { id: 'cavilha', nome: 'Dowel', quantidade: '8' },
  ],
  conectores: conectoresDe('torre'),
  tipos: [
    { id: 'estante_600', nome: 'Bookcase 600', valores: { L: 600, A: 1200 } },
    { id: 'estante_800', nome: 'Bookcase 800', valores: { L: 800, A: 1800 } },
    { id: 'estante_1000', nome: 'Bookcase 1000', valores: { L: 1000, A: 2000 } },
  ],
  tipoPadrao: 'estante_800',
});
