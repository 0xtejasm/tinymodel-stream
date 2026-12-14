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
