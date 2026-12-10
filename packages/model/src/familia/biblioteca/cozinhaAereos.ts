import type { Familia, Peca, Tipo } from '../tipos.ts';
import { conectoresDe } from './conectores.ts';
import { chapaCorpo, comprimento, derivado, familia, FITA, inteiro } from './cozinhaComum.ts';

/*
 * Armários aéreos de cozinha (ficha E7-cozinha). Ficam suspensos: a cota inferior é `zFixacao` e não há rodapé nem tampo.
 * Medidas em milímetros; as folgas são PROPOSTAS do Bimline, a validar com marceneiro (ADR 0049 R5).
 */

const PECAS_CAIXA = (comPrateleiras: boolean): Peca[] => [
  { id: 'latE', nome: 'Left side', papel: 'lateral', eixo: 'x', origem: ['0', '0', 'zFixacao'], tamanho: ['P', 'A'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
  { id: 'latD', nome: 'Right side', papel: 'lateral', eixo: 'x', origem: ['L - esp', '0', 'zFixacao'], tamanho: ['P', 'A'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'b' },
  { id: 'base', nome: 'Base', papel: 'base', eixo: 'z', origem: ['esp', '0', 'zFixacao'], tamanho: ['L - 2 * esp', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
  { id: 'topo', nome: 'Top', papel: 'topo', eixo: 'z', origem: ['esp', '0', 'zFixacao + A - esp'], tamanho: ['L - 2 * esp', 'P'], espessura: 'esp', material: 'corpo', fita: { n: FITA }, veio: 'a' },
  { id: 'fundo', nome: 'Back', papel: 'fundo', eixo: 'y', origem: ['esp', 'P - 6', 'zFixacao + esp'], tamanho: ['L - 2 * esp', 'A - 2 * esp'], espessura: '6', material: 'mat_fundo', veio: 'livre' },
  ...(comPrateleiras
    ? [{
        id: 'prateleira',
        nome: 'Shelf',
        papel: 'prateleira' as const,
        eixo: 'z' as const,
        origem: ['esp', '0', 'zFixacao + esp + i * (vao - esp * nPrat) / (nPrat + 1) + (i - 1) * esp'] as [string, string, string],
        tamanho: ['L - 2 * esp', 'P - 6'] as [string, string],
        espessura: 'esp',
        material: 'corpo',
        fita: { n: FITA },
        veio: 'a' as const,
        repetir: 'nPrat',
        quando: 'nPrat > 0',
      }]
    : []),
  {
    id: 'porta',
    nome: 'Port',
    papel: 'porta',
    eixo: 'y',
    origem: ['(i - 1) * (L / nPortas) + 2', '-18', 'zFixacao + 2'],
    tamanho: ['L / nPortas - 4', 'A - 4'],
    espessura: '18',
    material: 'mat_porta',
    fita: { n: FITA, s: FITA, l: FITA, o: FITA },
    veio: 'b',
    repetir: 'nPortas',
    quando: 'nPortas > 0',
  },
];

const DERIVADOS_AEREO = [
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
  derivado('vao', 'Usable inner space', 'A - 2 * esp'),
];

const TIPOS_AEREO: Tipo[] = [
  { id: 'A40', nome: 'Wall Unit 40 (1 door)', valores: { L: 400, nPortas: 1 } },
  { id: 'A60', nome: 'Wall Unit 60 (2 doors)', valores: { L: 600, nPortas: 2 } },
  { id: 'A80', nome: 'Wall Unit 80 (2 doors)', valores: { L: 800, nPortas: 2 } },
];

/** Aéreo com 1 ou 2 portas e prateleiras reguláveis. */
export const FAMILIA_AEREO: Familia = familia({
  id: 'fam_aereo',
  nome: 'Wall cabinet',
  descricao: 'Kitchen wall cabinet with doors, shelves and a back, mounted above the benchtop.',
  parametros: [
    comprimento('L', 'Width', 600, 250, 2400, 10),
    comprimento('A', 'Height', 700, 250, 1600, 10),
    comprimento('P', 'Depth', 320, 200, 650, 10),
    comprimento('zFixacao', 'Mounting height (bottom of the unit)', 1400, 1000, 2000, 10),
    inteiro('nPortas', 'Doors', 2, 0, 2),
    inteiro('nPrat', 'Shelves', 2, 0, 4),
    chapaCorpo(),
    ...DERIVADOS_AEREO,
  ],
  pecas: [
    ...PECAS_CAIXA(true),
    {
      id: 'puxador',
      nome: 'Profile handle',
      papel: 'generica',
      eixo: 'y',
      origem: ['i == 1 ? (nPortas == 1 ? L - 28 : L / nPortas - 26) : (i - 1) * (L / nPortas) + 14', '-30', 'zFixacao + 20'],
      tamanho: ['12', 'min(160, max(50, A - 40))'],
      espessura: '12',
      material: 'mat_metal',
      repetir: 'nPortas',
      quando: 'nPortas > 0',
    },
  ],
  ferragens: [
    { id: 'dobradica', nome: 'Hinge', quantidade: '(A - 4 <= 900 ? 2 : A - 4 <= 1600 ? 3 : A - 4 <= 2200 ? 4 : 5) * nPortas', quando: 'nPortas > 0' },
    { id: 'puxador', nome: 'Handle', quantidade: 'nPortas', quando: 'nPortas > 0' },
    { id: 'pino', nome: 'Shelf pin', quantidade: '4 * nPrat', quando: 'nPrat > 0' },
  ],
  conectores: conectoresDe('aereo'),
  tipos: TIPOS_AEREO,
  tipoPadrao: 'A60',
});

const DERIVADOS_BASCULANTE = [
  derivado('esp', 'Carcass thickness', 'corpo.esp'),
];

const PECAS_BASCULANTE: Peca[] = [
  ...PECAS_CAIXA(false).filter((p) => p.id !== 'porta'),
  {
    id: 'porta',
    nome: 'Lift-up door',
    papel: 'porta',
    eixo: 'y',
    origem: ['2', '-18', 'zFixacao + 2'],
    tamanho: ['L - 4', 'A - 4'],
    espessura: '18',
    material: 'mat_porta',
    fita: { n: FITA, s: FITA, l: FITA, o: FITA },
    veio: 'b',
  },
  {
    id: 'puxador',
    nome: 'Profile handle',
    papel: 'generica',
    eixo: 'y',
    origem: ['(L - min(L - 40, 220)) / 2', '-28', 'zFixacao + 18'],
    tamanho: ['min(L - 40, 220)', '12'],
    espessura: '10',
    material: 'mat_metal',
  },
];

const TIPOS_BASCULANTE: Tipo[] = [
  { id: 'B60', nome: 'Lift-up 60', valores: { L: 600 } },
  { id: 'B80', nome: 'Lift-up 80', valores: { L: 800 } },
  { id: 'B100', nome: 'Lift-up 100', valores: { L: 1000 } },
];

/** Aéreo basculante com porta única e duas dobradiças. */
export const FAMILIA_AEREO_BASCULANTE: Familia = familia({
  id: 'fam_aereo_basculante',
  nome: 'Lift-up wall unit',
  descricao: 'Kitchen lift-up wall cabinet with a single door, two hinges and a back.',
  parametros: [
    comprimento('L', 'Width', 800, 250, 2400, 10),
    comprimento('A', 'Height', 400, 250, 900, 10),
    comprimento('P', 'Depth', 320, 200, 650, 10),
    comprimento('zFixacao', 'Mounting height (bottom of the unit)', 1400, 1000, 2000, 10),
    chapaCorpo(),
    ...DERIVADOS_BASCULANTE,
  ],
  pecas: PECAS_BASCULANTE,
  ferragens: [
    { id: 'dobradica', nome: 'Hinge', quantidade: '2' },
    { id: 'puxador', nome: 'Handle', quantidade: '1' },
  ],
  conectores: conectoresDe('aereo'),
  tipos: TIPOS_BASCULANTE,
  tipoPadrao: 'B80',
});
