import { createSignal } from 'solid-js';
import { CONVERSATIONS_KEY, CONVERSATION_PREFIX, purgeConversations } from './conversations';

/**
 * Consent is stored on the device it applies to. The record itself is
 * strictly necessary — without it the site cannot remember your choice — so
 * it is the one thing written before consent.
 *
 * `activity` covers the things you type or rate: chats, notes, ratings,
 * benchmark runs, evaluated replies and scores. `models` covers downloaded
 * weights.
 */
export const CONSENT_KEY = 'tinymodel.consent';
export const CONSENT_VERSION = 1;

export interface ConsentRecord {
  version: number;
  /** When the record was last written. */
  at: number;
  activity: boolean;
  models: boolean;
  /** When model storage was last allowed, for the audit trail. */
  modelsAt: number | null;
  /** Whether the optional PDF engine may be downloaded and kept. */
  pdf: boolean;
  pdfAt: number | null;
  choice: 'allow' | 'essential' | null;
}

/** Keys that only exist because you chose to keep local history. */
const ACTIVITY_KEYS = [
  CONVERSATIONS_KEY,
  'tinymodel.scores',
  'tinymodel.benchmarks',
  'tinymodel.evals',
  'tinymodel.notes',
  'tinymodel.ratings',
];

/** Conversations also write one key per message body under this prefix. */
function hasConversationBodies(): boolean {
  try {
    return Object.keys(localStorage).some((key) => key.startsWith(CONVERSATION_PREFIX));
  } catch {
    return false;
  }
}

function hasActivityData(): boolean {
  return ACTIVITY_KEYS.some((key) => localStorage.getItem(key) !== null) || hasConversationBodies();
}

const EMPTY: ConsentRecord = {
  version: CONSENT_VERSION,
  at: 0,
  activity: false,
  models: false,
  modelsAt: null,
  pdf: false,
  pdfAt: null,
  choice: null,
};

function read(): ConsentRecord {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<ConsentRecord>;
    if (parsed.version !== CONSENT_VERSION) {
      // A new notice version invalidates the old choice. Keep the stored data
      // but stop writing new history until the visitor chooses again.
      return { ...EMPTY, models: false, version: CONSENT_VERSION };
    }
    return {
      version: CONSENT_VERSION,
      at: Number(parsed.at) || 0,
      activity: parsed.activity === true,
      models: parsed.models === true,
      modelsAt: Number(parsed.modelsAt) || null,
      pdf: parsed.pdf === true,
      pdfAt: Number(parsed.pdfAt) || null,
      choice: parsed.choice === 'allow' || parsed.choice === 'essential' ? parsed.choice : null,
    };
  } catch {
    return EMPTY;
  }
}

const [record, setRecord] = createSignal<ConsentRecord>(read());

export const consent = record;

export function hasChosen(): boolean {
  return record().choice !== null;
}

export function canStoreActivity(): boolean {
  return record().activity;
}

export function canStoreModels(): boolean {
  return record().models;
}

export function canUsePdfEngine(): boolean {
  return record().pdf;
}

function write(next: ConsentRecord): void {
  setRecord(next);
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(next));
  } catch {
    // Private mode: the choice still applies for this tab.
  }
  window.dispatchEvent(new CustomEvent('tinymodel:consent-changed', { detail: next }));
}

export function chooseAllow(): void {
  const wasOff = !record().activity;
  const hadData = hasActivityData();
  write({ ...record(), version: CONSENT_VERSION, at: Date.now(), activity: true, choice: 'allow' });
  // Legacy data may have been written before the notice existed; show it.
  if (wasOff && hadData) location.reload();
}

export function chooseEssential(): void {
  const hadData = hasActivityData();
  eraseActivity();
  write({ ...record(), version: CONSENT_VERSION, at: Date.now(), activity: false, choice: 'essential' });
  if (hadData) location.reload();
}

export function setActivity(on: boolean): void {
  if (!on) eraseActivity();
  write({
    ...record(),
    version: CONSENT_VERSION,
    at: Date.now(),
    activity: on,
    choice: on ? 'allow' : 'essential',
  });
}

export function allowModelStorage(): void {
  write({ ...record(), version: CONSENT_VERSION, at: Date.now(), models: true, modelsAt: Date.now() });
}

