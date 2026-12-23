# STATE

Where the project actually is. Read this first; reconcile it with `git log` and
the live site before believing it.

_Last updated: 2026-12-23._

## Every worker is in the offline shell (2026-12-23)

`scripts/postbuild.mjs` precached the chat model worker and nothing else: the
pattern was `^worker-.*\.js$`, so the PDF page worker and the read-aloud speech
worker — both created with `new Worker(new URL(...))` and therefore absent from
`index.html` — were only cached if a visitor happened to use them online first.
An offline press of Read aloud could fail on a chunk the shell claimed to hold.

The pattern is now `(?:^|-)worker-.*\.js$`, so the shell lists
`worker-*.js`, `pdf-worker-*.js` and `tts-worker-*.js`. Measured on the live site
after one plain visit: five shell entries, **963,419 bytes (0.96 MB)** — 550,702
model worker, 184,588 entry JS, 125,164 speech worker, 83,445 CSS, 19,520 PDF
worker. The two workers added here cost 144,684 bytes (0.14 MB) at install.

What this does and does not fix: the chunk is now present with the network cut,
which is what the new offline check proves. A first press still needs the engine
(26.9 MB) and the 1.9 MB of weights and dictionary from a network, because the
precache does not fake those; a second press on a warm device needs only caches.

Implementation notes:

- `public/sw.js` is unchanged; only the injected `BUILD_ASSETS` list grew. The
  cache name stays `tinymodel-v6` on purpose: `activate` deletes differently
  named caches, and the model weights live in this one, so a rename would re-bill
  every returning visitor. Recorded in `DECISIONS.md`.
- New fast checks: each of the three workers is listed, the list has no
  duplicates, a page under service-worker control finds the speech worker in
  `caches`, and the same URL answers with `context.setOffline(true)` while the
  console stays clean.

Verified: fast **558/558**, live **562/562**, axe 0. Deployed as
`738a8150-2f25-4938-99c0-bede41ef90b8`; live `/sw.js` lists the five entries,
the live suite's offline block passed 7/7, and a manual Chromium pass over
`/`, `/chat`, `/pdf`, `/tasks` recorded 0 `cloudflareinsights.com`/`/cdn-cgi/rum`
requests and no page errors. `verify:full`, Firefox and WebKit were not re-run:
the change is build output plus a Chromium-only service-worker check, and no
model, PDF or layout code path changed.

## The job banner names the engine before the gate (2026-12-23)

`/pdf?job=<slug>` used to name the task and its first step, then leave the
one-time engine cost for the gate further down the page. The banner now carries
the task's own `engineNote` as a second line, so a reader who arrives from
`/tasks/ocr-scanned-pdf` sees "about 15 MB over the network …, 30 MB on disk,
then cached" before anything is fetched. The cost-only jobs are the four
`engine: 'reader'` tasks; the eight code-only tasks show no cost line, because
they have no download.

Implementation: the banner is a `div.pdf-job` with two paragraphs (a `p` cannot
nest), the cost line is `p.pdf-job-cost`, and it reuses `task.engineNote` — the
same sentence the task page and the chat drawer's guide already print. Still no
request on arrival: the fast suite watches
`assets.tinymodel.stream`/`huggingface.co` and records none.

Verified: fast **550/550** (five new checks: wire cost, disk cost, zero engine
requests, the note matches `TASKS`, and the code-only job has no cost line),
live **554/554**, axe 0. Deployed as
`c63f982f-eda1-4e7a-a46c-13f8b6be6cdf`; the live banner was read back in
Chromium for both an OCR job and a redact job. `verify:full`, Firefox and
WebKit were not re-run: a conditional render and one CSS rule, no model or PDF
code path.

## Read aloud on /chat (2026-12-23)

A finished answer on `/chat` now has a **Read aloud** button. It is off by
default, asks for a sized consent first, and never uploads the text. The model
runs in a worker on the same tab.

The consent names the bytes before anything is fetched: **1.9 MB** in total
(0.99 MB of voice weights plus 0.91 MB of gzipped pronunciation data, 3.6 MB
unpacked). It also says the shared speech engine is 26.9 MB on disk and 5.75 MB
over the wire when compressed, and that it loads first if the browser has not
cached it. The last sentence is "Nothing is uploaded."

