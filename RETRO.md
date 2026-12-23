# RETRO

Append-only. One short entry per shipped pulse; a longer one per weekly review.
Newest entries go at the bottom. The point is to change one thing, not to write
a diary.

Format:

```
## YYYY-MM-DD — mode

Shipped:
- ...
Worked:
- ...
Slowed us:
- ...
Try next:
- ...
```

## 2026-12-15 — bootstrap + first pulses

Shipped:
- Run inspector with real measured stages and a tok/s chip.
- Mobile and keyboard pass: `?` shortcut map, drawer swipe, 320/360/768 audit,
  Firefox route gate.
- The process itself: `AGILE.md`, `RETRO.md`, and a maintainer prompt that reads
  the repo instead of carrying stale instructions in an automation.

Worked:
- Reading the edge aggregates found a real privacy bug (injected Web Analytics)
  that no code review would have caught. Measure the live system, not just the
  source.
- Small, verified increments: fast suite, full suite, Firefox, axe, live check,
  then commit. Every release was reversible in one commit.
- Writing the "done when" before building kept the run inspector honest: the
  chat worker has no chunk/merge step, so neither row was shown.

Slowed us:
- Deploying before the final commit leaves `/changelog` one commit behind by
  construction. Accept it or build the changelog from a tag.
- WebKit downloaded but would not launch: 101 missing host packages. We accepted
  Firefox as the second engine and wrote the gap down.
- Two test flushes: the shortcut key mapping and the drawer transition needed
  the test to wait for the slide-in. Test the observable state, then wait for it.

Try next:
- Prerender per-route metadata for task and model pages; the server still sends
  the SPA shell's head.
- Keep the weekly retro real: one process change per week, measured next month.
- When the queue is empty, audit the funnel against the non-negotiables instead
  of inventing a redesign.

## 2026-12-15 — pulse

Shipped:
- Prerendered `/tasks`, all five task pages and all eight model pages. Raw HTML
  now carries the route title, description, canonical, JSON-LD and body copy;
  the sitemap is generated from the same data (21 URLs).
- A repeatable raw-response test for every prerendered route, plus a check that
  the client does not leave two FAQ scripts behind.

Worked:
- Building from `src/tasks.ts` and `src/models.ts` with Vite's own transform kept
  the prerenderer honest: it reads the same data the app renders, not a copy.
- Testing the raw response found the real failure mode the browser suite hid:
  the raw route was canonicalised to the homepage. Four assertions now fail if
  that returns.
- Cloudflare's default asset handling already mapped `/tasks/redact-pdf` to
  `/tasks/redact-pdf.html`; `wrangler dev` proved it before the deploy, so no
  routing config or Worker was added.

Slowed us:
- Solid `render` appends a new root; prerendered task markup made ten cards
  instead of five. Clearing the root before rendering is the fix, and the test
  now asserts the rendered count, not just that a card exists.
- The prerendered model page removed `#copy-prompts`, which `main.ts` queried at
  module load. The dead listener was legacy (the component owns copy now), so it
  was deleted rather than reintroducing a no-op button.
- `transformWithEsbuild` is deprecated in Vite 8; the script uses
  `transformWithOxc` instead.

Try next:
- Prerender the six remaining static routes and add a real 404 response; every
  route should stop shipping the home canonical.
- Connect Search Console and submit the 21-URL sitemap before trusting
  impressions or query data.

## 2026-12-15 — pulse

Shipped:
- Prerendered the six remaining static routes (`/playground`, `/about`,
  `/cookbook`, `/changelog`, `/pdf`, `/privacy`) and added `404.html`.
- `wrangler.jsonc` now uses `not_found_handling: "404-page"`, so an unknown path
  returns HTTP 404 with a noindex page instead of a 200 shell.
- Shared page metadata in `src/page-meta.ts` and shared privacy/cookbook data
  modules, so the raw response and the app cannot drift.
- `vite preview` mirrors both clean-route resolution and the 404 response; live
  fast suite 311/311, full 311+15, Firefox 16/16, axe 0.

Worked:
- Making the prerenderer read the same modules the app imports removed the last
  hand-copied strings (titles, descriptions, the privacy table, recipes).
- The local preview caught the exact production failure modes before deploy:
  a 404 status and its expected console error, distinct from a genuine broken
  resource.
- Reusing the existing shared shell for every route meant no new runtime and no
  Worker: the site stays static.

Slowed us:
- A real 404 makes the browser log the failed document request; the route loop
  had asserted zero console errors for every path. It now allows exactly that
  one document-level 404 and still fails on any other console error.
- Solid `render` appends; each page entry point now clears its root before
  mounting. Without that, prerendered markup doubled the content.
- `vite preview`'s SPA fallback answered 200 for unknown paths; the preview
  middleware now serves `dist/404.html` with a 404 so the test is not lying.

Try next:
- Build the four agentic task cards with local pipelines and downloadable
  artifacts.
- Connect Search Console and submit the 21-URL sitemap before trusting
  impressions or query data.

## 2026-12-16 — pulse

