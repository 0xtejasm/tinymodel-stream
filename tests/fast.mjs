// Fast browser suite: no model weights, no OCR engine.
//
// Covers the promises that can be broken by ordinary edits: routes render,
// consent is explicit and reversible, the download gate blocks before consent,
// PDF page ops work, and redaction removes text instead of covering it.
//
//   BASE_URL=http://127.0.0.1:4173 node tests/fast.mjs
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import zlib from 'node:zlib';
import { chromium } from 'playwright-core';
import { BASE, chromePath, ok, eq, atLeast, includes, finish } from './lib.mjs';
import { TASKS } from '../src/tasks.ts';
import { MODELS } from '../src/models.ts';
import { PAGE_META } from '../src/page-meta.ts';

const require = createRequire(import.meta.url);
const { PDFDocument } = require('pdf-lib');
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

// Failed same-origin responses are recorded with their URL, so a broken hashed
// asset names itself instead of surfacing only as "Failed to load resource".
const failuresByPage = new WeakMap();

async function open({ width = 1440, height = 900, colorScheme = 'dark' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, colorScheme });
  const page = await context.newPage();
  const errors = [];
  const failures = [];
  failuresByPage.set(page, failures);
  page.on('response', (response) => {
    const status = response.status();
    if (status < 400) return;
    const url = response.url();
    if (!url.startsWith(BASE)) return;
    if (/cloudflareinsights\.com|\/cdn-cgi\/rum/.test(url)) return;
    failures.push(`response ${status}: ${url}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    // Cloudflare injects its Web Analytics beacon at the edge. The CSP blocks
    // it, and the browser reports the blocked third-party script. That is the
    // desired outcome, not an application error.
    if (/cloudflareinsights\.com|\/cdn-cgi\/rum/.test(text)) return;
    errors.push(`console: ${text}`);
  });
  return { context, page, errors };
}

async function visit(page, path, errors) {
  errors.length = 0;
  const failures = failuresByPage.get(page);
  if (failures) failures.length = 0;
  const response = await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(450);
  for (const failure of failures ?? []) {
    if (!errors.some((message) => String(message).includes(failure))) errors.push(failure);
  }
  return response;
}

/* ---------- routes ---------- */

const routes = [
  ['/', 'Tiny models, real numbers.', 200],
  ['/chat', 'Chat', 200],
  ['/models/HuggingFaceTB/SmolLM2-135M-Instruct', 'SmolLM2', 200],
  ['/about', 'How it works', 200],
  ['/cookbook', 'Prompt cookbook', 200],
  ['/changelog', 'Changelog', 200],
  ['/pdf', 'Your PDFs stay on your device.', 200],
  ['/privacy', 'Privacy, in plain words', 200],
  ['/tasks', 'PDF tasks that never upload the file', 200],
  ['/tasks/redact-pdf', 'Redact a PDF without uploading it', 200],
  ['/tasks/ocr-scanned-pdf', 'OCR a scanned PDF in your browser', 200],
  ['/tasks/extract-text-from-pdf', 'Extract text from a PDF locally', 200],
  ['/tasks/read-pdf-offline', 'Read a PDF offline in your browser', 200],
  ['/tasks/split-pdf-pages', 'Split a PDF or export selected pages', 200],
  ['/tasks/remove-pdf-pages', 'Remove pages from a PDF', 200],
  ['/tasks/rotate-pdf-pages', 'Rotate and reorder PDF pages', 200],
  ['/tasks/extract-pdf-pages', 'Extract pages from a PDF', 200],
  ['/tasks/ocr-invoice-offline', 'OCR an invoice offline', 200],
  ['/tasks/redact-pdf-court-filing', 'Redact a PDF for a court filing', 200],
  ['/tasks/flatten-pdf-before-sharing', 'Flatten a PDF before sharing', 200],
  ['/tasks/remove-pdf-metadata', 'Remove PDF metadata without uploading it', 200],
  ['/tasks/does-not-exist', 'not found', 404],
  ['/does-not-exist', 'not found', 404],
];

for (const [route, expected, status = 200] of routes) {
  const { context, page, errors } = await open();
  const response = await visit(page, route, errors);
  eq(`${route} returns ${status}`, response?.status(), status);
  const heading = (await page.locator('h1:visible').first().textContent().catch(() => '')) ?? '';
  includes(`${route} heading`, heading.toLowerCase(), expected.toLowerCase());
  if (status === 200) {
    eq(`${route} has no console errors`, errors, []);
  } else {
    // A real 404 makes the browser log the failed document request, and the
    // response listener names that same URL. Nothing else may be logged: no
    // broken script, style or image on top of it.
    const expectedDocument404 = `response 404: ${BASE}${route}`;
    const unexpected = errors.filter((message) => {
      const text = String(message);
      if (/Failed to load resource.*404/.test(text)) return false;
      if (text === expectedDocument404) return false;
      return true;
    });
    eq(`${route} has no unexpected console errors`, unexpected, []);
  }
  await context.close();
}

/* ---------- the suite names a failed asset, and the page retries once ---------- */

{
  const { context, page, errors } = await open();
  let bundleHits = 0;
  const navigations = [];
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url());
  });
  await page.route('**/assets/index-*.js', (route) => {
    bundleHits += 1;
    if (bundleHits === 1) {
      return route.fulfill({ status: 404, contentType: 'text/javascript', body: '' });
    }
    return route.continue();
  });
  await visit(page, '/', errors);
  await page
    .waitForFunction(() => document.documentElement.dataset.appReady === '1', { timeout: 15000 })
    .catch(() => {});
  await page.waitForTimeout(200);
  ok(
    'suite: a 404 asset is named in the failure detail',
    errors.some((message) => /response 404: .*\/assets\/index-[^/]+\.js$/.test(String(message))),
    errors.join(' | '),
  );
  ok(
    'suite: a missing bundle reloads once',
    navigations.some((url) => url.includes('asset-retry=1')),
    navigations.join(' | '),
  );
  atLeast('suite: the retry fetches the bundle again', bundleHits, 2);
  ok('suite: the retried page clears the marker', !page.url().includes('asset-retry'), page.url());
  const retriedHeading = (await page.locator('h1:visible').first().textContent().catch(() => '')) ?? '';
  ok('suite: the retried page renders', retriedHeading.trim().length > 0, retriedHeading);
  await context.close();
}

/* ---------- a bundle that stays missing must not loop ---------- */

{
  const { context, page } = await open();
  let documents = 0;
  page.on('request', (request) => {
    if (request.resourceType() === 'document') documents += 1;
  });
  await page.route('**/assets/index-*.js', (route) =>
    route.fulfill({ status: 404, contentType: 'text/javascript', body: '' }),
  );
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' }).catch(() => {});
  await page.waitForTimeout(1500);
  eq('suite: a permanently missing bundle loads twice, not more', documents, 2);
  includes('suite: the marker stays after the second failure', page.url(), 'asset-retry=1');
  await context.close();
}

/* ---------- local task pages ---------- */

{
  const titles = new Set();
  for (const [route, needle] of [
    ['/tasks/redact-pdf', 'Redact a PDF'],
    ['/tasks/ocr-scanned-pdf', 'OCR a scanned PDF'],
    ['/tasks/extract-text-from-pdf', 'Extract text from a PDF'],
    ['/tasks/read-pdf-offline', 'Read a PDF offline'],
    ['/tasks/split-pdf-pages', 'Split a PDF'],
    ['/tasks/remove-pdf-pages', 'Remove pages from a PDF'],
    ['/tasks/rotate-pdf-pages', 'Rotate and reorder PDF pages'],
    ['/tasks/extract-pdf-pages', 'Extract pages from a PDF'],
    ['/tasks/ocr-invoice-offline', 'OCR an invoice offline'],
    ['/tasks/redact-pdf-court-filing', 'Redact a PDF for a court filing'],
    ['/tasks/flatten-pdf-before-sharing', 'Flatten a PDF before sharing'],
    ['/tasks/remove-pdf-metadata', 'Remove PDF metadata without uploading it'],
  ]) {
    const { context, page, errors } = await open();
    const engineRequests = [];
    page.on('request', (request) => {
      const url = request.url();
      if (url.includes('huggingface.co') || url.includes('assets.tinymodel.stream')) {
        engineRequests.push(url);
      }
    });
    await visit(page, route, errors);
    const title = await page.title();
    includes(`${route} title`, title, needle);
    titles.add(title);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    eq(`${route} canonical`, canonical, `https://tinymodel.stream${route}`);
    const description =
      (await page.locator('meta[name="description"]').getAttribute('content')) ?? '';
    ok(`${route} has a description`, description.length > 80, description);
    eq(`${route} loads no model or engine`, engineRequests, []);
    const cta = await page.locator('.task-actions a.btn').first().getAttribute('href');
    const slug = route.replace('/tasks/', '');
    eq(`${route} opens the PDF tool with its job`, cta, `/pdf?job=${slug}`);
    const jsonld = (await page.locator('script#task-jsonld').textContent()) ?? '';
    includes(`${route} FAQ structured data`, jsonld, 'FAQPage');
    eq(`${route} has one FAQ script, not two`, await page.locator('script#task-jsonld').count(), 1);
    await context.close();
  }
  eq('task page titles are unique', titles.size, 12);

  // The task CTA carries its slug into /pdf, and the tool names the job back.
  {
    const { context, page, errors } = await open();
    await visit(page, '/pdf?job=redact-pdf', errors);
    const banner = (await page.locator('.pdf-job').textContent()) ?? '';
    includes('pdf: job banner names the task', banner, 'Redact a PDF without uploading it');
    includes('pdf: job banner names the first step', banner, 'First step:');
    eq(
      'pdf: job banner links back to the task',
      await page.locator('.pdf-job a').getAttribute('href'),
      '/tasks/redact-pdf',
    );
    await page.locator('#pdf-page input[type=file]').setInputFiles(fixture('text.pdf'));
    await page.waitForSelector('.pdf-file', { timeout: 10000 });
    eq(
      'pdf: job banner steps aside once a file is open',
      await page.locator('.pdf-job').count(),
      0,
    );
    await context.close();
  }

  // A reader job names the engine cost before the gate, and a code-only job
  // does not pretend there is one. Neither loads a byte on arrival.
  {
    const { context, page, errors } = await open();
    const engineRequests = [];
    page.on('request', (request) => {
      const url = request.url();
      if (url.includes('assets.tinymodel.stream') || url.includes('huggingface.co')) {
        engineRequests.push(url);
      }
    });
    await visit(page, '/pdf?job=ocr-scanned-pdf', errors);
    const banner = (await page.locator('.pdf-job').textContent()) ?? '';
    includes('pdf: reader job banner names the wire cost', banner, '15 MB');
    includes('pdf: reader job banner names the disk cost', banner, '30 MB on disk');
    eq('pdf: reader job banner downloads nothing before consent', engineRequests, []);
    eq(
      'pdf: reader job banner carries the task page note',
      await page.locator('.pdf-job-cost').textContent(),
      TASKS.find((task) => task.slug === 'ocr-scanned-pdf').engineNote,
    );
    await context.close();
  }

  {
    const { context, page, errors } = await open();
    await visit(page, '/pdf?job=redact-pdf', errors);
    eq(
      'pdf: a code-only job shows no engine cost',
      await page.locator('.pdf-job-cost').count(),
      0,
    );
    await context.close();
  }

  {
    const { context, page, errors } = await open();
    await visit(page, '/pdf?job=not-a-real-task', errors);
    eq('pdf: an unknown job shows no banner', await page.locator('.pdf-job').count(), 0);
    await context.close();
  }

  const { context, page, errors } = await open();
  await visit(page, '/tasks', errors);
  eq('/tasks lists twelve tasks', await page.locator('.task-card').count(), 12);
  const links = await page
    .locator('.task-card')
    .evaluateAll((items) => items.map((item) => item.getAttribute('href')));
  ok(
    '/tasks links every task',
    links.length === 12 &&
      links.every((href) => typeof href === 'string' && href.startsWith('/tasks/')),
    links.join(', '),
  );
  eq('/tasks has no console errors', errors, []);
  await context.close();
}

/* ---------- no analytics beacon ---------- */

{
  for (const route of ['/', '/tasks/redact-pdf']) {
    const { context, page, errors } = await open();
    const beaconRequests = [];
    page.on('request', (request) => {
      const url = request.url();
      if (/cloudflareinsights\.com|\/cdn-cgi\/rum/.test(url)) beaconRequests.push(url);
    });
    const response = await visit(page, route, errors);
    eq(`${route} beacon requests`, beaconRequests, []);
    const policy =
      (await page
        .locator('meta[http-equiv="Content-Security-Policy"]')
        .getAttribute('content')) ?? '';
    includes(`${route} blocks third-party scripts`, policy, "script-src 'self'");
    eq(`${route} still answers 200`, response?.status(), 200);
    await context.close();
  }
}

/* The old playground URL is a permanent redirect to the chat. */
{
  for (const [route, target] of [
    ['/playground', '/chat'],
    ['/playground?model=abc', '/chat?model=abc'],
  ]) {
    const response = await fetch(`${BASE}${route}`, { redirect: 'manual' });
    eq(`${route} is a 301`, response.status, 301);
    eq(
      `${route} redirects to the chat`,
      new URL(response.headers.get('location') ?? '', BASE).pathname +
        new URL(response.headers.get('location') ?? '', BASE).search,
      target,
    );
  }
}

/* ---------- /chat carries the PDF drawer; /pdf still has its own page ---------- */

{
  const { context, page, errors } = await open();
  await visit(page, '/chat', errors);
  eq('chat: the conversation is the page', await page.isVisible('#playground'), true);
  eq('chat: the PDF drawer starts closed', await page.isVisible('#pdf-drawer'), false);

  // A first visit opens the Local model sheet over the conversation.
  if (await page.isVisible('#model-scrim')) {
    await page.locator('#close-model-sheet').click();
    await page.waitForSelector('#model-scrim', { state: 'hidden', timeout: 5000 });
  }

  await page.locator('#rail-pdf').click();
  await page.waitForSelector('.pdf-guide', { timeout: 10000 });
  eq('chat: the drawer opens from the rail', await page.isVisible('#pdf-drawer'), true);
  eq('chat: twelve task guides in the drawer', await page.locator('.pdf-guide').count(), 12);
  includes(
    'chat: a guide links to its full task page',
    (await page.locator('.pdf-guide').first().textContent()) ?? '',
    'Open the full task page',
  );
  await page.locator('#close-pdf').click();
  eq('chat: the drawer closes', await page.isVisible('#pdf-drawer'), false);

  await page.locator('#pdf-file').setInputFiles(fixture('text.pdf'));
  await page.waitForSelector('#pdf-drawer .pdf-file', { timeout: 15000 });
  includes(
    'chat: the attached file is summarized in the drawer',
    (await page.locator('#pdf-drawer .pdf-file').textContent()) ?? '',
    '3 pages',
  );
  eq('chat: the drawer does not fetch the reader engine', await page.evaluate(() => performance.getEntriesByType('resource').filter((entry) => /liteparse|huggingface\.co/.test(entry.name)).length), 0);
  eq('chat: no console errors', errors, []);
  await context.close();
}

/* ---------- model runtime CSP ---------- */

// Cloudflare delivers ONNX Runtime as an ES module from our own R2 origin and
// the worker dynamic-imports it. `script-src 'self'` alone blocks that import
// in production (the header is not applied by `vite preview`), so both the meta
// policy and any served header must name the asset origin.
{
  const workerSource = await readFile(new URL('../src/worker.ts', import.meta.url), 'utf8');
  const ortVersion = /const ORT_VERSION = '([^']+)'/.exec(workerSource)?.[1];
  ok('csp: ORT version is declared', Boolean(ortVersion));
  for (const route of ['/chat', '/pdf']) {
    const { context, page, errors } = await open();
    const response = await visit(page, route, errors);
    const meta =
      (await page
        .locator('meta[http-equiv="Content-Security-Policy"]')
        .getAttribute('content')) ?? '';
    includes(
      `csp: ${route} meta allows the ORT origin`,
      meta,
      'https://assets.tinymodel.stream',
    );
    includes(`csp: ${route} meta keeps the self-only base`, meta, "script-src 'self'");
    ok(
      `csp: ${route} meta does not allow the beacon origin`,
      !meta.includes('cloudflareinsights.com'),
    );
    const header = response?.headers()['content-security-policy'] ?? '';
    if (header) {
      includes(
        `csp: ${route} header allows the ORT origin`,
        header,
        'https://assets.tinymodel.stream',
      );
      ok(
        `csp: ${route} header does not allow the beacon origin`,
        !header.includes('cloudflareinsights.com'),
      );
    }
    await context.close();
  }
}