Implementation:

- `src/tts-g2p.ts` — CMU Pronouncing Dictionary (BSD-2-Clause) lookup,
  ARPAbet→the model's IPA alphabet, weak forms for common function words,
  number expansion, and a deliberately small letter-to-sound fallback. Data is
  `public/tts/cmudict.txt.gz` with `public/tts/CMUDICT-LICENSE`; one
  pronunciation per word. No espeak-ng, so the site stays MIT-clean.
- `src/tts-worker.ts` — KingNish/Chotu-TTS-v0.3 INT8 ONNX (Apache-2.0,
  991,390 bytes) on the already-installed `onnxruntime-web` WASM engine,
  reusing the R2-hosted `ort/` binary. Streams 4 phonemes first and then 64
  with 8 of lookahead, feeds every `new_*` state tensor into the next run, and
  posts audio chunks. Utterances are serialised; a stop bumps a generation
  counter. Weights and dictionary live in the Cache API after the first press.
- `src/read-aloud.ts` — consent record, worker lifecycle, and chunk-by-chunk
  AudioContext scheduling so sound starts before the answer has finished
  synthesising.
- `src/chat.tsx` — the button in the reply actions, the consent card, and a
  measured status line. The button releases when playback ends.

Measured in headless Chromium against this build: the first press reached audio
after 3.6 s (that run included the 26.9 MB engine, the weights and the
dictionary), then synthesised 9.9 s of audio in 0.33 s (31× realtime). A second
press did 9.9 s in 0.17 s (58× realtime). Those are engine numbers, not a
voice-quality score; the 8 bundled voices are not benchmarked.

`onnxruntime-web` was already installed at the exact version
`@huggingface/transformers` pins. It is now a direct dependency at that same
version so the import is declared; no new package or version was downloaded.

Verified: fast **545/545** (including 13 read-aloud gate checks and 4 G2P
checks), full 545 + 22, Firefox 16/16, WebKit 16/16, axe 0 on 22 routes × 2
themes plus the shortcut map, edge 36/36. Deployed as
`846ba0f1-2844-4a2b-9260-b2753988e3d1`; the live fast suite passed 549/549,
the real read-aloud block passed 7/7 (cold first audio 3.2 s, 9.9 s of audio in
0.30 s / 33× realtime; warm press 0.17 s / 59×), and the no-upload proof passed
with 0 document and 0 analytics requests.

## Chat route and PDF drawer (2026-12-22, owner-corrected)

The owner corrected the earlier one-page merge: the home page and the direct
pages stay. `/` is the original landing page again (hero, activity, catalog,
why, limits), the topbar keeps its full navigation, `/pdf` and all twelve
`/tasks/*` pages are back, and the sitemap is 29 URLs again.

The conversation now lives at `/chat`. `/playground` answers a 301 to `/chat`
with the query preserved, so shared model and prompt links keep working. The
chat carries the same PDF workbench in a right-side drawer, opened by the
composer's paperclip, the rail's PDF tools button, or a dropped file. The twelve
guides are repeated inside the drawer as collapsed details, and each links to
its full task page. `/pdf` remains the standalone tool with its `?job=` banner.

Implementation notes:

- `index.html` keeps `#playground` as the chat's internal id, restores `#pdf-page`
  and `#tasks-page`, and adds the drawer markup inside the chat section.
- `src/main.ts` treats `/chat` as the chat route; `/playground` redirects before
  routing. `/pdf` and `/tasks*` still render through their original code paths.
- `src/pdf.tsx` takes `compact` and `onReady`: compact hides the page header and
  the job banner, and exposes `openFile()` to the drawer. The standalone route
  renders the full page unchanged.
- `src/edge-worker.ts`, `vite.config.ts` and `wrangler.jsonc` redirect only
  `/playground`; the other legacy URLs are not redirects.
- The sitemap swaps `/playground` for `/chat` and stays 29 URLs.

