// Cloudflare limits each deployed asset to 25 MiB. The ONNX Runtime WASM
// binary is larger than that and is fetched from the CDN at runtime (see
// src/worker.ts), so drop any oversized WASM from the build output.
import { readdir, rm, stat } from 'node:fs/promises';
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
      `postbuild: removed ${entry} (${(size / 1048576).toFixed(1)} MB > 25 MiB Cloudflare limit); it is loaded from the CDN at runtime.`,
    );
  }
}

if (removed === 0) console.log('postbuild: no oversized assets.');
