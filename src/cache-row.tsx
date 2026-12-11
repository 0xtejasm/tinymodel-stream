import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';

const CACHE_NAMES = ['tinymodel-v2', 'transformers-cache'];
const CACHED_HOSTS = ['huggingface.co', 'assets.tinymodel.stream'];

interface Breakdown {
  shell: number;
  runtime: number;
  weights: number;
}

const mb = (bytes: number): string => `${(bytes / 1048576).toFixed(1)} MB`;

async function readBreakdown(): Promise<Breakdown> {
  const breakdown: Breakdown = { shell: 0, runtime: 0, weights: 0 };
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

export interface CacheRowHandle {
  refresh: () => void;
}

export function mountCacheRow(
  root: HTMLElement,
  diagnostics: () => Promise<string>,
  onModelsChanged: () => void,
): CacheRowHandle {
  const [info, setInfo] = createSignal('Local cache: checking…');
  const [detail, setDetail] = createSignal('');
  const [empty, setEmpty] = createSignal(false);
  const [clearLabel, setClearLabel] = createSignal('Clear cached models');
  const [allLabel, setAllLabel] = createSignal('Clear all local data');
  let armed = false;

  const refresh = (): void => {
    void (async () => {
      const { shell, runtime, weights } = await readBreakdown();
      const total = shell + runtime + weights;
      setInfo(total > 0 ? `Local cache: ${mb(total)} stored on this device` : 'Local cache: empty');
      setDetail(
        total > 0
          ? `shell ${mb(shell)} · runtime ${mb(runtime)} · weights ${mb(weights)}`
          : '',
      );
      setEmpty(total === 0);
    })();
  };

  const clearModels = (): void => {
    void (async () => {
      for (const name of CACHE_NAMES) {
        if (!(await caches.has(name))) continue;
        const cache = await caches.open(name);
        for (const key of await cache.keys()) {
          if (CACHED_HOSTS.includes(new URL(key.url).hostname)) await cache.delete(key);
        }
      }
      refresh();
      onModelsChanged();
      setClearLabel('Cleared');
      window.setTimeout(() => setClearLabel('Clear cached models'), 1500);
    })();
  };

  const clearAll = (): void => {
    if (!armed) {
      armed = true;
      setAllLabel('Confirm clear all?');
      window.setTimeout(() => {
        if (armed) {
          armed = false;
          setAllLabel('Clear all local data');
        }
      }, 4000);
      return;
    }
    armed = false;
    setAllLabel('Cleared - reloading…');
    void (async () => {
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith('tinymodel.')) localStorage.removeItem(key);
      }
      for (const name of CACHE_NAMES) {
        if (await caches.has(name)) await caches.delete(name);
      }
      location.reload();
    })();
  };

  const copyDiag = (): void => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(await diagnostics());
      } catch {
        // Clipboard unavailable; the download action still works.
      }
    })();
  };

  const downloadDiag = (): void => {
    void (async () => {
      const blob = new Blob([await diagnostics()], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `tinymodel-diagnostics-${new Date().toISOString().slice(0, 10)}.txt`;
      link.click();
      URL.revokeObjectURL(url);
    })();
  };

  const Row = () => (
    <div class="cache-row">
      <div class="cache-info-wrap">
        <span class="muted small" id="cache-info">
          {info()}
        </span>
        <span class="cache-breakdown" id="cache-breakdown">
          {detail()}
        </span>
      </div>
      <div class="cache-actions">
        <button id="copy-diag" class="text-btn" type="button" onClick={copyDiag}>
          Copy diagnostics
        </button>
        <button id="download-diag" class="text-btn" type="button" onClick={downloadDiag}>
          Download diagnostics
        </button>
        <button
          id="clear-cache"
          class="text-btn"
          type="button"
          disabled={empty()}
          onClick={clearModels}
        >
          {clearLabel()}
        </button>
        <button id="clear-all" class="text-btn" type="button" onClick={clearAll}>
          {allLabel()}
        </button>
      </div>
    </div>
  );

  root.replaceChildren();
  render(() => <Row />, root);
  refresh();

  return { refresh };
}
