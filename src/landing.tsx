import { createEffect, createMemo, createSignal, For, onMount, Show } from 'solid-js';
import { render } from 'solid-js/web';
import { MODELS, REFERENCE_SCORES, type ModelInfo } from './models';
import { FilterBar } from './filter-bar';
import {
  EMPTY_FILTER,
  activeFilterCount,
  filterCounts,
  matchesFilter,
  type CatalogFilter,
} from './filters';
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

const referenceScore = (name: string): number | null => {
  const row = REFERENCE_SCORES.find(([label]) => label === name);
  return row ? Number(row[1]) : null;
};

const scoreBand = (score: number): 'high' | 'mid' | 'low' =>
  score >= 90 ? 'high' : score >= 60 ? 'mid' : 'low';

type EffectiveScore = {
  score: number;
  speed: number | null;
  source: 'yours' | 'reference';
  device: string | null;
};

const sizeMb = (model: ModelInfo): number => parseFloat(model.approxSize.replace(/[^\d.]/g, ''));
const paramCount = (params: string): number => {
  const value = parseFloat(params);
  return params.toUpperCase().endsWith('B') ? value * 1e9 : value * 1e6;
};

function Catalog(props: { api: LandingApi }) {
  const [sort, setSort] = createSignal<'size' | 'params' | 'score'>('score');
  const [ratedOnly, setRatedOnly] = createSignal(false);
  const [filter, setFilter] = createSignal<CatalogFilter>({ ...EMPTY_FILTER });
  const [cached, setCached] = createSignal<Record<string, { runtime: boolean; weights: boolean }>>({});
  const [ratings, setRatings] = createSignal<Record<string, 'up' | 'down' | null>>({});

  const effective = (model: ModelInfo): EffectiveScore | null => {
    const local = props.api.scoreFor(model.id);
    if (local) {
      return {
        score: local.score,
        speed: local.tokPerSec,
        source: 'yours',
        device: local.device ?? null,
      };
    }
    const reference = referenceScore(model.name);
    return reference === null
      ? null
      : { score: reference, speed: null, source: 'reference', device: null };
  };

  onMount(() => {
    void (async () => {
      const entries: Record<string, { runtime: boolean; weights: boolean }> = {};
      for (const model of MODELS) entries[model.id] = await props.api.cachedModelState(model.id);
      setCached(entries);
    })();
    const current: Record<string, 'up' | 'down' | null> = {};
    for (const model of MODELS) current[model.id] = props.api.ratingFor(model.id);
    setRatings(current);
  });

  const onDevice = (model: { id: string }): boolean => cached()[model.id]?.weights ?? false;

  const counts = createMemo(() => filterCounts(MODELS, filter(), onDevice));

  const updateFilter = (patch: Partial<CatalogFilter>): void => {
    setFilter((current) => ({ ...current, ...patch }));
  };

  const sorted = createMemo(() => {
    const list = MODELS.filter(
      (model) =>
        (!ratedOnly() || ratings()[model.id]) &&
        matchesFilter(model, filter(), { onDevice: onDevice(model) }),
    );
    const score = (model: ModelInfo): number => effective(model)?.score ?? -1;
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
    let best: { id: string; name: string; score: number; speed: number | null } | null = null;
    for (const model of MODELS) {
      const entry = effective(model);
      if (!entry) continue;
      if (!best || entry.score > best.score) {
        best = { id: model.id, name: model.name, score: entry.score, speed: entry.speed };
      }
    }
    return best;
  });

  const ranking = createMemo(() =>
    MODELS.flatMap((model) => {
      const entry = effective(model);
      return entry ? [{ id: model.id, name: model.name, ...entry }] : [];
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
        <div class="section-head-body">
          <div>
            <h2>Models</h2>
            <p>Open weights, ONNX-ready, cached by your browser. Sorted by measured score.</p>
            <p class="legend">
              0-100 on three fixed prompts. “yours” is this device; otherwise the project's
              reference run on the same bench.
            </p>
          </div>
          <div class="catalog-controls">
            <button
              id="filter-rated"
              class="text-btn"
              type="button"
              aria-pressed={ratedOnly() ? 'true' : 'false'}
              onClick={() => setRatedOnly((value) => !value)}
            >
              {ratedOnly() ? 'Rated only' : 'All models'}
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
      <FilterBar
        filter={filter()}
        counts={counts()}
        onChange={updateFilter}
        idPrefix="catalog"
      />
      <Show when={topModel()}>
        {(top) => (
          <p class="catalog-ranking" id="catalog-ranking">
            Highest score: <a href={`/models/${top().id}`}>{top().name}</a>, {top().score}/100
            {top().speed === null
              ? ' on the reference run.'
              : ` at ${top().speed!.toFixed(1)} tok/s on this device.`}{' '}
            <a href="#ranking">See the full ranking</a>.
          </p>
        )}
      </Show>
      <div class="catalog-grid" id="model-grid" data-sort={sort()}>
        <For each={sorted()}>
          {(model) => {
            const entry = () => effective(model);
            return (
              <a class="catalog-card" href={`/models/${model.id}`}>
                <div class="catalog-top">
                  <h3>{model.name}</h3>
                  <span class="catalog-top-right">
                    {badgeText(model.id) && <span class="catalog-cache">{badgeText(model.id)}</span>}
                    <span class="catalog-size">{model.approxSize}</span>
                  </span>
                </div>
                <Show
                  when={entry()}
                  fallback={<p class="catalog-score muted small">not scored yet</p>}
                >
                  {(data) => (
                    <>
                      <p class="catalog-score" data-band={scoreBand(data().score)}>
                        <span class="score-value">{data().score}</span>
                        <span class="score-unit">/100</span>
                        <span class="score-source">{data().source}</span>
                        <Show when={data().speed !== null}>
                          <span class="score-speed">{data().speed!.toFixed(1)} tok/s</span>
                        </Show>
                      </p>
                      <div class="score-meter" data-band={scoreBand(data().score)} aria-hidden="true">
                        <span style={{ width: `${data().score}%` }} />
                      </div>
                    </>
                  )}
                </Show>
                <p class="catalog-desc">{model.note}</p>
                <dl class="catalog-specs">
                  <div class="catalog-spec">
                    <dt>Good at</dt>
                    <dd>{model.goodAt}</dd>
                  </div>
                  <div class="catalog-spec">
                    <dt>Not for</dt>
                    <dd>{model.notFor}</dd>
                  </div>
                </dl>
                <Show
                  when={latestUse().get(model.id)}
                  fallback={<p class="catalog-used">Not run here yet</p>}
                >
                  {(use) => (
                    <p class="catalog-used">Last run {props.api.relativeTime(use().at)}</p>
                  )}
                </Show>
                <div class="catalog-foot">
                  <span>{model.params} · {model.license}</span>
                  <span class="catalog-arrow">→</span>
                </div>
              </a>
            );
          }}
        </For>
      </div>
      <Show when={sorted().length === 0}>
        <p class="muted small" id="catalog-empty">
          {activeFilterCount(filter()) > 0 || ratedOnly()
            ? 'No models match these filters yet.'
            : 'No rated models yet - rate one in the playground.'}
        </p>
      </Show>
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
          <caption class="mono-label">Ranking, highest score first</caption>
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Score</th>
              <th scope="col">Speed</th>
              <th scope="col">Ran on</th>
            </tr>
          </thead>
          <tbody>
            <For each={ranking()}>
              {(entry) => (
                <tr>
                  <th scope="row">
                    <a href={`/models/${entry.id}`}>{entry.name}</a>
                  </th>
                  <td class="table-score" data-band={scoreBand(entry.score)}>{entry.score}/100</td>
                  <td>{entry.speed === null ? '-' : `${entry.speed.toFixed(1)} tok/s`}</td>
                  <td>
                    {entry.source === 'yours'
                      ? `${entry.device ?? 'this device'} (yours)`
                      : 'reference run'}
                  </td>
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
                  <td class="table-score" data-band={effective(model) ? scoreBand(effective(model)!.score) : undefined}>{effective(model)?.score ?? '-'}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </>
  );
}

function HeroBoard(props: { api: LandingApi }) {
  const rows = createMemo(() =>
    MODELS.flatMap((model) => {
      const local = props.api.scoreFor(model.id);
      if (local) {
        return [{ id: model.id, name: model.name, score: local.score }];
      }
      const reference = referenceScore(model.name);
      return reference === null ? [] : [{ id: model.id, name: model.name, score: reference }];
    })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6),
  );

  return (
    <>
      <div class="hero-board-head">
        <span>Top scores</span>
        <a href="#ranking">Full ranking</a>
      </div>
      <ol class="hero-board-list">
        <For each={rows()}>
          {(row, index) => (
            <li>
              <span class="board-rank">{index() + 1}</span>
              <span class="board-model">
                <span class="board-name">
                  <a href={`/models/${row.id}`}>{row.name}</a>
                </span>
                <span class="board-meter" data-band={scoreBand(row.score)} aria-hidden="true">
                  <span style={{ width: `${row.score}%` }} />
                </span>
              </span>
              <span class="board-score" data-band={scoreBand(row.score)}>{row.score}</span>
            </li>
          )}
        </For>
      </ol>
      <p class="hero-board-foot">
        Reference runs from the project’s test machine. Benchmark a model and your score replaces
        it here.
      </p>
    </>
  );
}

export function mountHeroBoard(root: HTMLElement, api: LandingApi): void {
  root.replaceChildren();
  render(() => <HeroBoard api={api} />, root);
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
