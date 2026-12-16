import { dist, type Vec2 } from '@hestia/geom';
import { DIM_MIN_LENGTH } from '@hestia/model';
import { DimensionTool, type DimMode } from './dimensionTool.ts';
import type { PointerInfo } from './types.ts';

export type LinearAxis = 'horizontal' | 'vertical';

/** Below this (m) two points share an axis: only the other direction can be measured. */
const SAME_AXIS = 1e-6;

/**
 * Direction of a Linear dimension from where the cursor is, as in Revit: with the cursor above or below the picked
 * points the dimension is horizontal (measures the X distance); to their left or right it is vertical (Y distance).
 * In a corner, or between the points, the previous direction is kept (or the longer one is chosen the first time).
 * Points that share an X (or a Y) can only be measured the other way.
 */
export function linearAxisFor(points: readonly Vec2[], cursor: Vec2, previous?: LinearAxis): LinearAxis {
  let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const dx = maxX - minX;
  const dy = maxY - minY;
  if (dx <= SAME_AXIS) return 'vertical';
  if (dy <= SAME_AXIS) return 'horizontal';
  const outX = cursor.x < minX || cursor.x > maxX;
  const outY = cursor.y < minY || cursor.y > maxY;
  if (outY && !outX) return 'horizontal';
  if (outX && !outY) return 'vertical';
  return previous ?? (dx >= dy ? 'horizontal' : 'vertical');
}

/**
 * Linear dimension (Revit: Annotate ▸ Dimension ▸ Linear). Click two points, then click where the dimension line goes:
 * the dimension always measures straight across (horizontal) or straight up (vertical), even when the points are not
 * level with each other. Moving the cursor above/below the points gives a horizontal dimension, to the side a vertical
 * one; Space swaps between them. Each extension line starts at its own point. Everything else (snaps, wall references,
 * chains, families, typed offsets) is the Aligned dimension's.
 */
export class LinearDimensionTool extends DimensionTool {
  override readonly id = 'linearDimension';
  override readonly label = 'Linear Dimension';
  /** Direction from the cursor (updated on every move). */
  private axis: LinearAxis | null = null;
  /** Direction chosen with Space: wins over the cursor until the dimension is placed. */
  private forced: LinearAxis | null = null;

  private L(pt: string, en: string): string {
    return this.uiLang() === 'pt' ? pt : en;
  }

  override get hint(): string {
    if (this.choosingLine()) {
      return this.L(
        'Clique para posicionar a linha de cota: acima/abaixo dos pontos fica horizontal, ao lado fica vertical. Espaço alterna.',
        'Click to place the dimension line: above or below the points it is horizontal, to the side it is vertical. Space swaps.',
      );
    }
    return this.L('Clique no primeiro e no segundo ponto a cotar (horizontal ou vertical).', 'Click the first and second points to dimension (horizontally or vertically).');
  }

  /** The points are picked and the cursor now places the dimension line. */
  private choosingLine(): boolean {
    return (this.a !== null && this.b !== null) || this.offsetStage;
  }

  private pickedPoints(): Vec2[] {
    if (this.offsetStage) return this.chain;
    return this.a && this.b ? [this.a, this.b] : [];
  }

  /** Direction for the picked points: Space choice (when it measures something), else the cursor's. */
  private currentAxis(): LinearAxis {
    const pts = this.pickedPoints();
    const fallback = linearAxisFor(pts, pts[0] ?? { x: 0, y: 0 }, this.axis ?? undefined);
    const auto = this.axis ?? fallback;
    if (!this.forced) return auto;
    const span = (axis: LinearAxis): number => {
      if (pts.length < 2) return 0;
      const vals = pts.map((p) => (axis === 'horizontal' ? p.x : p.y));
      return Math.max(...vals) - Math.min(...vals);
    };
    return span(this.forced) > SAME_AXIS ? this.forced : auto;
  }

  protected override modeFor(a: Vec2, b: Vec2): DimMode {
    if (this.choosingLine()) return this.currentAxis();
    // While picking the points (rubber band, zero-length check): the longer direction.
    return Math.abs(b.x - a.x) >= Math.abs(b.y - a.y) ? 'horizontal' : 'vertical';
  }

  protected override measuresSomething(a: Vec2, b: Vec2): boolean {
    return dist(a, b) >= DIM_MIN_LENGTH && Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) >= DIM_MIN_LENGTH;
  }

  private follow(raw: Vec2): void {
    if (!this.choosingLine()) return;
    const pts = this.pickedPoints();
    if (pts.length >= 2) this.axis = linearAxisFor(pts, raw, this.axis ?? undefined);
  }

  private lastPointer: PointerInfo | null = null;

  override move(p: PointerInfo): void {
    this.lastPointer = p;
    this.follow(p.raw);
    super.move(p);
  }

  override click(p: PointerInfo): void {
    this.follow(p.raw);
    super.click(p);
  }

  override confirm(): void {
    const was = this.offsetStage;
    super.confirm();
    // A chain just closed (Enter): the cursor decides the direction from here on.
    if (!was && this.offsetStage) this.follow(this.raw);
  }

  /** Space: swap horizontal ↔ vertical for the dimension being placed. */
  override space(): void {
    if (!this.choosingLine()) return;
    const now = this.currentAxis();
    this.forced = now === 'horizontal' ? 'vertical' : 'horizontal';
    if (this.currentAxis() === now) {
      this.forced = null;
      this.env.say(this.L('Esses pontos só podem ser cotados nessa direção.', 'These points can only be dimensioned in this direction.'));
      return;
    }
    if (this.lastPointer) super.move(this.lastPointer);
    this.env.say(this.forced === 'horizontal' ? this.L('Cota horizontal (Espaço alterna).', 'Horizontal dimension (Space swaps).') : this.L('Cota vertical (Espaço alterna).', 'Vertical dimension (Space swaps).'));
  }

  onKey(k: string): boolean {
    if (k === ' ' && this.choosingLine()) {
      this.space();
      return true;
    }
    return false;
  }

  protected override reset(): void {
    super.reset();
    this.axis = null;
    this.forced = null;
  }
}
