import { FAMILIA_FORMATO, FAMILIA_VERSAO, type Familia, type Hospedagem, type MontagemTeto, type Parametro, type Peca, type Tipo } from '../tipos.ts';
import type { FonteDeLuz } from '../../fonteDeLuz.ts';
import { bloco, chapaZ, comprimento, contornoElipse, enumerado } from './novosApoio.ts';

/*
 * Grupo ILUMINAÇÃO da Biblioteca (LUMINARIA §4): oito famílias AUTORAIS do Bimline (ADR 0049), sem ativo de terceiros.
 * Medidas em mm; corpo em `mat_metal` e difusor em `mat_vidro_incolor`. O bloco `luz` fala em lm, K, graus e mm
 * units-ok: comentario tecnico sobre unidade de catalogo e contrato de cena
 * (`LUMINARIA §2`); a conversão para cd/cd/m² é da exportação (`luzParaCena.ts`).
 *
 * O motor de famílias NÃO avalia fórmulas dentro de `luz` (o bloco é dado literal; só `Component.values.luz.*`
 * sobrescreve por instância), então fluxo, Kelvin, cones e tamanho ficam fixos no valor de catálogo. Os parâmetros
 * `altura_total` (pendente) e `L` (fita) movem a geometria, mas não a fonte — ver relatório da ficha L3.
 *
 * A `posicaoLocalMm` fica sempre na boca da peça e LEVEMENTE PARA FORA do volume dela (z negativo = abaixo do aro/
 * forro; z acima de A = acima do difusor), para a própria luminária não bloquear a luz (ficha W57). `montagemTeto`
 * diz como a instância nasce presa ao forro (`packages/model/src/luminaria.ts`).
 */

/** Peça visível de corpo/difusor: `bloco` retangular ou `chapaZ` com contorno circular. */
const MATERIAL_CORPO = 'mat_metal';
const MATERIAL_DIFUSOR = 'mat_vidro_incolor';

/** Parâmetro de comprimento com a medida de catálogo fixa (min = max = padrão). */
const fixo = (id: string, nome: string, valor: number): Parametro => comprimento(id, nome, valor, valor, valor, 1);

interface DadosIluminacao {
  id: string;
  nome: string;
  descricao: string;
  hospedagem?: Hospedagem;
  parametros: Parametro[];
  pecas: Peca[];
  luz: FonteDeLuz;
  montagemTeto?: MontagemTeto;
  tipos?: Tipo[];
  tipoPadrao?: string;
}

/** Cabeçalho comum do grupo: categoria Iluminação, origem no canto e sem aninhados nem ferragens. */
function familia(d: DadosIluminacao): Familia {
  return {
    formato: FAMILIA_FORMATO,
    versao: FAMILIA_VERSAO,
    id: d.id,
    nome: d.nome,
    categoria: 'iluminacao',
    descricao: d.descricao,
    unidade: 'mm',
    hospedagem: d.hospedagem ?? 'nivel',
    origem: 'canto',
    parametros: d.parametros,
    planos: [],
    pecas: d.pecas,
    aninhados: [],
    ferragens: [],
    luz: d.luz,
    ...(d.montagemTeto ? { montagemTeto: d.montagemTeto } : {}),
    tipos: d.tipos ?? [{ id: 'padrao', nome: 'Default', valores: {} }],
    tipoPadrao: d.tipoPadrao ?? 'padrao',
  };
}

// ───────────────────────── 1. spot de embutir ─────────────────────────

