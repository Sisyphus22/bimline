import { FAMILIA_FORMATO, FAMILIA_VERSAO, type Familia, type Parametro } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, derivado, FITA } from './dormitorioApoio.ts';

/*
 * Cama com baú: painéis laterais, cabeceira e pé formam a caixa, com base interna e tampa do baú. Os tipos mudam a largura e o
 * comprimento (solteiro, casal e queen) e a altura é comum. Medidas em mm; montagem PROPOSTA pelo Bimline (ADR 0049 R5).
 */

const PARAMETROS: Parametro[] = [
  comprimento('L', 'Width', 1380, 700, 2200, 10),
  comprimento('A', 'Height', 400, 250, 700, 10),
  comprimento('P', 'Length', 1880, 1600, 2300, 10),
  chapaCorpo('mdf18'),
  derivado('esp', 'Panel thickness', 'corpo.esp'),
  derivado('tampaEsp', 'Lid thickness', '25'),
  derivado('hBau', 'Storage box height', 'A - tampaEsp'),
];

export const FAMILIA_CAMA_BAU: Familia = {
  formato: FAMILIA_FORMATO,
  versao: FAMILIA_VERSAO,
  id: 'fam_cama_bau',
  nome: 'Storage bed',
  categoria: 'mobiliario',
  descricao: 'Storage bed built from panels: headboard, footboard, sides, inner base and storage lid.',
  unidade: 'mm',
  hospedagem: 'nivel',
  origem: 'canto',
  parametros: PARAMETROS,
  planos: [
    { id: 'pEsq', nome: 'Left', eixo: 'x', posicao: '0' },
    { id: 'pDir', nome: 'Right', eixo: 'x', posicao: 'L' },
    { id: 'pPes', nome: 'Footboard', eixo: 'y', posicao: '0' },
    { id: 'pCab', nome: 'Headboard', eixo: 'y', posicao: 'P' },
  ],
  pecas: [
    { id: 'pe', nome: 'Foot (front panel)', papel: 'painel', eixo: 'y', origem: ['0', '0', '0'], tamanho: ['L', 'hBau'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'cabeceira', nome: 'Headboard', papel: 'painel', eixo: 'y', origem: ['0', 'P - esp', '0'], tamanho: ['L', 'hBau'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', 'esp', '0'], tamanho: ['P - 2 * esp', 'hBau'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', 'esp', '0'], tamanho: ['P - 2 * esp', 'hBau'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'base', nome: 'Storage inner base', papel: 'base', eixo: 'z', origem: ['esp', 'esp', '0'], tamanho: ['L - 2 * esp', 'P - 2 * esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'tampa', nome: 'Storage lid', papel: 'painel', eixo: 'z', origem: ['0', '0', 'hBau'], tamanho: ['L', 'P'], espessura: 'tampaEsp', material: 'mat_tampo', fita: { n: FITA }, veio: 'a' },
  ],
  aninhados: [],
  ferragens: [
    { id: 'dobradica', nome: 'Hinge', quantidade: '2' },
    { id: 'puxador', nome: 'Handle', quantidade: '1' },
    { id: 'minifix', nome: 'Parafuso minifix', quantidade: '8' },
    { id: 'cavilha', nome: 'Cavilha 8 × 30', quantidade: '8' },
  ],
  conectores: conectoresDe('movel'),
  tipos: [
    { id: 'solteiro', nome: 'Single (880 × 1880)', valores: { L: 880, P: 1880 } },
    { id: 'casal', nome: 'Double (1380 × 1880)', valores: { L: 1380, P: 1880 } },
    { id: 'queen', nome: 'Queen (1580 × 1980)', valores: { L: 1580, P: 1980 } },
  ],
  tipoPadrao: 'casal',
};
