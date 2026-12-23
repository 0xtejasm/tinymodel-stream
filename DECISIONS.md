# DECISIONS

The "no" log. Each entry says what we chose, when, and what would reopen it, so a
future run does not relitigate the same question from scratch.

## 2026-12-23 — Read aloud uses CMUdict and the installed ORT, not espeak-ng

The Chotu-TTS weights want espeak-ng-style IPA. Bundling espeak-ng would put a
GPLv3 engine inside an MIT site, so the read-aloud path uses the CMU Pronouncing
Dictionary (BSD-2-Clause) plus a small ARPAbet→IPA map and letter-to-sound
fallback. Unknown words are approximations, and the UI does not pretend
otherwise. The model runs on `onnxruntime-web`, which was already installed at
the exact version `@huggingface/transformers` pins; importing it directly only
promotes that transitive package to a declared dependency at the same version,
so no new package or version is fetched.

_Reopen if_ a permissively licensed G2P with better out-of-vocabulary coverage
appears, or the model ships its own tokenizer. Reopen the dependency question
only if the pinned version has to move.

## 2026-12-23 — The offline shell precaches every worker chunk; the cache name stays `v6`

Workers are created from a URL, so the model, PDF page and speech workers never
appear in `index.html`; `scripts/postbuild.mjs` now lists all three in
`BUILD_ASSETS`. That costs every visitor about 145 KB at install (0.55 MB model
worker + 0.02 MB PDF worker + 0.13 MB speech worker; the shell totalled 0.96 MB
when measured live), and it is treated as app code, not as part of a model or
speech consent — the same convention the model worker has always had.

The cache name is **not** bumped to `v7`. `activate` deletes every cache whose
name differs, and model weights and the ORT runtime are cached under the same
name, so a version bump would throw away tens or hundreds of MB that the visitor
already paid for. A shell change is picked up by the new `sw.js` bytes
(`updateViaCache: 'none'`), not by renaming the cache.

_Reopen if_ a shell change needs to invalidate an incompatible cached asset, or
if install cost becomes a measured problem on slow connections; the fix then is
a targeted delete, not a rename.

## 2026-12-13 — No analytics beacons

A `fetch()` on export would make the funnel measurable and put a row in the
Network tab during a redaction. That row is the entire proof we sell. We count
edge requests (engine downloads, visits) and Search Console aggregates instead.
_Reopen only if_ a privacy-preserving server-side count appears that requires no
page request at all.

## 2026-12-13 — No pricing, accounts, or credits yet

Monetisation is premature with no audience, and metering local compute is
unenforceable: the wasm and weights are already in the user's browser. Sell
workflow, assurance, and embedding later — never units of local inference.
_Reopen when_ 50k monthly organic visits, 20% returning users, 500 subscribers,
or inbound "can we pay" appears (any two).

## 2026-12-13 — No uploads, ever

No batch upload, no "we keep it 24 hours" fallback, no server-side OCR for large
files. Any upload collapses the positioning into a worse iLovePDF.
_Reopen never._ This is a product boundary, not a cost decision.

## 2026-12-13 — Static, SolidJS, no server runtime

Every surface is Solid rendered into a static shell; `main.ts` orchestrates.
No Next.js rewrite: it would force a Solid→React port for client-only workers and
add runtime weight with no gain. Per-route SEO is solved with prerendering, not a
server.
_Reopen if_ a feature genuinely needs server-side state that cannot be a Worker
endpoint (payments/licences are the only candidates, and they are excluded for
now).

## 2026-12-13 — Redaction must remove text, not cover it

Marked pages are rasterised at 2× (~180 dpi) and the boxes are painted into the
pixels. The export is an image page with no text operators. The UI says so.
_Reopen never._ A covered-text PDF is a liability, not a feature.

## 2026-12-13 — Editing is page-level, not text editing

Reorder, rotate, delete, extract, redact. No text-layer surgery. It is honest,
testable, and uses pdf-lib without a server.
_Reopen if_ users repeatedly ask for text edits and a local library can do it
without weakening the export guarantee.

