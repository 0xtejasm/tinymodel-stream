/**
 * PDF rendering, shared by the page rail, the stage preview and export.
 * pdfjs-dist is imported lazily so it is not part of any other route.
 */
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist';

type Pdfjs = typeof import('pdfjs-dist');

let pdfjsPromise: Promise<Pdfjs> | null = null;

export function loadPdfjs(): Promise<Pdfjs> {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const lib = await import('pdfjs-dist');
      const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
      lib.GlobalWorkerOptions.workerSrc = worker;
      return lib;
    })();
  }
  return pdfjsPromise;
}

export async function openPdf(source: Uint8Array, password?: string): Promise<PDFDocumentProxy> {
  const lib = await loadPdfjs();
  // pdfjs takes ownership of the buffer it is given; keep our copy intact
  // because the same bytes are used for editing and export.
  const task = lib.getDocument({
    data: source.slice(),
    password,
  });
  return task.promise;
}

export function pageRotation(page: PDFPageProxy, extra: number): number {
  return (((page.rotate + extra) % 360) + 360) % 360;
}

export function fitScale(
  page: PDFPageProxy,
  extraRotation: number,
  maxWidth: number,
  maxHeight = 0,
): number {
  const viewport = page.getViewport({ scale: 1, rotation: pageRotation(page, extraRotation) });
  let scale = maxWidth / viewport.width;
  if (maxHeight > 0) scale = Math.min(scale, maxHeight / viewport.height);
  return Math.max(0.05, scale);
}

export interface StageRender {
  task: RenderTask;
  width: number;
  height: number;
}

/** Draw a page onto an existing canvas at a CSS width, capped by height. */
export function renderPage(
  page: PDFPageProxy,
  canvas: HTMLCanvasElement,
  extraRotation: number,
  cssWidth: number,
  maxHeight = 0,
  dpr = window.devicePixelRatio || 1,
): StageRender {
  const rotation = pageRotation(page, extraRotation);
  const base = page.getViewport({ scale: 1, rotation });
  let scale = cssWidth / base.width;
  if (maxHeight > 0) scale = Math.min(scale, maxHeight / base.height);
  const viewport = page.getViewport({ scale: scale * dpr, rotation });

  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  canvas.style.width = `${(viewport.width / dpr).toFixed(2)}px`;
  canvas.style.height = `${(viewport.height / dpr).toFixed(2)}px`;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available.');
  context.save();
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.restore();

  const task = page.render({ canvas, viewport });
  return { task, width: viewport.width / dpr, height: viewport.height / dpr };
}

/** A small PNG data URL for the page rail. */
export async function renderThumbnail(
  page: PDFPageProxy,
  extraRotation: number,
  width: number,
): Promise<string> {
  const rotation = pageRotation(page, extraRotation);
  const base = page.getViewport({ scale: 1, rotation });
  const scale = width / base.width;
  const viewport = page.getViewport({ scale, rotation });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const context = canvas.getContext('2d');
  if (!context) return '';
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, viewport }).promise;
  return canvas.toDataURL('image/png');
}

/** Rasterize one page with black redaction boxes burned in, for export. */
export async function rasterizeRedacted(
  page: PDFPageProxy,
  extraRotation: number,
  redactions: { x: number; y: number; w: number; h: number }[],
  scale = 2,
): Promise<{ png: Uint8Array; width: number; height: number }> {
  const rotation = pageRotation(page, extraRotation);
  const viewport = page.getViewport({ scale, rotation });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, viewport }).promise;

  // Painting over the rendered pixels removes the text underneath: the
  // exported page is an image, not a rectangle drawn on top of live text.
  context.fillStyle = '#000000';
  for (const rect of redactions) {
    context.fillRect(
      Math.round(rect.x * canvas.width),
      Math.round(rect.y * canvas.height),
      Math.max(1, Math.round(rect.w * canvas.width)),
      Math.max(1, Math.round(rect.h * canvas.height)),
    );
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not rasterize that page.');
  return {
    png: new Uint8Array(await blob.arrayBuffer()),
    width: viewport.width / scale,
    height: viewport.height / scale,
  };
}
