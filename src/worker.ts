import { env, pipeline, TextStreamer } from '@huggingface/transformers';

// We only ship pre-converted ONNX weights from the Hub.
env.allowLocalModels = false;

// Cloudflare caps each deployed asset at 25 MiB and the ORT WASM binary is
// bigger than that, so it is fetched from the CDN at runtime instead of being
// bundled. Keep this version in sync with onnxruntime-web in package-lock.json.
const ORT_VERSION = '1.31.0-dev.20260914-8d85527a0';
const wasm = env.backends.onnx.wasm;
if (wasm) {
  wasm.wasmPaths = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;
}

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

type LoadMessage = { type: 'load'; modelId: string; device: 'webgpu' | 'wasm' };
type GenerateMessage = { type: 'generate'; messages: ChatMessage[]; maxNewTokens: number };
type IncomingMessage = LoadMessage | GenerateMessage;

const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<IncomingMessage>) => void) | null;
  postMessage: (message: unknown) => void;
};

// The pipeline type is a union in transformers.js; keep it loose in the worker.
let generator: any = null;

ctx.onmessage = (event) => {
  const message = event.data;
  if (message.type === 'load') void load(message);
  else if (message.type === 'generate') void generate(message);
};

async function load(message: LoadMessage): Promise<void> {
  generator = null;
  const started = performance.now();

  const build = (device: 'webgpu' | 'wasm') =>
    pipeline('text-generation', message.modelId, {
      device,
      // fp16 math is WebGPU-only; WASM falls back to plain q4.
      dtype: device === 'webgpu' ? 'q4f16' : 'q4',
      progress_callback: (progress: any) => {
        if (progress.status === 'progress') {
          ctx.postMessage({
            type: 'progress',
            file: progress.file,
            progress: progress.progress,
          });
        }
      },
    });

  try {
    generator = await build(message.device);
  } catch (error) {
    if (message.device !== 'webgpu') {
      ctx.postMessage({ type: 'error', message: describe(error) });
      return;
    }
    ctx.postMessage({ type: 'fallback', reason: describe(error) });
    try {
      generator = await build('wasm');
      ctx.postMessage({
        type: 'loaded',
        device: 'wasm',
        loadMs: performance.now() - started,
      });
      return;
    } catch (fallbackError) {
      ctx.postMessage({ type: 'error', message: describe(fallbackError) });
      return;
    }
  }

  ctx.postMessage({
    type: 'loaded',
    device: message.device,
    loadMs: performance.now() - started,
  });
}

async function generate(message: GenerateMessage): Promise<void> {
  if (!generator) {
    ctx.postMessage({ type: 'error', message: 'Model is not loaded yet.' });
    return;
  }

  const streamer = new TextStreamer(generator.tokenizer, {
    skip_prompt: true,
    skip_special_tokens: true,
    callback_function: (text: string) => ctx.postMessage({ type: 'token', text }),
  });

  const started = performance.now();
  try {
    const output = await generator(message.messages, {
      max_new_tokens: message.maxNewTokens,
      do_sample: true,
      temperature: 0.7,
      top_p: 0.95,
      streamer,
    });
    const elapsed = performance.now() - started;
    const text = extractText(output);
    let tokens = 0;
    try {
      tokens = generator.tokenizer.encode(text).length;
    } catch {
      // Stats are best-effort.
    }
    ctx.postMessage({
      type: 'done',
      ms: elapsed,
      tokens,
      tokensPerSec: tokens > 0 ? tokens / (elapsed / 1000) : 0,
    });
  } catch (error) {
    ctx.postMessage({ type: 'error', message: describe(error) });
  }
}

function extractText(output: unknown): string {
  const first = (output as any)?.[0]?.generated_text;
  if (typeof first === 'string') return first;
  if (Array.isArray(first)) return first[first.length - 1]?.content ?? '';
  return '';
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