## 2026-12-13 — Stop kills the worker on CPU

The decoder is a microtask chain that starves the worker's message queue, so a
`stop` message arrives only after generation ends. CPU stop terminates the worker;
the partial answer is kept and the cached model reloads in a fresh worker.
WebGPU posts `stop` with a 1.5 s watchdog.
_Reopen if_ transformers.js adds a synchronous abort hook.

## 2026-12-13 — Tests assert outcomes, not controls

Our Stop test passed while Stop was broken because it checked the button label,
not that generation ended. Suites assert the observable outcome (stream ended,
partial kept, worker ready) and the exported PDF's bytes.
_Reopen never._

## 2026-12-13 — Reference scores are labelled, local runs override

`REFERENCE_SCORES` ship as "reference" with device and date. A local benchmark
replaces them and is labelled "yours". Never mix the two in one ranking without
saying which is which.
_Reopen never._

## 2026-12-13 — OCRia-nano for local OCR

`@llamaindex/liteparse-wasm` in a dedicated worker for text; OCRia-nano weights
fetched only after a separate 7 MB consent. Modified Open RAIL-M: free under $2M
revenue/funding, no competing OCR product. Licence and SHA-256 check shown before
download.
_Reopen if_ the licence changes or a smaller Latin OCR model with a clearer licence
matches its accuracy.

## 2026-12-13 — The Android app gets a catalog, not a mirror

`/android/models.json` lets the Aether Android app update its model list without
an APK release. It carries metadata and publisher URLs; the phone downloads from
Hugging Face, never through this site. Mirroring gigabytes would cost egress,
make us a distributor of weights we do not audit, and break the static,
no-backend promise.
_Reopen only if_ a model is unavailable from its publisher and the licence
explicitly permits redistribution — and then from R2, never a Worker.

## 2026-12-13 — Compression belongs to the CDN, not to a zip layer

Cloudflare already negotiates zstd/Brotli for text, wasm, and JSON. Measured
2026-12-13: the 23.16 MB PDF parser arrives as 7.70 MB (zstd) or 7.74 MB
(Brotli) and occupies 23.16 MB in Cache Storage; the 26.86 MB ORT runtime
arrives as 5.75 MB (zstd). The UI now states both the wire and the disk size.

The LiteRT-ML model bundles are a flatbuffer of already-quantized tensors and
Hugging Face serves them with no `Content-Encoding`: best-case Brotli-11 on a
4 MB sample saves ~13%, at full CPU cost. Wrapping a 2.6 GB file in a zip would
also break HTTP Range resume and add a repacking step on the phone, so we do
not. The Android app streams the raw `.litertlm` directly.
_Reopen only if_ a publisher ships a `.zst` artifact with a published checksum,
or a model format adds real internal compression.

## 2026-12-14 — Public downloads only; no Hugging Face token in a client

Hugging Face serves public, ungated repositories anonymously — the Android
catalog entries and the browser weights all fetch without an account. Gated
repositories return `401 GatedRepo`. A token embedded in a web app or an APK is
extractable, so the catalog may only list ungated repositories and no build
carries a credential.
_Reopen only if_ an ungated mirror of the same weights appears under a licence
that permits it.

## 2026-12-14 — Multiple verified sources, one digest

Open-weight distribution has a single-point-of-failure problem: the catalog
lives on one hub, and policy or rate limits at that hub would strand every
install. The Android manifest now carries a commit-pinned publisher URL, up to
three byte-identical mirrors, and a whole-file SHA-256; the app tries each and
accepts only a matching file.

The digest is what makes a mirror safe. Without it, a mirror is just an
untrusted copy of a model. `hf-mirror.com` (community) and `modelscope.cn`
(Alibaba) were verified against the publisher on 2026-12-14 for both catalog
entries. We still do not re-host weights ourselves.
_Reopen only if_ a mirror cannot be kept byte-identical, or a host starts
requiring accounts for public files.

## 2026-12-14 — User picks the host, Automatic is the default

