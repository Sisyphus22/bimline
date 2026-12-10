import { FAMILIA_FORMATO, FAMILIA_VERSAO, type Familia, type Parametro } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, derivado, FITA, FUNDO_ESP } from './dormitorioApoio.ts';

/*
 * Criado-mudo: carcaça pequena sobre quatro pés, com uma gaveta aninhada embaixo, prateleira e nicho aberto em cima, e tampo.
 * Medidas em mm; o pé de 40 × 40 e as folgas são PROPOSTAS do Bimline (ADR 0049 R5).
 */

const ALTURA_GAVETA = 150;
const LADO_PE = 40;

const PARAMETROS: Parametro[] = [
  comprimento('L', 'Width', 500, 300, 900, 10),
  comprimento('A', 'Height', 500, 350, 900, 10),
  comprimento('P', 'Depth', 400, 250, 700, 10),
  comprimento('peAltura', 'Leg height', 80, 60, 120, 10, 'tipo'),
  chapaCorpo('mdf18'),
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('tampoEsp', 'Top thickness', '25'),
  derivado('zBase', 'Top of legs', 'peAltura'),
  derivado('hCorpo', 'Carcass height', 'A - tampoEsp'),
  derivado('zInt', 'Base top', 'zBase + esp'),
  derivado('altGav', 'Drawer front height', `${ALTURA_GAVETA}`),
  derivado('zGav', 'Drawer height', `zInt + 4`),
  derivado('zPrat', 'Shelf height', 'zGav + altGav + 4'),
  derivado('fundoEsp', 'Back thickness', `${FUNDO_ESP}`),
];

const pe = (id: string, nome: string, x: string, y: string): Familia['pecas'][number] => ({
  id,
  nome,
  papel: 'bloco',
  eixo: 'z',
  origem: [x, y, '0'],
  tamanho: [`${LADO_PE}`, `${LADO_PE}`],
  espessura: 'peAltura',
  material: 'corpo',
  veio: 'a',
});

export const FAMILIA_CRIADO_MUDO: Familia = {
  formato: FAMILIA_FORMATO,
  versao: FAMILIA_VERSAO,
  id: 'fam_criado_mudo',
  nome: 'Bedside table',
  categoria: 'mobiliario',
  descricao: 'Small bedside table on legs, with a drawer, a shelf, an open niche and a top.',
  unidade: 'mm',
  hospedagem: 'nivel',
  origem: 'canto',
  parametros: PARAMETROS,
  planos: [
    { id: 'pEsq', nome: 'Left', eixo: 'x', posicao: '0' },
    { id: 'pDir', nome: 'Right', eixo: 'x', posicao: 'L' },
    { id: 'pFrente', nome: 'Front', eixo: 'y', posicao: '0' },
  ],
  pecas: [
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zBase'], tamanho: ['P', 'hCorpo - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zBase'], tamanho: ['P', 'hCorpo - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['esp', '0', 'zBase'], tamanho: ['L - 2 * esp', 'P - fundoEsp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'P - fundoEsp', 'zInt'], tamanho: ['L - 2 * esp', 'hCorpo - zInt'], espessura: 'fundoEsp', material: 'mat_fundo', veio: 'livre' },
    { id: 'prateleira', nome: 'Niche shelf', papel: 'prateleira', eixo: 'z', origem: ['esp', '0', 'zPrat'], tamanho: ['L - 2 * esp', 'P - fundoEsp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'tampo', nome: 'Top', papel: 'tampo', eixo: 'z', origem: ['0', '-10', 'hCorpo'], tamanho: ['L', 'P + 10'], espessura: 'tampoEsp', material: 'mat_tampo', fita: { n: FITA }, veio: 'a' },
    pe('pe1', 'Front left leg', '0', '0'),
    pe('pe2', 'Front right leg', `L - ${LADO_PE}`, '0'),
    pe('pe3', 'Back left leg', '0', `P - ${LADO_PE}`),
    pe('pe4', 'Back right leg', `L - ${LADO_PE}`, `P - ${LADO_PE}`),
  ],
  aninhados: [
    {
      id: 'gaveta',
      nome: 'Drawer',
      familiaId: 'fam_gaveta',
      valores: {
        L: 'L - 2 * esp',
        A: 'altGav',
        P: 'P - 10',
      },
      origem: ['esp', '0', 'zGav'],
    },
  ],
  ferragens: [
    { id: 'corredica', nome: 'Telescopic runner', quantidade: '1' },
    { id: 'puxador', nome: 'Handle', quantidade: '1' },
    { id: 'pe', nome: 'Adjustable foot', quantidade: '4' },
  ],
  conectores: conectoresDe('movel'),
  tipos: [
    { id: 'cm450', nome: 'Bedside table 45 cm', valores: { L: 450, A: 450, P: 380 } },
    { id: 'cm500', nome: 'Bedside table 50 cm', valores: { L: 500, A: 500, P: 400 } },
    { id: 'cm600', nome: 'Bedside table 60 cm', valores: { L: 600, A: 600, P: 450 } },
  ],
  tipoPadrao: 'cm500',
};
