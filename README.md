# tinymodel.stream

Tiny AI models, running entirely in your browser. Nothing you type leaves your device.

Live at [tinymodel.stream](https://tinymodel.stream) (once the domain is connected).

## What it is

A small playground where open, tiny language models are downloaded once, cached by the
browser, and then run locally with [Transformers.js](https://huggingface.co/docs/transformers.js)
on WebGPU (with a CPU/WASM fallback). There is no backend and no API key: the model runs
in a Web Worker inside your tab.

## Models

| Model | Params | Download (q4f16) | License |
| --- | --- | --- | --- |
| SmolLM2 135M Instruct | 135M | ~118 MB | Apache-2.0 |
| SmolLM2 360M Instruct | 360M | ~273 MB | Apache-2.0 |
| Qwen2.5 0.5B Instruct | 0.5B | ~483 MB | Apache-2.0 |

Only ONNX-converted weights from the Hugging Face Hub are used. Add a model in
`src/models.ts` after checking that its repo has `onnx/` weights and a permissive license.

## How it works

- `src/main.ts` - UI, device probing (`navigator.gpu` + adapter check), and the chat loop.
- `src/worker.ts` - loads the pipeline and streams tokens back with `TextStreamer`.
- `src/models.ts` - the model catalog.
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

- A catalog page per model (sizes, speed, licenses).
- An honest in-browser benchmark: tokens/s on real devices.
- More tiny models, including vision and speech.

## License

MIT - see [LICENSE](LICENSE).