A single default host is convenient but becomes a hard dependency. The catalog
already carries mirrors, so the app exposes them: Model Vault has a **Download
from** choice defaulting to Automatic, which tries the publisher (Hugging Face)
and then the verified mirrors.

Two constraints keep the choice honest. A named host is strict — the app never
falls through to another host after the user picked one, and says when a model is
missing there. And the digest is unchanged by the choice: every host is accepted
only if the whole-file SHA-256 matches. Host preference is about reachability,
not about trusting one host more.

Hugging Face stays the default because it carries the widest range of public,
ungated models; the mirrors are resilience, not replacements. Adding a host means
adding it to the site build allowlist and the app allowlist together, with a
verified digest.
_Reopen only if_ a chosen host starts requiring an account for public files, or
if a model is only published somewhere outside the allowlist.

## 2026-12-14 — One filter vocabulary, two surfaces

The site's Models section and the Android Model Vault now share the same filter
keys and labels: text, size band (≤500 MB, ≤1 GB, ≤3 GB, 3 GB+), license family
(Apache, MIT, Gemma, Other), kind (Text, Vision, Audio, Code), and "on this
device". The Android catalog gained a `license` field so the license filter can
mean the same thing on both.

A chip with zero matches stays visible but disabled. Hiding it would imply the
catalog has no gap; showing it says "we do not have a vision model yet" without
a sentence. The filters are view state only — nothing is stored remotely.
_Reopen only if_ the vocabularies need to diverge because one surface gains data
the other cannot express.

## 2026-12-14 — Trending is a curation input, not a feed

Hugging Face's public trending API is used by `npm run trending` to write
`TRENDING.md`: ungated repos, known licenses, and a real artifact. Gating is
re-checked on the detail endpoint, because the list endpoint omits `gated` for
some repos (MedGemma reports `auto` only when fetched directly). That file is a
worksheet for deciding what to benchmark next. It is never rendered on the site
or shipped in the app.

A live trending feed would mean a third-party request on every visit, which
leaks visitor IPs and conflicts with the no-beacon rule. A build-time shelf would
put unmeasured models next to measured ones and blur the site's only claim. So
trending stays outside the product, and every listed model is still one we ran.
_Reopen only if_ the site starts publishing a clearly separate "unmeasured
catalogue", which would need its own honesty rules.

## 2026-12-14 — Chats are local history, stored as two keys

The Playground keeps finished conversations on the device. They are part of the
same optional "local history" consent as notes and ratings: off until chosen, and
switched off means deleted. A conversation is written only when an answer is
finished, never token by token.

Storage is deliberately split: a small record in `tinymodel.conversations` (id,
title, model, timestamps) and the message body in
`tinymodel.conversation.<id>`. Deleting a chat removes both, so a title can never
outlive its transcript; turning local history off purges the index and every
body. Ids, titles and messages are generated on the device. There is no sync, no
account, and no server copy.

The rail shows the model each chat used as a subtitle. Opening a chat restores
the transcript but does not start a download or switch weights; the person still
presses download for the model they want to continue with. The list is capped at
40 chats and 40 messages per chat, with the oldest pruned first, so a long-lived
profile cannot quietly fill the origin's storage.
_Reopen only if_ chats need to survive across devices, which would require an
account and is excluded.

## 2026-12-14 — X is read by a person, not fetched by the build

The trending report has a "Seen on X" column and a manual signals section. The
entries live in `scripts/signals.json` and are written by hand from public
posts: repo, handle, status URL, date, and why it was noted. The script validates
the shape (x.com/twitter.com status link, ISO date, handle) and refuses to run on
a malformed entry.

This is how X is actually readable here: a one-off `webfetch` of a public
profile returns the logged-out page, and search results surface individual
posts with URLs and dates. That is fine for a person checking a lead. It is not
a feed: there is no session, results vary, and automating it would mean either
X's pay-per-request API (trends are $0.010 per request, with a bearer token) or
scraping, which X is actively litigating against Nitter. So the build never
calls X, and the report says so.

The signal is a pointer, not a rank. It cannot promote a model into the catalog;
eligibility and measurement still decide that.
_Reopen only if_ X offers an anonymous, stable trends endpoint, or a paid token
is approved for curation.

