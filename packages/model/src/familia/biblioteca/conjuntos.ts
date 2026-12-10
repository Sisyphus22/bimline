import type { Familia } from '../tipos.ts';
import { bloco, chapa, chapaZ, comprimento, derivado, enumerado, inteiro, nova, placaX, placaY, TIPOS_TAMPO, FITA_PVC } from './novosApoio.ts';

/*
 * Conjuntos aninhados e o aparador da Biblioteca. `fam_conjunto_centro` agrupa 2 ou 3 mesas de centro de alturas decrescentes;
 * `fam_mesa_cadeiras` coloca uma mesa de jantar com até 8 cadeiras espaçadas automaticamente nas duas faces compridas (cada cadeira
 * com 450 mm de largura e folga mínima de 20 mm; as que não cabem são omitidas). Cada peça interna segue o próprio `Aninhado`
 * com `repetir`. Medidas em mm.
 */

export const FAMILIA_CONJUNTO_CENTRO: Familia = nova({
  id: 'fam_conjunto_centro',
  nome: 'Coffee table set',
  categoria: 'mobiliario',
  descricao: 'Set of 2 or 3 coffee tables side by side, of decreasing height (each 50 mm lower), with the same top and base. Each table is a nested Coffee table.',
  parametros: [
    comprimento('L', 'Total width', 1400, 1100, 2200),
    comprimento('A', 'Tallest table height', 450, 400, 550),
    comprimento('P', 'Tallest table depth', 600, 500, 900),
    inteiro('nMesas', 'Number of tables', 2, 2, 3),
    enumerado('tipoTampo', 'Top type', 'madeira', TIPOS_TAMPO),
    enumerado('base', 'Base', 'pes4', [['pes4', '4 legs'], ['prateleira', '4 legs with shelf'], ['laterais', 'Panel sides']]),
    derivado('w', 'Width of each table', '(L - (nMesas - 1) * 60) / nMesas'),
  ],
  pecas: [],
  aninhados: [1, 2, 3].map((k) => ({
    id: `mesa${k}`,
    nome: `Table ${k}`,
    familiaId: 'fam_mesa_centro',
    valores: { L: 'w', A: `A - ${(k - 1) * 50}`, P: `P - ${(k - 1) * 60}`, formato: '"ret"', tipoTampo: 'tipoTampo', base: 'base' },
    origem: [`${k - 1} * (w + 60)`, '0', '0'] as [string, string, string],
    ...(k === 3 ? { quando: 'nMesas >= 3' } : {}),
  })),
  tipos: [
    { id: 'duas', nome: 'Set of 2 tables (1400 × 600)', valores: { L: 1400, A: 450, P: 600, nMesas: 2 } },
    { id: 'tres', nome: 'Set of 3 tables (1800 × 600)', valores: { L: 1800, A: 450, P: 600, nMesas: 3 } },
    { id: 'tres_compacto', nome: 'Compact set of 3 tables (1200 × 500)', valores: { L: 1200, A: 420, P: 500, nMesas: 3 } },
  ],
  tipoPadrao: 'duas',
});

export const FAMILIA_MESA_CADEIRAS: Familia = nova({
  id: 'fam_mesa_cadeiras',
  nome: 'Table with chairs',
  categoria: 'mobiliario',
  descricao: 'Rectangular dining table with 2 to 8 dining chairs, spread along the two long sides with automatic spacing. The total depth is the table plus 2 × 510 mm of chairs (460 mm each, plus 50 mm clearance).',
  parametros: [
    comprimento('L', 'Table length', 1600, 1200, 2800),
    comprimento('A', 'Table height', 750, 700, 800),
    comprimento('P', 'Table depth', 900, 700, 1100),
    inteiro('cadeiras', 'Number of chairs', 4, 2, 8),
    enumerado('tipoTampo', 'Top type', 'madeira', TIPOS_TAMPO),
    enumerado('base', 'Base', 'pes4', [['pes4', '4 legs'], ['cavalete', 'Trestle'], ['trapezio', 'Trapezoid']]),
    derivado('nF', 'Chairs on the front side', 'min(ceil(cadeiras / 2), floor(L / 470))'),
    derivado('nT', 'Chairs on the back side', 'min(floor(cadeiras / 2), floor(L / 470))'),
    derivado('pF', 'Spacing on the front side', 'L / max(nF, 1)'),
    derivado('pT', 'Spacing on the back side', 'L / max(nT, 1)'),
  ],
  pecas: [],
  aninhados: [
    {
      id: 'mesa', nome: 'Table', familiaId: 'fam_mesa_jantar',
      valores: { L: 'L', A: 'A', P: 'P', tipoTampo: 'tipoTampo', base: 'base' },
      origem: ['0', '510', '0'],
    },
    {
      id: 'cadF', nome: 'Front chair', familiaId: 'fam_cadeira',
      valores: { L: '450', P: '460', A: '900' },
      origem: ['(i - 1) * pF + (pF - 450) / 2 + 450', '460', '0'], rotacao: '180', repetir: 'nF', quando: 'nF > 0',
    },
    {
      id: 'cadT', nome: 'Back chair', familiaId: 'fam_cadeira',
      valores: { L: '450', P: '460', A: '900' },
      origem: ['(i - 1) * pT + (pT - 450) / 2', '510 + P + 50', '0'], repetir: 'nT', quando: 'nT > 0',
    },
  ],
  tipos: [
    { id: 'mesa4', nome: '1.60 m table with 4 chairs', valores: { L: 1600, P: 900, cadeiras: 4 } },
    { id: 'mesa6', nome: '2.00 m table with 6 chairs', valores: { L: 2000, P: 1000, cadeiras: 6 } },
    { id: 'mesa8', nome: '2.40 m table with 8 chairs', valores: { L: 2400, P: 1000, cadeiras: 8 } },
  ],
  tipoPadrao: 'mesa4',
});

