# METRICS

Dated snapshots only. No estimates presented as measurements. The primary number
is **cumulative engine downloads** (requests for the 30 MB PDF engine at the
edge). Exports and OCR runs happen on-device and are not observable; if they are
quoted, they are labelled "estimated".

Sources:
- `npm run metrics` → Cloudflare GraphQL edge aggregates. It reads
  `CLOUDFLARE_API_TOKEN` if set, otherwise the OAuth token written by
  `cf auth login`; the token is never printed. The zone endpoint accepts at most
  a 30-day window per query.
- Google Search Console → Performance (impressions, clicks, queries, position).
- `npx wrangler deployments list` for release history.

## 2026-12-13 — baseline (M0)

| Metric | Value | Note |
| --- | --- | --- |
| Engine downloads (cumulative) | not yet read | Analytics not exported yet |
| Organic impressions / clicks | not connected | Search Console not verified |
| Indexed task pages | 0 | No task pages exist yet |
| Live version | `b7c3c8f5-abc6-422f-be47-d2f625158ba1` | fast suite 94/94 against production; axe 0; full suite green locally |
| Ladder position | M0 (instrument) | next gate: 1,000 downloads |

What this entry says: the machine is instrumented and green, but the funnel has
not been measured yet. The next entry must replace "not yet read" with numbers or
say exactly why they are unavailable.

## 2026-12-14 — history rail shipped

| Metric | Value | Note |
| --- | --- | --- |
| Engine downloads (cumulative) | not yet read | Still no Analytics export |
| Live version | `a9ba8e96-4d13-48fe-89e3-638e9441ad27` | fast suite 111/111 local and production; axe 0; `verify:full` not run this week |
| Ladder position | M0 (instrument) | unchanged |

What this entry says: the surface gained local chat history, and the browser
suite grew from 94 to 111 checks. The funnel numbers are still unread; that
remains the first thing the next monthly run must fix or explain.

## 2026-12-15 — five local PDF task pages shipped; first edge numbers read

| Metric | Value | Note |
| --- | --- | --- |
| Engine downloads (cumulative) | 15 | `/assets/liteparse_wasm_bg-*.wasm`, 2026-12-10 → 15, 147.8 MB edge egress |
| Home requests (7 days) | 1,047 | Includes reloads and bots; not a people count |
| `/pdf` requests (7 days) | 66 | The document tool's upper-bound traffic |
| `/playground` requests (7 days) | 252 | The model surface |
| Search Console | not connected | Impressions/clicks/queries unavailable |
| Task pages shipped | 5 | `/tasks` + redact, OCR, extract text, split, offline |
| Fast suite | 178/178 | local and production; axe 0 on 15 routes × 2 themes |
| Full suite | 12/12 | real model load, Stop, reload, follow-up, OCRia; axe 0 |
| Live version | `e2283e58-a016-47d4-8831-72bfde96c1b6` | deployed 2026-12-15 |
| Ladder position | M0 (instrument) | 15 / 1,000 downloads to the next gate |

What this entry says: the growth surface now exists, and the first real funnel
number is 15 engine downloads since launch. Five search-intent pages point at
tools that already ship. The gap to 1,000 is a traffic problem, not a tool
problem; task pages and the Android catalog are the paths being tested. The
Cloudflare injection issue found while reading these aggregates is fixed in the
same release (HTML is `no-transform` + CSP; zero beacon requests verified).

## 2026-12-15 — run inspector shipped

| Metric | Value | Note |
| --- | --- | --- |
| Engine downloads (cumulative) | 15 | unchanged since the morning read; no new edge export this pulse |
| Full suite | 15/15 | adds three run-inspector checks: chip shows tok/s, stages are real, artifact named |
| Fast suite | 178/178 | local and production; axe 0 on 15 routes × 2 themes |
| Live version | `a6444171-67b8-4a09-b196-b034c4bba8f4` | deployed 2026-12-15 |
| Ladder position | M0 (instrument) | 15 / 1,000 downloads to the next gate |

What this entry says: the chat surface now shows the measured stages behind an
answer instead of a bare token count. Only stages that ran are listed, so the
number a person sees is one the worker actually produced. It does not move the
download count; it makes the product honest about what it did.

