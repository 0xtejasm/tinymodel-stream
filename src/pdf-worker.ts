/**
 * The PDF engine runs in a worker so a 4-second OCR pass never freezes the
 * page, and so "Stop" can simply terminate it. The whole module — including
 * the 23 MB WebAssembly parser — is only fetched when the visitor accepts the
 * engine download; nothing here loads on any other route.
 */
import init, { LiteParse, OcriaNano } from '@llamaindex/liteparse-wasm';

interface ParseMessage {
  type: 'parse';
  bytes: ArrayBuffer;
  ocr: boolean;
  maxPages: number;
}

interface StageMessage {
  type: 'stage';
  stage: 'engine' | 'models' | 'parsing' | 'ocr';
}

interface OcrPageMessage {
  type: 'ocr-page';
  pageNum: number;
}

const ctx = self as unknown as {
  postMessage: (message: unknown) => void;
  onmessage: ((event: MessageEvent) => void) | null;
};

const post = (message: StageMessage | OcrPageMessage | Record<string, unknown>): void => {
  ctx.postMessage(message);
};

let engineReady = false;
let ocria: OcriaNano | null = null;

async function ensureEngine(): Promise<void> {
  if (engineReady) return;
  post({ type: 'stage', stage: 'engine' });
  await init();
  engineReady = true;
}

async function ensureOcria(): Promise<OcriaNano> {
  if (ocria) return ocria;
  // Latin only and no LayoutNet: about 7 MB instead of about 55 MB. The
  // licence is disclosed before this runs.
  post({ type: 'stage', stage: 'models' });
  ocria = await OcriaNano.fromUrl({ scripts: ['latin'], layout: false, verify: true });
  return ocria;
}

interface Complexity {
  needsOcr: boolean;
  reasons: string[];
}

function summarizePage(
  page: {
    pageNum: number;
    pageLabel?: string;
    width: number;
    height: number;
    text: string;
    markdown: string;
  },
  complexity: Complexity | undefined,
): Record<string, unknown> {
  return {
    pageNum: page.pageNum,
    pageLabel: page.pageLabel ?? null,
    width: page.width,
    height: page.height,
    text: page.text,
    markdown: page.markdown,
    needsOcr: complexity?.needsOcr ?? false,
    reasons: complexity?.reasons ?? [],
  };
}

ctx.onmessage = async (event: MessageEvent<ParseMessage>) => {
  const data = event.data;
  if (data?.type !== 'parse') return;

  try {
    await ensureEngine();
    post({ type: 'stage', stage: 'parsing' });

    const bytes = new Uint8Array(data.bytes);
    const base = new LiteParse({
      outputFormat: 'markdown',
      maxPages: data.maxPages,
      quiet: true,
      continueOnPageError: true,
    });

    // Cheap text-layer pass: tells us which pages are scans, and gives a
    // result even when OCR is not available yet.
    const complex = await base.isComplex(bytes);

    if (!data.ocr) {
      const result = await base.parse(bytes);
      base.free();
      post({
        type: 'result',
        ocr: false,
        totalPages: result.totalPages,
        text: result.text,
        pages: result.pages.map((page, index) =>
          summarizePage(page, complex[index] as Complexity | undefined),
        ),
      });
      return;
    }

    const ocrEngine = await ensureOcria();
    const parser = LiteParse.withOcriaNano(
      {
        ocrEnabled: true,
        ocrLanguage: 'eng',
        outputFormat: 'markdown',
        maxPages: data.maxPages,
        numWorkers: 1,
        quiet: true,
        continueOnPageError: true,
        onOcrPage: (page) => post({ type: 'ocr-page', pageNum: page.pageNum }),
      },
      ocrEngine,
    );
    post({ type: 'stage', stage: 'ocr' });
    const result = await parser.parse(bytes);
    parser.free();
    base.free();
    post({
      type: 'result',
      ocr: true,
      totalPages: result.totalPages,
      text: result.text,
      pages: result.pages.map((page, index) =>
        summarizePage(page, complex[index] as Complexity | undefined),
      ),
    });
  } catch (error) {
    post({
      type: 'error',
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
