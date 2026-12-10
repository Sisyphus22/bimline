import { FAMILIA_FORMATO, FAMILIA_VERSAO, type Familia, type Parametro } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, derivado, FITA, FUNDO_ESP } from './dormitorioApoio.ts';

/*
 * Cômoda baixa: carcaça com laterais, base, fundo, rodapé, tampo e quatro gavetas aninhadas (fam_gaveta). As gavetas dividem
 * o vão interno em partes iguais, com folga entre as frentes. Medidas em mm; folgas PROPOSTAS pelo Bimline (ADR 0049 R5).
 */

const PARAMETROS: Parametro[] = [
  comprimento('L', 'Width', 1000, 400, 2400, 10),
  comprimento('A', 'Height', 900, 550, 1400, 10),
  comprimento('P', 'Depth', 480, 300, 850, 10),
  comprimento('rodape', 'Kickboard height', 80, 0, 120, 10, 'tipo'),
  chapaCorpo('mdf18'),
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('tampoEsp', 'Top thickness', '25'),
  derivado('zBase', 'Base top', 'rodape + esp'),
  derivado('hCorpo', 'Carcass height', 'A - tampoEsp'),
  derivado('vao', 'Drawer inner space', 'hCorpo - zBase'),
  derivado('folgaGav', 'Gap between drawers', '4'),
  derivado('altGav', 'Drawer front height', '(vao - 5 * folgaGav) / 4'),
  derivado('largGav', 'Drawer width', 'L - 2 * esp'),
  derivado('profGav', 'Drawer depth', 'P - 10'),
  derivado('fundoEsp', 'Back thickness', `${FUNDO_ESP}`),
];

export const FAMILIA_COMODA: Familia = {
  formato: FAMILIA_FORMATO,
  versao: FAMILIA_VERSAO,
  id: 'fam_comoda',
  nome: 'Chest of drawers',
  categoria: 'mobiliario',
  descricao: 'Low chest of drawers with carcass, top, kickboard and four nested drawers, for the bedroom.',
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
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'rodape'], tamanho: ['P', 'hCorpo - rodape'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'rodape'], tamanho: ['P', 'hCorpo - rodape'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['esp', '0', 'rodape'], tamanho: ['L - 2 * esp', 'P - fundoEsp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'P - fundoEsp', 'zBase'], tamanho: ['L - 2 * esp', 'hCorpo - zBase'], espessura: 'fundoEsp', material: 'mat_fundo', veio: 'livre' },
    { id: 'rodape', nome: 'Kickboard', papel: 'rodape', eixo: 'y', origem: ['esp', '20', '0'], tamanho: ['L - 2 * esp', 'rodape'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a', quando: 'rodape > 0' },
    { id: 'tampo', nome: 'Top', papel: 'tampo', eixo: 'z', origem: ['0', '-10', 'hCorpo'], tamanho: ['L', 'P + 10'], espessura: 'tampoEsp', material: 'mat_tampo', fita: { n: FITA }, veio: 'a' },
  ],
  aninhados: [
    {
      id: 'gavetas',
      nome: 'Drawer',
      familiaId: 'fam_gaveta',
      valores: {
        L: 'largGav',
        A: 'altGav',
        P: 'profGav',
      },
      origem: ['esp', '0', 'zBase + folgaGav + (i - 1) * (altGav + folgaGav)'],
      repetir: '4',
    },
  ],
  ferragens: [
    { id: 'corredica', nome: 'Telescopic runner', quantidade: '4' },
    { id: 'puxador', nome: 'Handle', quantidade: '4' },
    { id: 'pe', nome: 'Adjustable foot', quantidade: '4' },
  ],
  conectores: conectoresDe('movel'),
  tipos: [
    { id: 'c900', nome: 'Chest of drawers 0.90 m', valores: { L: 900 } },
    { id: 'c1000', nome: 'Chest of drawers 1.00 m', valores: { L: 1000 } },
    { id: 'c1200', nome: 'Chest of drawers 1.20 m', valores: { L: 1200 } },
  ],
  tipoPadrao: 'c1000',
};
