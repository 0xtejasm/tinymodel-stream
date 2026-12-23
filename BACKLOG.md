# BACKLOG

One line per item. Only three may be `next` at a time. `later` is not a promise.

## next

1. **Four agentic task cards** with local pipelines and downloadable artifacts
   (Mon 4 Jan; dated, waits for the date).
2. **Prune superseded shell chunks on activate** — the service worker keeps every
   previous build's `index-*`, `pdf-worker-*`, `tts-worker-*` and `worker-*` in
   one cache forever, so each deploy adds ~0.7 MB of dead files. Delete
   same-origin `/assets/` entries whose basename matches a current shell file but
   whose hash does not, and leave everything else (lazily imported chunks, model
   weights, the R2 runtime) alone.
3. **Check the `/playground` 301 in Search Console** once it is connected —
   the redirect should move the old chat URL's signals to `/chat`; read any
   query still landing on `/playground` rather than guessing.

## later

- Email capture with double opt-in, after 10k monthly visits.
- Desktop/Tauri build for files above the browser memory ceiling.
- Install Firefox and WebKit in CI (the workflows are still not on `main`).

## shipped

- **Every worker is in the offline shell** (2026-12-23) — the precache pattern
  only caught `worker-*.js`, so the PDF page worker and the read-aloud speech
  worker were cached only if a visitor used them online first. `postbuild` now
  matches `(?:^|-)worker-.*\.js$`; the shell is five entries and 963,419 bytes
  (0.96 MB), of which 144,684 bytes are the two newly listed workers. A new
  offline check proves the speech chunk answers with `context.setOffline(true)`.
  The cache name stays `v6` so cached model weights are not deleted (see
  `DECISIONS.md`). Fast 558/558, live 562/562, axe 0. Deployed `738a8150`; full
  suite, Firefox and WebKit not re-run.

- **The job banner names the engine cost before the gate** (2026-12-23) — on
  `/pdf?job=<slug>`, the reader tasks now print their own `engineNote` under the
  first-step line, so "about 15 MB over the network …, 30 MB on disk" is visible
  before the consent button; the eight code-only jobs show no cost line. A fast
  check also proves the banner still makes no engine request on arrival. Fast
  550/550, live 554/554, axe 0. Deployed `c63f982f`; full suite, Firefox and
  WebKit not re-run (a conditional render, not a model/PDF path).

- **Read aloud on `/chat`** (2026-12-23) — finished answers get an optional
  Read aloud button: a sized consent (1.9 MB of weights and pronunciation data,
  plus the 26.9 MB shared engine when it is not cached), CMUdict G2P, and
  Chotu-TTS v0.3 INT8 streaming through the existing ORT WASM engine. Measured
  cold first audio 3.6 s, then 31–58× realtime; voice quality is not scored.
  Fast 545/545, full 545 + 22, Firefox 16/16, WebKit 16/16, axe 0, edge 36/36.

- **The curation worksheet grew a speech shelf** (2026-12-22) —
  `npm run trending` now also queries ONNX `text-to-speech` repos, applies the
  same ungated/known-licence/real-artifact gates, and prints the smallest ONNX
  file beside each. `TRENDING.md` gained a "Browser / ONNX speech" table that
  starts with the explicit note that the site has no measured speech runtime.
  KingNish/Chotu-TTS-v0.3 appears there at 0.99 MB, Apache-2.0, ungated; it is
  a pointer, not a product entry.

- **The home page stays; the chat moves to `/chat`** (2026-12-22,
  owner-corrected) — the earlier one-page merge cut the home page and the
  direct pages. Restored: `/` is the landing page (hero, activity, catalog, why,
  limits), the topbar has its full navigation, `/pdf` and all twelve
  `/tasks/*` pages are back, and the sitemap is 29 URLs. The chat is at `/chat`;
  `/playground` answers a 301 to `/chat` with the query preserved. The chat
  still carries the PDF workbench in a drawer, and each of its twelve guides
  links to its full task page. Fast 528/528, full 528 + 15, Firefox 16/16,
  WebKit 16/16, axe 0 on 22 routes × 2 themes + the shortcut map. Live
  `b76c72ba-8062-423a-bacb-886ee1921bd6`: 532/532, proof 0 document / 0
  analytics requests.