Shipped:
- `npm run metrics` reads Cloudflare GraphQL edge aggregates and prints a dated
  snapshot: engine parser downloads and egress, ORT runtime loads, and top
  routes. Recorded 2026-12-16 in `METRICS.md`.
- The 7-day numbers: 15 parser downloads (147.8 MB), **0 in the last 24 h**;
  211 ORT loads; 18,957 requests; `/` 1,844, `/playground` 355, `/pdf` 100,
  `/tasks` 45. Search Console remains unavailable, stated in the entry.

Worked:
- Reading the edge directly with the GraphQL API required no site change and no
  beacon; the token stayed in the shell, never in the repo.
- The script groups by `clientRequestPath` and matches any hashed liteparse wasm,
  so a new build hash does not reset the count.
- The real 404 is visible in the data: `/.env` and `/.git/config` probes now
  return 404 instead of a 200 shell.

Slowed us:
- Adaptive analytics retention here is short: a 30-day query returned zero rows,
  so the snapshot window is 7 days. The entry says "7-day" rather than implying
  a 30-day total.
- The metric script needs `CLOUDFLARE_API_TOKEN`; the local wrangler OAuth token
  works, but a run without it must fail loudly rather than guess.
- Deploying after the 404 commit surfaced the expected changelog lag: the site's
  `/changelog` now includes `01f9004`; the next deploy will include this pulse.

Try next:
- Add the sixth and seventh task pages (remove pages; rotate/reorder) to widen
  the search surface with capabilities the studio already ships.
- Connect Search Console before the monthly, or record again that it is the
  missing half of the funnel.

## 2026-12-16 — hotfix pulse

Shipped:
- Allowed `https://assets.tinymodel.stream` in `script-src` in both the
  `index.html` meta policy and the `public/_headers` response. The worker
  dynamic-imports ONNX Runtime from that origin; `script-src 'self'` blocked it.
- Added CSP assertions to `tests/fast.mjs`: the meta and, when served, the
  header must name the ORT origin and must not name the beacon origin.
- Live Chromium now imports the ORT module in the page and in a worker;
  `verify:full` still loads a real model (318 fast + 15 full), Firefox 16/16,
  live fast suite 322/322.

Worked:
- Reproducing against production in a real browser showed the exact CSP
  violation, not a network flake: the same URL imported fine once the header
  allowed it.
- The header assertion fails on the old deploy and passes on the new one, so the
  guard now covers the place that was actually broken.
- Keeping the beacon origin out of `script-src` means the anti-tracking lock
  stays intact; the exception is our own R2 origin.

Slowed us:
- The anti-beacon CSP shipped green because `verify:full` runs on `vite
  preview`, which does not serve `_headers`, and the meta policy alone did not
  block the module in Chromium. The suite checked the policy string, not the
  behavior it governs.
- A real phone found it first. The live fast suite now catches the header, but
  only when pointed at production.

Try next:
- Keep the live fast suite in the daily health check so the production header is
  exercised, not just the preview meta.
- Return to the queue: sixth task page (remove pages from a PDF).

## 2026-12-16 — sixth task page (remove pages)

Shipped:
- `/tasks/remove-pdf-pages` describes the already-tested delete/export flow:
  open, press Delete on the pages to drop, optionally Discard changes, then
  Export all. No engine download; the page says so before the tool opens.
- The index, `/pdf` note, cookbook note and prerender copy now say six tasks,
  and the sitemap/raw-HTML/axe route lists include the new page.

Worked:
- Reading the studio before writing the page kept every claim to what ships:
  trash button, in-memory edits, Discard changes, export-to-new-file, last page
  kept. Each limit came from code, not marketing.
- The route additions are mechanical (task data → prerender → tests → axe), so
  the sixth page cost one pass and no new primitives.

Slowed us:
- Copy counts ("five tasks") were spread across the index, the studio, the
  cookbook and prerender; grep found them, but the number is repeated in raw
  strings. A single `TASKS.length` sentence would stop that drift next time.

Try next:
- Seventh task page: rotate and reorder PDF pages, same no-engine path.

## 2026-12-16 — seventh task page (rotate and reorder)

Shipped:
- `/tasks/rotate-pdf-pages` describes the shipped rotate/reorder flow: select a
  page, Rotate left/right, drag a page card or use Move left/right, then Export
  all. No engine; the page says that before the tool opens.
- It states what the code actually does: rotation applies on export, a quarter
  turn swaps width and height, redaction boxes rotate with their page, and
  Discard changes restores order and rotation.

Worked:
- The page came from reading the rail and the export function first, so every
  step matches a real control (drag, arrows, rotate buttons, Discard changes).
- Reusing the sixth-page checklist kept the cost to task data, prerender copy,
  route lists and counts.

Slowed us:
- The previous shipped entry quoted the sixth page's suite counts wrong (318/322
  instead of 336/340). Fixed here by copying the run's own totals, not memory.

Try next:
- Eighth task page: extract pages from a PDF.

## 2026-12-16 — eighth task page (extract pages)

Shipped:
- `/tasks/extract-pdf-pages` describes the shipped selection/export flow: tick
  page cards, or Extract this page, then Export N ticked. It says out loud that
  ticks are in memory, only ticked pages are written, rotation and redaction
  still apply, and the original is untouched. No engine.
