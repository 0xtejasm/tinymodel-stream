/**
 * Read-aloud client: consent, worker lifecycle and streaming playback.
 *
 * The consent names both files and the shared engine before anything is
 * fetched. The worker keeps the model and the dictionary in the Cache API, so
 * the second press starts at once. Playback is scheduled chunk by chunk as the
 * worker produces it, which is what makes time-to-first-audio short.
 */

export const TTS_CONSENT_KEY = 'tinymodel.tts-consent';

const MODEL_BYTES = 991_390;
const DICT_WIRE_BYTES = 914_458;
const DICT_DISK_BYTES = 3_618_185;
const SMALL_BYTES = 2_040; // vocab.json + one 896-byte voice
const ENGINE_MB = 26.9;
const ENGINE_WIRE_MB = 5.75;

export const TTS_DOWNLOAD_MB = ((MODEL_BYTES + DICT_WIRE_BYTES + SMALL_BYTES) / 1e6).toFixed(1);

export function ttsConsentSentence(): string {
  return (
    `Read aloud downloads ${TTS_DOWNLOAD_MB} MB: ${(MODEL_BYTES / 1e6).toFixed(2)} MB of voice ` +
    `weights and ${(DICT_WIRE_BYTES / 1e6).toFixed(2)} MB of pronunciation data ` +
    `(${(DICT_DISK_BYTES / 1e6).toFixed(1)} MB unpacked). It reuses the ` +
    `${ENGINE_MB} MB speech engine that chat also uses (${ENGINE_WIRE_MB} MB over the ` +
    `wire, compressed); if that engine is not cached yet, it loads first. The ` +
    `weights and pronunciation data are kept on this device so the next press is ` +
    `instant. Nothing is uploaded.`
  );
}

export function hasTtsConsent(): boolean {
  try {
    return localStorage.getItem(TTS_CONSENT_KEY) === '1';
  } catch {
    return false;
  }
}

export function grantTtsConsent(): void {
  try {
    localStorage.setItem(TTS_CONSENT_KEY, '1');
  } catch {
    // The feature still works; it just asks again next time.
  }
}

export interface TtsStats {
  audioSeconds: number;
  synthMs: number;
  ttfaMs: number;
  rtf: number;
  peak: number;
}

export interface TtsHandlers {
  onProgress?: (phase: 'model' | 'dictionary', loaded: number, total: number) => void;
  onReady?: (phonemes: number) => void;
  onStart?: (firstAudioMs: number) => void;
  onDone?: (stats: TtsStats) => void;
  /** Fires when the scheduled audio has finished playing. */
  onEnd?: () => void;
  onError?: (message: string) => void;
}

export interface TtsHandle {
  stop: () => void;
}

let worker: Worker | null = null;
let context: AudioContext | null = null;
let current: TtsHandle | null = null;
let sequence = 0;

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./tts-worker.ts', import.meta.url), { type: 'module' });
  }
  return worker;
}

/** Call from the consent click so the audio clock is running before async work. */
export function prepareAudio(): AudioContext | null {
  if (typeof AudioContext === 'undefined') return null;
  if (!context) {
    try {
      context = new AudioContext({ sampleRate: 24_000 });
    } catch {
      try {
        context = new AudioContext();
      } catch {
        return null;
      }
    }
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

export function stopSpeaking(): void {
  current?.stop();
  current = null;
}

export function speak(text: string, handlers: TtsHandlers): TtsHandle {
  stopSpeaking();
  const audio = prepareAudio();
  if (!audio) {
    handlers.onError?.('This browser cannot play audio.');
    return { stop: () => {} };
  }
  const bus = getWorker();
  const requestId = ++sequence;
  const sources: AudioBufferSourceNode[] = [];
  let stopped = false;
  let started = false;
  let nextTime = 0;

  const cleanup = (): void => {
    bus.removeEventListener('message', onMessage);
    for (const source of sources) {
      try {
        source.stop();
      } catch {
        // already stopped
      }
    }
    sources.length = 0;
  };

  const onMessage = (event: MessageEvent): void => {
    const message = event.data as {
      type: string;
      requestId?: number;
      phase?: 'model' | 'dictionary';
      loaded?: number;
      total?: number;
      phonemes?: number;
      samples?: Float32Array;
      sampleRate?: number;
      ttfaMs?: number;
      firstAudioMs?: number;
      audioSeconds?: number;
      synthMs?: number;
      rtf?: number;
      peak?: number;
      message?: string;
    };
    if (message.requestId !== requestId || stopped) return;
    if (message.type === 'progress' && message.phase) {
      handlers.onProgress?.(message.phase, message.loaded ?? 0, message.total ?? 0);
      return;
    }
    if (message.type === 'ready') {
      handlers.onReady?.(message.phonemes ?? 0);
      return;
    }
    if (message.type === 'chunk' && message.samples && message.sampleRate && audio) {
      if (!started) {
        started = true;
        nextTime = audio.currentTime + 0.12;
        handlers.onStart?.(message.firstAudioMs ?? 0);
      }
      const samples = new Float32Array(message.samples);
      const buffer = audio.createBuffer(1, samples.length, message.sampleRate);
      buffer.copyToChannel(samples, 0);
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      source.start(nextTime);
      nextTime += buffer.duration;
      sources.push(source);
      return;
    }
    if (message.type === 'done') {
      bus.removeEventListener('message', onMessage);
      handlers.onDone?.({
        audioSeconds: message.audioSeconds ?? 0,
        synthMs: message.synthMs ?? 0,
        ttfaMs: message.ttfaMs ?? 0,
        rtf: message.rtf ?? 0,
        peak: message.peak ?? 0,
      });
      // Keep the handle until the scheduled audio has played out, so the
      // button still reads "pressed" while sound is audible.
      const left = Math.max(0, (nextTime - audio.currentTime) * 1000) + 150;
      window.setTimeout(() => {
        if (current?.stop !== stop) return;
        current = null;
        handlers.onEnd?.();
      }, left);
      return;
    }
    if (message.type === 'error') {
      handlers.onError?.(message.message ?? 'The voice engine stopped.');
      cleanup();
      if (current?.stop === stop) current = null;
    }
  };

  function stop(): void {
    if (stopped) return;
    stopped = true;
    bus.postMessage({ type: 'stop' });
    cleanup();
    if (current?.stop === stop) current = null;
  }

  bus.addEventListener('message', onMessage);
  bus.postMessage({ type: 'speak', text, requestId });
  current = { stop };
  return current;
}
