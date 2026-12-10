import { machineNumber, boxOf, boxesOverlap, intersection, multiArea, ringArea, type Box, type MultiPolygon } from '@hestia/geom';
import { roofPolygon, roofPlanArea } from './roof.ts';
import { isRoof, type Project, type Roof } from './types.ts';
import type { ValidationIssue } from './validate.ts';
import { mansardProblems } from './validateRoofMansard.ts';
import { OVERLAP_MIN, ZERO_AREA, fmtArea, holeOutside, selfIntersects } from './validateFloors.ts';
import { unitsOf } from './units.ts';

/** Erro de módulo do vetor de direção (a direção tem que ser unitária). */
const DIR_TOLERANCE = 1e-3;
/** Percentual de inclinação máximo em módulo (300 %, ou seja, cerca de 71°). */
const MAX_PERCENT = 300;

const label = (r: Roof): string => (r.mark ? `"${r.mark}" (${r.id})` : `"${r.id}"`);

/** Motivo de inclinação inválida das formas com uma inclinação única (uma água, duas águas e quatro águas), ou null. */
function slopeProblem(r: Roof): string | null {
  if (r.shape !== 'shed' && r.shape !== 'gable' && r.shape !== 'hip') return null;
  if (!Number.isFinite(r.slopePercent)) return 'the percentage is not a number';
  if (r.slopePercent <= 0) return `the percentage ${r.slopePercent} must be greater than zero`;
  if (r.slopePercent > MAX_PERCENT) return `the percentage ${r.slopePercent} is over ${MAX_PERCENT} %`;
  return null;
}

/** Direção não unitária nas formas que a usam (uma água e duas águas), ou null. */
function dirProblem(r: Roof): string | null {
  if (r.shape !== 'shed' && r.shape !== 'gable') return null;
  if (![r.dir.x, r.dir.y].every(Number.isFinite)) return 'the direction is not a finite number';
  const len = Math.hypot(r.dir.x, r.dir.y);
  if (Math.abs(len - 1) > DIR_TOLERANCE) return `the direction is not a unit vector (length ${machineNumber(len, 3)})`;
  return null;
}

/**
 * Inclinação por aresta: lista com o tamanho do contorno (todas as formas), e na forma 'edges' nenhuma aresta sem
 * inclinação (sem água) e cada inclinação que define dentro de (0, 300 %].
 */
function edgeProblems(r: Roof, name: string): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  const push = (code: string, message: string): void => void out.push({ severity: 'error', code, message, elementId: r.id });
  const n = r.boundary.length;
  if (r.edgeSlopes.length !== n || r.edgeOverhangs.length !== n) {
    push('roof-edges-length', `Roof ${name}: the edge list (${r.edgeSlopes.length} slopes, ${r.edgeOverhangs.length} overhangs) do not match the outline (${n} arestas).`);
  }
  if (r.edgeSag) {
    if (r.edgeSag.length !== n) {
      push('roof-edge-sag-length', `Roof ${name}: the rise list (${r.edgeSag.length}) does not match the outline (${n} arestas).`);
    } else if (r.edgeSag.some((v, i) => !Number.isFinite(v) || Math.abs(v) > Math.hypot(r.boundary[(i + 1) % n]!.x - r.boundary[i]!.x, r.boundary[(i + 1) % n]!.y - r.boundary[i]!.y) / 2 + 1e-9)) {
      push('roof-edge-sag-invalid', `Roof ${name}: the rise of an edge is more than half its chord or is not a finite number.`);
    }
  }
  if (r.shape !== 'edges') return out;
  // Sem nenhuma aresta com inclinação o telhado é plano (como no Revit): aviso, não erro.
  if (!r.edgeSlopes.some((s) => s !== null && s !== undefined)) {
    out.push({ severity: 'warning', code: 'roof-all-flat', message: `Roof ${name} is flat: no edge defines a slope; the plane stays at eave height.`, elementId: r.id });
  }
  r.edgeSlopes.forEach((s, i) => {
    if (s === null || s === undefined) return;
    if (!Number.isFinite(s) || s <= 0 || s > MAX_PERCENT) {
      push('roof-edge-slope-invalid', `Slope of edge ${i + 1} of roof ${name} invalid: ${s} % must be between 0 and ${MAX_PERCENT} %.`);
    }
  });
  return out;
}

/** Ângulo (graus) até o qual uma aresta conta como paralela à cumeeira de duas águas. */
const RIDGE_PARALLEL_DEG = 5;

/**
 * Cumeeira de duas águas ('gable') sem nenhuma aresta do contorno paralela a `dir` (± 5°): a cumeeira segue as arestas do
 * contorno, não a direção informada. Aviso, não erro: o telhado continua calculado. Só com direção unitária.
 */
function ridgeProblems(r: Roof, name: string): ValidationIssue[] {
  if (r.shape !== 'gable' || dirProblem(r)) return [];
  const sinTol = Math.sin((RIDGE_PARALLEL_DEG * Math.PI) / 180);
  const n = r.boundary.length;
  const parallel = r.boundary.some((a, i) => {
    const c = r.boundary[(i + 1) % n]!;
    const l = Math.hypot(c.x - a.x, c.y - a.y);
    return l > 1e-12 && Math.abs(((c.x - a.x) * r.dir.y - (c.y - a.y) * r.dir.x) / l) <= sinTol;
  });
  if (parallel) return [];
  return [
    {
      severity: 'warning',
      code: 'roof-ridge-off-edges',
      message: `Roof ${name}: the ridge follows the outline's edges: no edge is parallel to the given direction.`,
      elementId: r.id,
    },
  ];
}