/**
 * The PDF engine is a separate, later download: a 23 MB WebAssembly binary
 * plus a 7 MB OCR model, both optional. Recording it separately means the
 * notice names the thing being downloaded instead of hiding it behind the
 * model-weights switch.
 */
export function allowPdfEngine(): void {
  write({ ...record(), version: CONSENT_VERSION, at: Date.now(), pdf: true, pdfAt: Date.now() });
}

export async function forgetPdfEngine(): Promise<number> {
  const bytes = await deleteCached((url) => isPdfEngineUrl(url));
  write({ ...record(), version: CONSENT_VERSION, at: Date.now(), pdf: false, pdfAt: null });
  return bytes;
}

export async function setModelStorage(on: boolean): Promise<void> {
  if (!on) await eraseModels();
  write({
    ...record(),
    version: CONSENT_VERSION,
    at: Date.now(),
    models: on,
    modelsAt: on ? Date.now() : null,
  });
}

/** Remove the data produced by using the site. Settings stay. */
export function eraseActivity(): void {
  for (const key of ACTIVITY_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage failures.
    }
  }
  purgeConversations();
  window.dispatchEvent(new CustomEvent('tinymodel:activity-erased'));
}

/** Every cache this origin has, including caches created by older builds. */
export async function localCacheNames(): Promise<string[]> {
  if (!('caches' in window)) return [];
  return caches.keys();
}

/** Every cache entry fetched from Hugging Face is a model weight. */
export async function eraseModels(): Promise<void> {
  await deleteCached((url) => url.hostname.endsWith('huggingface.co'));
}

async function deleteCached(match: (url: URL) => boolean): Promise<number> {
  let bytes = 0;
  for (const name of await localCacheNames()) {
    const cache = await caches.open(name);
    for (const key of await cache.keys()) {
      if (!match(new URL(key.url))) continue;
      const response = await cache.match(key);
      if (response) {
        const length = response.headers.get('content-length');
        bytes += length ? Number(length) : (await response.blob()).size;
      }
      await cache.delete(key);
    }
  }
  return bytes;
}

/** Same-origin parser binary, or the OCRia weights it pulls from Hugging Face. */
function isPdfEngineUrl(url: URL): boolean {
  if (url.hostname === location.hostname) return url.pathname.includes('liteparse_wasm');
  return url.hostname.endsWith('huggingface.co') && url.pathname.includes('OCRia-nano');
}

export async function pdfEngineBytes(): Promise<number> {
  let bytes = 0;
  for (const name of await localCacheNames()) {
    const cache = await caches.open(name);
    for (const key of await cache.keys()) {
      if (!isPdfEngineUrl(new URL(key.url))) continue;
      const response = await cache.match(key);
      if (!response) continue;
      const length = response.headers.get('content-length');
      bytes += length ? Number(length) : (await response.blob()).size;
    }
  }
  return bytes;
}

export async function modelBytes(): Promise<number> {
  let bytes = 0;
  for (const name of await localCacheNames()) {
    const cache = await caches.open(name);
    for (const key of await cache.keys()) {
      if (!new URL(key.url).hostname.endsWith('huggingface.co')) continue;
      const response = await cache.match(key);
      if (!response) continue;
      const length = response.headers.get('content-length');
      bytes += length ? Number(length) : (await response.blob()).size;
    }
  }
  return bytes;
}

export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  if (!navigator.storage?.estimate) return null;
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    return { usage, quota };
  } catch {
    return null;
  }
}

/** Erase every trace of this site on the device, then start clean. */
export async function eraseEverything(): Promise<void> {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('tinymodel.')) localStorage.removeItem(key);
  }
  for (const name of await localCacheNames()) await caches.delete(name);
  try {
    if ('databases' in indexedDB) {
      const databases = await indexedDB.databases();
      for (const entry of databases) {
        if (entry.name) indexedDB.deleteDatabase(entry.name);
      }
    }
  } catch {
    // Not every browser exposes database names; cache + storage are enough.
  }
  try {
    const registrations = await navigator.serviceWorker?.getRegistrations?.();
    await Promise.all((registrations ?? []).map((registration) => registration.unregister()));
  } catch {
    // Ignore.
  }
  location.reload();
}

export function openPrivacy(): void {
  window.dispatchEvent(new CustomEvent('tinymodel:open-privacy'));
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(2)} GB`;
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} kB`;
  return `${bytes} B`;
}