## 2026-12-15 — task pages route to shipped work, not future promises

The five search-intent pages are redact, OCR, extract text, split pages and read
offline. Every one maps to a capability the PDF studio already ships, so a
visitor who arrives from a search result can do the job in the next click. No
page advertises an unbuilt pipeline or a model score that has not been measured.

Each page states the engine cost before it is paid (about 15 MB over the
network, 30 MB on disk, or "no engine needed" for page edits), carries a
"What it does not do" section, and uses FAQ content that matches the page. The
pages are static routes with one canonical URL each and no model or engine
request on load; the suite proves that last part by watching the network.

The task page is a router, not a second product. It links to `/pdf` rather than
embedding a duplicate studio, so there is one redaction path, one OCR path and
one place to fix a bug. Related-task links and the cookbook cross-link keep the
five pages from becoming orphans.

Per-route HTML is still the SPA shell; title, description and FAQ JSON-LD are set
after JavaScript runs. That is honest but not ideal for crawlers, so prerendering
these routes stays on the backlog. The sitemap is updated now because the URLs
are real and stable.
_Reopen only if_ a task needs a different tool than the PDF studio, or if the
pages start promising work the studio cannot do.

## 2026-12-15 — no-transform stops an injected analytics beacon

Reading the edge aggregates uncovered a promise break: Cloudflare Web Analytics
was injecting `static.cloudflareinsights.com/beacon.min.js` into browser HTML,
even though the app has no analytics snippet. The aggregate showed 613 requests
to `/cdn-cgi/rum` in seven days, and a browser load of the live site confirmed
the beacon. The app's own source had no reference to it; this was an
account-level Cloudflare setting.

The zone token available here can read aggregate request data but cannot change
Web Analytics settings (the RUM API returns 403), so the fix is at the origin:
HTML responses send `Cache-Control: no-transform`, which stops Cloudflare's HTML
rewrite before it happens. A targeted CSP (`script-src 'self' 'unsafe-inline'
'wasm-unsafe-eval'; worker-src 'self' blob:`) is a second lock if the injection
ever returns. Browser loads of `/`, `/playground`, `/pdf`, a model page and a
task page now make zero requests to `cloudflareinsights.com` or `/cdn-cgi/rum`,
and the fast suite fails if either appears.

`no-transform` also disables compression, so `_headers` detaches it for
`/assets/*`, `/fonts/*`, `/android/*`, `/changelog.json` and `/sw.js`. A new
compressible asset directory must be added to that list. The cleaner fix is to
turn the Web Analytics site off in the Cloudflare dashboard; until then this is
the enforced state.
_Reopen only if_ the account-level Web Analytics toggle is disabled and the
headers can be simplified, or if a full CSP is designed and `verify:full` passes.

## 2026-12-15 — the run inspector shows only measured stages

Every finished answer on `/playground` now carries a tok/s chip. Expanding it
lists the stages the worker actually ran: "Read prompt" (start to first token)
and "Write reply" (first token to last). The chat pipeline does not chunk or
merge, so those rows are absent even though the backlog named them as examples.
Showing a stage the worker never ran would make the inspector decoration, and
the product's whole claim is that its numbers are real.

Runs are held in memory for the tab. A restored conversation shows its text but
no run chip, because this tab did not measure that answer and inventing numbers
for it would be worse than showing none. The full suite asserts that an
unmeasured stage cannot appear.

_Reopen only if_ a document pipeline (parse → chunk → generate → merge) ships and
needs the same inspector; that path would report its own real stages.

## 2026-12-15 — the shortcut map is a promise, not decoration

The `?` map lists only bindings that exist: `?`, `Esc`, `⌘/Ctrl K`, `/`,
`Enter`, and `Shift+Enter`. If a binding is added or removed, the map changes in
the same commit. A help screen that lists dead keys is a lie about the product,
which is the same rule the run inspector follows.