/** Águas livres com polígono de menos de 3 pontos, área zero ou direção de subida nula. */
function planeProblems(r: Roof, name: string, units: ReturnType<typeof unitsOf>): ValidationIssue[] {
  if (r.shape !== 'free') return [];
  const out: ValidationIssue[] = [];
  const push = (code: string, message: string): void => void out.push({ severity: 'error', code, message, elementId: r.id });
  r.planes.forEach((pl, k) => {
    const water = `free plane ${k + 1} of roof ${name}`;
    if (pl.polygon.length < 3) return push('roof-plane-degenerate', `A ${water} tem ${pl.polygon.length} point(s); the minimum is 3.`);
    const area = Math.abs(ringArea(pl.polygon));
    if (area <= ZERO_AREA) return push('roof-plane-degenerate', `A ${water} has an area of ${fmtArea(area, units)}; it must be greater than zero.`);
    if (!(Math.hypot(pl.up.x, pl.up.y) > 1e-9)) push('roof-plane-degenerate', `A ${water} has no rise direction.`);
    if (!Number.isFinite(pl.percent) || Math.abs(pl.percent) > MAX_PERCENT) {
      push('roof-slope-invalid', `Slope of ${water} invalid: the percentage ${pl.percent} is not finite or is over ${MAX_PERCENT} %.`);
    }
  });
  return out;
}

function roofIssuesOf(p: Project, r: Roof): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  const name = label(r);
  const push = (severity: ValidationIssue['severity'], code: string, message: string): void => void out.push({ severity, code, message, elementId: r.id });
  if (r.boundary.length < 3) push('error', 'roof-few-points', `Roof ${name} tem ${r.boundary.length} point(s) in the outline; the minimum is 3.`);
  r.holes.forEach((h, k) => {
    if (h.length < 3) push('error', 'roof-few-points', `Furo ${k + 1} of roof ${name} tem ${h.length} point(s); the minimum is 3.`);
  });
  if (!p.roofTypes[r.typeId]) push('error', 'roof-type-missing', `Roof ${name} uses type "${r.typeId}", which does not exist in the project.`);
  if (!p.levels.some((l) => l.id === r.levelId)) push('error', 'roof-level-missing', `Roof ${name} is on level "${r.levelId}", which does not exist.`);
  const slope = slopeProblem(r);
  if (slope) push('error', 'roof-slope-invalid', `Slope of roof ${name} invalid: ${slope}.`);
  const dir = dirProblem(r);
  if (dir) push('error', 'roof-slope-invalid', `Direction of roof ${name} invalid: ${dir}.`);
  out.push(...planeProblems(r, name, unitsOf(p)));
  out.push(...edgeProblems(r, name));
  out.push(...mansardProblems(r, name, unitsOf(p)));
  if (r.boundary.length < 3) return out;

  if (selfIntersects(r.boundary)) push('error', 'roof-self-intersect', `The outline of roof ${name} crosses itself.`);
  r.holes.forEach((h, k) => {
    if (h.length >= 3 && selfIntersects(h)) push('error', 'roof-self-intersect', `O furo ${k + 1} of roof ${name} crosses itself.`);
  });
  const area = roofPlanArea(r);
  if (area <= ZERO_AREA) push('error', 'roof-zero-area', `Roof ${name} has a plan area of ${fmtArea(area, unitsOf(p))}; it must be greater than zero.`);
  r.holes.forEach((h, k) => {
    if (h.length >= 3 && holeOutside(r.boundary, h)) push('error', 'roof-hole-outside', `O furo ${k + 1} of roof ${name} is outside the outline.`);
  });
  out.push(...ridgeProblems(r, name));
  return out;
}

/** Área comum (metros quadrados) de duas áreas; 0 quando as caixas nem se tocam. */
function commonArea(a: MultiPolygon, boxA: Box, b: MultiPolygon, boxB: Box): number {
  return boxesOverlap(boxA, boxB) ? multiArea(intersection(a, b)) : 0;
}

/** Telhados do mesmo nível com área em planta em comum acima de 1 cm quadrado (warning). Só contornos válidos. */
function roofOverlaps(roofs: Roof[], units: ReturnType<typeof unitsOf>): ValidationIssue[] {
  const shapes = roofs
    .filter((r) => r.boundary.length >= 3 && !selfIntersects(r.boundary))
    .map((r) => ({ r, poly: [roofPolygon(r)], box: boxOf(roofPolygon(r).flat()) }));
  const out: ValidationIssue[] = [];
  for (let i = 0; i < shapes.length; i++) {
    for (let j = i + 1; j < shapes.length; j++) {
      const a = shapes[i]!;
      const b = shapes[j]!;
      if (a.r.levelId !== b.r.levelId) continue;
      const common = commonArea(a.poly, a.box, b.poly, b.box);
      if (common <= OVERLAP_MIN) continue;
      out.push({
        severity: 'warning',
        code: 'roof-overlap',
        message: `Roofs ${label(a.r)} e ${label(b.r)} overlap on the same level: ${fmtArea(common, units)} in common.`,
        elementId: a.r.id,
      });
    }
  }
  return out;
}

/** Problemas dos telhados do projeto: geometria, inclinação (única e por aresta), águas livres, tipo, nível, forma e sobreposição. */
export function roofIssues(p: Project): ValidationIssue[] {
  const roofs = Object.values(p.elements).filter(isRoof);
  return [...roofs.flatMap((r) => roofIssuesOf(p, r)), ...roofOverlaps(roofs, unitsOf(p))];
}