- **The job banner steps aside once a file is open** (2026-12-22) — `/pdf` now
  replaces the first-step line with nothing once `doc()` is set, so a task CTA
  narrates until the file is chosen and then stops. The fast suite opens the
  real `text.pdf` from `/pdf?job=redact-pdf` and asserts `.pdf-job` is gone after
  the summary appears, while still checking the banner text and back-link before
  that. Live `6d1f0dc5`; 515 local / 519 live; axe 0. `verify:full`, Firefox and
  WebKit were not re-run (one conditional render, not a model/PDF path).

- **The model pill names the download size** (2026-12-21) — the playground pill
  reads `SmolLM2 360M · ~273 MB` from the same `approxSize` as the gate, before
  the sheet opens. The fast suite asserts `MB` is in the pill while the download
  is still blocked. Live `3b202860`; 514 local / 518 live; axe 0; Firefox/WebKit
  16/16. Full suite not re-run (one label, not a model/PDF code path).

- **A task page carries its job into the PDF tool** (2026-12-21) — every task
  CTA links `/pdf?job=<slug>` (Solid and prerendered HTML), and `/pdf` shows one
  line naming the task and its first step, with a link back. Unknown slugs show
  no banner. Fast checks cover all 12 CTAs, the banner on `/pdf?job=redact-pdf`,
  and the fallback. Live `713237e7`; 513 local / 517 live; `verify:full` 513 + 15;
  axe 0 on 24 routes × 2 themes; Firefox/WebKit 16/16; proof clean.

- **The export notice says the opened file was not modified** (2026-12-21) —
  every successful export now ends with “The opened file was not modified.” The
  fast suite waits for `.pdf-ok` after a real export and asserts the sentence,
  so it cannot be dropped silently. Live `3b4a40fe`; 509 local / 513 live; axe 0
  on 24 routes × 2 themes; proof 0 document / 0 analytics requests. Copy-only
  change: `verify:full`, Firefox and WebKit were not re-run.

- **The playground is a full-width, familiar chat surface** (2026-12-21) —
  owner-directed pass: the 15.5rem history column stays, the reading/composer
  pane fills the rest of the page (the 47rem cap and a fit-content-shrinking
  `margin-inline:auto` are gone), the model sheet is a centered dialog with a
  scrim, the consent notice is a slim bottom bar, and desktop drops the duplicate
  History/New chat/Local pills. Live `2fb90da2`; 508 local / 512 live, axe 0 on
  24 routes × 2 themes, proof 0 document requests. The weekly 09:00 automation
  was deleted at the owner's request; weekly is now manual.

- **`/about` carries the runnable no-upload proof** (2026-12-21) — a Proof row
  names `scripts/proof-no-upload.mjs`, says it opens the live tool, exports a
  file and records zero requests carrying it, and gives `npm run proof`. The app
  and the prerendered body both carry it; two raw-response checks assert the
  sentence and the command. Fast suite 508 local, 512 live; axe 0 on 24 routes ×
  2 themes; Firefox and WebKit 16/16.
- **The sitemap is compared to the generated route set** (2026-12-21) — four
  checks build the expected URLs from `PAGE_META` plus `/`, `/tasks`, every task
  slug and every model id, then compare them to the parsed `<loc>` entries. They
  fail on a duplicate, a missing route or an unknown URL; the old count of 29
  could not catch a duplicate hiding a missing page. Fast suite 506 local, 510
  live; axe 0 on 24 routes × 2 themes. Test-only; Firefox/WebKit not re-run.
- **The launch drafts and a runnable no-upload proof exist** (2026-12-20) —
  `LAUNCH.md` carries exact text for Show HN, r/privacy and r/pdf, each naming a
  real limit, plus a 30-second clip script and a “do not claim” list.
  `scripts/proof-no-upload.mjs` (`npm run proof`) opens the live `/pdf`,
  selects a fixture, exports it, and records any request carrying the name or a
  `%PDF` body, any POST/PUT to the site's origin after the file is chosen, and
  any analytics beacon. Run against production: 3 pages, 2,593-byte export,
  **0 document requests, 0 analytics requests**. Fast suite 502 local, 506 live;
  axe 0 on 24 routes × 2 themes. Test-only additions; Firefox/WebKit not
  re-run.
- **The two CSP copies cannot drift locally** (2026-12-20) — `tests/fast.mjs`
  reads `index.html` and `public/_headers`, extracts both `script-src`
  directives, and fails if they differ, if either omits
  `https://assets.tinymodel.stream`, or if either names the analytics origin.
  `vite preview` never applies `_headers`, so a meta-only edit used to pass
  locally and break the deployed model import; only the live suite caught it
  after a deploy. Fast suite 502 local, 506 live; axe 0 on 24 routes × 2 themes.
  Firefox and WebKit were not re-run: this pulse changed only the test file.