/* The meta policy and the `_headers` response are two copies of one promise.
   `vite preview` never applies `_headers`, so a meta-only edit can pass
   locally and still break the deployed model import. Compare the source files
   here, before any deploy. */
{
  const indexHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const headersFile = await readFile(new URL('../public/_headers', import.meta.url), 'utf8');
  const metaPolicy =
    /http-equiv="Content-Security-Policy"\s+content="([^"]+)"/.exec(indexHtml)?.[1] ?? '';
  const headerPolicy =
    /^\s*Content-Security-Policy:\s*(.+)$/m.exec(headersFile)?.[1]?.trim() ?? '';
  const scriptSrc = (policy) =>
    /(?:^|;\s*)script-src\s+([^;]+)/.exec(policy)?.[1]?.trim() ?? '';
  const normalize = (value) => value.split(/\s+/).filter(Boolean).join(' ');

  ok('csp: index.html carries a meta policy', metaPolicy.length > 0);
  ok('csp: _headers carries a response policy', headerPolicy.length > 0);
  eq(
    'csp: meta and header script-src match',
    normalize(scriptSrc(metaPolicy)),
    normalize(scriptSrc(headerPolicy)),
  );
  includes('csp: meta names the R2 origin', metaPolicy, 'https://assets.tinymodel.stream');
  includes('csp: header names the R2 origin', headerPolicy, 'https://assets.tinymodel.stream');
  ok(
    'csp: neither copy allows the beacon origin',
    !metaPolicy.includes('cloudflareinsights.com') &&
      !headerPolicy.includes('cloudflareinsights.com'),
  );
}

