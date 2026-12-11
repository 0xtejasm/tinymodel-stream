import './style.css';
import { DEFAULT_MODEL, MODELS, type ModelInfo } from './models';
import { RECIPES } from './recipes';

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
const benchmarkBtn = document.querySelector<HTMLButtonElement>('#benchmark')!;
const benchResult = document.querySelector<HTMLDivElement>('#bench-result')!;
const benchResultText = document.querySelector<HTMLSpanElement>('#bench-result-text')!;
const copyBenchBtn = document.querySelector<HTMLButtonElement>('#copy-bench')!;
const clearHistoryBtn = document.querySelector<HTMLButtonElement>('#clear-history')!;
const copyPromptsBtn = document.querySelector<HTMLButtonElement>('#copy-prompts')!;
const jumpBtn = document.querySelector<HTMLButtonElement>('#jump')!;
const form = document.querySelector<HTMLFormElement>('#composer')!;
const promptEl = document.querySelector<HTMLTextAreaElement>('#prompt')!;
const sendBtn = document.querySelector<HTMLButtonElement>('#send')!;
const statsEl = document.querySelector<HTMLDivElement>('#stats')!;
const loadGate = document.querySelector<HTMLDivElement>('#load-gate')!;
const loadBtn = document.querySelector<HTMLButtonElement>('#load')!;
const gateNote = document.querySelector<HTMLParagraphElement>('#gate-note')!;
const themeBtn = document.querySelector<HTMLButtonElement>('#theme')!;
const shareBtn = document.querySelector<HTMLButtonElement>('#share')!;
const shareStatus = document.querySelector<HTMLSpanElement>('#share-status')!;
const installBtn = document.querySelector<HTMLButtonElement>('#install')!;
const paletteEl = document.querySelector<HTMLDivElement>('#palette')!;
const paletteInput = document.querySelector<HTMLInputElement>('#palette-input')!;
const paletteList = document.querySelector<HTMLUListElement>('#palette-list')!;
const updateToast = document.querySelector<HTMLDivElement>('#update-toast')!;
const updateReload = document.querySelector<HTMLButtonElement>('#update-reload')!;
const offlineBadge = document.querySelector<HTMLDivElement>('#offline-badge')!;
const onboardingEl = document.querySelector<HTMLDivElement>('#onboarding')!;
const dismissOnboardingBtn = document.querySelector<HTMLButtonElement>('#dismiss-onboarding')!;
const detailBenchResult = document.querySelector<HTMLDivElement>('#detail-bench-result')!;
const detailBenchText = document.querySelector<HTMLSpanElement>('#detail-bench-text')!;
const detailBenchCopy = document.querySelector<HTMLButtonElement>('#detail-bench-copy')!;
const compareToggleBtn = document.querySelector<HTMLButtonElement>('#compare-toggle')!;
const compareModelSelect = document.querySelector<HTMLSelectElement>('#compare-model')!;
const compareRunsWrap = document.querySelector<HTMLDivElement>('#compare-runs-wrap')!;
const compareNameA = document.querySelector<HTMLTableCellElement>('#compare-name-a')!;
const compareNameB = document.querySelector<HTMLTableCellElement>('#compare-name-b')!;
const compareRunsBody = document.querySelector<HTMLTableSectionElement>('#compare-runs-body')!;

// The landing page, playground and model pages share one document; the URL
// decides which one is shown. Unknown paths are served by the SPA fallback.
const routePath = location.pathname.replace(/\/+$/, '');
const isPlayground = routePath === '/playground';
const isAbout = routePath === '/about';
const isCookbook = routePath === '/cookbook';
const isChangelog = routePath === '/changelog';
const modelDetailId = routePath.startsWith('/models/')
  ? decodeURIComponent(routePath.slice('/models/'.length))
  : null;

const heroEl = document.querySelector<HTMLElement>('.hero')!;
const whyEl = document.querySelector<HTMLElement>('.why')!;
const playgroundEl = document.querySelector<HTMLElement>('#playground')!;
const modelsEl = document.querySelector<HTMLElement>('#models')!;
const limitsEl = document.querySelector<HTMLElement>('#limits')!;
const detailEl = document.querySelector<HTMLElement>('#model-detail')!;
const aboutEl = document.querySelector<HTMLElement>('#about-page')!;
const cookbookEl = document.querySelector<HTMLElement>('#cookbook-page')!;
const changelogEl = document.querySelector<HTMLElement>('#changelog-page')!;
const benchEl = document.querySelector<HTMLParagraphElement>('#bench')!;
const benchSparkEl = document.querySelector<HTMLDivElement>('#bench-spark')!;
const retryRow = document.querySelector<HTMLDivElement>('#retry-row')!;
const retryBtn = document.querySelector<HTMLButtonElement>('#retry')!;
const noteInputEl = document.querySelector<HTMLInputElement>('#model-note')!;
const saveNoteBtn = document.querySelector<HTMLButtonElement>('#save-note')!;
const usageEl = document.querySelector<HTMLSpanElement>('#usage')!;
const exampleRow = document.querySelector<HTMLDivElement>('#example-row')!;
const insertExampleBtn = document.querySelector<HTMLButtonElement>('#insert-example')!;
const resetPromptBtn = document.querySelector<HTMLButtonElement>('#reset-prompt')!;
const copyPromptLinkBtn = document.querySelector<HTMLButtonElement>('#copy-prompt-link')!;
const detailNoteInput = document.querySelector<HTMLInputElement>('#detail-note-input')!;
const detailSaveNoteBtn = document.querySelector<HTMLButtonElement>('#detail-save-note')!;
const detailResetNoteBtn = document.querySelector<HTMLButtonElement>('#detail-reset-note')!;
const rateUpBtn = document.querySelector<HTMLButtonElement>('#rate-up')!;
const rateDownBtn = document.querySelector<HTMLButtonElement>('#rate-down')!;
const cacheInfoEl = document.querySelector<HTMLSpanElement>('#cache-info')!;
const cacheBreakdownEl = document.querySelector<HTMLSpanElement>('#cache-breakdown')!;
const clearCacheBtn = document.querySelector<HTMLButtonElement>('#clear-cache')!;
const clearAllBtn = document.querySelector<HTMLButtonElement>('#clear-all')!;
const copyDiagBtn = document.querySelector<HTMLButtonElement>('#copy-diag')!;
const downloadDiagBtn = document.querySelector<HTMLButtonElement>('#download-diag')!;
const sortModelsBtn = document.querySelector<HTMLButtonElement>('#sort-models')!;
const filterRatedBtn = document.querySelector<HTMLButtonElement>('#filter-rated')!;
const catalogEmpty = document.querySelector<HTMLParagraphElement>('#catalog-empty')!;

const landingSections = [heroEl, modelsEl, whyEl, limitsEl];

function applyRoute(): void {
  updateCanonical();
  const showLanding = !isPlayground && !isAbout && !isCookbook && !isChangelog && modelDetailId === null;
  landingSections.forEach((el) => {
    el.hidden = !showLanding;
  });
  playgroundEl.hidden = !isPlayground;
  detailEl.hidden = modelDetailId === null;
  aboutEl.hidden = !isAbout;
  cookbookEl.hidden = !isCookbook;
  changelogEl.hidden = !isChangelog;

  if (isPlayground) {
    setPageMeta(
      'Playground · tinymodel.stream',
      'Chat with tiny language models that run entirely in your browser - no server, no API key.',
    );
  } else if (isAbout) {
    setPageMeta(
      'How it works · tinymodel.stream',
      'Tokens, quantization, the R2-hosted runtime, privacy and limits - how tinymodel.stream works.',
    );
  } else if (isCookbook) {
    setPageMeta(
      'Prompt cookbook · tinymodel.stream',
      'What tiny models are good for: six tasks with a recommended model and a starter prompt.',
    );
  } else if (isChangelog) {
    setPageMeta('Changelog · tinymodel.stream', 'What shipped on tinymodel.stream, from the repository history.');
    void renderChangelog();
  } else if (modelDetailId !== null) {
    renderModelDetail(modelDetailId);
  } else {
    setPageMeta('tinymodel.stream', DEFAULT_DESCRIPTION);
  }
}

/** One canonical URL per page: query params like ?theme= are ignored. */
function updateCanonical(): void {
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const canonical = `https://tinymodel.stream${path}`;
  const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (link) link.href = canonical;
  const ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
  if (ogUrl) ogUrl.content = canonical;
}

