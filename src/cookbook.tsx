import { createMemo, createSignal, For, onMount, Show } from 'solid-js';
import { render } from 'solid-js/web';
import { MODELS, REFERENCE_SCORES } from './models';
import { RECIPES } from './recipes';
import { localCacheNames } from './consent-store';

// First slice of the SolidJS migration: the whole cookbook page lives here.
const RECIPE_FAV_KEY = 'tinymodel.recipeFavorites';
const LAST_RECIPE_KEY = 'tinymodel.lastRecipe';

function readFavorites(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECIPE_FAV_KEY) ?? '[]');
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

async function cachedModelIds(): Promise<Set<string>> {
  const ids = new Set<string>();
  if (!('caches' in window)) return ids;
  for (const name of await localCacheNames()) {
    const cache = await caches.open(name);
    for (const key of await cache.keys()) {
      if (!new URL(key.url).hostname.endsWith('huggingface.co')) continue;
      for (const model of MODELS) {
        if (key.url.includes(model.id)) ids.add(model.id);
      }
    }
  }
  return ids;
}

function Cookbook() {
  const [favorites, setFavorites] = createSignal<string[]>(readFavorites());
  const [cached, setCached] = createSignal<Set<string>>(new Set());
  const [onlyCached, setOnlyCached] = createSignal(false);
  const [lastUsed, setLastUsed] = createSignal<string | null>(
    localStorage.getItem(LAST_RECIPE_KEY),
  );

  onMount(() => {
    void cachedModelIds().then(setCached);
  });

  const visible = createMemo(() =>
    [...RECIPES]
      .filter((recipe) => !onlyCached() || cached().has(recipe.modelId))
      .sort((a, b) => Number(favorites().includes(b.task)) - Number(favorites().includes(a.task))),
  );

  const summary = createMemo(() => {
    const parts: string[] = [];
    if (favorites().length > 0) {
      parts.push(`${favorites().length} favorite${favorites().length === 1 ? '' : 's'}`);
    }
    const used = lastUsed();
    if (used) parts.push(`last used: ${used}`);
    return parts.join(' · ');
  });

  const toggleFavorite = (task: string): void => {
    const next = favorites().includes(task)
      ? favorites().filter((item) => item !== task)
      : [...favorites(), task];
    localStorage.setItem(RECIPE_FAV_KEY, JSON.stringify(next));
    setFavorites(next);
  };

  const rememberUse = (task: string): void => {
    localStorage.setItem(LAST_RECIPE_KEY, task);
    setLastUsed(task);
  };

  const copyPrompt = (prompt: string, button: HTMLButtonElement): void => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(prompt);
        button.textContent = 'Copied';
      } catch {
        button.textContent = 'Copy failed';
      }
      window.setTimeout(() => {
        button.textContent = 'Copy prompt';
      }, 1500);
    })();
  };

  return (
    <>
      <a class="back-link" href="/">← tinymodel.stream</a>
      <h1 class="detail-name">Prompt cookbook</h1>
      <p class="detail-note">
        Six jobs a tiny model can actually do. Each card names the model that fits best of our
        three and a starter prompt - paste your own text where it says &lt;...&gt;.
      </p>
      <div class="cookbook-controls">
        <button
          id="filter-cached"
          class="text-btn"
          type="button"
          aria-pressed={onlyCached() ? 'true' : 'false'}
          onClick={() => setOnlyCached(!onlyCached())}
        >
          {onlyCached() ? 'Cached models only' : 'All recipes'}
        </button>
      </div>
      <Show when={summary()}>
        <p class="cookbook-summary" id="cookbook-summary">
          {summary()}
        </p>
      </Show>
      <div class="recipe-grid" id="recipe-grid">
        <For each={visible()}>
          {(recipe) => {
            const model = () => MODELS.find((entry) => entry.id === recipe.modelId);
            const isFavorite = () => favorites().includes(recipe.task);
            return (
              <article class="recipe" data-task={recipe.task}>
                <div class="recipe-head">
                  <h2>{recipe.task}</h2>
                  <span class="recipe-head-right">
                    <a class="recipe-model" href={`/models/${recipe.modelId}`}>
                      {model()?.name ?? recipe.modelId}
                    </a>
                    <button
                      class="fav-btn"
                      type="button"
                      aria-pressed={isFavorite() ? 'true' : 'false'}
                      aria-label={`Favorite: ${recipe.task}`}
                      onClick={() => toggleFavorite(recipe.task)}
                    >
                      {isFavorite() ? '★' : '☆'}
                    </button>
                    <Show when={lastUsed() === recipe.task}>
                      <span class="recipe-last">last used</span>
                    </Show>
                  </span>
                </div>
                <pre class="recipe-prompt">{recipe.prompt}</pre>
                <p class="recipe-why">{recipe.why}</p>
                <div class="recipe-actions">
                  <a
                    class="text-btn"
                    href={`/playground?model=${encodeURIComponent(recipe.modelId)}&prompt=${encodeURIComponent(recipe.prompt)}`}
                    onClick={() => rememberUse(recipe.task)}
                  >
                    Try it ↗
                  </a>
                  <button
                    class="text-btn"
                    type="button"
                    onClick={(event) => copyPrompt(recipe.prompt, event.currentTarget)}
                  >
                    Copy prompt
                  </button>
                </div>
              </article>
            );
          }}
        </For>
      </div>
      <p class="muted small" id="cookbook-empty" hidden={visible().length > 0}>
        No recipes for cached models yet - run one in the playground first.
      </p>
      <p class="task-note">
        Working with a PDF instead?{' '}
        <a href="/tasks">Eleven local PDF tasks</a> - redact a page or a filing, flatten, OCR a
        scan or an invoice, extract text, pull or remove pages, rotate and reorder, split, and
        read offline. The file never leaves the tab.
      </p>
      <div class="table-wrap">
        <table class="compare-table score-table">
          <caption class="mono-label">Reference scores · CPU-only test machine, one run each</caption>
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Grounded score</th>
            </tr>
          </thead>
          <tbody>
            <For each={REFERENCE_SCORES}>
              {([name, score]) => (
                <tr>
                  <th scope="row">
                    <a href={`/models/${MODELS.find((entry) => entry.name === name)?.id ?? ''}`}>{name}</a>
                  </th>
                  <td>{score}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </>
  );
}

export function renderCookbook(root: HTMLElement): void {
  // A prerendered response may already occupy the root.
  root.replaceChildren();
  render(() => <Cookbook />, root);
}
