import { FAMILIA_FORMATO, FAMILIA_VERSAO, type Familia, type Parametro } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { booleano, chapaCorpo, comprimento, derivado, FITA, FUNDO_ESP, inteiro } from './dormitorioApoio.ts';

/*
 * Guarda-roupa: módulo alto de porta de abrir e conjunto que repete esse módulo lado a lado. O módulo tem laterais, base, topo,
 * fundo, duas prateleiras, divisória central opcional, barra de cabides e portas. Medidas em mm.
 */

const PARAMETROS_MODULO: Parametro[] = [
  comprimento('L', 'Width', 900, 300, 2400, 10),
  comprimento('A', 'Height', 2400, 1200, 2700, 10),
  comprimento('P', 'Depth', 600, 350, 950, 10),
  chapaCorpo('mdf18'),
  booleano('divisoria', 'Central divider', false),
  inteiro('nPortas', 'Doors', 2, 1, 2),
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('zBase', 'Base top', 'esp'),
  derivado('zTopo', 'Top base', 'A - esp'),
  derivado('vao', 'Inner space', 'zTopo - zBase'),
  derivado('folga', 'Gap between shelves', '(vao - 2 * esp) / 3'),
  derivado('zPrat1', 'Lower shelf', 'zBase + folga'),
  derivado('zPrat2', 'Upper shelf', 'zPrat1 + esp + folga'),
  derivado('xDiv', 'Divider axis', 'L / 2 - esp / 2'),
  derivado('zBarra', 'Hanging rail height', 'zTopo - 80'),
  derivado('portaEsp', 'Door thickness', '18'),
  derivado('fundoEsp', 'Back thickness', `${FUNDO_ESP}`),
];