export const FAMILIA_LUZ_SPOT_EMBUTIR: Familia = familia({
  id: 'fam_luz_spot_embutir',
  nome: 'Recessed downlight',
  descricao: 'Round recessed ceiling downlight, Ø 90 mm, with a flanged ring and heat-sink body; 25° to 45° beam.',
  parametros: [fixo('L', 'Ring diameter', 90), fixo('A', 'Carcass height', 85), fixo('P', 'Ring depth', 90)],
  pecas: [
    chapaZ('aro', 'Flanged ring', 'generica', '0', '0', '0', 'L', 'P', '5', MATERIAL_CORPO, { contorno: contornoElipse('L', 'P') }),
    bloco('corpo', 'Downlight body', '10', '10', '5', '(L - 20)', '(P - 20)', 'A - 5', MATERIAL_CORPO, { contorno: contornoElipse('(L - 20)', '(P - 20)') }),
  ],
  luz: {
    tipo: 'spot',
    cor: { modo: 'kelvin', kelvin: 3000 },
    fluxoLm: 800,
    conesGraus: { interno: 25, externo: 45 },
    projetaSombra: true,
    // 10 mm abaixo do aro (o corpo sobe para dentro do forro); fora do volume da peça.
    posicaoLocalMm: { x: 45, y: 45, z: -10 },
    direcaoLocal: { x: 0, y: 0, z: -1 },
  },
  montagemTeto: { modo: 'embutida', espessuraMm: 5 },
});

// ───────────────────────── 2. plafon ─────────────────────────

export const FAMILIA_LUZ_PLAFON: Familia = familia({
  id: 'fam_luz_plafon',
  nome: 'Round oyster light',
  descricao: 'Round surface-mounted ceiling light, Ø 400 mm by 80 mm high, with an opal diffuser and metal base.',
  parametros: [fixo('L', 'Diameter', 400), fixo('A', 'Height', 80), fixo('P', 'Depth', 400)],
  pecas: [
    chapaZ('difusor', 'Opal diffuser', 'generica', '0', '0', '0', 'L', 'P', 'A - 10', MATERIAL_DIFUSOR, { contorno: contornoElipse('L', 'P') }),
    chapaZ('base', 'Mounting base', 'base', '0', '0', 'A - 10', 'L', 'P', '10', MATERIAL_CORPO, { contorno: contornoElipse('L', 'P') }),
  ],
  luz: {
    tipo: 'area',
    forma: 'disco',
    cor: { modo: 'kelvin', kelvin: 4000 },
    fluxoLm: 1800,
    tamanhoMm: { largura: 400, altura: 400 },
    projetaSombra: true,
    // 10 mm abaixo do difusor; fora do volume da peça.
    posicaoLocalMm: { x: 200, y: 200, z: -10 },
    direcaoLocal: { x: 0, y: 0, z: -1 },
  },
  montagemTeto: { modo: 'sobreposta' },
});

// ───────────────────────── 3. pendente ─────────────────────────

export const FAMILIA_LUZ_PENDENTE: Familia = familia({
  id: 'fam_luz_pendente',
  nome: 'Dome pendant',
  descricao: 'Ø 300 mm metal dome pendant with a cable whose total height adjusts between 600 mm and 2000 mm and a 40 mm globe bulb.',
  parametros: [fixo('L', 'Dome diameter', 300), comprimento('A', 'Total height', 1500, 600, 2000, 50), fixo('P', 'Dome depth', 300)],
  pecas: [
    chapaZ('cupulaAro', 'Dome rim', 'generica', '(L - 300) / 2', '(P - 300) / 2', '0', '300', '300', '20', MATERIAL_CORPO, { contorno: contornoElipse('300', '300') }),
    chapaZ('cupulaMeio', 'Dome body', 'generica', '(L - 240) / 2', '(P - 240) / 2', '20', '240', '240', '100', MATERIAL_CORPO, { contorno: contornoElipse('240', '240') }),
    chapaZ('cupulaTopo', 'Dome top', 'generica', '(L - 120) / 2', '(P - 120) / 2', '120', '120', '120', '80', MATERIAL_CORPO, { contorno: contornoElipse('120', '120') }),
    bloco('cabo', 'Suspension cable', 'L / 2 - 6', 'P / 2 - 6', '200', '12', '12', 'A - 220', MATERIAL_CORPO, { contorno: contornoElipse('12', '12') }),
    chapaZ('canopla', 'Ceiling canopy', 'generica', 'L / 2 - 60', 'P / 2 - 60', 'A - 20', '120', '120', '20', MATERIAL_CORPO, { contorno: contornoElipse('120', '120') }),
  ],
  luz: {
    tipo: 'pontual',
    forma: 'esfera',
    cor: { modo: 'kelvin', kelvin: 2700 },
    fluxoLm: 900,
    tamanhoMm: { largura: 80, raio: 40 },
    projetaSombra: true,
    // 15 mm abaixo do aro da cúpula (a boca por onde a luz sai); fora do volume da peça.
    posicaoLocalMm: { x: 150, y: 150, z: -15 },
    direcaoLocal: { x: 0, y: 0, z: -1 },
  },
  montagemTeto: { modo: 'pendurada' },
  tipos: [
    { id: 'a0600', nome: 'Pendant 600 mm', valores: { A: 600 } },
    { id: 'a1000', nome: 'Pendant 1000 mm', valores: { A: 1000 } },
    { id: 'a1500', nome: 'Pendant 1500 mm', valores: { A: 1500 } },
    { id: 'a2000', nome: 'Pendant 2000 mm', valores: { A: 2000 } },
  ],
  tipoPadrao: 'a1500',
});

