import { createMemo, createSignal, For, onCleanup, onMount, Show } from 'solid-js';
import { ThumbDown, ThumbUp } from './icons';
import { render } from 'solid-js/web';
import { MODELS, REFERENCE_SCORES } from './models';
import { RECIPES } from './recipes';
import type { BenchmarkEntry, EvalEntry } from './types';

export interface ModelDetailApi {
  readBenchmarks: () => BenchmarkEntry[];
  readEvals: () => EvalEntry[];
  noteFor: (modelId: string) => string;
  persistNote: (modelId: string, value: string) => void;
  ratingFor: (modelId: string) => 'up' | 'down' | null;
  scoreFor: (modelId: string) => {
    score: number;
    tokPerSec: number;
    at: number;
    prompts?: { prompt: string; score: number }[];
  } | null;
  cachedModelState: (modelId: string) => Promise<{ runtime: boolean; weights: boolean }>;
  relativeTime: (at: number) => string;
  requestBenchmark: (modelId: string) => void;
  lastBenchSummary: () => string;
}

function Sparkline(props: { samples: BenchmarkEntry[] }) {
  const points = () => {
    const entries = [...props.samples].sort((a, b) => a.at - b.at).slice(-10);
    if (entries.length < 2) return null;
    const speeds = entries.map((entry) => entry.tokPerSec);
    const min = Math.min(...speeds);
    const max = Math.max(...speeds);
    const span = max - min || 1;
    const path = entries
      .map((entry, index) => {
        const x = (index / (entries.length - 1)) * 100;
        const y = 30 - ((entry.tokPerSec - min) / span) * 26 - 2;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return { path, min, max, count: entries.length, speeds };
  };
  return (
    <Show when={points()}>
      {(data) => (
        <div class="sparkline">
          <svg
            viewBox="0 0 100 30"
            preserveAspectRatio="none"
            role="img"
            aria-label={`Tokens per second across your last ${data().count} runs: ${data().speeds.map((s) => s.toFixed(1)).join(', ')}`}
          >
            <polyline points={data().path} />
          </svg>
          <span class="sparkline-label">
            {data().min.toFixed(1)} to {data().max.toFixed(1)} tok/s · last {data().count} runs
          </span>
        </div>
      )}
    </Show>
  );
}

export function ModelDetail(props: { modelId: string; api: ModelDetailApi }) {
  const model = () => MODELS.find((entry) => entry.id === props.modelId);
  const [benchmarks, setBenchmarks] = createSignal<BenchmarkEntry[]>(props.api.readBenchmarks());
  const [evals, setEvals] = createSignal<EvalEntry[]>(props.api.readEvals());
  const [note, setNote] = createSignal(props.api.noteFor(props.modelId));
  const [noteDraft, setNoteDraft] = createSignal(note());
  const rating = () => props.api.ratingFor(props.modelId);
  const [evalFilter, setEvalFilter] = createSignal<'all' | 'up' | 'down'>('all');
  const [cacheHint, setCacheHint] = createSignal('Checking local cache…');
  const [compareOpen, setCompareOpen] = createSignal(false);
  const [compareId, setCompareId] = createSignal(
    MODELS.find((entry) => entry.id !== props.modelId)?.id ?? '',
  );
  const [benchSummary, setBenchSummary] = createSignal('');
  const [scoreEntry, setScoreEntry] = createSignal(props.api.scoreFor(props.modelId));
  const [copyState, setCopyState] = createSignal('Copy result');
  const [promptsState, setPromptsState] = createSignal('Copy all');

  /** Keep a forced ?theme= when linking to the playground. */
const themeParam = new URLSearchParams(location.search).get('theme');
const withTheme = (href: string): string => {
  if (themeParam !== 'light' && themeParam !== 'dark') return href;
  const url = new URL(href, location.origin);
  url.searchParams.set('theme', themeParam);
  return url.pathname + url.search;
};

const samples = createMemo(() =>
    benchmarks()
      .filter((entry) => entry.model === props.modelId)
      .sort((a, b) => b.at - a.at),
  );
  const best = createMemo(() => {
    const list = samples();
    return list.length > 0 ? Math.max(...list.map((entry) => entry.tokPerSec)) : null;
  });
  const shownEvals = createMemo(() =>
    evals()
      .filter((entry) => entry.model === props.modelId && (evalFilter() === 'all' || entry.vote === evalFilter()))
      .sort((a, b) => b.at - a.at)
      .slice(0, 5),
  );
  const others = () => MODELS.filter((entry) => entry.id !== props.modelId);
  const samplesFor = (modelId: string) =>
    benchmarks()
      .filter((entry) => entry.model === modelId)
      .sort((a, b) => b.at - a.at)
      .slice(0, 5);
  const sampleLabel = (entry: BenchmarkEntry | undefined): string =>
    entry
      ? `${entry.tokPerSec.toFixed(1)} tok/s · ${entry.kind ?? 'chat'} · ${entry.device.toUpperCase()} · ${props.api.relativeTime(entry.at)}`
      : 'no samples';

  const refresh = (): void => {
    setBenchmarks(props.api.readBenchmarks());
    setEvals(props.api.readEvals());
  };

  onMount(() => {
    void props.api.cachedModelState(props.modelId).then(({ runtime, weights }) => {
      setCacheHint(
        weights
          ? runtime
            ? 'Cached locally: runtime and weights - starts instantly.'
            : 'Weights cached · the runtime (~26 MB) downloads once.'
          : runtime
            ? `Runtime cached · first run downloads ${model()?.approxSize ?? 'the weights'}.`
            : `Nothing cached yet · first run downloads the runtime (~26 MB) + ${model()?.approxSize ?? 'the weights'}.`,
      );
    });
    const onDone = (): void => {
      refresh();
      setScoreEntry(props.api.scoreFor(props.modelId));
      setBenchSummary(props.api.lastBenchSummary());
    };
    window.addEventListener('tinymodel:benchmark-done', onDone);
    onCleanup(() => window.removeEventListener('tinymodel:benchmark-done', onDone));
  });

  const saveNote = (): void => {
    props.api.persistNote(props.modelId, noteDraft());
    setNote(noteDraft().trim());
  };

  const copyBench = (): void => {
    void (async () => {
      try {
        await navigator.clipboard.writeText(benchSummary());
        setCopyState('Copied');
      } catch {
        setCopyState('Copy failed');
      }
      window.setTimeout(() => setCopyState('Copy result'), 1500);
    })();
  };

  if (!model()) {
    return (
      <>
        <a class="back-link" href="/#models">← All models</a>
        <h1 class="detail-name" id="detail-name">Model not found</h1>
        <p class="detail-note" id="detail-note">That model is not in the catalog.</p>
      </>
    );
  }

  const current = model()!;
  const referenceResult = REFERENCE_SCORES.find(([name]) => name === current.name);

  return (
    <>
      <a class="back-link" href="/#models">← All models</a>
      <h1 class="detail-name" id="detail-name">{current.name}</h1>
      <p class="detail-meta" id="detail-meta">
        {current.params} params · {current.approxSize} · {current.license}
      </p>
      <p class="detail-cache" id="detail-cache">{cacheHint()}</p>
      <p class="detail-note" id="detail-note">{current.note}</p>
      <dl class="detail-specs" id="detail-specs">
        <div><dt>Good at</dt><dd id="detail-good">{current.goodAt}</dd></div>
        <div><dt>Not for</dt><dd id="detail-bad">{current.notFor}</dd></div>
        <div><dt>Download</dt><dd id="detail-size">{current.approxSize}</dd></div>
        <div><dt>Parameters</dt><dd id="detail-params">{current.params}</dd></div>
        <div><dt>License</dt><dd id="detail-license">{current.license}</dd></div>
        <div><dt>Your device</dt><dd id="detail-bench">{best() === null ? 'not measured yet' : `${best()!.toFixed(1)} tok/s best`}</dd></div>
        <div>
          <dt>Measured score</dt>
          <dd id="detail-score">
            {scoreEntry()
              ? `${scoreEntry()!.score}/100 at ${scoreEntry()!.tokPerSec.toFixed(1)} tok/s, ${props.api.relativeTime(scoreEntry()!.at)}`
              : referenceResult
                ? `${referenceResult[1]}/100 on the reference run`
                : 'not scored yet'}
            <Show when={(scoreEntry()?.prompts ?? []).length > 0}>
              <ul class="score-breakdown">
                <For each={scoreEntry()!.prompts}>
                  {(entry) => (
                    <li>
                      <span>{entry.prompt.replace(/\s+/g, ' ').slice(0, 48)}</span>
                      <span class="history-speed">{entry.score}</span>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          </dd>
        </div>
      </dl>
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
                <tr classList={{ current: name === current.name }}>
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
      <div class="detail-examples">
        <div class="detail-examples-head">
          <p class="mono-label">Try these prompts</p>
          <button
            id="copy-prompts"
            class="text-btn"
            type="button"
            onClick={() => {
              void navigator.clipboard
                .writeText(current.examples.join('\n'))
                .then(() => setPromptsState('Copied'))
                .catch(() => setPromptsState('Copy failed'));
              window.setTimeout(() => setPromptsState('Copy all'), 1500);
            }}
          >
            {promptsState()}
          </button>
        </div>
        <div class="suggestions" id="detail-prompts">
          <For each={current.examples}>
            {(example) => (
              <a class="suggestion" href={withTheme(`/playground?model=${encodeURIComponent(current.id)}&prompt=${encodeURIComponent(example)}`)}>
                {example}
              </a>
            )}
          </For>
        </div>
      </div>
      <div class="detail-examples" id="detail-recipes">
        <p class="mono-label">Cookbook recipes for this model</p>
        <div class="suggestions">
          <For each={RECIPES.filter((recipe) => recipe.modelId === current.id)}>
            {(recipe) => (
              <a
                class="suggestion"
                href={`/playground?model=${encodeURIComponent(current.id)}&prompt=${encodeURIComponent(recipe.prompt)}`}
              >
                {recipe.task}
              </a>
            )}
          </For>
        </div>
      </div>
      <div class="detail-actions">
        <a class="btn primary" id="detail-run" href={withTheme(`/playground?model=${encodeURIComponent(current.id)}`)}>Run this model</a>
        <button id="detail-bench-inline" class="btn ghost" type="button" onClick={() => props.api.requestBenchmark(props.modelId)}>
          Run benchmark here
        </button>
        <span class="detail-fine">
          Runs entirely in your browser. First load downloads the weights; after that it works offline.
        </span>
      </div>
      <Show when={benchSummary()}>
        <div class="detail-bench-result" id="detail-bench-result">
          <span class="detail-bench-text" id="detail-bench-text">{benchSummary()}</span>
          <button id="detail-bench-copy" class="text-btn" type="button" onClick={copyBench}>
            {copyState()}
          </button>
        </div>
      </Show>
      <div class="detail-history">
        <div class="detail-history-head">
          <p class="mono-label">Your measurements</p>
          <button
            id="clear-history"
            class="text-btn"
            type="button"
            disabled={samples().length === 0}
            onClick={() => {
              const remaining = props.api.readBenchmarks().filter((entry) => entry.model !== props.modelId);
              localStorage.setItem('tinymodel.benchmarks', JSON.stringify(remaining));
              refresh();
            }}
          >
            Clear
          </button>
        </div>
        <div class="note-row">
          <input
            id="detail-note-input"
            class="note-input"
            type="text"
            maxlength="120"
            placeholder="Add a note for this model"
            aria-label="Benchmark note"
            value={noteDraft()}
            onInput={(event) => setNoteDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                saveNote();
              }
            }}
          />
          <button id="detail-save-note" class="text-btn" type="button" onClick={saveNote}>
            Save note
          </button>
          <button
            id="detail-reset-note"
            class="text-btn"
            type="button"
            onClick={() => {
              setNoteDraft('');
              props.api.persistNote(props.modelId, '');
              setNote('');
            }}
          >
            Reset
          </button>
        </div>
        <p class="muted small" id="history-empty" hidden={samples().length > 0}>
          No measurements yet on this device.
        </p>
        <ul class="history-list" id="history-list">
          <For each={samples().slice(0, 10)}>
            {(entry) => (
              <li>
                <span class="history-speed">{entry.tokPerSec.toFixed(1)} tok/s</span>
                <span class="history-meta">
                  {entry.kind ?? 'chat'} · {entry.device.toUpperCase()} · {entry.tokens ?? '?'} tok ·{' '}
                  {new Date(entry.at).toLocaleDateString()}
                </span>
              </li>
            )}
          </For>
        </ul>
        <p class="history-note" id="history-note" hidden={!note() && !rating()}>
          <Show when={note()}>Note: {note()} </Show>
          <Show when={rating()}>
            <span>Rating: {rating() === 'up' ? <ThumbUp /> : <ThumbDown />}</span>
          </Show>
        </p>
        <Sparkline samples={samples()} />
        <div class="detail-history-head">
          <p class="mono-label">Evaluated replies</p>
          <div class="catalog-controls">
            <For each={['all', 'up', 'down'] as const}>
              {(filter) => (
                <button
                  id={filter === 'all' ? 'eval-all' : `eval-${filter}`}
                  class="text-btn"
                  type="button"
                  aria-label={
                    filter === 'all'
                      ? 'Show all evaluated replies'
                      : filter === 'up'
                        ? 'Show upvoted replies'
                        : 'Show downvoted replies'
                  }
                  aria-pressed={evalFilter() === filter ? 'true' : 'false'}
                  onClick={() => setEvalFilter(filter)}
                >
                  {filter === 'all' ? 'All' : filter === 'up' ? <ThumbUp /> : <ThumbDown />}
                </button>
              )}
            </For>
          </div>
        </div>
        <ul class="history-list" id="eval-list">
          <For each={shownEvals()}>
            {(entry) => (
              <li>
                <details>
                  <summary>
                    {entry.vote === 'up' ? <ThumbUp /> : <ThumbDown />}{' '}
                    {entry.prompt.replace(/\s+/g, ' ').slice(0, 60)} · {props.api.relativeTime(entry.at)}
                  </summary>
                  <p class="eval-reply">{entry.reply}</p>
                </details>
              </li>
            )}
          </For>
        </ul>
        <Show when={shownEvals().length === 0}>
          <p class="muted small" id="eval-empty">
            No evaluated replies yet - rate an answer in the playground.
          </p>
        </Show>
        <div class="compare-runs">
          <div class="compare-head">
            <button
              id="compare-toggle"
              class="text-btn"
              type="button"
              aria-expanded={compareOpen() ? 'true' : 'false'}
              onClick={() => {
                if (!compareOpen()) refresh();
                setCompareOpen(!compareOpen());
              }}
            >
              Compare runs
            </button>
            <Show when={compareOpen()}>
              <select id="compare-model" aria-label="Compare with model" onChange={(event) => setCompareId(event.currentTarget.value)}>
                <For each={others()}>
                  {(other) => <option value={other.id}>{other.name}</option>}
                </For>
              </select>
            </Show>
          </div>
          <Show when={compareOpen()}>
            <div class="table-wrap" id="compare-runs-wrap">
              <table class="compare-table">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col" id="compare-name-a">{current.name}</th>
                    <th scope="col" id="compare-name-b">{MODELS.find((m) => m.id === compareId())?.name ?? compareId()}</th>
                    <th scope="col">Δ</th>
                  </tr>
                </thead>
                <tbody id="compare-runs-body">
                  <For each={Array.from({ length: Math.max(samplesFor(props.modelId).length, samplesFor(compareId()).length, 1) })}>
                    {(_, index) => {
                      const a = () => samplesFor(props.modelId)[index()];
                      const b = () => samplesFor(compareId())[index()];
                      const delta = () => (a() && b() ? `${a()!.tokPerSec - b()!.tokPerSec >= 0 ? '+' : ''}${(a()!.tokPerSec - b()!.tokPerSec).toFixed(1)} tok/s` : '-');
                      return (
                        <tr>
                          <td>{index() + 1}</td>
                          <td>{sampleLabel(a())}</td>
                          <td>{sampleLabel(b())}</td>
                          <td>{delta()}</td>
                        </tr>
                      );
                    }}
                  </For>
                </tbody>
              </table>
              <Show when={bestFor(props.modelId) !== null && bestFor(compareId()) !== null}>
                <p class="muted small" id="compare-delta">
                  Best: {bestFor(props.modelId)!.toFixed(1)} vs {bestFor(compareId())!.toFixed(1)} tok/s (
                  {bestFor(props.modelId)! - bestFor(compareId())! >= 0 ? '+' : ''}
                  {(bestFor(props.modelId)! - bestFor(compareId())!).toFixed(1)} vs{' '}
                  {MODELS.find((m) => m.id === compareId())?.name ?? compareId()})
                </p>
              </Show>
            </div>
          </Show>
        </div>
      </div>
    </>
  );

  function bestFor(modelId: string): number | null {
    const list = samplesFor(modelId);
    return list.length > 0 ? Math.max(...list.map((entry) => entry.tokPerSec)) : null;
  }
}

export function renderModelDetailPage(root: HTMLElement, modelId: string, api: ModelDetailApi): void {
  root.replaceChildren();
  render(() => <ModelDetail modelId={modelId} api={api} />, root);
}