export const FAMILIA_GUARDA_ROUPA_MODULO: Familia = {
  formato: FAMILIA_FORMATO,
  versao: FAMILIA_VERSAO,
  id: 'fam_guarda_roupa_modulo',
  nome: 'Wardrobe (module)',
  categoria: 'marcenaria',
  descricao: 'Tall wardrobe module with sides, base, top, back, shelves, hanging rail and doors.',
  unidade: 'mm',
  hospedagem: 'nivel',
  origem: 'canto',
  parametros: PARAMETROS_MODULO,
  planos: [
    { id: 'pEsq', nome: 'Left', eixo: 'x', posicao: '0' },
    { id: 'pDir', nome: 'Right', eixo: 'x', posicao: 'L' },
    { id: 'pFrente', nome: 'Front', eixo: 'y', posicao: '0' },
  ],
  pecas: [
    { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', '0'], tamanho: ['P', 'A'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', '0'], tamanho: ['P', 'A'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
    { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['esp', '0', '0'], tamanho: ['L - 2 * esp', 'P - fundoEsp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'topo', nome: 'Top', papel: 'topo', eixo: 'z', origem: ['esp', '0', 'A - esp'], tamanho: ['L - 2 * esp', 'P - fundoEsp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', `P - ${FUNDO_ESP}`, 'esp'], tamanho: ['L - 2 * esp', 'A - 2 * esp'], espessura: `${FUNDO_ESP}`, material: 'mat_fundo', veio: 'livre' },
    { id: 'pratBaixa', nome: 'Lower shelf', papel: 'prateleira', eixo: 'z', origem: ['esp', '0', 'zPrat1'], tamanho: ['L - 2 * esp', 'P - fundoEsp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'pratAlta', nome: 'Upper shelf', papel: 'prateleira', eixo: 'z', origem: ['esp', '0', 'zPrat2'], tamanho: ['L - 2 * esp', 'P - fundoEsp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
    { id: 'divBaixa', nome: 'Lower divider', papel: 'divisoria', eixo: 'x', origem: ['xDiv', '0', 'zBase'], tamanho: ['P - fundoEsp', 'zPrat1 - zBase'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b', quando: 'divisoria' },
    { id: 'divAlta', nome: 'Upper divider', papel: 'divisoria', eixo: 'x', origem: ['xDiv', '0', 'zPrat1 + esp'], tamanho: ['P - fundoEsp', 'zPrat2 - zPrat1 - esp'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b', quando: 'divisoria' },
    { id: 'barra', nome: 'Hanging rail', papel: 'bloco', eixo: 'z', origem: ['esp', '100', 'zBarra'], tamanho: ['L - 2 * esp', '40'], espessura: '30', material: 'corpo', veio: 'a' },
    { id: 'porta', nome: 'Port', papel: 'porta', eixo: 'y', origem: ['(i - 1) * (L / nPortas) + 2', '-portaEsp', '0'], tamanho: ['L / nPortas - 4', 'A'], espessura: 'portaEsp', material: 'mat_porta', fita: { n: FITA, s: FITA, l: FITA, o: FITA }, veio: 'b', repetir: 'nPortas' },
    { id: 'puxador', nome: 'Profile handle', papel: 'generica', eixo: 'y', origem: ['i == 1 ? (nPortas == 1 ? L - 28 : L / nPortas - 26) : (i - 1) * (L / nPortas) + 14', '-portaEsp - 12', 'clamp(A * 0.42, 700, 1050)'], tamanho: ['12', 'min(320, A * 0.25)'], espessura: '12', material: 'mat_metal', repetir: 'nPortas' },
  ],
  aninhados: [],
  ferragens: [
    { id: 'dobradica', nome: 'Hinge', quantidade: '(A <= 900 ? 2 : A <= 1600 ? 3 : A <= 2200 ? 4 : 5) * nPortas' },
    { id: 'puxador', nome: 'Handle', quantidade: 'nPortas' },
    { id: 'pino', nome: 'Shelf pin', quantidade: '4' },
  ],
  conectores: conectoresDe('torre'),
  tipos: [
    { id: 'gr450', nome: 'Module 45 (1 door)', valores: { L: 450, nPortas: 1 } },
    { id: 'gr600', nome: 'Module 60 (1 door)', valores: { L: 600, nPortas: 1 } },
    { id: 'gr900', nome: 'Module 90 (2 doors)', valores: { L: 900, nPortas: 2 } },
    { id: 'gr1200', nome: 'Module 120 (2 doors, with divider)', valores: { L: 1200, nPortas: 2, divisoria: true } },
  ],
  tipoPadrao: 'gr900',
};

const PARAMETROS_CONJUNTO: Parametro[] = [
  comprimento('L', 'Total width', 1800, 300, 7200, 10),
  comprimento('A', 'Height', 2400, 1200, 2700, 10),
  comprimento('P', 'Depth', 600, 350, 950, 10),
  comprimento('larguraModulo', 'Module width', 900, 300, 1600, 10),
  inteiro('nModulos', 'Modules', 2, 1, 6),
  chapaCorpo('mdf18'),
  booleano('divisoria', 'Modules central divider', false),
  derivado('larguraTotal', 'Combined module width', 'nModulos * larguraModulo'),
];

export const FAMILIA_GUARDA_ROUPA_CONJUNTO: Familia = {
  formato: FAMILIA_FORMATO,
  versao: FAMILIA_VERSAO,
  id: 'fam_guarda_roupa_conjunto',
  nome: 'Wardrobe (set)',
  categoria: 'marcenaria',
  descricao: 'Wardrobe set that repeats the tall module side by side, with configurable width and number of modules.',
  unidade: 'mm',
  hospedagem: 'nivel',
  origem: 'canto',
  parametros: PARAMETROS_CONJUNTO,
  planos: [
    { id: 'pEsq', nome: 'Left', eixo: 'x', posicao: '0' },
    { id: 'pDir', nome: 'Right', eixo: 'x', posicao: 'larguraTotal' },
    { id: 'pFrente', nome: 'Front', eixo: 'y', posicao: '0' },
  ],
  pecas: [],
  aninhados: [
    {
      id: 'modulos',
      nome: 'Module',
      familiaId: 'fam_guarda_roupa_modulo',
      valores: {
        L: 'larguraModulo',
        A: 'A',
        P: 'P',
        nPortas: 'larguraModulo >= 850 ? 2 : 1',
        divisoria: 'divisoria',
        corpo: 'corpo',
      },
      origem: ['(i - 1) * larguraModulo', '0', '0'],
      repetir: 'nModulos',
    },
  ],
  ferragens: [],
  conectores: conectoresDe('torre'),
  tipos: [
    { id: 'gc2', nome: 'Set of 2 modules', valores: { nModulos: 2, larguraModulo: 900, L: 1800 } },
    { id: 'gc3', nome: 'Set of 3 narrow modules', valores: { nModulos: 3, larguraModulo: 600, L: 1800 } },
    { id: 'gc4', nome: 'Set of 4 modules', valores: { nModulos: 4, larguraModulo: 900, L: 3600 } },
  ],
  tipoPadrao: 'gc2',
};
