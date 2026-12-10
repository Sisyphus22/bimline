import type { Familia, Peca, Parametro } from '../tipos.ts';
import { bloco, booleano, comprimento, contornoElipse, derivado, enumerado, nova } from './novosApoio.ts';

/*
 * Assentos da Biblioteca: cadeira de jantar, cadeira com braços, banqueta de bancada, banco corrido e puff quadrado. Estrutura
 * reta em chapas e prismas; o assento redondo da banqueta é um polígono de 64 lados. Não há estofado curvo. Medidas em mm,
 * assento da cadeira a 450 mm.
 */

const M = 'madeira_macica';
const E = 'mat_estofado';
const ASSENTOS: ReadonlyArray<readonly [string, string]> = [['madeira', 'Timber'], ['estofado', 'Upholstered']];

function cadeira(bracos: boolean): Familia {
  const pecas: Peca[] = [
    bloco('perna1', 'Front left leg', '0', '0', '0', '40', '40', 'hP', M),
    bloco('perna2', 'Front right leg', 'L - 40', '0', '0', '40', '40', 'hP', M),
    bloco('perna3', 'Back left leg', '0', 'P - 40', '0', '40', '40', 'hP', M),
    bloco('perna4', 'Back right leg', 'L - 40', 'P - 40', '0', '40', '40', 'hP', M),
    bloco('assento', 'Timber seat', '0', '0', 'hA - 30', 'L', 'P', '30', M, { papel: 'bloco', quando: 'assento == "madeira"' }),
    bloco('baseEstofada', 'Upholstered seat base', '0', '0', 'hA - 48', 'L', 'P', '18', M, { quando: 'assento == "estofado"' }),
    bloco('almofada', 'Seat cushion', '0', '0', 'hA - 30', 'L', 'P', '30', E, { quando: 'assento == "estofado"' }),
    bloco('montante1', 'Back left post', '0', 'P - 40', 'hA', '40', '40', 'A - hA', M),
    bloco('montante2', 'Back right post', 'L - 40', 'P - 40', 'hA', '40', '40', 'A - hA', M),
    bloco('encosto', 'Butt', '40', 'P - 30', 'hA + 100', 'L - 80', '20', 'A - hA - 160', M),
    bloco('travessaTopo', 'Backrest rail', '40', 'P - 40', 'A - 60', 'L - 80', '40', '60', M),
  ];
  if (bracos) {
    pecas.push(
      bloco('apoioE', 'Left armrest', '0', '0', 'hA', '40', '40', '200', M),
      bloco('apoioD', 'Right armrest', 'L - 40', '0', 'hA', '40', '40', '200', M),
      bloco('bracoE', 'Left arm', '0', '0', 'hA + 200', '50', 'P - 40', '30', M),
      bloco('bracoD', 'Right arm', 'L - 50', '0', 'hA + 200', '50', 'P - 40', '30', M),
    );
  }
  const parametros: Parametro[] = [
    comprimento('L', 'Width', bracos ? 580 : 450, bracos ? 520 : 380, bracos ? 700 : 560),
    comprimento('A', 'Total height', 900, 800, 1100),
    comprimento('P', 'Depth', bracos ? 540 : 460, 400, 620),
    comprimento('hA', 'Seat height', 450, 400, 500),
    enumerado('assento', 'Seat', 'madeira', ASSENTOS),
    derivado('hP', 'Leg height', 'assento == "madeira" ? hA - 30 : hA - 48'),
  ];
  return nova({
    id: bracos ? 'fam_cadeira_bracos' : 'fam_cadeira',
    nome: bracos ? 'Armchair' : 'Dining chair',
    categoria: 'mobiliario',
    descricao: bracos
      ? 'Straight timber-frame chair with arms (seat at 450 mm), timber or upholstered seat. No curved upholstery: the shapes are straight.'
      : 'Straight timber-frame dining chair, seat at 450 mm, timber or upholstered, with a slat backrest and rail.',
    parametros,
    pecas,
    ferragens: [{ id: 'cavilha', nome: 'Cavilha 8 × 30', quantidade: '16' }, { id: 'pe', nome: 'Adjustable foot', quantidade: '4' }],
    tipos: bracos
      ? [
        { id: 'bracos', nome: 'With arms (580 × 540)', valores: { L: 580, P: 540, A: 900 } },
        { id: 'bracos_estofada', nome: 'Upholstered with arms', valores: { L: 600, P: 560, A: 920, assento: 'estofado' } },
      ]
      : [
        { id: 'jantar', nome: 'Dining chair (450 × 460)', valores: { L: 450, P: 460, A: 900 } },
        { id: 'estofada', nome: 'Upholstered chair', valores: { L: 460, P: 470, A: 920, assento: 'estofado' } },
        { id: 'compacta', nome: 'Compact chair', valores: { L: 400, P: 420, A: 850 } },
      ],
    tipoPadrao: bracos ? 'bracos' : 'jantar',
  });
}

