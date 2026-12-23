/// <reference lib="webworker" />
/**
 * Read-aloud worker: Chotu-TTS v0.3 (INT8 ONNX, Apache-2.0) on onnxruntime-web.
 *
 * The model is stateful and streams in phoneme chunks (4 first, then 64 with an
 * 8-phoneme lookahead). The weights, the 8 voices and the CMU dictionary are
 * fetched only after the visitor presses the sized consent in the chat; the
 * dictionary is decompressed in this worker. Nothing is uploaded.
 *
 * onnxruntime-web is already the engine behind chat and OCR, so this reuses the
 * same R2-hosted WASM binary instead of shipping a second engine.
 */
import * as ort from 'onnxruntime-web/webgpu';
import { parseDict, textToIds, type PhonemeDict, type Vocab } from './tts-g2p';

const ORT_VERSION = '1.31.0-dev.20260914-8d85527a0';
ort.env.wasm.wasmPaths = `https://assets.tinymodel.stream/ort/${ORT_VERSION}/`;
// The page is not cross-origin isolated, so threaded WASM cannot start.
ort.env.wasm.numThreads = 1;

const MODEL_BASE =
  'https://huggingface.co/KingNish/Chotu-TTS-v0.3/resolve/cb381cebf3b28d32156789dd3f43fe87f6c2c764';
const MODEL_URL = `${MODEL_BASE}/chotu_tts_v0_3_int8_all.onnx`;
const VOICE_URL = `${MODEL_BASE}/voices/af_heart.bin`;
const VOCAB_URL = `${MODEL_BASE}/vocab.json`;
const DICT_URL = '/tts/cmudict.txt.gz';
const CACHE_NAME = 'tinymodel-tts-v1';
const SAMPLE_RATE = 24_000;

const SHAPES = {
  enc_kv: [4, 2, 1, 4, 60, 24],
  dec_kv: [4, 2, 1, 4, 122, 40],
  stem_buf: [1, 88, 3],
  conv_buf: [1, 120, 90],
  ola_tail: [1, 212],
} as const;

type SpeakMessage = { type: 'speak'; text: string; requestId: number };
type StopMessage = { type: 'stop' };
type Incoming = SpeakMessage | StopMessage;

const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<Incoming>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
};

let session: ort.InferenceSession | null = null;
let loading: Promise<ort.InferenceSession> | null = null;
let vocab: Vocab | null = null;
let dict: PhonemeDict | null = null;
let voice: Float32Array | null = null;
let generation = 0;

function post(message: unknown, transfer?: Transferable[]): void {
  ctx.postMessage(message, transfer);
}

async function cachedBytes(
  url: string,
  label: string,
  onProgress?: (n: number, total: number) => void,
): Promise<Uint8Array> {
  let cache: Cache | null = null;
  try {
    cache = await caches.open(CACHE_NAME);
  } catch {
    cache = null;
  }
  const hit = await cache?.match(url);
  if (hit) {
    onProgress?.(1, 1);
    return new Uint8Array(await hit.arrayBuffer());
  }
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error(`${label} could not be downloaded. Check the connection and try again.`);
  }
  if (!response.ok) throw new Error(`${label} answered ${response.status}`);
  const total = Number(response.headers.get('content-length') ?? 0);
  if (!response.body) {
    const bytes = new Uint8Array(await response.arrayBuffer());
    onProgress?.(bytes.length, bytes.length);
    return bytes;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
      chunks.push(chunk);
      loaded += chunk.length;
      onProgress?.(loaded, total || loaded);
    }
  } catch {
    throw new Error(`${label} stopped mid-download. Try again.`);
  }
  const bytes = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    await cache?.put(url, new Response(bytes.slice(), { headers: { 'content-type': 'application/octet-stream' } }));
  } catch {
    // Caching is a speed-up, not a requirement.
  }
  return bytes;
}

async function loadDictionary(
  requestId: number,
): Promise<{ dict: PhonemeDict; vocab: Vocab; voice: Float32Array }> {
  const [dictGz, vocabBytes, voiceBytes] = await Promise.all([
    cachedBytes(DICT_URL, 'pronunciation data', (n, total) =>
      post({ type: 'progress', requestId, phase: 'dictionary', loaded: n, total }),
    ),
    cachedBytes(VOCAB_URL, 'vocabulary'),
    cachedBytes(VOICE_URL, 'voice'),
  ]);
  if (!dict) {
    // Some hosts send the .gz file with Content-Encoding: gzip, so the browser
    // has already decoded it. The gzip magic bytes tell the two cases apart.
    const compressed = dictGz[0] === 0x1f && dictGz[1] === 0x8b;
    let text: string;
    if (compressed) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('This browser cannot unpack the pronunciation data.');
      }
      const bytes = dictGz.slice();
      text = await new Response(
        new Blob([bytes.buffer]).stream().pipeThrough(new DecompressionStream('gzip')),
      ).text();
    } else {
      text = new TextDecoder().decode(dictGz);
    }
    dict = parseDict(text);
  }
  vocab = JSON.parse(new TextDecoder().decode(vocabBytes)) as Vocab;
  voice = new Float32Array(
    voiceBytes.buffer as ArrayBuffer,
    voiceBytes.byteOffset,
    voiceBytes.byteLength / 4,
  );
  return { dict, vocab, voice };
}