const DEFAULT_DESCRIPTION =
  'Tiny AI models running entirely in your browser. Nothing leaves your device.';

/** Title and description for the current view (shared links included). */
function setPageMeta(title: string, description: string): void {
  document.title = title;
  const meta = (selector: string) => document.querySelector<HTMLMetaElement>(selector);
  const desc = meta('meta[name="description"]');
  if (desc) desc.content = description;
  const ogTitle = meta('meta[property="og:title"]');
  if (ogTitle) ogTitle.content = title;
  const ogDesc = meta('meta[property="og:description"]');
  if (ogDesc) ogDesc.content = description;
}

/* ---------- theme ---------- */

const THEME_KEY = 'tinymodel.theme';
const lightMedia = window.matchMedia('(prefers-color-scheme: light)');
const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

function applyTheme(theme: 'light' | 'dark' | null): void {
  const resolved = theme ?? (lightMedia.matches ? 'light' : 'dark');
  document.documentElement.dataset.theme = resolved;
  themeBtn.textContent = resolved === 'dark' ? '☀' : '☾';
  themeBtn.setAttribute(
    'aria-label',
    resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme',
  );
  if (themeColor) themeColor.content = resolved === 'dark' ? '#08090a' : '#f5f4f0';
}

const savedTheme = localStorage.getItem(THEME_KEY);
const initialTheme: 'light' | 'dark' | null =
  savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : null;
// A shared link can force a mode for this view without changing the
// visitor's saved preference.
const themeParam = new URLSearchParams(location.search).get('theme');
const forcedTheme: 'light' | 'dark' | null =
  themeParam === 'light' || themeParam === 'dark' ? themeParam : null;
applyTheme(forcedTheme ?? initialTheme);

themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
});

lightMedia.addEventListener('change', () => {
  if (!localStorage.getItem(THEME_KEY)) applyTheme(null);
});

/** Keep a forced theme when linking to other pages. */
function withTheme(href: string): string {
  if (!forcedTheme) return href;
  const url = new URL(href, location.origin);
  url.searchParams.set('theme', forcedTheme);
  return url.pathname + url.search;
}

function shareUrl(): string {
  const url = new URL(location.href);
  url.searchParams.set('theme', document.documentElement.dataset.theme ?? 'dark');
  return url.toString();
}

shareBtn.addEventListener('click', () => {
  void (async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      shareBtn.textContent = '✓';
      shareStatus.textContent = 'Link copied';
    } catch {
      shareStatus.textContent = 'Copy failed';
    }
    window.setTimeout(() => {
      shareBtn.textContent = '⧉';
    }, 1500);
  })();
});

/* ---------- install prompt ---------- */

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let installPrompt: InstallPromptEvent | null = null;

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event as InstallPromptEvent;
  installBtn.hidden = false;
});

installBtn.addEventListener('click', () => {
  void (async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice.catch(() => null);
    installBtn.dataset.outcome = choice?.outcome ?? 'dismissed';
    installPrompt = null;
    installBtn.hidden = true;
  })();
});

window.addEventListener('appinstalled', () => {
  installPrompt = null;
  installBtn.hidden = true;
});

/* ---------- model palette (Cmd/Ctrl+K) ---------- */

let paletteMatches: ModelInfo[] = [];
let paletteIndex = 0;

function renderPalette(query: string): void {
  const q = query.trim().toLowerCase();
  paletteMatches = MODELS.filter((model) =>
    `${model.name} ${model.params} ${model.license} ${model.note}`.toLowerCase().includes(q),
  );
  paletteIndex = Math.min(paletteIndex, Math.max(0, paletteMatches.length - 1));
  paletteList.replaceChildren();
  paletteMatches.forEach((model, index) => {
    const item = document.createElement('li');
    item.id = `palette-option-${index}`;
    item.className = `palette-item${index === paletteIndex ? ' active' : ''}`;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', String(index === paletteIndex));
    const name = document.createElement('span');
    name.textContent = model.name;
    const meta = document.createElement('span');
    meta.className = 'palette-meta';
    meta.textContent = `${model.params} · ${model.approxSize}`;
    item.append(name, meta);
    item.addEventListener('mousedown', (event) => {
      event.preventDefault();
      paletteIndex = index;
      choosePaletteModel();
    });
    paletteList.append(item);
  });
  paletteInput.setAttribute(
    'aria-activedescendant',
    paletteMatches.length > 0 ? `palette-option-${paletteIndex}` : '',
  );
}

function openPalette(): void {
  paletteEl.hidden = false;
  paletteInput.value = '';
  paletteIndex = 0;
  renderPalette('');
  paletteInput.focus();
}

function closePalette(): void {
  paletteEl.hidden = true;
}

function choosePaletteModel(): void {
  const model = paletteMatches[paletteIndex];
  if (!model) return;
  closePalette();
  if (isPlayground) {
    modelSelect.value = model.id;
    modelSelect.dispatchEvent(new Event('change'));
  } else {
    location.href = `/playground?model=${encodeURIComponent(model.id)}`;
  }
}

window.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (paletteEl.hidden) openPalette();
    else closePalette();
    return;
  }
  if (paletteEl.hidden) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    closePalette();
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (paletteMatches.length === 0) return;
    const delta = event.key === 'ArrowDown' ? 1 : -1;
    paletteIndex = (paletteIndex + delta + paletteMatches.length) % paletteMatches.length;
    renderPalette(paletteInput.value);
  } else if (event.key === 'Enter') {
    event.preventDefault();
    choosePaletteModel();
  }
});

paletteInput.addEventListener('input', () => {
  paletteIndex = 0;
  renderPalette(paletteInput.value);
});

paletteEl.addEventListener('click', (event) => {
  if (event.target === paletteEl) closePalette();
});

let preferredDevice: Device = 'wasm';
let worker: Worker | null = null;
let ready = false;
let busy = false;
let loadedModel: string | null = null;
let loadedDevice: Device | null = null;
let messages: ChatMessage[] = [];
let assistantText = '';
let assistantEl: HTMLElement | null = null;
let currentModel = localStorage.getItem('tinymodel.model') ?? DEFAULT_MODEL;

// Tiny models have small context windows; send only the last few turns.
const MAX_CONTEXT_MESSAGES = 10;

// Fixed prompt set for the benchmark: same prompts on every device keeps
// tok/s numbers comparable. Greedy decoding, fixed output length.
const BENCH_PROMPTS = [
  'Explain what a language model is in two sentences.',
  'List three uses for a small on-device AI model.',
  'Rewrite shorter: The model runs entirely inside your browser, so nothing you type is sent to a server.',
];
const BENCH_MAX_NEW_TOKENS = 32;

let benchmark: { index: number; tokens: number; ms: number } | null = null;
let lastBenchSummary = '';
let currentExamples: string[] = [];
let sessionTurns = 0;
let sessionTokens = 0;
let evalFilter: 'all' | 'up' | 'down' = 'all';

if (!MODELS.some((model) => model.id === currentModel)) currentModel = DEFAULT_MODEL;

// /playground?model=<id> preselects a model from the catalog.
const requestedModel = new URLSearchParams(location.search).get('model');
if (requestedModel && MODELS.some((model) => model.id === requestedModel)) {
  currentModel = requestedModel;
}

// /playground?prompt=<text> pre-fills the composer (never auto-sends).
const requestedPrompt = new URLSearchParams(location.search).get('prompt');

// /playground?benchmark=1 starts the benchmark once the model is loaded
// (the download consent gate still comes first).
let benchmarkRequested = new URLSearchParams(location.search).get('benchmark') === '1';

for (const model of MODELS) {
  const option = document.createElement('option');
  option.value = model.id;
  option.textContent = `${model.name} (${model.approxSize})`;
  modelSelect.append(option);
}
modelSelect.value = currentModel;

// Catalog cards on the landing page, generated from the same model list.
type CatalogSort = 'size' | 'params';
let catalogSort: CatalogSort = 'size';
let catalogFilter: 'all' | 'rated' = 'all';

function modelSizeMb(model: ModelInfo): number {
  return parseFloat(model.approxSize.replace(/[^\d.]/g, ''));
}

function paramCount(params: string): number {
  const value = parseFloat(params);
  return params.toUpperCase().endsWith('B') ? value * 1e9 : value * 1e6;
}

