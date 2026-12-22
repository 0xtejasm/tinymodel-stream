// Proof that opening and exporting a PDF in the chat's PDF drawer sends no
// request carrying it.
//
//   node scripts/proof-no-upload.mjs
//   BASE_URL=http://127.0.0.1:4173 node scripts/proof-no-upload.mjs
//
// It runs against https://tinymodel.stream by default. The script selects a
// fixture PDF, waits for the thumbnails, exports a new file, and records every
// request that carries the document: the fixture name in the URL, a `%PDF`
// body, or a POST/PUT/PATCH to the site's own origin after the file is chosen.
// It also fails on a Cloudflare Web Analytics request.
//
// Exit 0 means none of those were observed. It proves the requests the browser
// made, not a negative about the browser itself; the code is MIT and there is
// no backend for the document.
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { chromePath } from '../tests/lib.mjs';

const base = (process.env.BASE_URL ?? 'https://tinymodel.stream').replace(/\/+$/, '');
const executablePath = chromePath();
if (!executablePath) {
  console.error('No Chromium found. Set CHROME_PATH or run: npx playwright install chromium');
  process.exit(2);
}

const fixturePath = fileURLToPath(new URL('../tests/fixtures/text.pdf', import.meta.url));
const fixture = await readFile(fixturePath);
const fixtureName = 'text.pdf';
const siteOrigin = new URL(base).origin;

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
const context = await browser.newContext({ acceptDownloads: true });
const page = await context.newPage();

const documentRequests = [];
const beaconRequests = [];
let fileChosen = false;

page.on('request', (request) => {
  const url = request.url();
  const method = request.method();
  if (/cloudflareinsights\.com|\/cdn-cgi\/rum/.test(url)) beaconRequests.push(url);
  if (!fileChosen) return;
  const body = request.postData() ?? '';
  const carriesName = url.includes(fixtureName) || body.includes(fixtureName);
  const carriesPdf = body.includes('%PDF');
  const mutatesOwnOrigin =
    url.startsWith('http') &&
    new URL(url).origin === siteOrigin &&
    ['POST', 'PUT', 'PATCH'].includes(method);
  if (carriesName || carriesPdf || mutatesOwnOrigin) {
    documentRequests.push(`${method} ${url}`);
  }
});

await page.goto(`${base}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
// A first visit opens the Local model sheet; close it the way a visitor would.
if (await page.isVisible('#model-scrim')) {
  await page.locator('#close-model-sheet').click();
  await page.waitForSelector('#model-scrim', { state: 'hidden', timeout: 10000 });
}
await page.locator('#rail-pdf').click();
await page.waitForSelector('#pdf-root input[type=file]', { timeout: 30000 });

fileChosen = true;
await page.locator('#pdf-root input[type=file]').setInputFiles(fixturePath);
await page.waitForFunction(
  () => document.querySelectorAll('.pdf-page-card').length === 3,
  null,
  { timeout: 30000 },
);
const pages = await page.locator('.pdf-page-card').count();

const downloadEvent = page.waitForEvent('download', { timeout: 30000 });
await page.getByRole('button', { name: /^Export 3 pages$/ }).click();
const download = await downloadEvent;
const saved = join(tmpdir(), 'tinymodel-proof-export.pdf');
await download.saveAs(saved);
const exported = await readFile(saved);

// Give any late request a moment to appear before the listeners are closed.
await page.waitForTimeout(500);
await context.close();
await browser.close();

console.log(`proof: base                 ${base}`);
console.log(`proof: fixture              ${fixtureName} (${fixture.length} bytes)`);
console.log(`proof: pages opened         ${pages}`);
console.log(`proof: export written       ${exported.length} bytes`);
console.log(`proof: document requests    ${documentRequests.length}`);
console.log(`proof: analytics requests   ${beaconRequests.length}`);
if (documentRequests.length) {
  for (const request of documentRequests) console.log(`       ${request}`);
}
if (beaconRequests.length) {
  for (const request of beaconRequests) console.log(`       ${request}`);
}

if (documentRequests.length || beaconRequests.length) {
  console.error('proof: FAIL — a request carried the document or an analytics beacon appeared');
  process.exitCode = 1;
} else {
  console.log('proof: PASS — no request carried the document');
}
