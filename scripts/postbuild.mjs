// Cloudflare limits each deployed asset to 25 MiB. The ONNX Runtime WASM
// binary is larger than that and is served from R2 at runtime (see
// src/worker.ts), so drop any oversized WASM from the build output.
import { execSync } from 'node:child_process';
import { readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const LIMIT = 25 * 1024 * 1024;
const assetsDir = 'dist/assets';

let removed = 0;
for (const entry of await readdir(assetsDir)) {
  if (!entry.endsWith('.wasm')) continue;
  const file = join(assetsDir, entry);
  const { size } = await stat(file);
  if (size > LIMIT) {
    await rm(file);
    removed += 1;
    console.log(
      `postbuild: removed ${entry} (${(size / 1048576).toFixed(1)} MB > 25 MiB Cloudflare limit); it is loaded from R2 at runtime.`,
    );
  }
}

if (removed === 0) console.log('postbuild: no oversized assets.');

// Precache the hashed entry assets in the service worker so the first
// offline visit does not depend on a warm runtime cache. Workers are
// instantiated from a URL (`new Worker(new URL(...))`), so they never appear
// in the HTML: the chat model worker, the PDF page worker and the read-aloud
// speech worker each have to be listed explicitly, or an offline press misses
// its chunk.
const html = await readFile('dist/index.html', 'utf8');
const hashed = new Set(
  [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map((match) => match[1]),
);
const workerChunks = [];
for (const entry of await readdir(assetsDir)) {
  if (/(?:^|-)worker-.*\.js$/.test(entry)) {
    hashed.add(`/assets/${entry}`);
    workerChunks.push(entry);
  }
}
const swPath = join(assetsDir, '..', 'sw.js');
let sw = await readFile(swPath, 'utf8');
sw = sw.replace('const BUILD_ASSETS = [];', `const BUILD_ASSETS = ${JSON.stringify([...hashed])};`);
await writeFile(swPath, sw);
console.log(
  `postbuild: precached ${hashed.size} hashed assets in sw.js (workers: ${workerChunks.join(', ')}).`,
);

// Repository history for the /changelog page.
const log = execSync('git log --pretty=format:%h%x1f%ad%x1f%s --date=short -30', {
  encoding: 'utf8',
});
const commits = log
  .split('\n')
  .filter(Boolean)
  .map((line) => {
    const [hash, date, subject] = line.split('\x1f');
    return { hash, date, subject };
  });
await writeFile(join('dist', 'changelog.json'), JSON.stringify(commits, null, 2));
console.log(`postbuild: wrote ${commits.length} changelog entries.`);

// /android/models.json is a public contract with the Aether Android app. A bad
// entry is worse than no update, so the build fails before it ships.
const catalog = JSON.parse(await readFile(join('dist', 'android', 'models.json'), 'utf8'));
const allowedHosts = new Set(['huggingface.co', 'hf-mirror.com', 'modelscope.cn', 'assets.tinymodel.stream']);
const pinnedHosts = new Set(['huggingface.co', 'hf-mirror.com']);
const allowedBackends = new Set(['CPU', 'GPU', 'NPU']);
const problems = [];
if (catalog.schema !== 1) problems.push('schema must be 1');
if (!Array.isArray(catalog.models) || catalog.models.length < 1 || catalog.models.length > 50) {
  problems.push('models must contain 1 to 50 entries');
}
const ids = new Set();
const fileNames = new Set();
for (const [index, model] of (catalog.models ?? []).entries()) {
  const at = `models[${index}]`;
  if (!/^[a-z0-9_]{3,64}$/.test(model.id ?? '')) problems.push(`${at}.id is invalid`);
  if (ids.has(model.id)) problems.push(`${at}.id is duplicated`);
  ids.add(model.id);
  if (!model.name || model.name.length > 60) problems.push(`${at}.name is invalid`);
  if (!/^[A-Za-z0-9._-]{1,120}\.litertlm$/.test(model.fileName ?? '')) {
    problems.push(`${at}.fileName must be a safe .litertlm name`);
  }
  if (fileNames.has(model.fileName)) problems.push(`${at}.fileName is duplicated`);
  fileNames.add(model.fileName);
  let url;
  try {
    url = new URL(model.downloadUrl);
  } catch {
    problems.push(`${at}.downloadUrl is not a URL`);
  }
  if (url && (url.protocol !== 'https:' || !allowedHosts.has(url.hostname))) {
    problems.push(`${at}.downloadUrl host is not allowed`);
  }
  if (url && pinnedHosts.has(url.hostname) && !/\/resolve\/[a-f0-9]{40}\//.test(url.pathname)) {
    problems.push(`${at}.downloadUrl must pin a 40-character commit, not a branch`);
  }
  if (!/^[a-f0-9]{64}$/.test(model.sha256 ?? '')) {
    problems.push(`${at}.sha256 must be 64 lowercase hex characters`);
  }
  const mirrors = model.mirrorUrls ?? [];
  if (!Array.isArray(mirrors) || mirrors.length > 3) {
    problems.push(`${at}.mirrorUrls must be an array of at most 3 URLs`);
  }
  const seenMirrors = new Set();
  for (const [position, mirror] of (Array.isArray(mirrors) ? mirrors : []).entries()) {
    const label = `${at}.mirrorUrls[${position}]`;
    let parsed;
    try {
      parsed = new URL(mirror);
    } catch {
      problems.push(`${label} is not a URL`);
      continue;
    }
    if (parsed.protocol !== 'https:' || !allowedHosts.has(parsed.hostname)) {
      problems.push(`${label} host is not allowed`);
    }
    if (pinnedHosts.has(parsed.hostname) && !/\/resolve\/[a-f0-9]{40}\//.test(parsed.pathname)) {
      problems.push(`${label} must pin a 40-character commit, not a branch`);
    }
    if (mirror === model.downloadUrl || seenMirrors.has(mirror)) {
      problems.push(`${label} is duplicated`);
    }
    seenMirrors.add(mirror);
  }
  const min = model.minValidSizeBytes;
  const expected = model.expectedSizeBytes;
  if (
    !Number.isInteger(min) ||
    !Number.isInteger(expected) ||
    min < 10_000_000 ||
    expected < min ||
    expected > 8_000_000_000
  ) {
    problems.push(`${at} sizes are out of range`);
  }
  if (
    !Array.isArray(model.supportedBackends) ||
    model.supportedBackends.length === 0 ||
    !model.supportedBackends.every((backend) => allowedBackends.has(backend))
  ) {
    problems.push(`${at}.supportedBackends is invalid`);
  }
  if (typeof model.supportsVision !== 'boolean' || typeof model.supportsAudio !== 'boolean') {
    problems.push(`${at} capability flags must be booleans`);
  }
  if (!model.description || model.description.length > 400) {
    problems.push(`${at}.description is invalid`);
  }
  if (typeof model.license !== 'string' || !model.license.trim() || model.license.length > 80) {
    problems.push(`${at}.license is invalid`);
  }
}
if (problems.length > 0) {
  console.error(`postbuild: android catalog is invalid:\n  - ${problems.join('\n  - ')}`);
  process.exit(1);
}
console.log(`postbuild: validated ${catalog.models.length} Android catalog models.`);
