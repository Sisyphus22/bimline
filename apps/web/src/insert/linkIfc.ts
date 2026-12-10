/**
 * Insert ▸ Link IFC: brings another IFC model into the open project as reference geometry, like a link in Revit.
 * The IFC is read into a separate project, its 3D scene is built off screen, and each element's triangles become one
 * generic element ("Link: <file> · <kind> <name>") on the lowest level, at the IFC's own coordinates. The linked model
 * can be hidden, moved or deleted, but its walls and doors are not editable as walls and doors (as with a Revit link).
 * Everything goes in as one Undo step.
 */
import { resolveLevelTs } from '@hestia/engine';
import { ModelScene } from '@hestia/render';
import type { Project } from '@hestia/model';
import { editor } from '../editor/controller.ts';
import { importIfcText } from '../editor/ifcImport.ts';
import { appModelPort } from '../plugins/appModelPort.ts';
import { extractElementMeshes } from '../plugins/sceneExport.ts';

export const LINK_ID = 'Link IFC';

const COLORS: Record<string, string> = {
  wall: '#d9dde2', curtainWall: '#a9d3ef', floor: '#c4c9cf', slab: '#b7bdc4', roof: '#b46b52', ceiling: '#eef0f2',
  door: '#a77b52', window: '#9fd0f0', opening: '#9fd0f0', column: '#aeb6bf', beam: '#9aa4ae', stair: '#c8ccd1',
  railing: '#6f7780', ramp: '#c8ccd1', generic: '#cfd3d8', component: '#c9b79c', furniture: '#c9b79c',
};

/** Above this the project file would get very large: the user is told to link a smaller part of the model. */
const MAX_VERTICES = 1_500_000;

/** Convex hull of the plan points, so the linked element has an outline in plan views. */
function hull(points: Array<[number, number]>): Array<{ x: number; y: number }> {
  const pts = [...new Map(points.map((p) => [`${p[0].toFixed(3)},${p[1].toFixed(3)}`, p])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return [];
  const cross = (o: [number, number], a: [number, number], b: [number, number]): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Array<[number, number]> = [];
  for (const p of pts) { while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0) lower.pop(); lower.push(p); }
  const upper: Array<[number, number]> = [];
  for (const p of [...pts].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0) upper.pop(); upper.push(p); }
  const h = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  return h.length >= 3 ? h.map(([x, y]) => ({ x, y })) : [];
}

export interface LinkResult { made: number; skipped: number; file: string }

/** Builds the link commands from an already imported IFC project (separate so it can be tested). */
export function linkCommands(src: Project, meshes: Map<string, { positions: number[]; indices: number[] }>, file: string, target: Project, newId: () => string): { commands: unknown[]; made: number; skipped: number; vertices: number } {
  const levelId = [...target.levels].sort((a, b) => a.elevation - b.elevation)[0]?.id ?? target.levels[0]!.id;
  const short = file.replace(/\.ifc$/i, '');
  const commands: unknown[] = [];
  let skipped = 0;
  let vertices = 0;
  for (const [id, m] of meshes) {
    const e = src.elements[id] as { kind?: string; name?: string; mark?: string } | undefined;
    if (!e || !m.positions.length || m.indices.length < 3) { skipped += 1; continue; }
    const kind = e.kind ?? 'element';
    if (kind === 'terrain' || kind === 'room' || kind === 'area') { skipped += 1; continue; }
    const plan: Array<[number, number]> = [];
    for (let i = 0; i < m.positions.length; i += 3) plan.push([m.positions[i]!, m.positions[i + 1]!]);
    const outline = hull(plan);
    vertices += m.positions.length / 3;
    commands.push({
      type: 'addGeneric',
      generic: {
        id: newId(), kind: 'generic', levelId,
        name: `Link: ${short} · ${kind}${e.name ? ` ${e.name}` : e.mark ? ` ${e.mark}` : ''}`.slice(0, 120),
        sourceClass: 'IFCBUILDINGELEMENTPROXY',
        color: COLORS[kind] ?? '#cfd3d8',
        mesh: { positions: m.positions.map((v) => Math.round(v * 1e4) / 1e4), indices: m.indices },
        ...(outline.length ? { outline } : {}),
        ifcProperties: [{ name: 'LinkedFile', value: file, pset: 'Bimline_Link' }, { name: 'LinkedCategory', value: kind, pset: 'Bimline_Link' }],
      },
    });
  }
  return { commands, made: commands.length, skipped, vertices };
}

/** Asks for an .ifc file and links it into the open project. Resolves with what happened (or rejects with a reason). */
export async function linkIfcFile(file: File, onStatus: (s: string) => void): Promise<LinkResult> {
  onStatus(`Link IFC: reading ${file.name}…`);
  const { project: src } = await importIfcText(await file.text(), (p) => onStatus(`Link IFC: reading ${file.name} (${Math.round(p.fracao * 100)}%)…`));
  onStatus('Link IFC: building the 3D model…');
  const scene = new ModelScene({ instanciar: false, moveis: { sincrono: true } });
  let meshes: Map<string, { positions: number[]; indices: number[] }>;
  try {
    scene.update(src, src.levels.map((l) => resolveLevelTs(src, l.id)), { edges: false, shadows: false, dark: false });
    meshes = extractElementMeshes(scene.scene) as unknown as Map<string, { positions: number[]; indices: number[] }>;
  } finally {
    scene.dispose();
  }
  const r = linkCommands(src, meshes, file.name, editor.store.project, () => appModelPort.newId(LINK_ID, 'lk'));
  if (!r.made) throw new Error('The IFC file has no 3D elements Bimline can show.');
  if (r.vertices > MAX_VERTICES) throw new Error(`This IFC is too big to link (${Math.round(r.vertices / 1000)} thousand points). Export a smaller part of the model (one building or one level) and link that.`);
  const applied = appModelPort.apply(LINK_ID, file.name, r.commands);
  if (!applied.ok) throw new Error(applied.error);
  return { made: r.made, skipped: r.skipped, file: file.name };
}

/** Opens the file picker. */
export function pickAndLinkIfc(onStatus: (s: string) => void, onError: (s: string) => void): void {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.ifc';
  input.onchange = () => {
    const f = input.files?.[0];
    if (!f) return;
    linkIfcFile(f, onStatus)
      .then((r) => onStatus(`Linked ${r.file}: ${r.made} elements as reference geometry. Select them to move, hide or delete; Ctrl+Z undoes the link.`))
      .catch((e: unknown) => onError(e instanceof Error ? e.message : String(e)));
  };
  input.click();
}
