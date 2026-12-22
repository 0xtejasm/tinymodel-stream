import './style.css';
import { DEFAULT_MODEL, MODELS, modelPageDescription, modelPageTitle } from './models';
import { renderCookbook } from './cookbook';
import { renderAboutPage } from './about';
import { renderChangelogPage } from './changelog';
import { renderModelDetailPage } from './model-detail';
import { mountChat } from './chat';
import { mountHistoryRail } from './history-rail';
import { mountCacheRow } from './cache-row';
import {
  deleteConversation,
  readMessages,
  renameConversation,
  saveConversation,
  type StoredMessage,
} from './conversations';
import { mountActivity, mountCatalog, mountHeroBoard } from './landing';
import { mountInstall, mountPalette } from './palette';
import { mountShortcuts } from './shortcuts';
import { mountChatTop, mountModelTools } from './chat-controls';
import { mountModelCard, type ModelOption } from './model-card';
import { loadChangelog } from './changelog-data';
import { mountLatestUpdate } from './latest-update';
import { mountConsent } from './consent';
import { renderPrivacyPage } from './privacy';
import { renderTermsPage } from './terms';
import { renderTasksPage } from './task-pages';
import { TASK_INDEX_DESCRIPTION, TASK_INDEX_TITLE, taskBySlug } from './tasks';
import { PAGE_META } from './page-meta';
import { canStoreActivity, localCacheNames } from './consent-store';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

import type { BenchmarkEntry, Device, EvalEntry, RunStage, RunSummary } from './types';

const benchResult = document.querySelector<HTMLDivElement>('#bench-result')!;
const benchResultText = document.querySelector<HTMLSpanElement>('#bench-result-text')!;
const copyBenchBtn = document.querySelector<HTMLButtonElement>('#copy-bench')!;
const form = document.querySelector<HTMLFormElement>('#composer')!;
const promptEl = document.querySelector<HTMLTextAreaElement>('#prompt')!;
const sendBtn = document.querySelector<HTMLButtonElement>('#send')!;
const chatWrapEl = document.querySelector<HTMLDivElement>('.chat-wrap');
const modelSheetEl = document.querySelector<HTMLElement>('#model-sheet');
const modelScrimEl = document.querySelector<HTMLElement>('#model-scrim');
const openLocalBtn = document.querySelector<HTMLButtonElement>('#open-local');
const closeLocalBtn = document.querySelector<HTMLButtonElement>('#close-model-sheet');
const newChatBtn = document.querySelector<HTMLButtonElement>('#new-chat');
const historyToggle = document.querySelector<HTMLButtonElement>('#history-toggle');
const historyRailEl = document.querySelector<HTMLElement>('#history-rail');
const historyScrim = document.querySelector<HTMLElement>('#history-scrim');
const playgroundStage = document.querySelector<HTMLElement>('#playground-stage');
const mobileRail = window.matchMedia('(max-width: 900px)');

// The Local sheet is the model card, moved off the conversation so the page can
// be the conversation. It is a panel, not a modal: the composer stays usable.
function setSheet(open: boolean): void {
  if (!modelSheetEl) return;
  modelSheetEl.classList.toggle('is-open', open);
  modelSheetEl.setAttribute('aria-hidden', String(!open));
  openLocalBtn?.setAttribute('aria-expanded', String(open));
  document.querySelector('#model-pill')?.setAttribute('aria-expanded', String(open));
  if (modelScrimEl) modelScrimEl.hidden = !open;
}

function openSheet(): void {
  setSheet(true);
}
const statsEl = document.querySelector<HTMLDivElement>('#stats')!;
const themeBtn = document.querySelector<HTMLButtonElement>('#theme')!;
const shareBtn = document.querySelector<HTMLButtonElement>('#share')!;
const shareStatus = document.querySelector<HTMLSpanElement>('#share-status')!;
const updateToast = document.querySelector<HTMLDivElement>('#update-toast')!;
const updateReload = document.querySelector<HTMLButtonElement>('#update-reload')!;
const offlineBadge = document.querySelector<HTMLDivElement>('#offline-badge')!;
const onboardingEl = document.querySelector<HTMLDivElement>('#onboarding')!;
const dismissOnboardingBtn = document.querySelector<HTMLButtonElement>('#dismiss-onboarding')!;

// The landing page, playground and model pages share one document; the URL
// decides which one is shown. Unknown paths are served by the SPA fallback.
const routePath = location.pathname.replace(/\/+$/, '');
// `/chat` is the conversation. The old `/playground` link redirects there; the
// remaining top-level pages (`/`, `/pdf`, `/tasks/*`) keep their own routes.
if (routePath === '/playground') {
  location.replace(`/chat${location.search}${location.hash}`);
}
const isChat = routePath === '/chat';
const isAbout = routePath === '/about';
const isCookbook = routePath === '/cookbook';
const isChangelog = routePath === '/changelog';
const isPrivacy = routePath === '/privacy';
const isTerms = routePath === '/terms';
const isPdf = routePath === '/pdf';
const isTasksIndex = routePath === '/tasks';
const taskSlug = routePath.startsWith('/tasks/')
  ? decodeURIComponent(routePath.slice('/tasks/'.length))
  : null;
const task = taskSlug !== null ? taskBySlug(taskSlug) : undefined;
const isTasks = isTasksIndex || task !== undefined;
const modelDetailId = routePath.startsWith('/models/')
  ? decodeURIComponent(routePath.slice('/models/'.length))
  : null;
const isNotFound =
  !isChat &&
  !isAbout &&
  !isCookbook &&
  !isChangelog &&
  !isPrivacy &&
  !isTerms &&
  !isPdf &&
  !isTasks &&
  modelDetailId === null &&
  routePath !== '' &&
  routePath !== '/';

