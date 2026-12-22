import { createSignal, For, Show } from 'solid-js';
import { Check, Copy, Regenerate, ThumbDown, ThumbUp } from './icons';
import { render } from 'solid-js/web';
import type { RunSummary } from './types';

interface Message {
  role: 'user' | 'assistant' | 'system';
  text: string;
  /** Present only when this tab measured the run that produced the answer. */
  run?: RunSummary;
}

export interface ChatCallbacks {
  onSuggestion: (text: string) => void;
  onCopy: (text: string) => void;
  onEvaluate: (prompt: string, reply: string, vote: 'up' | 'down') => void;
  onRegenerate: () => void;
  onPdfTools: () => void;
}

export interface ChatHandle {
  addUser: (text: string) => void;
  addSystem: (text: string) => void;
  startAssistant: () => void;
  pushToken: (text: string) => void;
  endAssistant: (run?: RunSummary) => void;
  fail: (message: string) => void;
  clear: () => void;
  load: (messages: Message[]) => void;
  rewindAssistant: () => string;
}

const SUGGESTIONS: [string, string][] = [
  ['Explain a token', 'Explain what a token is, in two sentences.'],
  ['Write a haiku', 'Write a haiku about tiny models running on a laptop.'],
  ['Why this is private', 'Summarize why running models in the browser is private.'],
  ['Draft a short email', 'Draft a two-sentence email asking a teammate for a code review.'],
];

