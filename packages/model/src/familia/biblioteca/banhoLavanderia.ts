import type { Familia } from '../tipos.ts';
import { bloco, chapaZ, comprimento, contornoElipse, contornoOval, nova, placaX, placaY } from './novosApoio.ts';

/*
 * Bimline: bathroom and laundry pieces that were missing from the library (bath, shower base, laundry tub, washing
 * machine, dryer). Made of simple blocks and sheets like the rest of the library; the FRONT is at y = 0. Sizes in mm.
 * White ceramic `mat_ceramica`, appliance white `mat_eletro`, metal `mat_metal`, black `mat_preto`.
 */

const CE = 'mat_ceramica';
const EL = 'mat_eletro';
const ME = 'mat_metal';
const PR = 'mat_preto';

export const FAMILIA_BANHEIRA: Familia = nova({
  id: 'fam_banheira',
  nome: 'Bath',
  categoria: 'loucas',
  descricao: 'Built-in bath with apron on all sides: an oval tub sunk into a white shell, with the waste at the tap end. Typical 1675 × 760 × 550.',
  etiqueta: 'louca',
  parametros: [
    comprimento('L', 'Length', 1675, 1200, 2000, 5),
    comprimento('P', 'Width', 760, 650, 900, 5),
    comprimento('A', 'Height', 550, 400, 650, 5),
    comprimento('fundo', 'Tub depth', 400, 250, 500, 5),
  ],
  pecas: [
    bloco('base', 'Shell below the tub', '0', '0', '0', 'L', 'P', 'A - fundo', CE),
    placaY('frente', 'Front apron', 'painel', '0', '0', 'A - fundo', 'L', 'fundo', '80', CE),
    placaY('traseira', 'Back rim', 'painel', '0', 'P - 80', 'A - fundo', 'L', 'fundo', '80', CE),
    placaX('cabeceira', 'Head end', 'lateral', '0', '80', 'A - fundo', 'P - 160', 'fundo', '120', CE),
    placaX('pes', 'Tap end', 'lateral', 'L - 120', '80', 'A - fundo', 'P - 160', 'fundo', '120', CE),
    bloco('ralo', 'Waste', 'L - 220', 'P / 2 - 25', 'A - fundo', '50', '50', '3', ME, { contorno: contornoElipse('50', '50', 24) }),
  ],
  tipos: [
    { id: 'bath1675', nome: 'Bath 1675 × 760', valores: { L: 1675, P: 760, A: 550, fundo: 400 } },
    { id: 'bath1525', nome: 'Bath 1525 × 760', valores: { L: 1525, P: 760, A: 550, fundo: 400 } },
    { id: 'bath1800', nome: 'Bath 1800 × 800', valores: { L: 1800, P: 800, A: 560, fundo: 420 } },
  ],
  tipoPadrao: 'bath1675',
});

export const FAMILIA_BANHEIRA_LIVRE: Familia = nova({
  id: 'fam_banheira_livre',
  nome: 'Freestanding bath',
  categoria: 'loucas',
  descricao: 'Freestanding oval bath: an oval shell with a thinner oval tub inside it.',
  etiqueta: 'louca',
  parametros: [
    comprimento('L', 'Length', 1700, 1400, 1900, 5),
    comprimento('P', 'Width', 800, 700, 900, 5),
    comprimento('A', 'Height', 600, 500, 700, 5),
  ],
  pecas: [
    bloco('base', 'Base of the shell', '0', '0', '0', 'L', 'P', '180', CE, { contorno: contornoOval('L', 'P') }),
    bloco('borda', 'Rim', '0', '0', 'A - 40', 'L', 'P', '40', CE, { contorno: contornoOval('L', 'P') }),
    bloco('casca', 'Shell', '30', '30', '180', 'L - 60', 'P - 60', 'A - 220', CE, { contorno: contornoOval('L - 60', 'P - 60') }),
  ],
  tipos: [
    { id: 'livre1700', nome: 'Freestanding bath 1700 × 800', valores: { L: 1700, P: 800, A: 600 } },
    { id: 'livre1500', nome: 'Freestanding bath 1500 × 750', valores: { L: 1500, P: 750, A: 580 } },
  ],
  tipoPadrao: 'livre1700',
});

export const FAMILIA_BASE_CHUVEIRO: Familia = nova({
  id: 'fam_base_chuveiro',
  nome: 'Shower base',
  categoria: 'loucas',
  descricao: 'Low shower base (tray) with a centre waste. Pair it with a straight or corner glass shower screen.',
  etiqueta: 'louca',
  parametros: [
    comprimento('L', 'Width', 900, 700, 1600, 5),
    comprimento('P', 'Depth', 900, 700, 1200, 5),
    comprimento('A', 'Height', 40, 20, 150, 5),
  ],
  pecas: [
    bloco('base', 'Tray', '0', '0', '0', 'L', 'P', 'A', CE),
    bloco('ralo', 'Waste grate', 'L / 2 - 50', 'P / 2 - 50', 'A', '100', '100', '2', ME, { contorno: contornoElipse('100', '100', 32) }),
  ],
  tipos: [
    { id: 'base900', nome: 'Shower base 900 × 900', valores: { L: 900, P: 900, A: 40 } },
    { id: 'base1200', nome: 'Shower base 1200 × 900', valores: { L: 1200, P: 900, A: 40 } },
    { id: 'base800', nome: 'Shower base 800 × 800', valores: { L: 800, P: 800, A: 40 } },
  ],
  tipoPadrao: 'base900',
});

