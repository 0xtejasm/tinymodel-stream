# METRICS

Dated snapshots only. No estimates presented as measurements. The primary number
is **cumulative engine downloads** (requests for the 30 MB PDF engine at the
edge). Exports and OCR runs happen on-device and are not observable; if they are
quoted, they are labelled "estimated".

Sources:
- Cloudflare dashboard → Workers & Pages → `tinymodel-stream` → Analytics
  (requests by path; the engine is `/assets/liteparse_wasm_bg-*.wasm` on
  `assets.tinymodel.stream`).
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

## 2026-12-15 — five local PDF task pages shipped

| Metric | Value | Note |
| --- | --- | --- |
| Engine downloads (cumulative) | not yet read | Still no Analytics export |
| Task pages shipped | 5 | `/tasks` + redact, OCR, extract text, split, offline |
| Fast suite | 172/172 | local and production; axe 0 on 15 routes × 2 themes |
| Live version | `5f09e19d-d3ff-4836-87de-59334d03df35` | deployed 2026-12-15 |
| Ladder position | M0 (instrument) | unchanged |

What this entry says: the growth surface now exists. Five search-intent pages
point at tools that already ship, each with an honest engine size and a limits
section. Indexing and engine-download numbers are still unread; the next monthly
run must replace "not yet read" with numbers or say exactly why they are
unavailable.