`Shift+/` is accepted alongside `?` because a browser or keyboard layout may
report the physical slash with shift rather than the question-mark character.
On `/`, `Shift+/` opens the map and the plain `/` composer shortcut ignores
shift so the two never fire together.

The drawer closes on a leftward drag but does not open on an edge swipe: the
latter competes with text selection and browser back gestures, and the History
button already opens it. A vertical drag is treated as a scroll, not a swipe.

## 2026-12-16 — the CSP names our own R2 origin, and only that one

The first anti-beacon CSP said `script-src 'self'`. That blocked the model
worker's dynamic import of ONNX Runtime from `assets.tinymodel.stream`, so the
playground failed on a real phone with "no available backend found … Failed to
fetch dynamically imported module". The fix names `https://assets.tinymodel.stream`
in `script-src`; the beacon origin (`static.cloudflareinsights.com`) stays out.

This is a narrow exception, not a general loosening: the R2 bucket serves only
the ORT runtime and the PDF parser we built, and the fast suite asserts the
beacon origin is absent from both the meta policy and the header. Do not replace
this with `default-src 'self'`; model weights come from `huggingface.co` and its
CDN, and the build intentionally leaves `connect-src` unset so those fetches
work.

The policy is duplicated in `index.html` and `public/_headers`. `vite preview`
does not serve `_headers`, so only the live fast suite proves the header; both
places must change together.
_Reopen only if_ the runtime moves onto the main origin, or a full CSP is
designed and `verify:full` plus a real-device model load pass.

## 2026-12-17 — the invoice page is not an invoice parser

`/tasks/ocr-invoice-offline` targets a real query but promises only what ships:
text read from the page, copyable and downloadable as Markdown or plain text. It
does not claim line-item extraction, a CSV, an accounting entry or field
detection, because none of those exist and a table built from noisy OCR would
look authoritative while being wrong about money.

The page also says the text view covers the first 100 pages and the OCR model
reads Latin script only, because both are true limits of the shipped worker. If
a table extractor is ever built, it needs its own verification against a fixture
before the page may mention it. _Reopen only if_ that extractor ships with a
test that compares extracted rows to a known invoice, and the page can name the
error rate honestly.

## 2026-12-17 — flatten is opt-in and never the default

"Flatten every page" is a checkbox, off on every document, reset when the
document closes. A default-on flatten would quietly destroy the text layer of
every export, including files the visitor needed to stay searchable; the
privacy benefit only exists for pages that actually carry something to hide, and
that judgement belongs to the person holding the file.

The checkbox says the file gets much larger, because every page becomes a PNG.
It is not a substitute for redaction: a flattened page still shows whatever was
on it, so covered text still needs a box. Do not fold the two controls together
or make flatten imply redaction.
_Reopen only if_ the export flow is redesigned so a visitor chooses an explicit
output profile before editing, with the text-layer trade-off stated up front.

## 2026-12-17 — the suite records same-origin failures, not every 404

The fast suite now appends `response <status>: <url>` for same-origin responses
at or above 400. Cross-origin responses are deliberately excluded: model weights
and the OCR runtime come from `huggingface.co`, `hf-mirror.com`, `modelscope.cn`
and `assets.tinymodel.stream`, and a legitimate cross-origin 404 should fail the
specific test that needed the file, not every route on the page.

The check is a diagnostic, not a policy: it names the asset that broke so the
next deploy-window failure can be fixed instead of re-guessed. Keep it
same-origin unless the site starts depending on a cross-origin asset for
rendering.
_Reopen only if_ a first-party feature renders from a cross-origin URL that the
suite must police route by route.

## 2026-12-18 — the favicon is a PNG inside an ICO

Browsers and crawlers request `/favicon.ico` even when the document declares an
SVG icon, so the site answered 404 on every one of those requests. Fixing it
meant either a new image-conversion dependency, committing a second bitmap, or
wrapping the existing 192px PNG in an ICO container. The container is 22 bytes
of header before the same PNG bytes, and every browser we support reads it since
Windows Vista.