- The index, studio note, cookbook note and prerender copy now say eight tasks;
  the sitemap is 24 URLs.

Worked:
- Reading the export panel first found the exact words the UI uses ("ticked",
  "Extract this page"), so the page and the tool do not disagree.
- The route checklist is now routine: task data, prerender copy, four route
  lists, counts.

Slowed us:
- The first live fast suite after deploy failed two console checks
  (`/privacy`, `/changelog`) with a single 404 each; an immediate rerun was
  376/376 and a browser probe saw no failed responses. Recorded in STATE as an
  unproven deploy-window gap instead of calling it a flake and forgetting it.

Try next:
- Ninth task page: OCR an invoice offline.
- If the 404 returns, measure the HTML cache and the service worker during a
  deploy before changing either.

## 2026-12-17 — ninth task page (OCR an invoice)

Shipped:
- `/tasks/ocr-invoice-offline` routes to the shipped OCR flow and says what it
  is not: no line-item table, no CSV, no accounting entry, Latin script only,
  verify every total by eye, text view covers the first 100 pages.
- The index, studio note, cookbook note and prerender copy now say nine tasks;
  the sitemap is 25 URLs.

Worked:
- Reading the OCR offer and the text panel before writing kept the page to real
  controls: "Run OCR · 7 MB", "OCR N scans", Copy/.md/.txt, and the 100-page
  text limit that the UI itself discloses.
- The live fast suite passed first time (394/394), so yesterday's two ephemeral
  404s did not recur.

Slowed us:
- The invoice page is the first one whose honesty depends on what the tool does
  *not* do. It took longer to write the limits than the steps, which is the
  right trade for a page aimed at money numbers.

Try next:
- Tenth task page: redact a PDF for a court filing, with the same discipline
  about metadata and unredacted pages.

## 2026-12-17 — tenth task page (redact for a filing)

Shipped:
- `/tasks/redact-pdf-court-filing` routes to the shipped redaction export and
  refuses the easy lie: not legal advice, not a compliance certificate, only
  marked pages flattened, ~180 dpi, source Title/Author/Subject not copied but
  pdf-lib named as Producer, annotations may survive. The FAQ keeps the one hard
  guarantee: a marked page is an image with no text operators.
- Verified the metadata claim in Node before writing it: a fresh pdf-lib
  document reports `pdf-lib` as Producer and Creator, and `copyPages` does not
  carry the source Info dictionary.
- Index, studio note, cookbook note and prerender copy now say ten tasks; the
  sitemap is 26 URLs.

Worked:
- Reading `buildPdf` and `rasterizeRedacted` first made the page's strongest
  claim testable and its weakest claims explicit.
- The build caught an unescaped apostrophe immediately; the fix was one line.

Slowed us:
- The first live run after deploy logged one transient 404 on `/playground`
  (411/412); the rerun was 412/412. That is the second occurrence in two days on
  a different route, so the investigation is now a `next` item to name the URL,
  not another "later".

Try next:
- Flatten on export, with a zero-text-operator test.
- Then make the suite name the failing asset when the post-deploy 404 recurs.

## 2026-12-17 — flatten on export

Shipped:
- The export panel now has an opt-in "Flatten every page" checkbox. On, every
  page is rasterized, so the exported file has no text layer; off, only pages
  with redaction boxes are flattened, as before.
- New fast-suite checks: a flattened export keeps the page count, has zero
  `Tj`/`TJ` operators across all three pages, and draws an image on each. The
  same run still proves an unmarked, unflattened page keeps its text.
- Corrected the export note and the court-filing page from "about 180 dpi" to
  "about 144 dpi": scale 2 against PDF points is 144, not 180.

Worked:
- Reusing `rasterizeRedacted(page, rotation, [])` for flatten meant one condition
  in `buildPdf`, not a second render path.
- The existing content-stream reader in the PDF test block made the guarantee
  cheap to extend from one page to all pages.

Slowed us:
- The 180 dpi copy had been shipped twice without anyone checking the
  arithmetic; the flatten work surfaced it. A number that describes output
  quality deserves the same test-first treatment as a byte count.

Try next:
- Eleventh task page: flatten a PDF before sharing, now that the toggle is real.
- Then name the post-deploy 404 URL in the suite.

## 2026-12-17 — name the failed asset

Shipped:
- `open()` in the fast suite now records same-origin responses with status ≥ 400
  as `response <status>: <url>` and appends them to the route's console-error
  detail. The suite's self-check intercepts `/assets/index-*.js` with a 404 and
  proves the URL lands in the failure text.
- The 404-route exemption now allows only that route's own document URL, so a
  broken script or image on a real 404 page would still fail the run.

Worked:
- A WeakMap keyed by page kept `visit(page, path, errors)` and its ~30 call
  sites unchanged; no test had to learn a new argument.
- The self-check turns the instrument into something provable today instead of
  a promise that it will help next time.

Slowed us:
- Nothing on the shipped path; this was a test-only change, so the full suite
  was not re-run and `STATE.md` says so rather than quoting an old pass as new.

