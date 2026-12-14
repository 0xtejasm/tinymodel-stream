/**
 * One filter vocabulary for the site and the Android app. Both sides use the
 * same keys and chip labels so a filter means the same thing wherever it is
 * set: text, size band, licence family, kind, and whether a copy is already on
 * the device.
 *
 * The bands are about whether a phone can hold the model, not about prestige:
 * S fits almost anything, XL is a deliberate choice.
 */

export type SizeBand = 'all' | 's' | 'm' | 'l' | 'xl';
export type LicenseFamily = 'all' | 'apache' | 'mit' | 'gemma' | 'other';
export type ModelKind = 'text' | 'vision' | 'audio' | 'code';

export interface CatalogFilter {
  q: string;
  size: SizeBand;
  license: LicenseFamily;
  kind: 'all' | ModelKind;
  onDevice: boolean;
}

export const EMPTY_FILTER: CatalogFilter = {
  q: '',
  size: 'all',
  license: 'all',
  kind: 'all',
  onDevice: false,
};

export const SIZE_BANDS: { value: Exclude<SizeBand, 'all'>; label: string; hint: string }[] = [
  { value: 's', label: '≤500 MB', hint: 'fits almost any phone' },
  { value: 'm', label: '≤1 GB', hint: 'a comfortable default' },
  { value: 'l', label: '≤3 GB', hint: 'needs a recent device' },
  { value: 'xl', label: '3 GB+', hint: 'a deliberate, heavy install' },
];

export const LICENSE_FAMILIES: { value: Exclude<LicenseFamily, 'all'>; label: string }[] = [
  { value: 'apache', label: 'Apache' },
  { value: 'mit', label: 'MIT' },
  { value: 'gemma', label: 'Gemma' },
  { value: 'other', label: 'Other' },
];

export const MODEL_KINDS: { value: ModelKind; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'vision', label: 'Vision' },
  { value: 'audio', label: 'Audio' },
  { value: 'code', label: 'Code' },
];

export interface FilterableModel {
  id: string;
  name: string;
  params: string;
  license: string;
  approxSize: string;
  note: string;
  goodAt: string;
}

export function sizeMbOf(model: { approxSize: string }): number {
  return parseFloat(model.approxSize.replace(/[^\d.]/g, '')) || 0;
}

export function sizeBandOf(mb: number): Exclude<SizeBand, 'all'> {
  if (mb <= 500) return 's';
  if (mb <= 1000) return 'm';
  if (mb <= 3000) return 'l';
  return 'xl';
}

export function licenseFamilyOf(license: string): Exclude<LicenseFamily, 'all'> {
  const value = license.trim().toLowerCase();
  if (value.includes('apache')) return 'apache';
  if (value === 'mit' || value.includes('mit ')) return 'mit';
  if (value.includes('gemma')) return 'gemma';
  return 'other';
}

/** A model can be several things at once; the filter matches any of them. */
export function modelKinds(model: {
  name: string;
  note?: string;
  goodAt?: string;
  vision?: boolean;
  audio?: boolean;
}): ModelKind[] {
  const text = `${model.name} ${model.note ?? ''} ${model.goodAt ?? ''}`.toLowerCase();
  const kinds: ModelKind[] = [];
  if (model.vision) kinds.push('vision');
  if (model.audio) kinds.push('audio');
  if (/code|coder|programming|regex|sql/.test(text)) kinds.push('code');
  kinds.push('text');
  return kinds;
}

export function matchesFilter(
  model: FilterableModel,
  filter: CatalogFilter,
  options: { onDevice?: boolean; vision?: boolean; audio?: boolean } = {},
): boolean {
  const query = filter.q.trim().toLowerCase();
  if (query) {
    const haystack =
      `${model.name} ${model.id} ${model.params} ${model.license} ${model.note} ${model.goodAt}`.toLowerCase();
    if (!haystack.includes(query)) return false;
  }
  if (filter.size !== 'all' && sizeBandOf(sizeMbOf(model)) !== filter.size) return false;
  if (filter.license !== 'all' && licenseFamilyOf(model.license) !== filter.license) return false;
  if (
    filter.kind !== 'all' &&
    !modelKinds({ ...model, ...options }).includes(filter.kind)
  ) {
    return false;
  }
  if (filter.onDevice && !options.onDevice) return false;
  return true;
}

export function activeFilterCount(filter: CatalogFilter): number {
  let count = 0;
  if (filter.q.trim()) count += 1;
  if (filter.size !== 'all') count += 1;
  if (filter.license !== 'all') count += 1;
  if (filter.kind !== 'all') count += 1;
  if (filter.onDevice) count += 1;
  return count;
}

/**
 * Counts for the chips. Counted with the text query applied but the chip's own
 * group reset, so a selected chip keeps a sensible number instead of 0.
 */
export function filterCounts(
  models: FilterableModel[],
  filter: CatalogFilter,
  onDevice: (model: FilterableModel) => boolean,
): {
  size: Record<SizeBand, number>;
  license: Record<LicenseFamily, number>;
  kind: Record<'all' | ModelKind, number>;
  onDevice: number;
} {
  const size = { all: 0, s: 0, m: 0, l: 0, xl: 0 } as Record<SizeBand, number>;
  const license = { all: 0, apache: 0, mit: 0, gemma: 0, other: 0 } as Record<LicenseFamily, number>;
  const kind = { all: 0, text: 0, vision: 0, audio: 0, code: 0 } as Record<'all' | ModelKind, number>;
  let onDeviceCount = 0;

  for (const model of models) {
    const device = onDevice(model);
    if (!matchesFilter(model, { ...filter, size: 'all' }, { onDevice: device })) continue;
    size.all += 1;
    size[sizeBandOf(sizeMbOf(model))] += 1;
    if (device) onDeviceCount += 1;
  }
  for (const model of models) {
    const device = onDevice(model);
    if (!matchesFilter(model, { ...filter, license: 'all' }, { onDevice: device })) continue;
    license.all += 1;
    license[licenseFamilyOf(model.license)] += 1;
  }
  for (const model of models) {
    const device = onDevice(model);
    if (!matchesFilter(model, { ...filter, kind: 'all' }, { onDevice: device })) continue;
    kind.all += 1;
    for (const value of modelKinds(model)) kind[value] += 1;
  }

  return { size, license, kind, onDevice: onDeviceCount };
}
