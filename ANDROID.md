# Android model catalog

`https://tinymodel.stream/android/models.json` is a small, static manifest that
the Aether Android app (`liquid-ai`) reads at launch. It is a **catalog, not a
mirror**: the app downloads weights from the publisher named in `downloadUrl`,
never through tinymodel.stream. Nothing about the phone, the user, or the
download is reported back, and the site sets no cookie for it.

The bundled `LocalModelCatalog.kt` stays the offline fallback. A missing network,
an HTTP error, a schema bump, or any invalid field means the app keeps the last
accepted list (or the bundled one) instead of trusting the response.

## Shape

```json
{
  "schema": 1,
  "app": "Aether",
  "updated": "2026-12-13",
  "models": [
    {
      "id": "qwen3_0_6b_litertlm",
      "name": "Qwen3 0.6B",
      "family": "Qwen3",
      "parameterLabel": "0.6B",
      "quantization": "INT4 · LiteRT-LM",
      "fileName": "Qwen3-0.6B.litertlm",
      "downloadUrl": "https://huggingface.co/...",
      "expectedSizeBytes": 614000000,
      "minValidSizeBytes": 400000000,
      "supportedBackends": ["CPU", "GPU"],
      "supportsVision": false,
      "supportsAudio": false,
      "description": "…"
    }
  ]
}
```

## Rules the build enforces

`scripts/postbuild.mjs` fails the build when any of these is false, so a bad
entry never reaches a phone:

- `schema` is exactly `1`, and there are 1–50 models with unique IDs.
- `id` matches `[a-z0-9_]{3,64}`; `fileName` is a safe `*.litertlm` name.
- `downloadUrl` is HTTPS on `huggingface.co` or `assets.tinymodel.stream`.
- `10 MB ≤ minValidSizeBytes ≤ expectedSizeBytes ≤ 8 GB`.
- `supportedBackends` is a non-empty subset of `CPU`, `GPU`, `NPU`.

The Android app re-checks every one of those before use
(`RemoteCatalogParser`), plus duplicate IDs, because it must not trust a remote
file. `RemoteCatalogParserTest` pins the rejections.

## Login and gated repositories

Public, ungated Hugging Face repositories download anonymously: no account, no
token, no cookie. Measured 2026-12-14, both catalog entries answer a range GET
with no `Authorization` header (Qwen3 0.6B: `206`, 613.7 MB; Gemma 4 E2B:
`206`, 2.59 GB), and the anonymous `resolvers` bucket allows 3,000 requests per
five minutes per IP. The browser weights and the OCRia files behave the same.

Gated repositories do not. `meta-llama/Llama-3.2-1B` returns `401` with
`x-error-code: GatedRepo` and "Please log in." Rules that follow:

- Only ungated repositories may enter the catalog. A gated entry would fail at
  download time with a visible 401 and a dead button.
- Never embed a Hugging Face token in the APK, the catalog, or the site. Anything
  shipped to a phone is extractable; a token in a client is a leaked token.
- Anonymous access is rate-limited, not unlimited. One manifest GET and one
  model GET per install is far below the bucket, but a retry loop is not free.
- Ungated is not unlicensed. Gemma has its own terms and OCRia is modified Open
  RAIL-M; the app shows the licence next to the download.

## Updating the list

1. Edit `public/android/models.json`.
2. Confirm each `downloadUrl` resolves with a `HEAD` request and that
   `expectedSizeBytes` is within a few percent of `Content-Length`.
3. `npm run verify` (the fast suite compares the manifest host rule).
4. Deploy. The app picks the change up within six hours, or immediately with the
   **Refresh** button in Model Vault.

The manifest is served with `Cache-Control: public, max-age=0, must-revalidate`,
so the edge revalidates on every request.