// ───────────────────────── 4. arandela ─────────────────────────

export const FAMILIA_LUZ_ARANDELA: Familia = familia({
  id: 'fam_luz_arandela',
  nome: 'Wall light',
  descricao: 'Wall light in a 120 × 200 × 80 mm metal box, with a diffuser on top and a 40° to 80° beam.',
  hospedagem: 'parede',
  parametros: [
    fixo('L', 'Width', 120),
    fixo('A', 'Height', 200),
    fixo('P', 'Depth', 80),
    enumerado('sentido', 'Beam direction', 'cima', [['cima', 'Upwards'], ['baixo', 'Downwards']]),
  ],
  pecas: [
    bloco('corpo', 'Wall light body', '0', '0', '0', 'L', 'P', 'A - 5', MATERIAL_CORPO),
    chapaZ('difusor', 'Top diffuser', 'generica', '0', '0', 'A - 5', 'L', 'P', '5', MATERIAL_DIFUSOR),
  ],
  luz: {
    tipo: 'spot',
    cor: { modo: 'kelvin', kelvin: 2700 },
    fluxoLm: 400,
    conesGraus: { interno: 40, externo: 80 },
    projetaSombra: true,
    // 10 mm à frente do difusor superior (z = A + 10); fora do volume da peça.
    posicaoLocalMm: { x: 60, y: 40, z: 210 },
    direcaoLocal: { x: 0, y: 0, z: 1 },
  },
});

// ───────────────────────── 5. luminária de piso ─────────────────────────

export const FAMILIA_LUZ_PISO: Familia = familia({
  id: 'fam_luz_piso',
  nome: 'Floor lamp',
  descricao: 'Floor lamp with a Ø 250 mm base, a 1600 mm Ø 25 mm stem and a Ø 350 mm shade; light aimed upwards.',
  parametros: [fixo('L', 'Dome diameter', 350), fixo('A', 'Total height', 1780), fixo('P', 'Dome depth', 350)],
  pecas: [
    chapaZ('base', 'Base', 'base', '(L - 250) / 2', '(P - 250) / 2', '0', '250', '250', '30', MATERIAL_CORPO, { contorno: contornoElipse('250', '250') }),
    bloco('haste', 'Stem', 'L / 2 - 12.5', 'P / 2 - 12.5', '30', '25', '25', '1600', MATERIAL_CORPO, { contorno: contornoElipse('25', '25') }),
    chapaZ('cupula', 'Shade', 'generica', '(L - 350) / 2', '(P - 350) / 2', 'A - 150', '350', '350', '150', MATERIAL_DIFUSOR, { contorno: contornoElipse('350', '350') }),
  ],
  luz: {
    tipo: 'spot',
    cor: { modo: 'kelvin', kelvin: 2700 },
    fluxoLm: 700,
    conesGraus: { interno: 60, externo: 110 },
    projetaSombra: true,
    // 10 mm acima do topo da cúpula (z = A + 10); fora do volume da peça.
    posicaoLocalMm: { x: 175, y: 175, z: 1790 },
    direcaoLocal: { x: 0, y: 0, z: 1 },
  },
});

