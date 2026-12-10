import { FAMILIA_FORMATO, FAMILIA_VERSAO, type Familia, type Parametro } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, derivado, FITA } from './dormitorioApoio.ts';

/*
 * Painel de TV: painel traseiro com base, topo, laterais, duas divisórias e prateleiras formando três nichos. A largura acompanha
 * o painel da TV e os tipos mudam a largura total. Medidas em mm; divisão em três partes iguais PROPOSTA pelo Bimline (ADR 0049 R5).
 */

const PARAMETROS: Parametro[] = [
  comprimento('L', 'Panel width', 1800, 800, 3200, 10),
  comprimento('A', 'Height', 1200, 600, 2700, 10),
  comprimento('P', 'Depth', 300, 200, 600, 10),
  chapaCorpo('mdf18'),
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('zInt', 'Base top', 'esp'),
  derivado('zTop', 'Top base', 'A - esp'),
  derivado('colW', 'Width of each niche', '(L - 4 * esp) / 3'),
  derivado('zPrat1', 'Low shelf', 'zInt + (zTop - zInt) / 3'),
  derivado('zPrat2', 'High shelf', 'zInt + 2 * (zTop - zInt) / 3'),
];

const prateleira = (id: string, nome: string, z: string): Familia['pecas'][number] => ({
  id,
  nome,
  papel: 'prateleira',
  eixo: 'z',
  origem: ['esp + (i - 1) * (colW + esp) + 1', '0', z],
  tamanho: ['colW - 2', 'P - esp'],
  espessura: 'esp',
  material: 'corpo',
  fita: { n: FITA },
  veio: 'a',
  repetir: '3',
});

export const FAMILIA_PAINEL_TV: Familia = {
  formato: FAMILIA_FORMATO,
  versao: FAMILIA_VERSAO,
  id: 'fam_painel_tv',
  nome: 'TV unit',
  categoria: 'mobiliario',
  descricao: 'TV unit with back, base, top, sides, dividers and shelves, forming three niches.',
  unidade: 'mm',
  hospedagem: 'parede',
  origem: 'canto',
  parametros: PARAMETROS,
  planos: [
    { id: 'pEsq', nome: 'Left', eixo: 'x', posicao: '0' },
    { id: 'pDir', nome: 'Right', eixo: 'x', posicao: 'L' },
    { id: 'pFrente', nome: 'Front', eixo: 'y', posicao: '0' },
  ],
  pecas: [
    { id: 'painelTras', nome: 'Back panel', papel: 'painel', eixo: 'y', origem: ['0', 'P - esp', '0'], tamanho: ['L', 'A'], espessura: 'esp', material: 'corpo', veio: 'a' },
    { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['0', '0', '0'], tamanho: ['L', 'P - esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'topo', nome: 'Top', papel: 'topo', eixo: 'z', origem: ['0', '0', 'A - esp'], tamanho: ['L', 'P - esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'esp'], tamanho: ['P - esp', 'A - 2 * esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'esp'], tamanho: ['P - esp', 'A - 2 * esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'div1', nome: 'Divider 1', papel: 'divisoria', eixo: 'x', origem: ['esp + colW', '0', 'esp'], tamanho: ['P - esp', 'A - 2 * esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'div2', nome: 'Divider 2', papel: 'divisoria', eixo: 'x', origem: ['esp + 2 * colW + esp', '0', 'esp'], tamanho: ['P - esp', 'A - 2 * esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    prateleira('pratBaixa', 'Low shelf', 'zPrat1'),
    prateleira('pratAlta', 'High shelf', 'zPrat2'),
  ],
  aninhados: [],
  ferragens: [
    { id: 'minifix', nome: 'Parafuso minifix', quantidade: '12' },
    { id: 'pino', nome: 'Shelf pin', quantidade: '12' },
  ],
  conectores: conectoresDe('painel'),
  tipos: [
    { id: 'tv1800', nome: 'Panel 1.80 m', valores: { L: 1800 } },
    { id: 'tv2000', nome: 'Panel 2.00 m', valores: { L: 2000 } },
    { id: 'tv2400', nome: 'Panel 2.40 m', valores: { L: 2400 } },
  ],
  tipoPadrao: 'tv1800',
};