- **The clean-metadata fact is in the no-JS `/pdf` body too** (2026-12-20) — the
  prerendered response now says every export is a new file with no Title,
  Author, Subject, Keywords, Producer, Creator or dates, and that attachments
  and annotations on copied pages may still come along. A raw-response check
  asserts the sentence, so a crawler or a visitor without JavaScript sees the
  same fact as the export panel. Fast suite 496 local, 500 live; axe 0 on 24
  routes × 2 themes; Firefox and WebKit 16/16.
- **Both PDF caps are stated before a file is chosen** (2026-12-20) — `/pdf`
  enforces 60 MB and 400 pages, but the drop note named only the byte cap, so a
  small 500-page file failed after it was opened. The note now says “up to
  60 MB, 400 pages”, and a fast check reads it before any file is selected.
  Fast suite 495 local, 499 live; axe 0 on 24 routes × 2 themes; Firefox and
  WebKit 16/16.
- **No task page is a link-graph orphan** (2026-12-19) — `tests/fast.mjs` now
  reads `src/tasks.ts` and asserts that every related slug resolves, that no
  page links to itself, and that every task appears in at least one other
  task's related list. The audit found one real orphan,
  `ocr-invoice-offline`; `/tasks/ocr-scanned-pdf` now links to it, and the
  invoice page already linked back. Fast suite 494 local, 498 live; axe 0 on
  24 routes × 2 themes; Firefox and WebKit 16/16.
- **The export panel says what the new file does not carry** (2026-12-19) —
  under Export, `/pdf` now states that every export is a new file with no
  Title, Author, Subject, Keywords, Producer, Creator or dates, and that
  attachments and annotations on copied pages may still come along. A
  fast-suite check reads the panel and asserts the field list, so the promise
  cannot drift from the clean-info export without failing. Fast suite 491
  local, 495 live; axe 0 on 24 routes × 2 themes; Firefox and WebKit 16/16.
- **Terms page with plainly stated liability** (2026-12-19) — `/terms` ships as a
  static, prerendered route in the sitemap and footer, linked from `/privacy`.
  It names the risks a visitor actually takes on: CPU/GPU load, battery drain,
  overheating, a browser crash under memory pressure, data charges, hardware
  damage, lost data, and a document that still holds information they expected
  removed. It keeps mandatory consumer rights, names India as the governing law
  without removing local protections, and says it is not legal advice. Fast
  suite 490 local, 494 live; axe 0 on 24 routes × 2 themes; Firefox and WebKit
  16/16.
- **The metadata page is linked both ways** (2026-12-19) — the flatten, redact
  and court-filing pages now list `/tasks/remove-pdf-metadata` under "Other
  local PDF tasks", and the metadata page lists those three back (it no longer
  links split pages). A raw-response check asserts each direction in both the
  prerendered HTML and the served route, so a crawler that does not run
  JavaScript sees the link too. Fast suite 482 local, 486 live; Firefox and
  WebKit 16/16; axe 0.
- **Edge asset router covered without a deploy** (2026-12-19) —
  `tests/edge-worker.mjs` imports `src/edge-worker.ts` directly (Node 24 erases
  the types) and proves the branches with fake environments: an R2 hit returns
  the object with its content type, immutable caching, `nosniff` and the R2
  etag under the stable `build/assets/` key; a repeated GET comes from the cache
  without a second R2 read; an R2 miss or an R2 error falls back to the
  version's own assets; a 200 fallback may be cached but a 404 fallback never;
  a failed cache read or write never fails the response; non-`/assets` paths and
  non-GET/HEAD keep the static binding's answer; HEAD has no body. Writing the
  checks exposed two unhandled paths — a throwing `R2.get` and a throwing
  `cache.match` — both now fall back instead of returning a 500. The suite is 28
  checks inside `npm run verify`; fast suite 476 local, 480 live; axe 0.
- **Twelfth task page: remove PDF metadata** (2026-12-18) —
  `/tasks/remove-pdf-metadata` describes the shipped clean export: open a PDF,
  export, and the new file has no Info dictionary — no Title, Author, Subject,
  Keywords, Producer, Creator, CreationDate or ModDate. It names the no-engine
  path, says the original on disk keeps its metadata, and states plainly that
  attachments or annotations on copied pages may survive, so it is not a
  complete scrubbing service. Index copy now says twelve jobs, the sitemap is 28
  URLs, and the suite proves the route's title/canonical/FAQ, unique titles, no
  engine requests and no overflow. Fast suite 476 local, 480 live; axe 0 on 23
  routes × 2 themes; Firefox and WebKit 16/16.
