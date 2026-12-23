import { createEffect, createMemo, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { render } from 'solid-js/web';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { openPdf, renderPage, renderThumbnail } from './pdf-render';
import { downloadBlob, downloadPdf, type ExportPage, type RedactionBox } from './pdf-export';
import { TASKS, taskBySlug, type LocalTask } from './tasks';
import {
  allowPdfEngine,
  canUsePdfEngine,
  consent,
  formatBytes,
  pdfEngineBytes,
} from './consent-store';

const MAX_BYTES = 60 * 1024 * 1024;
const MAX_PAGES = 400;
const PARSE_PAGES = 100;

const ICONS: Record<string, string> = {
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  rotateLeft: 'M3 4v5h5M3.6 9a8.5 8.5 0 1 1 1.9 8.4',
  rotateRight: 'M21 4v5h-5M20.4 9a8.5 8.5 0 1 0-1.9 8.4',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  trash: 'M4 7h16M9 7V5h6v2M6.5 7l1 13h9l1-13',
  extract: 'M12 3v11M7.5 9.5 12 14l4.5-4.5M4 20h16',
  download: 'M12 3v12M7 10l5 5 5-5M4 21h16',
  redact: 'M4 4h16v16H4zM8 9h8M8 12h8M8 15h5',
  undo: 'M9 7 4 12l5 5M4 12h9a6 6 0 0 1 6 6',
  reset: 'M3 12a9 9 0 1 0 3-6.7M3 4v5h5',
  close: 'm6 6 12 12M18 6 6 18',
  check: 'm5 13 4 4 10-11',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5zM4 5.5V21.5',
};

function Icon(props: { name: string; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={props.size ?? 15}
      height={props.size ?? 15}
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={ICONS[props.name] ?? ''} />
    </svg>
  );
}

interface Stage {
  w: number;
  h: number;
}

interface PageText {
  pageNum: number;
  pageLabel: string | null;
  width: number;
  height: number;
  text: string;
  markdown: string;
  needsOcr: boolean;
  reasons: string[];
}

interface ParseSummary {
  totalPages: number;
  text: string;
  pages: PageText[];
  ocr: boolean;
}

interface LoadedDocument {
  name: string;
  size: number;
  bytes: Uint8Array;
  pdf: PDFDocumentProxy;
  pageCount: number;
}

const pct = (value: number): string => `${(value * 100).toFixed(3)}%`;

const pages = (count: number): string => `${count} page${count === 1 ? '' : 's'}`;

const baseName = (name: string): string => name.replace(/\.pdf$/i, '') || 'document';

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

function describeError(message: string): string {
  if (/fetch|network|load failed/i.test(message)) {
    return 'The engine could not be downloaded. Check the connection and try again.';
  }
  if (/memory|alloc/i.test(message)) {
    return 'This PDF is too large for the browser to read in one go. Try a smaller file.';
  }
  return message;
}

function rotateBox(box: RedactionBox, direction: 90 | -90): RedactionBox {
  if (direction === 90) {
    return {
      x: clamp01(1 - (box.y + box.h)),
      y: clamp01(box.x),
      w: box.h,
      h: box.w,
    };
  }
  return {
    x: clamp01(box.y),
    y: clamp01(1 - (box.x + box.w)),
    w: box.h,
    h: box.w,
  };
}

export interface PdfStudioHandle {
  openFile: (file: File) => Promise<void>;
}

function PdfStudio(props: { compact?: boolean; onReady?: (handle: PdfStudioHandle) => void }) {
  // A task page can carry its slug here; the banner names the job and the
  // first step, so the visitor does not have to remember why they clicked.
  const job = createMemo<LocalTask | null>(() => {
    const slug = new URLSearchParams(window.location.search).get('job');
    return slug ? taskBySlug(slug) ?? null : null;
  });

  const [doc, setDoc] = createSignal<LoadedDocument | null>(null);
  const [order, setOrder] = createSignal<number[]>([]);
  const [rotation, setRotation] = createSignal<Record<number, number>>({});
  const [redactions, setRedactions] = createSignal<Record<number, RedactionBox[]>>({});
  const [selected, setSelected] = createSignal<number[]>([]);
  const [activeIndex, setActiveIndex] = createSignal(0);
  const [thumbs, setThumbs] = createSignal<Record<string, string>>({});
  const [dragging, setDragging] = createSignal(false);
  const [dragSource, setDragSource] = createSignal<number | null>(null);
  const [busy, setBusy] = createSignal('');
  const [error, setError] = createSignal('');
  const [notice, setNotice] = createSignal('');
  const [redactMode, setRedactMode] = createSignal(false);
  const [dragRect, setDragRect] = createSignal<RedactionBox | null>(null);
  const [stageBox, setStageBox] = createSignal<Stage>({ w: 0, h: 0 });
  const [rendered, setRendered] = createSignal<Stage>({ w: 0, h: 0 });

  const [summary, setSummary] = createSignal<ParseSummary | null>(null);
  const [textLoading, setTextLoading] = createSignal(false);
  const [textStage, setTextStage] = createSignal('');
  const [textError, setTextError] = createSignal('');
  const [ocrPage, setOcrPage] = createSignal(0);
  const [textView, setTextView] = createSignal<'page' | 'document'>('page');
  const [engineStored, setEngineStored] = createSignal(0);
  const [engineCached, setEngineCached] = createSignal(false);
  const saveData = (navigator as any).connection?.saveData === true;

  let canvas!: HTMLCanvasElement;
  let gateCard!: HTMLDivElement;
  let fileInput!: HTMLInputElement;
  let stageTask: RenderTask | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let renderToken = 0;
  let thumbToken = 0;

  const activeSource = createMemo(() => order()[activeIndex()] ?? -1);
  const activeRotation = createMemo(() => rotation()[activeSource()] ?? 0);
  const activeBoxes = createMemo<RedactionBox[]>(() => redactions()[activeSource()] ?? []);
  const needsOcrCount = createMemo(
    () => (summary() ? summary()!.pages.filter((page) => page.needsOcr).length : 0),
  );
  const activeText = createMemo(() => {
    const data = summary();
    const source = activeSource();
    if (!data || source < 0) return null;
    return data.pages.find((page) => page.pageNum === source + 1) ?? null;
  });

  const thumbKey = (source: number, turn: number): string => `${source}:${turn}`;

  /* ---------- text extraction ---------- */

  let worker: Worker | null = null;
  let pending: { resolve: (value: ParseSummary) => void; reject: (error: Error) => void } | null =
    null;

  function makeWorker(): Worker {
    if (worker) return worker;
    const created = new Worker(new URL('./pdf-worker.ts', import.meta.url), { type: 'module' });
    const fail = (message: string): void => {
      const current = pending;
      pending = null;
      setTextLoading(false);
      setTextStage('');
      current?.reject(new Error(message));
    };
    created.onerror = (event) => {
      fail(event.message || 'The reader worker stopped.');
      created.terminate();
      if (worker === created) worker = null;
    };
    created.onmessageerror = () => fail('The reader sent an unreadable result.');
    created.onmessage = (event: MessageEvent) => {
      const data = event.data as Record<string, unknown>;
      if (data.type === 'stage') {
        const labels: Record<string, string> = {
          engine: 'Downloading the parser (~8 MB compressed)…',
          models: 'Downloading the OCR model (7 MB)…',
          parsing: 'Reading the text layer…',
          ocr: 'Reading scanned pages…',
        };
        setTextStage(labels[String(data.stage)] ?? 'Working…');
      } else if (data.type === 'ocr-page') {
        setOcrPage(Number(data.pageNum) || 0);
        setTextStage(`Reading scanned page ${Number(data.pageNum) || ''}…`);
      } else if (data.type === 'result') {
        const result = data as unknown as ParseSummary;
        const current = pending;
        pending = null;
        setTextLoading(false);
        setTextStage('');
        current?.resolve(result);
      } else if (data.type === 'error') {
        const current = pending;
        pending = null;
        setTextLoading(false);
        setTextStage('');
        current?.reject(new Error(String(data.message ?? 'The reader failed.')));
      }
    };
    worker = created;
    return created;
  }

  async function runText(ocr: boolean): Promise<void> {
    const current = doc();
    if (!current || textLoading()) return;
    setError('');
    setNotice('');
    setTextError('');
    setTextLoading(true);
    setOcrPage(0);
    setTextStage(ocr ? 'Preparing OCR…' : 'Starting the reader…');

    const bytes = new Uint8Array(current.bytes).buffer;
    const instance = makeWorker();
    const result = new Promise<ParseSummary>((resolve, reject) => {
      pending = { resolve, reject };
    });
    instance.postMessage(
      { type: 'parse', bytes, ocr, maxPages: PARSE_PAGES },
      [bytes],
    );

    try {
      const parsed = await result;
      setSummary(parsed);
      setTextError('');
      setEngineStored(await pdfEngineBytes());
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'The reader failed.';
      // Stopping is a user action, not a failure.
      if (message !== 'Stopped.') setTextError(describeError(message));
    } finally {
      setTextLoading(false);
      setTextStage('');
    }
  }

  function stopText(): void {
    worker?.terminate();
    worker = null;
    const current = pending;
    pending = null;
    current?.reject(new Error('Stopped.'));
    setTextLoading(false);
    setTextStage('');
  }

  function acceptEngine(): void {
    if (!canUsePdfEngine()) allowPdfEngine();
    setEngineCached(true);
    void runText(false);
  }

  function scrollToGate(): void {
    gateCard?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    gateCard?.classList.add('pulse');
    window.setTimeout(() => gateCard?.classList.remove('pulse'), 1200);
  }

  /* ---------- document ---------- */

  function clearDocument(): void {
    stopText();
    const current = doc();
    if (current) void current.pdf.loadingTask.destroy();
    setDoc(null);
    setOrder([]);
    setRotation({});
    setRedactions({});
    setSelected([]);
    setActiveIndex(0);
    setThumbs({});
    setSummary(null);
    setTextError('');
    setError('');
    setNotice('');
    setRedactMode(false);
    setRendered({ w: 0, h: 0 });
    setFlatten(false);
  }

  async function openFile(file: File): Promise<void> {
    setError('');
    setNotice('');
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
      setError('That is not a PDF. Drop a .pdf file.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`That file is ${formatBytes(file.size)}. This reader is capped at 60 MB.`);
      return;
    }

    clearDocument();
    setBusy('Opening the file…');
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pdf = await openPdf(bytes);
      if (pdf.numPages > MAX_PAGES) {
        void pdf.loadingTask.destroy();
        setError(`That PDF has ${pdf.numPages} pages. This reader is capped at ${MAX_PAGES}.`);
        return;
      }
      const loaded: LoadedDocument = {
        name: file.name,
        size: file.size,
        bytes,
        pdf,
        pageCount: pdf.numPages,
      };
      setDoc(loaded);
      setOrder(Array.from({ length: pdf.numPages }, (_, index) => index));
      setRotation({});
      setRedactions({});
      setSelected([]);
      setActiveIndex(0);
      setSummary(null);
      setThumbs({});
      void fillThumbs(loaded);
      if (canUsePdfEngine()) {
        const cached =
          engineCached() || (await pdfEngineBytes()) > 0;
        if (cached) void runText(false);
      }
    } catch (cause) {
      const name = cause instanceof Error ? cause.name : '';
      if (name === 'PasswordException') {
        setError('This PDF is password-protected. Password PDFs are not supported yet.');
      } else {
        setError(
          cause instanceof Error ? cause.message : 'That PDF could not be opened.',
        );
      }
    } finally {
      setBusy('');
    }
  }

  props.onReady?.({ openFile });

  async function fillThumbs(current: LoadedDocument): Promise<void> {
    const token = ++thumbToken;
    for (let source = 0; source < current.pageCount; source += 1) {
      if (token !== thumbToken || doc() !== current) return;
      await ensureThumb(source);
    }
  }

  async function ensureThumb(source: number): Promise<void> {
    const current = doc();
    if (!current) return;
    const turn = rotation()[source] ?? 0;
    const key = thumbKey(source, turn);
    if (thumbs()[key]) return;
    try {
      const page = await current.pdf.getPage(source + 1);
      const url = await renderThumbnail(page, turn, 112);
      if (doc() !== current) return;
      setThumbs((value) => ({ ...value, [key]: url }));
    } catch {
      // A single unrenderable page should not stop the rest.
    }
  }

  /* ---------- page operations ---------- */

  function selectPage(index: number): void {
    setActiveIndex(Math.max(0, Math.min(order().length - 1, index)));
  }

  function rotate(direction: 90 | -90): void {
    const source = activeSource();
    if (source < 0) return;
    setRotation((value) => ({
      ...value,
      [source]: ((((value[source] ?? 0) + direction) % 360) + 360) % 360,
    }));
    setRedactions((value) => {
      const boxes = value[source] ?? [];
      return boxes.length === 0
        ? value
        : { ...value, [source]: boxes.map((box) => rotateBox(box, direction)) };
    });
    void ensureThumb(source);
  }

  function removePage(): void {
    const source = activeSource();
    const list = order();
    if (source < 0 || list.length <= 1) {
      setError('A PDF needs at least one page.');
      return;
    }
    const next = list.filter((entry) => entry !== source);
    setOrder(next);
    setSelected((value) => value.filter((entry) => entry !== source));
    setRotation((value) => {
      const copy = { ...value };
      delete copy[source];
      return copy;
    });
    setRedactions((value) => {
      const copy = { ...value };
      delete copy[source];
      return copy;
    });
    setActiveIndex(Math.min(activeIndex(), next.length - 1));
    setNotice('Page removed. Export to keep the change.');
  }

  function moveActive(direction: -1 | 1): void {
    const source = activeSource();
    const target = order()[activeIndex() + direction];
    if (source < 0 || target === undefined) return;
    moveTo(source, target);
  }

  function moveTo(from: number, target: number): void {
    if (from === target) return;
    const keep = activeSource();
    const list = [...order()];
    const fromIndex = list.indexOf(from);
    if (fromIndex < 0) return;
    list.splice(fromIndex, 1);
    const targetIndex = list.indexOf(target);
    list.splice(targetIndex < 0 ? list.length : targetIndex, 0, from);
    setOrder(list);
    setActiveIndex(Math.max(0, list.indexOf(keep)));
  }

  function toggleSelection(source: number): void {
    setSelected((value) =>
      value.includes(source) ? value.filter((entry) => entry !== source) : [...value, source],
    );
  }

  function resetEdits(): void {
    const current = doc();
    if (!current) return;
    setOrder(Array.from({ length: current.pageCount }, (_, index) => index));
    setRotation({});
    setRedactions({});
    setSelected([]);
    setActiveIndex(0);
    setRedactMode(false);
    setNotice('Changes discarded.');
    void fillThumbs(current);
  }

  /* ---------- redaction ---------- */

  let dragStart: { x: number; y: number } | null = null;

  function pointerDown(event: PointerEvent): void {
    if (!redactMode()) return;
    event.preventDefault();
    const layer = event.currentTarget as HTMLElement;
    layer.setPointerCapture(event.pointerId);
    const rect = layer.getBoundingClientRect();
    const x = clamp01((event.clientX - rect.left) / rect.width);
    const y = clamp01((event.clientY - rect.top) / rect.height);
    dragStart = { x, y };
    setDragRect({ x, y, w: 0, h: 0 });
  }

  function pointerMove(event: PointerEvent): void {
    if (!dragStart) return;
    const layer = event.currentTarget as HTMLElement;
    const rect = layer.getBoundingClientRect();
    const x = clamp01((event.clientX - rect.left) / rect.width);
    const y = clamp01((event.clientY - rect.top) / rect.height);
    setDragRect({
      x: Math.min(dragStart.x, x),
      y: Math.min(dragStart.y, y),
      w: Math.abs(x - dragStart.x),
      h: Math.abs(y - dragStart.y),
    });
  }

  function pointerUp(): void {
    const box = dragRect();
    dragStart = null;
    setDragRect(null);
    const source = activeSource();
    if (!box || source < 0 || box.w < 0.01 || box.h < 0.01) return;
    setRedactions((value) => ({ ...value, [source]: [...(value[source] ?? []), box] }));
  }

  function undoRedaction(): void {
    const source = activeSource();
    if (source < 0) return;
    setRedactions((value) => {
      const boxes = value[source] ?? [];
      return { ...value, [source]: boxes.slice(0, -1) };
    });
  }

  function clearRedactions(): void {
    const source = activeSource();
    if (source < 0) return;
    setRedactions((value) => ({ ...value, [source]: [] }));
    setRedactMode(false);
  }

  /* ---------- export ---------- */

  const [exporting, setExporting] = createSignal(false);
  const [flatten, setFlatten] = createSignal(false);

  function exportPages(which: 'all' | 'selected' | 'active'): ExportPage[] {
    const list = order();
    if (which === 'selected') {
      return list
        .filter((source) => selected().includes(source))
        .map((source) => ({
          sourceIndex: source,
          rotation: rotation()[source] ?? 0,
          redactions: redactions()[source] ?? [],
        }));
    }
    if (which === 'active') {
      const source = activeSource();
      return source < 0
        ? []
        : [{ sourceIndex: source, rotation: rotation()[source] ?? 0, redactions: redactions()[source] ?? [] }];
    }
    return list.map((source) => ({
      sourceIndex: source,
      rotation: rotation()[source] ?? 0,
      redactions: redactions()[source] ?? [],
    }));
  }

  async function runExport(which: 'all' | 'selected' | 'active'): Promise<void> {
    const current = doc();
    if (!current || exporting()) return;
    const pages = exportPages(which);
    if (pages.length === 0) {
      setError('Tick at least one page first.');
      return;
    }
    setError('');
    setNotice('');
    setExporting(true);
    try {
      const suffix = which === 'all' ? '-edited' : which === 'active' ? '-page' : '-selected';
      await downloadPdf(
        current.bytes,
        current.pdf,
        pages,
        `${baseName(current.name)}${suffix}.pdf`,
        flatten(),
      );
      setNotice(
        `Exported ${pages.length} page${pages.length === 1 ? '' : 's'} as ${baseName(current.name)}${suffix}.pdf. The opened file was not modified.`,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The export failed.');
    } finally {
      setExporting(false);
    }
  }

  /* ---------- text download ---------- */

  function textBody(): string {
    const data = summary();
    if (!data) return '';
    if (textView() === 'page') {
      const page = activeText();
      return page?.markdown || page?.text || '';
    }
    return data.pages
      .map((page) => page.markdown || page.text)
      .filter(Boolean)
      .join('\n\n---\n\n');
  }

  async function copyText(): Promise<void> {
    const body = textBody();
    if (!body) return;
    try {
      await navigator.clipboard.writeText(body);
      setNotice('Text copied.');
    } catch {
      setError('The clipboard is not available in this browser.');
    }
  }

  function downloadText(format: 'md' | 'txt'): void {
    const current = doc();
    const body = textBody();
    if (!current || !body) return;
    const type = format === 'md' ? 'text/markdown' : 'text/plain';
    downloadBlob(
      new Blob([body], { type: `${type};charset=utf-8` }),
      `${baseName(current.name)}.${format}`,
    );
    setNotice(`Downloaded the text as .${format}.`);
  }

  /* ---------- rendering ---------- */

  createEffect(() => {
    const current = doc();
    const source = activeSource();
    const turn = activeRotation();
    const box = stageBox();
    if (!current || source < 0 || !canvas || box.w <= 0) return;

    const token = ++renderToken;
    stageTask?.cancel();
    void (async () => {
      try {
        const page = await current.pdf.getPage(source + 1);
        if (token !== renderToken || !canvas) return;
        const result = renderPage(page, canvas, turn, box.w - 2, box.h - 2);
        stageTask = result.task;
        setRendered({ w: result.width, h: result.height });
        await result.task.promise.catch(() => undefined);
      } catch {
        // Cancellation is expected when the selection changes quickly.
      }
    })();
  });

  onMount(() => {
    void (async () => {
      const bytes = await pdfEngineBytes();
      setEngineStored(bytes);
      setEngineCached(bytes > 0);
    })();

    onCleanup(() => {
      resizeObserver?.disconnect();
      worker?.terminate();
      const current = doc();
      if (current) void current.pdf.loadingTask.destroy();
    });
  });

  const stageReady = createMemo(() => rendered().w > 0 && rendered().h > 0);

  const statusText = createMemo(() => {
    if (busy()) return busy();
    if (textLoading()) return textLoading() ? textStage() || 'Reading…' : '';
    if (exporting()) return 'Building the new PDF…';
    if (error()) return error();
    return notice();
  });

  return (
    <div class="pdf-page">
      <Show when={!props.compact}>
        <header class="pdf-head">
          <h1>Your PDFs stay on your device.</h1>
          <p class="pdf-lede">
            Read the text, fix a scan with OCR, and change the pages: reorder, rotate, delete,
            redact. The file is opened in this tab and never uploaded.
          </p>
          <p class="pdf-task-links">
            <a href="/tasks">Step-by-step: redact, OCR, extract text, pull pages, rotate, remove or split →</a>
          </p>
        </header>
      </Show>

      <Show when={!props.compact && !doc() ? job() : null}>
        {(task) => (
          <div class="pdf-job">
            <p>
              You came from <strong>{task().h1}</strong>. First step: {task().steps[0]}{' '}
              <a href={`/tasks/${task().slug}`}>Full steps</a>
            </p>
            <Show when={task().engine === 'reader'}>
              <p class="pdf-job-cost">{task().engineNote}</p>
            </Show>
          </div>
        )}
      </Show>

      <Show when={!doc()}>
        <label
          class="pdf-drop"
          classList={{ over: dragging() }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer?.files?.[0];
            if (file) void openFile(file);
          }}
        >
          <input
            class="visually-hidden"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void openFile(file);
            }}
          />
          <span class="pdf-drop-mark" aria-hidden="true">
            <Icon name="file" size={22} />
          </span>
          <span class="pdf-drop-title">Drop a PDF here</span>
          <span class="pdf-drop-note">or choose a file · up to 60 MB, 400 pages</span>
          <span class="btn ghost pdf-drop-btn">Choose a PDF</span>
          <ul class="pdf-drop-points">
            <li>Read text and scanned pages</li>
            <li>Reorder, rotate and delete pages</li>
            <li>Export a new PDF with redactions burned in</li>
          </ul>
        </label>

        <div class="pdf-promise">
          <p>
            <strong>Nothing is uploaded.</strong> The page never makes a request with your file.
            The optional reading engine is a one-time download that runs in a worker on this
            device.
          </p>
        </div>

        <Show when={props.compact}>
          <section class="pdf-guides" aria-labelledby="pdf-guides-title">
            <h2 id="pdf-guides-title">Twelve PDF tasks, step by step</h2>
            <p class="pdf-guides-lede">
              The task pages are still there for a full read. This drawer keeps the same steps
              beside the conversation; every task runs in this tab.
            </p>
            <div class="pdf-guide-list">
              <For each={TASKS}>
                {(task) => (
                  <details class="pdf-guide">
                    <summary>
                      <span class="pdf-guide-title">{task.h1}</span>
                      <span class="pdf-guide-meta">
                        {task.engine === 'reader' ? 'reader engine' : 'no download'}
                      </span>
                    </summary>
                    <p class="pdf-guide-lede">{task.lede}</p>
                    <ol class="pdf-guide-steps">
                      <For each={task.steps}>{(step) => <li>{step}</li>}</For>
                    </ol>
                    <p class="pdf-guide-fine">{task.engineNote}</p>
                    <ul class="pdf-guide-limits">
                      <For each={task.limits}>{(limit) => <li>{limit}</li>}</For>
                    </ul>
                    <div class="pdf-guide-faqs">
                      <For each={task.faqs}>
                        {(faq) => (
                          <details class="pdf-guide-faq">
                            <summary>{faq.q}</summary>
                            <p>{faq.a}</p>
                          </details>
                        )}
                      </For>
                    </div>
                    <a class="pdf-guide-link" href={`/tasks/${task.slug}`}>Open the full task page →</a>
                  </details>
                )}
              </For>
            </div>
          </section>
        </Show>
      </Show>

      <Show when={doc()}>
        {(loaded) => (
          <>
            <div class="pdf-file">
              <span class="pdf-file-icon" aria-hidden="true">
                <Icon name="file" />
              </span>
              <div class="pdf-file-id">
                <strong>{loaded().name}</strong>
                <span>
                  {loaded().pageCount} page{loaded().pageCount === 1 ? '' : 's'} ·{' '}
                  {formatBytes(loaded().size)}
                </span>
              </div>
              <div class="pdf-file-actions">
                <button class="text-btn" type="button" onClick={() => fileInput.click()}>
                  Open another
                </button>
                <button class="text-btn" type="button" onClick={resetEdits}>
                  Discard changes
                </button>
                <button class="text-btn" type="button" onClick={clearDocument}>
                  Close
                </button>
              </div>
              <input
                ref={fileInput}
                class="visually-hidden"
                type="file"
                accept="application/pdf,.pdf"
                tabindex="-1"
                aria-hidden="true"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = '';
                  if (file) void openFile(file);
                }}
              />
            </div>

            <div class="pdf-workbench">
              <div class="pdf-rail" role="group" aria-label="Pages">
                <div class="pdf-rail-head">
                  <span>{pages(order().length)}</span>
                  <span class="pdf-rail-hint">drag to reorder</span>
                </div>
                <ol class="pdf-rail-list">
                  <For each={order()}>
                    {(source, index) => (
                      <li
                        class="pdf-page-card"
                        classList={{
                          active: source === activeSource(),
                          dragging: dragSource() === source,
                        }}
                        draggable={true}
                        onDragStart={(event) => {
                          setDragSource(source);
                          event.dataTransfer?.setData('text/plain', String(source));
                          if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => setDragSource(null)}
                        onDragOver={(event) => {
                          event.preventDefault();
                          if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          const from = dragSource();
                          setDragSource(null);
                          if (from !== null) moveTo(from, source);
                        }}
                      >
                        <button
                          class="pdf-page-pick"
                          type="button"
                          aria-pressed={source === activeSource()}
                          aria-label={`Page ${index() + 1}`}
                          onClick={() => selectPage(index())}
                        >
                          <span class="pdf-page-num">{index() + 1}</span>
                          <Show
                            when={thumbs()[thumbKey(source, rotation()[source] ?? 0)]}
                            fallback={<span class="pdf-page-blank" aria-hidden="true" />}
                          >
                            {(url) => (
                              <img
                                src={url()}
                                alt=""
                                loading="lazy"
                              />
                            )}
                          </Show>
                          <Show when={(redactions()[source] ?? []).length > 0}>
                            <span class="pdf-page-mark" aria-hidden="true" />
                          </Show>
                        </button>
                        <label class="pdf-page-check">
                          <input
                            type="checkbox"
                            checked={selected().includes(source)}
                            aria-label={`Include page ${index() + 1} in a selected export`}
                            onChange={() => toggleSelection(source)}
                          />
                        </label>
                      </li>
                    )}
                  </For>
                </ol>
              </div>

              <div class="pdf-stage">
                <div class="pdf-stage-bar">
                  <span class="pdf-stage-count">
                    Page {activeIndex() + 1} of {order().length}
                  </span>
                  <div class="pdf-stage-actions">
                    <button
                      class="icon-btn"
                      type="button"
                      aria-label="Rotate page left"
                      title="Rotate left"
                      onClick={() => rotate(-90)}
                    >
                      <Icon name="rotateLeft" />
                    </button>
                    <button
                      class="icon-btn"
                      type="button"
                      aria-label="Rotate page right"
                      title="Rotate right"
                      onClick={() => rotate(90)}
                    >
                      <Icon name="rotateRight" />
                    </button>
                    <button
                      class="icon-btn"
                      type="button"
                      aria-label="Move page left"
                      title="Move left"
                      disabled={activeIndex() === 0}
                      onClick={() => moveActive(-1)}
                    >
                      <Icon name="left" />
                    </button>
                    <button
                      class="icon-btn"
                      type="button"
                      aria-label="Move page right"
                      title="Move right"
                      disabled={activeIndex() === order().length - 1}
                      onClick={() => moveActive(1)}
                    >
                      <Icon name="right" />
                    </button>
                    <button
                      class="icon-btn"
                      type="button"
                      aria-label="Extract this page"
                      title="Extract this page"
                      onClick={() => void runExport('active')}
                    >
                      <Icon name="extract" />
                    </button>
                    <button
                      class="icon-btn danger"
                      type="button"
                      aria-label="Delete this page"
                      title="Delete"
                      disabled={order().length <= 1}
                      onClick={removePage}
                    >
                      <Icon name="trash" />
                    </button>
                    <span class="pdf-stage-divider" aria-hidden="true" />
                    <button
                      class="pdf-redact-toggle"
                      type="button"
                      aria-pressed={redactMode()}
                      onClick={() => setRedactMode((value) => !value)}
                    >
                      <Icon name="redact" />
                      Redact
                    </button>
                  </div>
                </div>

                <Show when={redactMode()}>
                  <div class="pdf-redact-hint">
                    <span>
                      Drag a box over anything that must not leave this device. Exported redacted
                      pages are flattened to images, so the text underneath is gone.
                    </span>
                    <div class="pdf-redact-actions">
                      <button
                        class="text-btn"
                        type="button"
                        disabled={activeBoxes().length === 0}
                        onClick={undoRedaction}
                      >
                        Undo box
                      </button>
                      <button
                        class="text-btn"
                        type="button"
                        disabled={activeBoxes().length === 0}
                        onClick={clearRedactions}
                      >
                        Clear page
                      </button>
                      <span class="pdf-redact-count">
                        {activeBoxes().length} box{activeBoxes().length === 1 ? '' : 'es'}
                      </span>
                    </div>
                  </div>
                </Show>

                <div
                  class="pdf-canvas-wrap"
                  ref={(element) => {
                    resizeObserver?.disconnect();
                    resizeObserver = new ResizeObserver(() => {
                      const styles = getComputedStyle(element);
                      const padX =
                        parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight);
                      const padY =
                        parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom);
                      setStageBox({
                        w: Math.max(220, element.clientWidth - padX),
                        h: Math.max(240, element.clientHeight - padY),
                      });
                    });
                    resizeObserver.observe(element);
                  }}
                >
                  <div
                    class="pdf-canvas-fit"
                    classList={{ redacting: redactMode() }}
                    style={{
                      width: stageReady() ? `${rendered().w}px` : '0px',
                      height: stageReady() ? `${rendered().h}px` : '0px',
                    }}
                  >
                    <canvas
                      ref={canvas}
                      role="img"
                      aria-label={`Preview of page ${activeIndex() + 1}`}
                    />
                    <Show when={stageReady()}>
                      <div
                        class="pdf-redact-layer"
                        classList={{ armed: redactMode() }}
                        onPointerDown={pointerDown}
                        onPointerMove={pointerMove}
                        onPointerUp={pointerUp}
                        onPointerCancel={pointerUp}
                      >
                        <For each={activeBoxes()}>
                          {(box) => (
                            <span
                              class="pdf-redact-box"
                              style={{
                                left: pct(box.x),
                                top: pct(box.y),
                                width: pct(box.w),
                                height: pct(box.h),
                              }}
                            />
                          )}
                        </For>
                        <Show when={dragRect()}>
                          {(box) => (
                            <span
                              class="pdf-redact-box pending"
                              style={{
                                left: pct(box().x),
                                top: pct(box().y),
                                width: pct(box().w),
                                height: pct(box().h),
                              }}
                            />
                          )}
                        </Show>
                      </div>
                    </Show>
                  </div>
                </div>

                <div class="pdf-stage-foot">
                  <span>
                    {activeBoxes().length > 0
                      ? `${activeBoxes().length} redaction${activeBoxes().length === 1 ? '' : 's'} on this page`
                      : 'Page edits are applied when you export.'}
                  </span>
                  <button class="text-btn" type="button" onClick={scrollToGate}>
                    Read text
                  </button>
                </div>
              </div>

              <aside class="pdf-side" aria-label="Text and export">
                <section class="pdf-panel">
                  <header class="pdf-panel-head">
                    <h2>Read</h2>
                    <span class="pdf-panel-meta">
                      {summary()
                        ? `${pages(summary()!.pages.length)} read`
                        : canUsePdfEngine()
                          ? 'engine allowed'
                          : 'optional'}
                    </span>
                  </header>

                  <div class="pdf-gate" ref={gateCard}>
                    <Show
                      when={canUsePdfEngine()}
                      fallback={
                        <>
                          <p class="pdf-gate-title">Reading needs a local engine</p>
                          <p class="pdf-gate-note">
                            <Show
                              when={engineStored() > 0}
                              fallback={
                                <>
                                  A 23 MB WebAssembly parser runs in a worker. Cloudflare sends it
                                  compressed (zstd or Brotli), about 8 MB over the network, and
                                  it takes 23 MB on disk. If a page turns out to be a scan, the 7 MB Latin
                                  OCR model is offered as a separate download. Both are kept on
                                  this device and can be deleted any time.
                                </>
                              }
                            >
                              {formatBytes(engineStored())} of engine files are already stored on
                              this device. Your storage choice was reset; nothing new downloads
                              unless a page needs OCR.
                            </Show>
                          </p>
                          <Show when={saveData}>
                            <p class="pdf-note">
                              Your browser reports Save-Data mode. This ~15 MB download (30 MB on disk)
                              only starts if you press the button.
                            </p>
                          </Show>
                          <p class="pdf-licence">
                            OCR model: OCRia-nano by LlamaIndex, modified Open RAIL-M. Free for
                            projects under $2M revenue or funding; not for building a competing
                            OCR product.{' '}
                            <a
                              href="https://huggingface.co/llamaindex/OCRia-nano"
                              target="_blank"
                              rel="noreferrer"
                            >
                              licence
                            </a>
                          </p>
                          <button
                            class="btn primary pdf-gate-btn"
                            type="button"
                            disabled={textLoading()}
                            onClick={acceptEngine}
                          >
                            {textLoading()
                              ? 'Starting…'
                              : engineStored() > 0
                                ? 'Use the stored engine'
                                : 'Download engine · ~15 MB'}
                          </button>
                          <p class="pdf-gate-foot">
                            Editing pages below works without it. Your file is never uploaded.{' '}
                            <a href="/privacy">What is stored</a>
                          </p>
                        </>
                      }
                    >
                      <Show
                        when={summary()}
                        fallback={
                          <>
                            <p class="pdf-gate-title">
                              {textLoading() ? textStage() || 'Reading…' : 'Engine allowed'}
                            </p>
                            <p class="pdf-gate-note">
                              {engineStored() > 0
                                ? `${formatBytes(engineStored())} already stored on this device.`
                                : 'The engine is downloaded once, then cached.'}{' '}
                              {consent().pdfAt
                                ? `Allowed ${new Date(consent().pdfAt!).toLocaleDateString()}.`
                                : ''}
                            </p>
                            <Show when={textLoading()}>
                              <div class="pdf-progress" aria-hidden="true">
                                <span />
                              </div>
                              <button class="text-btn" type="button" onClick={stopText}>
                                Stop
                              </button>
                            </Show>
                            <Show when={!textLoading()}>
                              <button
                                class="btn primary pdf-gate-btn"
                                type="button"
                                onClick={() => void runText(false)}
                              >
                                Read text now
                              </button>
                              <Show when={textError()}>
                                <p class="pdf-error">{textError()}</p>
                              </Show>
                            </Show>
                          </>
                        }
                      >
                        <div class="pdf-text-tabs" role="group" aria-label="Text view">
                          <button
                            type="button"
                            aria-pressed={textView() === 'page'}
                            classList={{ on: textView() === 'page' }}
                            onClick={() => setTextView('page')}
                          >
                            This page
                          </button>
                          <button
                            type="button"
                            aria-pressed={textView() === 'document'}
                            classList={{ on: textView() === 'document' }}
                            onClick={() => setTextView('document')}
                          >
                            Whole document
                          </button>
                          <span class="pdf-text-tag">
                            {summary()!.ocr ? 'text + OCR' : 'text layer'}
                          </span>
                        </div>

                        <Show when={activeText()?.needsOcr && !summary()!.ocr}>
                          <div class="pdf-ocr-call">
                            <p>
                              This page has no usable text layer. OCR reads it locally, about 1–4
                              seconds per page.
                            </p>
                            <button
                              class="btn ghost pdf-gate-btn"
                              type="button"
                              disabled={textLoading()}
                              onClick={() => void runText(true)}
                            >
                              Run OCR · 7 MB
                            </button>
                          </div>
                        </Show>

                        <Show when={textLoading()}>
                          <p class="pdf-gate-title">{textStage() || 'Reading…'}</p>
                          <Show when={textStage().includes('scanned') && ocrPage() > 0}>
                            <p class="pdf-gate-note">Page {ocrPage()}</p>
                          </Show>
                          <div class="pdf-progress" aria-hidden="true">
                            <span />
                          </div>
                          <button class="text-btn" type="button" onClick={stopText}>
                            Stop
                          </button>
                        </Show>

                        <Show when={textError()}>
                          <p class="pdf-error">{textError()}</p>
                        </Show>

                        <Show when={!textLoading()}>
                          <pre class="pdf-text" tabindex="0">
                            {textView() === 'page'
                              ? activeText()?.markdown ||
                                activeText()?.text ||
                                'No text on this page. It may be a scan, or empty.'
                              : summary()!.pages
                                  .map((page) => page.markdown || page.text)
                                  .filter(Boolean)
                                  .join('\n\n---\n\n') || 'No text was found in this document.'}
                          </pre>
                          <div class="pdf-text-actions">
                            <button class="text-btn" type="button" onClick={() => void copyText()}>
                              Copy
                            </button>
                            <button
                              class="text-btn"
                              type="button"
                              onClick={() => downloadText('md')}
                            >
                              .md
                            </button>
                            <button
                              class="text-btn"
                              type="button"
                              onClick={() => downloadText('txt')}
                            >
                              .txt
                            </button>
                            <Show when={needsOcrCount() > 0 && !summary()!.ocr}>
                              <button
                                class="text-btn"
                                type="button"
                                onClick={() => void runText(true)}
                              >
                                OCR {needsOcrCount()} scan{needsOcrCount() === 1 ? '' : 's'}
                              </button>
                            </Show>
                          </div>
                          <p class="pdf-note">
                            Repeated page headers and footers are left out. OCR reads Latin script.
                          </p>
                          <Show when={summary()!.totalPages > summary()!.pages.length}>
                            <p class="pdf-note">
                              Text covers the first {summary()!.pages.length} of{' '}
                              {summary()!.totalPages} pages. Editing and export cover all of them.
                            </p>
                          </Show>
                        </Show>
                      </Show>
                    </Show>
                  </div>
                </section>

                <section class="pdf-panel pdf-export-panel">
                  <header class="pdf-panel-head">
                    <h2>Export</h2>
                    <span class="pdf-panel-meta">{selected().length > 0 ? `${selected().length} ticked` : 'page level'}</span>
                  </header>
                  <button
                    class="btn primary pdf-export-btn"
                    type="button"
                    disabled={exporting()}
                    onClick={() => void runExport('all')}
                  >
                    {exporting() ? 'Building…' : `Export ${pages(order().length)}`}
                  </button>
                  <Show when={selected().length > 0}>
                    <button
                      class="btn ghost pdf-export-btn"
                      type="button"
                      disabled={exporting()}
                      onClick={() => void runExport('selected')}
                    >
                      Export {selected().length} ticked
                    </button>
                  </Show>
                  <label class="pdf-flatten">
                    <input
                      type="checkbox"
                      checked={flatten()}
                      onChange={(event) => setFlatten(event.currentTarget.checked)}
                    />
                    <span>
                      Flatten every page
                      <span class="pdf-flatten-note">
                        Each page becomes an image with no selectable text. The exported file
                        gets much larger.
                      </span>
                    </span>
                  </label>

                  <p class="pdf-note">
                    Every export is a new file with no document information — no Title, Author,
                    Subject, Keywords, Producer, Creator or dates. Attachments and annotations on
                    copied pages may still come along.
                  </p>

                  <p class="pdf-note">
                    Redacted pages become flat images at about 144 dpi. Text under a box is
                    removed, not just covered.
                  </p>

                  <p class="pdf-note">
                    Changes stay in this tab. Nothing is written to storage, and closing the tab
                    discards them.
                  </p>
                  <Show when={error()}>
                    <p class="pdf-error">{error()}</p>
                  </Show>
                  <Show when={notice()}>
                    <p class="pdf-ok">{notice()}</p>
                  </Show>
                </section>
              </aside>
            </div>
          </>
        )}
      </Show>

      <p class="pdf-status" role="status" aria-live="polite">
        {statusText()}
      </p>
    </div>
  );
}

export function renderPdfStudio(
  root: HTMLElement,
  options: { compact?: boolean } = {},
): PdfStudioHandle {
  // A prerendered response may already occupy the root.
  root.replaceChildren();
  let handle: PdfStudioHandle | null = null;
  render(
    () => (
      <PdfStudio
        compact={options.compact}
        onReady={(created) => {
          handle = created;
        }}
      />
    ),
    root,
  );
  if (!handle) throw new Error('pdf: studio did not mount');
  return handle;
}