export function mountChat(root: HTMLElement, callbacks: ChatCallbacks): ChatHandle {
  const [messages, setMessages] = createSignal<Message[]>([]);
  const [streaming, setStreaming] = createSignal(false);
  const [actionsFor, setActionsFor] = createSignal<number | null>(null);
  const [copiedFor, setCopiedFor] = createSignal<number | null>(null);
  const [votes, setVotes] = createSignal<Record<number, 'up' | 'down'>>({});
  const [openRun, setOpenRun] = createSignal<number | null>(null);
  const jump = document.querySelector<HTMLButtonElement>('#jump');

  const nearBottom = (): boolean => root.scrollHeight - root.scrollTop - root.clientHeight < 90;
  const scrollToEnd = (force = false): void => {
    if (force || nearBottom()) root.scrollTop = root.scrollHeight;
  };

  root.addEventListener('scroll', () => {
    if (jump) jump.hidden = nearBottom() || root.scrollHeight <= root.clientHeight + 10;
  });
  jump?.addEventListener('click', () => {
    jump.hidden = true;
    scrollToEnd(true);
  });

  const lastUserPrompt = (): string => {
    const list = messages();
    for (let index = list.length - 1; index >= 0; index -= 1) {
      if (list[index].role === 'user') return list[index].text;
    }
    return '';
  };

  const Chat = () => (
    <>
      <Show when={messages().length === 0}>
        <div class="chat-empty" id="chat-empty">
          <p class="chat-empty-title">Ask something small.</p>
          <p class="chat-empty-sub">It runs in this tab. Nothing is uploaded.</p>
          <div class="suggestions">
            <For each={SUGGESTIONS}>
              {([label, prompt]) => (
                <button type="button" class="suggestion" onClick={() => callbacks.onSuggestion(prompt)}>
                  <span>{label}</span>
                  <svg
                    class="suggestion-arrow"
                    viewBox="0 0 24 24"
                    width="12"
                    height="12"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h13M12 5.5 18.5 12 12 18.5" />
                  </svg>
                </button>
              )}
            </For>
          </div>
          <div class="empty-pdf">
            <span class="empty-pdf-label">Or work on a document</span>
            <button type="button" class="empty-pdf-btn" onClick={() => callbacks.onPdfTools()}>
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20.5 11.5 12 20a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.9 1.9 0 0 1-2.6-2.6l7.7-7.7" />
              </svg>
              <span>PDF tools</span>
              <span class="empty-pdf-note">redact, OCR, split · never uploaded</span>
            </button>
          </div>
        </div>
      </Show>
      <For each={messages()}>
        {(message, index) => (
          <div class={`msg ${message.role}`}>
            <div
              class={`bubble ${message.role}`}
              classList={{
                streaming:
                  streaming() && index() === messages().length - 1 && message.role === 'assistant',
              }}
            >
              {message.text}
            </div>
            <Show when={message.run && message.role === 'assistant'}>
              <div class="run-inspector">
                <button
                  class="run-chip"
                  type="button"
                  aria-expanded={openRun() === index()}
                  aria-controls={`run-stages-${index()}`}
                  onClick={() =>
                    setOpenRun((current) => (current === index() ? null : index()))
                  }
                >
                  <span class="run-chip-speed">{message.run!.tokPerSec.toFixed(1)}</span>
                  <span class="run-chip-unit">tok/s</span>
                  <span class="run-chip-meta">
                    {message.run!.device === 'webgpu' ? 'WebGPU' : 'CPU'} · {message.run!.tokens}{' '}
                    tok · {(message.run!.ms / 1000).toFixed(1)}s
                  </span>
                </button>
                <Show when={openRun() === index()}>
                  <div class="run-stages" id={`run-stages-${index()}`}>
                    <For each={message.run!.stages}>
                      {(stage) => (
                        <div class="run-stage">
                          <span class="run-stage-label">{stage.label}</span>
                          <span class="run-stage-ms">{stage.ms.toFixed(0)} ms</span>
                        </div>
                      )}
                    </For>
                    <p class="run-artifact">{message.run!.artifact}</p>
                  </div>
                </Show>
              </div>
            </Show>
            <Show when={actionsFor() === index() && message.role === 'assistant'}>
              <div class="reply-actions">
                <button
                  class="icon-btn"
                  type="button"
                  aria-label={copiedFor() === index() ? 'Copied' : 'Copy reply'}
                  onClick={() => {
                    callbacks.onCopy(message.text);
                    setCopiedFor(index());
                    window.setTimeout(() => setCopiedFor(null), 1500);
                  }}
                >
                  <Show when={copiedFor() === index()} fallback={<Copy />}>
                    <Check />
                  </Show>
                </button>
                <button
                  class="icon-btn"
                  type="button"
                  aria-label="Good reply"
                  aria-pressed={votes()[index()] === 'up' ? 'true' : 'false'}
                  onClick={() => {
                    setVotes((current) => ({ ...current, [index()]: 'up' }));
                    callbacks.onEvaluate(lastUserPrompt(), message.text, 'up');
                  }}
                >
                  <ThumbUp />
                </button>
                <button
                  class="icon-btn"
                  type="button"
                  aria-label="Bad reply"
                  aria-pressed={votes()[index()] === 'down' ? 'true' : 'false'}
                  onClick={() => {
                    setVotes((current) => ({ ...current, [index()]: 'down' }));
                    callbacks.onEvaluate(lastUserPrompt(), message.text, 'down');
                  }}
                >
                  <ThumbDown />
                </button>
                <button
                  class="icon-btn"
                  type="button"
                  aria-label="Regenerate reply"
                  onClick={() => callbacks.onRegenerate()}
                >
                  <Regenerate />
                </button>
              </div>
            </Show>
          </div>
        )}
      </For>
    </>
  );

  root.replaceChildren();
  render(() => <Chat />, root);

  const append = (message: Message): void => {
    setMessages((list) => [...list, message]);
    queueMicrotask(() => scrollToEnd(true));
  };

  return {
    addUser: (text) => append({ role: 'user', text }),
    addSystem: (text) => append({ role: 'system', text }),
    startAssistant: () => {
      append({ role: 'assistant', text: '' });
      setStreaming(true);
      root.setAttribute('aria-busy', 'true');
      // Do not announce every token; announce the finished answer once.
      root.setAttribute('aria-live', 'off');
    },
    pushToken: (text) => {
      setMessages((list) =>
        list.map((message, index) =>
          index === list.length - 1 ? { ...message, text: message.text + text } : message,
        ),
      );
      scrollToEnd();
    },
    endAssistant: (run) => {
      setStreaming(false);
      if (run) {
        setMessages((list) =>
          list.map((entry, index) =>
            index === list.length - 1 && entry.role === 'assistant' ? { ...entry, run } : entry,
          ),
        );
      }
      setActionsFor(messages().length - 1);
      root.setAttribute('aria-busy', 'false');
      root.setAttribute('aria-live', 'polite');
    },
    fail: (message) => {
      setStreaming(false);
      setMessages((list) =>
        list.map((entry, index) =>
          index === list.length - 1 && entry.role === 'assistant' && entry.text === ''
            ? { ...entry, text: `Error: ${message}` }
            : entry,
        ),
      );
      root.setAttribute('aria-busy', 'false');
      root.setAttribute('aria-live', 'polite');
    },
    clear: () => {
      setMessages([]);
      setStreaming(false);
      setActionsFor(null);
      setCopiedFor(null);
      setVotes({});
      setOpenRun(null);
      if (jump) jump.hidden = true;
      root.setAttribute('aria-busy', 'false');
      root.setAttribute('aria-live', 'polite');
    },
    load: (list) => {
      setMessages(list.map((message) => ({ role: message.role, text: message.text })));
      setStreaming(false);
      setActionsFor(null);
      setCopiedFor(null);
      setVotes({});
      setOpenRun(null);
      if (jump) jump.hidden = true;
      root.setAttribute('aria-busy', 'false');
      root.setAttribute('aria-live', 'polite');
      queueMicrotask(() => scrollToEnd(true));
    },
    rewindAssistant: () => {
      const list = messages();
      const trimmed =
        list.length > 0 && list[list.length - 1].role === 'assistant' ? list.slice(0, -1) : list;
      setMessages(trimmed);
      setStreaming(false);
      setActionsFor(null);
      setCopiedFor(null);
      setOpenRun(null);
      const prompt = [...trimmed].reverse().find((entry) => entry.role === 'user')?.text ?? '';
      return prompt;
    },
  };
}