Try next:
- Eleventh task page: flatten a PDF before sharing.
- Then read the next named 404 and fix the actual cause.

## 2026-12-18 — eleventh task page (flatten before sharing)

Shipped:
- `/tasks/flatten-pdf-before-sharing` routes to the shipped "Flatten every page"
  checkbox and states the cost: no text layer, larger file, ~144 dpi, and the
  distinction that matters — flattening is not redaction.
- Its FAQ answers "does it remove hidden text?" honestly: yes, because the page
  becomes an image, but visible text is still visible as pixels.
- Index, studio note, cookbook note and prerender copy now say eleven tasks;
  the sitemap is 27 URLs.

Worked:
- The page was cheap because yesterday's feature already documented its own
  limits in the UI; the task page points at the checkbox instead of restating a
  promise.
- The live fast suite passed first time (434/434), and no unnamed 404 appeared.

Slowed us:
- Nothing failed, which is its own risk: three consecutive clean pulses make it
  easy to skip the queued reliability item. It stays first in `next`.

Try next:
- Fix the deploy-window 404 when the instrument names it; close it on
  2026-12-24 if it stays silent.
- Then clean the exported PDF metadata, which two pages already admit is not
  scrubbed.

## 2026-12-18 — a real favicon, and a useful 404

Shipped:
- `/favicon.ico` now exists. It used to 404 on every request because the page
  declared only the SVG logo; the script wraps the committed 192px PNG in an ICO
  container, so no new dependency and no second source image.
- The 404 page now links to `/tasks` alongside the playground, PDF tool,
  cookbook and catalog.
- The fast suite asserts the favicon status and ICO header, so it cannot silently
  regress to a 404 again.

Worked:
- Probing live routes turned up a reproducible defect instead of chasing the
  unproven deploy-window 404. The favicon was a constant 404, not a race.
- The PNG-in-ICO trick avoided installing ImageMagick or a conversion library.

Slowed us:
- The deploy-window item stays open with no new evidence; the instrument did not
  fire again.

Try next:
- Clean the exported PDF metadata (empty Title/Author/Subject/Keywords/Creator/
  Producer, with a test), then start the four agentic task cards.

## 2026-12-18 — clean metadata, and the deploy 404 finally names itself

Shipped:
- Exports are now created with `updateMetadata: false`, so the new PDF has no
  Info dict: no Title/Author/Subject/Keywords/Producer/Creator/dates. The fast
  suite loads the export without metadata updates and asserts every getter is
  undefined.
- The redact and flatten task pages say that, instead of warning that pdf-lib
  signs the file.
- The deploy-window 404 recurred during live verification and named the asset:
  the *new* entry bundle. The page now reloads once with `?asset-retry=1` when a
  hashed script, stylesheet or Vite preload fails.

Worked:
- Loading the exported bytes with `updateMetadata: false` was the missing test
  detail: the previous probe loaded with the default, which made pdf-lib rewrite
  the fields in memory and made the result look unfixable.
- The instrument paid off. Instead of guessing between stale HTML and the
  service worker, the URL immediately showed the new bundle was missing at an
  edge.

Slowed us:
- Two fixes in one pulse. The metadata item was done and verified when the
  live run exposed the race; leaving it would have meant committing a red live
  state, so both landed together.
- `verify:full` is slow enough that it was run twice in this pulse.

Try next:
- Prove the retry does not loop, and strip `asset-retry` after a successful
  load.
- Then the twelfth task page (remove metadata) and the agentic cards.

## 2026-12-18 — researched the skew, then made the retry safe

Shipped:
- Read Cloudflare's version-skew documentation. It confirms the named cause and
  says the window is inherent; version affinity only covers traffic splits.
- Added `scripts/retain-assets.mjs`: the last 30 days of hashed assets are
  merged into each build before deploy, so an older page's lazy chunks still
  resolve on the new version. Its self-test runs inside `npm run verify`.
- The recovery reload now happens only before mount, so a failed lazy chunk
  cannot throw away an open PDF; the marker is removed after mount; a permanent
  miss is proven to load the document exactly twice.
- Fetched the outgoing build's lazy PDF chunk into the archive so open tabs
  survive this first switch; the deploy uploaded 32 files and the old chunk
  answers 200 live.

Worked:
- The official docs matched the instrument exactly, which turned "maybe stale
  HTML" into a documented platform behavior and a short list of real options.
- The archive self-test covers no-clobber and pruning without needing a deploy.

Slowed us:
- The first deploy with retention could not know the outgoing build's asset
  list locally, so that one chunk had to be fetched by hand. From the next
  deploy the archive already holds the previous set.

Try next:
- Prove retention across a real code-changing deploy with `/pdf` open.
- Then the twelfth task page and the agentic cards.

## 2026-12-18 — skew removed at the source; a self-inflicted regression caught and fenced

Shipped:
- `npm run verify:webkit` — 16/16 in real WebKit 27.2. The missing host packages
  were installed with `npx playwright-core install --with-deps webkit`, the step
  that had been pending approval.
