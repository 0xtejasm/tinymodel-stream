# DECISIONS

The "no" log. Each entry says what we chose, when, and what would reopen it, so a
future run does not relitigate the same question from scratch.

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
