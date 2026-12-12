import { createSignal, For, Show } from 'solid-js';
import { ThumbDown, ThumbUp } from './icons';
import { render } from 'solid-js/web';

interface Message {
  role: 'user' | 'assistant' | 'system';
  text: string;
}

export interface ChatCallbacks {
  onSuggestion: (text: string) => void;
  onCopy: (text: string) => void;
  onEvaluate: (prompt: string, reply: string, vote: 'up' | 'down') => void;
}

export interface ChatHandle {
  addUser: (text: string) => void;
  addSystem: (text: string) => void;
  startAssistant: () => void;
  pushToken: (text: string) => void;
  endAssistant: () => void;
  fail: (message: string) => void;
  clear: () => void;
}

const SUGGESTIONS: [string, string][] = [
  ['Explain what a token is', 'Explain what a token is, in two sentences.'],
  ['Haiku about tiny models', 'Write a haiku about tiny models running on a laptop.'],
  ['Why browser models are private', 'Summarize why running models in the browser is private.'],
];

export function mountChat(root: HTMLElement, callbacks: ChatCallbacks): ChatHandle {
  const [messages, setMessages] = createSignal<Message[]>([]);
  const [streaming, setStreaming] = createSignal(false);
  const [actionsFor, setActionsFor] = createSignal<number | null>(null);
  const [copyLabel, setCopyLabel] = createSignal('copy');
  const [votes, setVotes] = createSignal<Record<number, 'up' | 'down'>>({});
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
          <p class="chat-empty-title">Nothing leaves this tab.</p>
          <p class="muted small">Load a model, then try one of these:</p>
          <div class="suggestions">
            <For each={SUGGESTIONS}>
              {([label, prompt]) => (
                <button type="button" class="suggestion" onClick={() => callbacks.onSuggestion(prompt)}>
                  {label}
                </button>
              )}
            </For>
          </div>
        </div>
      </Show>
      <For each={messages()}>
        {(message, index) => (
          <div class={`msg ${message.role}`}>
            <Show when={message.role !== 'system'}>
              <span class="msg-who">{message.role === 'user' ? 'You' : 'Model'}</span>
            </Show>
            <div
              class={`bubble ${message.role}`}
              classList={{
                streaming:
                  streaming() && index() === messages().length - 1 && message.role === 'assistant',
              }}
            >
              {message.text}
            </div>
            <Show when={actionsFor() === index() && message.role === 'assistant'}>
              <div class="reply-actions">
                <button
                  class="copy-btn"
                  type="button"
                  onClick={() => {
                    callbacks.onCopy(message.text);
                    setCopyLabel('copied');
                    window.setTimeout(() => setCopyLabel('copy'), 1500);
                  }}
                >
                  {copyLabel()}
                </button>
                <button
                  class="text-btn"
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
                  class="text-btn"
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
    },
    pushToken: (text) => {
      setMessages((list) =>
        list.map((message, index) =>
          index === list.length - 1 ? { ...message, text: message.text + text } : message,
        ),
      );
      scrollToEnd();
    },
    endAssistant: () => {
      setStreaming(false);
      setActionsFor(messages().length - 1);
      root.setAttribute('aria-busy', 'false');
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
    },
    clear: () => {
      setMessages([]);
      setStreaming(false);
      setActionsFor(null);
      setVotes({});
      if (jump) jump.hidden = true;
      root.setAttribute('aria-busy', 'false');
    },
  };
}