export const FAMILIA_CADEIRA: Familia = cadeira(false);
export const FAMILIA_CADEIRA_BRACOS: Familia = cadeira(true);

export const FAMILIA_BANQUETA: Familia = nova({
  id: 'fam_banqueta',
  nome: 'Counter stool',
  categoria: 'mobiliario',
  descricao: 'Straight-frame bar stool with a square or round seat (64-sided polygon), 4 legs and footrest rails.',
  parametros: [
    comprimento('L', 'Width', 380, 300, 480),
    comprimento('A', 'Seat height', 650, 550, 800),
    comprimento('P', 'Depth', 380, 300, 480),
    enumerado('assento', 'Seat', 'quadrado', [['quadrado', 'Square'], ['redondo', 'Round']]),
    derivado('ix', 'Leg setback X', 'L * 0.12'),
    derivado('iy', 'Leg setback Y', 'P * 0.12'),
    derivado('zT', 'Rail height', 'A * 0.35'),
  ],
  pecas: [
    bloco('assentoQ', 'Square seat', '0', '0', 'A - 40', 'L', 'P', '40', M, { quando: 'assento == "quadrado"' }),
    bloco('assentoR', 'Round seat', '0', '0', 'A - 40', 'L', 'P', '40', M, { quando: 'assento == "redondo"', contorno: contornoElipse('L', 'P') }),
    bloco('perna1', 'Front left leg', 'ix', 'iy', '0', '36', '36', 'A - 40', M),
    bloco('perna2', 'Front right leg', 'L - ix - 36', 'iy', '0', '36', '36', 'A - 40', M),
    bloco('perna3', 'Back left leg', 'ix', 'P - iy - 36', '0', '36', '36', 'A - 40', M),
    bloco('perna4', 'Back right leg', 'L - ix - 36', 'P - iy - 36', '0', '36', '36', 'A - 40', M),
    bloco('travF', 'Front rail', 'ix + 36', 'iy', 'zT', 'L - 2 * ix - 72', '18', '18', M),
    bloco('travT', 'Back rail', 'ix + 36', 'P - iy - 18', 'zT', 'L - 2 * ix - 72', '18', '18', M),
    bloco('travE', 'Left rail', 'ix', 'iy + 36', 'zT', '18', 'P - 2 * iy - 72', '18', M),
    bloco('travD', 'Right rail', 'L - ix - 18', 'iy + 36', 'zT', '18', 'P - 2 * iy - 72', '18', M),
  ],
  ferragens: [{ id: 'cavilha', nome: 'Cavilha 8 × 30', quantidade: '16' }, { id: 'pe', nome: 'Adjustable foot', quantidade: '4' }],
  tipos: [
    { id: 'balcao', nome: 'Counter stool (650)', valores: { A: 650 } },
    { id: 'bancada_alta', nome: 'Tall counter stool (750)', valores: { A: 750 } },
    { id: 'redonda', nome: 'Round stool (650)', valores: { A: 650, assento: 'redondo' } },
  ],
  tipoPadrao: 'balcao',
});

