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

async function main() {
  const [knownSite, knownApp] = await Promise.all([siteModelIds(), androidCatalogIds()]);

  const [litert, onnx] = await Promise.all([
    api(`/api/models?sort=trendingScore&direction=-1&limit=${LIMIT}&filter=litert`),
    api(
      `/api/models?sort=trendingScore&direction=-1&limit=${LIMIT}&filter=onnx&pipeline_tag=text-generation`,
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
      `${rejected.length} rejected).`,
  );
}

main().catch((error) => {
  console.error(`trending: ${error.message}`);
  process.exit(1);
});