const heroEl = document.querySelector<HTMLElement>('.hero')!;
const whyEl = document.querySelector<HTMLElement>('.why')!;
const playgroundEl = document.querySelector<HTMLElement>('#playground')!;
const modelsEl = document.querySelector<HTMLElement>('#models')!;
const limitsEl = document.querySelector<HTMLElement>('#limits')!;
const detailEl = document.querySelector<HTMLElement>('#model-detail')!;
const aboutEl = document.querySelector<HTMLElement>('#about-page')!;
const cookbookEl = document.querySelector<HTMLElement>('#cookbook-page')!;
const changelogEl = document.querySelector<HTMLElement>('#changelog-page')!;
const privacyEl = document.querySelector<HTMLElement>('#privacy-page')!;
const termsEl = document.querySelector<HTMLElement>('#terms-page')!;
const pdfEl = document.querySelector<HTMLElement>('#pdf-page')!;
const tasksEl = document.querySelector<HTMLElement>('#tasks-page')!;
const notFoundEl = document.querySelector<HTMLElement>('#not-found')!;
const benchEl = document.querySelector<HTMLParagraphElement>('#bench')!;
const benchSparkEl = document.querySelector<HTMLDivElement>('#bench-spark')!;
const exampleRow = document.querySelector<HTMLDivElement>('#example-row')!;
const insertExampleBtn = document.querySelector<HTMLButtonElement>('#insert-example')!;
const resetPromptBtn = document.querySelector<HTMLButtonElement>('#reset-prompt')!;
const copyPromptLinkBtn = document.querySelector<HTMLButtonElement>('#copy-prompt-link')!;

/* ---------- PDF drawer on /chat ---------- */

const pdfDrawerEl = document.querySelector<HTMLElement>('#pdf-drawer')!;
const pdfScrimEl = document.querySelector<HTMLElement>('#pdf-scrim')!;
const pdfRootEl = document.querySelector<HTMLElement>('#pdf-root')!;
const pdfFileEl = document.querySelector<HTMLInputElement>('#pdf-file')!;
const openPdfBtn = document.querySelector<HTMLButtonElement>('#open-pdf')!;
const railPdfBtn = document.querySelector<HTMLButtonElement>('#rail-pdf')!;
const closePdfBtn = document.querySelector<HTMLButtonElement>('#close-pdf')!;

let pdfHandle: { openFile: (file: File) => Promise<void> } | null = null;
let pdfLoader: Promise<{ openFile: (file: File) => Promise<void> }> | null = null;

function ensurePdf(): Promise<{ openFile: (file: File) => Promise<void> }> {
  if (!pdfLoader) {
    pdfLoader = import('./pdf').then((module) => {
      pdfHandle = module.renderPdfStudio(pdfRootEl, { compact: true });
      return pdfHandle;
    });
  }
  return pdfLoader;
}

async function showPdfDrawer(file?: File): Promise<void> {
  pdfDrawerEl.hidden = false;
  pdfScrimEl.hidden = false;
  document.body.classList.add('pdf-open');
  const handle = await ensurePdf();
  if (file) await handle.openFile(file);
  pdfDrawerEl.scrollTop = 0;
  railPdfBtn.setAttribute('aria-expanded', 'true');
  pdfDrawerEl.focus();
}

function hidePdfDrawer(): void {
  pdfDrawerEl.hidden = true;
  pdfScrimEl.hidden = true;
  document.body.classList.remove('pdf-open');
  railPdfBtn.setAttribute('aria-expanded', 'false');
  openPdfBtn.focus();
}

openPdfBtn.addEventListener('click', () => pdfFileEl.click());
railPdfBtn.addEventListener('click', () => void showPdfDrawer());
closePdfBtn.addEventListener('click', hidePdfDrawer);
pdfScrimEl.addEventListener('click', hidePdfDrawer);
pdfFileEl.addEventListener('change', () => {
  const file = pdfFileEl.files?.[0];
  pdfFileEl.value = '';
  if (file) void showPdfDrawer(file);
});
pdfDrawerEl.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') hidePdfDrawer();
});
for (const target of [playgroundEl, document.querySelector('.composer')]) {
  target?.addEventListener('dragover', (event) => {
    if ((event as DragEvent).dataTransfer?.types.includes('Files')) event.preventDefault();
  });
  target?.addEventListener('drop', (event) => {
    const file = (event as DragEvent).dataTransfer?.files?.[0];
    if (!file) return;
    event.preventDefault();
    void showPdfDrawer(file);
  });
}


const landingSections = [heroEl, modelsEl, whyEl, limitsEl];

