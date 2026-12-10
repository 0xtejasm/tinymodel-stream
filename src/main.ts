import './style.css';
import { DEFAULT_MODEL, MODELS } from './models';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

type Device = 'webgpu' | 'wasm';

const modelSelect = document.querySelector<HTMLSelectElement>('#model')!;
const modelMeta = document.querySelector<HTMLParagraphElement>('#model-meta')!;
const deviceBadge = document.querySelector<HTMLSpanElement>('#device-badge')!;
const statusEl = document.querySelector<HTMLParagraphElement>('#status')!;
const progressWrap = document.querySelector<HTMLDivElement>('#progress-wrap')!;
const progressBar = document.querySelector<HTMLDivElement>('#progress-bar')!;
const chatEl = document.querySelector<HTMLDivElement>('#chat')!;
const form = document.querySelector<HTMLFormElement>('#composer')!;
const promptEl = document.querySelector<HTMLTextAreaElement>('#prompt')!;
const sendBtn = document.querySelector<HTMLButtonElement>('#send')!;
const statsEl = document.querySelector<HTMLDivElement>('#stats')!;
const loadGate = document.querySelector<HTMLDivElement>('#load-gate')!;
const loadBtn = document.querySelector<HTMLButtonElement>('#load')!;
const gateNote = document.querySelector<HTMLParagraphElement>('#gate-note')!;

let preferredDevice: Device = 'wasm';

let worker: Worker | null = null;
let ready = false;
let busy = false;
let loadedModel: string | null = null;
let messages: ChatMessage[] = [];
let assistantText = '';
let assistantEl: HTMLElement | null = null;
let currentModel = localStorage.getItem('tinymodel.model') ?? DEFAULT_MODEL;

if (!MODELS.some((model) => model.id === currentModel)) currentModel = DEFAULT_MODEL;

for (const model of MODELS) {
  const option = document.createElement('option');
  option.value = model.id;
  option.textContent = `${model.name} (${model.approxSize})`;
  modelSelect.append(option);
}
modelSelect.value = currentModel;

function updateMeta(): void {
  const model = MODELS.find((entry) => entry.id === currentModel);
  modelMeta.textContent = model
    ? `${model.params} params · ${model.approxSize} · ${model.license} · ${model.note}`
    : '';
}

async function pickDevice(): Promise<Device> {
  const forced = new URLSearchParams(location.search).get('device');
  if (forced === 'wasm' || forced === 'webgpu') return forced;
  // navigator.gpu can exist without a usable adapter (VMs, headless, some Linux setups).
  if (!('gpu' in navigator)) return 'wasm';
  try {
    const gpu = (navigator as any).gpu;
    const adapter = await gpu?.requestAdapter();
    return adapter ? 'webgpu' : 'wasm';
  } catch {
    return 'wasm';
  }
}

function showGate(): void {
  const model = MODELS.find((entry) => entry.id === currentModel);
  const saveData = (navigator as any).connection?.saveData === true;
  loadGate.hidden = false;
  loadBtn.textContent = model ? `Download & run · ${model.approxSize}` : 'Download & run model';
  gateNote.textContent = saveData
    ? 'Your browser reports Save-Data mode. This is a large download - it only starts if you press the button.'
    : 'Nothing downloads until you press this. Weights are cached by your browser after the first load.';
  statusEl.textContent = 'Choose a model, then download it - nothing loads automatically.';
  deviceBadge.textContent = preferredDevice === 'webgpu' ? 'WebGPU' : 'WASM (CPU)';
  progressWrap.hidden = true;
  progressBar.style.width = '0%';
  setComposerEnabled(false);
}

function startWorker(): void {
  worker?.terminate();
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  ready = false;
  busy = false;
  assistantEl = null;
  assistantText = '';
  messages = [];
  chatEl.replaceChildren();
  setComposerEnabled(false);
  progressWrap.hidden = true;
  progressBar.style.width = '0%';
  deviceBadge.textContent = preferredDevice === 'webgpu' ? 'WebGPU' : 'WASM (CPU)';
  statusEl.textContent = 'Loading model… the first download is cached by the browser.';
  statsEl.textContent = 'First answer is slower: the browser compiles the model on load.';
  updateMeta();

  worker.onmessage = (event: MessageEvent) => handleWorkerMessage(event.data);
  worker.onerror = (event) => {
    statusEl.textContent = `Worker error: ${event.message}`;
    setComposerEnabled(false);
  };
  worker.postMessage({ type: 'load', modelId: currentModel, device: preferredDevice });
}

