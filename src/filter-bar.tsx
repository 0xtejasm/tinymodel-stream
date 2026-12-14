import { For, Show } from 'solid-js';
import {
  EMPTY_FILTER,
  LICENSE_FAMILIES,
  MODEL_KINDS,
  SIZE_BANDS,
  activeFilterCount,
  type CatalogFilter,
  type LicenseFamily,
  type ModelKind,
  type SizeBand,
} from './filters';

export interface FilterCounts {
  size: Record<SizeBand, number>;
  license: Record<LicenseFamily, number>;
  kind: Record<'all' | ModelKind, number>;
  onDevice: number;
}

interface FilterBarProps {
  filter: CatalogFilter;
  counts: FilterCounts;
  onChange: (patch: Partial<CatalogFilter>) => void;
  idPrefix: string;
}

/**
 * The single search + filter surface. Chips with no matches stay visible but
 * disabled: they tell you what this catalog does not have, which is more honest
 * than hiding the absence.
 */
export function FilterBar(props: FilterBarProps) {
  const active = () => activeFilterCount(props.filter) > 0;

  return (
    <div class="filter-bar" id={`${props.idPrefix}-filters`}>
      <label class="filter-search">
        <span class="visually-hidden">Search models</span>
        <input
          type="search"
          id={`${props.idPrefix}-search`}
          placeholder="Search models by name, family, or task…"
          autocomplete="off"
          value={props.filter.q}
          onInput={(event) => props.onChange({ q: event.currentTarget.value })}
        />
      </label>

      <div class="filter-row" role="group" aria-label="Model size">
        <span class="filter-label">Size</span>
        <button
          type="button"
          class="filter-chip"
          aria-pressed={props.filter.size === 'all' ? 'true' : 'false'}
          onClick={() => props.onChange({ size: 'all' })}
        >
          Any
        </button>
        <For each={SIZE_BANDS}>
          {(band) => (
            <button
              type="button"
              class="filter-chip"
              title={band.hint}
              aria-pressed={props.filter.size === band.value ? 'true' : 'false'}
              disabled={props.counts.size[band.value] === 0 && props.filter.size !== band.value}
              onClick={() =>
                props.onChange({ size: props.filter.size === band.value ? 'all' : band.value })
              }
            >
              {band.label}
              <span class="filter-count">{props.counts.size[band.value]}</span>
            </button>
          )}
        </For>
      </div>

      <div class="filter-row" role="group" aria-label="Model license">
        <span class="filter-label">License</span>
        <button
          type="button"
          class="filter-chip"
          aria-pressed={props.filter.license === 'all' ? 'true' : 'false'}
          onClick={() => props.onChange({ license: 'all' })}
        >
          Any
        </button>
        <For each={LICENSE_FAMILIES}>
          {(family) => (
            <button
              type="button"
              class="filter-chip"
              aria-pressed={props.filter.license === family.value ? 'true' : 'false'}
              disabled={
                props.counts.license[family.value] === 0 && props.filter.license !== family.value
              }
              onClick={() =>
                props.onChange({
                  license: props.filter.license === family.value ? 'all' : family.value,
                })
              }
            >
              {family.label}
              <span class="filter-count">{props.counts.license[family.value]}</span>
            </button>
          )}
        </For>
      </div>

      <div class="filter-row" role="group" aria-label="What the model handles">
        <span class="filter-label">Handles</span>
        <button
          type="button"
          class="filter-chip"
          aria-pressed={props.filter.kind === 'all' ? 'true' : 'false'}
          onClick={() => props.onChange({ kind: 'all' })}
        >
          Any
        </button>
        <For each={MODEL_KINDS}>
          {(kind) => (
            <button
              type="button"
              class="filter-chip"
              aria-pressed={props.filter.kind === kind.value ? 'true' : 'false'}
              disabled={props.counts.kind[kind.value] === 0 && props.filter.kind !== kind.value}
              onClick={() =>
                props.onChange({ kind: props.filter.kind === kind.value ? 'all' : kind.value })
              }
            >
              {kind.label}
              <span class="filter-count">{props.counts.kind[kind.value]}</span>
            </button>
          )}
        </For>
      </div>

      <div class="filter-row filter-row-end">
        <button
          type="button"
          class="filter-chip"
          aria-pressed={props.filter.onDevice ? 'true' : 'false'}
          disabled={props.counts.onDevice === 0 && !props.filter.onDevice}
          onClick={() => props.onChange({ onDevice: !props.filter.onDevice })}
        >
          On this device
          <span class="filter-count">{props.counts.onDevice}</span>
        </button>
        <Show when={active()}>
          <button
            type="button"
            class="filter-clear"
            id={`${props.idPrefix}-clear`}
            onClick={() => props.onChange({ ...EMPTY_FILTER })}
          >
            Clear filters
          </button>
        </Show>
      </div>
    </div>
  );
}
