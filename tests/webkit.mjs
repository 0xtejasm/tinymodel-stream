// WebKit route run: the engine behind Safari, as a third gate.
//
// The fast suite is Chromium-only. This checks the promises most likely to be
// engine-specific: routes render, no console errors, the modal shortcut map
// opens, and the narrow layout does not overflow.
//
//   npx playwright-core install --with-deps webkit
//   npm run verify:webkit
import { webkit } from 'playwright-core';
import { BASE, ok, eq, includes, finish } from './lib.mjs';

const ROUTES = [
  '/',
  '/playground',
  '/pdf',
  '/tasks',
  '/tasks/redact-pdf',
  '/models/HuggingFaceTB/SmolLM2-135M-Instruct',
];

let browser;
try {
  browser = await webkit.launch({ headless: true });
} catch (error) {
  console.error(
    `WebKit could not start. Install it with: npx playwright-core install --with-deps webkit\n${String(error).split('\n')[0]}`,
  );
  process.exit(2);
}

for (const route of ROUTES) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    if (/cloudflareinsights\.com|\/cdn-cgi\/rum/.test(message.text())) return;
    errors.push(`console: ${message.text()}`);
  });
  const response = await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  eq(`webkit: ${route} answers 200`, response?.status(), 200);
  eq(`webkit: ${route} has no console errors`, errors, []);
  await context.close();
}

{
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.keyboard.press('Shift+/');
  await page.waitForSelector('#shortcuts', { state: 'visible', timeout: 4000 });
  includes('webkit: ? opens the shortcut map', await page.locator('#shortcuts').textContent(), 'Keyboard');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#shortcuts', { state: 'detached', timeout: 4000 });
  ok('webkit: Escape closes the shortcut map', true);
  await context.close();
}

for (const route of ['/', '/playground']) {
  const context = await browser.newContext({ viewport: { width: 360, height: 780 } });
  const page = await context.newPage();
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  ok(
    `webkit: 360px ${route} has no horizontal overflow`,
    overflow.scroll <= overflow.client + 1,
    JSON.stringify(overflow),
  );
  await context.close();
}

await browser.close();
finish();