/* ---------- landing contract ---------- */

{
  const { context, page, errors } = await open();
  const weightRequests = [];
  page.on('request', (request) => {
    if (/huggingface\.co|\.wasm|cdn\.jsdelivr/.test(request.url())) weightRequests.push(request.url());
  });
  await visit(page, '/', errors);
  eq('landing: catalog cards', await page.locator('.catalog-card').count(), 8);

  const search = page.locator('#catalog-search');
  await search.fill('qwen');
  await page.waitForTimeout(150);
  eq('landing: search narrows cards', await page.locator('.catalog-card').count(), 4);
  await search.fill('');
  await page.waitForTimeout(150);
  eq('landing: clearing search restores cards', await page.locator('.catalog-card').count(), 8);

  const sizeGroup = page.locator('#catalog-filters [aria-label="Model size"]');
  await sizeGroup.getByRole('button', { name: /≤500 MB/ }).click();
  await page.waitForTimeout(150);
  eq('landing: size filter narrows cards', await page.locator('.catalog-card').count(), 4);
  await sizeGroup.getByRole('button', { name: /^Any/ }).click();
  await page.waitForTimeout(150);
  eq('landing: size filter clears', await page.locator('.catalog-card').count(), 8);

  const licenseGroup = page.locator('#catalog-filters [aria-label="Model license"]');
  eq(
    'landing: absent licence family is disabled, not hidden',
    await licenseGroup.getByRole('button', { name: /Gemma/ }).isDisabled(),
    true,
  );
  await licenseGroup.getByRole('button', { name: /Apache/ }).click();
  await page.waitForTimeout(150);
  eq('landing: licence filter keeps Apache models', await page.locator('.catalog-card').count(), 8);
  await licenseGroup.getByRole('button', { name: /^Any/ }).click();

  const kindGroup = page.locator('#catalog-filters [aria-label="What the model handles"]');
  eq(
    'landing: no vision models yet is stated',
    await kindGroup.getByRole('button', { name: /Vision/ }).isDisabled(),
    true,
  );
  eq(
    'landing: on-device chip is disabled when nothing is cached',
    await page.getByRole('button', { name: /On this device/ }).isDisabled(),
    true,
  );

  await search.fill('zzzz-not-a-model');
  await page.waitForTimeout(150);
  eq('landing: impossible search shows no cards', await page.locator('.catalog-card').count(), 0);
  includes(
    'landing: empty state explains the filter',
    (await page.locator('#catalog-empty').textContent()) ?? '',
    'No models match',
  );
  await page.locator('#catalog-clear').click();
  await page.waitForTimeout(150);
  eq('landing: clear filters restores cards', await page.locator('.catalog-card').count(), 8);
  eq('landing: playground hidden', await page.isVisible('#playground'), false);
  eq('landing: no weights fetched', weightRequests, []);
  await context.close();
}

/* ---------- consent ---------- */

{
  const { context, page, errors } = await open();
  await visit(page, '/', errors);
  ok('consent: bar shown before any choice', await page.locator('.consent-bar').isVisible());
  eq('consent: no record before choice', await page.evaluate(() => localStorage.getItem('tinymodel.consent')), null);

  await page.getByRole('button', { name: 'Essential only' }).click();
  await page.waitForTimeout(250);
  const record = await page.evaluate(() => JSON.parse(localStorage.getItem('tinymodel.consent') ?? 'null'));
  eq('consent: essential choice recorded', record?.choice, 'essential');
  eq('consent: essential writes no history', record?.activity, false);
  eq('consent: essential keeps no models', record?.models, false);
  eq('consent: bar gone after choice', await page.locator('.consent-bar').count(), 0);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(300);
  eq('consent: bar stays gone after reload', await page.locator('.consent-bar').count(), 0);
  await context.close();
}

{
  const { context, page, errors } = await open();
  await visit(page, '/', errors);
  await page.getByRole('button', { name: 'Details' }).click();
  await page.waitForTimeout(200);
  const dialog = page.locator('dialog.consent-dialog');
  ok('consent: details dialog opens', await dialog.isVisible());
  includes('consent: details names the PDF engine', await dialog.textContent(), 'PDF engine');
  includes('consent: details offers erasure', await dialog.textContent(), 'Delete everything');
  ok('consent: details links the notice', (await dialog.locator('a[href="/privacy"]').count()) > 0);
  await page.getByRole('button', { name: 'Close privacy settings' }).click();
  await page.waitForTimeout(250);
  ok('consent: details dialog closes', !(await dialog.isVisible()));
  await context.close();
}

/* ---------- model download gate ---------- */