Verified: fast 528/528, full 528 + 15, Firefox 16/16, WebKit 16/16, axe 0 on 22
routes × 2 themes plus the shortcut map. Deployed as
`b76c72ba-8062-423a-bacb-886ee1921bd6`; the live fast suite passed 532/532 and
the live no-upload proof passed with 0 document and 0 analytics requests.

## Live

- Site: https://tinymodel.stream (Cloudflare Worker with static assets)
- Deploy: `npm run deploy` — build, upload `dist/assets` to R2, then
  `npx wrangler deploy` (Worker + `dist/` assets, `wrangler.jsonc`)
- Last verified live version: `846ba0f1-2844-4a2b-9260-b2753988e3d1`
  (fast suite: 549/549 against https://tinymodel.stream, including the real
  read-aloud block 7/7 with cold first audio 3.2 s and 9.9 s of audio in 0.30 s
  (33× realtime), a warm press at 0.17 s (59×), zero console errors, and the
  no-upload proof with 0 document and 0 analytics requests)
- Previous check: `6d1f0dc5-c2fe-4df1-ae7e-a6054e335131` (519/519), then
  `3b202860-ddf3-4984-9b63-6c993327f87a` (518/518), then
  `45d63429-70e0-47e8-a733-54eb92d2c9fe` (510/510), then
  `575a7206-80bd-45cd-8977-94f5b6fe6d5a` (506/506), then
  `fdd69acd-20dd-4b38-8d42-abecf1653118` (506/506), then
  `ff9c1ef2-8158-4c39-b9ba-56c8bbc742d3` (500/500), then
  `279a5282-1ae1-444e-94b7-f0e727f9ebde` (499/499), then
  `563aac32-a3d0-4a34-aecf-ff97b439623d` (498/498), then
  `e5e4407e-fbef-4f60-8524-7fe7bcea0acb` (495/495), then
  `dd8a45b9-670f-4b3e-9f41-b7f5dc0a735f` (494/494), then
  `8017e31f-1667-45d8-ad9f-3a89aac18205` (486/486), then
  `8c5c5711-5d2f-4198-b920-cf817be115e8` (480/480), then
  `f613e614-3916-4e55-8458-959613c91791` (480/480), then
  `584d0d12-9cda-49a6-bd6c-57df7ea8a94d` (462/462), then
  `a1af6fa2-2979-4d2a-b908-fc485ed54511` (462/462), then
  `3e8442d9-6650-45fd-a717-477f683015a2` (462/462), then
  `96425eed-a60d-464b-9add-7bffac398e51` (452/452), then
  `9a961cdf-d256-492d-a2eb-d35d1adf36fa` (449/449), then
  `c16aa86e-5c61-4ccf-a556-84ec85f8e5a2` (437/437), then
  `de527f90-2211-453a-93cd-790d111a941b` (434/434), then
  `42413110-7d5d-47f5-9c48-ea0317eaa8e2` (416/416), then
  `1b2fa56f-f5d3-469d-93b5-6dc598e6d97d` (415/415), then
  `bcae4b0e-21a8-4f5f-a470-f45c9bce5dc9` (412/412 after one transient 404).
- No cookies set; no server runtime; engine wasm served from
  `https://assets.tinymodel.stream`.
- `/assets/*` is served by `src/edge-worker.ts` from R2
  (`tinymodel-assets/build/assets/`), which is uploaded before `wrangler deploy`.
  Every build's hashed files stay there, so an older document still finds its
  bundle on a newer Worker version. Non-asset paths still come from the static
  assets binding, a missing R2 key falls back to the version's own assets, and a
  non-GET/HEAD request keeps the binding's answer (a POST to an asset is 405).
  An R2 error and a failed cache read or write fall back the same way, and only
  a 200 fallback enters the cache — a 404 never does. The fake-env suite
  (`tests/edge-worker.mjs`, 36 checks) proves each branch without a deploy.

## Owner-directed UI pass (2026-12-21)

The owner asked for the playground to feel like the chat product people already
use, and for the content to stop being boxed into a narrow column. Shipped in
`2fb90da2`:

- `/playground` is now a full-width two-pane app: a quiet 15.5rem history
  column and a reading/composer pane that fills the rest of `#app` (no 47rem
  cap). The earlier `margin-inline:auto` on the section was shrinking the whole
  playground to fit-content in the flex column; removing it is the actual fix.
