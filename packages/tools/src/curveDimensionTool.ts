import { add, mul, type Vec2 } from '@hestia/geom';
import { angularDimensionGeometry, formatDimension, newId, unitsOf, type CurveDimensionMeasure, type Dimension } from '@hestia/model';
import { curveDimensionData, curvesAt, type CurveRef } from '@hestia/engine';
import { ToolBase, viewPlanId } from './base.ts';
import { ocultosNaVista } from './visibilidade.ts';
import type { PointerInfo, PreviewItem } from './types.ts';

/** Pick tolerance around a curve, in screen pixels. */
const PICK_PX = 8;

export type CurveDimensionToolId = 'radialDimension' | 'diameterDimension' | 'arcLengthDimension';

export const CURVE_DIMENSION_TOOL: Record<CurveDimensionToolId, CurveDimensionMeasure> = {
  radialDimension: 'radius',
  diameterDimension: 'diameter',
  arcLengthDimension: 'arcLength',
};

const NAMES: Record<CurveDimensionMeasure, { pt: string; en: string }> = {
  radius: { pt: 'Cota radial', en: 'Radial dimension' },
  diameter: { pt: 'Cota de diâmetro', en: 'Diameter dimension' },
  arcLength: { pt: 'Cota de comprimento de arco', en: 'Arc length dimension' },
};

/**
 * Radial, Diameter and Arc Length dimensions (Revit: Annotate ▸ Dimension). Click a curve (a face or the centre line of
 * a curved wall, or an arc detail line), then click where the dimension goes: for radius and diameter the cursor sets the
 * direction of the leader; for arc length it sets how far from the curve the dimension arc runs. Tab cycles between
 * curves that overlap under the cursor. The dimension stays linked to the curve and updates when the wall/line changes.
 */
export class CurveDimensionTool extends ToolBase {
  readonly id: CurveDimensionToolId;
  readonly label: string;
  private readonly measure: CurveDimensionMeasure;
  private curve: CurveRef | null = null;
  private hover: CurveRef[] = [];
  private hoverIndex = 0;
  private previewDim: Dimension | null = null;

  constructor(env: ConstructorParameters<typeof ToolBase>[0], id: CurveDimensionToolId) {
    super(env);
    this.id = id;
    this.measure = CURVE_DIMENSION_TOOL[id];
    this.label = NAMES[this.measure].en;
  }

  private L(pt: string, en: string): string {
    return this.uiLang() === 'pt' ? pt : en;
  }

  override get hint(): string {
    if (this.curve) {
      return this.measure === 'arcLength'
        ? this.L('Clique para posicionar a linha de cota (a distância do arco vem do cursor).', 'Click to place the dimension line (the cursor sets its distance from the arc).')
        : this.L('Clique para posicionar a cota (o cursor define a direção da linha).', 'Click to place the dimension (the cursor sets the direction of the leader).');
    }
    return this.L(
      'Clique numa parede curva (face ou eixo) ou numa linha de detalhe em arco. Tab alterna as curvas sob o cursor.',
      'Click a curved wall (a face or its centre line) or an arc detail line. Tab cycles the curves under the cursor.',
    );
  }

  protected reset(): void {
    this.curve = null;
    this.hover = [];
    this.hoverIndex = 0;
    this.previewDim = null;
    this.items = [];
    this.inf = null;
  }

  protected busy(): boolean {
    return this.curve !== null;
  }

  private curveName(c: CurveRef): string {
    if (c.kind === 'detailLine') return this.L('Linha de detalhe', 'Detail line');
    if (c.kind === 'wallCenter') return this.L('Eixo da parede', 'Wall centre line');
    return this.L('Face da parede', 'Wall face');
  }

  private candidates(at: Vec2): CurveRef[] {
    if (this.env.section?.()) return [];
    const hidden = ocultosNaVista(this.env);
    return curvesAt(this.env.project(), this.env.levelId(), at, PICK_PX * this.env.metersPerPixel(), (id) => !hidden.has(id));
  }

  private updateHover(at: Vec2): void {
    const previous = this.hover[this.hoverIndex]?.key;
    this.hover = this.candidates(at);
    const found = previous ? this.hover.findIndex((c) => c.key === previous) : -1;
    this.hoverIndex = found >= 0 ? found : 0;
  }

