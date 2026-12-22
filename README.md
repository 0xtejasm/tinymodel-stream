# tinymodel.stream

Tiny AI models, running entirely in your browser. Nothing you type leaves your device.

Live at [tinymodel.stream](https://tinymodel.stream).

The UI is **SolidJS** (`solid-js` + `vite-plugin-solid`): every surface is a
`.tsx` component rendered with `render()` from `solid-js/web`, and lists, tables,
scores and cache state are reactive signals and memos. No React and no
string-built UI. The design system, including the palette sampled from the logo,
is documented in [`DESIGN.md`](DESIGN.md).

## What it is

Open, tiny language models are downloaded once, cached by the browser, and then run
locally with [Transformers.js](https://huggingface.co/docs/transformers.js) on WebGPU
(with a CPU/WASM fallback). There is no backend and no API key: the model runs in a Web
Worker inside your tab. The chat at `/chat` also opens the local PDF workbench in a
drawer when you attach a file; `/pdf` and the task pages remain for direct links.

## Routes

| Route | What it does |
| --- | --- |
| `/` | Landing: what the site is, the model catalog with a comparison table, honest limits |
| `/chat` | Chat with a model; consent gate before any download; benchmark, notes, ratings; the PDF tools open in a drawer from the composer or the rail |
| `/models/<id>` | Per-model page: size, license, strengths/limits, prompts, local cache hints, inline benchmark |
| `/cookbook` | Tasks a tiny model can handle, with the best-fitting model and a starter prompt |
| `/pdf` | Read, OCR, redact and rearrange PDFs locally, then export a new file; the same workbench the chat's drawer mounts |
| `/tasks` and `/tasks/<job>` | Twelve step-by-step PDF guides, each linking to the tool with its job |
| `/privacy` | The itemised local-data notice, rights and processor list |
| `/about` | How tokens, quantization, the R2 runtime and privacy work |
| `/changelog` | What shipped, generated from git history at build time |

`/playground` is a 301 redirect to `/chat`, so old shared links keep the model and
prompt query they carried.

## What's local

Everything you type stays in the tab. The site stores only on your device: the selected
model, theme, benchmark samples, reply evaluations, notes, ratings, recipe favorites and
dismissal flags - all clearable with "Clear all local data" in the model panel.

That storage is now itemised and opt-in under a first-run notice modelled on India's
DPDP Act, 2023: settings and the offline shell are strictly necessary; local history and
downloaded models are separate switches, and turning one off deletes what it held. The
notice is versioned, the record shows when you chose, and `/privacy` lists every category,
its purpose, retention and the two processors (Cloudflare for delivery, Hugging Face for
weight downloads). No account, no analytics, no cookies set by this site.

The PDF tool is stricter still: the file is held in memory for the life of the tab, never
written to storage, and the reading engine has its own consent record and download button.

## PDF tool

`/pdf` is a local reading and page-editing surface, not an upload service:

- **Read.** [LiteParse](https://github.com/run-llama/liteparse) (Apache-2.0) runs as a
  23 MB WebAssembly worker; its text-layer pass returns per-page text and Markdown. Repeated
  page headers and footers are dropped.
- **OCR.** Scanned pages are routed to [OCRia-nano](https://huggingface.co/llamaindex/OCRia-nano)
  by LlamaIndex: an 8.1M-parameter model that runs in the same worker. The browser build
  downloads the Latin recognizer, router and detector (about 7 MB) on first use, verifies
  their SHA-256, and reads one page in roughly 1–4 seconds. The weights use a modified
  Open RAIL-M licence: free below $2M revenue or funding, and not for a competing OCR
  product. That is disclosed before the download starts.
- **Edit.** Reorder, rotate, delete and extract pages with `pdf-lib`. Redaction is real:
  a marked page is rendered at 180 dpi, the boxes are painted over the pixels, and the
  page is replaced by that image, so the text underneath is gone rather than covered.
- **Never uploaded.** The PDF bytes only move from the file input into the tab's worker.
  Export is a blob download. Closing the tab discards every change.

## Models

| Model | Params | Download (q4f16) | License |
| --- | --- | --- | --- |
| SmolLM2 135M Instruct | 135M | ~118 MB | Apache-2.0 |
| SmolLM2 360M Instruct | 360M | ~273 MB | Apache-2.0 |
| Qwen2.5 0.5B Instruct | 0.5B | ~483 MB | Apache-2.0 |

Only ONNX-converted weights from the Hugging Face Hub are used. Add a model in
`src/models.ts` after checking that its repo has `onnx/` weights and a permissive license. Every entry must also be load-tested in a browser first - the catalog
ceiling is what the maintainer machine can actually run (~1.1B parameters), so bigger
models are deliberately not listed even when they exist on the Hub.

## How it works

- `src/main.ts` - app shell: routing, the worker/benchmark orchestrator and shared storage helpers.
- `src/*.tsx` - SolidJS components for every surface: landing catalog and activity, model pages, chat log, model card, cache/diagnostics row, cookbook, changelog, about, palette, install and chat controls.
- `src/worker.ts` - loads the pipeline and streams tokens back with `TextStreamer`.
- `src/models.ts` - the model catalog; `src/recipes.ts` - cookbook entries.
- `public/sw.js` - offline app shell; hashed assets are injected at build time.
- `?device=wasm` or `?device=webgpu` in the URL forces a backend, useful for debugging.

The ONNX Runtime WASM binary exceeds Cloudflare's 25 MiB per-asset limit, so it
(and its JS glue) is served from the R2 bucket `tinymodel-assets` at
`assets.tinymodel.stream`. `scripts/r2-cors.json` holds the bucket CORS rules.

`public/android/models.json` is the curated LiteRT-LM catalog the Aether Android
app reads at launch. It carries metadata and publisher URLs only — weights are
downloaded from Hugging Face, never proxied through this site. The build
validates the file and the app re-validates every field; see
[`ANDROID.md`](ANDROID.md).

The first visit downloads the weights (the browser caches them). The first answer is
slower because the runtime compiles the model; later answers are faster.

## Development

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run preview  # serve the production build
npm run verify   # build + fast browser suite + axe (starts its own preview)
npm run verify:full  # + real model load/Stop + OCRia
```

Requires Node 20+. `verify` is the gate: it exits non-zero if a route, a consent
promise, the download gate, PDF redaction, or accessibility regresses.

## Measured scores

Grounded benchmark (fixed prompts: JSON extraction, summary coverage, polite rewrite),
CPU-only test machine, one run each:

| Model | Score | Speed |
| --- | --- | --- |
| SmolLM2 135M | 55 | 3.6 tok/s |
| SmolLM2 360M | 62 | 1.2 tok/s |
| Qwen2.5 0.5B | 100 | 0.9 tok/s |
| Qwen3 0.6B | 45 | 0.9 tok/s |
| Qwen2.5 Coder 0.5B | 90 | 1.2 tok/s |
| Qwen1.5 0.5B Chat | 90 | 1.2 tok/s |
| TinyLlama 1.1B Chat | 62 | 1.1 tok/s |
| Apertus 0.5B | 90 | 0.8 tok/s |

Scores are reproducible: every model was re-benchmarked and matched its stored score
exactly (fixed prompts plus greedy decoding), while the reported speed varies with
machine load. Bigger is not better here: the 0.5B Qwen beats both SmolLM2 sizes. Qwen2.5 1.5B was
tried and removed after repeated out-of-memory failures. These are single runs on
shared hardware - run `npm run audit` / the chat's benchmark for your own numbers.

## Auditing

Accessibility is checked with axe-core in a real browser:

```sh
npm run preview   # one terminal
npm run audit     # another
```

It audits every route in both themes and exits non-zero on violations.
Set `BASE_URL` or `CHROME_PATH` to point at another server or browser.

## Deploy

Hosted on a Cloudflare **Worker with static assets**, at `tinymodel.stream`.

### From the CLI

`npm run deploy` runs `npx wrangler deploy` and publishes `dist/` with the routes
in `wrangler.jsonc`. Locally, `npx wrangler login` is enough.

For CI, create an API token once: **My Profile → API Tokens → Create Token →
"Edit Cloudflare Workers"**, then add `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID` as repository secrets. `.github/workflows/deploy.yml`
deploys automatically after `verify` passes on `main`, and skips the deploy with a
warning when the token is absent.

The token is a credential: don't commit it, and revoke it when you're done.

## Operation

The project is run from files in the repo, not from memory, and the loop never
ends:

- [`AGILE.md`](AGILE.md) — the method: horizon, cadence, ready/done, retrospective,
  never-empty queue.
- [`PLAN.md`](PLAN.md) — the 1,000,000 engine-download checkpoint, the ladder, the
  funnel, the non-negotiables.
- [`STATE.md`](STATE.md) — what is deployed, what is green, what is broken.
- [`BACKLOG.md`](BACKLOG.md) — at most three `next` items; never left empty.
- [`RETRO.md`](RETRO.md) — append-only: what worked, what slowed us, what to try.
- [`DECISIONS.md`](DECISIONS.md) — the "no" log.

`METRICS.md` gets a dated snapshot, never an estimate presented as a measurement.
OpenCode automations are the clock: a pulse every 6 hours ships one verified
increment, a Monday review grooms the queue and changes one process thing, and the
1st of the month re-runs the benchmark and re-checks the ladder. The standing
prompt is [`scripts/MAINTAINER_PROMPT.md`](scripts/MAINTAINER_PROMPT.md);
`scripts/wake.sh daily|weekly|monthly` is the manual fallback. No run is marked
"done" — there is always one more honest increment.


## Roadmap

- More tiny models, including vision and speech.
- A streaming prompt-evaluation suite with fixed, comparable scores.

## License

MIT - see [LICENSE](LICENSE).
