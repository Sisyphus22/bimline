import type { ReactElement } from 'react';
import { worldToScreen, type Viewport } from '@hestia/render';
import { useProject } from '../editor/controller.ts';
import { useUi } from '../editor/state.ts';
import { imageDataOf, underlayBox, underlaysOf } from '../insert/underlay.ts';

/**
 * Pictures and PDF pages linked under the plan (Insert ▸ Link Image / Link PDF). Drawn with "multiply", so the white
 * of the paper disappears and the model lines stay readable on top; clicks pass through to the drawing.
 */
export function ImageUnderlays({ v }: { v: Viewport | null }): ReactElement | null {
  const p = useProject();
  const levelId = useUi((s) => s.levelId);
  const show = useUi((s) => s.view === 'plan' && (s.planKind ?? 'floor') !== 'area');
  if (!v || !show) return null;
  const list = underlaysOf(p).filter((u) => u.levelId === levelId && u.opacity > 0);
  if (!list.length) return null;
  return (
    <div className="labels" aria-hidden="true" data-testid="underlays">
      {list.map((u) => {
        const src = imageDataOf(p, u.id);
        if (!src) return null;
        const b = underlayBox(u);
        const tl = worldToScreen(v, { x: b.x0, y: b.y1 });
        const br = worldToScreen(v, { x: b.x1, y: b.y0 });
        return (
          <img key={u.id} src={src} alt="" draggable={false}
            style={{ position: 'absolute', left: tl.x, top: tl.y, width: br.x - tl.x, height: br.y - tl.y, opacity: u.opacity, mixBlendMode: 'multiply', pointerEvents: 'none', userSelect: 'none' }} />
        );
      })}
    </div>
  );
}