  private current(): CurveRef | null {
    return this.hover[this.hoverIndex] ?? null;
  }

  /** The whole curve as short lines (highlighted while hovering or once picked). */
  private curveItems(c: CurveRef, dashed: boolean): PreviewItem[] {
    const n = Math.max(8, Math.ceil((Math.abs(c.sweep) / Math.PI) * 32));
    const at = (i: number): Vec2 => {
      const th = c.a0 + (c.sweep * i) / n;
      return { x: c.center.x + Math.cos(th) * c.radius, y: c.center.y + Math.sin(th) * c.radius };
    };
    const out: PreviewItem[] = [];
    for (let i = 1; i <= n; i++) out.push({ kind: 'line', a: at(i - 1), b: at(i), halo: true, dashed });
    out.push({ kind: 'label', at: at(n / 2), text: this.curveName(c) });
    return out;
  }

  private makeDimension(cursor: Vec2, id: string): Dimension | null {
    const c = this.curve;
    if (!c) return null;
    const angular = curveDimensionData(c, this.measure, cursor);
    const o = this.env.options();
    return {
      id,
      a: c.center,
      b: add(c.center, mul(angular.to, angular.radius)),
      offset: 0,
      angular,
      ...(o.dimensionPrecision !== undefined ? { precision: o.dimensionPrecision } : {}),
      ...(o.dimensionTextHeight !== undefined ? { textHeight: o.dimensionTextHeight } : {}),
      ...(o.dimensionTickStyle !== undefined ? { tickStyle: o.dimensionTickStyle } : {}),
    };
  }

  private refreshItems(): void {
    const items: PreviewItem[] = [];
    if (this.curve) items.push(...this.curveItems(this.curve, false));
    else {
      const c = this.current();
      if (c) items.push(...this.curveItems(c, true));
    }
    const g = this.previewDim ? angularDimensionGeometry(this.previewDim) : null;
    if (this.previewDim && g) {
      for (let i = 1; i < g.arc.length; i++) items.push({ kind: 'line', a: g.arc[i - 1]!, b: g.arc[i]! });
      for (const [a, b] of g.extensions) items.push({ kind: 'line', a, b });
      for (const [a, b] of g.ticks) items.push({ kind: 'line', a, b });
      items.push({ kind: 'label', at: g.textAt, text: formatDimension(this.previewDim, 0, unitsOf(this.env.project())), rotation: g.textRotation });
    }
    this.items = items;
  }

  override move(p: PointerInfo): void {
    this.raw = p.raw;
    if (this.curve) {
      this.previewDim = this.makeDimension(p.raw, 'preview-curve-dimension');
      this.refreshItems();
      return;
    }
    this.updateHover(p.raw);
    this.refreshItems();
  }

  override tab(): void {
    if (this.curve) return;
    if (this.hover.length < 2) return;
    this.hoverIndex = (this.hoverIndex + 1) % this.hover.length;
    this.refreshItems();
    this.env.say(`${this.curveName(this.current()!)}. ${this.hint}`);
  }

  override click(p: PointerInfo): void {
    this.raw = p.raw;
    if (this.env.section?.()) {
      this.env.say(this.L('Esta cota funciona nas plantas.', 'This dimension works in floor plans.'));
      return;
    }
    if (!this.curve) {
      this.updateHover(p.raw);
      const c = this.current();
      if (!c) {
        this.env.say(this.L('Nenhuma curva aqui. ', 'No curve here. ') + this.hint);
        return;
      }
      this.curve = c;
      this.previewDim = this.makeDimension(p.raw, 'preview-curve-dimension');
      this.refreshItems();
      this.env.say(this.hint);
      return;
    }
    const dimension = this.makeDimension(p.raw, newId('dim'));
    if (!dimension) return;
    this.env.exec({ type: 'addDimension', levelId: this.env.levelId(), planId: viewPlanId(this.env), dimension });
    this.reset();
    this.env.say(this.L(`${NAMES[this.measure].pt} criada. `, `${NAMES[this.measure].en} added. `) + this.hint);
  }
}
