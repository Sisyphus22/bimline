import type { Familia } from '../tipos.ts';
import { bloco, chapaZ, comprimento, contornoElipse, derivado, material, nova, placaX, placaY } from './novosApoio.ts';

/*
 * Famílias de exemplo por disciplina (decisão 0060, adendo 1): blocos simples e honestos para testar as plantas de
 * Hidrossanitário, Elétrico e HVAC sem MEP. O editor só faz peças prismáticas: nada aqui tem curva de verdade — a
 * grelha do ralo é um polígono de 64 lados, e tudo o mais é caixa. Medidas em mm; a FRENTE fica em y = 0.
 * As famílias de parede e de teto levam a altura de instalação no parâmetro `hInst` (escopo instância): as peças
 * nascem em z = hInst, então a instância colocada em z = 0 já fica na altura de instalação, e o `z` da instância
 * sobe tudo por cima. Louça branca é `mat_ceramica`; plástico preto, `mat_preto`; branco de eletrodoméstico,
 * `mat_eletro`; metal, `mat_metal` (os acabamentos do 3D vêm de `acabamentos.ts`).
 */

const CE = 'mat_ceramica';
const EL = 'mat_eletro';
const ME = 'mat_metal';
const PR = 'mat_preto';

// ───────────────────────── hidrossanitário ─────────────────────────

export const FAMILIA_VASO_SANITARIO: Familia = nova({
  id: 'fam_vaso_sanitario',
  nome: 'Toilet',
  categoria: 'loucas',
  disciplina: 'hidrossanitario',
  descricao: 'Close-coupled toilet made of blocks: bowl with seat at the front and a solid cistern behind. No curves or trap (these will come from an imported block). Nominal 0.36 × 0.70 × 0.40 m.',
  etiqueta: 'louca',
  parametros: [
    comprimento('L', 'Width', 360, 320, 420, 5),
    comprimento('P', 'Depth', 700, 600, 800, 5),
    comprimento('A', 'Total height (with the cistern)', 400, 350, 450, 5),
    comprimento('hB', 'Bowl height', 200, 160, 240, 5),
  ],
  pecas: [
    bloco('bacia', 'Bowl', '0', '0', '0', 'L', 'P * 0.65', 'hB', CE),
    bloco('assento', 'Seat', '0', '0', 'hB', 'L', 'P * 0.65', '15', EL),
    bloco('caixa', 'Close-coupled cistern', '0', 'P * 0.65', '0', 'L', 'P * 0.35', 'A', CE),
  ],
  tipos: [
    { id: 'vaso360', nome: 'Toilet 360 × 700 × 400', valores: { L: 360, P: 700, A: 400, hB: 200 } },
    { id: 'compacto', nome: 'Compact toilet 340 × 650 × 380', valores: { L: 340, P: 650, A: 380, hB: 190 } },
    { id: 'conforto', nome: 'Comfort-height toilet 400 × 750 × 420', valores: { L: 400, P: 750, A: 420, hB: 210 } },
  ],
  tipoPadrao: 'vaso360',
});