- The model/storage sheet is a centered dialog with a scrim, above the consent
  bar, instead of a floating panel clipped by the viewport. It still opens on a
  first visit because choosing a model is the consent step.
- The consent notice is a slim bottom bar (title + two-line explanation +
  actions) rather than a floating cookie-style card.
- The empty state is centered with a 2×2 suggestion grid; the composer is one
  rounded field with the send action inside; the transcript uses the full pane.
- Desktop hides the duplicate History/New chat/Local pills because the sidebar
  already carries those actions; mobile keeps them.

The fast history test now dismisses the first-visit model dialog before touching
the list (the scrim correctly blocks the page), and uses the sidebar's New chat
control. No honesty copy, palette, logo, CSP, or download rule changed.

## Latest increment (2026-12-22 pulse)

On `/pdf?job=<slug>`, the job banner now steps aside as soon as a document is
open: the first-step line was useful before choosing a file and became stale
narration afterwards. The fast suite opens the real `text.pdf` fixture from
`/pdf?job=redact-pdf` and asserts `.pdf-job` is gone once the file summary
appears; the banner text and link are still checked before that. Live
`6d1f0dc5`; fast suite 515 local / 519 live; axe 0 on 24 routes × 2 themes.
`verify:full`, Firefox and WebKit were not re-run because the change is one
conditional render around existing copy, not a model or PDF code path.

`src/pdf.tsx` renders `<Show when={!doc() ? job() : null}>`, so the banner is
replaced (not merely hidden) when `doc()` becomes truthy.

## Green

- `npm run verify` — asset-archive and asset-upload self-tests, the 36-check
  edge-worker routing suite, build, fast browser suite (528 local; the live
  count is recorded under Live above) + axe on 22 routes × 2 themes and the
  shortcut map × 2 themes (0 violations). Passed 2026-12-22.
- `npm run verify:full` — 528 fast + 15 full checks (real model load, Stop,
  reload, follow-up, run inspector stages, OCRia on a scan) + axe 0. Passed
  2026-12-22 with the chat at `/chat` and the drawer in place.
- `npm run verify:firefox` — 16/16 in real Firefox: six routes answer 200 with no
  console errors, `?` opens and Escape closes the shortcut map, and `/` and
  `/chat` do not overflow at 360px. Passed 2026-12-22.
