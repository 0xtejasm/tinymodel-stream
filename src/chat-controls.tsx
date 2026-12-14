import { createSignal, Show } from 'solid-js';
import { ThumbDown, ThumbUp } from './icons';
import { render } from 'solid-js/web';
import { canStoreActivity, openPrivacy } from './consent-store';

export interface ChatTopHandle {
  setModel: (text: string) => void;
  setUsage: (text: string) => void;
  setBenchmarkEnabled: (enabled: boolean) => void;
  setClearEnabled: (enabled: boolean) => void;
}

export function mountChatTop(
  root: HTMLElement,
  callbacks: { onBenchmark: () => void; onClear: () => void; onModel: () => void },
): ChatTopHandle {
  const [model, setModel] = createSignal('-');
  const [usage, setUsage] = createSignal('session: 0 turns · 0 tok');
  const [benchmarkEnabled, setBenchmarkEnabled] = createSignal(false);
  const [clearEnabled, setClearEnabled] = createSignal(false);

  const View = () => (
    <>
      <button
        class="model-pill"
        id="model-pill"
        type="button"
        aria-haspopup="dialog"
        aria-controls="model-sheet"
        onClick={callbacks.onModel}
      >
        <span class="chat-model" id="chat-model">
          {model()}
        </span>
        <span class="model-pill-caret" aria-hidden="true">
          ⌄
        </span>
      </button>
      <span class="chat-meta">
        <span id="usage">{usage()}</span>
        <button
          id="benchmark"
          class="chat-action"
          type="button"
          disabled={!benchmarkEnabled()}
          onClick={callbacks.onBenchmark}
        >
          Benchmark
        </button>
        <button
          id="clear"
          class="chat-action"
          type="button"
          disabled={!clearEnabled()}
          onClick={callbacks.onClear}
        >
          Clear
        </button>
      </span>
    </>
  );

  root.replaceChildren();
  render(() => <View />, root);

  return {
    setModel,
    setUsage,
    setBenchmarkEnabled,
    setClearEnabled,
  };
}

export interface ModelToolsHandle {
  setNote: (value: string) => void;
  setRating: (rating: 'up' | 'down' | null) => void;
}

export function mountModelTools(
  root: HTMLElement,
  callbacks: {
    onSaveNote: (value: string) => void;
    onRate: (vote: 'up' | 'down') => void;
  },
): ModelToolsHandle {
  const [note, setNote] = createSignal('');
  const [rating, setRating] = createSignal<'up' | 'down' | null>(null);
  const [saved, setSaved] = createSignal('Save note');

  const save = (): void => {
    callbacks.onSaveNote(note());
    setSaved(canStoreActivity() ? 'Saved' : 'Not saved');
    window.setTimeout(() => setSaved('Save note'), 1500);
  };

  const View = () => (
    <>
      <div class="note-row">
        <input
          id="model-note"
          class="note-input"
          type="text"
          maxlength="120"
          placeholder="Note for this model's runs (kept on this device)"
          aria-label="Benchmark note"
          value={note()}
          onInput={(event) => setNote(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              save();
            }
          }}
        />
        <button id="save-note" class="text-btn" type="button" onClick={save}>
          {saved()}
        </button>
      </div>
      <Show when={!canStoreActivity()}>
        <p class="history-off">
          Local history is off - chats, notes and ratings are not saved.{' '}
          <button class="link-btn" type="button" onClick={openPrivacy}>
            Turn on
          </button>
        </p>
      </Show>
      <div class="rate-row">
        <span class="mono-label">Rate</span>
        <button
          id="rate-up"
          class="text-btn rate-btn"
          type="button"
          aria-pressed={rating() === 'up' ? 'true' : 'false'}
          aria-label="Thumbs up"
          onClick={() => callbacks.onRate('up')}
        >
          <ThumbUp />
        </button>
        <button
          id="rate-down"
          class="text-btn rate-btn"
          type="button"
          aria-pressed={rating() === 'down' ? 'true' : 'false'}
          aria-label="Thumbs down"
          onClick={() => callbacks.onRate('down')}
        >
          <ThumbDown />
        </button>
      </div>
    </>
  );

  root.replaceChildren();
  render(() => <View />, root);

  return { setNote, setRating };
}