export const FAMILIA_LAVATORIO: Familia = nova({
  id: 'fam_lavatorio',
  nome: 'Wall-hung basin',
  categoria: 'loucas',
  disciplina: 'hidrossanitario',
  descricao: 'Wall-hung ceramic basin made of flat sheets (bottom and four walls, like the stainless sink). The mounting height goes in `hInst` (floor → bottom of basin); the trap is not modelled.',
  hospedagem: 'parede',
  etiqueta: 'louca',
  parametros: [
    comprimento('L', 'Width', 500, 400, 600, 5),
    comprimento('P', 'Depth', 400, 300, 500, 5),
    comprimento('A', 'Basin height', 150, 120, 200, 5),
    comprimento('hInst', 'Mounting height (floor → bottom of basin)', 850, 0, 1200, 10),
    comprimento('e', 'Wall thickness', 8, 5, 15, 1),
    material('material', 'Material', CE),
  ],
  pecas: [
    chapaZ('fundo', 'Basin bottom', 'base', 'e', 'e', 'hInst', 'L - 2 * e', 'P - 2 * e', 'e', 'material'),
    placaY('frente', 'Front wall', 'painel', '0', '0', 'hInst', 'L', 'A', 'e', 'material'),
    placaY('traseira', 'Back wall', 'painel', '0', 'P - e', 'hInst', 'L', 'A', 'e', 'material'),
    placaX('esquerda', 'Left wall', 'lateral', '0', 'e', 'hInst', 'P - 2 * e', 'A', 'e', 'material'),
    placaX('direita', 'Right wall', 'lateral', 'L - e', 'e', 'hInst', 'P - 2 * e', 'A', 'e', 'material'),
  ],
  tipos: [
    { id: 'lav50', nome: 'Basin 500 × 400 × 150 (0.85 m)', valores: { L: 500, P: 400, A: 150, hInst: 850, e: 8 } },
    { id: 'lav60', nome: 'Basin 600 × 450 × 160 (0.85 m)', valores: { L: 600, P: 450, A: 160, hInst: 850, e: 8 } },
    { id: 'lav45', nome: 'Basin 450 × 350 × 140 (0.80 m)', valores: { L: 450, P: 350, A: 140, hInst: 800, e: 8 } },
  ],
  tipoPadrao: 'lav50',
});

export const FAMILIA_RALO: Familia = nova({
  id: 'fam_ralo',
  nome: 'Floor waste',
  categoria: 'loucas',
  disciplina: 'hidrossanitario',
  descricao: 'Square-style floor waste: square stainless flange set into the floor with a round grate (64-sided polygon) on top. Total height 15 to 30 mm.',
  etiqueta: 'louca',
  parametros: [
    comprimento('L', 'Width', 100, 80, 150, 5),
    comprimento('P', 'Depth', 100, 80, 150, 5),
    comprimento('A', 'Total height', 20, 15, 30, 1),
    derivado('gD', 'Grate diameter', 'min(L, P) - 30'),
  ],
  pecas: [
    bloco('corpo', 'Flange', '0', '0', '0', 'L', 'P', '8', ME),
    bloco('grelha', 'Grate', '(L - gD) / 2', '(P - gD) / 2', '8', 'gD', 'gD', 'A - 8', ME, { contorno: contornoElipse('gD', 'gD') }),
  ],
  tipos: [
    { id: 'ralo100', nome: 'Floor waste 100 × 100 × 20', valores: { L: 100, P: 100, A: 20 } },
    { id: 'ralo150', nome: 'Floor waste 150 × 150 × 20', valores: { L: 150, P: 150, A: 20 } },
    { id: 'ralo100baixo', nome: 'Low floor waste 100 × 100 × 15', valores: { L: 100, P: 100, A: 15 } },
  ],
  tipoPadrao: 'ralo100',
});

// ───────────────────────── elétrico ─────────────────────────

export const FAMILIA_TOMADA: Familia = nova({
  id: 'fam_tomada',
  nome: 'Power point',
  categoria: 'equipamento',
  disciplina: 'eletrico',
  descricao: 'Power point made of blocks: white plate at the front (y = 0) and black body behind. The mounting height (floor → bottom of the outlet) goes in `hInst`, an instance parameter: 0.30 m low and 1.20 m mid.',
  hospedagem: 'parede',
  etiqueta: 'equipamento',
  parametros: [
    comprimento('L', 'Width', 80, 70, 120, 5),
    comprimento('P', 'Depth', 50, 30, 70, 5),
    comprimento('A', 'Height', 80, 60, 120, 5),
    comprimento('hInst', 'Mounting height (floor → bottom)', 300, 0, 2000, 10),
  ],
  pecas: [
    placaY('placa', 'Plate', 'painel', '0', '0', 'hInst', 'L', 'A', '5', EL),
    bloco('corpo', 'Body', '10', '5', 'hInst + 10', 'L - 20', 'P - 5', 'A - 20', PR),
  ],
  tipos: [
    { id: 'baixa300', nome: 'Low power point 80 × 50 × 80 (0.30 m)', valores: { L: 80, P: 50, A: 80, hInst: 300 } },
    { id: 'media1200', nome: 'Mid power point 80 × 50 × 80 (1.20 m)', valores: { L: 80, P: 50, A: 80, hInst: 1200 } },
    { id: 'dupla', nome: 'Double power point 115 × 50 × 115 (1.20 m)', valores: { L: 115, P: 50, A: 115, hInst: 1200 } },
  ],
  tipoPadrao: 'baixa300',
});