- `npm run verify:webkit` — 16/16 in real WebKit 27.2 (Safari's engine), the same
  checks against the same six routes. WebKit was installed on this host with
  `npx playwright-core install --with-deps webkit`; that command installs system
  packages, so it is a host change, not a repo change. Passed 2026-12-18.
- `scripts/wake.sh daily` — audit + verify + live 200s. Passed 2026-12-15.
- `npm run metrics` — reads Cloudflare GraphQL edge aggregates and prints the
  engine-parser count, egress, ORT runtime loads and top routes. It now uses
  `CLOUDFLARE_API_TOKEN` when set, otherwise the token from `cf auth login`
  (never printed), and caps each query at the endpoint's 30-day limit. Ran
  2026-12-21: 30 parser downloads (231.8 MB) and 250 ORT loads (1,437.6 MB) in
  30 days, 0 parser downloads in the last 7; 88,870 sampled requests. It never
  writes the docs itself, so no number is invented.
- PDF: text parse, thumbnails, rotate/reorder/delete/extract, redaction export
  (redacted page has zero text operators, unmarked page keeps its text), an
  opt-in "Flatten every page" export that rasterizes all pages so the file has
  no text layer at all, and OCRia on a scan. Flatten is off by default and
  resets when the document closes. The export copy says 144 dpi, which is what
  scale 2 actually produces; the earlier 180 dpi line was wrong and is gone.
- PDF metadata: every export is a new document with no Info dict — no Title,
  Author, Subject, Keywords, Producer, Creator, CreationDate or ModDate. A fast
  check loads the export with `updateMetadata: false` and asserts the trailer
  has no Info reference and every getter returns undefined. Task copy says the
  same, and still admits that attachments or annotations on copied pages may
  travel with the file.
- Consent: bar + modal, three storage rows, engine row, delete-everything,
  versioned record, no pre-ticked option. The model gate blocks the download
  before consent and fetches nothing.
- Stop: CPU hard-stop keeps the partial answer and reloads in ~0.9 s; WebGPU
  posts stop with a 1.5 s watchdog. Covered by `npm run verify:full`.
- Service worker registration failure is now non-fatal (private modes, embedded
  webviews).
- **Conversation surface** — `/chat` is one 48rem column; the model card
  lives in a Local sheet; the consent bar's measured height shrinks the
  conversation so it never covers the composer. `verify:full` passed with it
  (model load, Stop, reload, follow-up, OCRia); the live fast suite covers it.
- **Run inspector** — each finished answer shows a tok/s chip; expanding it
  lists only the stages the worker actually ran ("Read prompt", "Write reply"),
  their durations, the device and the artifact. The chat pipeline has no chunk
  or merge step, so neither row is shown. Runs are in-memory for the tab;
  restored chats show no numbers rather than invented ones. The full suite
  fails if an unmeasured stage appears.
- **Mobile and keyboard pass** — `?` opens a shortcut map (focus-trapped,
  Escape closes, footer trigger, axe-clean in both themes); on a narrow screen a
  leftward drag on the open history drawer closes it without opening the row
  under the release. The fast suite audits horizontal overflow on 14 routes at
  320/360/768 (42 checks) and the Firefox gate re-checks two routes at 360px.
  Shift+/ is accepted as well as `?` so the map works on layouts that report the
  physical slash.
- **Transfer sizes are stated honestly** — Cloudflare negotiates zstd/Brotli:
  the 23.16 MB parser arrives as 7.70 MB and occupies 23.16 MB in Cache Storage;
  the 26.86 MB ORT runtime arrives as 5.75 MB. The PDF gate now shows
  "~15 MB" to download and "30 MB on disk" instead of calling 30 MB a download.
- **On-device history rail** — `/chat` lists saved chats grouped Today /
  7 days / Older, with rename, delete and New chat. It is a column on wide
  screens and a drawer under 900px. A chat is written only when an answer
  finishes, only if local history is on; delete removes the index record and its
  message body, and turning local history off erases both. The browser suite
  proves two chats survive reload, rename persists, and delete leaves no body.
- **No analytics beacon** — Cloudflare Web Analytics was being injected into
  browser HTML at the edge even though the app has no snippet. HTML responses
  now send `Cache-Control: no-transform`, which stops the injection, plus a
  targeted CSP as a second lock. A browser load of `/`, `/chat`, `/pdf`, a model
  page and a task page makes zero requests to `cloudflareinsights.com`
  or `/cdn-cgi/rum`, and the suite fails if either returns. Compressible assets
  detach `no-transform` so JS/CSS/fonts keep zstd/Brotli. The CSP names
  `https://assets.tinymodel.stream` in `script-src` because ONNX Runtime is
  dynamic-imported from R2; the beacon origin is still absent.
- **Model runtime CSP regression fixed** — the first anti-beacon CSP said only
  `script-src 'self'`, which blocked the worker's dynamic import of
  `ort-wasm-simd-threaded.asyncify.mjs` from `assets.tinymodel.stream`. A real
  phone showed "no available backend found … Failed to fetch dynamically
  imported module". Both the meta policy and the `_headers` response now name
  the R2 origin; the beacon origin remains excluded. A live Chromium run
  imports the ORT module successfully in the page and a worker, the live fast
  suite 322/322 includes header and meta assertions, `verify:full` 318+15 and
  Firefox 16/16 are green.
- **Search and filters** — the Models section has one search box and the shared
  filter vocabulary (size, license, kind, on device). Chips with no matches stay
  visible and disabled. 111/111 live checks; axe 0.
- **`/about` carries the runnable no-upload proof** — a Proof row names
  `scripts/proof-no-upload.mjs`, says it opens the live tool, exports a file and
  records zero requests carrying it, and gives `npm run proof`. The app and the
  prerendered body both carry it; two raw-response checks assert the sentence
  and the command. A visitor can reproduce the privacy claim without cloning or
  trusting a screenshot.

- **The sitemap is compared to the generated route set** — four checks build
  the expected URLs from `PAGE_META` plus `/`, `/tasks`, every task slug and
  every model id, then compare them to the parsed `<loc>` entries. They fail on
  a duplicate, a missing route or an unknown URL; the old count of 29 could not
  catch a duplicate hiding a missing page.

- **The launch drafts and a runnable no-upload proof exist** — `LAUNCH.md`
  carries exact text for Show HN, r/privacy and r/pdf, each naming a real limit,
  plus a 30-second clip script and a “do not claim” list. `scripts/proof-no-upload.mjs`
  (`npm run proof`) opens the live `/pdf`, selects a fixture, exports it, and
  records any request carrying the name or a `%PDF` body, any POST/PUT to the
  site's origin after the file is chosen, and any analytics beacon. Run on
  2026-12-20 against production: 3 pages, 2,593-byte export, **0 document
  requests, 0 analytics requests**. The script proves the requests the browser
  made, not a negative about the browser.

- **The two CSP copies cannot drift locally** — `tests/fast.mjs` reads
  `index.html` and `public/_headers`, extracts both `script-src` directives,
  and fails if they differ, if either omits `https://assets.tinymodel.stream`,
  or if either names the analytics origin. `vite preview` never applies
  `_headers`, so before this check a meta-only edit could pass locally and
  break the deployed model import; the live suite caught it only after deploy.

- **The clean-metadata fact is in the no-JS `/pdf` body too** — the
  prerendered response now says every export is a new file with no Title,
  Author, Subject, Keywords, Producer, Creator or dates, and that attachments
  and annotations on copied pages may still come along. A raw-response check
  asserts the sentence, so a crawler or a visitor without JavaScript sees the
  same fact as the export panel.

- **Both PDF caps are stated before a file is chosen** — `/pdf` enforces
  60 MB and 400 pages, but the drop note named only the byte cap, so a small
  500-page file failed after it was opened. The note now says “up to 60 MB,
  400 pages”, and a fast check reads it before any file is selected.

- **No task page is a link-graph orphan** — the twelve related lists now have
  three static checks in `tests/fast.mjs`: every slug resolves, no page links to
  itself, and every task is named by at least one other task. The audit found
  one real orphan, `ocr-invoice-offline`; the OCR scan page now links to it (the
  invoice page already linked back), so a crawler can reach it from a sibling as
  well as from `/tasks`. The checks read `src/tasks.ts` directly.

- **The export panel says what the new file does not carry** — under Export,
  `/pdf` now states that every export is a new file with no document
  information (no Title, Author, Subject, Keywords, Producer, Creator or
  dates), and that attachments and annotations on copied pages may still come
  along. A fast-suite check reads the panel and asserts the field list, so the
  promise cannot drift from the clean-info export without failing.

- **Terms page, with the liability stated plainly** — `/terms` is prerendered,
  in the sitemap, in the footer and linked from `/privacy`. It says the tools
  run in the tab, the playground model cannot execute commands on the device,
  model runs can overheat or crash a browser, data cost is the visitor's, and
  hardware damage, lost data and an incomplete redaction are named risks. It
  keeps mandatory consumer rights and says the page is not legal advice. Four
  raw-response checks assert those sentences and the footer link.

- **Twelve local PDF task pages** — `/tasks` and one page per job: redact a
  page, redact for a filing, flatten, remove document metadata, OCR a scan, OCR
  an invoice, extract text, extract pages, remove pages, rotate and reorder,
  split pages, read offline. Each page names its engine cost (or says none is
  needed), states what it cannot do, carries FAQ structured data, and links to
  the real tool. No page loads a model or engine on open. The twelve routes are
  in the sitemap and the test suite proves unique titles, canonical URLs, no
  engine requests, and no horizontal overflow at 320/360/768px. The metadata
  page is linked both ways from the flatten, redact and court-filing pages, and
  a raw-response check proves each direction.
- **Crawlable model and task routes** — `scripts/prerender.mjs` writes a real
  response for `/tasks`, all twelve task pages and all eight model pages. The raw
  HTML carries the route's title, description, canonical, FAQ or
  `SoftwareApplication` JSON-LD and body copy; JavaScript re-renders the same
  content over it. The sitemap is generated from the same data (29 URLs) at
  build time, so it cannot drift from the catalog. `vite preview` maps clean
  URLs to the same `.html` files Cloudflare Assets serves.
- **Every static route has its own HTML, and unknowns are real 404s** —
  `scripts/prerender.mjs` now also writes `/chat`, `/about`, `/cookbook`,
  `/changelog`, `/pdf`, `/privacy` and `404.html`. Page metadata lives in
  `src/page-meta.ts`, and the privacy table and cookbook recipes live in shared
  data modules, so the raw response and the app render from one source.
  `wrangler.jsonc` uses `not_found_handling: "404-page"`: `/does-not-exist`
  and `/tasks/does-not-exist` return HTTP 404 with a noindex page and no
  canonical. `/playground` is the exception: the Worker answers 301 to
  `/chat` (proved by the fast suite and the fake-env edge suite). Each HTML
  response still sends `no-transform`.
- **Trending, kept out of the product** — `npm run trending` writes
  `TRENDING.md` from Hugging Face's public API: ungated repos, known licenses,
  real artifacts. It is a curation worksheet; nothing in it is measured or
  listed.
- **Android catalog** — `/android/models.json` is live (2 KB, JSON, revalidated
  at the edge) and validated at build time; 8 fast checks cover it. Each entry
  names a license, pins a 40-character Hugging Face commit, and carries a
  whole-file SHA-256 plus two verified mirrors (`hf-mirror.com`,
  `modelscope.cn`). The Aether app's
  `feat/tinymodel-catalog` branch streams from the publisher, falls back to a
  mirror, and installs only on a digest match. Model Vault now has a **Download
  from** picker (Automatic default, or one pinned host) that never falls through
  silently. 23 Android unit tests pass (including three real HTTP download tests
  and seven source-selection tests); debug APK builds.
- `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities (2026-12-13).

## Known gaps

- **Workflows are authored but not on `main`.** They live in the local branch
  `ci/workflows` (`verify`, `nightly`, `security`, `deploy`). The `gh` OAuth
  token lacks the `workflow` scope, so pushing them is rejected. One-time fix:
  `gh auth refresh -s workflow`, then `git merge ci/workflows && git push`.
  Until then the local timer is the active clock.
- **No deploy secret in CI.** `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`
  are not GitHub secrets; `deploy.yml` skips automatic deploys until they are.
  The token also needs R2 write on `tinymodel-assets`, because the deploy uploads
  the build's assets there before `wrangler deploy`.
- **Cloudflare Web Analytics is still enabled at the account level.** The
  `no-transform` header suppresses the edge injection, but the clean fix is to
  turn the site off under Cloudflare → Web Analytics (or run a token refresh
  with analytics write and disable it). If a future header change drops
  `no-transform`, the beacon returns; the fast suite catches it.
- **The production CSP lives in two places.** `index.html` carries the meta
  policy and `public/_headers` carries the response header. `vite preview` does
  not serve `_headers`, so `npm run verify` proves the meta but only the live
  fast suite proves the header. Both must name
  `https://assets.tinymodel.stream` in `script-src`; omitting it blocks the ORT
  module and the model cannot load.
- **WebKit passes here but is not installed by CI.** `npm run verify:webkit`
  passes 16/16 on this host after `npx playwright-core install --with-deps
  webkit` (system packages, so a host change). The CI workflow does not run that
  command yet, so a fresh runner has Chromium only. Firefox and WebKit are both
  runnable second and third engine gates locally.
- **Search Console is not connected.** `npm run metrics` reads the edge half
  (engine downloads, egress, top routes) from the `cf auth login` token since
  2026-12-21, but impressions, clicks and queries still have no source. No query
  data exists; a run that cannot read Search Console must say so rather than
  guess.
- **Deploy skew is now removed for `/assets/*`, and the fallback layers stay.**
  Cloudflare's "Version skew and static assets" page documents the window: a
  deployment reaches locations at different times, and HTML and assets can use
  different versions until it does. The site now serves every hashed asset from
  R2 through `src/edge-worker.ts` (`run_worker_first: ["/assets/*",
  "/playground"]`); each build
  uploads its files under `build/assets/` before `wrangler deploy` and nothing is
  ever deleted, so an older document's chunk resolves on any newer version.
  Proven live: after the `3e8442d9` deploy, the previous entry
  `/assets/index-BePzTPop.js` (167,463 bytes) still answered 200; after the
  `a1af6fa2` deploy it still did, and a three-builds-old `/assets/pdf-*.js`
  answered 200 too. Assets come back with `cache-control: immutable` and
  `x-content-type-options: nosniff`. If R2 has no key, the Worker falls back to
  the version's own assets, so a failed upload is the old behaviour, not a 404.
  Two fallback layers remain for paths outside `/assets/` and for R2 failure:
  (1) a blank first load that cannot fetch a `/assets/` file reloads once with
  `?asset-retry=1`, is proven to stop after exactly two document loads, and
  clears the marker after mount; after mount it never reloads, so a failed lazy
  chunk cannot discard an open PDF; (2) `scripts/retain-assets.mjs` merges the
  last 30 days of hashed assets into each build.
- **The model worker and the edge worker are separate files, and a check says
  so.** On 2026-12-18 a first attempt put the edge code in `src/worker.ts`, which
  is the app's model worker; Vite emitted a 0-byte `worker-*.js` and the
  playground could not start a model for a few minutes. `src/worker.ts` was
  restored from git, the edge code moved to `src/edge-worker.ts`, and the fast
  suite now asserts each file's role plus that the chunk the page actually loads
  is over 100 kB and contains the runtime. A 0-byte object from that build
  (`build/assets/worker-BvRk9kiK.js`) was deleted from R2; its public URL may
  still answer a cached empty 200 until that edge entry expires, and no page
  references it.
- `scripts/connect-domain.sh` still describes the old Pages project and is
  unused. The domain is attached by `wrangler.jsonc`.

## Timers

The active clock is the OpenCode automation, not cron. The method is `AGILE.md`
and the canonical instructions are `scripts/MAINTAINER_PROMPT.md`, so changing
the process means editing the repo, not the automation.

- every 6 hours — maintainer pulse: verify, ship one backlog item, deploy,
  live-check, commit, update `STATE.md`, append `RETRO.md`, groom the queue; stop
  if the same item fails twice
- daily 08:00 — `scripts/wake.sh daily` (shell health, no model spend)
- 1st of the month 09:00 — benchmark + metrics + milestone check + re-plan the
  ladder

The owner deleted the Monday 09:00 weekly automation on 2026-12-21: it fired
but never moved a number the owner could see, so it is now a manual mode (run
`weekly` from a session when it is useful), not a scheduled wake-up. `AGILE.md`
still describes the weekly checklist for that manual run.

The loop never ends: no automation is marked done, and the backlog is never left
empty (see *Never-empty queue* in `AGILE.md`). Logs: `.wake/`. The repo remains
the memory if a run is missed.

## Next three

1. Four agentic task cards with local pipelines and downloadable artifacts
   (Mon 4 Jan; dated, waits for the date).
2. **The job banner repeats the engine cost for reader tasks** — on
   `/pdf?job=ocr-scanned-pdf` (and the other `engine: 'reader'` tasks), add the
   one-time engine size so the consent is visible before the gate.
3. **The homepage gets the same full-width, familiar treatment** — the owner
   asked for no wasted side space; `/` still uses a narrower reading column than
   `/playground`. Decide the shape with the owner before changing it.

Search Console and the workflow push stay blocked on external credentials; they
are not `next` items until the gates move.

## Commands

```bash
npm run verify          # build + fast browser suite + axe
npm run verify:full     # + real model load/Stop + OCRia
npm run verify:firefox  # second-engine route run (Firefox installed)
npm run verify:webkit   # third-engine route run (WebKit installed here)
npm run proof           # live no-upload proof: zero requests carrying the file
npm run test:worker     # edge asset router, fake R2/assets/cache (no deploy)
npm run deploy          # upload assets to R2, then wrangler deploy
scripts/wake.sh daily   # what the timer runs
```
