import './style.css';
import { DEFAULT_MODEL, MODELS } from './models';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

type Device = 'wasm' | 'webgpu';

const modelSelect = document.querySelector<HTMLSelectElement>('#model')!;
const modelMeta = document.querySelector<HTMLParagraphElement>('#model-meta')!;
const deviceBadge = document.querySelector<HTMLSpanElement>('#device-badge')!;
const statusEl = document.querySelector<HTMLParagraphElement>('#status')!;
const progressWrap = document.querySelector<HTMLDivElement>('#progress-wrap')!;
const progressBar = document.querySelector<HTMLDivElement>('#progress-bar')!;
const chatEl = document.querySelector<HTMLElement>('#chat')!;
const chatEmpty = document.querySelector<HTMLDivElement>('#chat-empty')!;
const chatModel = document.querySelector<HTMLSpanElement>('#chat-model')!;
const clearBtn = document.querySelector<HTMLButtonElement>('#clear')!;
const jumpBtn = document.querySelector<HTMLButtonElement>('#jump')!;
const form = document.querySelector<HTMLFormElement>('#composer')!;
const promptEl = document.querySelector<HTMLTextAreaElement>('#prompt')!;
const sendBtn = document.querySelector<HTMLButtonElement>('#send')!;
const statsEl = document.querySelector<HTMLDivElement>('#stats')!;
const loadGate = document.querySelector<HTMLDivElement>('#load-gate')!;
const loadBtn = document.querySelector<HTMLButtonElement>('#load')!;
const gateNote = document.querySelector<HTMLParagraphElement>('#gate-note')!;

// The landing page and the playground share one document; the URL decides
// which one is shown. /playground is served by the SPA fallback in production.
const isPlayground = location.pathname.replace(/\/+$/, '') === '/playground';
const heroEl = document.querySelector<HTMLElement>('.hero')!;
const whyEl = document.querySelector<HTMLElement>('.why')!;
const playgroundEl = document.querySelector<HTMLElement>('#playground')!;

if (isPlayground) {
  document.title = 'Playground · tinymodel.stream';
  heroEl.hidden = true;
  whyEl.hidden = true;
  playgroundEl.hidden = false;
} else {
  playgroundEl.hidden = true;
}

let preferredDevice: Device = 'wasm';
let worker: Worker | null = null;
let ready = false;
let busy = false;
let loadedModel: string | null = null;
let messages: ChatMessage[] = [];
let assistantText = '';
let assistantEl: HTMLElement | null = null;
let currentModel = localStorage.getItem('tinymodel.model') ?? DEFAULT_MODEL;

// Tiny models have small context windows; send only the last few turns.
const MAX_CONTEXT_MESSAGES = 10;

if (!MODELS.some((model) => model.id === currentModel)) currentModel = DEFAULT_MODEL;

// /playground?model=<id> preselects a model from the catalog.
const requestedModel = new URLSearchParams(location.search).get('model');
if (requestedModel && MODELS.some((model) => model.id === requestedModel)) {
  currentModel = requestedModel;
}

for (const model of MODELS) {
  const option = document.createElement('option');
  option.value = model.id;
  option.textContent = `${model.name} (${model.approxSize})`;
  modelSelect.append(option);
}
modelSelect.value = currentModel;

// Catalog cards on the landing page, generated from the same model list.
const modelGrid = document.querySelector<HTMLDivElement>('#model-grid');
if (modelGrid) {
  for (const model of MODELS) {
    const card = document.createElement('a');
    card.className = 'catalog-card';
    card.href = `/playground?model=${encodeURIComponent(model.id)}`;

    const top = document.createElement('div');
    top.className = 'catalog-top';
    const name = document.createElement('h3');
    name.textContent = model.name;
    const size = document.createElement('span');
    size.className = 'catalog-size';
    size.textContent = model.approxSize;
    top.append(name, size);

    const desc = document.createElement('p');
    desc.className = 'catalog-desc';
    desc.textContent = model.note;

    const specs = document.createElement('div');
    specs.className = 'catalog-specs';
    for (const [label, value] of [
      ['Good at', model.goodAt],
      ['Not for', model.notFor],
    ]) {
      const row = document.createElement('p');
      row.className = 'catalog-spec';
      const tag = document.createElement('span');
      tag.className = 'spec-label';
      tag.textContent = label;
      const text = document.createElement('span');
      text.textContent = value;
      row.append(tag, text);
      specs.append(row);
    }

    const foot = document.createElement('div');
    foot.className = 'catalog-foot';
    const meta = document.createElement('span');
    meta.textContent = `${model.params} · ${model.license}`;
    const arrow = document.createElement('span');
    arrow.className = 'catalog-arrow';
    arrow.textContent = '→';
    foot.append(meta, arrow);

    card.append(top, desc, specs, foot);
    modelGrid.append(card);
  }
}

function modelInfo() {
  return MODELS.find((entry) => entry.id === currentModel);
}

function updateMeta(): void {
  const model = modelInfo();
  modelMeta.textContent = model
    ? `${model.params} params · ${model.approxSize} · ${model.license} · ${model.note}`
    : '';
  chatModel.textContent = model ? model.name : '-';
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
  const model = modelInfo();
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
  updateMeta();
}