{
  const { context, page, errors } = await open();
  const weightRequests = [];
  page.on('request', (request) => {
    if (/huggingface\.co/.test(request.url())) weightRequests.push(request.url());
  });
  await visit(page, '/chat', errors);
  await page.waitForSelector('#load-gate', { state: 'visible', timeout: 15000 });
  ok('gate: download button disabled before consent', await page.locator('#load').isDisabled());
  const gateText = (await page.locator('#load-gate').textContent()) ?? '';
  includes('gate: states the size', gateText, 'MB');
  includes(
    'gate: the model pill names the download size before the sheet opens',
    (await page.locator('#model-pill').textContent()) ?? '',
    'MB',
  );
  eq('gate: no weights fetched before consent', weightRequests, []);

  await page.locator('#store-consent').check();
  await page.waitForTimeout(200);
  ok('gate: checking storage enables the download', !(await page.locator('#load').isDisabled()));
  eq('gate: still nothing fetched until pressed', weightRequests, []);
  await context.close();
}

/* ---------- read aloud gate ---------- */

{
  const { context, page, errors } = await open();
  const ttsRequests = [];
  page.on('request', (request) => {
    if (/huggingface\.co|\/tts\//.test(request.url())) ttsRequests.push(request.url());
  });
  await page.addInitScript(() => {
    const now = Date.now();
    localStorage.setItem(
      'tinymodel.consent',
      JSON.stringify({
        version: 1,
        at: now,
        activity: true,
        models: false,
        modelsAt: null,
        pdf: false,
        pdfAt: null,
        choice: 'allow',
      }),
    );
    localStorage.setItem(
      'tinymodel.conversations',
      JSON.stringify([
        {
          id: 'conv-tts',
          title: 'Read aloud',
          model: 'HuggingFaceTB/SmolLM2-360M-Instruct',
          createdAt: now,
          updatedAt: now,
        },
      ]),
    );
    localStorage.setItem(
      'tinymodel.conversation.conv-tts',
      JSON.stringify([
        { role: 'user', text: 'read this' },
        { role: 'assistant', text: 'Hello world. This is the read aloud path.' },
      ]),
    );
  });

  await visit(page, '/chat', errors);
  await page.waitForTimeout(500);
  if (await page.locator('#close-model-sheet').isVisible()) {
    await page.locator('#close-model-sheet').click();
  }
  await page.locator('.history-item-title').first().click();
  await page.waitForTimeout(300);

  const speak = page.locator('button[aria-label="Read aloud"]').last();
  ok('read aloud: offered on a finished answer', await speak.isVisible());
  eq('read aloud: nothing fetched before consent', ttsRequests, []);

  await speak.click();
  await page.waitForTimeout(250);
  const consent = page.locator('.tts-consent');
  ok('read aloud: consent opens before any download', await consent.isVisible());
  const sentence = (await consent.textContent()) ?? '';
  includes('read aloud: names the model size', sentence, 'MB of voice weights');
  includes('read aloud: names the pronunciation data', sentence, 'MB of pronunciation data');
  includes('read aloud: says nothing is uploaded', sentence, 'Nothing is uploaded');
  includes('read aloud: says the files are kept for next time', sentence, 'kept on this device');
  eq('read aloud: opening consent fetches nothing', ttsRequests, []);

  await page.getByRole('button', { name: 'Not now' }).click();
  await page.waitForTimeout(200);
  ok('read aloud: declining closes the consent', !(await consent.isVisible()));
  eq('read aloud: declining fetches nothing', ttsRequests, []);

  // Only after the explicit consent click do the dictionary and weights get
  // requested. The routes are aborted so the fast suite stays weightless; the
  // app must report the failure in place instead of throwing.
  await context.route('**/tts/cmudict.txt.gz', (route) => route.abort());
  await context.route('**/huggingface.co/**', (route) => route.abort());
  await speak.click();
  await page.waitForTimeout(250);
  await consent.getByRole('button', { name: 'Read aloud' }).click();
  await page.waitForTimeout(900);
  ok(
    'read aloud: consent starts the pronunciation download',
    ttsRequests.some((url) => url.includes('/tts/cmudict.txt.gz')),
    JSON.stringify(ttsRequests),
  );
  ok(
    'read aloud: the failed download is reported in place',
    (await page.locator('.tts-status.is-error').count()) === 1,
  );
  ok(
    'read aloud: no exception escapes',
    errors.filter((message) => !/ERR_FAILED|Failed to load resource/.test(message)).length === 0,
    JSON.stringify(errors),
  );
  await context.close();
}

/* ---------- conversation history ---------- */

{
  const { context, page, errors } = await open();
  await page.addInitScript(() => {
    const now = Date.now();
    localStorage.setItem(
      'tinymodel.consent',
      JSON.stringify({
        version: 1,
        at: now,
        activity: true,
        models: false,
        modelsAt: null,
        pdf: false,
        pdfAt: null,
        choice: 'allow',
      }),
    );
    localStorage.setItem(
      'tinymodel.conversations',
      JSON.stringify([
        {
          id: 'conv-a',
          title: 'First saved chat',
          model: 'HuggingFaceTB/SmolLM2-360M-Instruct',
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'conv-b',
          title: 'Older saved chat',
          model: 'HuggingFaceTB/SmolLM2-360M-Instruct',
          createdAt: now - 9 * 86400000,
          updatedAt: now - 9 * 86400000,
        },
      ]),
    );
    localStorage.setItem(
      'tinymodel.conversation.conv-a',
      JSON.stringify([
        { role: 'user', text: 'hello there' },
        { role: 'assistant', text: 'hi, this is the reply' },
      ]),
    );
    localStorage.setItem(
      'tinymodel.conversation.conv-b',
      JSON.stringify([
        { role: 'user', text: 'older prompt' },
        { role: 'assistant', text: 'older reply' },
      ]),
    );
  });

  await visit(page, '/chat', errors);
  const dismissModelSheet = async () => {
    if (await page.locator('#close-model-sheet').isVisible()) {
      await page.locator('#close-model-sheet').click();
    }
  };
  await dismissModelSheet();
  eq('history: two saved chats are listed', await page.locator('.history-item').count(), 2);
  eq('history: groups are Today then Older', await page.locator('.history-group-label').allTextContents(), [
    'Today',
    'Older',
  ]);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(450);
  await dismissModelSheet();
  eq('history: two chats survive reload', await page.locator('.history-item').count(), 2);

  await page.locator('.history-item-title').first().click();
  await page.waitForTimeout(200);
  includes(
    'history: opening a chat restores its messages',
    (await page.locator('#chat').textContent()) ?? '',
    'hello there',
  );
  eq('history: the open chat is marked', await page.locator('.history-item.is-active').count(), 1);

  await page.locator('.history-item.is-active .history-icon[aria-label^="Rename"]').click();
  const rename = page.locator('.history-rename');
  ok('history: rename focuses an input', await rename.evaluate((el) => el === document.activeElement));
  await rename.fill('Renamed on device');
  await rename.press('Enter');
  await page.waitForTimeout(200);
  eq(
    'history: rename updates the list',
    await page.locator('.history-item.is-active .history-item-name').textContent(),
    'Renamed on device',
  );
  eq(
    'history: rename is stored',
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('tinymodel.conversations') ?? '[]').find(
          (record) => record.id === 'conv-a',
        )?.title,
    ),
    'Renamed on device',
  );

  await page.locator('.history-new').click();
  await page.waitForTimeout(200);
  eq('history: new chat keeps the saved list', await page.locator('.history-item').count(), 2);
  includes(
    'history: new chat starts an empty transcript',
    (await page.locator('#chat').textContent()) ?? '',
    'Ask something small',
  );

  const row = page.locator('.history-item', { hasText: 'Renamed on device' });
  await row.hover();
  await row.locator('.history-icon[aria-label^="Delete"]').click();
  await page.waitForTimeout(200);
  eq('history: delete leaves one chat', await page.locator('.history-item').count(), 1);
  const afterDelete = await page.evaluate(() => ({
    ids: JSON.parse(localStorage.getItem('tinymodel.conversations') ?? '[]').map(
      (record) => record.id,
    ),
    body: localStorage.getItem('tinymodel.conversation.conv-a'),
  }));
  eq('history: delete removes the record', afterDelete.ids, ['conv-b']);
  eq('history: delete removes the cache entry', afterDelete.body, null);
  eq('history: no console errors', errors, []);
  await context.close();
}

