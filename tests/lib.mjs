// Shared helpers for the browser suites.
//
// Every suite exits non-zero on the first failed assertion set, so the same
// command gates a local run and CI. Assertions describe an outcome a user can
// observe, not the presence of a control.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export const BASE = (process.env.BASE_URL ?? 'http://127.0.0.1:4173').replace(/\/+$/, '');

/** Find a Chromium binary locally, in the Playwright cache, or on PATH. */
export function chromePath() {
  const candidates = [process.env.CHROME_PATH];
  const cache = join(process.env.HOME ?? '', '.cache', 'ms-playwright');
  if (existsSync(cache)) {
    for (const entry of readdirSync(cache).sort().reverse()) {
      if (!entry.startsWith('chromium-')) continue;
      candidates.push(
        join(cache, entry, 'chrome-linux64', 'chrome'),
        join(cache, entry, 'chrome-linux', 'chrome'),
        join(cache, entry, 'chrome-mac', 'Chromium.app', 'Contents', 'MacOS', 'Chromium'),
      );
    }
  }
  candidates.push(
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
  );
  return candidates.filter(Boolean).find((candidate) => existsSync(candidate));
}

const results = [];

function record(name, pass, detail) {
  results.push({ name, pass, detail });
  if (pass) {
    console.log(`ok   ${name}`);
  } else {
    console.log(`FAIL ${name}${detail ? `\n       ${detail}` : ''}`);
  }
}

export function ok(name, pass, detail = '') {
  record(name, Boolean(pass), pass ? '' : String(detail));
}

export function eq(name, actual, expected) {
  const pass = JSON.stringify(actual) === JSON.stringify(expected);
  record(name, pass, pass ? '' : `expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

export function atLeast(name, actual, floor) {
  const pass = typeof actual === 'number' && actual >= floor;
  record(name, pass, pass ? '' : `expected >= ${floor}, got ${actual}`);
}

export function includes(name, haystack, needle) {
  const pass = typeof haystack === 'string' && haystack.includes(needle);
  record(name, pass, pass ? '' : `${JSON.stringify(needle)} not in ${JSON.stringify(String(haystack).slice(0, 160))}`);
}

export function finish() {
  const failed = results.filter((entry) => !entry.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  if (failed.length) {
    console.log('\nfailed checks:');
    for (const entry of failed) console.log(` - ${entry.name}${entry.detail ? ` — ${entry.detail}` : ''}`);
    process.exitCode = 1;
  }
  return failed.length === 0;
}