function clearChat(): void {
  messages = [];
  assistantEl = null;
  assistantText = '';
  chatEl.replaceChildren(chatEmpty);
  chatEmpty.hidden = false;
  clearBtn.disabled = true;
  jumpBtn.hidden = true;
  statsEl.textContent = 'First answer is slower: the browser compiles the model on load.';
}

function startWorker(): void {
  worker?.terminate();
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  ready = false;
  busy = false;
  loadedModel = null;
  clearChat();
  setComposerEnabled(false);
  progressWrap.hidden = true;
  progressBar.style.width = '0%';
  deviceBadge.textContent = preferredDevice === 'webgpu' ? 'WebGPU' : 'WASM (CPU)';
  statusEl.textContent = 'Loading model… the first download is cached by the browser.';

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
      if (assistantEl) {
        assistantEl.classList.remove('streaming');
        const row = assistantEl.parentElement;
        if (row && assistantText) addCopyButton(row, assistantText);
      }
      if (assistantText) messages.push({ role: 'assistant', content: assistantText });
      clearBtn.disabled = messages.length === 0;
      statsEl.textContent = `${message.tokens} tokens · ${message.tokensPerSec.toFixed(1)} tok/s · ${(message.ms / 1000).toFixed(1)}s`;
      assistantEl = null;
      assistantText = '';
      promptEl.focus();
      break;
    case 'error':
      busy = false;
      setComposerEnabled(true);
      if (assistantEl) {
        assistantEl.classList.remove('streaming');
        if (!assistantText) assistantEl.textContent = `Error: ${message.message}`;
      }
      statusEl.textContent = `Error: ${message.message}`;
      assistantEl = null;
      assistantText = '';
      break;
  }
}

function addMessage(role: ChatMessage['role'], text: string): HTMLElement {
  chatEmpty.hidden = true;
  const row = document.createElement('div');
  row.className = `msg ${role}`;
  if (role !== 'system') {
    const who = document.createElement('span');
    who.className = 'msg-who';
    who.textContent = role === 'user' ? 'You' : (modelInfo()?.name ?? 'Model');
    row.append(who);
  }
  const bubble = document.createElement('div');
  bubble.className = `bubble ${role}`;
  bubble.textContent = text;
  row.append(bubble);
  chatEl.append(row);
  scrollChat(true);
  return bubble;
}

function addCopyButton(row: Element, text: string): void {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy-btn';
  button.textContent = 'copy';
  button.addEventListener('click', () => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = 'copied';
      } catch {
        button.textContent = 'copy failed';
      }
      window.setTimeout(() => {
        button.textContent = 'copy';
      }, 1500);
    })();
  });
  row.append(button);
}

function nearBottom(): boolean {
  return chatEl.scrollHeight - chatEl.scrollTop - chatEl.clientHeight < 90;
}

function scrollChat(force = false): void {
  if (force || nearBottom()) chatEl.scrollTop = chatEl.scrollHeight;
}

function setComposerEnabled(enabled: boolean): void {
  promptEl.disabled = !enabled;
  sendBtn.disabled = !enabled || busy;
  if (enabled) promptEl.focus();
}

function shortFile(file: string | undefined): string {
  if (!file) return 'weights';
  return file.split('/').pop() ?? file;
}

function autoGrow(): void {
  promptEl.style.height = 'auto';
  promptEl.style.height = `${Math.min(promptEl.scrollHeight, 160)}px`;
}

/* ---------- events ---------- */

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
  clearBtn.disabled = true;

  const context = messages.slice(-MAX_CONTEXT_MESSAGES);
  while (context.length > 0 && context[0].role !== 'user') context.shift();
  worker.postMessage({ type: 'generate', messages: context, maxNewTokens: 256 });
});

promptEl.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

promptEl.addEventListener('input', autoGrow);

chatEl.addEventListener('scroll', () => {
  const show = !nearBottom() && chatEl.scrollHeight > chatEl.clientHeight + 10;
  jumpBtn.hidden = !show;
});

jumpBtn.addEventListener('click', () => {
  jumpBtn.hidden = true;
  scrollChat(true);
});

clearBtn.addEventListener('click', () => {
  if (!busy) clearChat();
});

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

document.querySelectorAll<HTMLButtonElement>('.suggestion').forEach((chip) => {
  chip.addEventListener('click', () => {
    promptEl.value = chip.dataset.prompt ?? '';
    autoGrow();
    promptEl.focus();
  });
});

/* ---------- motion ---------- */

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
  revealEls.forEach((el) => {
    // Elements already on screen at load must not animate: the upward shift
    // reads as the page scrolling the moment it loads.
    if (el.getBoundingClientRect().top < window.innerHeight) {
      el.classList.add('in');
    } else {
      observer.observe(el);
    }
  });
}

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

/* ---------- init ---------- */

if (isPlayground) {
  void pickDevice().then((device) => {
    preferredDevice = device;
    showGate();
  });
}