function applyRoute(): void {
  updateCanonical();
  const showLanding =
    !isChat &&
    !isAbout &&
    !isCookbook &&
    !isChangelog &&
    !isPrivacy &&
  !isTerms &&
    !isPdf &&
    !isTasks &&
    !isNotFound &&
    modelDetailId === null;
  landingSections.forEach((el) => {
    el.hidden = !showLanding;
  });
  playgroundEl.hidden = !isChat;
  detailEl.hidden = modelDetailId === null;
  aboutEl.hidden = !isAbout;
  cookbookEl.hidden = !isCookbook;
  changelogEl.hidden = !isChangelog;
  privacyEl.hidden = !isPrivacy;
  termsEl.hidden = !isTerms;
  pdfEl.hidden = !isPdf;
  tasksEl.hidden = !isTasks;
  notFoundEl.hidden = !isNotFound;

  if (isChat) {
    setPageMeta(PAGE_META.chat.title, PAGE_META.chat.description);
  } else if (isAbout) {
    renderAboutPage(document.querySelector<HTMLElement>('#about-page')!);
    setPageMeta(PAGE_META.about.title, PAGE_META.about.description);
  } else if (isCookbook) {
    setPageMeta(PAGE_META.cookbook.title, PAGE_META.cookbook.description);
  } else if (isPdf) {
    setPageMeta(PAGE_META.pdf.title, PAGE_META.pdf.description);
    void import('./pdf').then((module) => module.renderPdfStudio(pdfEl));
  } else if (isTasks) {
    if (task) {
      setPageMeta(task.title, task.description);
    } else {
      setPageMeta(TASK_INDEX_TITLE, TASK_INDEX_DESCRIPTION);
    }
    renderTasksPage(tasksEl, task ? task.slug : null);
  } else if (isPrivacy) {
    renderPrivacyPage(privacyEl);
    setPageMeta(PAGE_META.privacy.title, PAGE_META.privacy.description);
  } else if (isTerms) {
    renderTermsPage(termsEl);
    setPageMeta(PAGE_META.terms.title, PAGE_META.terms.description);
  } else if (isChangelog) {
    setPageMeta(PAGE_META.changelog.title, PAGE_META.changelog.description);
    renderChangelogPage(document.querySelector<HTMLElement>('#changelog-page')!);
  } else if (isNotFound) {
    setPageMeta('Page not found · tinymodel.stream', 'That page does not exist.');
  } else if (modelDetailId !== null) {
    const model = MODELS.find((entry) => entry.id === modelDetailId);
    setPageMeta(modelPageTitle(model), modelPageDescription(model));
    renderModelDetailPage(document.querySelector<HTMLElement>('#model-detail')!, modelDetailId, {
      readBenchmarks,
      readEvals,
      noteFor,
      persistNote,
      ratingFor,
      scoreFor,
      cachedModelState,
      relativeTime,
      lastBenchSummary: () => lastBenchSummary,
      requestBenchmark: (modelId) => {
        location.href = `/chat?model=${encodeURIComponent(modelId)}&benchmark=1`;
      },
    });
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

const ICON_SUN =
  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const ICON_MOON =
  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>';
const ICON_LINK =
  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1L10.6 5"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.4-1.4"/></svg>';
const ICON_CHECK =
  '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg>';

function applyTheme(theme: 'light' | 'dark' | null): void {
  const resolved = theme ?? (lightMedia.matches ? 'light' : 'dark');
  document.documentElement.dataset.theme = resolved;
  themeBtn.innerHTML = resolved === 'dark' ? ICON_SUN : ICON_MOON;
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


function shareUrl(): string {
  const url = new URL(location.href);
  url.searchParams.set('theme', document.documentElement.dataset.theme ?? 'dark');
  return url.toString();
}

shareBtn.addEventListener('click', () => {
  void (async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      shareBtn.innerHTML = ICON_CHECK;
      shareStatus.textContent = 'Link copied';
    } catch {
      shareStatus.textContent = 'Copy failed';
    }
    window.setTimeout(() => {
      shareBtn.innerHTML = ICON_LINK;
    }, 1500);
  })();
});


let preferredDevice: Device = 'wasm';
let worker: Worker | null = null;
let ready = false;
let busy = false;
let chatStreaming = false;
let stopRequested = false;
// A stop on CPU terminates the worker; the next load should not re-announce itself.
let quietReload = false;
// WebGPU gets a short grace period to honour the stop message before the same
// terminate-and-reload fallback is used.
let stopWatchdog: number | null = null;
let loadedModel: string | null = null;
let loadedDevice: Device | null = null;
let messages: ChatMessage[] = [];
let assistantText = '';
let currentModel = localStorage.getItem('tinymodel.model') ?? DEFAULT_MODEL;
// Which stored conversation this transcript belongs to, if any. A new chat
// starts null; the id is created when the first answer is finished.
let currentConversationId: string | null = null;

// Tiny models have small context windows; send only the last few turns.
const MAX_CONTEXT_MESSAGES = 10;

// A single huge paste would overflow a tiny model's context.
const MAX_PROMPT_CHARS = 12000;

// Fixed prompt set for the benchmark: same prompts on every device keeps
// tok/s numbers comparable. Greedy decoding, fixed output length.
interface BenchTask {
  prompt: string;
  check: (text: string, tokens: number) => number;
}

/** Grounded check: did an extraction prompt produce valid JSON with the fields? */
function jsonCheck(text: string): number {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return 15;
  try {
    const value = JSON.parse(match[0]) as Record<string, unknown>;
    let score = 40;
    if (/ada/i.test(String(value.name ?? ''))) score += 20;
    if (String(value.year ?? value.date ?? '').includes('1833')) score += 20;
    score += 20;
    return Math.min(100, score);
  } catch {
    return 20;
  }
}

/** Grounded check: how much of the source's key content did the summary keep? */
function overlapCheck(text: string, tokens: number, keywords: string[]): number {
  const lower = text.toLowerCase();
  const hits = keywords.filter((word) => lower.includes(word)).length;
  const coverage = Math.round((hits / keywords.length) * 60);
  return Math.min(100, coverage + (tokens >= 8 ? 40 : Math.round((tokens / 8) * 40)));
}

const BENCH_PROMPTS: BenchTask[] = [
  {
    prompt:
      'Extract the name and year as JSON. Example: "Grace Hopper led the project in 1952." -> {"name":"Grace Hopper","year":1952}. Now: "Ada Lovelace worked with Charles Babbage in 1833." Respond with JSON only.',
    check: jsonCheck,
  },
  {
    prompt: 'Summarize in one sentence: "The city council approved the budget on Tuesday. It adds two bus lines and restores library funding. Construction starts in spring."',
    check: (text, tokens) =>
      overlapCheck(text, tokens, ['council', 'budget', 'bus', 'library', 'construction', 'spring']),
  },
  {
    prompt: 'Rewrite politely: "send me the report now".',
    check: scoreAnswer,
  },
];
const BENCH_MAX_NEW_TOKENS = 32;

let benchmark: {
  index: number;
  tokens: number;
  ms: number;
  text: string;
  details: { prompt: string; score: number }[];
} | null = null;
let lastBenchSummary = '';
let sessionTurns = 0;
let sessionTokens = 0;

if (!MODELS.some((model) => model.id === currentModel)) currentModel = DEFAULT_MODEL;

// /chat?model=<id> preselects a model from the catalog.
const requestedModel = new URLSearchParams(location.search).get('model');
if (requestedModel && MODELS.some((model) => model.id === requestedModel)) {
  currentModel = requestedModel;
}

// /chat?prompt=<text> pre-fills the composer (never auto-sends).
const requestedPrompt = new URLSearchParams(location.search).get('prompt');

// /chat?benchmark=1 starts the benchmark once the model is loaded
// (the download consent gate still comes first).
let benchmarkRequested = new URLSearchParams(location.search).get('benchmark') === '1';


function modelInfo() {
  return MODELS.find((entry) => entry.id === currentModel);
}

function updateMeta(): void {
  const model = modelInfo();
  modelCard.setMeta(
    model ? `${model.params} params · ${model.approxSize} · ${model.license} · ${model.note}` : '',
  );
  chatTop.setModel(model ? `${model.name} · ${model.approxSize}` : '-');
  modelTools.setNote(noteFor(currentModel));
  modelTools.setRating(ratingFor(currentModel));
  updateBench();
}

/* ---------- benchmarks (kept on this device only) ---------- */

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

const SCORES_KEY = 'tinymodel.scores';

interface ScoreEntry {
  score: number;
  tokPerSec: number;
  at: number;
  device: string;
  prompts: { prompt: string; score: number }[];
}

function readScores(): Record<string, ScoreEntry> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SCORES_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, ScoreEntry>) : {};
  } catch {
    return {};
  }
}