{
  const { context, page, errors } = await open();
  await page.addInitScript(() => {
    const now = Date.now();
    localStorage.setItem(
      'tinymodel.consent',
      JSON.stringify({
        version: 1,
        at: now,
        activity: true,
        models: false,
        modelsAt: null,
        pdf: false,
        pdfAt: null,
        choice: 'allow',
      }),
    );
    localStorage.setItem(
      'tinymodel.conversations',
      JSON.stringify([
        {
          id: 'conv-off',
          title: 'Should be erased',
          model: 'HuggingFaceTB/SmolLM2-360M-Instruct',
          createdAt: now,
          updatedAt: now,
        },
      ]),
    );
    localStorage.setItem(
      'tinymodel.conversation.conv-off',
      JSON.stringify([{ role: 'user', text: 'erase me' }]),
    );
  });

  await visit(page, '/privacy', errors);
  await page.getByRole('button', { name: 'Manage local data' }).click();
  await page.waitForTimeout(200);
  const historySwitch = page.getByRole('switch', { name: 'Keep local history' });
  eq('history: local history starts on', await historySwitch.getAttribute('aria-checked'), 'true');
  await historySwitch.click();
  await page.waitForTimeout(300);
  const erased = await page.evaluate(() => ({
    index: localStorage.getItem('tinymodel.conversations'),
    body: localStorage.getItem('tinymodel.conversation.conv-off'),
  }));
  eq('history: turning it off removes the record', erased.index, null);
  eq('history: turning it off removes the body', erased.body, null);
  await context.close();
}

/* ---------- PDF page ops and real redaction ---------- */

{
  const { context, page, errors } = await open({ acceptDownloads: true });
  const engineRequests = [];
  page.on('request', (request) => {
    if (/liteparse|huggingface\.co|\.wasm/.test(request.url())) engineRequests.push(request.url());
  });

  const response = await visit(page, '/pdf', errors);
  eq('/pdf returns 200', response?.status(), 200);
  includes(
    'pdf: the drop note states both caps before a file is chosen',
    await page.locator('.pdf-drop-note').textContent(),
    'up to 60 MB, 400 pages',
  );
  await page.locator('#pdf-page input[type=file]').setInputFiles(fixture('text.pdf'));
  await page.waitForFunction(() => document.querySelectorAll('.pdf-page-card').length === 3, null, { timeout: 20000 });
  eq('pdf: three thumbnails', await page.locator('.pdf-page-card').count(), 3);
  includes('pdf: file summary shows page count', await page.locator('.pdf-file').textContent(), '3 pages');
  includes(
    'pdf: export panel states the new file carries no document fields',
    await page.locator('.pdf-export-panel').textContent(),
    'no Title, Author, Subject, Keywords, Producer, Creator or dates',
  );
  eq('pdf: engine not fetched before consent', engineRequests, []);

  await page.getByRole('button', { name: 'Rotate page right' }).click();
  await page.getByRole('button', { name: 'Redact' }).click();
  const layer = page.locator('.pdf-redact-layer');
  const box = await layer.boundingBox();
  ok('pdf: redaction layer is present', Boolean(box));
  if (box) {
    await page.mouse.move(box.x + box.width * 0.15, box.y + box.height * 0.2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.3, { steps: 6 });
    await page.mouse.up();
  }
  eq('pdf: one redaction box drawn', await page.locator('.pdf-redact-box').count(), 1);

  const downloadEvent = page.waitForEvent('download', { timeout: 30000 });
  await page.getByRole('button', { name: /^Export 3 pages$/ }).click();
  const download = await downloadEvent;
  const out = join(tmpdir(), 'tinymodel-export.pdf');
  await download.saveAs(out);
  eq('pdf: export filename', download.suggestedFilename().endsWith('.pdf'), true);
  await page.waitForSelector('.pdf-ok', { timeout: 10000 });
  includes(
    'pdf: export notice says the opened file was not modified',
    (await page.locator('.pdf-ok').textContent()) ?? '',
    'The opened file was not modified.',
  );

  const bytes = await readFile(out);
  const exported = await PDFDocument.load(bytes, { updateMetadata: false });
  eq('pdf: exported page count', exported.getPageCount(), 3);
  ok('pdf: export carries no Info dict', !exported.context.trailerInfo.Info);
  eq('pdf: export has no Title', exported.getTitle(), undefined);
  eq('pdf: export has no Author', exported.getAuthor(), undefined);
  eq('pdf: export has no Subject', exported.getSubject(), undefined);
  eq('pdf: export has no Keywords', exported.getKeywords(), undefined);
  eq('pdf: export has no Producer', exported.getProducer(), undefined);
  eq('pdf: export has no Creator', exported.getCreator(), undefined);
  eq('pdf: export has no CreationDate', exported.getCreationDate(), undefined);
  eq('pdf: export has no ModificationDate', exported.getModificationDate(), undefined);
  const first = exported.getPage(0);
  // A redacted page is rasterised, so rotation shows up in the raster's
  // dimensions rather than as a page /Rotate flag.
  ok('pdf: rotation changes the raster orientation', first.getWidth() > first.getHeight(), `${Math.round(first.getWidth())}×${Math.round(first.getHeight())}`);

  const parts = (() => {
    const contents = first.node.Contents();
    const resolved = exported.context.lookup(contents);
    return resolved?.asArray ? resolved.asArray() : [contents];
  })();
  let ops = '';
  for (const ref of parts) {
    const stream = exported.context.lookup(ref);
    if (!stream) continue;
    const raw = stream.getContents ? stream.getContents() : stream.contents;
    const buffer = raw instanceof Uint8Array ? raw : raw?.contents;
    if (!buffer) continue;
    try {
      ops += zlib.inflateSync(Buffer.from(buffer)).toString('latin1');
    } catch {
      ops += Buffer.from(buffer).toString('latin1');
    }
  }
  eq('pdf: redacted page has no text operators', (ops.match(/\bTj\b|\bTJ\b/g) ?? []).length, 0);
  atLeast('pdf: redacted page is an image', (ops.match(/\bDo\b/g) ?? []).length, 1);

  const second = exported.getPage(1);
  const secondContents = exported.context.lookup(second.node.Contents());
  const secondParts = secondContents?.asArray ? secondContents.asArray() : [second.node.Contents()];
  let secondOps = '';
  for (const ref of secondParts) {
    const stream = exported.context.lookup(ref);
    if (!stream) continue;
    const raw = stream.getContents ? stream.getContents() : stream.contents;
    const buffer = raw instanceof Uint8Array ? raw : raw?.contents;
    if (!buffer) continue;
    try {
      secondOps += zlib.inflateSync(Buffer.from(buffer)).toString('latin1');
    } catch {
      secondOps += Buffer.from(buffer).toString('latin1');
    }
  }
  atLeast('pdf: unmarked page keeps its text', (secondOps.match(/\bTj\b|\bTJ\b/g) ?? []).length, 1);

  await page.locator('.pdf-flatten input').check();
  const flattenEvent = page.waitForEvent('download', { timeout: 60000 });
  await page.getByRole('button', { name: /^Export 3 pages$/ }).click();
  const flattened = await flattenEvent;
  const flatOut = join(tmpdir(), 'tinymodel-flattened.pdf');
  await flattened.saveAs(flatOut);
  const flatDoc = await PDFDocument.load(await readFile(flatOut));
  eq('pdf: flatten keeps the page count', flatDoc.getPageCount(), 3);
  let flatText = 0;
  let flatImages = 0;
  for (let index = 0; index < flatDoc.getPageCount(); index += 1) {
    const pageRef = flatDoc.getPage(index);
    const contents = flatDoc.context.lookup(pageRef.node.Contents());
    const pageParts = contents?.asArray ? contents.asArray() : [pageRef.node.Contents()];
    let pageOps = '';
    for (const ref of pageParts) {
      const stream = flatDoc.context.lookup(ref);
      if (!stream) continue;
      const raw = stream.getContents ? stream.getContents() : stream.contents;
      const buffer = raw instanceof Uint8Array ? raw : raw?.contents;
      if (!buffer) continue;
      try {
        pageOps += zlib.inflateSync(Buffer.from(buffer)).toString('latin1');
      } catch {
        pageOps += Buffer.from(buffer).toString('latin1');
      }
    }
    flatText += (pageOps.match(/\bTj\b|\bTJ\b/g) ?? []).length;
    flatImages += (pageOps.match(/\bDo\b/g) ?? []).length;
  }
  eq('pdf: flattened export has no text operators', flatText, 0);
  atLeast('pdf: flattened export is images on every page', flatImages, 3);
  eq('pdf: no engine fetched during editing', engineRequests, []);
  await context.close();
}

