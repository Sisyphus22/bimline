import { formatSpotSlope, newId, type SpotAnnotation } from '@hestia/model';
import { spotSlopeAt } from '@hestia/engine';
import type { Vec2 } from '@hestia/geom';
import { addSectionSpot, ToolBase, viewPlanId } from './base.ts';
import { pickAt } from './pick.ts';
import type { PointerInfo, PreviewItem } from './types.ts';

/** Arrow length of the preview, in screen pixels (the placed annotation uses paper millimetres). */
const PREVIEW_ARROW_PX = 64;

/** Slope (rise/run) and downhill unit vector of a section line from a to b, in (t, z) coordinates; null if flat or vertical. */
export function sectionLineSlope(a: Vec2, b: Vec2): { slope: number; down: Vec2 } | null {
  const dx = b.x - a.x;
  const dz = b.y - a.y;
  const len = Math.hypot(dx, dz);
  if (len < 1e-6 || Math.abs(dx) < 1e-6) return null;
  const slope = Math.abs(dz) / Math.abs(dx);
  if (slope < 1e-4) return null;
  const sign = dz > 0 ? -1 : 1; // towards the lower end
  return { slope, down: { x: (sign * dx) / len, y: (sign * dz) / len } };
}

/** Preview arrow (shaft + head outline) and its value text, centred on `c`. */
export function slopeArrowPreview(c: Vec2, down: Vec2, text: string, mpp: number): PreviewItem[] {
  const half = (PREVIEW_ARROW_PX / 2) * mpp;
  const tail = { x: c.x - down.x * half, y: c.y - down.y * half };
  const tip = { x: c.x + down.x * half, y: c.y + down.y * half };
  const hl = 11 * mpp;
  const hw = 4 * mpp;
  const base = { x: tip.x - down.x * hl, y: tip.y - down.y * hl };
  const n = { x: -down.y, y: down.x };
  let rot = (Math.atan2(down.y, down.x) * 180) / Math.PI;
  while (rot > 90) rot -= 180;
  while (rot <= -90) rot += 180;
  const rad = (rot * Math.PI) / 180;
  const up = { x: -Math.sin(rad), y: Math.cos(rad) };
  return [
    { kind: 'line', a: tail, b: tip },
    { kind: 'polygon', ring: [tip, { x: base.x + n.x * hw, y: base.y + n.y * hw }, { x: base.x - n.x * hw, y: base.y - n.y * hw }] },
    { kind: 'label', at: { x: c.x + up.x * 12 * mpp, y: c.y + up.y * 12 * mpp }, text, rotation: rot },
  ];
}

/**
 * Spot Slope (Revit: Annotate ▸ Dimension ▸ Spot Slope).
 * - Plan: hover a roof, a sloped slab or a ramp; the arrow shows which way it runs down and how steep it is. Click to place.
 *   The annotation stays linked to the element and updates when its slope changes.
 * - Section / elevation: click two points on a sloped line (snaps work); the slope between them is placed at the middle.
 */
export class SpotSlopeTool extends ToolBase {
  readonly id = 'spotSlope';
  readonly label = 'Spot Slope';
  private first: Vec2 | null = null;

  override get hint(): string {
    return this.isSection()
      ? 'Click the first point of a sloped line.'
      : 'Hover a roof, a sloped slab or a ramp, then click to place the slope arrow.';
  }

  protected reset(): void {
    this.first = null;
    this.items = [];
    this.inf = null;
  }

  protected busy(): boolean {
    return this.first !== null;
  }

  private isSection(): boolean {
    return Boolean(this.env.section?.() || this.env.isSectionView?.());
  }

  private hitAt(pt: Vec2): ReturnType<typeof spotSlopeAt> {
    const p = this.env.project();
    const levelId = this.env.levelId();
    const under = pickAt(p, levelId, pt, this.env.metersPerPixel(), this.env);
    return spotSlopeAt(p, levelId, pt, under?.id ?? null);
  }

  override move(p: PointerInfo): void {
    const pt = this.snap(p).point;
    const mpp = this.env.metersPerPixel();
    const pr = this.env.project();
    if (this.isSection()) {
      if (!this.first) {
        this.items = [{ kind: 'point', at: pt }];
        return;
      }
      const s = sectionLineSlope(this.first, pt);
      const mid = { x: (this.first.x + pt.x) / 2, y: (this.first.y + pt.y) / 2 };
      this.items = [{ kind: 'line', a: this.first, b: pt, dashed: true }, ...(s ? slopeArrowPreview(mid, s.down, formatSpotSlope(pr, s.slope), mpp) : [])];
      return;
    }
    const hit = this.hitAt(pt);
    this.items = hit
      ? [{ kind: 'highlight', ids: [hit.hostId] }, ...slopeArrowPreview(pt, hit.down, formatSpotSlope(pr, hit.slope), mpp)]
      : [{ kind: 'point', at: pt }, { kind: 'label', at: pt, text: 'No slope here' }];
  }

  override click(p: PointerInfo): void {
    const pt = this.snap(p).point;
    if (this.isSection()) {
      if (!this.first) {
        this.first = pt;
        this.env.say('Click the second point of the sloped line.');
        return;
      }
      const s = sectionLineSlope(this.first, pt);
      if (!s) {
        this.env.say('That line is flat or vertical. Click two points on a sloped line.');
        return;
      }
      const mid = { x: (this.first.x + pt.x) / 2, y: (this.first.y + pt.y) / 2 };
      const spot: SpotAnnotation = { id: newId('spot'), kind: 'slope', target: mid, at: { ...mid }, slope: s.slope, slopeDir: s.down };
      if (!addSectionSpot(this.env, spot)) {
        this.env.say('The section is still being drawn. Try again in a moment.');
        return;
      }
      this.reset();
      this.env.say('Spot slope inserted. Click the first point of another sloped line.');
      return;
    }
    const hit = this.hitAt(pt);
    if (!hit) {
      this.env.say('No sloped surface here. Spot Slope works on roofs, sloped slabs and ramps.');
      return;
    }
    const spot: SpotAnnotation = {
      id: newId('spot'),
      kind: 'slope',
      target: { ...pt },
      at: { ...pt },
      slope: hit.slope,
      slopeDir: hit.down,
      hostId: hit.hostId,
    };
    this.env.exec({ type: 'addSpot', levelId: this.env.levelId(), planId: viewPlanId(this.env), item: spot });
    this.items = [];
    this.env.say('Spot slope inserted.');
  }
}
