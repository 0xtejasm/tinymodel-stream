import { createSignal, For, Show } from 'solid-js';
import { render } from 'solid-js/web';
import { canStoreActivity, openPrivacy } from './consent-store';
import { groupRecords, readRecords, type ConversationRecord } from './conversations';
import { ChevronLeft, Pencil, Plus, Trash } from './icons';
import { MODELS } from './models';

export interface HistoryRailCallbacks {
  onOpen: (id: string) => void;
  onNew: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export interface HistoryRailHandle {
  refresh: () => void;
  setActive: (id: string | null) => void;
}

function modelLabel(id: string): string {
  if (!id) return '';
  return MODELS.find((model) => model.id === id)?.name ?? id;
}

export function mountHistoryRail(
  root: HTMLElement,
  callbacks: HistoryRailCallbacks,
): HistoryRailHandle {
  const [records, setRecords] = createSignal<ConversationRecord[]>([]);
  const [activeId, setActiveId] = createSignal<string | null>(null);
  const [renamingId, setRenamingId] = createSignal<string | null>(null);
  const [enabled, setEnabled] = createSignal(canStoreActivity());

  const refresh = (): void => {
    const on = canStoreActivity();
    setEnabled(on);
    setRecords(on ? readRecords() : []);
    setRenamingId(null);
  };

  const commitRename = (id: string, value: string): void => {
    callbacks.onRename(id, value);
    setRenamingId(null);
  };

  const View = () => (
    <div class="history-rail-inner">
      <div class="history-rail-head">
        <span class="mono-label">History</span>
        <button
          class="icon-btn history-collapse"
          type="button"
          aria-label="Hide history"
          onClick={callbacks.onClose}
        >
          <ChevronLeft />
        </button>
      </div>

      <button class="history-new" type="button" onClick={callbacks.onNew}>
        <Plus />
        <span>New chat</span>
      </button>

      <Show
        when={enabled()}
        fallback={
          <div class="history-off-block">
            <p class="history-note">Local history is off. Chats are not saved.</p>
            <button class="link-btn" type="button" onClick={openPrivacy}>
              Turn on local history
            </button>
          </div>
        }
      >
        <Show
          when={records().length > 0}
          fallback={
            <p class="history-note history-empty">
              Chats you finish appear here, on this device.
            </p>
          }
        >
          <div class="history-groups">
            <For each={groupRecords(records())}>
              {(group) => (
                <section class="history-group">
                  <h3 class="history-group-label">{group.label}</h3>
                  <ul class="history-rail-list">
                    <For each={group.records}>
                      {(record) => (
                        <li class="history-item" classList={{ 'is-active': activeId() === record.id }}>
                          <Show
                            when={renamingId() === record.id}
                            fallback={
                              <button
                                class="history-item-title"
                                type="button"
                                aria-current={activeId() === record.id ? 'true' : undefined}
                                title={record.title}
                                onClick={() => callbacks.onOpen(record.id)}
                              >
                                <span class="history-item-name">{record.title}</span>
                                <Show when={modelLabel(record.model)}>
                                  <span class="history-item-model">{modelLabel(record.model)}</span>
                                </Show>
                              </button>
                            }
                          >
                            <input
                              class="history-rename"
                              type="text"
                              maxlength="80"
                              value={record.title}
                              aria-label="Conversation name"
                              ref={(el) => {
                                queueMicrotask(() => {
                                  el.focus();
                                  el.select();
                                });
                              }}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                  event.preventDefault();
                                  commitRename(record.id, event.currentTarget.value);
                                } else if (event.key === 'Escape') {
                                  event.preventDefault();
                                  setRenamingId(null);
                                }
                              }}
                              onBlur={(event) => commitRename(record.id, event.currentTarget.value)}
                            />
                          </Show>
                          <span class="history-item-actions">
                            <button
                              class="history-icon"
                              type="button"
                              aria-label={`Rename ${record.title}`}
                              onClick={() => setRenamingId(record.id)}
                            >
                              <Pencil />
                            </button>
                            <button
                              class="history-icon"
                              type="button"
                              aria-label={`Delete ${record.title}`}
                              onClick={() => callbacks.onDelete(record.id)}
                            >
                              <Trash />
                            </button>
                          </span>
                        </li>
                      )}
                    </For>
                  </ul>
                </section>
              )}
            </For>
          </div>
        </Show>
      </Show>
    </div>
  );

  root.replaceChildren();
  render(() => <View />, root);
  refresh();

  return { refresh, setActive: setActiveId };
}
