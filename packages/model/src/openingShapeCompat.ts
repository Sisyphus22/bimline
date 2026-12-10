/**
 * Matriz de compatibilidade operação (família da esquadria) x forma do vão (docs/estudo-esquadrias/39).
 *
 * Regra de DADOS: cada linha é uma família do catálogo (`OpeningFamilyId`) e cada coluna uma forma (`OPENING_SHAPE_KINDS`). O
 * veredito é `ok` (a operação funciona no contorno), `adaptado` (funciona com a ressalva do motivo: a parte móvel só usa o
 * trecho reto, a folha é sobreposta, o arco fica como bandeira fixa) ou `incompatível` (não é construtivo: o motor gera a
 * esquadria FIXA dentro do contorno, aro + vidro, e a validação avisa `forma-incompatível-com-operação`).
 *
 * Justificativa (marcas: [V] fonte lida em docs/estudo-esquadrias, [G] derivado por geometria, [I] prática construtiva sem fonte):
 * - G0 fixa/vão livre: sem mecanismo, qualquer contorno serve. [G]
 * - G1 giro de eixo vertical na borda (porta de giro, dupla, vai-e-vem, janela de abrir): a dobradiça é um eixo reto vertical e a
 *   folha gira em torno dele; a aresta do lado da dobradiça precisa ser vertical. Arcos e empena têm laterais verticais (a coroa
 *   é chanfrada junto à dobradiça, [I]); trapézio e polígono têm aresta inclinada, e o círculo só toca o eixo num ponto
 *   (folha sobreposta ao aro, [I]); na ferradura o arco passa para fora das ombreiras, a folha bate na ombreira ao girar. [G]
 *   Duas ou mais folhas num círculo: a junta teria de ser um diâmetro e as dobradiças ficam no arco. [I]
 * - G2 pivô vertical (porta e janela pivotante): o eixo passa DENTRO da folha e cada ponto se move ao longo da horizontal para
 *   o eixo, sempre dentro do contorno na mesma cota; vale para qualquer forma simétrica (óculo pivotante é comum em escotilhas). [G]
 * - G3 eixo horizontal no topo (maxim-ar): a dobradiça é uma reta horizontal; num arco ou telhado ela só existe na linha de
 *   arranque, e o que fica acima é bandeira fixa (Lapin: "grade embaixo, bandeira fixa em arco em cima", doc 02 §5.1). [V]
 *   Sem laterais retas (ferradura) a folha bate no arco ao subir. [G]
 * - G4 eixo horizontal central (basculante): cada ponto se aproxima do eixo, então a largura do contorno nessa cota tem de ser
 *   a maior da folha: vale para o círculo (eixo no centro) e para arcos com o eixo abaixo da linha de arranque; trapézio e
 *   polígono dependem do desenho; a ferradura estreita abaixo do arco e a folha bate no pescoço. [G]
 * - G5 correr em plano (janela e porta de correr, de embutir): a folha anda em trilho reto horizontal por duas pistas; só a parte
 *   retangular (abaixo do arranque) corre, o arco fica como bandeira fixa (doc 02 §5.1 [V], "correr só retângulo central").
 *   Em círculo e ferradura não há faixa retangular útil: as folhas sairiam do contorno nas duas pontas do curso. [G]
 * - G6 guilhotina: guias verticais paralelas; só contorno de lados verticais e retos (a folha de cima fica fixa sob o arco). [G]
 * - G7 dobrar (bifold): painéis em trilho superior reto e dobradiças verticais; arcos viram trecho fixo acima. [I]
 * - G8 sanfonada/camarão (PVC, doc 20 linha 243 "folding (sem sanfonada)", doc 04 linha 204 "termo ambíguo" [P]): tira de largura fixa,
 *   recolhida contra uma ombreira em trilho superior reto; não acompanha curva nem telhado. [I]
 * - G9 portão de garagem (seccionado, basculante): painéis em trilhos laterais verticais e curso sob o teto; só vão retangular
 *   (portão arqueado do Lapin é só topo, doc 20 linha 153 [V]); arco vira cabeça fixa. [I]
 * - G10 veneziana: lâminas horizontais, cada uma uma faixa reta na largura do contorno naquela cota; junto à curva elas ficam
 *   curtas e o giro delas é limitado. [I]
 *
 * O que o motor faz com `adaptado`: nada diferente do que fazia (a folha segue o contorno recuado; ver docs 28 e 37). Só `incompatível`
 * muda o modelo: aro + vidro fixos (`openingModel.ts`, `openingModelFixa.ts`).
 */
