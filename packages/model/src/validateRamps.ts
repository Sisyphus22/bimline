import { rampBaseZ, rampTopZ } from './queries.ts';
import { isRamp, type Project, type Ramp } from './types.ts';
import { STAIR_MIN_HEIGHT } from './validateStairs.ts';
import type { ValidationIssue } from './validate.ts';

const label = (e: { id: string; mark: string }): string => (e.mark ? `"${e.mark}" (${e.id})` : `"${e.id}"`);

/** Erros simples de modelo da rampa: tipo, níveis e topo acima da base. A geometria do croqui é do motor. */
function rampIssuesOf(p: Project, r: Ramp): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  const name = label(r);
  const push = (code: string, message: string): void => void out.push({ severity: 'error', code, message, elementId: r.id });
  if (!p.rampTypes[r.typeId]) push('ramp-type-missing', `Ramp ${name} uses type "${r.typeId}", which does not exist in the project.`);
  const levelOk = p.levels.some((l) => l.id === r.levelId);
  if (!levelOk) push('ramp-level-missing', `Ramp ${name} is on level "${r.levelId}", which does not exist.`);
  const topOk = r.topLevelId === null || p.levels.some((l) => l.id === r.topLevelId);
  if (!topOk) push('ramp-top-level-missing', `Ramp ${name} has its top at level "${r.topLevelId}", which does not exist.`);
  if (levelOk && topOk && !(rampTopZ(p, r) - rampBaseZ(p, r) > STAIR_MIN_HEIGHT)) {
    push('ramp-top-not-above', 'The top level must be above the ramp\'s level.');
  }
  return out;
}

/** Problemas de modelo de todas as rampas do projeto. */
export function rampIssues(p: Project): ValidationIssue[] {
  return Object.values(p.elements)
    .filter(isRamp)
    .flatMap((r) => rampIssuesOf(p, r));
}
