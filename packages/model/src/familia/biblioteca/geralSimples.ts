import { FAMILIA_FORMATO, FAMILIA_VERSAO, type Familia } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapa, comprimento, derivado, FITA_PVC, material } from './geralApoio.ts';

export const FAMILIA_MODULO_BRANCO: Familia = {
  formato: FAMILIA_FORMATO,
  versao: FAMILIA_VERSAO,
  id: 'fam_modulo_branco',
  nome: 'Blank module',
  categoria: 'generico',
  descricao: 'Board box with sides, base, top and back, a starting point to build a module from scratch.',
  unidade: 'mm',
  hospedagem: 'nivel',
  origem: 'canto',
  parametros: [
    comprimento('L', 'Width', 600, 250, 2400),
    comprimento('A', 'Height', 600, 250, 2700),
    comprimento('P', 'Depth', 400, 200, 950),
    chapa('corpo', 'Carcass board', 'mdf18', ['mdf15', 'mdf18', 'mdf25']),
    derivado('esp', 'Carcass thickness', 'corpo.esp'),
  ],
  planos: [],
  pecas: [
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', '0'], tamanho: ['P', 'A'], espessura: 'esp', material: 'corpo', fita: { n: FITA_PVC }, veio: 'b' },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', '0'], tamanho: ['P', 'A'], espessura: 'esp', material: 'corpo', fita: { n: FITA_PVC }, veio: 'b' },
    { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['esp', '0', '0'], tamanho: ['L - 2 * esp', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA_PVC }, veio: 'a' },
    { id: 'topo', nome: 'Top', papel: 'topo', eixo: 'z', origem: ['esp', '0', 'A - esp'], tamanho: ['L - 2 * esp', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA_PVC }, veio: 'a' },
    { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'P - esp', 'esp'], tamanho: ['L - 2 * esp', 'A - 2 * esp'], espessura: 'esp', material: 'corpo', veio: 'livre' },
  ],
  aninhados: [],
  ferragens: [
    { id: 'cavilha', nome: 'Dowel', quantidade: '8' },
    { id: 'minifix', nome: 'Parafuso minifix', quantidade: '4' },
  ],
  conectores: conectoresDe('modulo'),
  tipos: [
    { id: 'M600', nome: 'Module 600', valores: { L: 600, A: 600, P: 400 } },
    { id: 'M800', nome: 'Module 800', valores: { L: 800, A: 720, P: 400 } },
    { id: 'M1200', nome: 'Module 1200', valores: { L: 1200, A: 720, P: 560 } },
  ],
  tipoPadrao: 'M600',
};

export const FAMILIA_BLOCO_LIVRE: Familia = {
  formato: FAMILIA_FORMATO,
  versao: FAMILIA_VERSAO,
  id: 'fam_bloco_livre',
  nome: 'Free block',
  categoria: 'generico',
  descricao: 'Simple solid block with free width, height and depth, for furniture and support volumes.',
  unidade: 'mm',
  hospedagem: 'nivel',
  origem: 'canto',
  parametros: [
    comprimento('L', 'Width', 500, 150, 2400),
    comprimento('A', 'Height', 450, 100, 2700),
    comprimento('P', 'Depth', 500, 150, 1500),
    material('material', 'Material', 'madeira_macica'),
  ],
  planos: [],
  pecas: [
    { id: 'bloco', nome: 'Block', papel: 'bloco', eixo: 'z', origem: ['0', '0', '0'], tamanho: ['L', 'P'], espessura: 'A', material: 'material', veio: 'livre' },
  ],
  aninhados: [],
  ferragens: [],
  conectores: conectoresDe('modulo'),
  tipos: [
    { id: 'bloco500', nome: 'Block 500', valores: { L: 500, A: 450, P: 500 } },
    { id: 'bloco800', nome: 'Block 800', valores: { L: 800, A: 750, P: 600 } },
    { id: 'banquinho', nome: 'Low block', valores: { L: 400, A: 350, P: 400 } },
  ],
  tipoPadrao: 'bloco500',
};
