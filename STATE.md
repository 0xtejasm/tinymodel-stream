# STATE

Where the project actually is. Read this first; reconcile it with `git log` and
the live site before believing it.

_Last updated: 2026-12-22._

## One-page restructure (2026-12-22, owner-directed)

Three top-level surfaces became one. `/playground`, `/pdf`, `/tasks` and
`/tasks/*` answer a Worker 301 to `/` (query preserved), and the chat at `/` is
the product. The composer's paperclip and drag-and-drop open a right-side drawer
with the existing PDF workbench; the twelve task guides render inside it as
collapsed `<details>`, so the guidance survives without twelve URLs. The job
banner and the `?job=` CTA are deleted with the routes.

What moved:

- The model catalog, why and limits are now sections of `/about` (`#models`,
  `#why`, `#limits`). The topbar says Models → `/about#models`, and the sidebar
  footer carries PDF tools, About & models, Privacy, Terms and Shortcuts.
- `PAGE_META` has `home` instead of `playground`/`pdf`; the home title is
  "tinymodel.stream · chat with a tiny model, on your device".
- The prerenderer writes `/` (the chat shell), `/about`, `/cookbook`,
  `/changelog`, `/privacy`, `/terms`, eight model pages and a 404. The sitemap
  is 14 URLs: six static routes plus eight model pages.
- `vite.config.ts` mirrors the 301s in preview, so the tests see production's
  contract rather than a missing file. The Worker redirect runs before the
  static binding (`run_worker_first` now lists the legacy paths).
- The manifest starts at `/`, and the old footer/shortcut references point at
  the chat or the rail.

Verification: `npm run verify` 269/269 fast checks plus axe clean on 8 routes ×
2 themes and the shortcut map; `npm run verify:full` 15/15 full checks (model
load, Stop, reload, follow-up, run inspector, OCRia through the drawer);
Firefox 12/12 and WebKit 12/12. Deployed as
`3f66ed71-412a-4b13-ba2c-df47f521015c`; the live suite passed 271/271 and the
live no-upload proof passed with 0 document and 0 analytics requests.

## Live

- Site: https://tinymodel.stream (Cloudflare Worker with static assets)
- Deploy: `npm run deploy` — build, upload `dist/assets` to R2, then
  `npx wrangler deploy` (Worker + `dist/` assets, `wrangler.jsonc`)
- Last verified live version: `3f66ed71-412a-4b13-ba2c-df47f521015c`
  (fast suite: 271/271 against https://tinymodel.stream, including the Worker's
  301 for `/playground`, `/pdf`, `/tasks` and `/tasks/*`, raw-response checks,
  the real 404, the 14-URL sitemap, the PDF drawer and its 12 guides, the
  flatten and clean-info exports, the named-asset check, the one-reload deploy
  recovery with no loop and a cleared marker, the model-worker identity check, a
  real `/favicon.ico`, and the CSP header/meta that lets the ORT module load;
  plus a 30-check fake-env suite for the edge asset router inside
  `npm run verify`). Live no-upload proof: 3 pages, 2,593-byte export, 0
  document requests, 0 analytics requests.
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
  (`tests/edge-worker.mjs`, 28 checks) proves each branch without a deploy.

## Owner-directed UI pass (2026-12-21)

The owner asked for the playground to feel like the chat product people already
use, and for the content to stop being boxed into a narrow column. Shipped in
`2fb90da2`; the shape survived the 2026-12-22 merge onto `/`:

- The chat is a full-width two-pane app: a quiet 15.5rem history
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

## Previous increment (2026-12-22 pulse)

Superseded by the one-page restructure: the `/pdf?job=` banner and the route it
lived on are gone. Kept as the record of the last pulse before the owner changed
the shape.