import type { OpeningFamilyId } from './opening.ts';
import { openingFamilyOf } from './opening.ts';
import type { OpeningShape } from './openingShape.ts';
import { OPENING_SHAPE_KINDS, type OpeningShapeKind } from './openingShapeKinds.ts';
import type { OpeningType } from './openingTypes.ts';

export type ShapeVerdict = 'ok' | 'adaptado' | 'incompatível';

export interface ShapeCompat {
  verdict: ShapeVerdict;
  /** Grupo de regra (G0..G10 do cabeçalho). */
  rule: string;
  /** Motivo em português, uma frase. */
  reason: string;
}

type Grupo = 'G0' | 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7' | 'G8' | 'G9' | 'G10';
const o = 'ok';
const a = 'adaptado';
const x = 'incompatível';
type V = typeof o | typeof a | typeof x;

/** Colunas na ordem de `OPENING_SHAPE_KINDS`: rect, round, segmental, pointed, circle, horseshoe, gable, trapezoid, polygon. */
type Linha = readonly [V, V, V, V, V, V, V, V, V];

/** Veredito por família (linha) e grupo de regra. */
const FAMILIAS: Readonly<Record<OpeningFamilyId, { grupo: Grupo; linha: Linha }>> = {
  door_swing: { grupo: 'G1', linha: [o, o, o, o, a, x, o, a, a] },
  door_double: { grupo: 'G1', linha: [o, o, o, o, x, x, o, a, a] },
  door_dblact: { grupo: 'G1', linha: [o, o, o, o, a, x, o, a, a] },
  window_hinged: { grupo: 'G1', linha: [o, o, o, o, a, x, o, a, a] },
  door_pivot: { grupo: 'G2', linha: [o, o, o, o, o, o, o, o, a] },
  window_pivot: { grupo: 'G2', linha: [o, o, o, o, o, o, o, o, a] },
  window_casement: { grupo: 'G3', linha: [o, a, a, a, a, x, a, a, a] },
  window_tilt: { grupo: 'G4', linha: [o, a, a, a, o, x, a, a, a] },
  window_sliding: { grupo: 'G5', linha: [o, a, a, a, x, x, a, a, a] },
  door_sliding: { grupo: 'G5', linha: [o, a, a, a, x, x, a, a, a] },
  door_pocket: { grupo: 'G5', linha: [o, a, a, a, x, x, a, a, a] },
  window_hung: { grupo: 'G6', linha: [o, a, a, a, x, x, a, x, x] },
  door_bifold: { grupo: 'G7', linha: [o, a, a, a, x, x, a, a, x] },
  door_accordion: { grupo: 'G8', linha: [o, x, x, x, x, x, x, x, x] },
  door_garage: { grupo: 'G9', linha: [o, a, a, a, x, x, a, x, x] },
  window_louver: { grupo: 'G10', linha: [o, o, o, o, a, a, o, a, a] },
  window_fixed: { grupo: 'G0', linha: [o, o, o, o, o, o, o, o, o] },
  window_void: { grupo: 'G0', linha: [o, o, o, o, o, o, o, o, o] },
  door_void: { grupo: 'G0', linha: [o, o, o, o, o, o, o, o, o] },
};

