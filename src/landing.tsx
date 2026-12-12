import { createEffect, createMemo, createSignal, For, onMount, Show } from 'solid-js';
import { render } from 'solid-js/web';
import { MODELS, type ModelInfo } from './models';
import type { BenchmarkEntry, EvalEntry } from './types';

export interface ActivityApi {
  readBenchmarks: () => BenchmarkEntry[];
  relativeTime: (at: number) => string;
}

export interface LandingApi {
  readBenchmarks: () => BenchmarkEntry[];
  readEvals: () => EvalEntry[];
  ratingFor: (modelId: string) => 'up' | 'down' | null;
  scoreFor: (modelId: string) => { score: number; tokPerSec: number; at: number; device?: string } | null;
  cachedModelState: (modelId: string) => Promise<{ runtime: boolean; weights: boolean }>;
  relativeTime: (at: number) => string;
}

const sizeMb = (model: ModelInfo): number => parseFloat(model.approxSize.replace(/[^\d.]/g, ''));
const paramCount = (params: string): number => {
  const value = parseFloat(params);
  return params.toUpperCase().endsWith('B') ? value * 1e9 : value * 1e6;
};

function Catalog(props: { api: LandingApi }) {
  const [sort, setSort] = createSignal<'size' | 'params' | 'score'>('size');
  const [filter, setFilter] = createSignal<'all' | 'rated'>('all');
  const [cached, setCached] = createSignal<Record<string, { runtime: boolean; weights: boolean }>>({});
  const [ratings, setRatings] = createSignal<Record<string, 'up' | 'down' | null>>({});

  onMount(() => {
    if (MODELS.some((model) => props.api.scoreFor(model.id))) setSort('score');
    void (async () => {
      const entries: Record<string, { runtime: boolean; weights: boolean }> = {};
      for (const model of MODELS) entries[model.id] = await props.api.cachedModelState(model.id);
      setCached(entries);
    })();
    const current: Record<string, 'up' | 'down' | null> = {};
    for (const model of MODELS) current[model.id] = props.api.ratingFor(model.id);
    setRatings(current);
  });

  const sorted = createMemo(() => {
    const list = MODELS.filter((model) => filter() === 'all' || ratings()[model.id]);
    const score = (model: ModelInfo): number => props.api.scoreFor(model.id)?.score ?? -1;
    return [...list].sort((a, b) =>
      sort() === 'score'
        ? score(b) - score(a)
        : sort() === 'size'
          ? sizeMb(a) - sizeMb(b)
          : paramCount(a.params) - paramCount(b.params),
    );
  });

  const latestUse = createMemo(() => {
    const map = new Map<string, BenchmarkEntry>();
    for (const entry of props.api.readBenchmarks()) {
      const previous = map.get(entry.model);
      if (!previous || entry.at > previous.at) map.set(entry.model, entry);
    }
    return map;
  });

  const topModel = createMemo(() => {
    let best: { id: string; name: string; score: number; speed: number } | null = null;
    for (const model of MODELS) {
      const entry = props.api.scoreFor(model.id);
      if (!entry) continue;
      if (!best || entry.score > best.score) {
        best = { id: model.id, name: model.name, score: entry.score, speed: entry.tokPerSec };
      }
    }
    return best;
  });

  const ranking = createMemo(() =>
    MODELS.flatMap((model) => {
      const entry = props.api.scoreFor(model.id);
      return entry
        ? [{ id: model.id, name: model.name, score: entry.score, speed: entry.tokPerSec, device: entry.device ?? '?' }]
        : [];
    }).sort((a, b) => b.score - a.score),
  );

  const stats = createMemo(() => {
    const cachedCount = Object.values(cached()).filter((state) => state.weights).length;
    const rated = Object.values(ratings()).filter(Boolean).length;
    const evals = props.api.readEvals();
    const up = evals.filter((entry) => entry.vote === 'up').length;
    const speeds = props.api.readBenchmarks().map((entry) => entry.tokPerSec);
    const best = speeds.length > 0 ? Math.max(...speeds) : null;
    const parts = [`${MODELS.length} models`];
    if (cachedCount > 0) parts.push(`${cachedCount} cached`);
    if (rated > 0) parts.push(`${rated} rated`);
    if (evals.length > 0) parts.push(`evals ${up} up/${evals.length - up} down`);
    if (best !== null) parts.push(`best ${best.toFixed(1)} tok/s`);
    return parts.length > 1 ? parts.join(' · ') : '';
  });

  const badgeText = (modelId: string): string | null => {
    const state = cached()[modelId];
    if (!state?.weights) return null;
    return state.runtime ? 'cached' : 'weights cached';
  };

  return (
    <>
      <div class="section-head reveal">
        <span class="section-index">01</span>
        <div class="section-head-body">
          <div>
            <h2>Models</h2>
            <p>Open weights, ONNX-ready, cached by your browser. Pick one to run it.</p>
          </div>
          <div class="catalog-controls">
            <button
              id="filter-rated"
              class="text-btn"
              type="button"
              aria-pressed={filter() === 'rated' ? 'true' : 'false'}
              onClick={() => setFilter(filter() === 'all' ? 'rated' : 'all')}
            >
              {filter() === 'all' ? 'All models' : 'Rated only'}
            </button>
            <button
              id="sort-models"
              class="text-btn"
              type="button"
              onClick={() =>
                setSort(sort() === 'size' ? 'params' : sort() === 'params' ? 'score' : 'size')
              }
            >
              Sort: {sort()}
            </button>
          </div>
        </div>
      </div>
      <Show when={topModel()}>
        {(top) => (
          <p class="catalog-ranking" id="catalog-ranking">
            Top score: <a href={`/models/${top().id}`}>{top().name}</a> · {top().score}/100 ·{' '}
            {top().speed.toFixed(1)} tok/s · <a href="#ranking">ranking ↓</a>
          </p>
        )}
      </Show>
      <div class="catalog-grid" id="model-grid" data-sort={sort()}>
        <For each={sorted()}>
          {(model) => (
            <a class="catalog-card" href={`/models/${model.id}`}>
              <div class="catalog-top">
                <h3>{model.name}</h3>
                <span class="catalog-top-right">
                  {badgeText(model.id) && <span class="catalog-cache">{badgeText(model.id)}</span>}
                  <span class="catalog-size">{model.approxSize}</span>
                </span>
              </div>
              <Show
                when={props.api.scoreFor(model.id)}
                fallback={<p class="catalog-score muted small">not scored yet</p>}
              >
                {(entry) => (
                  <p class="catalog-score">
                    <span class="score-value">{entry().score}</span>
                    <span class="score-unit">/100</span>
                    <span class="score-speed">{entry().tokPerSec.toFixed(1)} tok/s</span>
                  </p>
                )}
              </Show>
              <p class="catalog-desc">{model.note}</p>
              <div class="catalog-specs">
                <p class="catalog-spec">
                  <span class="spec-label">Good at</span>
                  <span>{model.goodAt}</span>
                </p>
                <p class="catalog-spec">
                  <span class="spec-label">Not for</span>
                  <span>{model.notFor}</span>
                </p>
              </div>
              <p class="catalog-used">
                Last used: {latestUse().get(model.id) ? props.api.relativeTime(latestUse().get(model.id)!.at) : 'never'}
              </p>

              <div class="catalog-foot">
                <span>
                  {model.params} · {model.license}
                </span>
                <span class="catalog-arrow">→</span>
              </div>
            </a>
          )}
        </For>
      </div>
      <p class="muted small" id="catalog-empty" hidden={sorted().length > 0}>
        No rated models yet - rate one in the playground.
      </p>
      <p class="catalog-stats" id="catalog-stats" hidden={stats() === ''}>
        {stats()}
      </p>
      <div class="table-wrap" id="ranking">
        <Show
          when={ranking().length > 0}
          fallback={
            <p class="muted small" id="ranking-empty">
              No scores yet - run a benchmark in the playground.
            </p>
          }
        >
        <table class="compare-table ranking-table">
          <caption class="mono-label">Ranking · measured on this device</caption>
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Score</th>
              <th scope="col">Speed</th>
              <th scope="col">Backend</th>
            </tr>
          </thead>
          <tbody>
            <For each={ranking()}>
              {(entry) => (
                <tr>
                  <th scope="row">
                    <a href={`/models/${entry.id}`}>{entry.name}</a>
                  </th>
                  <td>{entry.score}/100</td>
                  <td>{entry.speed.toFixed(1)} tok/s</td>
                  <td>{entry.device.toUpperCase()}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
        </Show>
      </div>
      <div class="table-wrap">
        <table class="compare-table catalog-compare">
          <caption class="mono-label">Compare</caption>
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Params</th>
              <th scope="col">Download</th>
              <th scope="col">License</th>
              <th scope="col">Good at</th>
              <th scope="col">Not for</th>
              <th scope="col">Score</th>
            </tr>
          </thead>
          <tbody id="compare-body">
            <For each={sorted()}>
              {(model) => (
                <tr>
                  <th scope="row">
                    <a href={`/models/${model.id}`}>{model.name}</a>
                  </th>
                  <td>{model.params}</td>
                  <td>{model.approxSize}</td>
                  <td>{model.license}</td>
                  <td>{model.goodAt}</td>
                  <td>{model.notFor}</td>
                  <td>{props.api.scoreFor(model.id)?.score ?? '-'}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </>
  );
}

export function mountCatalog(root: HTMLElement, api: LandingApi): void {
  root.replaceChildren();
  render(() => <Catalog api={api} />, root);
}

function Activity(props: { api: ActivityApi; root: HTMLElement }) {
  const [entries, setEntries] = createSignal<{ model: string; entry: BenchmarkEntry }[]>([]);
  const [expanded, setExpanded] = createSignal(false);

  onMount(() => {
    const latest = new Map<string, BenchmarkEntry>();
    for (const entry of props.api.readBenchmarks()) {
      const previous = latest.get(entry.model);
      if (!previous || entry.at > previous.at) latest.set(entry.model, entry);
    }
    setEntries(
      [...latest.entries()]
        .map(([model, entry]) => ({ model, entry }))
        .sort((a, b) => b.entry.at - a.entry.at),
    );
  });

  const max = 3;

  createEffect(() => {
    props.root.hidden = entries().length === 0;
  });

  return (
    <>
      <span class="mono-label">On this device</span>
      <ul class="activity-list" id="activity-list">
        <For each={entries()}>
          {(item, index) => (
            <li hidden={!expanded() && index() >= max}>
              <a href={`/playground?model=${encodeURIComponent(item.model)}`}>
                {MODELS.find((model) => model.id === item.model)?.name ?? item.model}
              </a>
              <span>
                {item.entry.tokPerSec.toFixed(1)} tok/s · {item.entry.kind ?? 'chat'} ·{' '}
                {item.entry.device.toUpperCase()} · {props.api.relativeTime(item.entry.at)}
              </span>
            </li>
          )}
        </For>
      </ul>
      {entries().length > max && !expanded() && (
        <button
          id="activity-more"
          class="text-btn"
          type="button"
          onClick={() => setExpanded(true)}
        >
          +{entries().length - max} more
        </button>
      )}
    </>
  );
}

export function mountActivity(root: HTMLElement, api: ActivityApi): void {
  root.replaceChildren();
  render(() => <Activity api={api} root={root} />, root);
}
