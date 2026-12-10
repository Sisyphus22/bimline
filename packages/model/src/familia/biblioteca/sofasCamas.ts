import type { Familia, Parametro, Peca } from '../tipos.ts';
import { bloco, comprimento, derivado, inteiro, nova, placaX } from './novosApoio.ts';

/*
 * Sofás, poltrona e camas da Biblioteca. Blocos retos (base, braços, almofadas de assento e de encosto): NÃO há estofado curvo,
 * o editor só faz chapas planas. Sofá de 2/3/4 lugares, modular em L com chaise, poltrona, cama (solteiro a king) e beliche.
 * Medidas em mm; assento a 450 mm.
 */

const M = 'madeira_macica';
const E = 'mat_estofado';

/** Pés, base, braços, encosto e almofadas de um sofá reto de `lugares` lugares (também a poltrona, com 1). */
function pecasSofa(): Peca[] {
  return [
    bloco('pe1', 'Front left leg', '40', '40', '0', '60', '60', 'hp', M),
    bloco('pe2', 'Front right leg', 'L - 100', '40', '0', '60', '60', 'hp', M),
    bloco('pe3', 'Back left leg', '40', 'P - 100', '0', '60', '60', 'hp', M),
    bloco('pe4', 'Back right leg', 'L - 100', 'P - 100', '0', '60', '60', 'hp', M),
    bloco('estrutura', 'Base structure', '0', '0', 'hp', 'L', 'P', '120', M),
    bloco('bracoE', 'Left arm', '0', '0', 'hp + 120', 'bracoL', 'P', 'A - hp - 120 - 150', E),
    bloco('bracoD', 'Right arm', 'L - bracoL', '0', 'hp + 120', 'bracoL', 'P', 'A - hp - 120 - 150', E),
    bloco('costas', 'Back', 'bracoL', 'P - encostoP', 'hp + 120', 'L - 2 * bracoL', 'encostoP', 'A - hp - 120', E),
    bloco('assento', 'Seat cushion', 'bracoL + (i - 1) * wLugar + 3', '0', 'hp + 120', 'wLugar - 6', 'P - encostoP', 'hAssento - hp - 120', E, { repetir: 'lugares' }),
  ];
}

function parametrosSofa(L: [number, number, number], P: [number, number, number], lugares: [number, number, number] | null): Parametro[] {
  return [
    comprimento('L', 'Width', ...L),
    comprimento('A', 'Total height', 850, 750, 1000),
    comprimento('P', 'Depth', ...P),
    comprimento('bracoL', 'Arm width', lugares ? 160 : 140, 100, 250),
    comprimento('encostoP', 'Backrest thickness', 200, 150, 300),
    comprimento('hp', 'Leg height', 100, 60, 150),
    comprimento('hAssento', 'Seat height', 450, 400, 500),
    lugares ? inteiro('lugares', 'Seats', ...lugares) : derivado('lugares', 'Seats', '1'),
    derivado('wLugar', 'Width of each seat', '(L - 2 * bracoL) / lugares'),
  ];
}

export const FAMILIA_SOFA: Familia = nova({
  id: 'fam_sofa',
  nome: 'Sofa',
  categoria: 'mobiliario',
  descricao: 'Straight 2-, 3- or 4-seat sofa made of straight blocks: frame, arms, back and seat cushions. There is no curved upholstery; the shapes are prisms.',
  parametros: parametrosSofa([2000, 1200, 3000], [900, 800, 1100], [3, 2, 4]),
  pecas: pecasSofa(),
  ferragens: [{ id: 'pe', nome: 'Adjustable foot', quantidade: '4' }, { id: 'minifix', nome: 'Parafuso minifix', quantidade: '8' }],
  tipos: [
    { id: 'dois', nome: '2-seat sofa (1600 × 900)', valores: { L: 1600, lugares: 2 } },
    { id: 'tres', nome: '3-seat sofa (2000 × 900)', valores: { L: 2000, lugares: 3 } },
    { id: 'quatro', nome: '4-seat sofa (2600 × 950)', valores: { L: 2600, P: 950, lugares: 4 } },
  ],
  tipoPadrao: 'tres',
});

export const FAMILIA_POLTRONA: Familia = nova({
  id: 'fam_poltrona',
  nome: 'Armchair',
  categoria: 'mobiliario',
  descricao: 'Single armchair made of straight blocks (frame, arms, back and cushion). There is no curved upholstery; the shapes are prisms.',
  parametros: parametrosSofa([800, 650, 1000], [850, 700, 1000], null),
  pecas: pecasSofa(),
  ferragens: [{ id: 'pe', nome: 'Adjustable foot', quantidade: '4' }, { id: 'minifix', nome: 'Parafuso minifix', quantidade: '4' }],
  tipos: [
    { id: 'poltrona80', nome: 'Armchair 800 × 850', valores: { L: 800, P: 850 } },
    { id: 'poltrona70', nome: 'Compact armchair 700 × 800', valores: { L: 700, P: 800 } },
    { id: 'poltrona95', nome: 'Wide armchair 950 × 900', valores: { L: 950, P: 900 } },
  ],
  tipoPadrao: 'poltrona80',
});