export const FAMILIA_TANQUE_LAVANDERIA: Familia = nova({
  id: 'fam_tanque_lavanderia',
  nome: 'Laundry tub',
  categoria: 'loucas',
  descricao: 'Stainless laundry tub on a white cabinet: tub of flat sheets on top, cabinet with two doors below.',
  etiqueta: 'louca',
  parametros: [
    comprimento('L', 'Width', 600, 450, 900, 5),
    comprimento('P', 'Depth', 500, 400, 600, 5),
    comprimento('A', 'Height', 900, 800, 950, 5),
    comprimento('t', 'Tub depth', 300, 200, 350, 5),
  ],
  pecas: [
    bloco('armario', 'Cabinet', '0', '0', '0', 'L', 'P', 'A - t', EL),
    bloco('rodape', 'Kickboard', '10', '0', '0', 'L - 20', '5', '100', PR),
    chapaZ('fundo', 'Tub bottom', 'base', '2', '2', 'A - t', 'L - 4', 'P - 4', '2', ME),
    placaY('frente', 'Tub front', 'painel', '0', '0', 'A - t', 'L', 't', '2', ME),
    placaY('traseira', 'Tub back', 'painel', '0', 'P - 2', 'A - t', 'L', 't', '2', ME),
    placaX('esquerda', 'Tub left', 'lateral', '0', '2', 'A - t', 'P - 4', 't', '2', ME),
    placaX('direita', 'Tub right', 'lateral', 'L - 2', '2', 'A - t', 'P - 4', 't', '2', ME),
    bloco('torneira', 'Tap', 'L / 2 - 15', 'P - 60', 'A', '30', '30', '220', ME),
  ],
  tipos: [
    { id: 'tub45', nome: 'Laundry tub 45 L (600 × 500)', valores: { L: 600, P: 500, A: 900, t: 300 } },
    { id: 'tub70', nome: 'Laundry tub 70 L (800 × 550)', valores: { L: 800, P: 550, A: 900, t: 320 } },
  ],
  tipoPadrao: 'tub45',
});

const appliance = (id: string, nome: string, descricao: string, porta: 'redonda' | 'quadrada'): Familia => nova({
  id,
  nome,
  categoria: 'equipamento',
  descricao,
  parametros: [
    comprimento('L', 'Width', 600, 550, 700, 5),
    comprimento('P', 'Depth', 600, 450, 700, 5),
    comprimento('A', 'Height', 850, 800, 900, 5),
  ],
  pecas: [
    bloco('corpo', 'Body', '0', '20', '0', 'L', 'P - 20', 'A', EL),
    bloco('painel', 'Control panel', '0', '0', 'A - 110', 'L', '20', '110', EL),
    bloco('botao', 'Dial', 'L - 120', '-8', 'A - 85', '60', '8', '60', PR),
    porta === 'redonda'
      ? bloco('porta', 'Round door', 'L / 2 - 175', '0', 'A / 2 - 230', '350', '20', '350', PR)
      : bloco('porta', 'Door', '60', '0', '120', 'L - 120', '20', 'A - 300', EL),
    bloco('vidro', 'Door glass', 'L / 2 - 120', '-4', porta === 'redonda' ? 'A / 2 - 175' : '200', '240', '4', '240', PR),
  ],
  tipos: [
    { id: 'p60', nome: `${nome} 600 × 600 × 850`, valores: { L: 600, P: 600, A: 850 } },
    { id: 'p60s', nome: `${nome} slim 600 × 450 × 850`, valores: { L: 600, P: 450, A: 850 } },
  ],
  tipoPadrao: 'p60',
});

export const FAMILIA_LAVADORA = appliance('fam_lavadora', 'Washing machine', 'Front-loading washing machine: white body, control panel and a round dark door.', 'redonda');
export const FAMILIA_SECADORA = appliance('fam_secadora', 'Dryer', 'Front-loading clothes dryer: white body, control panel and door with a window.', 'quadrada');

export const BANHO_LAVANDERIA: Familia[] = [FAMILIA_BANHEIRA, FAMILIA_BANHEIRA_LIVRE, FAMILIA_BASE_CHUVEIRO, FAMILIA_TANQUE_LAVANDERIA, FAMILIA_LAVADORA, FAMILIA_SECADORA];