function handleWorkerMessage(message: any): void {
  switch (message.type) {
    case 'progress': {
      progressWrap.hidden = false;
      const percent = Number(message.progress ?? 0);
      progressBar.style.width = `${percent.toFixed(0)}%`;
      statusEl.textContent = `Downloading ${shortFile(message.file)} · ${percent.toFixed(0)}%`;
      break;
    }
    case 'fallback':
      statusEl.textContent = 'WebGPU failed, falling back to CPU (WASM)…';
      deviceBadge.textContent = 'WASM (CPU)';
      break;
    case 'loaded':
      ready = true;
      loadedModel = currentModel;
      progressWrap.hidden = true;
      deviceBadge.textContent = message.device === 'webgpu' ? 'WebGPU' : 'WASM (CPU)';
      statusEl.textContent = `Ready in ${(message.loadMs / 1000).toFixed(1)}s · runs entirely on your device.`;
      setComposerEnabled(true);
      addMessage('system', `Model ready on ${message.device === 'webgpu' ? 'WebGPU' : 'CPU'}. Nothing you type leaves this tab.`);
      break;
    case 'token':
      if (assistantEl) {
        assistantText += message.text;
        assistantEl.textContent = assistantText;
        scrollChat();
      }
      break;
    case 'done':
      busy = false;
      setComposerEnabled(true);
      assistantEl?.classList.remove('streaming');
      if (assistantText) messages.push({ role: 'assistant', content: assistantText });
      statsEl.textContent = `${message.tokens} tokens · ${message.tokensPerSec.toFixed(1)} tok/s · ${(message.ms / 1000).toFixed(1)}s`;
      assistantEl = null;
      assistantText = '';
      promptEl.focus();
      break;
    case 'error':
      busy = false;
      setComposerEnabled(true);
      assistantEl?.classList.remove('streaming');
      statusEl.textContent = `Error: ${message.message}`;
      if (assistantEl && !assistantText) assistantEl.textContent = `Error: ${message.message}`;
      assistantEl = null;
      assistantText = '';
      break;
  }
}

function addMessage(role: 'user' | 'assistant' | 'system', text: string): HTMLElement {
  const bubble = document.createElement('div');
  bubble.className = `bubble ${role}`;
  bubble.textContent = text;
  chatEl.append(bubble);
  scrollChat();
  return bubble;
}

function scrollChat(): void {
  chatEl.scrollTop = chatEl.scrollHeight;
}

function setComposerEnabled(enabled: boolean): void {
  promptEl.disabled = !enabled;
  sendBtn.disabled = !enabled || busy;
  if (enabled) promptEl.focus();
}

function shortFile(file: string | undefined): string {
  if (!file) return 'weights';
  // Model shards have long paths; the file name is enough.
  return file.split('/').pop() ?? file;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = promptEl.value.trim();
  if (!text || !ready || busy || !worker) return;

  promptEl.value = '';
  autoGrow();
  messages.push({ role: 'user', content: text });
  addMessage('user', text);
  assistantEl = addMessage('assistant', '');
  assistantEl.classList.add('streaming');
  assistantText = '';
  busy = true;
  setComposerEnabled(false);
  worker.postMessage({ type: 'generate', messages, maxNewTokens: 256 });
});

promptEl.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

promptEl.addEventListener('input', autoGrow);

function autoGrow(): void {
  promptEl.style.height = 'auto';
  promptEl.style.height = `${Math.min(promptEl.scrollHeight, 160)}px`;
}

// Scroll-reveal: fade sections in as they enter the viewport.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealEls = document.querySelectorAll<HTMLElement>('.reveal');
if (reducedMotion || !('IntersectionObserver' in window)) {
  revealEls.forEach((el) => el.classList.add('in'));
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12 },
  );
  revealEls.forEach((el) => observer.observe(el));
}

// Hero rotator: type a word, hold it, delete it, next one.
const rotator = document.querySelector<HTMLSpanElement>('#rotator');
if (rotator) {
  const words = ['private', 'offline', 'tiny', 'yours'];
  let word = 0;
  let chars = words[0].length;
  let deleting = false;
  const tick = (): void => {
    if (reducedMotion) {
      rotator.textContent = words[word];
      return;
    }
    const current = words[word];
    rotator.textContent = current.slice(0, chars);
    let delay = deleting ? 45 : 90;
    if (!deleting && chars === current.length) {
      deleting = true;
      delay = 1600;
    } else if (deleting && chars === 0) {
      deleting = false;
      word = (word + 1) % words.length;
      delay = 350;
    }
    chars += deleting ? -1 : 1;
    window.setTimeout(tick, delay);
  };
  tick();
}

modelSelect.addEventListener('change', () => {
  currentModel = modelSelect.value;
  localStorage.setItem('tinymodel.model', currentModel);
  updateMeta();
  if (loadedModel !== currentModel) {
    worker?.terminate();
    worker = null;
    ready = false;
    busy = false;
    loadedModel = null;
    showGate();
  }
});

loadBtn.addEventListener('click', () => {
  loadGate.hidden = true;
  startWorker();
});

void pickDevice().then((device) => {
  preferredDevice = device;
  showGate();
});
