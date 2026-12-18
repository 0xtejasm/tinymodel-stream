#!/usr/bin/env node
// Keep hashed build assets across deploys.
//
// Cloudflare serves each Worker version from its own asset manifest, so a page
// loaded before a deploy can ask a newer version for a chunk that only existed
// in the older one. Cloudflare's own guidance is to include the files older
// pages need in the new release ("include assets needed by older pages"). This
// script does that locally: the previous release's /assets files are merged
// into dist before `wrangler deploy`, then the new set is archived.
//
//   node scripts/retain-assets.mjs prepare
//   node scripts/retain-assets.mjs archive
//   node scripts/retain-assets.mjs self-test
//
// Paths default to dist/assets and .deploy/assets; ASSETS_DIR and ARCHIVE_DIR
// override them for the self-test. Retained files older than RETAIN_DAYS are
// pruned, so an abandoned tab cannot keep every build alive forever.
import { cp, mkdir, readdir, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { tmpdir } from 'node:os';

const RETAIN_DAYS = 30;
const DAY = 86_400;

async function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(path)));
    else if (entry.isFile()) out.push(path);
  }
  return out;
}

async function copyFile(from, to, { overwrite }) {
  if (!overwrite && existsSync(to)) return false;
  await mkdir(dirname(to), { recursive: true });
  await cp(from, to, { preserveTimestamps: true });
  return true;
}

async function copyTree(from, to, { overwrite }) {
  let copied = 0;
  for (const file of await walk(from)) {
    const target = join(to, relative(from, file));
    if (await copyFile(file, target, { overwrite })) copied += 1;
  }
  return copied;
}

export async function prepare(assetsDir, archiveDir) {
  return copyTree(archiveDir, assetsDir, { overwrite: false });
}

export async function archive(assetsDir, archiveDir) {
  await mkdir(archiveDir, { recursive: true });
  const copied = await copyTree(assetsDir, archiveDir, { overwrite: true });

  const cutoff = Date.now() - RETAIN_DAYS * DAY;
  let pruned = 0;
  for (const file of await walk(archiveDir)) {
    const info = await stat(file);
    if (info.mtimeMs < cutoff) {
      await rm(file);
      pruned += 1;
    }
  }
  // Remove directories the prune emptied.
  const dirs = [];
  async function collect(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        const path = join(dir, entry.name);
        await collect(path);
        dirs.push(path);
      }
    }
  }
  await collect(archiveDir);
  for (const dir of dirs.reverse()) {
    if ((await readdir(dir)).length === 0) await rm(dir, { recursive: true });
  }
  return { copied, pruned };
}

function paths() {
  return {
    assetsDir: process.env.ASSETS_DIR ?? 'dist/assets',
    archiveDir: process.env.ARCHIVE_DIR ?? '.deploy/assets',
  };
}

export async function selfTest() {
  const root = join(tmpdir(), `tinymodel-retain-${process.pid}`);
  await rm(root, { recursive: true, force: true });
  const assets = join(root, 'dist', 'assets');
  const archiveDir = join(root, 'archive');
  await mkdir(assets, { recursive: true });
  await mkdir(archiveDir, { recursive: true });

  const newest = join(assets, 'new-a1b2.js');
  const old = join(archiveDir, 'old-c3d4.js');
  await writeFile(newest, 'new');
  await writeFile(old, 'old');
  const longAgo = new Date(Date.now() - 40 * DAY);
  await utimes(old, longAgo, longAgo);

  // prepare must bring the old asset into the build...
  const prepared = await prepare(assets, archiveDir);
  if (prepared !== 1 || !existsSync(join(assets, 'old-c3d4.js'))) {
    throw new Error('prepare did not merge the archived asset');
  }

  // ...and must not overwrite a fresh build file that happens to share a name.
  await writeFile(join(archiveDir, 'new-a1b2.js'), 'stale');
  await prepare(assets, archiveDir);
  if ((await readFile(join(assets, 'new-a1b2.js'), 'utf8')) !== 'new') {
    throw new Error('prepare overwrote a fresh build file');
  }

  // archive must keep the current asset and prune the one past the window.
  const result = await archive(assets, archiveDir);
  if (!existsSync(join(archiveDir, 'new-a1b2.js'))) {
    throw new Error('archive did not keep the current asset');
  }
  if (existsSync(join(archiveDir, 'old-c3d4.js'))) {
    throw new Error('archive did not prune an asset older than the retention window');
  }
  if (result.pruned !== 1) throw new Error(`archive pruned ${result.pruned} files, expected 1`);
  await rm(root, { recursive: true, force: true });
  console.log('retain-assets: self-test passed (merge, no-clobber, 30-day prune)');
}

const runDirectly = process.argv[1] && process.argv[1].endsWith('retain-assets.mjs');
if (runDirectly) {
  const mode = process.argv[2];
  const { assetsDir, archiveDir } = paths();
  if (mode === 'prepare') {
    if (!existsSync(assetsDir)) {
      console.error(`retain-assets: ${assetsDir} does not exist; nothing to prepare`);
      process.exit(1);
    }
    const copied = await prepare(assetsDir, archiveDir);
    console.log(`retain-assets: merged ${copied} archived file${copied === 1 ? '' : 's'} into ${assetsDir}`);
  } else if (mode === 'archive') {
    const { copied, pruned } = await archive(assetsDir, archiveDir);
    console.log(`retain-assets: archived ${copied} file${copied === 1 ? '' : 's'}, pruned ${pruned}`);
  } else if (mode === 'self-test') {
    await selfTest();
  } else {
    console.error('usage: node scripts/retain-assets.mjs prepare|archive|self-test');
    process.exit(1);
  }
}
