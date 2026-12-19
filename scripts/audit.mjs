// Accessibility audit with axe-core in a real browser.
//
// Usage:
//   1. npm run preview            (serve the production build)
//   2. npm run audit              (or BASE_URL=... CHROME_PATH=... npm run audit)
//
// Exits non-zero when any violation is found, so it can gate a release.
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const baseUrl = process.env.BASE_URL ?? 'http://127.0.0.1:4173';
const chromeCandidates = [process.env.CHROME_PATH];
// Any revision Playwright installed, not just the one on this machine.
const cache = `${process.env.HOME}/.cache/ms-playwright`;
if (existsSync(cache)) {
  for (const entry of readdirSync(cache).sort().reverse()) {
    if (!entry.startsWith('chromium-')) continue;
    chromeCandidates.push(
      `${cache}/${entry}/chrome-linux64/chrome`,
      `${cache}/${entry}/chrome-linux/chrome`,
      `${cache}/${entry}/chrome-mac/Chromium.app/Contents/MacOS/Chromium`,
    );
  }
}
chromeCandidates.push(
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
);
const executablePath = chromeCandidates.filter(Boolean).find((candidate) => existsSync(candidate));
if (!executablePath) {
  console.error('No Chrome/Chromium found. Set CHROME_PATH to a browser executable.');
  process.exit(2);
}

const routes = [
  '/',
  '/playground',
  '/models/HuggingFaceTB/SmolLM2-135M-Instruct',
  '/about',
  '/cookbook',
  '/changelog',
  '/pdf',
  '/privacy',
  '/terms',
  '/tasks',
  '/tasks/redact-pdf',
  '/tasks/ocr-scanned-pdf',
  '/tasks/extract-text-from-pdf',
  '/tasks/read-pdf-offline',
  '/tasks/split-pdf-pages',
  '/tasks/remove-pdf-pages',
  '/tasks/rotate-pdf-pages',
  '/tasks/extract-pdf-pages',
  '/tasks/ocr-invoice-offline',
  '/tasks/redact-pdf-court-filing',
  '/tasks/flatten-pdf-before-sharing',
  '/tasks/remove-pdf-metadata',
  '/does-not-exist',
];
const themes = ['dark', 'light'];
const targets = themes.flatMap((theme) => routes.map((route) => [route, theme]));
const runTags = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'best-practice'] } };

const browser = await chromium.launch({ executablePath, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

let total = 0;
for (const [route, theme] of targets) {
  await page.goto(`${baseUrl}${route}?theme=${theme}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.addScriptTag({ path: axePath });
  const violations = await page.evaluate(async (tags) => {
    const result = await window.axe.run(document, tags);
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      count: violation.nodes.length,
      targets: violation.nodes.slice(0, 2).map((node) => node.target.join(' ')),
    }));
  }, runTags);
  total += violations.length;
  console.log(`${route} [${theme}]: ${violations.length === 0 ? 'clean' : JSON.stringify(violations)}`);
}

// The shortcut map is a modal that no route load shows. Open it and audit it
// in both themes so a keyboard-only promise is checked by the same gate.
for (const theme of themes) {
  await page.goto(`${baseUrl}/?theme=${theme}`, { waitUntil: 'networkidle' });
  await page.keyboard.press('Shift+/');
  await page.waitForSelector('#shortcuts', { state: 'visible' });
  await page.waitForTimeout(250);
  await page.addScriptTag({ path: axePath });
  const violations = await page.evaluate(async (tags) => {
    const result = await window.axe.run(document, tags);
    return result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      count: violation.nodes.length,
      targets: violation.nodes.slice(0, 2).map((node) => node.target.join(' ')),
    }));
  }, runTags);
  total += violations.length;
  console.log(`shortcuts [${theme}]: ${violations.length === 0 ? 'clean' : JSON.stringify(violations)}`);
}

console.log('TOTAL VIOLATION TYPES:', total);
await browser.close();
process.exitCode = total > 0 ? 1 : 0;
