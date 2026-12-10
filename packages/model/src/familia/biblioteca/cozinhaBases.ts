import type { Aninhado, Familia, Ferragem, Peca, Tipo } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, derivado, enumerado, familia, FITA, inteiro } from './cozinhaComum.ts';

/*
 * Bases de cozinha (ficha E7-cozinha): gavetas, pia e cooktop. Carcaça de laterais sobre base, tampo e fundo encaixado;
 * medidas em milímetros. As folgas e a montagem são PROPOSTAS do Bimline, a validar com marceneiro (ADR 0049 R5).
 */

const TAMPAS = [
  { valor: 'sem', rotulo: 'No top' },
  { valor: 'comum', rotulo: 'Standard (25 mm)' },
  { valor: 'engrossado', rotulo: 'Engrossado (38 mm)' },
];

const PARAMETROS_BASE = [
  comprimento('L', 'Width', 800, 250, 2400, 10),
  comprimento('A', 'Height', 720, 450, 1400, 10),
  comprimento('P', 'Depth', 560, 250, 950, 10),
  comprimento('rodape', 'Kickboard height', 100, 80, 120, 10, 'tipo'),
  chapaCorpo(),
  enumerado('tampo', 'Top', 'comum', TAMPAS),
];

const DERIVADOS_BASE = [
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('tampoEsp', 'Top thickness', 'tampo == "sem" ? 0 : (tampo == "comum" ? 25 : 38)'),
  derivado('hCorpo', 'Carcass height', 'A - tampoEsp'),
  derivado('zBase', 'Base top height', 'rodape + esp'),
  derivado('vao', 'Usable inner space', 'hCorpo - zBase'),
  derivado('yFundo', 'Back front face (Y)', 'P - 21'),
  derivado('li', 'Inner width', 'L - 2 * esp'),
  derivado('pg', 'Drawer depth', 'P - 30'),
];

