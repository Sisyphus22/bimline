import { FAMILIA_FORMATO, FAMILIA_VERSAO, type Familia } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { booleano, comprimento, derivado, material } from './geralApoio.ts';

export const FAMILIA_PAINEL_RIPADO: Familia = {
  formato: FAMILIA_FORMATO,
  versao: FAMILIA_VERSAO,
  id: 'fam_painel_ripado',
  nome: 'Slatted panel',
  categoria: 'marcenaria',
  descricao: 'Panel of repeated vertical slats, with an optional front frame and an adjustable gap between slats.',
  unidade: 'mm',
  hospedagem: 'parede',
  origem: 'canto',
  parametros: [
    comprimento('L', 'Width', 1200, 250, 3600),
    comprimento('A', 'Height', 2400, 300, 3000),
    comprimento('P', 'Depth', 60, 40, 150),
    comprimento('larguraRipa', 'Slat width', 60, 20, 200, 5),
    comprimento('vaoRipa', 'Gap between slats', 20, 0, 100, 5),
    comprimento('larguraMoldura', 'Frame width', 50, 20, 100, 5),
    booleano('moldura', 'Frame', true),
    material('material', 'Material', 'madeira'),
    derivado('espMoldura', 'Frame thickness', 'moldura ? 18 : 0'),
    derivado('altRipa', 'Slat height', 'A - (moldura ? 2 * larguraMoldura : 0)'),
    derivado('larguraUtil', 'Usable width between frames', 'L - (moldura ? 2 * larguraMoldura : 0)'),
    derivado('nRipas', 'Number of slats', 'min(64, floor((larguraUtil + vaoRipa) / (larguraRipa + vaoRipa)))'),
    derivado('xRipas', 'Slats start', 'moldura ? larguraMoldura : 0'),
    derivado('yRipas', 'Slats back', 'moldura ? espMoldura : 0'),
    derivado('profRipa', 'Slat depth', 'P - (moldura ? espMoldura : 0)'),
  ],
  planos: [],
  pecas: [
    { id: 'ripa', nome: 'Slat', papel: 'painel', eixo: 'x', origem: ['xRipas + (i - 1) * (larguraRipa + vaoRipa)', 'yRipas', 'moldura ? larguraMoldura : 0'], tamanho: ['profRipa', 'altRipa'], espessura: 'larguraRipa', material: 'material', repetir: 'nRipas' },
    { id: 'molduraInf', nome: 'Bottom frame', papel: 'travessa', eixo: 'y', origem: ['0', '0', '0'], tamanho: ['L', 'larguraMoldura'], espessura: 'espMoldura', material: 'material', quando: 'moldura' },
    { id: 'molduraSup', nome: 'Top frame', papel: 'travessa', eixo: 'y', origem: ['0', '0', 'A - larguraMoldura'], tamanho: ['L', 'larguraMoldura'], espessura: 'espMoldura', material: 'material', quando: 'moldura' },
    { id: 'molduraEsq', nome: 'Left frame', papel: 'painel', eixo: 'y', origem: ['0', '0', 'larguraMoldura'], tamanho: ['larguraMoldura', 'A - 2 * larguraMoldura'], espessura: 'espMoldura', material: 'material', quando: 'moldura' },
    { id: 'molduraDir', nome: 'Right frame', papel: 'painel', eixo: 'y', origem: ['L - larguraMoldura', '0', 'larguraMoldura'], tamanho: ['larguraMoldura', 'A - 2 * larguraMoldura'], espessura: 'espMoldura', material: 'material', quando: 'moldura' },
  ],
  aninhados: [],
  ferragens: [],
  conectores: conectoresDe('painel'),
  tipos: [
    { id: 'ripado1200', nome: 'Panel 1200', valores: { L: 1200 } },
    { id: 'ripado1800', nome: 'Panel 1800', valores: { L: 1800 } },
    { id: 'ripado2400', nome: 'Panel 2400', valores: { L: 2400 } },
  ],
  tipoPadrao: 'ripado1200',
};