- **Version-pinned assets on R2: deploy skew removed for `/assets/*`**
  (2026-12-18) — `src/edge-worker.ts` (a new Worker entry, separate from the
  app's `src/worker.ts`) serves `/assets/*` from `tinymodel-assets/build/assets/`
  under `run_worker_first`. `scripts/upload-assets.mjs` uploads each build's
  hashed files before `wrangler deploy`, with a checked MIME type and an
  immutable cache header, and nothing is ever deleted, so every document can
  find the bundle it was built against no matter which Worker version answers.
  A missing key falls back to the version's own assets, so an upload failure is
  the old behaviour rather than a 404. Proven live: after the next two deploys
  the earlier entry `/assets/index-BePzTPop.js` (167,463 bytes) still answered
  200, and a three-builds-old PDF chunk answered 200. The retry and 30-day
  retention stay as fallbacks. Fast suite 458 local, 462 live; `verify:full`
  458+15; Firefox 16/16; WebKit 16/16; axe 0.
- **WebKit is now a third engine gate** (2026-12-18) — `tests/webkit.mjs` runs
  the same six-route/no-console-error/shortcut/overflow checks in real WebKit
  27.2 (`npm run verify:webkit`, 16/16). It needed
  `npx playwright-core install --with-deps webkit`, a host package install that
  had been pending approval; the gate is local only until CI installs it.
- **Deploy skew: researched, then mitigated twice** (2026-12-18) — Cloudflare
  documents version skew as inherent: a deployment takes time to reach every
  location, and HTML and assets can use different versions meanwhile; version
  affinity only covers traffic splits, not propagation. The retry now runs only
  before mount (a failed lazy chunk cannot discard an open PDF), is proven to
  stop after exactly two document loads when the bundle stays missing, and
  clears `?asset-retry=1` once the app mounts. `scripts/retain-assets.mjs`
  merges the last 30 days of hashed assets into each build before deploy, so an
  older page's lazy chunks still answer 200 on the new version; its self-test
  runs in `npm run verify`. The outgoing build's lazy PDF chunk was fetched into
  the archive for this switch. Superseded for `/assets/*` by R2 version-pinned
  assets the same day; both layers remain as fallbacks. Fast suite 448 local,
  452 live; `verify:full` 448+15; Firefox 16/16; axe 0.
- **Clean PDF metadata, proved on the export** (2026-12-18) — `buildPdf` now
  creates the output with `updateMetadata: false`, so the new file has no Info
  dict at all: no Title, Author, Subject, Keywords, Producer, Creator,
  CreationDate or ModDate. pdf-lib used to stamp itself and the current time on
  every save. A fast check loads the export with `updateMetadata: false` and
  asserts there is no Info reference and every getter is undefined. The redact
  and flatten task pages stop saying "names pdf-lib as Producer" and state the
  new fact while still admitting attachments/annotations may survive. Fast
  suite 442 local before the recovery checks.
- **The deploy-window 404 named its cause, and the page retries once**
  (2026-12-18) — the instrument named the new entry bundle
  (`/assets/index-BeYBlevG.js`) for a document that was already the new HTML, so
  the cause is an edge serving the new document before it can read the new
  hashed file, not stale HTML or a precache. A tiny inline listener reloads once
  with `?asset-retry=1` when an `/assets/` script, stylesheet or Vite preload
  fails; a second failure stays visible instead of looping. A fast self-check
  proves the retry, the second fetch and the rendered page. Fast suite 445 local,
  449 live; `verify:full` 445+15; Firefox 16/16; axe 0.
- **A real favicon, and the 404 page points at the tasks** (2026-12-18) —
  `/favicon.ico` answered 404 because the page declared only an SVG icon;
  browsers and crawlers still ask for the ICO. `scripts/favicon.mjs` now writes
  `public/favicon.ico` from the committed 192px PNG (PNG payload in an ICO
  container, so no image dependency), `npm run favicon` regenerates it, and the
  fast suite asserts 200 plus a valid ICO header. The 404 body also gained a
  link to `/tasks`. Fast suite 433 local, 437 live; axe 0; `verify:full` not
  re-run because no model or PDF path changed.
- **Eleventh task page: flatten a PDF before sharing** (2026-12-18) —
  `/tasks/flatten-pdf-before-sharing` routes to the shipped "Flatten every page"
  checkbox and states its cost: no text layer (no select/copy/search, no text
  for a screen reader), a much larger file, ~144 dpi, and that flattening is not
  redaction because visible content stays visible. It also says the export drops
  the source Title/Author/Subject without being a metadata scrubber. Sitemap now
  27 URLs. Fast suite 430 local, 434 live; `verify:full` 430+15; Firefox 16/16;
  axe 0.
- **The suite names a failed asset** (2026-12-17) — `tests/fast.mjs` now records
  every same-origin response with status ≥ 400 as `response <status>: <url>` and
  folds it into the console-error detail for the route. A new self-check
  intercepts the hashed entry bundle with a 404 and asserts the failure detail
  contains `/assets/index-….js`, so the mechanism is proven, not assumed. The
  expected-document-404 exception is narrowed to that route's own URL, so a
  broken subresource on a real 404 page still fails. Fast suite 412 local, 416
  live; axe 0. This is a test-only change: `verify:full` was not re-run.
- **Flatten a PDF on export** (2026-12-17) — the export panel has an opt-in
  "Flatten every page" checkbox. With it on, `buildPdf` rasterizes every page,
  including pages with no redaction boxes, so the exported file has no text
  operators at all. It is off by default, resets when the document closes, and
  says on the page that the file gets much larger. New fast-suite checks export
  a flattened copy and prove zero `Tj`/`TJ` operators with an image on every
  page. The export copy was corrected from 180 dpi to 144 dpi, which is what
  scale 2 actually produces. Fast suite 411 local, 415 live; `verify:full`
  411+15; Firefox 16/16; axe 0.
- **Tenth task page: redact a PDF for a court filing** (2026-12-17) —
  `/tasks/redact-pdf-court-filing` routes to the shipped redaction export and is
  explicit that it is not legal advice or a compliance certificate: only marked
  pages are flattened (unmarked pages keep text), flattened pages are ~180 dpi,
  the export drops the source Title/Author/Subject but names pdf-lib as
  Producer, and annotations on unmarked pages may survive. Its FAQ states the
  real guarantee — marked pages are images with no text operators. Sitemap now
  26 URLs. Fast suite 408 local, 412 live; `verify:full` 408+15; Firefox 16/16;
  axe 0.
- **Ninth task page: OCR an invoice offline** (2026-12-17) —
  `/tasks/ocr-invoice-offline` routes to the shipped OCR flow and is blunt about
  what it is not: text extraction, not invoice parsing; no table, CSV or
  accounting entry; Latin script only; every total has to be checked against the
  page; the text view covers the first 100 pages. Names the one-time 15 MB wire
  / 30 MB disk engine cost. Prerendered with its own title/canonical/FAQ;
  sitemap now 25 URLs. Fast suite 390 local, 394 live; `verify:full` 390+15;
  Firefox 16/16; axe 0.
- **Eighth task page: extract pages from a PDF** (2026-12-16) —
  `/tasks/extract-pdf-pages` describes the shipped selection/export flow: tick
  the pages, or use Extract this page, then Export N ticked. It names the real
  limits (new file, ticks in memory, only ticked pages written, rotation and
  redaction still applied, links may not survive) and needs no engine.
  Prerendered with its own title/canonical/FAQ; sitemap now 24 URLs. Fast suite
  372 local, 376 live; `verify:full` 372+15; Firefox 16/16; axe 0.
- **Seventh task page: rotate and reorder PDF pages** (2026-12-16) —
  `/tasks/rotate-pdf-pages` describes the shipped rotate/reorder flow: select a
  page, press Rotate left/right, drag a page card or use Move left/right, then
  Export all. It names the real limits (new file, in-memory edits, page size
  swaps on a quarter turn, redaction boxes rotate with the page) and needs no
  engine. Prerendered with its own title/canonical/FAQ; sitemap now 23 URLs.
  Fast suite 354 local, 358 live; `verify:full` 354+15; Firefox 16/16; axe 0.
- **Sixth task page: remove pages from a PDF** (2026-12-16) — `/tasks/remove-pdf-pages`
  describes the shipped delete/export flow: open, press Delete on the pages to
  drop, optionally Discard changes, then Export all. It names the real limits
  (new file, in-memory edits, renumbering, last page is kept) and needs no
  engine. Prerendered with its own title/canonical/FAQ and added to the sitemap
  (then 22 URLs). Fast suite 336 local, 340 live; axe 0.
- **Model runtime CSP regression fixed** (2026-12-16) — the anti-beacon CSP
  (`script-src 'self'`) blocked the worker's dynamic import of ONNX Runtime from
  `assets.tinymodel.stream`, so the playground showed "no available backend
  found … Failed to fetch dynamically imported module" on a real phone. The meta
  policy and the `_headers` response now name the R2 origin; the beacon origin
  stays out. Live Chromium imports the module in the page and a worker; fast
  suite 322/322 live, `verify:full` 318+15, Firefox 16/16.
- **Repeatable edge metrics** (2026-12-16) — `npm run metrics` reads Cloudflare
  GraphQL edge aggregates and prints the engine-parser downloads, egress, ORT
  runtime loads and top routes. The 7-day snapshot is in `METRICS.md`: 15
  parser downloads (147.8 MB), 0 in the last 24 h; 211 ORT loads; 18,957
  requests; `/` 1,844 and `/tasks` 45. Search Console is still not connected,
  and the script says so instead of inventing impressions or queries.
- **Every static route prerendered, and a real 404** (2026-12-15) —
  `scripts/prerender.mjs` now also writes `/playground`, `/about`, `/cookbook`,
  `/changelog`, `/pdf`, `/privacy` and `404.html`. Each carries its own title,
  description, canonical and readable body; the page metadata moved into
  `src/page-meta.ts` so the app and the build cannot disagree. `wrangler.jsonc`
  switched to `not_found_handling: "404-page"`, so an unknown path returns HTTP
  404 with a noindex page instead of the 200 SPA shell. `vite preview` mirrors
  both behaviours for the local suite. Live fast suite 311/311, including raw
  canonical/body checks for all six routes and 404 status checks; axe 0.
- **Prerendered model and task routes** (2026-12-15) — `scripts/prerender.mjs`
  writes a real HTML response for `/tasks`, all five task pages and all eight
  model pages. A crawler that does not run JavaScript now sees the route's
  title, description, canonical, FAQ or `SoftwareApplication` JSON-LD and its
  body copy; the app still mounts over the same markup. The sitemap is generated
  from the same data (21 URLs) instead of hand-maintained. Live fast suite
  282/282, including raw-response checks for every route.
- **Mobile and keyboard pass** (2026-12-15) — a `?` shortcut map (dialog with a
  focus trap, Escape, footer trigger, axe-clean in both themes), swipe-left to
  close the history drawer, a 320/360/768 overflow audit across 14 routes, and a
  repeatable Firefox route gate (`npm run verify:firefox`, 16/16). WebKit is
  blocked by 101 missing host libraries and was not run; Firefox is the second
  engine. 212/212 fast checks, 15/15 full checks.
- **Run inspector** (2026-12-15) — every finished answer carries a tok/s chip;
  expanding it shows the stages that actually ran, their durations, the device
  and the artifact. The chat pipeline reads the prompt and writes the reply, so
  those are the only two stages listed: no chunk or merge row appears because
  the worker never runs one. Held in memory for the tab; restored chats carry no
  fake numbers. 15/15 full checks.
- **Five local PDF task pages** (2026-12-15) — `/tasks` plus redact, OCR,
  extract text, split pages and read offline. Each page names its engine cost,
  states its limits, carries FAQ structured data and opens the real tool. No
  page loads a model or engine on open; 178/178 checks, axe 0.
- **No analytics beacon** (2026-12-15) — Cloudflare was injecting Web Analytics
  into browser HTML at the edge. HTML now sends `Cache-Control: no-transform`
  (which stops the injection) and a targeted CSP; browser loads of `/`,
  `/playground`, `/pdf`, a model page and a task page make zero requests to
  `cloudflareinsights.com` or `/cdn-cgi/rum`. Assets keep compression.
- **On-device history rail** (2026-12-14) — `/playground` lists saved chats
  grouped Today / 7 days / Older, with rename, delete and New chat; a column on
  wide screens, a drawer under 900px. Chats are stored only when local history
  is on; delete removes the record and its message body; turning local history
  off erases both.
- **Conversation surface** (2026-12-13) — `/playground` is one 48rem column:
  bar with New chat, model pill and Local, transcript as the page, docked
  composer, model card in a non-modal sheet.

## no

- Uploads, server processing, or a "large file" cloud tier.
- Accounts, credits, per-page metering, or client-side DRM.
- Analytics beacons, cookies, or third-party trackers.
- React/Next.js rewrite.
- Model vendor sponsorship that changes ranking or placement.
- Avatars, fake "thinking" animations, or a chat skin that hides model size.