// ───────────────────────── 6. painel LED ─────────────────────────

export const FAMILIA_LUZ_PAINEL_LED: Familia = familia({
  id: 'fam_luz_painel_led',
  nome: 'LED panel',
  descricao: 'Square surface-mounted LED panel, 600 × 600 × 30 mm, with an opal diffuser and a slim metal chassis.',
  parametros: [fixo('L', 'Width', 600), fixo('A', 'Height', 30), fixo('P', 'Depth', 600)],
  pecas: [
    chapaZ('difusor', 'Panel diffuser', 'generica', '0', '0', '0', 'L', 'P', '5', MATERIAL_DIFUSOR),
    chapaZ('chassi', 'Panel chassis', 'base', '0', '0', '5', 'L', 'P', 'A - 5', MATERIAL_CORPO),
  ],
  luz: {
    tipo: 'area',
    forma: 'retangulo',
    cor: { modo: 'kelvin', kelvin: 4000 },
    fluxoLm: 3200,
    tamanhoMm: { largura: 600, altura: 600 },
    projetaSombra: true,
    // 10 mm abaixo do difusor; fora do volume da peça.
    posicaoLocalMm: { x: 300, y: 300, z: -10 },
    direcaoLocal: { x: 0, y: 0, z: -1 },
  },
  montagemTeto: { modo: 'sobreposta' },
});

// ───────────────────────── 7. fita LED ─────────────────────────

export const FAMILIA_LUZ_FITA_LED: Familia = familia({
  id: 'fam_luz_fita_led',
  nome: 'LED strip',
  descricao: 'Linear LED strip with a 12 × 5 mm section and adjustable length from 300 mm to 5000 mm, at 600 lm per metre.',
  parametros: [comprimento('L', 'Length', 1000, 300, 5000, 50), fixo('A', 'Section height', 5), fixo('P', 'Section width', 12)],
  pecas: [bloco('fita', 'LED strip', '0', '0', '0', 'L', 'P', 'A', 'mat_eletro')],
  luz: {
    tipo: 'area',
    forma: 'linha',
    cor: { modo: 'kelvin', kelvin: 3000 },
    fluxoLm: 600,
    tamanhoMm: { largura: 1000 },
    projetaSombra: false,
    // 10 mm abaixo da fita; fora do volume da peça.
    posicaoLocalMm: { x: 500, y: 6, z: -10 },
    direcaoLocal: { x: 0, y: 0, z: -1 },
  },
  montagemTeto: { modo: 'sobreposta' },
  tipos: [
    { id: 'f1000', nome: 'Strip 1000 mm', valores: { L: 1000 } },
    { id: 'f2000', nome: 'Strip 2000 mm', valores: { L: 2000 } },
    { id: 'f3000', nome: 'Strip 3000 mm', valores: { L: 3000 } },
  ],
  tipoPadrao: 'f1000',
});

// ───────────────────────── 8. lustre ─────────────────────────

