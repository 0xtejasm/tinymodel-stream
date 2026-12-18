#!/usr/bin/env node
// Upload this build's hashed /assets files to R2 before `wrangler deploy`.
//
// The Worker at src/worker.ts serves /assets/* from these keys, so every
// Worker version can serve every build's bundle. Keys are content-hashed, so a
// later build never overwrites an earlier file with different bytes.
//
//   node scripts/upload-assets.mjs
//   node scripts/upload-assets.mjs --dry-run
//   node scripts/upload-assets.mjs self-test
//
// R2_BUCKET overrides the bucket name (default tinymodel-assets).
import { execFileSync } from 'node:child_process';
import { readdir } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';

const BUCKET = process.env.R2_BUCKET ?? 'tinymodel-assets';
const PREFIX = 'build/assets';
const CACHE_CONTROL = 'public, max-age=31536000, immutable';
const WRANGLER = join('node_modules', '.bin', process.platform === 'win32' ? 'wrangler.cmd' : 'wrangler');

const TYPES = new Map([
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.map', 'application/json; charset=utf-8'],
  ['.wasm', 'application/wasm'],
  ['.woff2', 'font/woff2'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.txt', 'text/plain; charset=utf-8'],
]);

export function keyFor(file) {
  return `${PREFIX}/${file.replaceAll('\\', '/')}`;
}

export function typeFor(file) {
  const type = TYPES.get(extname(file).toLowerCase());
  if (!type) throw new Error(`no content type for ${file}`);
  return type;
}

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else if (entry.isFile()) out.push(path);
  }
  return out;
}

function put(key, file, type, dryRun) {
  const args = [
    'r2',
    'object',
    'put',
    `${BUCKET}/${key}`,
    '--file',
    file,
    '--content-type',
    type,
    '--cache-control',
    CACHE_CONTROL,
    '--remote',
  ];
  if (dryRun) {
    console.log(`upload-assets: would put ${BUCKET}/${key} (${type})`);
    return;
  }
  execFileSync(WRANGLER, args, { stdio: 'inherit' });
}

async function upload() {
  const dryRun = process.argv.includes('--dry-run');
  const files = (await walk('dist/assets')).sort();
  if (files.length === 0) throw new Error('dist/assets is empty; run npm run build first');
  let done = 0;
  for (const file of files) {
    const name = relative('dist/assets', file);
    put(keyFor(name), file, typeFor(name), dryRun);
    done += 1;
  }
  console.log(`upload-assets: ${dryRun ? 'checked' : 'uploaded'} ${done} file${done === 1 ? '' : 's'} to ${BUCKET}/${PREFIX}/`);
}

export function selfTest() {
  const cases = [
    ['index-a1b2.js', 'text/javascript; charset=utf-8'],
    ['chunk.mjs', 'text/javascript; charset=utf-8'],
    ['index-a1b2.css', 'text/css; charset=utf-8'],
    ['liteparse_wasm_bg-c3d4.wasm', 'application/wasm'],
    ['font.woff2', 'font/woff2'],
  ];
  for (const [file, expected] of cases) {
    if (typeFor(file) !== expected) throw new Error(`wrong type for ${file}`);
  }
  if (keyFor('index-a1b2.js') !== 'build/assets/index-a1b2.js') {
    throw new Error('wrong R2 key');
  }
  let rejected = false;
  try {
    typeFor('payload.bin');
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error('an unknown extension must be rejected, not uploaded blindly');
  console.log('upload-assets: self-test passed (keys, MIME types, unknown extension rejected)');
}

const mode = process.argv[2];
if (mode === 'self-test') selfTest();
else await upload();