function renderCatalog(): void {
  const modelGrid = document.querySelector<HTMLDivElement>('#model-grid');
  if (!modelGrid) return;
  const visible = MODELS.filter(
    (model) => catalogFilter === 'all' || ratingFor(model.id) !== null,
  );
  const sorted = [...visible].sort((a, b) =>
    catalogSort === 'size'
      ? modelSizeMb(a) - modelSizeMb(b)
      : paramCount(a.params) - paramCount(b.params),
  );
  catalogEmpty.hidden = sorted.length > 0;
  modelGrid.replaceChildren();
  modelGrid.dataset.sort = catalogSort;
  const latestUse = new Map<string, BenchmarkEntry>();
  for (const entry of readBenchmarks()) {
    const previous = latestUse.get(entry.model);
    if (!previous || entry.at > previous.at) latestUse.set(entry.model, entry);
  }
  for (const model of sorted) {
    const card = document.createElement('a');
    card.className = 'catalog-card';
    card.href = `/models/${model.id}`;

    const top = document.createElement('div');
    top.className = 'catalog-top';
    const name = document.createElement('h3');
    name.textContent = model.name;
    const right = document.createElement('span');
    right.className = 'catalog-top-right';
    const badge = document.createElement('span');
    badge.className = 'catalog-cache';
    badge.dataset.model = model.id;
    badge.hidden = true;
    const size = document.createElement('span');
    size.className = 'catalog-size';
    size.textContent = model.approxSize;
    right.append(badge, size);
    top.append(name, right);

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

    const lastUse = latestUse.get(model.id);
    const used = document.createElement('p');
    used.className = 'catalog-used';
    used.textContent = lastUse ? `Last used: ${relativeTime(lastUse.at)}` : 'Last used: never';

    card.append(top, desc, specs, used, foot);
    modelGrid.append(card);
  }

  const compareBody = document.querySelector<HTMLTableSectionElement>('#compare-body')!;
  compareBody.replaceChildren();
  for (const model of sorted) {
    const row = document.createElement('tr');
    const nameCell = document.createElement('th');
    nameCell.scope = 'row';
    const link = document.createElement('a');
    link.href = `/models/${model.id}`;
    link.textContent = model.name;
    nameCell.append(link);
    row.append(nameCell);
    for (const value of [model.params, model.approxSize, model.license, model.goodAt, model.notFor]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    compareBody.append(row);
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
  noteInputEl.value = noteFor(currentModel);
  updateRatingButtons();
  updateBench();
}

/* ---------- benchmarks (kept on this device only) ---------- */

interface BenchmarkEntry {
  model: string;
  tokPerSec: number;
  tokens: number;
  device: Device;
  kind: 'chat' | 'benchmark';
  at: number;
}

interface EvalEntry {
  model: string;
  prompt: string;
  reply: string;
  vote: 'up' | 'down';
  at: number;
}

const BENCH_KEY = 'tinymodel.benchmarks';
const EVALS_KEY = 'tinymodel.evals';

function readEvals(): EvalEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(EVALS_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as EvalEntry[]) : [];
  } catch {
    return [];
  }
}

function readBenchmarks(): BenchmarkEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(BENCH_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as BenchmarkEntry[]) : [];
  } catch {
    return [];
  }
}

function recordBenchmark(
  modelId: string,
  tokPerSec: number,
  tokens: number,
  device: Device,
  kind: 'chat' | 'benchmark' = 'chat',
): void {
  if (!Number.isFinite(tokPerSec) || tokPerSec <= 0) return;
  const entries = readBenchmarks();
  entries.push({ model: modelId, tokPerSec, tokens, device, kind, at: Date.now() });
  localStorage.setItem(BENCH_KEY, JSON.stringify(entries.slice(-20)));
}

function benchText(modelId: string): string {
  const entries = readBenchmarks().filter((entry) => entry.model === modelId);
  if (entries.length === 0) return 'not measured yet - run a prompt in the playground';
  // Short replies are noisy; prefer samples long enough to mean something.
  const solid = entries.filter((entry) => entry.tokens >= 8);
  const pool = solid.length > 0 ? solid : entries;
  const best = pool.reduce((a, b) => (b.tokPerSec > a.tokPerSec ? b : a));
  const sample = solid.length > 0 ? '' : ' (short sample)';
  const label = best.kind === 'benchmark' ? ' (benchmark)' : '';
  return `${best.tokPerSec.toFixed(1)} tok/s best${label}${sample} · ${best.device.toUpperCase()} · ${new Date(best.at).toLocaleDateString()}`;
}

function updateBench(): void {
  benchEl.textContent = `Your device: ${benchText(currentModel)}.`;
  renderSparkline(benchSparkEl, currentModel);
}

/* ---------- benchmark notes (kept on this device) ---------- */

const NOTES_KEY = 'tinymodel.notes';

function readNotes(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(NOTES_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function noteFor(modelId: string): string {
  return readNotes()[modelId] ?? '';
}

function persistNote(modelId: string, value: string): void {
  const notes = readNotes();
  const trimmed = value.trim();
  if (trimmed) notes[modelId] = trimmed;
  else delete notes[modelId];
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}

function flashSaved(button: HTMLButtonElement): void {
  button.textContent = 'Saved';
  window.setTimeout(() => {
    button.textContent = 'Save note';
  }, 1500);
}

function saveNote(): void {
  persistNote(currentModel, noteInputEl.value);
  flashSaved(saveNoteBtn);
}

function updateUsage(): void {
  usageEl.textContent = `session: ${sessionTurns} turns · ${sessionTokens} tok`;
}

/* ---------- model ratings (kept on this device) ---------- */

const RATINGS_KEY = 'tinymodel.ratings';

function readRatings(): Record<string, 'up' | 'down'> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RATINGS_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, 'up' | 'down'>) : {};
  } catch {
    return {};
  }
}

function ratingFor(modelId: string): 'up' | 'down' | null {
  return readRatings()[modelId] ?? null;
}

function updateRatingButtons(): void {
  const rating = ratingFor(currentModel);
  rateUpBtn.setAttribute('aria-pressed', String(rating === 'up'));
  rateDownBtn.setAttribute('aria-pressed', String(rating === 'down'));
}

function toggleRating(vote: 'up' | 'down'): void {
  const ratings = readRatings();
  if (ratings[currentModel] === vote) delete ratings[currentModel];
  else ratings[currentModel] = vote;
  localStorage.setItem(RATINGS_KEY, JSON.stringify(ratings));
  updateRatingButtons();
}

