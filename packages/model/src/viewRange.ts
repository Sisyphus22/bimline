/**
 * Intervalo de vista da planta de um nível (Revit: View Range; docs/05 §5, decisão 0013).
 * Todas as cotas são em metros RELATIVAS à elevação do nível da planta.
 */
export interface ViewRange {
  /** Topo: acima dele nada aparece (padrão 2,30 m, como o Revit). */
  top: number;
  /** Plano de corte: elementos que o atravessam são desenhados cortados (padrão 1,20 m). */
  cut: number;
  /** Base: abaixo dela só a profundidade de vista (padrão 0). */
  bottom: number;
  /** Profundidade de vista: cota (≤ base) até onde elementos abaixo da base aparecem no estilo "além" (padrão = base). */
  depth: number;
  /** Direção da vista: 'down' = planta baixa; 'up' = planta de forro (decisão 0021: sem limite superior, abaixo do corte não sai). */
  direction: 'down' | 'up';
}

export const DEFAULT_VIEW_RANGE: ViewRange = { top: 2.3, cut: 1.2, bottom: 0, depth: 0, direction: 'down' };

/** Mensagens de validação (pt-BR) na ordem das regras: topo ≥ corte ≥ base ≥ profundidade. */
export function viewRangeIssues(v: ViewRange): string[] {
  const out: string[] = [];
  const finite = [v.top, v.cut, v.bottom, v.depth].every((x) => typeof x === 'number' && Number.isFinite(x));
  if (!finite) out.push('The view range heights must be finite numbers, in metres.');
  else {
    if (!(v.top >= v.cut)) out.push('The top of the view range must be at or above the cut plane.');
    if (!(v.cut >= v.bottom)) out.push('The cut plane must be at or above the bottom of the view range.');
    if (!(v.depth <= v.bottom)) out.push('The view depth must be at or below the bottom of the view range.');
  }
  if (v.direction !== 'down' && v.direction !== 'up') out.push('The view direction must be "down" or "up".');
  return out;
}

/** Cópia com valores finitos (NaN/∞ viram o padrão) e ordem topo ≥ corte ≥ base ≥ profundidade forçada. */
export function normalizeViewRange(v: Partial<ViewRange> | undefined): ViewRange {
  const d = DEFAULT_VIEW_RANGE;
  const num = (x: unknown, f: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : f);
  const cut = num(v?.cut, d.cut);
  const bottom = Math.min(num(v?.bottom, d.bottom), cut);
  return {
    top: Math.max(num(v?.top, d.top), cut),
    cut,
    bottom,
    depth: Math.min(num(v?.depth, bottom), bottom),
    direction: v?.direction === 'up' ? 'up' : 'down',
  };
}