export const FAMILIA_INTERRUPTOR: Familia = nova({
  id: 'fam_interruptor',
  nome: 'Light switch',
  categoria: 'equipamento',
  disciplina: 'eletrico',
  descricao: 'Light switch made of blocks: raised rocker at the front (y = 0), white plate and black body behind. The mounting height (floor → bottom) goes in `hInst`, an instance parameter; 1.30 m is the default.',
  hospedagem: 'parede',
  etiqueta: 'equipamento',
  parametros: [
    comprimento('L', 'Width', 80, 70, 100, 5),
    comprimento('P', 'Depth', 50, 30, 70, 5),
    comprimento('A', 'Height', 80, 60, 120, 5),
    comprimento('hInst', 'Mounting height (floor → bottom)', 1300, 0, 2000, 10),
    derivado('tW', 'Rocker width', 'L - 30'),
    derivado('tH', 'Rocker height', 'min(50, A - 20)'),
  ],
  pecas: [
    bloco('tecla', 'Rocker', '(L - tW) / 2', '0', 'hInst + (A - tH) / 2', 'tW', '8', 'tH', EL),
    placaY('placa', 'Plate', 'painel', '0', '8', 'hInst', 'L', 'A', '5', EL),
    bloco('corpo', 'Body', '10', '13', 'hInst + 10', 'L - 20', 'P - 13', 'A - 20', PR),
  ],
  tipos: [
    { id: 'padrao', nome: 'Switch 1 gang 80 × 50 × 80 (1.30 m)', valores: { L: 80, P: 50, A: 80, hInst: 1300 } },
    { id: 'duplo', nome: 'Switch 2 gang 100 × 50 × 80 (1.30 m)', valores: { L: 100, P: 50, A: 80, hInst: 1300 } },
    { id: 'rebaixado', nome: 'Low switch 80 × 50 × 80 (0.90 m)', valores: { L: 80, P: 50, A: 80, hInst: 900 } },
  ],
  tipoPadrao: 'padrao',
});

export const FAMILIA_LUMINARIA_TETO: Familia = nova({
  id: 'fam_luminaria_teto',
  nome: 'Ceiling light',
  categoria: 'equipamento',
  disciplina: 'eletrico',
  descricao: 'Ceiling oyster light made of blocks: metal base and white diffuser below. The mounting height (floor → bottom of the light) goes in `hInst`; 2.70 m is the default ceiling height.',
  hospedagem: 'parede',
  etiqueta: 'equipamento',
  parametros: [
    comprimento('L', 'Width', 300, 100, 1200, 10),
    comprimento('P', 'Depth', 300, 100, 600, 10),
    comprimento('A', 'Total height', 60, 40, 120, 5),
    comprimento('hInst', 'Mounting height (floor → bottom of the light)', 2700, 0, 4000, 10),
  ],
  pecas: [
    chapaZ('base', 'Base', 'base', '0', '0', 'hInst', 'L', 'P', '10', ME),
    bloco('difusor', 'Diffuser', '15', '15', 'hInst + 10', 'L - 30', 'P - 30', 'A - 10', EL),
  ],
  tipos: [
    { id: 'plafon30', nome: 'Oyster light 300 × 300 × 60 (2.70 m)', valores: { L: 300, P: 300, A: 60, hInst: 2700 } },
    { id: 'plafon60', nome: 'Oyster light 600 × 600 × 70 (2.70 m)', valores: { L: 600, P: 600, A: 70, hInst: 2700 } },
    { id: 'linear120', nome: 'Linear 1200 × 150 × 60 (2,70 m)', valores: { L: 1200, P: 150, A: 60, hInst: 2700 } },
  ],
  tipoPadrao: 'plafon30',
});