function recordScore(
  modelId: string,
  score: number,
  tokPerSec: number,
  device: string,
  prompts: { prompt: string; score: number }[],
): void {
  if (!canStoreActivity()) return;
  const scores = readScores();
  scores[modelId] = { score, tokPerSec, at: Date.now(), device, prompts };
  localStorage.setItem(SCORES_KEY, JSON.stringify(scores));
}

function scoreFor(modelId: string): ScoreEntry | null {
  return readScores()[modelId] ?? null;
}

/** Deterministic 0-100 heuristic for an answer to a fixed benchmark prompt. */
function scoreAnswer(text: string, tokens: number): number {
  const trimmed = text.trim();
  if (trimmed === '' || tokens === 0) return 0;
  let score = 0;
  score += tokens >= 8 ? 40 : Math.round((tokens / 8) * 40);
  if (/[.!?]$/.test(trimmed)) score += 30;
  const words = trimmed.toLowerCase().split(/\s+/);
  const seen = new Map<string, number>();
  let worstRepeat = 0;
  for (let index = 0; index + 3 < words.length; index += 1) {
    const gram = words.slice(index, index + 4).join(' ');
    const count = (seen.get(gram) ?? 0) + 1;
    seen.set(gram, count);
    worstRepeat = Math.max(worstRepeat, count);
  }
  if (worstRepeat <= 1) score += 30;
  else if (worstRepeat === 2) score += 15;
  return score;
}

function recordBenchmark(
  modelId: string,
  tokPerSec: number,
  tokens: number,
  device: Device,
  kind: 'chat' | 'benchmark' = 'chat',
): void {
  if (!Number.isFinite(tokPerSec) || tokPerSec <= 0) return;
  if (!canStoreActivity()) return;
  const entries = readBenchmarks();
  entries.push({ model: modelId, tokPerSec, tokens, device, kind, at: Date.now() });
  localStorage.setItem(BENCH_KEY, JSON.stringify(entries.slice(-20)));
}

function benchText(modelId: string): string {
  const entries = readBenchmarks().filter((entry) => entry.model === modelId);
  if (entries.length === 0) return 'not measured yet - run a prompt in the chat';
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
  if (!canStoreActivity()) return;
  const notes = readNotes();
  const trimmed = value.trim();
  if (trimmed) notes[modelId] = trimmed;
  else delete notes[modelId];
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
}