export const PECAS_BASE: Peca[] = [
  { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zBase'], tamanho: ['P', 'hCorpo - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
  { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zBase'], tamanho: ['P', 'hCorpo - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
  { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['0', '0', 'rodape'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
  { id: 'trF', nome: 'Front rail', papel: 'travessa', eixo: 'z', origem: ['esp', '0', 'hCorpo - esp'], tamanho: ['L - 2 * esp', '80'], espessura: 'esp', material: 'corpo', veio: 'a' },
  { id: 'trT', nome: 'Back rail', papel: 'travessa', eixo: 'z', origem: ['esp', 'yFundo - 80', 'hCorpo - esp'], tamanho: ['L - 2 * esp', '80'], espessura: 'esp', material: 'corpo', veio: 'a' },
  { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'yFundo', 'zBase'], tamanho: ['L - 2 * esp', 'hCorpo - zBase'], espessura: '6', material: 'mat_fundo', veio: 'livre' },
  { id: 'rodap', nome: 'Kickboard', papel: 'rodape', eixo: 'y', origem: ['esp', '50', '0'], tamanho: ['L - 2 * esp', 'rodape'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a', quando: 'rodape > 0' },
  { id: 'tampo', nome: 'Top', papel: 'tampo', eixo: 'z', origem: ['0', '-20', 'hCorpo'], tamanho: ['L', 'P + 20'], espessura: 'tampoEsp', material: 'mat_tampo', fita: { n: FITA }, veio: 'a', quando: 'tampo != "sem"' },
];

const TIPOS_GAVETAS: Tipo[] = [
  { id: 'G60', nome: 'Base 60 (3 drawers)', valores: { L: 600 } },
  { id: 'G80', nome: 'Base 80 (3 drawers)', valores: { L: 800 } },
  { id: 'G100', nome: 'Base 100 (3 drawers)', valores: { L: 1000 } },
];

const GAVETAS: Aninhado[] = [
  {
    id: 'gaveta',
    nome: 'Drawer',
    familiaId: 'fam_gaveta',
    valores: { L: 'li', A: 'hG', P: 'pg' },
    origem: ['esp', '0', 'zBase + (i - 1) * hG'],
    repetir: '3',
  },
];

const FERRAGENS_GAVETAS: Ferragem[] = [
  { id: 'corredica', nome: 'Telescopic runner', quantidade: '3' },
  { id: 'puxador', nome: 'Handle', quantidade: '3' },
];

/** Base com carcaça completa e três gavetas empilhadas (módulos `fam_gaveta`). */
export const FAMILIA_BASE_GAVETAS: Familia = familia({
  id: 'fam_base_gavetas',
  nome: 'Drawer base',
  descricao: 'Kitchen base unit with a full carcass and three stacked drawers on telescopic runners.',
  parametros: [...PARAMETROS_BASE, ...DERIVADOS_BASE, derivado('hG', 'Height of each drawer', 'floor(vao / 3)')],
  pecas: PECAS_BASE,
  aninhados: GAVETAS,
  ferragens: FERRAGENS_GAVETAS,
  conectores: conectoresDe('base'),
  tipos: TIPOS_GAVETAS,
  tipoPadrao: 'G80',
});

const PARAMETROS_PIA = [
  comprimento('L', 'Width', 800, 250, 2400, 10),
  comprimento('A', 'Height', 720, 400, 1400, 10),
  comprimento('P', 'Depth', 560, 250, 950, 10),
  comprimento('cubaL', 'Basin width', 500, 400, 600, 10, 'tipo'),
  comprimento('cubaP', 'Basin depth', 400, 350, 450, 10, 'tipo'),
  comprimento('rodape', 'Kickboard height', 100, 80, 120, 10, 'tipo'),
  chapaCorpo(),
  inteiro('nPortas', 'Doors', 2, 0, 2),
];

const DERIVADOS_PIA = [
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('zBase', 'Base top height', 'rodape + esp'),
  derivado('hCorpo', 'Carcass height', 'A - 25'),
  derivado('yFundo', 'Back front face (Y)', 'P - 21'),
  derivado('cubaLUsada', 'Cut-out usable width', 'clamp(cubaL, 100, L - 40)'),
  derivado('cubaPUsada', 'Cut-out usable depth', 'clamp(cubaP, 100, P - 20)'),
];

const PECAS_PIA: Peca[] = [
  { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zBase'], tamanho: ['P', 'hCorpo - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
  { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zBase'], tamanho: ['P', 'hCorpo - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
  { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['0', '0', 'rodape'], tamanho: ['L', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
  { id: 'trF', nome: 'Front rail', papel: 'travessa', eixo: 'z', origem: ['esp', '0', 'hCorpo - esp'], tamanho: ['L - 2 * esp', '80'], espessura: 'esp', material: 'corpo', veio: 'a' },
  { id: 'trT', nome: 'Back rail', papel: 'travessa', eixo: 'z', origem: ['esp', 'yFundo - 80', 'hCorpo - esp'], tamanho: ['L - 2 * esp', '80'], espessura: 'esp', material: 'corpo', veio: 'a' },
  { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'yFundo', 'zBase'], tamanho: ['L - 2 * esp', 'hCorpo - zBase'], espessura: '6', material: 'mat_fundo', veio: 'livre' },
  { id: 'porta', nome: 'Port', papel: 'porta', eixo: 'y', origem: ['(i - 1) * (L / nPortas) + 2', '-18', 'rodape + 2'], tamanho: ['L / nPortas - 4', 'hCorpo - rodape - 4'], espessura: '18', material: 'mat_porta', fita: { n: FITA, s: FITA, l: FITA, o: FITA }, veio: 'b', repetir: 'nPortas', quando: 'nPortas > 0' },
  { id: 'puxador', nome: 'Profile handle', papel: 'generica', eixo: 'y', origem: ['i == 1 ? (nPortas == 1 ? L - 28 : L / nPortas - 26) : (i - 1) * (L / nPortas) + 14', '-30', 'hCorpo - 20 - min(180, max(60, hCorpo - rodape - 40))'], tamanho: ['12', 'min(180, max(60, hCorpo - rodape - 40))'], espessura: '12', material: 'mat_metal', repetir: 'nPortas', quando: 'nPortas > 0' },
  { id: 'rodap', nome: 'Kickboard', papel: 'rodape', eixo: 'y', origem: ['esp', '50', '0'], tamanho: ['L - 2 * esp', 'rodape'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a', quando: 'rodape > 0' },
  {
    id: 'tampo',
    nome: 'Top with sink cut-out',
    papel: 'tampo',
    eixo: 'z',
    origem: ['0', '-20', 'hCorpo'],
    tamanho: ['L', 'P + 20'],
    espessura: '25',
    material: 'mat_tampo',
    fita: { n: FITA },
    veio: 'a',
    usinagens: [
      {
        id: 'cuba',
        tipo: 'recorte',
        face: 'b',
        posicao: ['(L - cubaLUsada) / 2', '(P + 20 - cubaPUsada) / 2'],
        largura: 'cubaPUsada',
        comprimento: 'cubaLUsada',
        profundidade: '10',
      },
    ],
  },
];

const TIPOS_PIA: Tipo[] = [
  { id: 'P80', nome: 'Sink base 80', valores: { L: 800 } },
  { id: 'P100', nome: 'Sink base 100', valores: { L: 1000 } },
  { id: 'P120', nome: 'Sink base 120', valores: { L: 1200 } },
];

/** Base de pia com duas portas e tampo recortado para a cuba. */
export const FAMILIA_BASE_PIA: Familia = familia({
  id: 'fam_base_pia',
  nome: 'Sink base',
  descricao: 'Kitchen base unit with two doors, no shelf, and a top cut out for the sink.',
  parametros: [...PARAMETROS_PIA, ...DERIVADOS_PIA],
  pecas: PECAS_PIA,
  ferragens: [
    { id: 'dobradica', nome: 'Hinge', quantidade: '(hCorpo - rodape - 4 <= 900 ? 2 : hCorpo - rodape - 4 <= 1600 ? 3 : hCorpo - rodape - 4 <= 2200 ? 4 : 5) * nPortas', quando: 'nPortas > 0' },
    { id: 'puxador', nome: 'Handle', quantidade: 'nPortas', quando: 'nPortas > 0' },
  ],
  conectores: conectoresDe('base'),
  tipos: TIPOS_PIA,
  tipoPadrao: 'P100',
});

const PARAMETROS_COOKTOP = [
  comprimento('L', 'Width', 600, 300, 2400, 10),
  comprimento('A', 'Height', 720, 400, 1400, 10),
  comprimento('P', 'Depth', 560, 250, 950, 10),
  comprimento('recorteL', 'Cut-out width', 560, 460, 560, 10, 'tipo'),
  comprimento('recorteP', 'Cut-out depth', 490, 390, 490, 10, 'tipo'),
  comprimento('rodape', 'Kickboard height', 100, 80, 120, 10, 'tipo'),
  chapaCorpo(),
];

const DERIVADOS_COOKTOP = [
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('hCorpo', 'Carcass height', 'A - 25'),
  derivado('zBase', 'Base top height', 'rodape + esp'),
  derivado('vao', 'Usable inner space', 'hCorpo - zBase'),
  derivado('yFundo', 'Back front face (Y)', 'P - 21'),
  derivado('li', 'Inner width', 'L - 2 * esp'),
  derivado('pg', 'Drawer depth', 'P - 30'),
  derivado('gavA', 'Large drawer height', 'min(250, vao - 20)'),
  derivado('recorteLUsada', 'Cut-out usable width', 'clamp(recorteL, 100, L - 40)'),
  derivado('recortePUsada', 'Cut-out usable depth', 'clamp(recorteP, 100, P - 20)'),
];

const PECAS_COOKTOP: Peca[] = PECAS_BASE.map((p) =>
  p.id === 'tampo'
    ? {
        ...p,
        nome: 'Top with cooktop cut-out',
        espessura: '25',
        quando: undefined,
        usinagens: [
          {
            id: 'cooktop',
            tipo: 'recorte',
            face: 'b',
            posicao: ['(L - recorteLUsada) / 2', '(P + 20 - recortePUsada) / 2'],
            largura: 'recortePUsada',
            comprimento: 'recorteLUsada',
            profundidade: '10',
          },
        ],
      }
    : p,
);

const TIPOS_COOKTOP: Tipo[] = [
  { id: 'C60', nome: 'Cooktop base 60', valores: { L: 600 } },
  { id: 'C80', nome: 'Cooktop base 80', valores: { L: 800 } },
];

/** Base de cooktop com gavetão alto, vão livre e tampo recortado. */
export const FAMILIA_BASE_COOKTOP: Familia = familia({
  id: 'fam_base_cooktop',
  nome: 'Cooktop base',
  descricao: 'Kitchen base unit with a tall drawer, open space above and a top cut out for the cooktop.',
  parametros: [...PARAMETROS_COOKTOP, ...DERIVADOS_COOKTOP],
  pecas: PECAS_COOKTOP,
  aninhados: [
    {
      id: 'gavetao',
      nome: 'Large drawer',
      familiaId: 'fam_gaveta',
      tipoId: 'alta',
      valores: { L: 'li', A: 'gavA', P: 'pg' },
      origem: ['esp', '0', 'zBase'],
    },
  ],
  ferragens: [
    { id: 'corredica', nome: 'Telescopic runner', quantidade: '1' },
    { id: 'puxador', nome: 'Handle', quantidade: '1' },
  ],
  conectores: conectoresDe('base'),
  tipos: TIPOS_COOKTOP,
  tipoPadrao: 'C60',
});
