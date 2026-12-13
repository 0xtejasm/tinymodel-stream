# STATE

Where the project actually is. Read this first; reconcile it with `git log` and
the live site before believing it.

_Last updated: 2026-12-13._

## Live

- Site: https://tinymodel.stream (Cloudflare Worker with static assets)
- Deploy: `npx wrangler deploy` (Worker + `dist/` assets, `wrangler.jsonc`)
- Last verified live version: `e117058e-abe0-4dfa-aef5-47bd9c230ed1`
  (fast suite: 75/75 against https://tinymodel.stream)
- `24d71061-1134-4e88-b723-88397e08ff76` — documentation-only deploy after that check.
- No cookies set; no server runtime; engine wasm served from
  `https://assets.tinymodel.stream`.

## Green

- `npm run verify` — build + fast browser suite (75 checks) + axe on 9 routes ×
  2 themes. Passed locally and freed its port cleanly.
- `scripts/wake.sh daily` — audit + verify + live 200s. Passed 2026-12-13.
- PDF: text parse, thumbnails, rotate/reorder/delete/extract, redaction export
  (redacted page has zero text operators, unmarked page keeps its text), OCRia
  on a scan.
- Consent: bar + modal, three storage rows, engine row, delete-everything,
  versioned record, no pre-ticked option. The model gate blocks the download
  before consent and fetches nothing.
- Stop: CPU hard-stop keeps the partial answer and reloads in ~0.9 s; WebGPU
  posts stop with a 1.5 s watchdog. Covered by `npm run verify:full`.
- Service worker registration failure is now non-fatal (private modes, embedded
  webviews).
- `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities (2026-12-13).

## Known gaps

- **Workflows are authored but not on `main`.** They live in the local branch
  `ci/workflows` (`verify`, `nightly`, `security`, `deploy`). The `gh` OAuth
  token lacks the `workflow` scope, so pushing them is rejected. One-time fix:
  `gh auth refresh -s workflow`, then `git merge ci/workflows && git push`.
  Until then the local timer is the active clock.
- **No deploy secret in CI.** `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`
  are not GitHub secrets; `deploy.yml` skips automatic deploys until they are.
- **No task pages yet** — the growth engine from `PLAN.md` is not built.
- **No metrics snapshot** — the ladder is at M0; `METRICS.md` does not exist.
- `scripts/connect-domain.sh` still describes the old Pages project and is
  unused. The domain is attached by `wrangler.jsonc`.

## Timers

Registered with the local scheduler (Asia/Kolkata):

- daily 09:00 — `scripts/wake.sh daily` (shell, no model spend)
- Monday 09:00 — one backlog item, shipped
- 1st 09:00 — benchmark + metrics + milestone check

Logs: `.wake/`. The repo remains the memory if a run is missed.

## Next three

1. Five task pages (see `BACKLOG.md`).
2. Push the workflows and set the two Cloudflare secrets.
3. First `METRICS.md` entry.

## Commands

```bash
npm run verify        # build + fast browser suite + axe
npm run verify:full   # + real model load/Stop + OCRia
npm run deploy        # wrangler deploy (Worker + assets)
scripts/wake.sh daily # what the timer runs
```
