#!/usr/bin/env node
// One command that proves the build and the promises.
//
//   npm run verify        build + fast suite + axe
//   npm run verify:full   the above plus real weights and OCRia
//
// It starts its own preview server and always stops it. Set SKIP_BUILD=1 to
// reuse the current dist, PORT to move the server, CHROME_PATH to pick a
// browser.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import net from 'node:net';

const full = process.argv.includes('--full');
const port = process.env.PORT ?? '4173';
const base = `http://127.0.0.1:${port}`;
const env = {
  ...process.env,
  BASE_URL: base,
  ...(process.env.CHROME_PATH ? { CHROME_PATH: process.env.CHROME_PATH } : {}),
};

function run(command, args, label) {
  console.log(`\n▶ ${label}`);
  const result = spawnSync(command, args, { stdio: 'inherit', env });
  if (result.status !== 0) {
    console.error(`✗ ${label} failed (exit ${result.status ?? 'signal'})`);
    process.exit(result.status ?? 1);
  }
}

function portBusy() {
  return new Promise((resolve) => {
    const socket = net.connect({ port: Number(port), host: '127.0.0.1' });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
  });
}

async function waitForServer(timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`preview did not answer on ${base} within ${timeoutMs / 1000}s`);
}

if (await portBusy()) {
  console.error(`Port ${port} is already in use. Stop the other preview first (ss -ltnp | grep ${port}).`);
  process.exit(1);
}

run(process.execPath, ['scripts/retain-assets.mjs', 'self-test'], 'asset archive self-test');
run(process.execPath, ['scripts/upload-assets.mjs', 'self-test'], 'asset upload self-test');
run(process.execPath, ['tests/edge-worker.mjs'], 'edge worker routing');

if (!process.env.SKIP_BUILD) run('npm', ['run', 'build'], 'build');

const vite = join(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');
if (!existsSync(vite)) {
  console.error('vite is not installed. Run npm ci first.');
  process.exit(1);
}

console.log(`\n▶ preview on ${base}`);
// Direct node invocation (no npx wrapper) in its own process group, so a
// single signal stops the server and nothing keeps the pipe open.
const server = spawn(process.execPath, [vite, 'preview', '--port', port, '--strictPort'], {
  stdio: ['ignore', 'ignore', 'pipe'],
  detached: true,
});
server.stderr.on('data', (chunk) => process.stderr.write(chunk));

try {
  await waitForServer();
  run('node', ['tests/fast.mjs'], 'fast browser suite');
  if (full) run('node', ['tests/full.mjs'], 'full browser suite');
  run('node', ['scripts/audit.mjs'], 'accessibility audit');
  console.log(`\n✓ verify${full ? ':full' : ''} passed`);
} finally {
  try {
    process.kill(-server.pid, 'SIGTERM');
  } catch {
    server.kill('SIGTERM');
  }
  await new Promise((resolve) => setTimeout(resolve, 400));
  try {
    process.kill(-server.pid, 'SIGKILL');
  } catch {
    // already gone
  }
}