On `/pdf?job=<slug>`, the job banner now steps aside as soon as a document is
open: the first-step line was useful before choosing a file and became stale
narration afterwards. The fast suite opens the real `text.pdf` fixture from
`/pdf?job=redact-pdf` and asserts `.pdf-job` is gone once the file summary
appears; the banner text and link are still checked before that. Live
`6d1f0dc5`; fast suite 515 local / 519 live; axe 0 on 24 routes × 2 themes.
`verify:full`, Firefox and WebKit were not re-run because the change is one
conditional render around existing copy, not a model or PDF code path.

The one-page restructure then removed the banner and the `/pdf` route entirely;
`src/pdf.tsx` no longer reads `?job=`.

## Green

- `npm run verify` — asset-archive and asset-upload self-tests, the 30-check
  edge-worker routing suite, build, the fast browser suite (269 local; the live
  count is recorded under Live above) + axe on 8 routes × 2 themes and the
  shortcut map × 2 themes (0 violations). Passed 2026-12-22 on the one-page
  build.
- `npm run verify:full` — 269 fast + 15 full checks (real model load, Stop,
  reload, follow-up, run inspector stages, OCRia on a scan opened from the PDF
  drawer) + axe 0. Passed 2026-12-22.
- `npm run verify:firefox` — 12/12 in real Firefox: `/`, `/about`, `/cookbook`
  and a model page answer 200 with no console errors, `?` opens and Escape
  closes the shortcut map, and `/` and `/about` do not overflow at 360px.
  Passed 2026-12-22.
