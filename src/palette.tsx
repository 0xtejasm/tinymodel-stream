import { createMemo, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { render } from 'solid-js/web';
import { MODELS } from './models';

export function mountPalette(root: HTMLElement, onChoose: (modelId: string) => void): void {
  const [open, setOpen] = createSignal(false);
  const [query, setQuery] = createSignal('');
  const [index, setIndex] = createSignal(0);
  let inputEl: HTMLInputElement | undefined;

  const matches = createMemo(() => {
    const q = query().trim().toLowerCase();
    return MODELS.filter((model) =>
      `${model.name} ${model.params} ${model.license} ${model.note}`.toLowerCase().includes(q),
    );
  });

  const choose = (position: number): void => {
    const model = matches()[position];
    if (!model) return;
    setOpen(false);
    onChoose(model.id);
  };

  onMount(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        const next = !open();
        setOpen(next);
        if (next) {
          setQuery('');
          setIndex(0);
          queueMicrotask(() => inputEl?.focus());
        }
        return;
      }
      if (!open()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (matches().length === 0) return;
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        setIndex((index() + delta + matches().length) % matches().length);
      } else if (event.key === 'Enter') {
        event.preventDefault();
        choose(index());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    onCleanup(() => window.removeEventListener('keydown', onKeyDown));
  });

  const Palette = () => (
    <Show when={open()}>
      <div
        class="palette"
        id="palette"
        onClick={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}
      >
        <div class="palette-box" role="dialog" aria-modal="true" aria-label="Pick a model">
          <input
            id="palette-input"
            class="palette-input"
            type="text"
            placeholder="Search models…"
            aria-label="Search models"
            autocomplete="off"
            aria-activedescendant={matches().length > 0 ? `palette-option-${index()}` : undefined}
            ref={inputEl}
            value={query()}
            onInput={(event) => {
              setQuery(event.currentTarget.value);
              setIndex(0);
            }}
          />
          <ul id="palette-list" class="palette-list" role="listbox" aria-label="Models">
            <For each={matches()}>
              {(model, position) => (
                <li
                  id={`palette-option-${position()}`}
                  class="palette-item"
                  classList={{ active: position() === index() }}
                  role="option"
                  aria-selected={position() === index() ? 'true' : 'false'}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    choose(position());
                  }}
                >
                  <span>{model.name}</span>
                  <span class="palette-meta">
                    {model.params} · {model.approxSize}
                  </span>
                </li>
              )}
            </For>
          </ul>
          <p class="palette-hint muted small">↑↓ to move · Enter to open · Esc to close</p>
        </div>
      </div>
    </Show>
  );

  root.replaceChildren();
  render(() => <Palette />, root);
}

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function mountInstall(root: HTMLElement): void {
  const [visible, setVisible] = createSignal(false);
  let installPrompt: InstallPromptEvent | null = null;

  const promptInstall = (): void => {
    void (async () => {
      if (!installPrompt) return;
      await installPrompt.prompt();
      await installPrompt.userChoice.catch(() => null);
      installPrompt = null;
      setVisible(false);
    })();
  };

  onMount(() => {
    const onPrompt = (event: Event): void => {
      event.preventDefault();
      installPrompt = event as InstallPromptEvent;
      setVisible(true);
    };
    const onInstalled = (): void => {
      installPrompt = null;
      setVisible(false);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    onCleanup(() => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    });
  });

  const InstallButton = () => (
    <Show when={visible()}>
      <button id="install" class="install-btn" type="button" aria-label="Install app" onClick={promptInstall}>
        Install
      </button>
    </Show>
  );

  root.replaceChildren();
  render(() => <InstallButton />, root);
}