export const FAMILIA_SOFA_L: Familia = nova({
  id: 'fam_sofa_l',
  nome: 'L-shaped modular sofa',
  categoria: 'mobiliario',
  descricao: 'L-shaped modular sofa with the main wing at the back and a chaise on the right, in straight blocks. No curved upholstery. Use M to mirror the chaise to the left.',
  parametros: [
    comprimento('L', 'Total width', 2400, 2000, 3200),
    comprimento('A', 'Total height', 850, 750, 1000),
    comprimento('P', 'Total depth', 1600, 1300, 1900),
    comprimento('pM', 'Main wing depth', 900, 800, 1000),
    comprimento('wC', 'Chaise width', 900, 700, 1200),
    comprimento('bracoL', 'Arm width', 160, 100, 250),
    comprimento('encostoP', 'Backrest thickness', 200, 150, 300),
    comprimento('hp', 'Leg height', 100, 60, 150),
    comprimento('hAssento', 'Seat height', 450, 400, 500),
    inteiro('lugares', 'Main wing seats', 2, 1, 3),
    derivado('wP', 'Main wing width', 'L - wC'),
    derivado('wLugar', 'Width of each seat', '(wP - bracoL) / lugares'),
    derivado('y0', 'Main wing start', 'P - pM'),
  ],
  pecas: [
    bloco('pe1', 'Back left leg', '40', 'P - 100', '0', '60', '60', 'hp', M),
    bloco('pe2', 'Front left leg', '40', 'y0 + 40', '0', '60', '60', 'hp', M),
    bloco('pe3', 'Back joint foot', 'wP - 100', 'P - 100', '0', '60', '60', 'hp', M),
    bloco('pe4', 'Chaise front left foot', 'wP + 40', '40', '0', '60', '60', 'hp', M),
    bloco('pe5', 'Chaise front right foot', 'L - 100', '40', '0', '60', '60', 'hp', M),
    bloco('pe6', 'Chaise back right foot', 'L - 100', 'P - 100', '0', '60', '60', 'hp', M),
    bloco('baseP', 'Main wing base', '0', 'y0', 'hp', 'wP', 'pM', '120', M),
    bloco('baseC', 'Chaise base', 'wP', '0', 'hp', 'wC', 'P', '120', M),
    bloco('bracoE', 'Left arm', '0', 'y0', 'hp + 120', 'bracoL', 'pM', 'A - hp - 120 - 150', E),
    bloco('bracoD', 'Chaise arm', 'L - bracoL', '0', 'hp + 120', 'bracoL', 'P', 'A - hp - 120 - 150', E),
    bloco('costasP', 'Main wing back', 'bracoL', 'P - encostoP', 'hp + 120', 'wP - bracoL', 'encostoP', 'A - hp - 120', E),
    bloco('costasC', 'Chaise back', 'wP', 'P - encostoP', 'hp + 120', 'wC - bracoL', 'encostoP', 'A - hp - 120', E),
    bloco('assentoP', 'Main wing cushion', 'bracoL + (i - 1) * wLugar + 3', 'y0', 'hp + 120', 'wLugar - 6', 'pM - encostoP', 'hAssento - hp - 120', E, { repetir: 'lugares' }),
    bloco('assentoC', 'Chaise cushion', 'wP + 3', '0', 'hp + 120', 'wC - bracoL - 6', 'P - encostoP', 'hAssento - hp - 120', E),
  ],
  ferragens: [{ id: 'pe', nome: 'Adjustable foot', quantidade: '6' }, { id: 'minifix', nome: 'Parafuso minifix', quantidade: '12' }],
  tipos: [
    { id: 'l240', nome: 'L-shaped 2.40 × 1.60 m', valores: { L: 2400, P: 1600, wC: 900, lugares: 2 } },
    { id: 'l280', nome: 'L-shaped 2.80 × 1.70 m', valores: { L: 2800, P: 1700, wC: 1000, lugares: 3 } },
    { id: 'l220', nome: 'Compact L-shaped 2.20 × 1.50 m', valores: { L: 2200, P: 1500, wC: 800, lugares: 2 } },
  ],
  tipoPadrao: 'l240',
});

const CAMA_MESMO = 'madeira_macica';