- `npm run verify:webkit` — 12/12 in real WebKit 27.2 (Safari's engine), the same
  checks against the same four routes. WebKit was installed on this host with
  `npx playwright-core install --with-deps webkit`; that command installs system
  packages, so it is a host change, not a repo change. Passed 2026-12-22.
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
- **Conversation surface** — `/` is the chat: a 15.5rem history column on wide
  screens, the reading/composer pane filling the rest, and a Local sheet for the
  model card. The consent bar's measured height shrinks the conversation so it
  never covers the composer. `verify:full` passed with it (model load, Stop,
  reload, follow-up, OCRia through the drawer).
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
- **On-device history rail** — `/` lists saved chats grouped Today /
  7 days / Older, with rename, delete and New chat. It is a column on wide
  screens and a drawer under 900px. A chat is written only when an answer
  finishes, only if local history is on; delete removes the index record and its
  message body, and turning local history off erases both. The browser suite
  proves two chats survive reload, rename persists, and delete leaves no body.
- **No analytics beacon** — Cloudflare Web Analytics was being injected into
  browser HTML at the edge even though the app has no snippet. HTML responses
  now send `Cache-Control: no-transform`, which stops the injection, plus a
  targeted CSP as a second lock. A browser load of `/`, `/about`, `/cookbook",
  a model page and the PDF drawer makes zero requests to `cloudflareinsights.com`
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

- **The sitemap is compared to the generated route set** — checks build the
  expected URLs from `PAGE_META` (home is `/`) and every model id, then compare
  them to the parsed `<loc>` entries. They fail on a duplicate, a missing route
  or an unknown URL; the count is 14 after the restructure, and a count alone
  could not catch a duplicate hiding a missing page.

- **The launch drafts and a runnable no-upload proof exist** — `LAUNCH.md`
  carries exact text for Show HN, r/privacy and r/pdf, each naming a real limit,
  plus a 30-second clip script and a “do not claim” list. `scripts/proof-no-upload.mjs`
  (`npm run proof`) opens the live chat, opens the PDF drawer, selects a fixture,
  exports it, and records any request carrying the name or a `%PDF` body, any
  POST/PUT to the site's origin after the file is chosen, and any analytics
  beacon. The script proves the requests the browser made, not a negative about
  the browser.

- **The two CSP copies cannot drift locally** — `tests/fast.mjs` reads
  `index.html` and `public/_headers`, extracts both `script-src` directives,
  and fails if they differ, if either omits `https://assets.tinymodel.stream`,
  or if either names the analytics origin. `vite preview` never applies
  `_headers`, so before this check a meta-only edit could pass locally and
  break the deployed model import; the live suite caught it only after deploy.

- **The clean-metadata fact lives in the export panel** — every export is a new
  file with no Title, Author, Subject, Keywords, Producer, Creator or dates, and
  attachments and annotations on copied pages may still come along. A fast
  check reads the panel. With the task pages gone there is no no-JS copy of the
  fact; the guides in the drawer carry it for anyone who opens the app.

- **Both PDF caps are stated before a file is chosen** — the drawer enforces
  60 MB and 400 pages, and the drop note says “up to 60 MB, 400 pages”. A fast
  check reads it before any file is selected, from the chat or the rail.

- **No task guide is a link-graph orphan** — the twelve related lists still have
  three static checks in `tests/fast.mjs`: every slug resolves, no guide links
  to itself, and every guide is named by at least one other. The checks read
  `src/tasks.ts` directly, so the data stays consistent even though the guides
  now render in the drawer.

- **The export panel says what the new file does not carry** — under Export in
  the drawer, every export is a new file with no document information (no
  Title, Author, Subject, Keywords, Producer, Creator or dates), and
  attachments and annotations on copied pages may still come along. A
  fast-suite check reads the panel and asserts the field list, so the promise
  cannot drift from the clean-info export without failing.

- **Terms page, with the liability stated plainly** — `/terms` is prerendered,
  in the sitemap, in the footer and linked from `/privacy`. It says the tools
  run in the tab, the chat model cannot execute commands on the device,
  model runs can overheat or crash a browser, data cost is the visitor's, and
  hardware damage, lost data and an incomplete redaction are named risks. It
  keeps mandatory consumer rights and says the page is not legal advice. Four
  raw-response checks assert those sentences and the footer link.

- **Twelve local PDF guides, now in the drawer** — before 2026-12-22 these were
  `/tasks` plus one page per job: redact a page, redact for a filing, flatten,
  remove document metadata, OCR a scan, OCR an invoice, extract text, extract
  pages, remove pages, rotate and reorder, split pages, read offline. Each named
  its engine cost (or said none was needed), stated what it cannot do, and
  linked to the real tool. The one-page restructure moved the same twelve
  definitions into the PDF drawer as collapsed guides; `src/tasks.ts` still
  holds them, and the fast suite checks every slug relation. The routes 301 to
  `/` and are no longer in the sitemap.
- **Crawlable model routes** — `scripts/prerender.mjs` writes a real response
  for all eight model pages, plus `/` and the five secondary docs routes. The
  raw HTML carries the route's title, description, canonical,
  `SoftwareApplication` JSON-LD and body copy; JavaScript re-renders the same
  content over it. The sitemap is generated from the same data (14 URLs) at
  build time, so it cannot drift from the catalog. `vite preview` maps clean
  URLs to the same `.html` files Cloudflare Assets serves.
- **Every live route has its own HTML, and unknowns are real 404s** —
  `scripts/prerender.mjs` writes `/`, `/about`, `/cookbook`, `/changelog`,
  `/privacy`, `/terms`, the eight model pages and `404.html`. Page metadata
  lives in `src/page-meta.ts`, and the privacy table and cookbook recipes live
  in shared data modules, so the raw response and the app render from one
  source. `wrangler.jsonc` uses `not_found_handling: "404-page"`: an unknown
  path returns HTTP 404 with a noindex page and no canonical. The legacy
  `/playground`, `/pdf` and `/tasks/*` paths are the exception: the Worker
  answers 301 before the static binding. Verified live and each HTML response
  still sends `no-transform`.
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
  R2 through `src/edge-worker.ts` (`run_worker_first: ["/assets/*"]`); each build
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
2. **Keep the task guidance crawlable** — twelve guides now live only in the
   drawer, so the old task pages' search intent lands on the chat. Decide with
   the owner whether `/about` gets a PDF-tasks section or a prerendered text
   page, and point the 301s at a useful anchor.
3. **Check the restructure in Search Console** once connected: confirm the 301s
   consolidate the old task-page signals and read any query still landing on
   `/tasks/*` rather than guessing.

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