export const FAMILIA_LUZ_LUSTRE: Familia = familia({
  id: 'fam_luz_lustre',
  nome: 'Chandelier',
  descricao: 'Chandelier with an octagonal central body and six arms on three levels with diffusers at the tips; 60 mm light globe.',
  parametros: [fixo('L', 'Diameter', 600), fixo('A', 'Total height', 500), fixo('P', 'Depth', 600)],
  pecas: [
    chapaZ('canopla', 'Ceiling canopy', 'generica', 'L / 2 - 70', 'P / 2 - 70', 'A - 30', '140', '140', '30', MATERIAL_CORPO, { contorno: contornoElipse('140', '140') }),
    bloco('haste', 'Suspension rod', 'L / 2 - 10', 'P / 2 - 10', 'A - 60', '20', '20', '30', MATERIAL_CORPO),
    bloco('corpo', 'Central body', 'L / 2 - 60', 'P / 2 - 60', '20', '120', '120', 'A - 80', MATERIAL_CORPO, { contorno: contornoElipse('120', '120') }),
    bloco('bracoX1', 'Lower right arm', 'L / 2 + 60', 'P / 2 - 10', '40', 'L / 2 - 60', '20', '20', MATERIAL_CORPO),
    bloco('bracoX2', 'Lower left arm', '0', 'P / 2 - 10', '40', 'L / 2 - 60', '20', '20', MATERIAL_CORPO),
    bloco('bracoY1', 'Front arm', 'L / 2 - 10', 'P / 2 + 60', '160', '20', 'P / 2 - 60', '20', MATERIAL_CORPO),
    bloco('bracoY2', 'Back arm', 'L / 2 - 10', '0', '160', '20', 'P / 2 - 60', '20', MATERIAL_CORPO),
    bloco('bracoX3', 'Upper right arm', 'L / 2 + 60', 'P / 2 - 10', '280', 'L / 2 - 60', '20', '20', MATERIAL_CORPO),
    bloco('bracoX4', 'Upper left arm', '0', 'P / 2 - 10', '280', 'L / 2 - 60', '20', '20', MATERIAL_CORPO),
    chapaZ('difusorX1', 'Lower right diffuser', 'generica', 'L - 60', 'P / 2 - 30', '0', '60', '60', '40', MATERIAL_DIFUSOR),
    chapaZ('difusorX2', 'Lower left diffuser', 'generica', '0', 'P / 2 - 30', '0', '60', '60', '40', MATERIAL_DIFUSOR),
    chapaZ('difusorY1', 'Front diffuser', 'generica', 'L / 2 - 30', 'P - 60', '120', '60', '60', '40', MATERIAL_DIFUSOR),
    chapaZ('difusorY2', 'Back diffuser', 'generica', 'L / 2 - 30', '0', '120', '60', '60', '40', MATERIAL_DIFUSOR),
    chapaZ('difusorX3', 'Upper right diffuser', 'generica', 'L - 60', 'P / 2 - 30', '240', '60', '60', '40', MATERIAL_DIFUSOR),
    chapaZ('difusorX4', 'Upper left diffuser', 'generica', '0', 'P / 2 - 30', '240', '60', '60', '40', MATERIAL_DIFUSOR),
  ],
  luz: {
    tipo: 'pontual',
    forma: 'esfera',
    cor: { modo: 'kelvin', kelvin: 2700 },
    fluxoLm: 2400,
    tamanhoMm: { largura: 120, raio: 60 },
    projetaSombra: true,
    // 15 mm abaixo do difusor mais baixo (z = 0); fora do volume das peças.
    posicaoLocalMm: { x: 300, y: 300, z: -15 },
    direcaoLocal: { x: 0, y: 0, z: -1 },
  },
  montagemTeto: { modo: 'pendurada' },
});

/** As oito famílias padrão da categoria Iluminação, na ordem da `LUMINARIA §4`. */
export const ILUMINACAO: readonly Familia[] = [
  FAMILIA_LUZ_SPOT_EMBUTIR,
  FAMILIA_LUZ_PLAFON,
  FAMILIA_LUZ_PENDENTE,
  FAMILIA_LUZ_ARANDELA,
  FAMILIA_LUZ_PISO,
  FAMILIA_LUZ_PAINEL_LED,
  FAMILIA_LUZ_FITA_LED,
  FAMILIA_LUZ_LUSTRE,
];
