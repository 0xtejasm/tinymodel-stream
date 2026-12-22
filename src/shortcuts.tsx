import { createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { render } from 'solid-js/web';

interface ShortcutItem {
  keys: string[];
  label: string;
}

interface ShortcutGroup {
  title: string;
  items: ShortcutItem[];
}

// Only shortcuts that exist. If a binding is added or removed, change it here
// in the same commit; the shortcut map is a promise about what the app does.
const GROUPS: ShortcutGroup[] = [
  {
    title: 'Anywhere',
    items: [
      { keys: ['?'], label: 'Show this shortcut map' },
      { keys: ['Esc'], label: 'Close a panel, sheet or dialog' },
      { keys: ['⌘', 'K'], label: 'Search models (Ctrl K outside a Mac)' },
    ],
  },
  {
    title: 'Chat',
    items: [
      { keys: ['/'], label: 'Focus the message box' },
      { keys: ['Enter'], label: 'Send the message' },
      { keys: ['Shift', 'Enter'], label: 'Start a new line' },
    ],
  },
];

export function mountShortcuts(
  root: HTMLElement,
  triggers: Array<HTMLElement | null>,
): void {
  const trigger = triggers.find((element): element is HTMLElement => element !== null) ?? null;
  const [open, setOpen] = createSignal(false);
  let boxEl: HTMLDivElement | undefined;

  const isTyping = (target: EventTarget | null): boolean => {
    const element = target as HTMLElement | null;
    if (!element) return false;
    return (
      element.tagName === 'INPUT' ||
      element.tagName === 'TEXTAREA' ||
      element.tagName === 'SELECT' ||
      element.isContentEditable === true
    );
  };

  const show = (): void => {
    setOpen(true);
    queueMicrotask(() => boxEl?.focus());
  };

  const close = (): void => {
    setOpen(false);
    trigger?.focus();
  };

  onMount(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape' && open()) {
        event.preventDefault();
        close();
        return;
      }
      if (event.key === 'Tab' && open() && boxEl) {
        // Keep Tab inside the dialog while it is modal.
        const focusables = boxEl.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (event.shiftKey && (document.activeElement === first || document.activeElement === boxEl)) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
        return;
      }
      // `?` is Shift+/ on a US keyboard; some layouts report the physical
      // slash with shift instead, so accept both. It is a typed character in a
      // field, so never steal it there.
      const helpKey =
        event.key === '?' || (event.key === '/' && event.shiftKey) || (event.code === 'Slash' && event.shiftKey);
      if (!helpKey || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping(event.target)) return;
      if (document.querySelector('dialog[open]') || document.querySelector('.palette:not(.shortcuts)')) return;
      event.preventDefault();
      if (open()) close();
      else show();
    };
    window.addEventListener('keydown', onKeyDown);
    onCleanup(() => window.removeEventListener('keydown', onKeyDown));
  });

  const onTrigger = (): void => show();
  for (const element of triggers) element?.addEventListener('click', onTrigger);
  onCleanup(() => {
    for (const element of triggers) element?.removeEventListener('click', onTrigger);
  });

  const View = () => (
    <Show when={open()}>
      <div
        class="palette shortcuts"
        id="shortcuts"
        role="presentation"
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
        <div
          class="palette-box shortcuts-box"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-title"
          tabindex="-1"
          ref={boxEl}
        >
          <div class="shortcuts-head">
            <h2 id="shortcuts-title">Keyboard shortcuts</h2>
            <button
              class="icon-btn"
              type="button"
              aria-label="Close shortcut map"
              onClick={close}
            >
              ✕
            </button>
          </div>
          <For each={GROUPS}>
            {(group) => (
              <section class="shortcuts-group">
                <h3 class="mono-label">{group.title}</h3>
                <dl class="shortcuts-list">
                  <For each={group.items}>
                    {(item) => (
                      <div class="shortcut-row">
                        <dt class="shortcut-keys">
                          <For each={item.keys}>
                            {(key) => <kbd>{key}</kbd>}
                          </For>
                        </dt>
                        <dd class="shortcut-label">{item.label}</dd>
                      </div>
                    )}
                  </For>
                </dl>
              </section>
            )}
          </For>
          <p class="palette-hint">
            Press <kbd>?</kbd> again to close.
          </p>
        </div>
      </div>
    </Show>
  );

  root.replaceChildren();
  render(() => <View />, root);
}
