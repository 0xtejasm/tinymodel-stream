# tinymodel.stream

Tiny AI models, running entirely in your browser. Nothing you type leaves your device.

Live at [tinymodel.stream](https://tinymodel.stream).

The UI is **SolidJS** (`solid-js` + `vite-plugin-solid`): every surface is a
`.tsx` component rendered with `render()` from `solid-js/web`, and lists, tables,
scores and cache state are reactive signals and memos. No React and no
string-built UI. The design system, including the palette sampled from the logo,
is documented in [`DESIGN.md`](DESIGN.md).

## What it is

A small playground where open, tiny language models are downloaded once, cached by the
browser, and then run locally with [Transformers.js](https://huggingface.co/docs/transformers.js)
on WebGPU (with a CPU/WASM fallback). There is no backend and no API key: the model runs
in a Web Worker inside your tab.

## Routes

| Route | What it does |
| --- | --- |
| `/` | Landing: what the site is, the model catalog with a comparison table, honest limits |
| `/playground` | Chat with a model; consent gate before any download; benchmark, notes, ratings |
| `/models/<id>` | Per-model page: size, license, strengths/limits, prompts, local cache hints, inline benchmark |
| `/cookbook` | Tasks a tiny model can handle, with the best-fitting model and a starter prompt |
| `/about` | How tokens, quantization, the R2 runtime and privacy work |
| `/changelog` | What shipped, generated from git history at build time |

## What's local

Everything you type stays in the tab. The site stores only on your device: the selected
model, theme, benchmark samples, reply evaluations, notes, ratings, recipe favorites and
dismissal flags - all clearable with "Clear all local data" in the playground. Offline
support comes from a service worker (app shell) plus the browser caches for the runtime
and weights.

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

The first visit downloads the weights (the browser caches them). The first answer is
slower because the runtime compiles the model; later answers are faster.

## Development

```sh
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run preview  # serve the production build
```

Requires Node 20+.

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
shared hardware - run `npm run audit` / the playground benchmark for your own numbers.

## Auditing

Accessibility is checked with axe-core in a real browser:

```sh
npm run preview   # one terminal
npm run audit     # another
```

It audits every route in both themes and exits non-zero on violations.
Set `BASE_URL` or `CHROME_PATH` to point at another server or browser.

## Deploy

Hosted on Cloudflare Pages, at `tinymodel.stream`.

### From the dashboard

Connect the GitHub repo in **Workers & Pages → Pages → Connect to Git**:

- Build command: `npm run build`
- Output directory: `dist`

### From the CLI

Create an API token once: **My Profile → API Tokens → Create Token → "Edit Cloudflare Workers"**
(add *Zone:Read* and *DNS:Edit* if you also want to attach the domain). Then:

```sh
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_ACCOUNT_ID=...

npm run deploy                  # build, create the Pages project if needed, deploy
npm run domain -- tinymodel.stream   # attach the custom domain + DNS record
```

The token is a credential: don't commit it, and revoke it when you're done.


## Roadmap

- More tiny models, including vision and speech.
- A streaming prompt-evaluation suite with fixed, comparable scores.

## License

MIT - see [LICENSE](LICENSE).