export const FAMILIA_BANCO_CORRIDO: Familia = nova({
  id: 'fam_banco_corrido',
  nome: 'Long bench',
  categoria: 'mobiliario',
  descricao: 'Long bench (dining table, hall or shoe bench) with a 450 mm seat on two side panels and a rail; optional backrest when the height is over 550 mm.',
  parametros: [
    comprimento('L', 'Length', 1500, 800, 2600),
    comprimento('A', 'Total height', 450, 450, 950),
    comprimento('P', 'Depth', 350, 300, 500),
    booleano('encosto', 'Butt', false),
    derivado('hA', 'Seat height', '450'),
    derivado('pAss', 'Seat depth', 'encosto && A > hA + 100 ? P - 40 : P'),
  ],
  pecas: [
    bloco('assento', 'Seat', '0', '0', 'hA - 40', 'L', 'pAss', '40', M),
    bloco('encostoP', 'Butt', '0', 'P - 40', 'hA - 40', 'L', '40', 'A - hA + 40', M, { quando: 'encosto && A > hA + 100' }),
    { id: 'lateralE', nome: 'Left side panel', papel: 'lateral', eixo: 'x', origem: ['60', '40', '0'], tamanho: ['P - 80', 'hA - 40'], espessura: '40', material: M, veio: 'livre' },
    { id: 'lateralD', nome: 'Right side panel', papel: 'lateral', eixo: 'x', origem: ['L - 100', '40', '0'], tamanho: ['P - 80', 'hA - 40'], espessura: '40', material: M, veio: 'livre' },
    bloco('travessa', 'Rail', '100', 'P - 90', 'hA - 120', 'L - 200', '30', '80', M),
  ],
  ferragens: [{ id: 'cavilha', nome: 'Cavilha 8 × 30', quantidade: '12' }, { id: 'minifix', nome: 'Parafuso minifix', quantidade: '4' }],
  tipos: [
    { id: 'banco150', nome: 'Bench 1.50 m (1500 × 350)', valores: { L: 1500, P: 350, A: 450 } },
    { id: 'banco_encosto', nome: 'Bench with backrest (1800 × 450)', valores: { L: 1800, P: 450, A: 850, encosto: true } },
    { id: 'banco100', nome: 'Short bench 1.00 m', valores: { L: 1000, P: 350, A: 450 } },
  ],
  tipoPadrao: 'banco150',
});

export const FAMILIA_PUFF: Familia = nova({
  id: 'fam_puff',
  nome: 'Square ottoman',
  categoria: 'mobiliario',
  descricao: 'Square upholstered ottoman with chamfered corners on a recessed timber base. Straight shapes, no curved upholstery.',
  parametros: [
    comprimento('L', 'Width', 450, 350, 700),
    comprimento('A', 'Height', 420, 300, 500),
    comprimento('P', 'Depth', 450, 350, 700),
    derivado('c', 'Corner chamfer', 'min(L, P) * 0.08'),
  ],
  pecas: [
    bloco('base', 'Timber base', '25', '25', '0', 'L - 50', 'P - 50', '40', M),
    bloco('corpo', 'Upholstered body', '0', '0', '40', 'L', 'P', 'A - 40', E, {
      contorno: { tipo: 'poligono', pontos: [['c', '0'], ['L - c', '0'], ['L', 'c'], ['L', 'P - c'], ['L - c', 'P'], ['c', 'P'], ['0', 'P - c'], ['0', 'c']] },
    }),
  ],
  ferragens: [{ id: 'cavilha', nome: 'Cavilha 8 × 30', quantidade: '4' }],
  tipos: [
    { id: 'puff45', nome: 'Ottoman 450 × 450', valores: { L: 450, P: 450, A: 420 } },
    { id: 'puff60', nome: 'Ottoman 600 × 600', valores: { L: 600, P: 600, A: 400 } },
    { id: 'puff_retangular', nome: 'Rectangular ottoman 700 × 400', valores: { L: 700, P: 400, A: 380 } },
  ],
  tipoPadrao: 'puff45',
});

export const ASSENTOS_NOVOS: Familia[] = [FAMILIA_CADEIRA, FAMILIA_CADEIRA_BRACOS, FAMILIA_BANQUETA, FAMILIA_BANCO_CORRIDO, FAMILIA_PUFF];