export const FAMILIA_QUADRO_DISTRIBUICAO: Familia = nova({
  id: 'fam_quadro_distribuicao',
  nome: 'Switchboard',
  categoria: 'equipamento',
  disciplina: 'eletrico',
  descricao: 'Switchboard made of blocks: sheet-metal box with a closed door at the front (y = 0); the busbar and breakers inside are not modelled. Nominal 0.40 × 0.12 × 0.50 m (12 breakers).',
  hospedagem: 'parede',
  etiqueta: 'equipamento',
  parametros: [
    comprimento('L', 'Width', 400, 300, 600, 10),
    comprimento('P', 'Depth', 120, 80, 200, 10),
    comprimento('A', 'Height', 500, 300, 800, 10),
  ],
  pecas: [
    placaY('porta', 'Port', 'painel', '0', '0', '0', 'L', 'A', '3', EL),
    bloco('corpo', 'Body', '0', '3', '0', 'L', 'P - 3', 'A', EL),
  ],
  tipos: [
    { id: 'quadro12', nome: 'Switchboard 12 breakers 400 × 120 × 500', valores: { L: 400, P: 120, A: 500 } },
    { id: 'quadro8', nome: 'Switchboard 8 breakers 300 × 100 × 400', valores: { L: 300, P: 100, A: 400 } },
    { id: 'quadro24', nome: 'Switchboard 24 breakers 500 × 150 × 700', valores: { L: 500, P: 150, A: 700 } },
  ],
  tipoPadrao: 'quadro12',
});

// ───────────────────────── HVAC ─────────────────────────

export const FAMILIA_DIFUSOR_TETO: Familia = nova({
  id: 'fam_difusor_teto',
  nome: 'Ceiling diffuser',
  categoria: 'equipamento',
  disciplina: 'hvac',
  descricao: 'Air diffuser made of blocks: square face ring and sheet-metal plenum above. The mounting height (floor → diffuser face) goes in `hInst`; 2.70 m is the default. Ducts are not modelled.',
  hospedagem: 'parede',
  etiqueta: 'equipamento',
  parametros: [
    comprimento('L', 'Width', 600, 250, 900, 10),
    comprimento('P', 'Depth', 600, 250, 900, 10),
    comprimento('A', 'Total height', 150, 100, 250, 5),
    comprimento('hInst', 'Mounting height (floor → diffuser face)', 2700, 0, 4000, 10),
  ],
  pecas: [
    chapaZ('aro', 'Ring', 'base', '0', '0', 'hInst', 'L', 'P', '10', ME),
    bloco('plenum', 'Plenum', '100', '100', 'hInst + 10', 'L - 200', 'P - 200', 'A - 10', ME),
  ],
  tipos: [
    { id: 'difusor600', nome: 'Diffuser 600 × 600 × 150 (2.70 m)', valores: { L: 600, P: 600, A: 150, hInst: 2700 } },
    { id: 'difusor450', nome: 'Diffuser 450 × 450 × 150 (2.70 m)', valores: { L: 450, P: 450, A: 150, hInst: 2700 } },
    { id: 'difusor300', nome: 'Diffuser 300 × 300 × 120 (2.70 m)', valores: { L: 300, P: 300, A: 120, hInst: 2700 } },
  ],
  tipoPadrao: 'difusor600',
});

/** Famílias de exemplo por disciplina (ficha 3.4b): 3 de hidrossanitário, 4 de elétrico e 1 de HVAC. */
export const DISCIPLINAS_EXEMPLO: Familia[] = [
  FAMILIA_VASO_SANITARIO, FAMILIA_LAVATORIO, FAMILIA_RALO, FAMILIA_TOMADA, FAMILIA_INTERRUPTOR, FAMILIA_LUMINARIA_TETO, FAMILIA_QUADRO_DISTRIBUICAO, FAMILIA_DIFUSOR_TETO,
];
