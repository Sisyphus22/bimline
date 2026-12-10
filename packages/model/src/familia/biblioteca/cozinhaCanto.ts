import type { Familia, Tipo } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, derivado, familia, FITA } from './cozinhaComum.ts';

/*
 * Canto em L (ficha E7-cozinha): duas alas de `fam_armario_baixo` sem tampo, uma girada 90°, cobertas por um tampo em L.
 * A ala 2 fica atrás da ala 1, encostada na face de fundo; o tampo é uma peça única com contorno poligonal. Medidas em mm.
 */

const VALORES_ALA = (largura: string): Record<string, string> => ({
  L: largura,
  A: 'A',
  P: 'P',
  tampo: '"sem"',
  corpo: 'corpo',
  nPrat: '0',
  nPortas: '2',
});

const TIPOS_CANTO: Tipo[] = [
  { id: 'L60', nome: 'L corner 600', valores: { L: 1200, ala1: 600, ala2: 600 } },
  { id: 'L90', nome: 'L corner 900', valores: { L: 1800, ala1: 900, ala2: 900 } },
  { id: 'L120', nome: 'L corner 1200', valores: { L: 2400, ala1: 1200, ala2: 1200 } },
];

/** Canto de cozinha em L com duas alas e tampo único poligonal. */
export const FAMILIA_CANTO_L: Familia = familia({
  id: 'fam_canto_l',
  nome: 'L corner',
  descricao: 'L-shaped kitchen corner with two base cabinet wings without tops and a single L-shaped top.',
  parametros: [
    comprimento('L', 'Total width', 1800, 600, 2400, 10),
    comprimento('A', 'Height', 720, 600, 900, 10),
    comprimento('P', 'Wing depth', 560, 300, 700, 10),
    comprimento('ala1', 'Front wing length', 900, 300, 1200, 10),
    comprimento('ala2', 'Side wing length', 900, 300, 1200, 10),
    chapaCorpo(),
    derivado('c1', 'Effective front wing length', 'min(ala1, L)'),
    derivado('xRet', 'Side wing width at the top', 'P + 18 + (c1 > P + 18 ? 0 : 1)'),
    derivado('yBack', 'Total corner depth', 'P + ala2'),
  ],
  pecas: [
    {
      id: 'tampo',
      nome: 'L-shaped top',
      papel: 'tampo',
      eixo: 'z',
      origem: ['0', '-20', 'A'],
      tamanho: ['max(c1, xRet)', 'yBack + 20'],
      espessura: '25',
      material: 'mat_tampo',
      fita: { n: FITA },
      veio: 'a',
      contorno: {
        tipo: 'poligono',
        pontos: [
          ['0', '0'],
          ['c1', '0'],
          ['c1', 'P + 20'],
          ['xRet', 'P + 20'],
          ['xRet', 'yBack + 20'],
          ['0', 'yBack + 20'],
        ],
      },
    },
  ],
  aninhados: [
    {
      id: 'ala1',
      nome: 'Front wing',
      familiaId: 'fam_armario_baixo',
      valores: VALORES_ALA('c1'),
      origem: ['0', '0', '0'],
    },
    {
      id: 'ala2',
      nome: 'Side wing',
      familiaId: 'fam_armario_baixo',
      valores: VALORES_ALA('ala2'),
      origem: ['P', 'P', '0'],
      rotacao: '90',
    },
  ],
  ferragens: [
    { id: 'dobradica', nome: 'Hinge', quantidade: '8' },
    { id: 'puxador', nome: 'Handle', quantidade: '4' },
  ],
  conectores: conectoresDe('base'),
  tipos: TIPOS_CANTO,
  tipoPadrao: 'L90',
});
