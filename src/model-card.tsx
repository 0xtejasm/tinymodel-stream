import { createEffect, createSignal, For, Show } from 'solid-js';
import { render } from 'solid-js/web';

export interface ModelOption {
  id: string;
  text: string;
}

export interface ModelCardHandle {
  select: (modelId: string) => void;
  setOptions: (options: ModelOption[]) => void;
  setMeta: (text: string) => void;
  setBadge: (text: string) => void;
  setStatus: (text: string) => void;
  setProgress: (percent: number) => void;
  hideProgress: () => void;
  showGate: (label: string, note: string) => void;
  hideGate: () => void;
  showRetry: () => void;
  hideRetry: () => void;
}

export interface ModelCardCallbacks {
  onModelChange: (modelId: string) => void;
  onLoad: () => void;
  onRetry: () => void;
}

export function mountModelCard(root: HTMLElement, callbacks: ModelCardCallbacks): ModelCardHandle {
  const [options, setOptions] = createSignal<ModelOption[]>([]);
  const [selected, setSelected] = createSignal('');
  const [meta, setMeta] = createSignal('');
  const [badge, setBadge] = createSignal('detecting…');
  const [status, setStatus] = createSignal('Preparing…');
  const [progress, setProgress] = createSignal(0);
  const [progressVisible, setProgressVisible] = createSignal(false);
  const [gate, setGate] = createSignal<{ label: string; note: string } | null>(null);
  const [retry, setRetry] = createSignal(false);

  let selectEl: HTMLSelectElement | undefined;

  // A select's value is applied before <For> inserts its options, so the
  // browser falls back to the first one. Re-assert the selected model once
  // the options exist, otherwise the download gate disagrees with the picker.
  createEffect(() => {
    const list = options();
    const id = selected();
    if (selectEl && list.some((option) => option.id === id) && selectEl.value !== id) {
      selectEl.value = id;
    }
  });

  const Card = () => (
    <>
      <div class="model-head">
        <div class="model-picker">
          <label class="mono-label" for="model">
            Model
          </label>
          <select
            id="model"
            ref={(el) => (selectEl = el)}
            value={selected()}
            onChange={(event) => callbacks.onModelChange(event.currentTarget.value)}
          >
            <For each={options()}>{(option) => <option value={option.id}>{option.text}</option>}</For>
          </select>
          <p id="model-meta" class="muted small">
            {meta()}
          </p>
        </div>
        <span class="badge" id="device-badge">
          {badge()}
        </span>
      </div>
      <div
        class="progress"
        id="progress-wrap"
        role="progressbar"
        aria-label="Model download"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={progress().toFixed(0)}
        hidden={!progressVisible()}
      >
        <div class="progress-bar" id="progress-bar" style={{ transform: `scaleX(${(progress() / 100).toFixed(3)})` }}></div>
      </div>
      <p class="muted small" id="status" role="status">
        {status()}
      </p>
      <Show when={gate()}>
        {(value) => (
          <div class="load-gate" id="load-gate">
            <button id="load" class="btn primary" type="button" onClick={callbacks.onLoad}>
              {value().label}
            </button>
            <p class="muted small" id="gate-note">
              {value().note}
            </p>
          </div>
        )}
      </Show>
      <div class="retry-row" id="retry-row" hidden={!retry()}>
        <button id="retry" class="btn ghost" type="button" onClick={callbacks.onRetry}>
          Retry loading
        </button>
      </div>
    </>
  );

  root.replaceChildren();
  render(() => <Card />, root);

  return {
    select: (modelId) => setSelected(modelId),
    setOptions,
    setMeta,
    setBadge,
    setStatus,
    setProgress: (percent) => {
      setProgress(percent);
      setProgressVisible(true);
    },
    hideProgress: () => setProgressVisible(false),
    showGate: (label, note) => setGate({ label, note }),
    hideGate: () => setGate(null),
    showRetry: () => setRetry(true),
    hideRetry: () => setRetry(false),
  };
}
