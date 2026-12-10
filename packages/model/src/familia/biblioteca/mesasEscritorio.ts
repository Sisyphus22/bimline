import type { Familia } from '../tipos.ts';
import { chapa, comprimento, derivado, enumerado, ESP_TAMPO, bloco, chapaZ, MATERIAL_TAMPO, nova, placaX, placaY, TIPOS_TAMPO, FITA_PVC } from './novosApoio.ts';

/*
 * Mesas de escritório com forma própria: em L (tampo poligonal de 6 pontos e retorno) e com gaveteiro (corpo de chapa com 3 gavetas
 * e pés do outro lado). Tampo em madeira, vidro, mármore ou quartzo. O retorno em L pode ser espelhado com M na planta. Medidas em mm.
 */

const M = 'madeira_macica';

export const FAMILIA_MESA_ESCRITORIO_L: Familia = (() => {
  const pts: Array<[string, string]> = [['0', '0'], ['L', '0'], ['L', 'P'], ['L - wR', 'P'], ['L - wR', 'dP'], ['0', 'dP']];
  const tampos = TIPOS_TAMPO.map(([t]) => chapaZ(`tampo_${t}`, `L-shaped top (${t})`, 'tampo', '0', '0', 'hB', 'L', 'P', 'espT', MATERIAL_TAMPO[t]!, {
    quando: `tipoTampo == "${t}"`, contorno: { tipo: 'poligono', pontos: pts }, fita: { n: FITA_PVC }, veio: 'a',
  }));
  return nova({
    id: 'fam_mesa_escritorio_l',
    nome: 'L-shaped desk',
    categoria: 'mobiliario',
    descricao: 'L-shaped desk (740 mm): front desk and return at the back, polygonal top in timber, glass, marble or quartz and 5 legs. Use M to mirror the return.',
    parametros: [
      comprimento('L', 'Total width', 1600, 1200, 2400),
      comprimento('A', 'Height', 740, 700, 780),
      comprimento('P', 'Total depth', 1400, 1000, 2000),
      comprimento('dP', 'Front desk depth', 650, 500, 800, 10),
      comprimento('wR', 'Return width', 600, 450, 800, 10),
      enumerado('tipoTampo', 'Top type', 'madeira', TIPOS_TAMPO),
      derivado('espT', 'Top thickness', ESP_TAMPO),
      derivado('hB', 'Leg height', 'A - espT'),
      derivado('eP', 'Leg thickness', '50'),
      derivado('iR', 'Leg setback', '40'),
    ],
    pecas: [
      ...tampos,
      bloco('pe1', 'Front left leg', 'iR', 'iR', '0', 'eP', 'eP', 'hB', M),
      bloco('pe2', 'Desk left leg', 'iR', 'dP - iR - eP', '0', 'eP', 'eP', 'hB', M),
      bloco('pe3', 'Front right leg', 'L - iR - eP', 'iR', '0', 'eP', 'eP', 'hB', M),
      bloco('pe4', 'Back right leg', 'L - iR - eP', 'P - iR - eP', '0', 'eP', 'eP', 'hB', M),
      bloco('pe5', 'Inner corner leg', 'L - wR + iR', 'dP - iR - eP', '0', 'eP', 'eP', 'hB', M),
    ],
    ferragens: [
      { id: 'pe', nome: 'Adjustable foot', quantidade: '5' },
      { id: 'cavilha', nome: 'Cavilha 8 × 30', quantidade: '10' },
    ],
    tipos: [
      { id: 'l160', nome: 'L-shaped 1.60 × 1.40 m', valores: { L: 1600, P: 1400, dP: 650, wR: 600 } },
      { id: 'l180', nome: 'L-shaped 1.80 × 1.50 m', valores: { L: 1800, P: 1500, dP: 700, wR: 650 } },
      { id: 'l140', nome: 'Compact L-shaped 1.40 × 1.20 m', valores: { L: 1400, P: 1200, dP: 600, wR: 500 } },
    ],
    tipoPadrao: 'l160',
  });
})();

