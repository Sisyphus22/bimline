/**
 * Bimline: Insert ▸ Link Image / Link PDF / Image / Import PDF. A picture or a PDF page goes UNDER the plan of a level,
 * at a real-world size, half transparent, so you can trace walls over it (like Revit's image/PDF underlays).
 * The picture is kept inside the project file (compressed), so the project stays one portable file.
 */
import type { Command, Project } from '@hestia/model';

export interface Underlay {
  id: string;
  levelId: string;
  name: string;
  /** Bottom-left corner in plan (m). */
  x: number;
  y: number;
  /** Real width (m); the height follows the picture's proportions. */
  width: number;
  /** Picture width / height in pixels. */
  aspect: number;
  /** 0..1 */
  opacity: number;
  /** Where the pixels are kept: the add-in data space `bimline-img-<id>`. */
  source: 'image' | 'pdf';
}

export const UNDERLAY_PLUGIN = 'bimline';
export const imageSpace = (id: string): string => `bimline-img-${id}`;
/** Each picture must fit one data space (1 MiB of JSON); the project holds 4 MiB of such data in all. */
export const MAX_IMAGE_BYTES = 950_000;

export const underlaysOf = (p: Pick<Project, 'plugins'>): Underlay[] =>
  ((p.plugins?.data?.[UNDERLAY_PLUGIN]?.values?.underlays as Underlay[] | undefined) ?? []).filter((u) => u && typeof u.id === 'string');

export const imageDataOf = (p: Pick<Project, 'plugins'>, id: string): string | undefined =>
  p.plugins?.data?.[imageSpace(id)]?.values?.data as string | undefined;

export const setUnderlaysCmd = (list: Underlay[]): Command =>
  ({ type: 'setPluginData', pluginId: UNDERLAY_PLUGIN, key: 'underlays', value: list, schema: 1 }) as unknown as Command;

export const setImageCmd = (id: string, dataUrl: string): Command =>
  ({ type: 'setPluginData', pluginId: imageSpace(id), key: 'data', value: dataUrl, schema: 1 }) as unknown as Command;

export const deleteImageCmd = (id: string): Command =>
  ({ type: 'deletePluginData', pluginId: imageSpace(id), key: 'data' }) as unknown as Command;

/** Plan corners (bottom-left, top-right) of an underlay. */
export const underlayBox = (u: Underlay): { x0: number; y0: number; x1: number; y1: number } =>
  ({ x0: u.x, y0: u.y, x1: u.x + u.width, y1: u.y + u.width / Math.max(u.aspect, 1e-6) });

/** Real width of a PDF page drawn at 1:scale (page width in PDF points). */
export const pdfRealWidth = (pageWidthPt: number, scale: number): number => ((pageWidthPt / 72) * 25.4 * scale) / 1000;

/** Width after calibrating with two points: `measured` (m, on the picture as placed) should be `real` (m). */
export const calibratedWidth = (u: Underlay, measured: number, real: number): number => (measured > 1e-6 && real > 0 ? (u.width * real) / measured : u.width);

/** Draws a canvas into a JPEG data URL that fits the size limit, shrinking it if it must. */
export function canvasToFittingJpeg(src: HTMLCanvasElement): string {
  let canvas = src;
  for (let i = 0; i < 8; i++) {
    for (const q of [0.82, 0.7, 0.58]) {
      const url = canvas.toDataURL('image/jpeg', q);
      if (url.length <= MAX_IMAGE_BYTES) return url;
    }
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(canvas.width * 0.75));
    c.height = Math.max(1, Math.round(canvas.height * 0.75));
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(canvas, 0, 0, c.width, c.height);
    canvas = c;
  }
  return canvas.toDataURL('image/jpeg', 0.5);
}

/** Loads a picture file into a white-backed canvas, at most `max` pixels on its long side. */
export async function imageFileToCanvas(file: File, max = 2400): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('This picture could not be read. Use PNG, JPG, GIF, BMP or WebP.'));
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface PdfDoc { pages: number; render: (page: number, max?: number) => Promise<{ canvas: HTMLCanvasElement; widthPt: number; heightPt: number }> }

/** Opens a PDF with pdf.js (loaded only when needed). */
export async function openPdf(file: File): Promise<PdfDoc> {
  const pdfjs = await import('pdfjs-dist');
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  return {
    pages: doc.numPages,
    render: async (n, max = 2400) => {
      const page = await doc.getPage(Math.min(Math.max(1, n), doc.numPages));
      const base = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: Math.min(4, max / Math.max(base.width, base.height)) });
      const c = document.createElement('canvas');
      c.width = Math.round(vp.width);
      c.height = Math.round(vp.height);
      const g = c.getContext('2d')!;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: g, viewport: vp, canvas: c } as unknown as Parameters<typeof page.render>[0]).promise;
      return { canvas: c, widthPt: base.width, heightPt: base.height };
    },
  };
}

/** Opens the system file picker. */
export function pickFile(accept: string): Promise<File | null> {
  return new Promise((res) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = () => res(input.files?.[0] ?? null);
    input.click();
  });
}