/* ---------- keyboard shortcut map ---------- */

{
  const { context, page, errors } = await open();
  await visit(page, '/', errors);
  await page.keyboard.press('Shift+/');
  await page.waitForSelector('#shortcuts', { state: 'visible', timeout: 4000 });
  const map = await page.locator('#shortcuts').textContent();
  includes('shortcuts: lists the model search', map, 'Search models');
  includes('shortcuts: lists the composer key', map, 'Focus the message box');
  await page.keyboard.press('Shift+/');
  await page.waitForSelector('#shortcuts', { state: 'detached', timeout: 4000 });
  ok('shortcuts: ? toggles the map closed', true);
  await page.locator('#shortcuts-open').click();
  await page.waitForSelector('#shortcuts', { state: 'visible', timeout: 4000 });
  ok('shortcuts: footer button opens the map', true);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#shortcuts', { state: 'detached', timeout: 4000 });
  eq('shortcuts: no console errors', errors, []);
  await context.close();
}

/* ---------- mobile drawer gesture ---------- */

{
  const { context, page, errors } = await open({ width: 360, height: 780 });
  await visit(page, '/chat', errors);
  // On a first visit the Local sheet opens over the conversation.
  const closeSheet = page.locator('#close-model-sheet');
  if (await closeSheet.isVisible()) await closeSheet.click();
  await page.waitForTimeout(200);
  await page.locator('#history-toggle').click();
  await page.waitForFunction(
    () => document.querySelector('#history-rail')?.classList.contains('is-open'),
    null,
    { timeout: 4000 },
  );
  // Let the slide-in transition settle before measuring where to drag.
  await page.waitForTimeout(400);
  const box = await page.locator('#history-rail').boundingBox();
  const startX = box.x + box.width - 30;
  const y = box.y + Math.min(120, box.height / 2);
  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.mouse.move(startX - 140, y, { steps: 8 });
  await page.mouse.up();
  await page.waitForFunction(
    () => !document.querySelector('#history-rail')?.classList.contains('is-open'),
    null,
    { timeout: 4000 },
  );
  ok('drawer: swipe left closes the history rail', true);
  eq('drawer: no console errors', errors, []);
  await context.close();
}

/* ---------- no horizontal overflow ---------- */

const overflowRoutes = [
  '/',
  '/pdf',
  '/chat',
  '/tasks',
  '/about',
  '/cookbook',
  '/privacy',
  '/changelog',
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
  '/models/HuggingFaceTB/SmolLM2-135M-Instruct',
];

for (const width of [320, 360, 768]) {
  for (const route of overflowRoutes) {
    const { context, page, errors } = await open({ width, height: 900 });
    await visit(page, route, errors);
    const overflow = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    ok(`${width}px ${route} has no horizontal overflow`, overflow.scroll <= overflow.client + 1, JSON.stringify(overflow));
    await context.close();
  }
}

/* ---------- static contract ---------- */