/** Human-friendly age of a timestamp. */
function relativeTime(at: number): string {
  const minutes = Math.round((Date.now() - at) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(at).toLocaleDateString();
}

/** Latest saved sample per model, surfaced on the landing page. */
function renderActivity(): void {  const activityEl = document.querySelector<HTMLElement>('#activity')!;
  const list = document.querySelector<HTMLUListElement>('#activity-list')!;
  const latest = new Map<string, BenchmarkEntry>();
  for (const entry of readBenchmarks()) {
    const previous = latest.get(entry.model);
    if (!previous || entry.at > previous.at) latest.set(entry.model, entry);
  }
  const entries = [...latest.entries()].sort((a, b) => b[1].at - a[1].at);
  const max = 3;
  list.replaceChildren();
  activityEl.querySelector('#activity-more')?.remove();
  activityEl.hidden = entries.length === 0;
  entries.forEach(([modelId, entry], index) => {
    const model = MODELS.find((item) => item.id === modelId);
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = `/playground?model=${encodeURIComponent(modelId)}`;
    link.textContent = model?.name ?? modelId;
    const meta = document.createElement('span');
    meta.textContent = `${entry.tokPerSec.toFixed(1)} tok/s · ${entry.kind ?? 'chat'} · ${entry.device.toUpperCase()} · ${relativeTime(entry.at)}`;
    item.append(link, meta);
    if (index >= max) item.hidden = true;
    list.append(item);
  });
  if (entries.length > max) {
    const more = document.createElement('button');
    more.type = 'button';
    more.id = 'activity-more';
    more.className = 'text-btn';
    more.textContent = `+${entries.length - max} more`;
    more.addEventListener('click', () => {
      list.querySelectorAll<HTMLElement>('li[hidden]').forEach((item) => {
        item.hidden = false;
      });
      more.remove();
    });
    activityEl.append(more);
  }
}

/** Cookbook: task -> recommended model + starter prompt. */
async function renderRecipes(): Promise<void> {
  const grid = document.querySelector<HTMLDivElement>('#recipe-grid')!;
  const empty = document.querySelector<HTMLParagraphElement>('#cookbook-empty')!;
  const cachedIds = new Set<string>();
  if (cookbookFilter === 'cached') {
    for (const model of MODELS) {
      if ((await cachedModelState(model.id)).weights) cachedIds.add(model.id);
    }
  }
  const visible = RECIPES.filter(
    (recipe) => cookbookFilter === 'all' || cachedIds.has(recipe.modelId),
  );
  const sorted = [...visible].sort(
    (a, b) => Number(recipeFavorites.has(b.task)) - Number(recipeFavorites.has(a.task)),
  );
  const summary = document.querySelector<HTMLParagraphElement>('#cookbook-summary')!;
  const lastUsed = localStorage.getItem(LAST_RECIPE_KEY);
  const bits: string[] = [];
  if (recipeFavorites.size > 0) {
    bits.push(`${recipeFavorites.size} favorite${recipeFavorites.size === 1 ? '' : 's'}`);
  }
  if (lastUsed) bits.push(`last used: ${lastUsed}`);
  summary.hidden = bits.length === 0;
  summary.textContent = bits.join(' · ');
  grid.replaceChildren();
  empty.hidden = sorted.length > 0;
  for (const recipe of sorted) {
    const model = MODELS.find((entry) => entry.id === recipe.modelId);
    const card = document.createElement('article');
    card.className = 'recipe';

    const head = document.createElement('div');
    head.className = 'recipe-head';
    const task = document.createElement('h2');
    task.textContent = recipe.task;
    const right = document.createElement('span');
    right.className = 'recipe-head-right';
    const modelLink = document.createElement('a');
    modelLink.className = 'recipe-model';
    modelLink.href = `/models/${recipe.modelId}`;
    modelLink.textContent = model?.name ?? recipe.modelId;
    const fav = document.createElement('button');
    fav.type = 'button';
    fav.className = 'fav-btn';
    const isFav = recipeFavorites.has(recipe.task);
    fav.setAttribute('aria-pressed', String(isFav));
    fav.setAttribute('aria-label', `Favorite: ${recipe.task}`);
    fav.textContent = isFav ? '★' : '☆';
    fav.addEventListener('click', () => {
      if (recipeFavorites.has(recipe.task)) recipeFavorites.delete(recipe.task);
      else recipeFavorites.add(recipe.task);
      localStorage.setItem(RECIPE_FAV_KEY, JSON.stringify([...recipeFavorites]));
      void renderRecipes();
    });
    right.append(modelLink, fav);
    if (lastUsed === recipe.task) {
      const tag = document.createElement('span');
      tag.className = 'recipe-last';
      tag.textContent = 'last used';
      right.append(tag);
    }
    head.append(task, right);

    const prompt = document.createElement('pre');
    prompt.className = 'recipe-prompt';
    prompt.textContent = recipe.prompt;

    const why = document.createElement('p');
    why.className = 'recipe-why';
    why.textContent = recipe.why;

    const actions = document.createElement('div');
    actions.className = 'recipe-actions';
    const run = document.createElement('a');
    run.className = 'text-btn';
    run.href = `/playground?model=${encodeURIComponent(recipe.modelId)}&prompt=${encodeURIComponent(recipe.prompt)}`;
    run.textContent = 'Try it ↗';
    run.addEventListener('click', () => {
      localStorage.setItem(LAST_RECIPE_KEY, recipe.task);
    });
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'text-btn';
    copy.textContent = 'Copy prompt';
    copy.addEventListener('click', () => {
      void (async () => {
        try {
          await navigator.clipboard.writeText(recipe.prompt);
          copy.textContent = 'Copied';
        } catch {
          copy.textContent = 'Copy failed';
        }
        window.setTimeout(() => {
          copy.textContent = 'Copy prompt';
        }, 1500);
      })();
    });
    actions.append(run, copy);

    card.dataset.task = recipe.task;
    card.append(head, prompt, why, actions);
    grid.append(card);
  }
}

/** Compact summary of what this device already knows. */
async function renderCatalogStats(): Promise<void> {
  const el = document.querySelector<HTMLParagraphElement>('#catalog-stats')!;
  let cached = 0;
  for (const model of MODELS) {
    if ((await cachedModelState(model.id)).weights) cached += 1;
  }
  const rated = MODELS.filter((model) => ratingFor(model.id) !== null).length;
  const evals = readEvals();
  const upEvals = evals.filter((entry) => entry.vote === 'up').length;
  const downEvals = evals.length - upEvals;
  const speeds = readBenchmarks().map((entry) => entry.tokPerSec);
  const best = speeds.length > 0 ? Math.max(...speeds) : null;
  const parts = [`${MODELS.length} models`];
  if (cached > 0) parts.push(`${cached} cached`);
  if (rated > 0) parts.push(`${rated} rated`);
  if (evals.length > 0) parts.push(`evals ${upEvals} up/${downEvals} down`);
  if (best !== null) parts.push(`best ${best.toFixed(1)} tok/s`);
  el.hidden = parts.length === 1;
  el.textContent = parts.join(' · ');
}

/** Changelog generated from git history at build time, grouped by day. */
async function renderChangelog(): Promise<void> {
  const list = document.querySelector<HTMLOListElement>('#changelog-list')!;
  const empty = document.querySelector<HTMLParagraphElement>('#changelog-empty')!;
  const commits = await loadChangelog();
  list.replaceChildren();
  let lastDate = '';
  for (const commit of commits) {
    if (commit.date !== lastDate) {
      lastDate = commit.date;
      const day = document.createElement('li');
      day.className = 'changelog-day';
      day.textContent = commit.date;
      list.append(day);
    }
    const item = document.createElement('li');
    const hash = document.createElement('span');
    hash.className = 'changelog-hash';
    hash.textContent = commit.hash;
    const date = document.createElement('span');
    date.className = 'changelog-date';
    date.textContent = commit.date;
    const subject = document.createElement('span');
    subject.textContent = commit.subject;
    item.append(hash, date, subject);
    list.append(item);
  }
  empty.hidden = commits.length > 0;
}

const WHATS_NEW_KEY = 'tinymodel.whatsNewDismissed';
const ONBOARD_KEY = 'tinymodel.onboarded';

/** Dismissible callout on the playground for the newest entry. */
async function renderWhatsNew(): Promise<void> {
  const el = document.querySelector<HTMLDivElement>('#whats-new')!;
  const text = document.querySelector<HTMLSpanElement>('#whats-new-text')!;
  // Newcomers get the onboarding hint first; the update callout comes later.
  if (!localStorage.getItem(ONBOARD_KEY)) return;
  const commits = await loadChangelog();
  if (commits.length === 0) return;
  const latest = commits[0];
  if (localStorage.getItem(WHATS_NEW_KEY) === latest.hash) return;
  el.dataset.hash = latest.hash;
  text.textContent = `What's new: ${latest.subject}`;
  el.hidden = false;
}

/** One-time hint on the playground. */
if (isPlayground && !localStorage.getItem(ONBOARD_KEY)) {
  onboardingEl.hidden = false;
}

dismissOnboardingBtn.addEventListener('click', () => {
  localStorage.setItem(ONBOARD_KEY, '1');
  onboardingEl.hidden = true;
});

/* ---------- cookbook favorites ---------- */

const RECIPE_FAV_KEY = 'tinymodel.recipeFavorites';
const LAST_RECIPE_KEY = 'tinymodel.lastRecipe';
let cookbookFilter: 'all' | 'cached' = 'all';

function readRecipeFavorites(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECIPE_FAV_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

const recipeFavorites = new Set<string>(readRecipeFavorites());

interface ChangelogCommit {
  hash: string;
  date: string;
  subject: string;
}

let changelogPromise: Promise<ChangelogCommit[]> | null = null;

/** The build-time changelog, fetched once per page. */
function loadChangelog(): Promise<ChangelogCommit[]> {
  changelogPromise ??= fetch('/changelog.json')
    .then((response) => {
      if (!response.ok) throw new Error(String(response.status));
      return response.json() as Promise<ChangelogCommit[]>;
    })
    .catch(() => []);
  return changelogPromise;
}

/** Latest commit subject on the landing page, from the build-time changelog. */
async function renderLatestUpdate(): Promise<void> {
  const el = document.querySelector<HTMLParagraphElement>('#latest-update')!;
  const commits = await loadChangelog();
  if (commits.length === 0) return;
  el.replaceChildren(`Latest: ${commits[0].subject} `);
  const link = document.createElement('a');
  link.href = '/changelog';
  link.textContent = 'changelog →';
  el.append(link);
  el.hidden = false;
}

/* ---------- local cache readout ---------- */

const CACHED_HOSTS = ['huggingface.co', 'assets.tinymodel.stream'];
const CACHE_NAMES = ['tinymodel-v2', 'transformers-cache'];

interface CacheBreakdown {
  shell: number;
  runtime: number;
  weights: number;
}

const megabytes = (bytes: number): string => `${(bytes / 1048576).toFixed(1)} MB`;

async function cachedBreakdown(): Promise<CacheBreakdown> {
  const breakdown: CacheBreakdown = { shell: 0, runtime: 0, weights: 0 };
  if (!('caches' in window)) return breakdown;
  for (const name of CACHE_NAMES) {
    if (!(await caches.has(name))) continue;
    const cache = await caches.open(name);
    for (const key of await cache.keys()) {
      const response = await cache.match(key);
      if (!response) continue;
      const length = response.headers.get('content-length');
      const bytes = length ? Number(length) : (await response.blob()).size;
      const host = new URL(key.url).hostname;
      if (host === location.hostname) breakdown.shell += bytes;
      else if (host === 'assets.tinymodel.stream') breakdown.runtime += bytes;
      else if (host.endsWith('huggingface.co')) breakdown.weights += bytes;
    }
  }
  return breakdown;
}

async function updateCacheInfo(): Promise<void> {
  if (!('caches' in window)) {
    cacheInfoEl.textContent = 'Local cache: unavailable in this browser.';
    clearCacheBtn.hidden = true;
    return;
  }
  const { shell, runtime, weights } = await cachedBreakdown();
  const total = shell + runtime + weights;
  cacheInfoEl.textContent =
    total > 0 ? `Local cache: ${megabytes(total)} stored on this device` : 'Local cache: empty';
  cacheBreakdownEl.textContent =
    total > 0
      ? `shell ${megabytes(shell)} · runtime ${megabytes(runtime)} · weights ${megabytes(weights)}`
      : '';
  clearCacheBtn.disabled = total === 0;
}

/** Mark models already stored locally in the model dropdown. */
async function updateModelOptions(): Promise<void> {
  for (const model of MODELS) {
    const { runtime, weights } = await cachedModelState(model.id);
    const option = [...modelSelect.options].find((entry) => entry.value === model.id);
    if (!option) continue;
    const base = `${model.name} (${model.approxSize})`;
    option.textContent = weights ? `${base} · ${runtime ? 'cached' : 'weights cached'}` : base;
  }
}

/** Everything a bug report needs, except anything the user typed. */
async function diagnosticsText(): Promise<string> {
  const model = MODELS.find((entry) => entry.id === currentModel);
  const { shell, runtime, weights } = await cachedBreakdown();
  const samples = readBenchmarks()
    .filter((entry) => entry.model === currentModel)
    .sort((a, b) => b.at - a.at);
  const last = samples[0];
  const evals = readEvals().filter((entry) => entry.model === currentModel);
  return [
    'tinymodel.stream diagnostics',
    `url: ${location.href}`,
    `model: ${model?.name ?? currentModel} (${currentModel})`,
    `backend: preferred ${preferredDevice}, loaded ${loadedDevice ?? 'none'}`,
    `webgpu available: ${'gpu' in navigator}`,
    `cache: shell ${megabytes(shell)} · runtime ${megabytes(runtime)} · weights ${megabytes(weights)}`,
    `note: ${noteFor(currentModel) || 'none'}`,
    `rating: ${ratingFor(currentModel) ?? 'none'}`,
    last
      ? `last sample: ${last.tokPerSec.toFixed(1)} tok/s · ${last.tokens ?? '?'} tok · ${last.device.toUpperCase()} · ${last.kind ?? 'chat'} · ${new Date(last.at).toISOString()}`
      : 'last sample: none',
    `evals: ${evals.filter((entry) => entry.vote === 'up').length} up, ${evals.filter((entry) => entry.vote === 'down').length} down`,
    `user agent: ${navigator.userAgent}`,
  ].join('\n');
}

/** What is already stored for a given model: runtime and/or weights. */
async function cachedModelState(modelId: string): Promise<{ runtime: boolean; weights: boolean }> {
  let runtime = false;
  let weights = false;
  if ('caches' in window) {
    for (const name of CACHE_NAMES) {
      if (!(await caches.has(name))) continue;
      const cache = await caches.open(name);
      for (const key of await cache.keys()) {
        const host = new URL(key.url).hostname;
        if (host === 'assets.tinymodel.stream') runtime = true;
        if (host.endsWith('huggingface.co') && key.url.includes(modelId)) weights = true;
      }
    }
  }
  return { runtime, weights };
}

/** Small "cached" badge on catalog cards for models already stored locally. */
async function updateCatalogCache(): Promise<void> {
  for (const badge of document.querySelectorAll<HTMLElement>('.catalog-cache')) {
    const modelId = badge.dataset.model;
    if (!modelId) continue;
    const { runtime, weights } = await cachedModelState(modelId);
    if (!weights) continue;
    badge.hidden = false;
    badge.textContent = runtime ? 'cached' : 'weights cached';
  }
}

/** What is already stored for a given model: runtime, weights, both or none. */
async function updateDetailCache(modelId: string): Promise<void> {
  const hint = document.querySelector<HTMLElement>('#detail-cache')!;
  const model = MODELS.find((entry) => entry.id === modelId);
  if (!model) {
    hint.textContent = '';
    return;
  }
  const { runtime, weights } = await cachedModelState(modelId);
  const state = runtime && weights ? 'both' : weights ? 'weights' : runtime ? 'runtime' : 'none';
  hint.textContent = {
    both: 'Cached locally: runtime and weights - starts instantly.',
    weights: 'Weights cached · the runtime (~26 MB) downloads once.',
    runtime: `Runtime cached · first run downloads ${model.approxSize}.`,
    none: `Nothing cached yet · first run downloads the runtime (~26 MB) + ${model.approxSize}.`,
  }[state];
}

clearCacheBtn.addEventListener('click', () => {
  void (async () => {
    for (const name of CACHE_NAMES) {
      if (!(await caches.has(name))) continue;
      const cache = await caches.open(name);
      for (const key of await cache.keys()) {
        if (CACHED_HOSTS.includes(new URL(key.url).hostname)) await cache.delete(key);
      }
    }
    await updateCacheInfo();
    await updateModelOptions();
    clearCacheBtn.textContent = 'Cleared';
    window.setTimeout(() => {
      clearCacheBtn.textContent = 'Clear cached models';
    }, 1500);
  })();
});

clearAllBtn.addEventListener('click', () => {
  if (clearAllBtn.dataset.armed !== '1') {
    clearAllBtn.dataset.armed = '1';
    clearAllBtn.textContent = 'Confirm clear all?';
    window.setTimeout(() => {
      if (clearAllBtn.dataset.armed === '1') {
        clearAllBtn.dataset.armed = '0';
        clearAllBtn.textContent = 'Clear all local data';
      }
    }, 4000);
    return;
  }
  clearAllBtn.dataset.armed = '0';
  clearAllBtn.textContent = 'Cleared - reloading…';
  void (async () => {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('tinymodel.')) localStorage.removeItem(key);
    }
    for (const name of CACHE_NAMES) {
      if (await caches.has(name)) await caches.delete(name);
    }
    location.reload();
  })();
});