## 2026-12-15 — mobile and keyboard pass shipped

| Metric | Value | Note |
| --- | --- | --- |
| Engine downloads (cumulative) | 15 | unchanged; no new edge export this pulse |
| Fast suite | 212/212 | 42 overflow checks across 14 routes at 320/360/768; shortcut map audited |
| Full suite | 15/15 | real model load, Stop, reload, follow-up, run inspector, OCRia |
| Firefox suite | 16/16 | six routes, shortcut map, 360px overflow |
| Axe | 0 | 15 routes × 2 themes + shortcut map × 2 themes |
| Live version | `1191fcac-bde8-419d-aa34-b1229cac7fe4` | deployed 2026-12-15 |
| Ladder position | M0 (instrument) | 15 / 1,000 downloads to the next gate |

What this entry says: the quality surface is now tested on a second engine and
at the narrow widths that most search traffic arrives on. WebKit was downloaded
but cannot launch without 101 host packages, so Firefox is the second engine;
that limit is written down rather than glossed over.

## 2026-12-15 — prerendered task and model routes shipped

| Metric | Value | Note |
| --- | --- | --- |
| Engine downloads (cumulative) | 15 | unchanged; no new edge export this pulse |
| Fast suite | 282/282 | 70 new checks: raw HTML, JSON-LD, body copy and sitemap for 14 routes |
| Full suite | 282 fast + 15 full | real model load, Stop, reload, follow-up, run inspector, OCRia |
| Firefox suite | 16/16 | six routes, shortcut map, 360px overflow |
| Axe | 0 | 15 routes × 2 themes + shortcut map × 2 themes |
| Prerendered routes | 14 | `/tasks`, 5 task pages, 8 model pages |
| Sitemap URLs | 21 | generated at build from the catalog; model pages included |
| Live version | `94797acb-e628-412a-91cd-4646b451c75f` | deployed 2026-12-15 |
| Ladder position | M0 (instrument) | 15 / 1,000 downloads to the next gate |

What this entry says: the content that already existed is now findable without
JavaScript. The download count did not move, and this pulse does not pretend it
did; it removes a technical reason the next visitor could not arrive.

## 2026-12-15 — every static route prerendered, real 404

| Metric | Value | Note |
| --- | --- | --- |
| Engine downloads (cumulative) | 15 | unchanged; no new edge export this pulse |
| Fast suite | 311/311 | +29 checks: raw canonical/body for 6 static routes, 404 status/title/noindex/canonical |
| Full suite | 311 fast + 15 full | real model load, Stop, reload, follow-up, run inspector, OCRia |
| Firefox suite | 16/16 | six routes, shortcut map, 360px overflow |
| Axe | 0 | 16 routes × 2 themes + shortcut map × 2 themes |
| Prerendered routes | 21 | `/`, 6 static routes, `/tasks`, 5 task pages, 8 model pages |
| Real 404 | yes | `not_found_handling: "404-page"`; unknown path returns 404, noindex, no canonical |
| Live version | `26c1860b-2499-499e-be45-e5aec98f8352` | deployed 2026-12-15 |
| Ladder position | M0 (instrument) | 15 / 1,000 downloads to the next gate |

What this entry says: no route now ships the home canonical, and a missing page
is an honest 404 instead of a 200. The download number is still 15; this pulse
removes another reason a crawler could not index what is already built.

## 2026-12-16 — edge snapshot; Search Console still absent

Read with `npm run metrics -- --days 7` (Cloudflare GraphQL, edge aggregates
only; the maintainer's local wrangler credential was used, no token is in the
repo). Window: 2026-12-09 → 2026-12-16 UTC.