{
  const shell = await fetch(`${BASE}/`);
  eq('static: shell is HTML', shell.headers.get('content-type')?.includes('text/html'), true);
  ok('static: no cookie is set', !shell.headers.get('set-cookie'));

  const sw = await fetch(`${BASE}/sw.js`);
  eq('static: service worker served', sw.status, 200);
  const swText = await sw.text();
  includes('static: cache version is current', swText, "const CACHE = 'tinymodel-v6'");

  // Every worker is created from a URL, so none of them is in the HTML. The
  // offline shell has to list each chunk; a missing one is an offline failure.
  const buildAssets = JSON.parse(
    swText.match(/const BUILD_ASSETS = (\[[^\]]*\]);/)?.[1] ?? '[]',
  );
  for (const [label, pattern] of [
    ['chat model worker', /^\/assets\/worker-.+\.js$/],
    ['PDF page worker', /^\/assets\/pdf-worker-.+\.js$/],
    ['read-aloud speech worker', /^\/assets\/tts-worker-.+\.js$/],
  ]) {
    ok(
      `static: the offline shell precaches the ${label}`,
      buildAssets.some((asset) => pattern.test(asset)),
      buildAssets.join(', '),
    );
  }
  eq(
    'static: the offline shell has no duplicate entries',
    buildAssets.length,
    new Set(buildAssets).size,
  );

  // The precache is only worth anything if the cache really answers with the
  // network cut. Register, wait for control, then fetch the speech worker
  // offline through the service worker.
  {
    const speechWorker = buildAssets.find((asset) => /tts-worker/.test(asset));
    const { context, page, errors } = await open();
    await visit(page, '/about', errors);
    const controlled = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise((resolve) => {
          navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), {
            once: true,
          });
        });
      }
      return Boolean(navigator.serviceWorker.controller) && Boolean(registration.active);
    });
    eq('offline: the page is controlled by the service worker', controlled, true);
    const precached = await page.evaluate(async (asset) => {
      for (let attempt = 0; attempt < 60; attempt += 1) {
        if (await caches.match(`${location.origin}${asset}`)) return true;
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
      return false;
    }, speechWorker);
    eq('offline: the speech worker is in the precache', precached, true);
    await context.setOffline(true);
    const offlineWorker = await page.evaluate(
      (asset) => fetch(`${location.origin}${asset}`).then((response) => response.ok),
      speechWorker,
    );
    eq('offline: the speech worker still answers with the network cut', offlineWorker, true);
    eq('offline: no page errors while offline', errors, []);
    await context.setOffline(false);
    await context.close();
  }

  const catalogResponse = await fetch(`${BASE}/android/models.json`);
  eq('static: android catalog is served', catalogResponse.status, 200);
  const catalog = await catalogResponse.json();
  eq('static: android catalog schema', catalog.schema, 1);
  atLeast('static: android catalog has models', catalog.models?.length ?? 0, 1);
  eq(
    'static: android catalog urls are publisher https',
    catalog.models.every((model) => model.downloadUrl.startsWith('https://huggingface.co/')),
    true,
  );
  eq(
    'static: android catalog pins commits',
    catalog.models.every((model) => /\/resolve\/[a-f0-9]{40}\//.test(model.downloadUrl)),
    true,
  );
  eq(
    'static: android catalog names a licence for every model',
    catalog.models.every((model) => typeof model.license === 'string' && model.license.trim()),
    true,
  );
  eq(
    'static: android catalog has sha256 for every model',
    catalog.models.every((model) => /^[a-f0-9]{64}$/.test(model.sha256 ?? '')),
    true,
  );
  eq(
    'static: android catalog mirrors are https and allowlisted',
    catalog.models.every(
      (model) =>
        Array.isArray(model.mirrorUrls) &&
        model.mirrorUrls.length > 0 &&
        model.mirrorUrls.every((url) =>
          /^https:\/\/(hf-mirror\.com|modelscope\.cn|assets\.tinymodel\.stream)\//.test(url),
        ),
    ),
    true,
  );

  eq('static: manifest served', (await fetch(`${BASE}/manifest.webmanifest`)).status, 200);
  eq('static: social image served', (await fetch(`${BASE}/og.png`)).status, 200);

  /* The model worker and the edge worker are two different files. Swapping
     them once made the page load an empty worker and broke the playground;
     this names the mistake instead of leaving a silent 0-byte chunk. */
  const modelWorker = await readFile(fileURLToPath(new URL('../src/worker.ts', import.meta.url)), 'utf8');
  const edgeWorker = await readFile(fileURLToPath(new URL('../src/edge-worker.ts', import.meta.url)), 'utf8');
  includes('worker: src/worker.ts imports the runtime', modelWorker, '@huggingface/transformers');
  ok(
    'worker: src/worker.ts is not the asset server',
    !modelWorker.includes('writeHttpMetadata'),
    modelWorker.slice(0, 80),
  );
  includes('worker: src/edge-worker.ts serves R2 assets', edgeWorker, 'writeHttpMetadata');
  ok('worker: src/edge-worker.ts is not the model', !edgeWorker.includes('@huggingface/transformers'), '');

  const entryHtml = await (await fetch(`${BASE}/`)).text();
  const entryMatch = entryHtml.match(/src="(\/assets\/index-[^"]+\.js)"/);
  ok('worker: the page names its entry bundle', Boolean(entryMatch), entryHtml.slice(0, 200));
  const entrySource = await (await fetch(`${BASE}${entryMatch?.[1] ?? '/assets/missing.js'}`)).text();
  const workerMatch = entrySource.match(/\/assets\/worker-[A-Za-z0-9_-]+\.js/);
  ok('worker: the entry names its model worker', Boolean(workerMatch), workerMatch?.[0] ?? 'none');
  const workerResponse = await fetch(`${BASE}${workerMatch?.[0] ?? '/assets/missing-worker.js'}`);
  const workerBody = Buffer.from(await workerResponse.arrayBuffer());
  eq('worker: the model worker answers 200', workerResponse.status, 200);
  atLeast('worker: the model worker chunk is substantial', workerBody.byteLength, 100_000);
  const workerSource = workerBody.toString('utf8');
  includes('worker: the served worker is the model runtime', workerSource, 'huggingface');
  ok('worker: the served worker is not the asset server', !workerSource.includes('writeHttpMetadata'), '');

  /* Prerendered routes: what a crawler sees without running JavaScript. */
  const raw = async (path) => (await fetch(`${BASE}${path}`)).text();
  const rawTaskRoutes = [
    ['/tasks/redact-pdf', 'Redact a PDF without uploading it · tinymodel.stream'],
    ['/tasks/ocr-scanned-pdf', 'OCR a scanned PDF in your browser · tinymodel.stream'],
    ['/tasks/extract-text-from-pdf', 'Extract text from a PDF locally · tinymodel.stream'],
    ['/tasks/read-pdf-offline', 'Read a PDF offline in your browser · tinymodel.stream'],
    ['/tasks/split-pdf-pages', 'Split a PDF or export selected pages · tinymodel.stream'],
    ['/tasks/remove-pdf-pages', 'Remove pages from a PDF · tinymodel.stream'],
    ['/tasks/rotate-pdf-pages', 'Rotate and reorder PDF pages · tinymodel.stream'],
    ['/tasks/extract-pdf-pages', 'Extract pages from a PDF · tinymodel.stream'],
    ['/tasks/ocr-invoice-offline', 'OCR an invoice offline · tinymodel.stream'],
    ['/tasks/redact-pdf-court-filing', 'Redact a PDF for a court filing · tinymodel.stream'],
    ['/tasks/flatten-pdf-before-sharing', 'Flatten a PDF before sharing · tinymodel.stream'],
    ['/tasks/remove-pdf-metadata', 'Remove PDF metadata without uploading it · tinymodel.stream'],
  ];

  const taskIndexHtml = await raw('/tasks');
  includes('static: /tasks raw title', taskIndexHtml, `<title>Local PDF tasks · tinymodel.stream</title>`);
  includes(
    'static: /tasks raw canonical',
    taskIndexHtml,
    'rel="canonical" href="https://tinymodel.stream/tasks"',
  );
  includes('static: /tasks raw structured data', taskIndexHtml, '"@type":"CollectionPage"');
  eq(
    'static: /tasks raw body lists twelve tasks',
    (taskIndexHtml.match(/class="task-card"/g) ?? []).length,
    12,
  );

  for (const [route, title] of rawTaskRoutes) {
    const html = await raw(route);
    includes(`static: ${route} raw title`, html, `<title>${title}</title>`);
    includes(
      `static: ${route} raw canonical`,
      html,
      `rel="canonical" href="https://tinymodel.stream${route}"`,
    );
    includes(`static: ${route} raw FAQ structured data`, html, '"@type":"FAQPage"');
    includes(`static: ${route} raw body`, html, '<h1 class="detail-name">');
    ok(
      `static: ${route} is not canonicalised to the homepage`,
      !html.includes('rel="canonical" href="https://tinymodel.stream/"'),
    );
  }

  /* The metadata page must be reachable from the pages that mention
     metadata, and it must point back at them. */
  {
    const metadata = await raw('/tasks/remove-pdf-metadata');
    const siblings = [
      'flatten-pdf-before-sharing',
      'redact-pdf',
      'redact-pdf-court-filing',
    ];
    for (const slug of siblings) {
      includes(
        `link: the metadata page points at /tasks/${slug}`,
        metadata,
        `href="/tasks/${slug}"`,
      );
      includes(
        `link: /tasks/${slug} points back at the metadata page`,
        await raw(`/tasks/${slug}`),
        'href="/tasks/remove-pdf-metadata"',
      );
    }
  }

  const rawModelRoutes = [
    ['/models/HuggingFaceTB/SmolLM2-135M-Instruct', 'SmolLM2 135M'],
    ['/models/HuggingFaceTB/SmolLM2-360M-Instruct', 'SmolLM2 360M'],
    ['/models/onnx-community/Qwen2.5-0.5B-Instruct', 'Qwen2.5 0.5B'],
    ['/models/onnx-community/Qwen3-0.6B-ONNX', 'Qwen3 0.6B'],
    ['/models/onnx-community/Qwen2.5-Coder-0.5B-Instruct', 'Qwen2.5 Coder 0.5B'],
    ['/models/Xenova/Qwen1.5-0.5B-Chat', 'Qwen1.5 0.5B Chat'],
    ['/models/Xenova/TinyLlama-1.1B-Chat-v1.0', 'TinyLlama 1.1B Chat'],
    ['/models/onnx-community/Apertus-v1.1-0.5B-Instruct-QAD-INT4-ONNX', 'Apertus 0.5B'],
  ];
  for (const [route, name] of rawModelRoutes) {
    const html = await raw(route);
    includes(`static: ${route} raw title`, html, `${name} · tinymodel.stream</title>`);
    includes(
      `static: ${route} raw canonical`,
      html,
      `rel="canonical" href="https://tinymodel.stream${route}"`,
    );
    includes(`static: ${route} raw structured data`, html, '"@type":"SoftwareApplication"');
    includes(`static: ${route} raw body`, html, `<h1 class="detail-name">${name}</h1>`);
  }

  /* The related lists are the only cross-links between task pages. An orphan
     is reachable only through /tasks; a self-link or a typo is a dead link in
     the same slot. */
  {
    const slugs = new Set(TASKS.map((task) => task.slug));
    const unresolved = TASKS.flatMap((task) =>
      task.related
        .filter((slug) => !slugs.has(slug))
        .map((slug) => `${task.slug} -> ${slug}`),
    );
    const selfLinks = TASKS.filter((task) => task.related.includes(task.slug)).map(
      (task) => task.slug,
    );
    const inbound = new Map(TASKS.map((task) => [task.slug, 0]));
    for (const task of TASKS) {
      for (const slug of task.related) {
        if (slug !== task.slug && inbound.has(slug)) {
          inbound.set(slug, inbound.get(slug) + 1);
        }
      }
    }
    const orphans = [...inbound].filter(([, count]) => count === 0).map(([slug]) => slug);
    ok('tasks: every related slug resolves', unresolved.length === 0, unresolved.join(', '));
    ok('tasks: no task links to itself', selfLinks.length === 0, selfLinks.join(', '));
    ok(
      'tasks: every task has an inbound related link',
      orphans.length === 0,
      `orphans: ${orphans.join(', ')}`,
    );
  }

  const rawStaticRoutes = [
    ['/chat', 'Chat · tinymodel.stream', '<h1 class="visually-hidden">Chat</h1>'],
    ['/about', 'How it works · tinymodel.stream', '<h1 class="detail-name">How it works</h1>'],
    ['/cookbook', 'Prompt cookbook · tinymodel.stream', '<h1 class="detail-name">Prompt cookbook</h1>'],
    ['/changelog', 'Changelog · tinymodel.stream', '<h1 class="detail-name">Changelog</h1>'],
    ['/pdf', 'PDF · tinymodel.stream', '<h1 class="detail-name">Your PDFs stay on your device.</h1>'],
    ['/privacy', 'Privacy · tinymodel.stream', '<h1>Privacy, in plain words</h1>'],
    ['/terms', 'Terms · tinymodel.stream', '<h1>Terms, in plain words</h1>'],
  ];
  for (const [route, title, body] of rawStaticRoutes) {
    const html = await raw(route);
    includes(`static: ${route} raw title`, html, `<title>${title}</title>`);
    includes(
      `static: ${route} raw canonical`,
      html,
      `rel="canonical" href="https://tinymodel.stream${route}"`,
    );
    includes(`static: ${route} raw body`, html, body);
    ok(
      `static: ${route} is not canonicalised to the homepage`,
      !html.includes('rel="canonical" href="https://tinymodel.stream/"'),
    );
  }

  {
    const about = await raw('/about');
    includes(
      'static: /about states what the proof checks',
      about,
      'records zero requests carrying it',
    );
    includes('static: /about names the proof command', about, 'npm run proof');
  }

  includes(
    'static: /pdf raw body states the clean export',
    await raw('/pdf'),
    'no Title, Author, Subject, Keywords, Producer, Creator or dates',
  );

  {
    const terms = await raw('/terms');
    includes(
      'terms: names hardware damage as a risk',
      terms,
      'damage to hardware',
    );
    includes(
      'terms: says the model cannot run commands on the device',
      terms,
      'cannot run commands on your computer',
    );
    includes(
      'terms: keeps mandatory consumer rights',
      terms,
      'mandatory consumer rights',
    );
    includes(
      'terms: the footer links to the terms from the landing page',
      await raw('/'),
      'href="/terms"',
    );
  }

  const missing = await fetch(`${BASE}/does-not-exist`);
  eq('static: unknown route is a real 404', missing.status, 404);
  const missingHtml = await missing.text();
  includes('static: 404 has its own title', missingHtml, '<title>Page not found · tinymodel.stream</title>');
  includes('static: 404 is noindex', missingHtml, 'name="robots" content="noindex, follow"');
  ok('static: 404 has no canonical', !missingHtml.includes('rel="canonical"'));
  includes('static: 404 links to the task index', missingHtml, 'href="/tasks"');

  const favicon = await fetch(`${BASE}/favicon.ico`);
  eq('static: /favicon.ico answers 200', favicon.status, 200);
  const faviconBytes = new Uint8Array(await favicon.arrayBuffer());
  ok(
    'static: /favicon.ico is a real icon',
    faviconBytes.length > 1000 &&
      faviconBytes[0] === 0 &&
      faviconBytes[1] === 0 &&
      faviconBytes[2] === 1 &&
      faviconBytes[3] === 0,
    `${faviconBytes.length} bytes`,
  );
  eq(
    'static: unknown task route is a real 404',
    (await fetch(`${BASE}/tasks/does-not-exist`)).status,
    404,
  );

  const sitemap = await raw('/sitemap.xml');
  includes('static: sitemap lists task routes', sitemap, 'https://tinymodel.stream/tasks/redact-pdf');
  includes(
    'static: sitemap lists model routes',
    sitemap,
    'https://tinymodel.stream/models/HuggingFaceTB/SmolLM2-135M-Instruct',
  );
  eq('static: sitemap lists every route', (sitemap.match(/<loc>/g) ?? []).length, 29);

  /* The count alone cannot catch a duplicate that hides a missing route. Build
     the expected set from the same sources the prerenderer reads. */
  {
    const SITE = 'https://tinymodel.stream';
    const staticPaths = ['/', '/tasks', ...Object.keys(PAGE_META).map((key) => `/${key}`)];
    const expected = new Set([
      ...staticPaths.map((path) => `${SITE}${path}`),
      ...TASKS.map((task) => `${SITE}/tasks/${task.slug}`),
      ...MODELS.map((model) => `${SITE}/models/${model.id}`),
    ]);
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    const duplicates = locs.filter((url, index) => locs.indexOf(url) !== index);
    const missing = [...expected].filter((url) => !locs.includes(url));
    const extra = locs.filter((url) => !expected.has(url));
    eq('static: sitemap has no duplicate URLs', duplicates, []);
    eq('static: sitemap misses no generated route', missing, []);
    eq('static: sitemap adds no unknown URL', extra, []);
    eq('static: sitemap length matches the generated set', locs.length, expected.size);
  }

  includes('static: robots points at the sitemap', await raw('/robots.txt'), 'Sitemap: https://tinymodel.stream/sitemap.xml');
}

/* ---------- grapheme to phoneme (no browser, no weights) ---------- */

{
  const { parseDict, textToTokens } = await import('../src/tts-g2p.ts');
  const packed = await readFile(new URL('../public/tts/cmudict.txt.gz', import.meta.url));
  const dict = parseDict(zlib.gunzipSync(packed).toString('utf8'));
  eq('g2p: hello maps to the model IPA', textToTokens('hello.', dict).join(''), 'həlˈoʊ.');
  eq(
    'g2p: a sentence keeps word gaps and one closing stop',
    textToTokens('Hi there', dict).join(''),
    'hˈaɪ ðˈɛɹ.',
  );
  ok(
    'g2p: an unknown word still produces sounds',
    textToTokens('tinymodel', dict).length > 2,
    textToTokens('tinymodel', dict).join(''),
  );
  ok(
    'g2p: numbers are spoken as words',
    textToTokens('42', dict).join(''),
    textToTokens('forty two', dict).join(''),
  );
}

await browser.close();
finish();
