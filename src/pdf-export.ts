/**
 * Page-level PDF editing: reorder, rotate, delete, extract and true
 * rasterized redaction. pdf-lib is imported lazily only when exporting.
 */
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { PDFPage } from 'pdf-lib';
import { rasterizeRedacted } from './pdf-render';

export interface RedactionBox {
  /** Normalised to the displayed page: 0–1 from the left. */
  x: number;
  /** Normalised to the displayed page: 0–1 from the top. */
  y: number;
  w: number;
  h: number;
}

export interface ExportPage {
  sourceIndex: number;
  /** Extra rotation added by the editor, in degrees. */
  rotation: number;
  redactions: RedactionBox[];
}

interface SequenceItem {
  copy?: unknown;
  image?: { width: number; height: number; png: Uint8Array };
  width: number;
  height: number;
}

/**
 * Build a new PDF from the chosen pages. Redacted pages become images. With
 * `flatten`, every page becomes an image, so the export has no text layer.
 */
export async function buildPdf(
  source: Uint8Array,
  pdf: PDFDocumentProxy,
  pages: ExportPage[],
  flatten = false,
): Promise<Blob> {
  const { PDFDocument, degrees } = await import('pdf-lib');
  const src = await PDFDocument.load(source.slice(), {
    ignoreEncryption: true,
    updateMetadata: false,
  });
  // A fresh document with no Info dict: no Title, Author, Subject, Keywords,
  // Producer, Creator or dates are written. pdf-lib would otherwise stamp
  // itself and the current time on every save.
  const out = await PDFDocument.create({ updateMetadata: false });

  const plain = [...new Set(pages.filter((page) => page.redactions.length === 0).map((page) => page.sourceIndex))];
  const copied = plain.length > 0 ? await out.copyPages(src, plain) : [];
  const byIndex = new Map<number, PDFPage>(plain.map((index, position) => [index, copied[position]]));

  const sequence: SequenceItem[] = [];
  for (const entry of pages) {
    if (flatten || entry.redactions.length > 0) {
      const page = await pdf.getPage(entry.sourceIndex + 1);
      const image = await rasterizeRedacted(page, entry.rotation, entry.redactions);
      sequence.push({ image, width: image.width, height: image.height });
      continue;
    }
    const page = byIndex.get(entry.sourceIndex);
    if (!page) continue;
    const base = src.getPage(entry.sourceIndex).getRotation().angle;
    page.setRotation(degrees((((base + entry.rotation) % 360) + 360) % 360));
    sequence.push({ copy: page, width: 0, height: 0 });
  }

  for (const item of sequence) {
    if (item.copy) {
      out.addPage(item.copy as PDFPage);
    } else if (item.image) {
      const embedded = await out.embedPng(item.image.png);
      const page = out.addPage([item.width, item.height]);
      page.drawImage(embedded, { x: 0, y: 0, width: item.width, height: item.height });
    }
  }

  if (out.getPageCount() === 0) throw new Error('There are no pages left to export.');
  const bytes = await out.save();
  return new Blob([bytes as unknown as BlobPart], { type: 'application/pdf' });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function downloadPdf(
  source: Uint8Array,
  pdf: PDFDocumentProxy,
  pages: ExportPage[],
  filename: string,
  flatten = false,
): Promise<void> {
  downloadBlob(await buildPdf(source, pdf, pages, flatten), filename);
}