export const FAMILIA_CAMA: Familia = nova({
  id: 'fam_cama',
  nome: 'Bed',
  categoria: 'mobiliario',
  descricao: 'Single, double, queen or king bed: panel headboard, timber base on legs and mattress (straight block). The depth includes 60 mm of headboard.',
  parametros: [
    comprimento('L', 'Width', 1380, 880, 2000),
    comprimento('A', 'Headboard height', 1000, 700, 1300),
    comprimento('P', 'Length', 1940, 1900, 2150),
    comprimento('hp', 'Leg height', 120, 60, 200),
    comprimento('hBase', 'Base height', 180, 100, 300),
    comprimento('hColchao', 'Mattress height', 250, 150, 350),
  ],
  pecas: [
    bloco('pe1', 'Front left leg', '0', '0', '0', '60', '60', 'hp', CAMA_MESMO),
    bloco('pe2', 'Front right leg', 'L - 60', '0', '0', '60', '60', 'hp', CAMA_MESMO),
    bloco('base', 'Timber base', '0', '0', 'hp', 'L', 'P - 60', 'hBase', CAMA_MESMO),
    bloco('colchao', 'Mattress', '0', '0', 'hp + hBase', 'L', 'P - 60', 'hColchao', E),
    { id: 'cabeceira', nome: 'Headboard', papel: 'painel', eixo: 'y', origem: ['0', 'P - 60', '0'], tamanho: ['L', 'A'], espessura: '60', material: 'mat_porta', veio: 'livre' },
  ],
  ferragens: [{ id: 'minifix', nome: 'Parafuso minifix', quantidade: '8' }, { id: 'cavilha', nome: 'Cavilha 8 × 30', quantidade: '12' }],
  tipos: [
    { id: 'solteiro', nome: 'Single (880 × 1940)', valores: { L: 880, P: 1940 } },
    { id: 'casal', nome: 'Double (1380 × 1940)', valores: { L: 1380, P: 1940 } },
    { id: 'queen', nome: 'Queen (1580 × 2040)', valores: { L: 1580, P: 2040 } },
    { id: 'king', nome: 'King (1930 × 2090)', valores: { L: 1930, P: 2090 } },
  ],
  tipoPadrao: 'casal',
});

export const FAMILIA_BELICHE: Familia = nova({
  id: 'fam_beliche',
  nome: 'Bunk bed',
  categoria: 'mobiliario',
  descricao: 'Bunk bed for two mattresses with 4 posts, slats and a guard rail on the top bed. No ladder included (use an imported block or the stair from the Structures Library).',
  parametros: [
    comprimento('L', 'Width', 1000, 800, 1100),
    comprimento('A', 'Total height', 1650, 1500, 1900),
    comprimento('P', 'Length', 2000, 1900, 2150),
    derivado('zCima', 'Top bed base height', 'A - 500'),
  ],
  pecas: [
    bloco('m1', 'Front left post', '0', '0', '0', '60', '60', 'A', CAMA_MESMO),
    bloco('m2', 'Front right post', 'L - 60', '0', '0', '60', '60', 'A', CAMA_MESMO),
    bloco('m3', 'Back left post', '0', 'P - 60', '0', '60', '60', 'A', CAMA_MESMO),
    bloco('m4', 'Back right post', 'L - 60', 'P - 60', '0', '60', '60', 'A', CAMA_MESMO),
    bloco('estradoBaixo', 'Bottom bed base', '60', '0', '250', 'L - 120', 'P', '30', CAMA_MESMO),
    bloco('colchaoBaixo', 'Bottom mattress', '60', '0', '280', 'L - 120', 'P', '200', E),
    bloco('estradoCima', 'Top bed base', '60', '0', 'zCima', 'L - 120', 'P', '30', CAMA_MESMO),
    bloco('colchaoCima', 'Top mattress', '60', '0', 'zCima + 30', 'L - 120', 'P', '200', E),
    placaX('grade', 'Guard rail', 'lateral', 'L - 60', '60', 'zCima + 30', 'P - 120', '240', '18', CAMA_MESMO),
  ],
  ferragens: [{ id: 'minifix', nome: 'Parafuso minifix', quantidade: '16' }, { id: 'cavilha', nome: 'Cavilha 8 × 30', quantidade: '24' }],
  tipos: [
    { id: 'beliche_solteiro', nome: 'Single bunk bed (1000 × 2000)', valores: { L: 1000, P: 2000, A: 1650 } },
    { id: 'beliche_alto', nome: 'Tall bunk bed (1000 × 2000 × 1800)', valores: { L: 1000, P: 2000, A: 1800 } },
  ],
  tipoPadrao: 'beliche_solteiro',
});

export const SOFAS_CAMAS: Familia[] = [FAMILIA_SOFA, FAMILIA_SOFA_L, FAMILIA_POLTRONA, FAMILIA_CAMA, FAMILIA_BELICHE];