The generator is `scripts/favicon.mjs`, run by `npm run favicon`; it refuses a
source larger than 255px because the ICO directory entry cannot describe it. Do
not add a converter or a second source image for this.
_Reopen only if_ a browser we actually test rejects the PNG payload, or the icon
needs multiple sizes.

## 2026-12-18 — a missing hashed asset gets one reload, not a cache trick

The deploy window produced a named failure: the new HTML referenced
`/assets/index-BeYBlevG.js` and an edge answered 404, so the document had
switched before its bundle was readable there. Caching rules cannot make two
independent responses atomic, and stable bundle filenames would give up
cache-busting. The page therefore listens for a failed `/assets/` script,
stylesheet or Vite preload and reloads once with `?asset-retry=1`; the guard is
the query parameter itself, so a permanently missing bundle shows a broken page
instead of a reload loop.

The listener is inline because it must exist before the module script and must
not be another asset that can miss. The CSP already allows inline script for the
theme bootstrap. The test suite still records the original 404 as a failure, so
this recovery never hides a broken build from us.
_Reopen only if_ Cloudflare provides atomic HTML/asset activation, or if the
parameter starts leaking into shared links (then strip it after mount).

## 2026-12-18 — deploy skew: reload before mount, retain old assets for 30 days

Cloudflare's "Version skew and static assets" page documents the failure as
normal: a deployment takes time to reach every location, and a document and its
assets can use different versions during that window. Version affinity does not
help here (it only keeps requests on one version during a traffic split, not
while a deployment propagates), and there is no switch that makes HTML and
assets atomic. Two mitigations are ours to make:

1. The inline recovery listener reloads only while the app has not mounted
   (`data-app-ready` is set at the end of `main.ts`). After mount, a failed lazy
   chunk is shown, not reloaded, so an open PDF or an unfinished edit is never
   discarded. The marker is removed once the app runs, and a bundle that stays
   missing is proven to load the document exactly twice, never in a loop.
2. `scripts/retain-assets.mjs` merges archived hashed assets into each build
   before `wrangler deploy`, following the docs' "include assets needed by
   older pages" advice. Files older than 30 days are pruned; a build that is
   still referenced keeps its fresh timestamp and survives. The archive is
   updated only after a successful deploy, and a failed archive is a warning,
   not a failed deploy.

Full elimination would need version-pinned asset URLs outside the Worker version
(for example the existing R2 origin), which would move the bundle off the origin
the local suite verifies and require a new upload path. That stays in `later`
until the retention and reload evidence says it is worth the rewrite.
_Reopen only if_ 30-day retention proves insufficient, or Cloudflare ships
atomic asset activation.

## 2026-12-18 — `/assets/*` is served from R2, so a document never asks for a file its version lacks

Cloudflare's version-skew page is explicit: a deployment reaches locations at
different times, and a document and its assets can be different versions during
that window. Version affinity does not apply. The one complete fix in our
control is to stop tying asset URLs to a Worker version:

- `wrangler.jsonc` sets `main: "src/edge-worker.ts"` and
  `run_worker_first: ["/assets/*"]`. Every other path still comes from the
  static assets binding, so prerendered HTML, `_headers`, the 404 page and
  `not_found_handling` are unchanged.
- `scripts/upload-assets.mjs` uploads the build's `dist/assets` files to
  `tinymodel-assets/build/assets/` before `wrangler deploy`, with a checked MIME
  type, `cache-control: public, max-age=31536000, immutable`, and
  `x-content-type-options: nosniff`. Keys are content-hashed and never deleted,
  so a build's files outlive the version that introduced them.
- If R2 has no key, the Worker calls `env.ASSETS.fetch(request)`, which is the
  previous behaviour. A missing upload is therefore not an outage.
- `scripts/retain-assets.mjs` and the one-reload recovery stay as fallbacks for
  non-`/assets/` paths and for an R2 failure. They are no longer the primary
  answer to skew.

The edge Worker lives in its own file. `src/worker.ts` remains the app's model
worker and must never carry the asset handler; the fast suite asserts each
file's role and that the chunk the page loads is over 100 kB and contains the
runtime, after a first attempt swapped them and shipped a 0-byte worker.