async function loadSession(requestId: number): Promise<ort.InferenceSession> {
  if (session) return session;
  if (loading) return loading;
  loading = (async () => {
    const bytes = await cachedBytes(MODEL_URL, 'voice model', (n, total) =>
      post({ type: 'progress', requestId, phase: 'model', loaded: n, total }),
    );
    session = await ort.InferenceSession.create(bytes, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
      enableCpuMemArena: false,
      enableMemPattern: false,
    });
    return session;
  })();
  try {
    return await loading;
  } finally {
    loading = null;
  }
}

function zeroState(): Record<string, ort.Tensor> {
  const floats = (shape: readonly number[]) =>
    new ort.Tensor('float32', new Float32Array(shape.reduce((a, b) => a * b, 1)), [...shape]);
  return {
    enc_kv: floats(SHAPES.enc_kv),
    dec_kv: floats(SHAPES.dec_kv),
    stem_buf: floats(SHAPES.stem_buf),
    conv_buf: floats(SHAPES.conv_buf),
    ola_tail: floats(SHAPES.ola_tail),
    enc_pos: new ort.Tensor('int64', new BigInt64Array(1), [1]),
    dec_pos: new ort.Tensor('int64', new BigInt64Array(1), [1]),
    phase_state: new ort.Tensor('float32', new Float32Array(1), [1]),
    noise_pos: new ort.Tensor('int64', new BigInt64Array(1), [1]),
  };
}

async function speak(message: SpeakMessage): Promise<void> {
  const requestId = message.requestId;
  generation += 1;
  const mine = generation;
  const pressedAt = performance.now();
  const { dict: dictionary, vocab: vocabulary, voice: voiceVector } = await loadDictionary(requestId);
  const ids = textToIds(message.text, dictionary, vocabulary);
  if (ids.length === 0) throw new Error('The text has no pronounceable words.');
  const model = await loadSession(requestId);
  const synthStart = performance.now();
  post({ type: 'ready', requestId, phonemes: ids.length });
  if (mine !== generation) return;

  let firstChunkAt: number | null = null;
  let totalSamples = 0;
  let peak = 0;
  let state = zeroState();
  let position = 0;
  let first = true;
  try {
    while (position < ids.length) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      if (mine !== generation) return;
      const commit = Math.min(first ? 4 : 64, ids.length - position);
      const lookahead = first ? 4 : 8;
      const end = Math.min(ids.length, position + commit + lookahead);
      const chunk = BigInt64Array.from(ids.slice(position, end).map((id) => BigInt(id)));
      const feeds: Record<string, ort.Tensor> = {
        phoneme_chunk: new ort.Tensor('int64', chunk, [1, chunk.length]),
        voice_vec: new ort.Tensor('float32', voiceVector, [1, voiceVector.length]),
        commit_len: new ort.Tensor('int64', BigInt64Array.from([BigInt(commit)]), [1]),
        ...state,
      };
      const result = await model.run(feeds);
      const next: Record<string, ort.Tensor> = {};
      for (const key of [
        'enc_kv', 'dec_kv', 'enc_pos', 'dec_pos', 'stem_buf', 'conv_buf',
        'phase_state', 'ola_tail', 'noise_pos',
      ]) {
        next[key] = result[`new_${key}`];
      }
      const samples = new Float32Array(result.audio_chunk.data as Float32Array);
      result.audio_chunk.dispose?.();
      for (let i = 0; i < samples.length; i += 1) {
        samples[i] = Math.max(-1, Math.min(1, samples[i]));
        const level = Math.abs(samples[i]);
        if (level > peak) peak = level;
      }
      totalSamples += samples.length;
      if (firstChunkAt === null) firstChunkAt = performance.now();
      position += commit;
      first = false;
      for (const tensor of Object.values(state)) tensor.dispose?.();
      state = next;
      post(
        {
          type: 'chunk',
          requestId,
          samples,
          sampleRate: SAMPLE_RATE,
          firstAudioMs: Math.round(firstChunkAt - pressedAt),
          audioMs: Math.round(((samples.length / SAMPLE_RATE) * 1000 + Number.EPSILON) * 10) / 10,
        },
        [samples.buffer],
      );
    }
  } finally {
    // The final state is not fed back in, and a cancelled run must not leave
    // its tensors behind in the WASM heap.
    for (const tensor of Object.values(state)) tensor.dispose?.();
  }
  if (mine !== generation) return;

  // Two clocks, kept apart: the visitor waits for loading plus synthesis, and
  // the engine's realtime factor only counts the inference loop.
  const synthMs = performance.now() - synthStart;
  const audioSeconds = totalSamples / SAMPLE_RATE;
  post({
    type: 'done',
    requestId,
    totalSamples,
    sampleRate: SAMPLE_RATE,
    audioSeconds,
    peak,
    loadMs: Math.round(synthStart - pressedAt),
    ttfaMs: firstChunkAt === null ? Math.round(synthMs) : Math.round(firstChunkAt - synthStart),
    firstAudioMs: firstChunkAt === null ? Math.round(synthMs) : Math.round(firstChunkAt - pressedAt),
    synthMs: Math.round(synthMs),
    rtf: synthMs > 0 ? audioSeconds / (synthMs / 1000) : 0,
  });
}

// One utterance at a time: a second press can arrive while the previous run is
// inside model.run, and the WASM session is not meant to run concurrently.
let queue: Promise<void> = Promise.resolve();

ctx.onmessage = (event) => {
  const message = event.data;
  if (message.type === 'stop') {
    generation += 1;
    return;
  }
  if (message.type !== 'speak') return;
  queue = queue.then(() => speak(message)).catch((error) => {
    post({
      type: 'error',
      requestId: message.requestId,
      message: error instanceof Error ? error.message : String(error),
    });
  });
};
