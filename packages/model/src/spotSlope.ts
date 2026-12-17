/**
 * Spot Slope (Revit: Annotate ▸ Dimension ▸ Spot Slope): the text and the arrow of a slope annotation. The value is a
 * ratio (rise/run), the same base as the `slope` quantity of the project units.
 */
import type { Vec2 } from '@hestia/geom';
import { formatQuantity } from './unitsFormat.ts';
import { unitsOf } from './units.ts';
import type { Project, SpotAnnotation, SpotSlopeFormat } from './types.ts';

/** Paper sizes of the slope arrow (mm on the printed sheet). */
export const SPOT_SLOPE_ARROW_MM = 14;
export const SPOT_SLOPE_HEAD_MM = 2.4;
export const SPOT_SLOPE_TEXT_MM = 2.5;
/** In sections and elevations the arrow sits this far above the sloped line, so it does not cover it. */
export const SPOT_SLOPE_SECTION_OFFSET_MM = 1.6;

export const SPOT_SLOPE_FORMATS: readonly SpotSlopeFormat[] = ['project', 'percent', 'degrees', 'ratio'];

/** Text of a slope (rise/run ≥ 0) in the chosen format. `project` follows Manage ▸ Project Units ▸ Slope. */
export function formatSpotSlope(p: Project, slope: number, format: SpotSlopeFormat = 'project'): string {
  const u = unitsOf(p);
  const s = Math.abs(slope);
  switch (format) {
    case 'percent':
      return formatQuantity(u, 'slope', s, { unit: 'percent', decimals: 2 });
    case 'degrees':
      return formatQuantity(u, 'slope', s, { unit: 'deg', decimals: 2 });
    case 'ratio': {
      if (s < 1e-9) return '1:∞';
      const run = 1 / s;
      const decimals = run >= 100 ? 0 : 1;
      const rounded = Number(run.toFixed(decimals));
      const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(decimals);
      return `1:${u.decimalSymbol === ',' ? text.replace('.', ',') : text}`;
    }
    default:
      return formatQuantity(u, 'slope', s);
  }
}

/** Unit vector of the arrow: along the slope, towards the low end, or the high end when the arrow points up. */
export function spotSlopeArrowDir(down: Vec2, pointsUp: boolean | undefined): Vec2 {
  const len = Math.hypot(down.x, down.y) || 1;
  const d = { x: down.x / len, y: down.y / len };
  return pointsUp ? { x: -d.x, y: -d.y } : d;
}

/** Stored values of a Spot Slope annotation (used when the host is gone, and always in sections). */
export function storedSpotSlope(spot: Pick<SpotAnnotation, 'slope' | 'slopeDir'>): { slope: number; down: Vec2 } | null {
  if (typeof spot.slope !== 'number' || !Number.isFinite(spot.slope) || !spot.slopeDir) return null;
  return { slope: spot.slope, down: spot.slopeDir };
}
