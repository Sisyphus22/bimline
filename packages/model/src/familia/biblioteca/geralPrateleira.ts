import { FAMILIA_FORMATO, FAMILIA_VERSAO, type Familia } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapa, comprimento, derivado, FITA_PVC } from './geralApoio.ts';

export const FAMILIA_PRATELEIRA: Familia = {
  formato: FAMILIA_FORMATO,
  versao: FAMILIA_VERSAO,
  id: 'fam_prateleira',
  nome: 'Floating shelf',
  categoria: 'marcenaria',
  descricao: 'Board shelf fixed to the wall at a chosen height, available in three widths.',
  unidade: 'mm',
  hospedagem: 'parede',
  origem: 'canto',
  parametros: [
    comprimento('L', 'Width', 800, 250, 2400),
    comprimento('A', 'Maximum mounting height', 2400, 250, 3000),
    comprimento('P', 'Depth', 250, 150, 750),
    comprimento('zFixacao', 'Mounting height', 1200, 300, 2400),
    chapa('prateleiraChapa', 'Shelf board', 'mdf25', ['mdf25']),
    derivado('esp', 'Shelf thickness', 'prateleiraChapa.esp'),
    derivado('zPrat', 'Shelf height', 'clamp(zFixacao, 0, A)'),
  ],
  planos: [],
  pecas: [
    { id: 'prateleira', nome: 'Shelf', papel: 'prateleira', eixo: 'z', origem: ['0', '0', 'zPrat'], tamanho: ['L', 'P'], espessura: 'esp', material: 'prateleiraChapa', fita: { n: FITA_PVC }, veio: 'a' },
  ],
  aninhados: [],
  ferragens: [],
  conectores: conectoresDe('painel'),
  tipos: [
    { id: 'prat600', nome: 'Shelf 600', valores: { L: 600 } },
    { id: 'prat800', nome: 'Shelf 800', valores: { L: 800 } },
    { id: 'prat1000', nome: 'Shelf 1000', valores: { L: 1000 } },
  ],
  tipoPadrao: 'prat800',
};
