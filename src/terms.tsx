import { For, Show } from 'solid-js';
import { render } from 'solid-js/web';
import { TERMS_FOOT, TERMS_LEDE, TERMS_SECTIONS } from './terms-data';

function Terms() {
  return (
    <div class="privacy-page">
      <a class="back-link" href="/">
        ← tinymodel.stream
      </a>
      <h1>Terms, in plain words</h1>
      <p class="privacy-lede">{TERMS_LEDE}</p>

      <div class="privacy-actions">
        <a class="btn ghost" href="/privacy">
          What is stored
        </a>
        <a class="btn ghost" href="/tasks">
          PDF tasks
        </a>
      </div>

      <For each={TERMS_SECTIONS}>
        {(section) => (
          <>
            <h2>{section.heading}</h2>
            <For each={section.paragraphs}>{(text) => <p>{text}</p>}</For>
            <Show when={section.bullets && section.bullets.length > 0}>
              <ul class="privacy-list">
                <For each={section.bullets}>{(text) => <li>{text}</li>}</For>
              </ul>
            </Show>
          </>
        )}
      </For>

      <p class="privacy-foot">{TERMS_FOOT}</p>
    </div>
  );
}

export function renderTermsPage(root: HTMLElement): void {
  // A prerendered response may already occupy the root.
  root.replaceChildren();
  render(() => <Terms />, root);
}