const M = 'madeira_macica';
const F = { fita: { n: FITA_PVC }, veio: 'b' as const };

export const FAMILIA_APARADOR: Familia = nova({
  id: 'fam_aparador',
  nome: 'Sideboard',
  categoria: 'mobiliario',
  descricao: 'Low 850 mm sideboard: board carcass on 4 timber legs, with a timber, glass, marble or quartz top, 2 to 4 doors and an inner shelf.',
  parametros: [
    comprimento('L', 'Width', 1600, 900, 2400),
    comprimento('A', 'Height', 850, 750, 950),
    comprimento('P', 'Depth', 420, 320, 550),
    inteiro('portas', 'Number of doors', 2, 2, 4),
    chapa('corpo', 'Carcass board', 'mdf18', ['mdf15', 'mdf18', 'mdf25']),
    enumerado('tipoTampo', 'Top type', 'madeira', TIPOS_TAMPO),
    derivado('esp', 'Carcass thickness', 'corpo.esp'),
    derivado('espT', 'Top thickness', 'tipoTampo == "vidro" ? 12 : (tipoTampo == "madeira" ? 30 : 20)'),
    derivado('hPe', 'Leg height', '120'),
    derivado('hC', 'Box height', 'A - hPe - espT'),
    derivado('wP', 'Width of each door', 'L / portas'),
  ],
  pecas: [
    ...TIPOS_TAMPO.map(([t]) => chapaZ(`tampo_${t}`, `Top (${t})`, 'tampo', '0', '0', 'A - espT', 'L', 'P', 'espT', ({ madeira: 'mat_tampo', vidro: 'mat_vidro_incolor', marmore: 'mat_marmore', quartzo: 'mat_quartzo' })[t], { quando: `tipoTampo == "${t}"`, fita: { n: FITA_PVC }, veio: 'a' })),
    bloco('pe1', 'Front left leg', '30', '30', '0', '50', '50', 'hPe', M),
    bloco('pe2', 'Front right leg', 'L - 80', '30', '0', '50', '50', 'hPe', M),
    bloco('pe3', 'Back left leg', '30', 'P - 80', '0', '50', '50', 'hPe', M),
    bloco('pe4', 'Back right leg', 'L - 80', 'P - 80', '0', '50', '50', 'hPe', M),
    placaX('latE', 'Left side', 'lateral', '0', '18', 'hPe', 'P - 18', 'hC', 'esp', 'corpo', F),
    placaX('latD', 'Right side', 'lateral', 'L - esp', '18', 'hPe', 'P - 18', 'hC', 'esp', 'corpo', F),
    chapaZ('base', 'Base', 'base', 'esp', '18', 'hPe', 'L - 2 * esp', 'P - 18', 'esp', 'corpo', F),
    chapaZ('topo', 'Top', 'topo', 'esp', '18', 'hPe + hC - esp', 'L - 2 * esp', 'P - 18', 'esp', 'corpo', F),
    placaY('fundo', 'Back', 'fundo', 'esp', 'P - 6', 'hPe + esp', 'L - 2 * esp', 'hC - 2 * esp', '6', 'corpo'),
    chapaZ('prateleira', 'Shelf', 'prateleira', 'esp', '18', 'hPe + hC / 2', 'L - 2 * esp', 'P - 24', 'esp', 'corpo', F),
    placaY('porta', 'Port', 'porta', '(i - 1) * wP + 2', '0', 'hPe + 2', 'wP - 4', 'hC - 4', '18', 'mat_porta', { repetir: 'portas', fita: { n: FITA_PVC } }),
  ],
  ferragens: [
    { id: 'dobradica', nome: '35 mm hinge', quantidade: 'portas * 2' },
    { id: 'puxador', nome: 'Puxador 128 mm', quantidade: 'portas' },
    { id: 'pino', nome: 'Shelf pin', quantidade: '4' },
    { id: 'minifix', nome: 'Parafuso minifix', quantidade: '8' },
  ],
  tipos: [
    { id: 'aparador160', nome: 'Sideboard 1.60 m (2 doors)', valores: { L: 1600, portas: 2 } },
    { id: 'aparador200', nome: 'Sideboard 2.00 m (4 doors)', valores: { L: 2000, portas: 4 } },
    { id: 'aparador120', nome: 'Sideboard 1.20 m (2 doors)', valores: { L: 1200, portas: 2, P: 380 } },
  ],
  tipoPadrao: 'aparador160',
});

export const CONJUNTOS: Familia[] = [FAMILIA_CONJUNTO_CENTRO, FAMILIA_MESA_CADEIRAS, FAMILIA_APARADOR];
