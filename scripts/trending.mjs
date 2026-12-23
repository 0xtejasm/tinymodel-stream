// Trending is a curation input, not a product feed.
//
// This script asks Hugging Face's public API what is trending right now, keeps
// only repos that could ever be eligible, and writes TRENDING.md. Nothing here
// is downloaded, measured, or shown on the site. A model becomes real only when
// someone benchmarks it and adds it by hand.
//
//   npm run trending
//
// The API is anonymous: no token, no account. The list endpoint allows 500
// requests per five minutes, and a run makes roughly 25.
import { readFile, writeFile } from 'node:fs/promises';

const HF = 'https://huggingface.co';
const USER_AGENT = 'tinymodel.stream-curation/1.0 (+https://tinymodel.stream)';
const LIMIT = 60;
const DETAIL_LIMIT = 15;

async function api(path) {
  const response = await fetch(`${HF}${path}`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!response.ok) {
    throw new Error(`${path} answered ${response.status}`);
  }
  return response.json();
}

function licenseOf(model) {
  const tag = (model.tags ?? []).find((value) => value.startsWith('license:'));
  return tag ? tag.slice('license:'.length) : 'unknown';
}

function isEligible(model) {
  // `gated` is absent or false for anonymous repos, and a string for gated ones
  // (`auto` still needs an account to accept terms). Only the former is a
  // candidate.
  return !model.gated;
}