- `/assets/*` now served by `src/edge-worker.ts` from R2, uploaded before deploy
  and never deleted. After two further deploys the earlier entry bundle and a
  three-builds-old PDF chunk still answered 200, which is the proof the old
  fallbacks could not give.
- The upload path has a self-test (MIME types, keys, unknown extension rejected)
  that runs inside `npm run verify`.

Worked:
- Reading the platform page first turned a vague race into a short list of real
  options, and the R2 option was already half-built (the bucket and origin
  existed for ORT).
- The fallback in the Worker meant the switch could ship without a risky window:
  a missing object is the old behaviour.

Slowed us:
- The first attempt wrote the edge code into `src/worker.ts`, the app's model
  worker. Vite emitted a 0-byte `worker-*.js`, and the live playground could not
  start a model for a few minutes. It was caught by checking the chunk the page
  actually loads, not by the fast suite, which had no such check.
- `wrangler r2 object delete` does not purge the public cached URL, so the
  deleted 0-byte object may still answer an empty 200 from the edge until it
  expires. No page references it.

Try next:
- A fake-env test for the edge Worker (R2 hit, miss fallback, HEAD, cached GET)
  so the routing is covered locally instead of only by the live suite.
- Then the twelfth task page and the agentic cards.

## 2026-12-18 — twelfth task page, and the honest half of the metadata claim

Shipped:
- `/tasks/remove-pdf-metadata`: the export drops the document Info dictionary,
  and the page says exactly that while admitting attachments, annotations and
  anything hidden in the pages are not inventoried. No engine needed.

Worked:
- The page could be written from the existing export test instead of new code;
  the check that fails today is simply that the route did not exist.

Slowed us:
- Nothing in the build. The weak part is discovery: the page is linked only from
  `/tasks`, so the next item adds it to the three sibling pages that mention
  metadata.

Try next:
- Reciprocal related links for the metadata page, then the edge-Worker fake-env
  tests.

## 2026-12-19 — the asset router is tested where it actually branches

Shipped:
- `tests/edge-worker.mjs`, 28 checks, run by `npm run verify`: R2 hit headers, a
  cached repeat with no second read, miss and error fallbacks, 404 never cached,
  cache read/write failures tolerated, page/POST/HEAD routing.

Worked:
- Node 24 imports the Worker's TypeScript directly, so the test exercises the
  real handler instead of a copy. The live suite had only ever proven the happy
  path; the branches now fail in CI-like runs, not on a phone.

Slowed us:
- Two failure paths were unhandled (a throwing `R2.get` and `cache.match`); the
  first test run after adding the fake errors is what exposed them, and both are
  now fallbacks rather than 500s.

Try next:
- Reciprocal links for the metadata page, then the sentence in the export panel.

## 2026-12-19 — internal links so the new page is not a leaf

Shipped:
- Reciprocal related links between `/tasks/remove-pdf-metadata` and the flatten,
  redact and court-filing pages, checked in the raw prerendered HTML as well as
  in the app.

Worked:
- The task data is the link graph: changing three arrays and one gave the page
  three inbound links from pages a reader is already on, no template change.

Slowed us:
- Nothing. The check had to read the prerendered response, not the DOM, to prove
  the crawler-visible link; that is the version that matters for discovery.

Try next:
- Put the metadata sentence in the export panel, then assert no task page is
  orphaned from every other page's related list.

## 2026-12-19 — terms for a tool that uses someone else's hardware

Shipped:
- A static `/terms` page, linked in the footer and from `/privacy`, that names
  hardware damage, battery drain, data charges, browser crashes, incomplete
  redaction and lost data as risks, keeps mandatory consumer rights, and says
  it is not legal advice.

Worked:
- The comparison with the DeepSeek harness made the distinction concrete: that
  product runs model-generated code on the host and carries a safety notice;
  this one deliberately does not execute model output and never receives the
  document. The terms could say that in one paragraph instead of copying a
  generic SaaS agreement.

Slowed us:
- Nothing. Writing the liability section honestly forced the "not a compliance
  certificate" sentence, which is the same limit the task pages already state.

Try next:
- Put the metadata sentence in the export panel, then prove no task page is
  orphaned.

## 2026-12-19 — the promise where the export happens

Shipped:
- `/pdf` now says, in the Export panel, that the new file has no Title, Author,
  Subject, Keywords, Producer, Creator or dates, and that attachments and
  annotations on copied pages may still come along. A fast check reads the
  panel and fails if the list disappears.

Worked:
- The export test already proved the clean Info dict, so the copy only had to
  say what the code does. Putting the caveat beside the claim avoids a new
  "complete scrubber" promise.

Slowed us:
- Nothing. The panel is client-rendered, so the sentence is covered by the
  browser suite, not the raw-response checks; that is the right gate for this
  copy.

Try next:
- Prove no task page is orphaned, then draft the launch post and the proof clip.

## 2026-12-19 — one orphan in the task graph

Shipped:
- Three static checks over `src/tasks.ts`: every related slug resolves, no page
  links to itself, and every task has an inbound related link. The audit found
  `ocr-invoice-offline` as the only orphan; the OCR scan page now links to it.