/** Escritório com gaveteiro de 3 gavetas à esquerda e dois pés à direita. */
export const FAMILIA_MESA_ESCRITORIO_GAVETAS: Familia = (() => {
  const tampos = TIPOS_TAMPO.map(([t]) => chapaZ(`tampo_${t}`, `Top (${t})`, 'tampo', '0', '0', 'hB', 'L', 'P', 'espT', MATERIAL_TAMPO[t]!, {
    quando: `tipoTampo == "${t}"`, fita: { n: FITA_PVC }, veio: 'a',
  }));
  const F = { fita: { n: FITA_PVC }, veio: 'b' as const };
  return nova({
    id: 'fam_mesa_escritorio_gavetas',
    nome: 'Desk with drawers',
    categoria: 'mobiliario',
    descricao: '740 mm desk with a 3-drawer board pedestal on the left and two legs on the right; timber, glass, marble or quartz top.',
    parametros: [
      comprimento('L', 'Width', 1400, 1000, 2000),
      comprimento('A', 'Height', 740, 700, 780),
      comprimento('P', 'Depth', 700, 550, 850),
      comprimento('gW', 'Pedestal width', 450, 350, 600, 10),
      chapa('corpo', 'Carcass board', 'mdf18', ['mdf15', 'mdf18', 'mdf25']),
      enumerado('tipoTampo', 'Top type', 'madeira', TIPOS_TAMPO),
      derivado('esp', 'Carcass thickness', 'corpo.esp'),
      derivado('espT', 'Top thickness', ESP_TAMPO),
      derivado('hB', 'Carcass height', 'A - espT'),
      derivado('hF', 'Height of each front', '(hB - 4 * 3) / 3'),
      derivado('eP', 'Leg thickness', '50'),
    ],
    pecas: [
      ...tampos,
      placaX('latGE', 'Pedestal outer side', 'lateral', '0', '18', '0', 'P - 24', 'hB', 'esp', 'corpo', F),
      placaX('latGD', 'Pedestal inner side', 'lateral', 'gW - esp', '18', '0', 'P - 24', 'hB', 'esp', 'corpo', F),
      chapaZ('baseG', 'Pedestal base', 'base', 'esp', '18', '0', 'gW - 2 * esp', 'P - 24', 'esp', 'corpo', F),
      placaY('fundoG', 'Pedestal back', 'fundo', 'esp', 'P - 6', 'esp', 'gW - 2 * esp', 'hB - esp', '6', 'corpo'),
      placaY('frenteG', 'Drawer front', 'frente_gaveta', '2', '0', '3 + (i - 1) * (hF + 3)', 'gW - 4', 'hF', '18', 'mat_porta', { repetir: '3', fita: { n: FITA_PVC } }),
      bloco('peD1', 'Front right leg', 'L - 40 - eP', '40', '0', 'eP', 'eP', 'hB', M),
      bloco('peD2', 'Back right leg', 'L - 40 - eP', 'P - 40 - eP', '0', 'eP', 'eP', 'hB', M),
      placaY('modest', 'Desk modesty panel', 'fundo', 'gW', 'P - 18', 'hB * 0.45', 'L - gW - 40 - eP', 'hB * 0.55', '18', M),
    ],
    ferragens: [
      { id: 'corredica', nome: 'Telescopic runner 450', quantidade: '3' },
      { id: 'puxador', nome: 'Puxador 128 mm', quantidade: '3' },
      { id: 'minifix', nome: 'Parafuso minifix', quantidade: '8' },
      { id: 'cavilha', nome: 'Cavilha 8 × 30', quantidade: '12' },
    ],
    tipos: [
      { id: 'g140', nome: 'With drawers 1.40 m (1400 × 700)', valores: { L: 1400, P: 700, gW: 450 } },
      { id: 'g160', nome: 'With drawers 1.60 m (1600 × 750)', valores: { L: 1600, P: 750, gW: 450 } },
      { id: 'g120', nome: 'With drawers 1.20 m (1200 × 600)', valores: { L: 1200, P: 600, gW: 400 } },
    ],
    tipoPadrao: 'g140',
  });
})();

export const MESAS_ESCRITORIO: Familia[] = [FAMILIA_MESA_ESCRITORIO_L, FAMILIA_MESA_ESCRITORIO_GAVETAS];