/** Motivo por grupo e forma. `base` vale para as formas sem texto próprio. */
const MOTIVOS: Readonly<Record<Grupo, { base: string; por?: Partial<Record<OpeningShapeKind, string>> }>> = {
  G0: { base: 'No mechanism: a fixed frame and glass suit any outline.' },
  G1: {
    base: 'Vertical-axis swing leaf: the hinge edge is vertical and the leaf follows the set-back outline.',
    por: {
      rect: 'Rectangular swing leaf: reference case.',
      round: 'Vertical sides carry the hinge; the arched crown swings without hitting (chamfer at the top next to the hinge [I]).',
      segmental: 'Vertical sides carry the hinge; the segmental arch swings without hitting.',
      pointed: 'Vertical sides carry the hinge; the pointed leaf swings without hitting (chamfer at the top next to the hinge [I]).',
      circle: 'A circular leaf only touches the hinge axis at one point: it opens as a leaf overlaid on the frame, with hinges fixed to the frame. Two or more leaves do not fit (the joint would be a diameter).',
      horseshoe: 'The arch goes outside the jambs (neck narrower than the circle): the leaf hits the jamb as it swings. Use a rectangular leaf up to the neck with a fixed horseshoe transom.',
      gable: 'Vertical sides carry the hinge; the roof planes swing without hitting.',
      trapezoid: 'The hinge-side edge is sloped: the vertical axis only touches one point of the edge and the leaf needs a chamfer; limited opening.',
      polygon: 'Depends on the design: the vertical axis sits on the outermost edge and the hinge edge is not always vertical; limited opening.',
    },
  },
  G2: {
    base: 'Vertical pivot: the axis crosses the leaf and each point moves horizontally towards the axis, always inside the outline at the same height; it suits any symmetrical shape.',
    por: { polygon: 'A free polygon can be asymmetrical or concave: the central axis is not always inside the outline at every height.' },
  },
  G3: {
    base: 'Top horizontal-axis awning: a straight hinge only exists on the springing line or a straight top edge; the arch or roof above it stays as a fixed transom and the leaf only opens below it.',
    por: {
      rect: 'Rectangular top-axis leaf: reference case.',
      circle: 'Axis tangent to the top of the circle: leaf overlaid on the frame, it opens with little projection; it is the projecting hatch.',
      horseshoe: 'The arch goes outside the jambs: as it rises, the leaf hits the horseshoe neck.',
    },
  },
  G4: {
    base: 'Horizontal-axis hopper: each point moves towards the axis, so the outline\'s width at that height must be the leaf\'s largest; it works with the axis below the springing line.',
    por: {
      rect: 'Rectangular hopper leaf: reference case.',
      circle: 'Axis at the circle\'s centre, where the width is greatest: the leaf swings without hitting (with an offset axis it becomes adapted).',
      horseshoe: 'The horseshoe narrows below the arch: the top half hits the neck as it comes down.',
      trapezoid: 'Only works with the widest side on the axis; a trapezoid wider at the top hits as it swings.',
      polygon: 'Depends on the design: the polygon\'s width is generally not greatest at the axis.',
    },
  },
  G5: {
    base: 'Sliding on a straight track: only the rectangular part below the springing slides and the arch or roof stays as a fixed transom; a leaf cut to the outline goes past the outline when open.',
    por: {
      rect: 'Rectangular leaves on two tracks: reference case.',
      circle: 'No usable rectangular band: the leaves would leave the circle at both ends of their travel and the straight track does not follow the outline.',
      horseshoe: 'No usable rectangular band above the neck and the arch goes past the jambs: the sliding leaf does not close the outline.',
    },
  },
  G6: {
    base: 'Sash on parallel vertical guides: only the bottom, rectangular leaf rises; the top one stays fixed under the arch or roof.',
    por: {
      rect: 'Two rectangular leaves on vertical guides: reference case.',
      circle: 'Parallel vertical guides do not exist in a circle; the leaf would rise out of the outline.',
      horseshoe: 'Non-parallel sides above the neck: the leaf does not slide in the guides.',
      trapezoid: 'Sloped sides lock the leaf in the vertical guides.',
      polygon: 'Non-parallel or non-vertical side edges lock the leaf in the guides.',
    },
  },
  G7: {
    base: 'Bi-fold: straight panels hung on a straight top track, with vertical hinges; the arch or roof above stays as a fixed part.',
    por: {
      rect: 'Hinged rectangular panels: reference case.',
      circle: 'A straight top track and fixed-width panels do not follow the circle.',
      horseshoe: 'The arch goes past the jambs: the folded panels hit the neck.',
      polygon: 'A straight top track does not follow a free polygon.',
    },
  },
  G8: {
    base: 'Folding (accordion, PVC): a constant-height strip gathered on a straight top track, with no shape; it does not follow a curve or a roof.',
    por: { rect: 'Rectangular strip on a straight track: reference case.' },
  },
  G9: {
    base: 'Garage door (sectional or tilting): straight panels on vertical side tracks travelling under the ceiling; only the rectangular part operates and the arched or roof-shaped head stays fixed.',
    por: {
      rect: 'Rectangular garage door: reference case.',
      circle: 'Straight panels on vertical tracks do not exist in a circle.',
      horseshoe: 'Parallel side tracks do not exist in a horseshoe.',
      trapezoid: 'Sloped sides lock the garage door in its tracks.',
      polygon: 'Vertical side tracks do not exist in a free polygon.',
    },
  },
  G10: {
    base: 'Louvre: horizontal blades, each a straight strip the width of the outline at that height; near the curve the blades are short and their rotation is limited.',
    por: {
      rect: 'Rectangular blades: reference case.',
      round: 'Blades shorten under the arch, free rotation.',
      segmental: 'Blades shorten under the segmental arch, free rotation.',
      pointed: 'Blades shorten under the pointed arch, free rotation.',
      gable: 'Blades shorten under the roof, free rotation.',
    },
  },
};