Worked:
- Reading the link graph as data made the missing edge obvious in one query.
  The checks run in the ordinary fast suite, so the next page cannot ship as a
  leaf without failing.

Slowed us:
- Nothing. The page already linked back to the OCR scan page, so one array entry
  closed the loop.

Try next:
- Draft the launch post and the proof clip; separately, say the 400-page cap in
  the drop note before a large file is opened.

## 2026-12-20 — both caps before the file, not after

Shipped:
- The `/pdf` drop note now says “up to 60 MB, 400 pages”, matching the enforced
  limits, and a fast check reads it before a file is selected.

Worked:
- Reading the input path against the copy found a real mismatch: the byte cap
  was visible, the page cap only appeared in an error after parsing. The check
  runs before `setInputFiles`, so it tests the empty state a visitor sees.

Slowed us:
- Nothing. The limit constants already existed; only the note and one assertion
  changed.

Try next:
- Put the clean-metadata sentence in the raw `/pdf` body too, then draft the
  launch post and proof clip.

## 2026-12-20 — the no-JS page says the same thing

Shipped:
- The prerendered `/pdf` body now says an export has no Title, Author, Subject,
  Keywords, Producer, Creator or dates, with the attachment caveat, and a raw
  response check asserts the sentence.

Worked:
- Reusing the export panel's wording kept two surfaces from drifting. The first
  run failed for a silly reason — the template wrapped the phrase across a
  newline — which is exactly why the check reads the raw HTML, not the source.

Slowed us:
- One retry: the previous pulse's preview still held port 4173, so verify
  refused to start. Killing only that PID cleared it; no code change.

Try next:
- Prove the two CSP copies cannot drift, then draft the launch post and proof
  clip.

## 2026-12-20 — the CSP is checked before the deploy, not after

Shipped:
- Six static checks that read `index.html` and `public/_headers`, compare both
  `script-src` directives, and fail if either loses the R2 origin or gains the
  analytics origin.

Worked:
- The existing live suite already proved the deployed pair. Moving the same
  comparison to the source files makes the failure local and immediate, which
  matters because `vite preview` does not serve `_headers` at all.

Slowed us:
- Nothing. The policies are currently identical, so the check went green on the
  first run; its value is the next time someone edits only one copy.

Try next:
- Draft the launch post and proof script, then prove the sitemap set exactly.

## 2026-12-20 — a proof the owner can run, and drafts to publish

Shipped:
- `LAUNCH.md`: exact Show HN / r/privacy / r/pdf text, a 30-second clip script,
  and a list of claims not to make. `scripts/proof-no-upload.mjs`
  (`npm run proof`) opens the live `/pdf`, exports a fixture, and records zero
  document requests and zero analytics requests.

Worked:
- Running the proof against production produced a transcript the posts can
  quote: 3 pages, a 2,593-byte export, 0 requests carrying the file. The script
  checks the name, a `%PDF` body, and any POST/PUT after the file is chosen.

Slowed us:
- Nothing. The existing browser fixture and `chromePath` helper made the script
  small; the only judgement call was to state what the proof does not prove.

Try next:
- Prove the sitemap set exactly, then put `npm run proof` on `/about` so a
  visitor can reproduce the claim without cloning first.

## 2026-12-21 — the sitemap count was not enough

Shipped:
- Four checks that build the expected URL set from `PAGE_META`, `/`, `/tasks`,
  the task slugs and the model ids, then compare it to the parsed sitemap. A
  duplicate, a missing route or an unknown URL now fails.

Worked:
- Deriving the static paths from `PAGE_META` avoided a second hand-maintained
  list. The check reads the same modules the prerenderer reads, so a new route
  cannot be added on one side only.

Slowed us:
- Nothing. The current sitemap already matched, so the four checks went green on
  the first run; the guard is for the next route.

Try next:
- Put `npm run proof` on `/about`, then make the export notice say the original
  file is untouched.

## 2026-12-21 (weekly) — the proof moved to the page, and the queue learned dates

Read back over the last four retros: the orphan check, the PDF caps, the no-JS
metadata sentence, the CSP guard, the launch drafts and the sitemap set. The
work has been honest and small, but the pattern is clear — the top `next` item
was dated **Mon 4 Jan**, so each pulse silently skipped it and took the next
test or copy item. That is not a queue; it is a queue with a locked door and no
sign on it.

Shipped (growth):
- `/about` now has a Proof row: `scripts/proof-no-upload.mjs`, what it checks
  (opens the live tool, exports a file, records zero requests carrying it), and
  `npm run proof`. The app and the prerendered body both carry it, with two
  raw-response checks. A skeptical visitor arriving from a launch post can
  reproduce the privacy claim instead of trusting a screenshot. That is the
  conversion objection the posts will meet.

Worked:
- The proof script written last pulse paid for itself immediately: the About
  copy could quote its actual result rather than promise one.
- Deriving the existing route set from `PAGE_META`, tasks and models kept the
  sitemap check from becoming a second list to maintain.
- Firefox 16/16 and WebKit 16/16 again; the About row did not disturb either
  engine.

Slowed us:
- The dated item at the top of `next` caused three pulses to skip past it with
  no written rule. The queue looked ordered but was not executable.
