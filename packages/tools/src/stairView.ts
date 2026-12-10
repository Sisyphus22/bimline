import type { Vec2 } from '@hestia/geom';
import { chainItems, curveItems, partsPreview } from './stairPreview.ts';
import { counterText, type DraftReport, type StairSubmode, type StairTone } from './stairSketchState.ts';
import { strokePreview } from './stairStroke.ts';
import type { DrawState } from './stairDraw.ts';
import type { PreviewItem } from './types.ts';

/** Cor/tom da prévia do traçado em curso, pelo sub-modo. */
export function activeTone(sub: StairSubmode): StairTone {
  if (sub === 'espelhos') return 'riser';
  if (sub === 'caminhada') return 'path';
  if (sub === 'patamar') return 'landing';
  return 'boundary';
}

/**
 * Prévia da ferramenta: componentes (cada camada com o seu tom), degraus calculados, a linha que "Pegar linhas" pegaria
 * (`picks`: destaque e resultado), o traçado em curso (tracejado) e o contador ao cursor (em Espelhos, ou quando já há espelhos).
 */
export function buildItems(st: DrawState, q: Vec2, treads: PreviewItem[], rep: DraftReport, picks: PreviewItem[] = []): PreviewItem[] {
  const tone = activeTone(st.submode);
  const items: PreviewItem[] = [...partsPreview(st.parts), ...treads, ...picks];
  items.push(...chainItems(st.stroke.chain, tone, true));
  for (const c of strokePreview(st.stroke, q)) items.push(...curveItems(c, tone, true));
  if (st.submode === 'espelhos' || rep.created > 0) items.push({ kind: 'label', at: q, text: counterText(rep) });
  return items;
}

/** Dica do sub-modo (o que fazer agora), com o contador em Espelhos. */
export function hintText(st: Pick<DrawState, 'submode' | 'phase' | 'pick'>, rep: DraftReport): string {
  if (st.pick && st.submode !== 'patamar') {
    return 'Pick Lines: hover over a wall, stair line or slab or floor edge and click. Chain picks the whole chain; Offset moves the line away.';
  }
  switch (st.submode) {
    case 'limites':
      return st.phase === 'left' ? 'Left boundary: click the points; Enter closes it and moves to the right one.' : 'Right boundary: click the points; Enter closes it and moves to Risers.';
    case 'espelhos':
      return `Risers: click the start and end of each riser; Enter finishes. ${counterText(rep)}.`;
    case 'caminhada':
      return 'Path: click from the first to the last riser; Enter closes it.';
    case 'patamar':
      return 'Landing: draw a closed loop (close it at the start point).';
    default:
      return 'Finish: saves the stair.';
  }
}

/** Primeiro aviso do croqui (não bloqueia Concluir), para a mensagem de gravação. */
export function warningText(rep: DraftReport): string {
  const w = rep.issues.find((i) => i.severity === 'warning');
  return w ? `Aviso: ${w.message} ` : '';
}