const FORMA_INDEX: Readonly<Record<OpeningShapeKind, number>> = Object.fromEntries(OPENING_SHAPE_KINDS.map((k, i) => [k, i])) as Record<OpeningShapeKind, number>;

/** Tipo só com o que a matriz lê (família, folhas e eixo do basculante). */
export type ShapeCompatType = Pick<OpeningType, 'kind' | 'plan' | 'leaves'> & Partial<Pick<OpeningType, 'tiltAxis'>>;

/** Veredito de uma família e forma, sem olhar o tipo (número de folhas, eixo). */
export function familyShapeCompat(family: OpeningFamilyId, shape: OpeningShapeKind): ShapeCompat {
  const f = FAMILIAS[family];
  const m = MOTIVOS[f.grupo];
  return { verdict: f.linha[FORMA_INDEX[shape]]!, rule: f.grupo, reason: m.por?.[shape] ?? m.base };
}

/** A matriz inteira: família -> forma -> veredito (para documentação, interface e testes). */
export function shapeCompatMatrix(): Record<OpeningFamilyId, Record<OpeningShapeKind, ShapeCompat>> {
  const out = {} as Record<OpeningFamilyId, Record<OpeningShapeKind, ShapeCompat>>;
  for (const id of Object.keys(FAMILIAS) as OpeningFamilyId[]) {
    out[id] = Object.fromEntries(OPENING_SHAPE_KINDS.map((k) => [k, familyShapeCompat(id, k)])) as Record<OpeningShapeKind, ShapeCompat>;
  }
  return out;
}

/**
 * Compatibilidade do TIPO com a forma. Parte da família (`kind`, `plan`, `leaves`) e aplica as duas regras que dependem do tipo:
 * duas ou mais folhas em círculo/elipse são incompatíveis (a junta seria um diâmetro e as dobradiças ficam no arco), e o
 * basculante de eixo excêntrico (fora de 0,4..0,6) no círculo é só adaptado. Forma ausente ou `rect`: `ok`. Tipo sem família
 * (combinação inexistente): `ok` (quem recusa isso é `openingTypeIssue`).
 */
export function shapeCompat(t: ShapeCompatType, shape: OpeningShape | OpeningShapeKind | undefined): ShapeCompat {
  const kind: OpeningShapeKind = shape === undefined ? 'rect' : typeof shape === 'string' ? shape : shape.kind;
  const fam = openingFamilyOf(t)?.id;
  if (!fam) return { verdict: 'ok', rule: 'G0', reason: 'Type without a family: nothing to check.' };
  const r = familyShapeCompat(fam, kind);
  if (kind === 'circle' && t.leaves >= 2 && r.verdict !== 'incompatível') {
    return { verdict: 'incompatível', rule: r.rule, reason: 'Two or more leaves in a circle: the joint would be a diameter and the hinges sit on the arch; use one leaf or a fixed panel.' };
  }
  if (kind === 'circle' && fam === 'window_tilt' && t.tiltAxis !== undefined && Math.abs(t.tiltAxis - 0.5) > 0.1) {
    return { verdict: 'adaptado', rule: r.rule, reason: 'Axis off the circle\'s centre: the long half of the leaf moves towards the axis where the outline is narrowest and hits the frame.' };
  }
  return r;
}

/** Formas que o tipo aceita (`ok` ou `adaptado`), na ordem de `OPENING_SHAPE_KINDS`; `rect` sempre entra. Para filtrar a lista da interface. */
export function compatibleShapes(t: ShapeCompatType): OpeningShapeKind[] {
  return OPENING_SHAPE_KINDS.filter((k) => shapeCompat(t, k).verdict !== 'incompatível');
}

/** O tipo é incompatível com a forma (o motor gera a esquadria fixa)? */
export const shapeIncompatible = (t: ShapeCompatType, shape: OpeningShape | OpeningShapeKind | undefined): boolean => shapeCompat(t, shape).verdict === 'incompatível';