- Distribution is still owner-gated. The drafts exist and the proof runs, but
  nothing has been posted, and Search Console is still unconnected, so there is
  no query data to steer content.

Process change (AGILE.md):
- Step 1 of *One item, one loop* now says: take the first **ready** item; a dated
  item waits for its date. *Definition of ready* adds that a future-dated item is
  not ready. This makes the skip explicit and stops the queue from stalling
  behind a scheduled card.

Next:
- Make the export notice say the opened file is unchanged.
- Carry the task into the tool: `?job=<slug>` on each task CTA and a one-line
  job banner on `/pdf`.
- The four agentic cards stay dated for Mon 4 Jan, and the owner's post remains
  the only thing that can move the download number. If the post happens, record
  the edge numbers in `METRICS.md`; do not infer them from the post.

## 2026-12-21 · owner-directed UI pass (not a pulse)

What changed:
- The playground is now a full-width chat app: history column on the left, and a
  reading + composer pane that fills the rest of the page. The 47rem cap and a
  `margin-inline:auto` that shrank the whole section to fit-content are gone.
- The model/storage panel is a centered dialog with a scrim, above the consent
  bar, not a floating panel. The consent notice is a slim bottom bar. The
  transcript, empty state and suggestion grid use the full pane.
- Desktop keeps only the model pill in the top bar; the sidebar owns History and
  New chat, and mobile keeps those controls.

What worked:
- Measuring the element boxes in the browser found the real cause of the wasted
  side space (auto margins on a flex-column child), instead of guessing at the
  max-width token.
- Verifying before deploy caught the new scrim blocking the history test; the
  test now dismisses the first-visit model dialog, which is the correct user
  flow too.
- Local 508/508 and axe 0 on 24 routes × 2 themes; live 512/512; proof still
  0 document / 0 analytics requests.

What the owner changed about the process:
- Deleted the Monday 09:00 weekly automation. The mode stays in `AGILE.md` as a
  manual checklist, but it no longer wakes the agent on its own.

Still open:
- The launch post is owner-gated; no distribution has happened.
- Search Console and the Cloudflare metrics token are still not connected, so
  there is no query data to steer the next UI decision.

## 2026-12-21 · metrics credential gap closed with `cf`

The owner asked "what about cf". The `cf` CLI was already authenticated with
analytics scope, so the missing Cloudflare token was self-inflicted: the script
only looked at `CLOUDFLARE_API_TOKEN`. It now falls back to the token written by
`cf auth login`, never prints it, and caps queries at the endpoint's 30-day
limit instead of failing at 90.

First snapshot through that path: 30 engine parser downloads (231.8 MB) and 250
ORT loads (1,437.6 MB) over 30 days; 0 parser downloads in the last 7 days;
88,870 sampled requests. Recorded in `METRICS.md` as a window, not a lifetime
total. Search Console is still the only missing half.

## 2026-12-21 · pulse — export notice

Shipped the export success sentence "The opened file was not modified." and a
fast check that waits for `.pdf-ok` after a real export (509 local / 513 live).
Worked: one call site, one sentence, one assertion. Next: carry the task slug
into `/pdf`; the model pill size is the audit pick because every `later` item is
blocked.

## 2026-12-21 · pulse — task CTA carries the job

Shipped `/pdf?job=<slug>` on all 12 task CTAs and a one-line banner naming the
task and its first step, with an unknown-slug fallback (513 local / 517 live;
full suite 513 + 15; Firefox/WebKit 16/16). Worked: the slug is derived from
`TASKS`, so the Solid page and the prerendered HTML use the same value and the
fast suite checks both. Next: put the size on the model pill; then make the
banner hide once a file is open.

## 2026-12-21 · pulse — size on the model pill

The playground pill now reads `SmolLM2 360M · ~273 MB` before the sheet opens,
using the same size string as the gate. The fast suite asserts it while the
download is still blocked (514 local / 518 live; Firefox/WebKit 16/16). Worked:
the pill already received the model name in one place, so the size rode along.
Next: hide the `/pdf` job banner once a file is open; then repeat the engine cost
for reader tasks.

## 2026-12-22 · owner-corrected — home stays, chat at `/chat`

Shipped:
- Reverted the one-page merge and restored the full site: `/` is the landing
  page (hero, activity, catalog, why, limits), the topbar keeps Models, Chat,
  PDF, Tasks, Cookbook and About, `/pdf` and all twelve `/tasks/*` pages are
  back, and the sitemap is 29 URLs.
- The chat moved to `/chat`; `/playground` is a 301 there with the query
  preserved, in the Worker, in `vite preview` and in the client fallback.
- The PDF drawer survived: on `/chat` the paperclip, the rail button and a
  dropped file open the workbench, and the twelve guides link to their full
  task pages. Live `b76c72ba`; 532/532 live checks; proof 0 document / 0
  analytics requests.

Worked:
- The revert restored the original markup and routing, so the correction was a
  small diff over `069ca4d` rather than a rewrite: rename the route, keep the
  drawer block, re-point the links.
