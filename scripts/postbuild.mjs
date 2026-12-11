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
// offline visit does not depend on a warm runtime cache. The model worker
// is dynamically imported, so it is not in the HTML - add it explicitly.
const html = await readFile('dist/index.html', 'utf8');
const hashed = new Set(
  [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.(?:js|css))"/g)].map((match) => match[1]),
);
for (const entry of await readdir(assetsDir)) {
  if (/^worker-.*\.js$/.test(entry)) hashed.add(`/assets/${entry}`);
}
const swPath = join(assetsDir, '..', 'sw.js');
let sw = await readFile(swPath, 'utf8');
sw = sw.replace('const BUILD_ASSETS = [];', `const BUILD_ASSETS = ${JSON.stringify([...hashed])};`);
await writeFile(swPath, sw);
console.log(`postbuild: precached ${hashed.size} hashed assets in sw.js.`);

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