function updateUsage(): void {
  chatTop.setUsage(`session: ${sessionTurns} turns · ${sessionTokens} tok`);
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


function toggleRating(vote: 'up' | 'down'): void {
  if (!canStoreActivity()) return;
  const ratings = readRatings();
  if (ratings[currentModel] === vote) delete ratings[currentModel];
  else ratings[currentModel] = vote;
  localStorage.setItem(RATINGS_KEY, JSON.stringify(ratings));
  modelTools.setRating(ratingFor(currentModel));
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


/** Compact summary of what this device already knows. */


const WHATS_NEW_KEY = 'tinymodel.whatsNewDismissed';
const ONBOARD_KEY = 'tinymodel.onboarded';

/** Dismissible callout on the chat for the newest entry. */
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

/** One-time hint on the chat. */
if (isChat && !localStorage.getItem(ONBOARD_KEY)) {
  onboardingEl.hidden = false;
}

dismissOnboardingBtn.addEventListener('click', () => {
  localStorage.setItem(ONBOARD_KEY, '1');
  onboardingEl.hidden = true;
});


/* ---------- local cache readout ---------- */

interface CacheBreakdown {
  shell: number;
  runtime: number;
  weights: number;
}

const megabytes = (bytes: number): string => `${(bytes / 1048576).toFixed(1)} MB`;

async function cachedBreakdown(): Promise<CacheBreakdown> {
  const breakdown: CacheBreakdown = { shell: 0, runtime: 0, weights: 0 };
  if (!('caches' in window)) return breakdown;
  for (const name of await localCacheNames()) {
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


/** Mark models already stored locally in the model dropdown. */
async function updateModelOptions(): Promise<void> {
  const options: ModelOption[] = [];
  for (const model of MODELS) {
    const { runtime, weights } = await cachedModelState(model.id);
    const base = `${model.name} (${model.approxSize})`;
    options.push({
      id: model.id,
      text: weights ? `${base} · ${runtime ? 'cached' : 'weights cached'}` : base,
    });
  }
  modelCard.setOptions(options);
  modelCard.select(currentModel);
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
    `score: ${scoreFor(currentModel)?.score ?? 'none'}`,
    ...((scoreFor(currentModel)?.prompts ?? []).length > 0
      ? [`score prompts: ${scoreFor(currentModel)!.prompts.map((entry) => entry.score).join('/')}`]
      : []),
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
    for (const name of await localCacheNames()) {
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

/** What is already stored for a given model: runtime, weights, both or none. */


document.querySelector<HTMLButtonElement>('#dismiss-whats-new')!.addEventListener('click', () => {
  const el = document.querySelector<HTMLDivElement>('#whats-new')!;
  localStorage.setItem(WHATS_NEW_KEY, el.dataset.hash ?? '');
  el.hidden = true;
});


/* ---------- benchmark run ---------- */

function runBenchmarkStep(): void {
  if (!benchmark || !worker) return;
  worker.postMessage({
    type: 'generate',
    messages: [{ role: 'user', content: BENCH_PROMPTS[benchmark.index].prompt }],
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
  const details = benchmark.details;
  const score = Math.round(
    details.reduce((total, entry) => total + entry.score, 0) / Math.max(1, details.length),
  );
  recordScore(modelId, score, tokPerSec, device, details);
  const modelName = MODELS.find((entry) => entry.id === modelId)?.name ?? modelId;
  const breakdown = details
    .map((entry) => `  ${String(entry.score).padStart(3)}  ${entry.prompt.replace(/\s+/g, ' ').slice(0, 50)}`)
    .join('\n');
  lastBenchSummary = `tinymodel.stream benchmark · ${modelName} · ${device.toUpperCase()} · ${tokPerSec.toFixed(1)} tok/s · score ${score}/100 · ${benchmark.tokens} tokens · https://tinymodel.stream/models/${modelId}${breakdown ? `\n${breakdown}` : ''}`;
  benchResult.hidden = false;
  benchResultText.textContent = lastBenchSummary;
  copyBenchBtn.textContent = 'Copy result';
  benchmark = null;
  busy = false;
  setComposerEnabled(true);
  chatTop.setBenchmarkEnabled(true);
  statsEl.textContent = `Benchmark: ${tokPerSec.toFixed(1)} tok/s · ${seconds.toFixed(1)}s · saved on this device`;
  updateBench();
  window.dispatchEvent(new CustomEvent('tinymodel:benchmark-done'));
}

function startBenchmark(): void {
  if (!ready || busy || benchmark) return;
  benchmark = { index: 0, tokens: 0, ms: 0, text: '', details: [] };
  busy = true;
  setComposerEnabled(false);
  chatTop.setBenchmarkEnabled(false);
  chatTop.setClearEnabled(false);
  statsEl.textContent = 'Benchmark: running a fixed prompt set…';
  runBenchmarkStep();
}


function renderSparkline(target: HTMLElement, modelId: string): void {
  const entries = readBenchmarks()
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


/** Side-by-side benchmark samples for this model and another one. */

/* ---------- model detail page ---------- */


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
  openSheet();
  modelCard.showGate(
    model ? `Download & run · ${model.approxSize}` : 'Download & run model',
    saveData
      ? 'Your browser reports Save-Data mode. This is a large download - it only starts if you press the button.'
      : 'Nothing downloads until you press this. The weights are kept on this device and can be deleted any time.',
    model?.approxSize ?? 'weights',
  );
  modelCard.setStatus(
    benchmarkRequested
      ? 'Benchmark requested - load a model and it starts automatically.'
      : 'Choose a model, then download it - nothing loads automatically.',
  );
  modelCard.setBadge(preferredDevice === 'webgpu' ? 'WebGPU' : 'WASM (CPU)');
  modelCard.hideProgress();
  setComposerEnabled(false);
  chatTop.setBenchmarkEnabled(false);
  updateMeta();
}

function clearChat(): void {
  clearStopWatchdog();
  messages = [];
  assistantText = '';
  currentConversationId = null;
  chatStreaming = false;
  stopRequested = false;
  setSendMode();
  chat.clear();
  chatTop.setClearEnabled(false);
  historyRail.setActive(null);
  benchResult.hidden = true;
  lastBenchSummary = '';
  statsEl.textContent = 'First answer is slower: the browser compiles the model on load.';
}

/** Only user/assistant turns are worth keeping; UI notices are not history. */
function storableMessages(): StoredMessage[] {
  const out: StoredMessage[] = [];
  for (const message of messages) {
    if (message.role !== 'user' && message.role !== 'assistant') continue;
    if (message.content.trim().length === 0) continue;
    out.push({ role: message.role, text: message.content });
  }
  return out;
}

/** Save the transcript once an answer is complete, if local history is on. */
function persistConversation(): void {
  if (!canStoreActivity()) return;
  const record = saveConversation(currentConversationId, storableMessages(), loadedModel ?? currentModel);
  if (!record) return;
  currentConversationId = record.id;
  historyRail.setActive(record.id);
  historyRail.refresh();
}

/** Open a stored conversation without changing which model is loaded. */
function openConversation(id: string): void {
  if (busy) return;
  const stored = readMessages(id);
  if (stored.length === 0) return;
  messages = stored.map((message) => ({ role: message.role, content: message.text }));
  assistantText = '';
  currentConversationId = id;
  chat.load(stored.map((message) => ({ role: message.role, text: message.text })));
  chatTop.setClearEnabled(messages.length > 0);
  historyRail.setActive(id);
  if (mobileRail.matches) setRailOpen(false);
  statsEl.textContent = 'Loaded from this device · type below to continue.';
  if (ready) promptEl.focus();
}

function removeConversation(id: string): void {
  deleteConversation(id);
  if (currentConversationId === id) clearChat();
  historyRail.refresh();
}

function handleConversationRename(id: string, title: string): void {
  renameConversation(id, title);
  historyRail.refresh();
}

/* ---------- history rail ---------- */

function railIsOpen(): boolean {
  if (!playgroundStage) return false;
  return mobileRail.matches
    ? Boolean(historyRailEl?.classList.contains('is-open'))
    : !playgroundStage.classList.contains('is-collapsed');
}

function setRailOpen(open: boolean): void {
  if (!playgroundStage || !historyRailEl) return;
  if (mobileRail.matches) {
    historyRailEl.classList.toggle('is-open', open);
    if (historyScrim) historyScrim.hidden = !open;
  } else {
    playgroundStage.classList.toggle('is-collapsed', !open);
    try {
      localStorage.setItem('tinymodel.history-collapsed', open ? '0' : '1');
    } catch {
      // Ignore storage failures; the current view still updates.
    }
  }
  historyToggle?.setAttribute('aria-expanded', String(open));
}

// Desktop remembers whether the rail was left open. A narrow screen always
// starts closed: the rail is a drawer there, not a column.
if (!mobileRail.matches && localStorage.getItem('tinymodel.history-collapsed') === '1') {
  playgroundStage?.classList.add('is-collapsed');
  historyToggle?.setAttribute('aria-expanded', 'false');
}

/** Re-run the last turn in place, without duplicating the user's message. */
function regenerateLast(): void {
  if (!ready || busy || !worker) return;
  const prompt = chat.rewindAssistant();
  if (!prompt) return;
  while (messages.length > 0 && messages[messages.length - 1].role === 'assistant') messages.pop();
  chat.startAssistant();
  assistantText = '';
  busy = true;
  chatStreaming = true;
  setSendMode();
  chatTop.setClearEnabled(false);
  const context = messages.slice(-MAX_CONTEXT_MESSAGES);
  while (context.length > 0 && context[0].role !== 'user') context.shift();
  worker.postMessage({ type: 'generate', messages: context, maxNewTokens: 256 });
}

/** Reload the model from cache in a fresh worker, leaving the chat alone. */
function restartWorker(reason?: 'stop'): void {
  quietReload = reason === 'stop';
  worker?.terminate();
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  ready = false;
  busy = false;
  loadedModel = null;
  loadedDevice = null;
  modelCard.hideRetry();
  modelCard.hideGate();
  setComposerEnabled(false);
  chatTop.setBenchmarkEnabled(false);
  modelCard.hideProgress();
  modelCard.setBadge(preferredDevice === 'webgpu' ? 'WebGPU' : 'WASM (CPU)');
  modelCard.setStatus(
    reason === 'stop'
      ? 'Stopped. Reloading the model from this device…'
      : 'Loading model… the first download is cached by the browser.',
  );

  worker.onmessage = (event: MessageEvent) => handleWorkerMessage(event.data);
  worker.onerror = (event) => {
    modelCard.setStatus(`Worker error: ${event.message}`);
    setComposerEnabled(false);
  };
  worker.postMessage({ type: 'load', modelId: currentModel, device: preferredDevice });
}

function startWorker(): void {
  benchmark = null;
  // Loading a model must not erase a restored conversation: the transcript is
  // the user's, and the history rail is how they got here.
  chatTop.setBenchmarkEnabled(false);
  benchResult.hidden = true;
  lastBenchSummary = '';
  restartWorker();
}

/**
 * The stages an answer actually went through. The chat pipeline reads the
 * prompt once and writes the reply; it does not chunk or merge, so neither
 * appears here. A stage is listed only when its time is above zero.
 */
function buildRunSummary(
  message: { tokens: number; ms: number; tokensPerSec: number; firstTokenMs: number | null },
  stopped: boolean,
): RunSummary {
  const total = Math.max(0, Number(message.ms) || 0);
  const rawFirst = message.firstTokenMs;
  const prefill =
    typeof rawFirst === 'number' && rawFirst >= 0 ? Math.min(rawFirst, total) : total;
  const decode = Math.max(0, total - prefill);
  const stages: RunStage[] = [];
  if (prefill > 0) stages.push({ id: 'parse', label: 'Read prompt', ms: prefill });
  if (message.tokens > 0 && decode > 0) {
    stages.push({ id: 'generate', label: 'Write reply', ms: decode });
  }
  return {
    model: loadedModel ?? currentModel,
    device: loadedDevice ?? preferredDevice,
    tokens: message.tokens,
    ms: total,
    tokPerSec: message.tokensPerSec,
    firstTokenMs: typeof rawFirst === 'number' ? rawFirst : null,
    stopped,
    artifact: `Answer · ${message.tokens} tokens`,
    stages,
  };
}

function handleWorkerMessage(message: any): void {
  switch (message.type) {
    case 'progress': {
      const percent = Number(message.progress ?? 0);
      modelCard.setProgress(percent);
      modelCard.setStatus(`Downloading ${shortFile(message.file)} · ${percent.toFixed(0)}%`);
      break;
    }
    case 'fallback':
      modelCard.setStatus('WebGPU failed, falling back to CPU (WASM)…');
      modelCard.setBadge('WASM (CPU)');
      break;
    case 'loaded':
      ready = true;
      loadedModel = currentModel;
      loadedDevice = message.device;
      setSheet(false);
      modelCard.hideProgress();
      modelCard.setBadge(message.device === 'webgpu' ? 'WebGPU' : 'WASM (CPU)');
      modelCard.setStatus(`Ready in ${(message.loadMs / 1000).toFixed(1)}s · runs entirely on your device.`);
      setComposerEnabled(true);
      chatTop.setBenchmarkEnabled(true);
      cacheRow.refresh();
      void updateModelOptions();
      if (benchmarkRequested) {
        benchmarkRequested = false;
        startBenchmark();
      }
      if (quietReload) quietReload = false;
      else
        chat.addSystem(
          `Model ready on ${message.device === 'webgpu' ? 'WebGPU' : 'CPU'}. Nothing you type leaves this tab.`,
        );
      break;
    case 'token':
      if (benchmark) {
        benchmark.text += message.text;
      } else {
        assistantText += message.text;
        chat.pushToken(message.text);
      }
      break;
    case 'done': {
      clearStopWatchdog();
      if (benchmark) {
        benchmark.tokens += message.tokens;
        benchmark.ms += message.ms;
        benchmark.details.push({
          prompt: BENCH_PROMPTS[benchmark.index].prompt,
          score: BENCH_PROMPTS[benchmark.index].check(benchmark.text, message.tokens),
        });
        benchmark.text = '';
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
      const stopped = stopRequested;
      const run = buildRunSummary(message, stopped);
      stopRequested = false;
      busy = false;
      chatStreaming = false;
      setComposerEnabled(true);
      chat.endAssistant(run);
      if (assistantText) messages.push({ role: 'assistant', content: assistantText });
      chatTop.setClearEnabled(messages.length > 0);
      persistConversation();
      recordBenchmark(loadedModel ?? currentModel, message.tokensPerSec, message.tokens, loadedDevice ?? preferredDevice);
      updateBench();
      cacheRow.refresh();
      statsEl.textContent = stopped
        ? `Stopped · ${message.tokens} tokens · ${(message.ms / 1000).toFixed(1)}s`
        : `${message.tokens} tokens · ${message.tokensPerSec.toFixed(1)} tok/s · ${(message.ms / 1000).toFixed(1)}s`;
      sessionTurns += 1;
      sessionTokens += message.tokens;
      updateUsage();
      assistantText = '';
      promptEl.focus();
      break;
    }
    case 'error':
      clearStopWatchdog();
      if (benchmark) {
        benchmark = null;
        chatTop.setBenchmarkEnabled(true);
      }
      busy = false;
      chatStreaming = false;
      stopRequested = false;
      if (ready) setComposerEnabled(true);
      else modelCard.showRetry();
      chat.fail(message.message);
      modelCard.setStatus(`Error: ${message.message}`);
      setSendMode();
      assistantText = '';
      break;
  }
}


function setComposerEnabled(enabled: boolean): void {
  promptEl.disabled = !enabled;
  sendBtn.disabled = !enabled && !chatStreaming;
  setSendMode();
  if (enabled) promptEl.focus();
}

/** One button, two jobs: send while idle, stop while tokens are arriving. */
function setSendMode(): void {
  sendBtn.classList.toggle('is-streaming', chatStreaming);
  sendBtn.setAttribute('aria-label', chatStreaming ? 'Stop generating' : 'Send message');
  chatWrapEl?.classList.toggle('is-streaming', chatStreaming);
}

function clearStopWatchdog(): void {
  if (stopWatchdog !== null) {
    clearTimeout(stopWatchdog);
    stopWatchdog = null;
  }
}

/** Terminate the run, keep what was written, reload the model from cache. */
function hardStop(): void {
  if (!worker || !busy) return;
  clearStopWatchdog();
  worker.terminate();
  worker = null;
  ready = false;
  busy = false;
  chatStreaming = false;
  stopRequested = false;
  setSendMode();
  chat.endAssistant();
  if (assistantText) messages.push({ role: 'assistant', content: assistantText });
  assistantText = '';
  chatTop.setClearEnabled(messages.length > 0);
  persistConversation();
  statsEl.textContent = 'Stopped · partial answer kept';
  restartWorker('stop');
}

function stopGeneration(): void {
  if (!worker || !busy || benchmark) return;
  if (loadedDevice === 'webgpu') {
    stopRequested = true;
    worker.postMessage({ type: 'stop' });
    statsEl.textContent = 'Stopping…';
    stopWatchdog = window.setTimeout(() => {
      stopWatchdog = null;
      if (chatStreaming) hardStop();
    }, 1500);
    return;
  }
  // On CPU the decoder runs as a microtask chain inside the worker, so a stop
  // message is only read after the answer has already finished.
  hardStop();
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

mountCatalog(document.querySelector<HTMLElement>('#models')!, {
  readBenchmarks,
  readEvals,
  ratingFor,
  scoreFor,
  cachedModelState,
  relativeTime,
});
mountHeroBoard(document.querySelector<HTMLElement>('#hero-board-root')!, {
  readBenchmarks,
  readEvals,
  ratingFor,
  scoreFor,
  cachedModelState,
  relativeTime,
});
mountActivity(document.querySelector<HTMLElement>('#activity')!, {
  readBenchmarks,
  relativeTime,
});

const modelCard = mountModelCard(document.querySelector<HTMLElement>('#model-card-root')!, {
  onModelChange: (modelId) => changeModel(modelId),
  onLoad: () => startWorker(),
  onRetry: () => startWorker(),
});
modelCard.setOptions(
  MODELS.map((model) => ({ id: model.id, text: `${model.name} (${model.approxSize})` })),
);
modelCard.select(currentModel);

mountInstall(document.querySelector<HTMLElement>('#install-root')!);
mountPalette(document.querySelector<HTMLElement>('#palette-root')!, (modelId) => {
  if (isChat) changeModel(modelId);
  else location.href = `/chat?model=${encodeURIComponent(modelId)}`;
});
mountShortcuts(document.querySelector<HTMLElement>('#shortcuts-root')!, [
  document.querySelector<HTMLElement>('#shortcuts-open'),
  document.querySelector<HTMLElement>('#rail-shortcuts'),
]);

const chatTop = mountChatTop(document.querySelector<HTMLElement>('#chat-top-root')!, {
  onBenchmark: () => startBenchmark(),
  onClear: () => {
    if (!busy) clearChat();
  },
  onModel: () => openSheet(),
});
const modelTools = mountModelTools(document.querySelector<HTMLElement>('#model-tools-root')!, {
  onSaveNote: (value) => persistNote(currentModel, value),
  onRate: (vote) => toggleRating(vote),
});

const cacheRow = mountCacheRow(
  document.querySelector<HTMLElement>('#cache-row-root')!,
  diagnosticsText,
  () => void updateModelOptions(),
);

const chat = mountChat(document.querySelector<HTMLElement>('#chat')!, {
  onSuggestion: (text) => {
    promptEl.value = text;
    autoGrow();
    promptEl.focus();
  },
  onCopy: (text) => {
    void navigator.clipboard.writeText(text);
  },
  onEvaluate: (prompt, reply, vote) => {
    if (!canStoreActivity()) return;
    const entries = readEvals();
    entries.push({ model: loadedModel ?? currentModel, prompt, reply, vote, at: Date.now() });
    localStorage.setItem(EVALS_KEY, JSON.stringify(entries.slice(-20)));
  },
  onRegenerate: () => regenerateLast(),
  onPdfTools: () => void showPdfDrawer(),
});

const historyRail = mountHistoryRail(document.querySelector<HTMLElement>('#history-rail-root')!, {
  onOpen: (id) => openConversation(id),
  onNew: () => {
    if (!busy) clearChat();
    promptEl.focus();
  },
  onRename: (id, title) => handleConversationRename(id, title),
  onDelete: (id) => removeConversation(id),
  onClose: () => setRailOpen(false),
});

/* ---------- events ---------- */

newChatBtn?.addEventListener('click', () => {
  if (!busy) clearChat();
  promptEl.focus();
});

historyToggle?.addEventListener('click', () => setRailOpen(!railIsOpen()));
historyScrim?.addEventListener('click', () => setRailOpen(false));

// Drawer gestures on a narrow screen: drag the open rail left to close it, or
// let go near its resting position to keep it. A vertical move means the user
// is scrolling the chat list, so the gesture stands down.
{
  let startX = 0;
  let startY = 0;
  let armed = false;
  let dragging = false;
  let decided = false;
  let suppressClick = false;
  let width = 0;

  const resetDrag = (): void => {
    armed = false;
    dragging = false;
    decided = false;
    if (historyRailEl) {
      historyRailEl.style.transition = '';
      historyRailEl.style.transform = '';
    }
  };

  historyRailEl?.addEventListener('pointerdown', (event) => {
    if (!mobileRail.matches || !railIsOpen() || event.button !== 0) return;
    const target = event.target as Element | null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
    startX = event.clientX;
    startY = event.clientY;
    armed = true;
    dragging = false;
    decided = false;
    width = historyRailEl?.getBoundingClientRect().width ?? 0;
  });

  historyRailEl?.addEventListener('pointermove', (event) => {
    if (!mobileRail.matches || !armed || !railIsOpen()) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (!decided) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      decided = true;
      // Vertical travel wins: this is a scroll, not a swipe.
      if (Math.abs(dy) >= Math.abs(dx)) {
        armed = false;
        return;
      }
      dragging = true;
      suppressClick = true;
      try {
        historyRailEl?.setPointerCapture(event.pointerId);
      } catch {
        // Capture is a nicety; the transform still works without it.
      }
      if (historyRailEl) historyRailEl.style.transition = 'none';
    }
    if (!dragging) return;
    const offset = Math.max(Math.min(dx, 0), -width);
    if (historyRailEl) historyRailEl.style.transform = `translateX(${offset}px)`;
  });

  const finishDrag = (event: PointerEvent): void => {
    if (!dragging) {
      armed = false;
      return;
    }
    const dx = event.clientX - startX;
    const shouldClose = dx < -60;
    armed = false;
    dragging = false;
    if (historyRailEl) historyRailEl.style.transition = '';
    // Change the class first so the CSS target is "closed"; clearing the inline
    // transform then animates from the dragged position to that target.
    if (shouldClose) setRailOpen(false);
    if (historyRailEl) historyRailEl.style.transform = '';
    window.setTimeout(() => {
      suppressClick = false;
    }, 0);
  };

  historyRailEl?.addEventListener('pointerup', finishDrag);
  historyRailEl?.addEventListener('pointercancel', () => {
    resetDrag();
    suppressClick = false;
  });

  // A drag that ends over a history row must not open that row.
  historyRailEl?.addEventListener(
    'click',
    (event) => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    },
    true,
  );
}

// Switching between the desktop column and the mobile drawer must not leave
// the scrim or a half-open rail behind.
mobileRail.addEventListener('change', () => {
  historyRailEl?.classList.remove('is-open');
  if (historyScrim) historyScrim.hidden = true;
  if (mobileRail.matches) {
    playgroundStage?.classList.remove('is-collapsed');
    historyToggle?.setAttribute('aria-expanded', 'false');
  } else {
    const collapsed = localStorage.getItem('tinymodel.history-collapsed') === '1';
    playgroundStage?.classList.toggle('is-collapsed', collapsed);
    historyToggle?.setAttribute('aria-expanded', String(!collapsed));
  }
});

// Turning local history off in the privacy panel removes the stored chats;
// the rail must stop showing them immediately.
window.addEventListener('tinymodel:activity-erased', () => {
  currentConversationId = null;
  historyRail.refresh();
});
window.addEventListener('tinymodel:consent-changed', () => historyRail.refresh());

openLocalBtn?.addEventListener('click', () => {
  setSheet(!modelSheetEl?.classList.contains('is-open'));
});

closeLocalBtn?.addEventListener('click', () => {
  setSheet(false);
  (document.querySelector<HTMLElement>('#model-pill') ?? openLocalBtn)?.focus();
});

modelScrimEl?.addEventListener('click', () => {
  setSheet(false);
  (document.querySelector<HTMLElement>('#model-pill') ?? openLocalBtn)?.focus();
});

document.addEventListener('pointerdown', (event) => {
  if (!modelSheetEl?.classList.contains('is-open')) return;
  const target = event.target as Element | null;
  if (target?.closest('#model-sheet, #open-local, #model-pill')) return;
  setSheet(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modelSheetEl?.classList.contains('is-open')) {
    setSheet(false);
    (document.querySelector<HTMLElement>('#model-pill') ?? openLocalBtn)?.focus();
    return;
  }

  if (event.key === 'Escape' && historyRailEl?.classList.contains('is-open')) {
    setRailOpen(false);
    historyToggle?.focus();
    return;
  }

  // `/` focuses the composer, the way every chat product does. It must not
  // steal the key while typing or while a dialog is open.
  if (
    event.key !== '/' ||
    !isChat ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey
  )
    return;
  const target = event.target as HTMLElement | null;
  const typing =
    target?.tagName === 'INPUT' ||
    target?.tagName === 'TEXTAREA' ||
    target?.tagName === 'SELECT' ||
    target?.isContentEditable === true;
  if (typing || document.querySelector('dialog[open]') || modelSheetEl?.classList.contains('is-open')) {
    return;
  }
  event.preventDefault();
  if (promptEl.disabled) {
    // Before a model is loaded the only useful target is the model panel.
    openSheet();
    requestAnimationFrame(() => document.querySelector<HTMLElement>('#model')?.focus());
    return;
  }
  promptEl.focus();
});

// While tokens arrive, Enter keeps typing a next question; only the round
// button stops the run. Sending mid-stream would silently swallow the draft.
sendBtn.addEventListener('click', (event) => {
  if (!chatStreaming) return;
  event.preventDefault();
  stopGeneration();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (busy) return;
  let text = promptEl.value.trim();
  if (!text || !ready || busy || !worker) return;

  let trimmed = false;
  if (text.length > MAX_PROMPT_CHARS) {
    text = text.slice(0, MAX_PROMPT_CHARS);
    trimmed = true;
  }

  promptEl.value = '';
  autoGrow();
  updateExampleHelper();
  if (trimmed) {
    modelCard.setStatus(
      `Prompt trimmed to ${MAX_PROMPT_CHARS} characters so it fits the model context.`,
    );
  }
  messages.push({ role: 'user', content: text });
  chat.addUser(text);
  chat.startAssistant();
  assistantText = '';
  busy = true;
  chatStreaming = true;
  setSendMode();
  chatTop.setClearEnabled(false);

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
    const url = new URL('/chat', location.origin);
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

function changeModel(modelId: string): void {
  currentModel = modelId;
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
}

// Run the benchmark from a model page without leaving it: reveal the
// chat below the details, then let the consent gate come first.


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
    void navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((registration) => {
        // Some privacy modes and embedded webviews expose the API but resolve
        // register() with no registration. Offline support is optional; the
        // page must keep working.
        if (!registration) return;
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
      })
      .catch(() => {
        // Registration can fail in private windows or with storage disabled.
        // The site is still fully usable without the offline cache.
      });
  });
}

// The consent banner and panel live outside the routed document.
mountConsent(document.querySelector<HTMLElement>('#consent-root')!);

// Routing runs last: everything above (storage keys, helpers) must be
// initialised before the first render.
applyRoute();
renderCookbook(document.querySelector<HTMLElement>('#cookbook-page')!);
mountLatestUpdate(document.querySelector<HTMLParagraphElement>('#latest-update')!);
void renderWhatsNew();

if (isChat) {
  if (requestedPrompt) {
    promptEl.value = requestedPrompt;
    autoGrow();
    updateExampleHelper();
  }
  void pickDevice().then((device) => {
    preferredDevice = device;
    showGate();
  });
  cacheRow.refresh();
  void updateModelOptions();
}

// The deploy-recovery listener may reload only before this point: after the
// app has mounted, a failed lazy chunk must not discard in-progress work.
document.documentElement.dataset.appReady = '1';

// A reload that recovered from a missing deploy asset leaves a marker. Drop it
// now that the page is running, so the address bar and copied links stay clean.
{
  const url = new URL(location.href);
  if (url.searchParams.has('asset-retry')) {
    url.searchParams.delete('asset-retry');
    history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }
}