- Running the suites found the inputs: once `/pdf` was back, the tests' generic
  `input[type=file]` selector matched both pages. Scoping it to
  `#pdf-page input[type=file]` made each test name its page.
- The fake-env edge suite grew a redirect block, so the 301 is proved without a
  deploy.

Slowed us:
- I shipped a shape the owner did not ask for. The lesson is to confirm which
  pages stay before deleting any; "remove a few" is not "remove the home page".
- The first doc pass described the one-page shape, so the correction needed a
  second pass over STATE, BACKLOG, DECISIONS, RETRO, README and the maintainer
  prompt.

Try next:
- Confirm the `/playground` 301 in Search Console once it is connected; keep
  the drawer's guide links pointing at the real task pages.

## 2026-12-23 · read-aloud

Shipped:
- A Read aloud button on finished `/chat` answers: sized consent, CMUdict G2P,
  Chotu-TTS v0.3 INT8 on the already-installed ORT WASM engine, streaming into
  an AudioContext so audio starts before synthesis ends.
- The consent names 1.9 MB of new data, the 3.6 MB unpacked dictionary and the
  shared 26.9 MB engine (5.75 MB over the wire), and says nothing is uploaded.
  Weights and dictionary are cached after the first press.
- Measured cold first audio 3.6 s, then 9.9 s of audio in 0.33 s (31× realtime);
  a warm press did it in 0.17 s (58× realtime).

Worked:
- The reference worker's streaming contract (4 then 64 phonemes, 8 lookahead,
  feed every `new_*` state back) transferred almost verbatim, and a Node run of
  the same loop proved the ONNX I/O before any UI existed.
- `onnxruntime-web` was already in the tree at the pinned version, so the
  feature added no new engine; the existing R2 `ort/` binary and CSP entry
  covered it.
- A Node-level G2P test and a fake download gate in the fast suite kept the
  expensive parts (weights, WASM, audio) in the full suite.

Slowed us:
- The `.gz` dictionary was served with `Content-Encoding: gzip`, so the browser
  decoded it and `DecompressionStream` failed on already-decoded bytes. Magic
  bytes (`1f 8b`) now decide whether to decompress. The failure surfaced as a
  bare `TypeError: Failed to fetch`, which is why the worker now names the file
  that failed.
- `page.route` does not intercept a module worker's fetch; `context.route`
  does. The fast test was silently downloading the engine until that changed.
- The first browser run reported "1× realtime" because the timer included
  loading. Loading and inference are now separate clocks, and only the latter
  feeds the realtime factor.

Try next:
- Add a voice picker only if asked; the model ships eight voices and we ship
  one. Do not score voice quality until there is a local, reproducible way to
  measure it.

## 2026-12-23 · engine cost in the job banner

Shipped:
- The `/pdf?job=` banner now prints the task's `engineNote` under the first
  step for the four `engine: 'reader'` tasks, so the one-time 15 MB wire / 30 MB
  disk cost is visible before the consent gate; the code-only tasks show no
  cost line.
- Five fast checks: both numbers are present, the note equals the task page's
  copy, the banner loads no engine, and a redact job has no cost line.

Worked:
- Reusing `task.engineNote` instead of writing new copy kept three surfaces (task
  page, chat drawer guide, tool banner) from drifting apart; the test compares
  against `TASKS` rather than a literal string.
- Rendering the same note the gate already implies cost nothing in honesty: no
  new number had to be measured or approximated.

Slowed us:
- The banner was a `<p>`; two paragraphs cannot nest. Turning it into a
  `div.pdf-job` with `p + p` styling is a small structural change that the
  existing text and link checks still cover, which is why they were left alone.

## 2026-12-23 · offline shell covered the workers

Shipped:
- `postbuild` now precaches every worker chunk (`worker-*`, `pdf-worker-*`,
  `tts-worker-*`), not just the chat model worker; the shell is five entries,
  0.96 MB, and the two newly listed workers cost 144,684 bytes.
- A check registers the service worker, waits for control, finds the speech
  chunk in `caches`, then fetches it with `context.setOffline(true)` and asserts
  the console stays clean.

Worked:
- The failing case was a regex, not a design: the note in the build script said
  "the model worker is dynamically imported", and the pattern encoded that one
  worker instead of the rule ("workers are created from a URL, so none is in the
  HTML"). Naming the rule in the comment is what made the other two visible.
- Measuring the shell after a plain live visit (963,419 bytes across five
  entries) is a real number for the STATE line, not a byte count inferred from
  the build log.

Slowed us:
- The cache name is load-bearing: `activate` deletes every other cache, and the
  model weights live under this one, so a shell change cannot be "fixed" by a
  version bump. That assumption had to be written into `DECISIONS.md` before the
  next run tries it.
- The first live `curl /sw.js` still returned the previous build's asset list
  while the browser fetch saw the new one; edge propagation for `sw.js` is a
  window, not a bug. Re-check with a cache-busting query before doubting the
  deploy.

Try next:
- Bound what the cache keeps: each deploy leaves the previous `index-*`,
  `*-worker-*` files behind, ~0.7 MB per release. Prune only the superseded
  variants of files the shell lists, never the lazily imported chunks or the
  weights.
