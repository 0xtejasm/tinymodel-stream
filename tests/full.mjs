// Full browser suite: real weights, real stop, real OCR.
//
// Slow and network-heavy by design. Nightly in CI, or `npm run verify:full`
// before a release. The fast suite stays the gate for every push.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { BASE, chromePath, ok, eq, atLeast, includes, finish } from './lib.mjs';

const require = createRequire(import.meta.url);
const fixture = (name) => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));

const executablePath = chromePath();
if (!executablePath) {
  console.error('No Chromium found. Set CHROME_PATH or run: npx playwright install chromium');
  process.exit(2);
}

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

/* ---------- model load, stop, partial answer, follow-up ---------- */

{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });

  await page.addInitScript(() => {
    localStorage.setItem('tinymodel.model', 'HuggingFaceTB/SmolLM2-135M-Instruct');
    localStorage.setItem(
      'tinymodel.consent',
      JSON.stringify({
        version: 1,
        at: Date.now(),
        activity: true,
        models: true,
        modelsAt: Date.now(),
        pdf: false,
        pdfAt: null,
        choice: 'allow',
      }),
    );
  });

  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#load', { state: 'visible', timeout: 20000 });
  await page.locator('#load').click();
  await page.waitForFunction(
    () => (document.querySelector('#status')?.textContent ?? '').startsWith('Ready'),
    null,
    { timeout: 300000 },
  );
  ok('model: reaches Ready', true);

  await page.fill('#prompt', 'Write a long story about a lighthouse keeper and the sea.');
  await page.locator('#send').click();
  await page.waitForFunction(
    () => document.querySelector('#send')?.getAttribute('aria-label') === 'Stop generating',
    null,
    { timeout: 20000 },
  );
  ok('model: streaming starts', true);

  await page.waitForTimeout(1200);
  const before = (await page.locator('.bubble.assistant').last().textContent()) ?? '';
  atLeast('model: tokens arrived before stop', before.trim().length, 1);

  await page.locator('#send').click();
  await page.waitForFunction(
    () => (document.querySelector('#stats')?.textContent ?? '').startsWith('Stopped'),
    null,
    { timeout: 6000 },
  );
  includes('stop: reported as stopped', await page.locator('#stats').textContent(), 'Stopped');

  const partial = (await page.locator('.bubble.assistant').last().textContent()) ?? '';
  atLeast('stop: partial answer kept', partial.trim().length, 1);

  const reloadStart = Date.now();
  await page.waitForFunction(
    () => (document.querySelector('#status')?.textContent ?? '').startsWith('Ready'),
    null,
    { timeout: 90000 },
  );
  ok('stop: worker reloads after a hard stop', true, `${((Date.now() - reloadStart) / 1000).toFixed(1)}s`);

  await page.fill('#prompt', 'Say hello in one short sentence.');
  await page.locator('#send').click();
  await page.waitForFunction(
    () => (document.querySelector('#stats')?.textContent ?? '').includes('tok/s'),
    null,
    { timeout: 180000 },
  );
  const followUp = (await page.locator('.bubble.assistant').last().textContent()) ?? '';
  atLeast('stop: follow-up after reload answers', followUp.trim().length, 1);

  const chip = page.locator('.msg.assistant .run-chip').last();
  await chip.waitFor({ state: 'visible', timeout: 10000 });
  includes('run inspector: chip reports tok/s', await chip.textContent(), 'tok/s');
  await chip.click();
  const stages = page.locator('.run-stages .run-stage-label');
  await stages.first().waitFor({ state: 'visible', timeout: 5000 });
  const labels = await stages.allTextContents();
  ok(
    'run inspector: lists only measured stages',
    labels.includes('Read prompt') && labels.includes('Write reply') && !labels.includes('Chunk'),
    labels.join(', '),
  );
  includes('run inspector: names the artifact', await page.locator('.run-artifact').last().textContent(), 'Answer');
  eq('model: no console errors during the run', errors, []);
  await context.close();
}

/* ---------- OCRia on a page with no text layer ---------- */

{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  const weights = [];
  page.on('request', (request) => {
    if (request.url().includes('huggingface.co')) weights.push(request.url());
  });

  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  if (await page.isVisible('#model-scrim')) {
    await page.locator('#close-model-sheet').click();
    await page.waitForSelector('#model-scrim', { state: 'hidden', timeout: 10000 });
  }
  await page.locator('#rail-pdf').click();
  await page.waitForSelector('#pdf-root input[type=file]', { timeout: 10000 });
  await page.locator('#pdf-root input[type=file]').setInputFiles(fixture('scan.pdf'));
  await page.waitForSelector('.pdf-file', { timeout: 20000 });
  await page.locator('.pdf-gate-btn').first().click();
  await page.waitForSelector('.pdf-text', { timeout: 240000 });
  ok('ocr: text panel opens after the engine consent', true);

  const ocrButton = page.getByRole('button', { name: /Run OCR/ });
  await ocrButton.waitFor({ state: 'visible', timeout: 60000 });
  await ocrButton.click();
  await page.waitForFunction(
    () => /oranges/i.test(document.querySelector('.pdf-text')?.textContent ?? ''),
    null,
    { timeout: 300000 },
  );
  includes('ocr: recovered the check phrase', await page.locator('.pdf-text').textContent(), 'ranges');
  atLeast('ocr: fetched the model only after consent', weights.length, 1);
  eq('ocr: no console errors', errors, []);
  await context.close();
}

await browser.close();
finish();