_Reopen only if_ R2 request cost or latency becomes the dominant cost, or
Cloudflare ships atomic asset activation that makes the extra hop unnecessary.

## Terms are a prerendered page, not a modal

The site now has a `/terms` route beside `/privacy`, generated from
`src/terms-data.ts` and prerendered like the other static routes. It is a page
because it has to be linkable and readable without JavaScript, not a dialog that
disappears with the session.

The liability wording is specific to this product: the browser runs the model
and PDF code, so the real risks are device load, battery drain, overheating, a
memory-pressure crash, metered downloads, lost data, and an export that still
contains something the visitor expected removed. Hardware damage is named
explicitly rather than left to a generic "consequential damages" clause. The
page keeps liability that cannot be excluded by law, including mandatory
consumer rights, and says it is not legal advice. Governing law is India, with
local mandatory protections preserved.

_Reopen only if_ the site starts executing model-generated commands on the host
(which the architecture forbids) or a lawyer supplies jurisdiction-specific
wording.

## The export panel names the fields it drops, and the things it does not

The metadata sentence sits where the export happens, not only on a task page:
every export is a new file with no Title, Author, Subject, Keywords, Producer,
Creator or dates. The same paragraph says attachments and annotations on copied
pages may still come along.

That second sentence is the "no": the site does not claim to inventory or strip
everything a PDF can carry. A visitor who needs a guaranteed scrubber is told
to look elsewhere, and the task page repeats the limit. The fast suite reads the
panel so the copy cannot outlive the clean-info export.

_Reopen only if_ the exporter starts removing attachments and annotations too,
in which case the caveat changes with the code and the same check follows.

## The playground uses the familiar chat shape, at full width

The owner's test for the conversation is familiarity: if it reads like the chat
product people already use, they know where the composer, history and model
picker are. So `/playground` is a two-pane app — a quiet history column and a
reading/composer pane that fills the remaining width of `#app`. It is not capped
at a 47rem reading measure: the owner explicitly asked for the space to be used,
and the transcript is text people choose to read, not a blog column.

The first-visit model sheet is a centered dialog with a scrim, because choosing
and downloading a model is the consent step; the scrim correctly blocks the page
until it is dismissed. The consent notice is a slim bottom bar, not a floating
card that looks like a cookie banner. On desktop the sidebar owns History and
New chat, so the top bar keeps only the model pill and session counters; mobile
keeps the explicit controls.

This is a shape decision, not a palette or copy decision: the hand-drawn logo,
the obsidian/red→blue→green ribbon, the local-only promises and every download
rule are unchanged. The owner-directed pass may change layout without going
through the pulse backlog, because the pulse rule against redesign exists to
stop agents from wandering, not to override the owner.

_Reopen only if_ the wider column measurably hurts reading or the owner asks for
a different shape; keep the mobile drawer, the scrim, and the model pill.

## The home page is not the chat; the chat is `/chat`

Owner correction, 2026-12-22, the same day as the merge into one page. The
merge deleted the landing page, its full top-bar navigation, `/pdf` and the
twelve `/tasks/*` pages. That was not the request: the owner asked to remove a
few pages and make the chat one of the remaining ones, not to replace the site
with the chat. Everything removed was restored from `069ca4d` and the chat was
put at `/chat`.

The drawer survived the correction. On `/chat`, the composer's paperclip, the
rail's PDF tools button and a dropped file open the same PDF workbench used by
`/pdf`, with the twelve guides repeated as collapsed `<details>` and each one
linking to its full task page. Repeating the guidance in the drawer is
intentional: a visitor reading next to a document should not lose the
conversation to read the steps, and the standalone pages keep the crawlable
copy.

`/playground` is the only legacy URL that redirects (301 to `/chat`, query
preserved) because shared chat links carried `?model=` and `?prompt=`. `/pdf`
and `/tasks/*` never moved, so they need no redirect.

_Reopen only if_ the owner asks for the chat to be the homepage again, or for
the drawer's guides to be the only copy; the 301 and the standalone pages must
stay either way so old links and search entries keep working.