| Metric | Value | Note |
| --- | --- | --- |
| Engine downloads (cumulative, edge-visible parser) | 15 | unchanged from 2026-12-15; **0 in the last 24 h** |
| Engine parser egress (7-day) | 147.8 MB | 23 MB liteparse wasm, HTTP 200 |
| Requests (7-day, adaptive groups) | 18,957 | all paths, sampled edge counter |
| ORT runtime loads (7-day) | 211 | 26.9 MB wasm, 1,371.5 MB egress; shared by chat and PDF, not the primary metric |
| Top route | `/` 1,844 | 7-day requests |
| `/playground` | 355 | |
| `/pdf` | 100 | |
| `/cookbook` | 68 | |
| `/changelog` | 65 | |
| `/about` | 65 | |
| `/privacy` | 51 | |
| `/tasks` | 45 | five task pages 25–37 each |
| Bot probes now 404 | `/.env` 49, `/.git/config` 37 | the real 404 answers, no 200 shell |
| Search Console | not connected | impressions, clicks, queries unavailable |
| Live version | `f400cd36-6ef4-422e-a02f-e8f3d64c24bc` | deployed 2026-12-16 |
| Ladder position | M0 (instrument) | 15 / 1,000 downloads to the next gate |

What this entry says: the task pages are being found (`/tasks` and each task
route have real requests), but the 15 MB engine decision is still rare: 15
parser downloads, all on 2026-12-13, and none in the last 24 h. The funnel's top
is small, not broken. Search Console remains the missing half; without it we
cannot say which queries brought those 1,844 homepage requests. The monthly must
either connect it or keep saying it is unavailable.

## 2026-12-18 — twelfth task page (structure only)

| Metric | Value | Note |
| --- | --- | --- |
| Task pages | 12 | adds `/tasks/remove-pdf-metadata` to the eleven already shipped |
| Sitemap URLs | 28 | generated from `src/tasks.ts` and `src/models.ts` |
| Fast suite | 476 local / 480 live | includes the new route at three widths |
| Axe | 0 | 23 routes × 2 themes + shortcut map × 2 themes |
| Firefox / WebKit | 16/16 / 16/16 | unchanged route sample |
| Live version | `f613e614-3916-4e55-8458-959613c91791` | deployed 2026-12-18 |

Traffic numbers were not re-read this pulse; the last measured snapshot is
2026-12-16. This entry records structural counts, not a new download or visit
number, and does not move the ladder.

## 2026-12-21 — metrics unblocked by the `cf` login; 30-day snapshot

| Metric | Value | Note |
| --- | --- | --- |
| Engine parser 200s, 30 days | 30 | `/liteparse_wasm_bg-*.wasm`, 231.8 MB edge egress; lower bound, not lifetime |
| Engine parser 200s, 7 days | 0 | none in the last week |
| ORT runtime 200s, 30 days | 250 | 1,437.6 MB; chat and OCR paths share it |
| Sampled requests, 30 days | 88,870 | 78,484 of them in the last 7 days |
| `/` (30 days) | 6,100 | includes bots and reloads; not a people count |
| `/playground` (30 days) | 720 | the model surface |
| `/pdf` (30 days) | 430 | the document tool |
| `/tasks` (30 days) | 270 | task index |
| Top task page (30 days) | `/tasks/split-pdf-pages` 290 | OCR-scanned 290, redact 230, invoice 230 |
| Search Console | not connected | impressions, clicks, queries still unavailable |
| Fast suite | 508 local / 512 live | axe 0 on 24 routes × 2 themes |
| Firefox / WebKit | 16/16 / 16/16 | live routes |
| No-upload proof | 0 document, 0 analytics | live `/pdf` export |
| Live version | `2fb90da2-1c33-4252-b677-4574f3ee7613` | deployed 2026-12-21 |
| Ladder position | M0 (instrument) | 30 / 1,000 downloads to the next gate |

What this entry says: the Cloudflare credential gap is gone. `npm run metrics`
now reuses the `cf auth login` token when no API token is set, so the funnel can
be read after any deploy without a separate secret. The 30-day window shows 30
engine parser downloads and 250 ORT runtime loads; the last 7 days added no
parser download, so the growth problem is still at the top of the funnel, not in
the tool. The 30-day cap is the endpoint's limit, not a choice: these are
window counts and must not be written as lifetime totals. Search Console is
still the missing half — no query data exists to explain the 6,100 homepage
requests.

What this does not say: no claim about unique people, exports, OCR runs, or
conversions. None of those are observed at the edge.