async function siteModelIds() {
  const source = await readFile('src/models.ts', 'utf8');
  return new Set([...source.matchAll(/^\s+id: '([^']+)'/gm)].map((match) => match[1]));
}

async function androidCatalogIds() {
  const catalog = JSON.parse(await readFile('public/android/models.json', 'utf8'));
  return new Set(catalog.models.map((model) => model.id));
}

function byLikes(a, b) {
  return (b.likes ?? 0) - (a.likes ?? 0);
}

function escapeCell(value) {
  return String(value).replaceAll('|', '\\|');
}

function table(rows, columns) {
  const head = `| ${columns.map((column) => column.label).join(' | ')} |`;
  const rule = `| ${columns.map(() => '---').join(' | ')} |`;
  const body = rows.map(
    (row) => `| ${columns.map((column) => escapeCell(column.value(row))).join(' | ')} |`,
  );
  return [head, rule, ...body].join('\n');
}

const X_STATUS = /^https:\/\/(x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/status\/\d+$/;

/**
 * X signals are written by a person, not fetched. The file is optional so a
 * fresh checkout still builds the report. Every entry needs a public post URL,
 * a date, and a handle; a malformed entry fails the run instead of quietly
 * producing a broken table.
 */
async function loadSignals() {
  let raw;
  try {
    raw = await readFile('scripts/signals.json', 'utf8');
  } catch {
    return [];
  }
  const data = JSON.parse(raw);
  const signals = Array.isArray(data.signals) ? data.signals : [];
  const problems = [];
  for (const [index, signal] of signals.entries()) {
    const at = `signals[${index}]`;
    if (!signal.repo) problems.push(`${at}.repo is required`);
    if (!X_STATUS.test(signal.url ?? '')) problems.push(`${at}.url must be a public x.com status link`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(signal.date ?? '')) problems.push(`${at}.date must be YYYY-MM-DD`);
    if (!/^@[A-Za-z0-9_]{1,15}$/.test(signal.handle ?? '')) problems.push(`${at}.handle must start with @`);
  }
  if (problems.length > 0) {
    throw new Error(`signals.json is invalid:\n  - ${problems.join('\n  - ')}`);
  }
  return signals;
}

async function main() {
  const [knownSite, knownApp] = await Promise.all([siteModelIds(), androidCatalogIds()]);
  const signals = await loadSignals();
  const signalsByRepo = new Map();
  for (const signal of signals) {
    const list = signalsByRepo.get(signal.repo) ?? [];
    list.push(signal);
    signalsByRepo.set(signal.repo, list);
  }
  const xCell = (repo) => {
    const list = signalsByRepo.get(repo) ?? [];
    return list.length === 0 ? '—' : `[${list.length}](${list[0].url})`;
  };

  const [litert, onnx, speech] = await Promise.all([
    api(`/api/models?sort=trendingScore&direction=-1&limit=${LIMIT}&filter=litert`),
    api(
      `/api/models?sort=trendingScore&direction=-1&limit=${LIMIT}&filter=onnx&pipeline_tag=text-generation`,
    ),
    api(
      `/api/models?sort=trendingScore&direction=-1&limit=${LIMIT}&filter=onnx&pipeline_tag=text-to-speech`,
    ),
  ]);

  const rejected = [];
  const androidCandidates = [];

  for (const model of litert) {
    if (knownApp.has(model.id)) continue;
    if (!isEligible(model)) {
      rejected.push({ id: model.id, why: `gated (${model.gated})` });
      continue;
    }
    if (licenseOf(model) === 'unknown') {
      rejected.push({ id: model.id, why: 'no licence tag' });
      continue;
    }
    androidCandidates.push(model);
  }

  // The list endpoint omits `gated` for some gated repos (MedGemma reports
  // `auto` only on the detail endpoint), so the real gate is re-checked per
  // candidate. Gating is the one property we cannot infer from tags.
  const android = [];
  for (const model of androidCandidates.sort(byLikes).slice(0, DETAIL_LIMIT)) {
    const detail = await api(`/api/models/${model.id}`);
    if (detail.gated) {
      rejected.push({ id: model.id, why: `gated (${detail.gated})` });
      continue;
    }
    const bundles = (detail.siblings ?? [])
      .map((file) => file.rfilename)
      .filter((name) => name.endsWith('.litertlm'));
    if (bundles.length === 0) continue;
    android.push({ ...model, bundles });
  }

  const web = [];
  for (const model of onnx) {
    if (knownSite.has(model.id)) continue;
    if (!isEligible(model)) {
      rejected.push({ id: model.id, why: `gated (${model.gated})` });
      continue;
    }
    if (licenseOf(model) === 'unknown') {
      rejected.push({ id: model.id, why: 'no licence tag' });
      continue;
    }
    const detail = await api(`/api/models/${model.id}`);
    if (detail.gated) {
      rejected.push({ id: model.id, why: `gated (${detail.gated})` });
      continue;
    }
    const hasOnnx = (detail.siblings ?? []).some((file) => file.rfilename.endsWith('.onnx'));
    if (!hasOnnx) {
      rejected.push({ id: model.id, why: 'no .onnx file' });
      continue;
    }
    web.push(model);
  }

  // Speech started as a pointer shelf. One candidate now runs on /chat behind
  // a sized consent, but the rest are still pointers to evaluate, never
  // product entries.
  const speechCandidates = [];
  for (const model of speech) {
    if (!isEligible(model)) {
      rejected.push({ id: model.id, why: `gated (${model.gated})` });
      continue;
    }
    if (licenseOf(model) === 'unknown') {
      rejected.push({ id: model.id, why: 'no licence tag' });
      continue;
    }
    const detail = await api(`/api/models/${model.id}?blobs=true`);
    if (detail.gated) {
      rejected.push({ id: model.id, why: `gated (${detail.gated})` });
      continue;
    }
    const onnxFiles = (detail.siblings ?? []).filter(
      (file) => file.rfilename.endsWith('.onnx') && (file.lfs?.size ?? file.size),
    );
    if (onnxFiles.length === 0) {
      rejected.push({ id: model.id, why: 'no .onnx file' });
      continue;
    }
    const smallest = Math.min(
      ...onnxFiles.map((file) => file.lfs?.size ?? file.size),
    );
    speechCandidates.push({ ...model, smallestOnnx: smallest });
  }

  const generated = new Date().toISOString().slice(0, 10);
  const lines = [
    '# Trending candidates',
    '',
    `Generated ${generated} from Hugging Face's public trending API.`,
    '',
    '**This is a curation worksheet, not product data.** Nothing here is',
    'downloaded, measured, or listed on tinymodel.stream or in Aether. A',
    'candidate becomes real only after it passes the eligibility rules, runs on',
    'the benchmark, and is added by hand.',
    '',
    'Eligibility: ungated (anonymous download), a known licence, and a real',
    'artifact (a `.litertlm` bundle for Android, ONNX weights for the browser).',
    '',
    'The speech shelf started as a pointer list. One candidate,',
    'KingNish/Chotu-TTS-v0.3, now powers the optional read-aloud button on',
    '`/chat`: its weights and pronunciation data are fetched only after a sized',
    'consent, and its engine speed is measured in the tab. Its voice quality is',
    'not scored, and every other row here is still a pointer to evaluate, not a',
    'model we can call tested.',
    '',
    'X signals are entered by hand in `scripts/signals.json` from public posts.',
    'There is no X API call and no scraping in this script.',
    '',
    '## Android / LiteRT-LM',
    '',
  ];

  if (android.length === 0) {
    lines.push('No new ungated LiteRT-LM bundles are trending this week.');
  } else {
    lines.push(
      table(android, [
        { label: 'Repo', value: (row) => row.id },
        { label: 'Likes', value: (row) => row.likes ?? 0 },
        { label: 'Downloads', value: (row) => row.downloads ?? 0 },
        { label: 'License', value: (row) => licenseOf(row) },
        { label: 'Bundles', value: (row) => row.bundles.length },
        { label: 'Seen on X', value: (row) => xCell(row.id) },
      ]),
      '',
      'Why each one is worth a look:',
      '',
      ...android.map((row) => `- \`${row.id}\` — ${row.bundles.slice(0, 3).join(', ')}`),
    );
  }

  lines.push('', '## Browser / ONNX text', '');
  if (web.length === 0) {
    lines.push('No new ungated ONNX text models are trending this week.');
  } else {
    lines.push(
      table(web, [
        { label: 'Repo', value: (row) => row.id },
        { label: 'Likes', value: (row) => row.likes ?? 0 },
        { label: 'Downloads', value: (row) => row.downloads ?? 0 },
        { label: 'License', value: (row) => licenseOf(row) },
        { label: 'Pipeline', value: (row) => row.pipeline_tag ?? '-' },
        { label: 'Seen on X', value: (row) => xCell(row.id) },
      ]),
    );
  }

  lines.push('', '## Browser / ONNX speech', '');
  if (speechCandidates.length === 0) {
    lines.push('No new ungated ONNX text-to-speech models are trending this week.');
  } else {
    lines.push(
      table(speechCandidates.sort(byLikes), [
        { label: 'Repo', value: (row) => row.id },
        { label: 'Likes', value: (row) => row.likes ?? 0 },
        { label: 'Downloads', value: (row) => row.downloads ?? 0 },
        { label: 'License', value: (row) => licenseOf(row) },
        { label: 'Smallest ONNX', value: (row) => `${(row.smallestOnnx / 1e6).toFixed(2)} MB` },
        { label: 'Seen on X', value: (row) => xCell(row.id) },
      ]),
      '',
      'Not measured here. A speech model needs its own text-to-phoneme step and',
      'an audio output path; neither is in the site today. Do not list one on the',
      'site or in the app until that path is built and benchmarked.',
    );
  }

  lines.push('', '## Seen on X (manual)', '');
  if (signals.length === 0) {
    lines.push('No X signals recorded.');
  } else {
    lines.push(
      'Recorded by hand from public posts. The script makes no X API call and',
      'does not scrape. Treat each link as a pointer to check, not as a ranking.',
      '',
      table(signals, [
        { label: 'Repo', value: (row) => `\`${row.repo}\`` },
        { label: 'Post', value: (row) => `[${row.handle}](${row.url})` },
        { label: 'Date', value: (row) => row.date },
        { label: 'Why it was noted', value: (row) => row.note ?? '—' },
      ]),
    );
  }

  lines.push('', '## Rejected by the gate', '');
  if (rejected.length === 0) {
    lines.push('Nothing was rejected this week.');
  } else {
    lines.push(
      table(rejected.slice(0, 20), [
        { label: 'Repo', value: (row) => row.id },
        { label: 'Why', value: (row) => row.why },
      ]),
    );
  }

  lines.push(
    '',
    '## Refresh',
    '',
    '```sh',
    'npm run trending',
    '```',
    '',
    'The script sends no token and reports no visitor data: it runs at curation',
    'time on a developer machine, not in a visitor\'s browser.',
    '',
  );

  await writeFile('TRENDING.md', `${lines.join('\n')}\n`);
  console.log(
    `trending: wrote TRENDING.md (${android.length} Android, ${web.length} browser, ` +
      `${speechCandidates.length} speech, ${rejected.length} rejected, ` +
      `${signals.length} X signals).`,
  );
}

main().catch((error) => {
  console.error(`trending: ${error.message}`);
  process.exit(1);
});