copyDiagBtn.addEventListener('click', () => {
  void (async () => {
    try {
      await navigator.clipboard.writeText(await diagnosticsText());
      copyDiagBtn.textContent = 'Copied';
    } catch {
      copyDiagBtn.textContent = 'Copy failed';
    }
    window.setTimeout(() => {
      copyDiagBtn.textContent = 'Copy diagnostics';
    }, 1500);
  })();
});

downloadDiagBtn.addEventListener('click', () => {
  void (async () => {
    const blob = new Blob([await diagnosticsText()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tinymodel-diagnostics-${new Date().toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  })();
});

document.querySelector<HTMLButtonElement>('#dismiss-whats-new')!.addEventListener('click', () => {
  const el = document.querySelector<HTMLDivElement>('#whats-new')!;
  localStorage.setItem(WHATS_NEW_KEY, el.dataset.hash ?? '');
  el.hidden = true;
});

detailBenchCopy.addEventListener('click', () => {
  void (async () => {
    try {
      await navigator.clipboard.writeText(lastBenchSummary);
      detailBenchCopy.textContent = 'Copied';
    } catch {
      detailBenchCopy.textContent = 'Copy failed';
    }
    window.setTimeout(() => {
      detailBenchCopy.textContent = 'Copy result';
    }, 1500);
  })();
});

/* ---------- benchmark run ---------- */

function runBenchmarkStep(): void {
  if (!benchmark || !worker) return;
  worker.postMessage({
    type: 'generate',
    messages: [{ role: 'user', content: BENCH_PROMPTS[benchmark.index] }],
    maxNewTokens: BENCH_MAX_NEW_TOKENS,
    deterministic: true,
  });
}

function finishBenchmark(): void {
  if (!benchmark) return;
  const tokPerSec = benchmark.tokens / (benchmark.ms / 1000);
  const seconds = benchmark.ms / 1000;
  const modelId = loadedModel ?? currentModel;
  const device = loadedDevice ?? preferredDevice;
  recordBenchmark(modelId, tokPerSec, benchmark.tokens, device, 'benchmark');
  const modelName = MODELS.find((entry) => entry.id === modelId)?.name ?? modelId;
  lastBenchSummary = `tinymodel.stream benchmark · ${modelName} · ${device.toUpperCase()} · ${tokPerSec.toFixed(1)} tok/s · ${benchmark.tokens} tokens · https://tinymodel.stream/models/${modelId}`;
  benchResult.hidden = false;
  benchResultText.textContent = lastBenchSummary;
  copyBenchBtn.textContent = 'Copy result';
  benchmark = null;
  busy = false;
  setComposerEnabled(true);
  benchmarkBtn.disabled = false;
  statsEl.textContent = `Benchmark: ${tokPerSec.toFixed(1)} tok/s · ${seconds.toFixed(1)}s · saved on this device`;
  updateBench();
  if (modelDetailId !== null && modelDetailId === modelId) {
    renderHistory(modelDetailId);
    renderSparkline(document.querySelector<HTMLDivElement>('#history-spark')!, modelDetailId);
    void updateDetailCache(modelDetailId);
    detailBenchResult.hidden = false;
    detailBenchText.textContent = lastBenchSummary;
    detailBenchCopy.textContent = 'Copy result';
  }
}

function startBenchmark(): void {
  if (!ready || busy || benchmark) return;
  benchmark = { index: 0, tokens: 0, ms: 0 };
  busy = true;
  setComposerEnabled(false);
  benchmarkBtn.disabled = true;
  clearBtn.disabled = true;
  statsEl.textContent = 'Benchmark: running a fixed prompt set…';
  runBenchmarkStep();
}

function renderHistory(modelId: string): void {
  const list = document.querySelector<HTMLUListElement>('#history-list')!;
  const empty = document.querySelector<HTMLParagraphElement>('#history-empty')!;
  const entries = readBenchmarks()
    .filter((entry) => entry.model === modelId)
    .sort((a, b) => b.at - a.at)
    .slice(0, 10);
  list.replaceChildren();
  empty.hidden = entries.length > 0;
  clearHistoryBtn.disabled = entries.length === 0;
  for (const entry of entries) {
    const item = document.createElement('li');
    const speed = document.createElement('span');
    speed.className = 'history-speed';
    speed.textContent = `${entry.tokPerSec.toFixed(1)} tok/s`;
    const meta = document.createElement('span');
    meta.className = 'history-meta';
    meta.textContent = `${entry.kind ?? 'chat'} · ${entry.device.toUpperCase()} · ${entry.tokens ?? '?'} tok · ${new Date(entry.at).toLocaleDateString()}`;
    item.append(speed, meta);
    list.append(item);
  }
}

function renderSparkline(target: HTMLElement, modelId: string): void {  const entries = readBenchmarks()
    .filter((entry) => entry.model === modelId)
    .sort((a, b) => a.at - b.at)
    .slice(-10);
  target.replaceChildren();
  target.hidden = entries.length < 2;
  if (entries.length < 2) return;

  const width = 100;
  const height = 30;
  const speeds = entries.map((entry) => entry.tokPerSec);
  const min = Math.min(...speeds);
  const max = Math.max(...speeds);
  const span = max - min || 1;
  const points = entries
    .map((entry, index) => {
      const x = (index / (entries.length - 1)) * width;
      const y = height - ((entry.tokPerSec - min) / span) * (height - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Tokens per second across your last ${entries.length} runs: ${speeds.map((s) => s.toFixed(1)).join(', ')}`);
  const line = document.createElementNS(ns, 'polyline');
  line.setAttribute('points', points);
  svg.append(line);

  const label = document.createElement('span');
  label.className = 'sparkline-label';
  label.textContent = `${min.toFixed(1)}–${max.toFixed(1)} tok/s · last ${entries.length} runs`;

  target.append(svg, label);
}

/** Recent thumbs up/down for a model, with the prompt that produced them. */
function renderEvals(modelId: string): void {  const list = document.querySelector<HTMLUListElement>('#eval-list')!;
  const entries = readEvals()
    .filter((entry) => entry.model === modelId && (evalFilter === 'all' || entry.vote === evalFilter))
    .sort((a, b) => b.at - a.at)
    .slice(0, 5);
  list.replaceChildren();
  for (const entry of entries) {
    const item = document.createElement('li');
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = `${entry.vote === 'up' ? '👍' : '👎'} ${entry.prompt.replace(/\s+/g, ' ').slice(0, 60)} · ${relativeTime(entry.at)}`;
    const reply = document.createElement('p');
    reply.className = 'eval-reply';
    reply.textContent = entry.reply;
    details.append(summary, reply);
    item.append(details);
    list.append(item);
  }
}

function samplesFor(modelId: string): BenchmarkEntry[] {
  return readBenchmarks()
    .filter((entry) => entry.model === modelId)
    .sort((a, b) => b.at - a.at)
    .slice(0, 5);
}

function sampleLabel(entry: BenchmarkEntry | undefined): string {
  if (!entry) return 'no samples';
  return `${entry.tokPerSec.toFixed(1)} tok/s · ${entry.kind ?? 'chat'} · ${entry.device.toUpperCase()} · ${relativeTime(entry.at)}`;
}

/** Side-by-side benchmark samples for this model and another one. */
function renderCompareRuns(): void {
  if (modelDetailId === null) return;
  if (compareModelSelect.options.length === 0) {
    for (const model of MODELS) {
      if (model.id === modelDetailId) continue;
      const option = document.createElement('option');
      option.value = model.id;
      option.textContent = model.name;
      compareModelSelect.append(option);
    }
  }
  const other = compareModelSelect.value || compareModelSelect.options[0]?.value;
  const expanded = compareToggleBtn.getAttribute('aria-expanded') === 'true';
  compareModelSelect.hidden = !expanded;
  compareRunsWrap.hidden = !expanded;
  if (!expanded || !other) return;

  compareNameA.textContent = MODELS.find((model) => model.id === modelDetailId)?.name ?? modelDetailId;
  compareNameB.textContent = MODELS.find((model) => model.id === other)?.name ?? other;
  const a = samplesFor(modelDetailId);
  const b = samplesFor(other);
  compareRunsBody.replaceChildren();
  for (let index = 0; index < Math.max(a.length, b.length, 1); index += 1) {
    const row = document.createElement('tr');
    const number = document.createElement('td');
    number.textContent = String(index + 1);
    const cellA = document.createElement('td');
    cellA.textContent = sampleLabel(a[index]);
    const cellB = document.createElement('td');
    cellB.textContent = sampleLabel(b[index]);
    const cellDelta = document.createElement('td');
    if (a[index] && b[index]) {
      const diff = a[index].tokPerSec - b[index].tokPerSec;
      cellDelta.textContent = `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} tok/s`;
    } else {
      cellDelta.textContent = '-';
    }
    row.append(number, cellA, cellB, cellDelta);
    compareRunsBody.append(row);
  }

  const bestOf = (list: BenchmarkEntry[]): number | null =>
    list.length > 0 ? Math.max(...list.map((entry) => entry.tokPerSec)) : null;
  const bestA = bestOf(a);
  const bestB = bestOf(b);
  const deltaEl = document.querySelector<HTMLParagraphElement>('#compare-delta')!;
  if (bestA !== null && bestB !== null) {
    const diff = bestA - bestB;
    deltaEl.hidden = false;
    deltaEl.textContent = `Best: ${bestA.toFixed(1)} vs ${bestB.toFixed(1)} tok/s (${diff >= 0 ? '+' : ''}${diff.toFixed(1)} vs ${compareNameB.textContent})`;
  } else {
    deltaEl.hidden = true;
    deltaEl.textContent = '';
  }
}

/* ---------- model detail page ---------- */

function renderModelDetail(id: string): void {
  const detailName = document.querySelector<HTMLElement>('#detail-name')!;
  const detailMeta = document.querySelector<HTMLElement>('#detail-meta')!;
  const detailNote = document.querySelector<HTMLElement>('#detail-note')!;
  const detailSpecs = document.querySelector<HTMLElement>('#detail-specs')!;
  const detailRun = document.querySelector<HTMLAnchorElement>('#detail-run')!;
  const model = MODELS.find((entry) => entry.id === id);

  if (!model) {
    currentExamples = [];
    detailName.textContent = 'Model not found';
    detailMeta.textContent = '';
    detailNote.textContent = 'That model is not in the catalog.';
    detailSpecs.hidden = true;
    detailRun.hidden = true;
    setPageMeta('Model not found · tinymodel.stream', 'That model is not in the catalog.');
    return;
  }

  detailName.textContent = model.name;
  detailMeta.textContent = `${model.params} params · ${model.approxSize} · ${model.license}`;
  detailNote.textContent = model.note;
  document.querySelector<HTMLElement>('#detail-good')!.textContent = model.goodAt;
  document.querySelector<HTMLElement>('#detail-bad')!.textContent = model.notFor;
  document.querySelector<HTMLElement>('#detail-size')!.textContent = model.approxSize;
  document.querySelector<HTMLElement>('#detail-params')!.textContent = model.params;
  document.querySelector<HTMLElement>('#detail-license')!.textContent = model.license;
  document.querySelector<HTMLElement>('#detail-bench')!.textContent = benchText(model.id);
  detailRun.href = withTheme(`/playground?model=${encodeURIComponent(model.id)}`);
  renderHistory(model.id);
  renderEvals(model.id);
  renderCompareRuns();
  renderSparkline(document.querySelector<HTMLDivElement>('#history-spark')!, model.id);
  const historyNote = document.querySelector<HTMLElement>('#history-note')!;
  const note = noteFor(model.id);
  const rating = ratingFor(model.id);
  const noteParts: string[] = [];
  if (note) noteParts.push(`Note: ${note}`);
  if (rating) noteParts.push(`Rating: ${rating === 'up' ? '👍' : '👎'}`);
  historyNote.hidden = noteParts.length === 0;
  historyNote.textContent = noteParts.join(' · ');
  detailNoteInput.value = note;
  void updateDetailCache(model.id);

  const detailPrompts = document.querySelector<HTMLElement>('#detail-prompts')!;
  detailPrompts.replaceChildren();
  currentExamples = model.examples;
  for (const example of model.examples) {
    const link = document.createElement('a');
    link.className = 'suggestion';
    link.href = withTheme(
      `/playground?model=${encodeURIComponent(model.id)}&prompt=${encodeURIComponent(example)}`,
    );
    link.textContent = example;
    detailPrompts.append(link);
  }

  setPageMeta(
    `${model.name} · tinymodel.stream`,
    `${model.name}: ${model.params} parameters, ${model.approxSize} download. ${model.note} Runs entirely in your browser.`,
  );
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
  if (benchmarkRequested) {
    statusEl.textContent = 'Benchmark requested - load a model and it starts automatically.';
  }
  deviceBadge.textContent = preferredDevice === 'webgpu' ? 'WebGPU' : 'WASM (CPU)';
  progressWrap.hidden = true;
  progressBar.style.width = '0%';
  setComposerEnabled(false);
  benchmarkBtn.disabled = true;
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
  benchResult.hidden = true;
  lastBenchSummary = '';
  statsEl.textContent = 'First answer is slower: the browser compiles the model on load.';
}

function startWorker(): void {
  worker?.terminate();
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  ready = false;
  busy = false;
  loadedModel = null;
  loadedDevice = null;
  benchmark = null;
  retryRow.hidden = true;
  loadGate.hidden = true;
  clearChat();
  setComposerEnabled(false);
  benchmarkBtn.disabled = true;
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
      progressWrap.setAttribute('aria-valuenow', percent.toFixed(0));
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
      loadedDevice = message.device;
      progressWrap.hidden = true;
      deviceBadge.textContent = message.device === 'webgpu' ? 'WebGPU' : 'WASM (CPU)';
      statusEl.textContent = `Ready in ${(message.loadMs / 1000).toFixed(1)}s · runs entirely on your device.`;
      setComposerEnabled(true);
      benchmarkBtn.disabled = false;
      void updateCacheInfo();
      void updateModelOptions();
      if (benchmarkRequested) {
        benchmarkRequested = false;
        startBenchmark();
      }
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
      if (benchmark) {
        benchmark.tokens += message.tokens;
        benchmark.ms += message.ms;
        benchmark.index += 1;
        if (benchmark.index < BENCH_PROMPTS.length) {
          const sofar = benchmark.tokens / (benchmark.ms / 1000);
          statsEl.textContent = `Benchmark ${benchmark.index}/${BENCH_PROMPTS.length} · ${sofar.toFixed(1)} tok/s so far`;
          runBenchmarkStep();
        } else {
          finishBenchmark();
        }
        break;
      }
      busy = false;
      chatEl.setAttribute('aria-busy', 'false');
      setComposerEnabled(true);
      if (assistantEl) {
        assistantEl.classList.remove('streaming');
        const row = assistantEl.parentElement;
        if (row && assistantText) {
          addCopyButton(row, assistantText);
          addEvaluation(
            row,
            [...messages].reverse().find((entry) => entry.role === 'user')?.content ?? '',
            assistantText,
          );
        }
      }
      if (assistantText) messages.push({ role: 'assistant', content: assistantText });
      clearBtn.disabled = messages.length === 0;
      recordBenchmark(loadedModel ?? currentModel, message.tokensPerSec, message.tokens, loadedDevice ?? preferredDevice);
      updateBench();
      void updateCacheInfo();
      statsEl.textContent = `${message.tokens} tokens · ${message.tokensPerSec.toFixed(1)} tok/s · ${(message.ms / 1000).toFixed(1)}s`;
      sessionTurns += 1;
      sessionTokens += message.tokens;
      updateUsage();
      assistantEl = null;
      assistantText = '';
      promptEl.focus();
      break;
    case 'error':
      if (benchmark) {
        benchmark = null;
        benchmarkBtn.disabled = false;
      }
      busy = false;
      chatEl.setAttribute('aria-busy', 'false');
      if (ready) setComposerEnabled(true);
      else retryRow.hidden = false;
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

/** Thumbs up/down for one specific answer, stored with its prompt. */
function addEvaluation(row: Element, prompt: string, reply: string): void {
  const wrap = document.createElement('div');
  wrap.className = 'eval-row';
  const label = document.createElement('span');
  label.className = 'mono-label';
  label.textContent = 'Evaluate';

  const makeVote = (vote: 'up' | 'down', glyph: string, name: string) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'text-btn';
    button.textContent = glyph;
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      const entries = readEvals();
      entries.push({ model: loadedModel ?? currentModel, prompt, reply, vote, at: Date.now() });
      localStorage.setItem(EVALS_KEY, JSON.stringify(entries.slice(-20)));
      up.setAttribute('aria-pressed', String(vote === 'up'));
      down.setAttribute('aria-pressed', String(vote === 'down'));
      status.textContent = 'Saved on this device';
    });
    return button;
  };

  const status = document.createElement('span');
  status.className = 'eval-status';
  const up = makeVote('up', '👍', 'Good reply');
  const down = makeVote('down', '👎', 'Bad reply');
  wrap.append(label, up, down, status);
  row.append(wrap);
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

/** Replace the first angle-bracket placeholder with a plausible example. */
const EXAMPLE_TEXT: Record<string, string> = {
  text: 'The city council approved the new budget on Tuesday. The plan adds two bus lines and restores library funding. Construction starts in spring and takes about a year.',
  message: 'send me the report right now',
  review: 'The battery lasts forever and the screen is gorgeous.',
  sentence: 'The model runs entirely in your browser.',
};

function exampleFor(name: string): string {
  return EXAMPLE_TEXT[name] ?? `An example ${name}. Replace it with your own.`;
}

function updateExampleHelper(): void {
  const list = [...promptEl.value.matchAll(/<([a-z][a-z ]*)>/g)].map((match) => match[0]);
  const hasText = promptEl.value.trim().length > 0;
  exampleRow.hidden = !hasText;
  insertExampleBtn.hidden = list.length === 0;
  resetPromptBtn.hidden = !hasText;
  copyPromptLinkBtn.hidden = !hasText;
  if (list.length > 0) {
    insertExampleBtn.textContent = `Insert example: ${list[0]}${list.length > 1 ? ` (1 of ${list.length})` : ''}`;
  }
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
  chatEl.setAttribute('aria-busy', 'true');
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

promptEl.addEventListener('input', () => {
  autoGrow();
  updateExampleHelper();
});

insertExampleBtn.addEventListener('click', () => {
  const match = promptEl.value.match(/<([a-z][a-z ]*)>/);
  if (!match) return;
  promptEl.value = promptEl.value.replace(match[0], exampleFor(match[1]));
  autoGrow();
  updateExampleHelper();
  promptEl.focus();
});

resetPromptBtn.addEventListener('click', () => {
  promptEl.value = '';
  autoGrow();
  updateExampleHelper();
  promptEl.focus();
});

copyPromptLinkBtn.addEventListener('click', () => {
  void (async () => {
    const url = new URL('/playground', location.origin);
    url.searchParams.set('prompt', promptEl.value);
    if (currentModel !== DEFAULT_MODEL) url.searchParams.set('model', currentModel);
    try {
      await navigator.clipboard.writeText(url.toString());
      copyPromptLinkBtn.textContent = 'Copied';
    } catch {
      copyPromptLinkBtn.textContent = 'Copy failed';
    }
    window.setTimeout(() => {
      copyPromptLinkBtn.textContent = 'Copy link';
    }, 1500);
  })();
});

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

benchmarkBtn.addEventListener('click', startBenchmark);

clearHistoryBtn.addEventListener('click', () => {
  if (modelDetailId === null) return;
  const remaining = readBenchmarks().filter((entry) => entry.model !== modelDetailId);
  localStorage.setItem(BENCH_KEY, JSON.stringify(remaining));
  renderModelDetail(modelDetailId);
  updateBench();
});

const evalFilterButtons = { all: '#eval-all', up: '#eval-up', down: '#eval-down' } as const;
for (const filter of ['all', 'up', 'down'] as const) {
  document
    .querySelector<HTMLButtonElement>(evalFilterButtons[filter])!
    .addEventListener('click', () => {
      evalFilter = filter;
      for (const key of ['all', 'up', 'down'] as const) {
        document
          .querySelector<HTMLButtonElement>(evalFilterButtons[key])!
          .setAttribute('aria-pressed', String(key === filter));
      }
      if (modelDetailId !== null) renderEvals(modelDetailId);
    });
}

compareToggleBtn.addEventListener('click', () => {
  const expanded = compareToggleBtn.getAttribute('aria-expanded') === 'true';
  compareToggleBtn.setAttribute('aria-expanded', String(!expanded));
  renderCompareRuns();
});

compareModelSelect.addEventListener('change', renderCompareRuns);

copyPromptsBtn.addEventListener('click', () => {
  void (async () => {
    try {
      await navigator.clipboard.writeText(currentExamples.join('\n'));
      copyPromptsBtn.textContent = 'Copied';
    } catch {
      copyPromptsBtn.textContent = 'Copy failed';
    }
    window.setTimeout(() => {
      copyPromptsBtn.textContent = 'Copy all';
    }, 1500);
  })();
});

copyBenchBtn.addEventListener('click', () => {
  void (async () => {
    try {
      await navigator.clipboard.writeText(lastBenchSummary);
      copyBenchBtn.textContent = 'Copied';
    } catch {
      copyBenchBtn.textContent = 'Copy failed';
    }
    window.setTimeout(() => {
      copyBenchBtn.textContent = 'Copy result';
    }, 1500);
  })();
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
    loadedDevice = null;
    showGate();
  }
});

loadBtn.addEventListener('click', () => {
  loadGate.hidden = true;
  startWorker();
});

retryBtn.addEventListener('click', () => {
  startWorker();
});

// Run the benchmark from a model page without leaving it: reveal the
// playground below the details, then let the consent gate come first.
document.querySelector<HTMLButtonElement>('#detail-bench-inline')!.addEventListener('click', () => {
  if (modelDetailId === null) return;
  currentModel = modelDetailId;
  modelSelect.value = currentModel;
  benchmarkRequested = true;
  playgroundEl.hidden = false;
  updateMeta();
  void pickDevice().then((device) => {
    preferredDevice = device;
    showGate();
    playgroundEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

saveNoteBtn.addEventListener('click', saveNote);

rateUpBtn.addEventListener('click', () => toggleRating('up'));
rateDownBtn.addEventListener('click', () => toggleRating('down'));

sortModelsBtn.addEventListener('click', () => {
  catalogSort = catalogSort === 'size' ? 'params' : 'size';
  sortModelsBtn.textContent = `Sort: ${catalogSort}`;
  renderCatalog();
  void updateCatalogCache();
});

filterRatedBtn.addEventListener('click', () => {
  catalogFilter = catalogFilter === 'all' ? 'rated' : 'all';
  filterRatedBtn.textContent = catalogFilter === 'all' ? 'All models' : 'Rated only';
  filterRatedBtn.setAttribute('aria-pressed', String(catalogFilter === 'rated'));
  renderCatalog();
  void updateCatalogCache();
});

document.querySelector<HTMLButtonElement>('#filter-cached')!.addEventListener('click', (event) => {
  const button = event.currentTarget as HTMLButtonElement;
  cookbookFilter = cookbookFilter === 'all' ? 'cached' : 'all';
  button.textContent = cookbookFilter === 'all' ? 'All recipes' : 'Cached models only';
  button.setAttribute('aria-pressed', String(cookbookFilter === 'cached'));
  void renderRecipes();
});

noteInputEl.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    saveNote();
  }
});

detailSaveNoteBtn.addEventListener('click', () => {  if (modelDetailId === null) return;
  persistNote(modelDetailId, detailNoteInput.value);
  flashSaved(detailSaveNoteBtn);
  renderModelDetail(modelDetailId);
});

detailResetNoteBtn.addEventListener('click', () => {
  if (modelDetailId === null) return;
  persistNote(modelDetailId, '');
  detailNoteInput.value = '';
  renderModelDetail(modelDetailId);
  detailResetNoteBtn.textContent = 'Cleared';
  window.setTimeout(() => {
    detailResetNoteBtn.textContent = 'Reset';
  }, 1500);
});

detailNoteInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    detailSaveNoteBtn.click();
  }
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

/* ---------- init ---------- */

// Online/offline indicator.
function updateOnlineState(): void {
  offlineBadge.hidden = navigator.onLine;
}

window.addEventListener('online', updateOnlineState);
window.addEventListener('offline', updateOnlineState);
updateOnlineState();

// Offline support: cache the shell and model files after first use.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((registration) => {
      const offerUpdate = (worker: ServiceWorker | null): void => {
        if (!worker) return;
        updateToast.hidden = false;
        updateReload.onclick = () => {
          worker.postMessage({ type: 'SKIP_WAITING' });
          window.location.reload();
        };
      };
      if (registration.waiting) offerUpdate(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker.controller) {
            offerUpdate(installing);
          }
        });
      });
    });
  });
}

// Routing runs last: everything above (storage keys, helpers) must be
// initialised before the first render.
applyRoute();
renderCatalog();
void updateCatalogCache();
renderActivity();
void renderRecipes();
void renderCatalogStats();
void renderLatestUpdate();
void renderWhatsNew();

if (isPlayground) {
  if (requestedPrompt) {
    promptEl.value = requestedPrompt;
    autoGrow();
    updateExampleHelper();
  }
  void pickDevice().then((device) => {
    preferredDevice = device;
    showGate();
  });
  void updateCacheInfo();
  void updateModelOptions();
}
