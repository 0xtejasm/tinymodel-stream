# Trending candidates

Generated 2026-12-14 from Hugging Face's public trending API.

**This is a curation worksheet, not product data.** Nothing here is
downloaded, measured, or listed on tinymodel.stream or in Aether. A
candidate becomes real only after it passes the eligibility rules, runs on
the benchmark, and is added by hand.

Eligibility: ungated (anonymous download), a known licence, and a real
artifact (a `.litertlm` bundle for Android, ONNX weights for the browser).

X signals are entered by hand in `scripts/signals.json` from public posts.
There is no X API call and no scraping in this script.

## Android / LiteRT-LM

| Repo | Likes | Downloads | License | Bundles | Seen on X |
| --- | --- | --- | --- | --- | --- |
| litert-community/Qwen4-35B-A3B | 35 | 24529 | apache-2.0 | 1 | [1](https://x.com/xiangxiang103/status/2128741271187628188) |
| litert-community/MiniCPM5-2B | 20 | 0 | apache-2.0 | 4 | — |
| litert-community/parakeet-tdt-0.6b-v3 | 19 | 88590 | cc-by-4.0 | 5 | — |
| litert-community/FastVLM-0.5B | 18 | 2257 | apple-amlr | 3 | — |
| desert-ant-labs/title | 16 | 23730 | other | 1 | — |
| litert-community/LFM3-VL-2B-LiteRT | 7 | 1849 | other | 7 | — |
| litert-community/moonshine-tiny | 5 | 3851 | mit | 1 | — |
| litert-community/LFM2.5-VL-3B | 4 | 1716 | other | 9 | — |

Why each one is worth a look:

- `litert-community/Qwen4-35B-A3B` — qwen4-35b-a3b.litertlm
- `litert-community/MiniCPM5-2B` — MiniCPM5-2B_int4.litertlm, MiniCPM5-2B_int8.litertlm, minicpm_wi4c_wi8_afp32.litertlm
- `litert-community/parakeet-tdt-0.6b-v3` — parakeet_tdt_0.6b_v3_5s_f32_stateful_Google_Tensor_G5.litertlm, parakeet_tdt_0.6b_v3_5s_f32_stateful_Google_Tensor_G6.litertlm, parakeet_tdt_0.6b_v3_5s_i8_stateful.litertlm
- `litert-community/FastVLM-0.5B` — FastVLM-0.5B.litertlm, FastVLM-0.5B.qualcomm.sm8750.litertlm, FastVLM-0.5B.qualcomm.sm8850.litertlm
- `desert-ant-labs/title` — litert/title.litertlm
- `litert-community/LFM3-VL-2B-LiteRT` — LFM3-VL-2B_Google_Tensor_G6.litertlm, LFM3-VL-2B_Qualcomm_SM8850.litertlm, LFM3-VL-2B_f16.litertlm
- `litert-community/moonshine-tiny` — moonshine_tiny_5s_i8.litertlm
- `litert-community/LFM2.5-VL-3B` — LFM2.5-VL-3B_Google_Tensor_G6.litertlm, LFM2.5-VL-3B_Qualcomm_SM8850.litertlm, LFM2.5-VL-3B_int4.litertlm

## Browser / ONNX text

| Repo | Likes | Downloads | License | Pipeline | Seen on X |
| --- | --- | --- | --- | --- | --- |
| openai-community/gpt2 | 3809 | 31354173 | mit | text-generation | — |
| jinaai/ReaderLM-v2 | 826 | 16243 | cc-by-nc-4.0 | text-generation | — |
| HuggingFaceTB/SmolLM2-1.7B-Instruct | 779 | 214243 | apache-2.0 | text-generation | — |
| amd/Llama-3.2-1B-onnx-ryzenai-npu | 2 | 161 | llama2 | text-generation | — |
| skypro1111/lilnormalizer-uk | 2 | 51 | apache-2.0 | text-generation | — |
| openai-community/gpt2-medium | 213 | 155892 | mit | text-generation | — |
| Serkan007/qwen2-onnx | 1 | 3 | apache-2.0 | text-generation | — |
| LiquidAI/LFM2.5-230M-ONNX | 24 | 2054 | other | text-generation | — |
| Sariel00/Cecilia_srv | 1 | 0 | other | text-generation | — |
| LiquidAI/LFM3-1.7B-ONNX | 17 | 1492 | other | text-generation | — |
| TozAI/Toz-1.5 | 4 | 92 | apache-2.0 | text-generation | — |
| srmortal/SilentVision-4B | 5 | 18768 | apache-2.0 | text-generation | — |
| amd/Qwen3-VL-4B-Instruct_rai_1.9.0_npu | 1 | 97 | apache-2.0 | text-generation | — |
| eduardoworrel/S5-nano-GDPR-LGPD-ONNX-genai-int4-S1S2 | 1 | 331 | gpl-3.0 | text-generation | — |
| eduardoworrel/S5-nano-LGPD-ONNX-genai-int4-S1S2 | 1 | 329 | cc-by-4.0 | text-generation | — |
| AcxelinLabs/hisaabsaathi-model | 2 | 0 | apache-2.0 | text-generation | — |
| eduardoworrel/Salamandra-2B-GDPR-LGPD-ONNX-transformersjs-S1S2 | 1 | 307 | gpl-3.0 | text-generation | — |
| pvlabs/Hlupak-2-13M-Instruct | 1 | 345 | apache-2.0 | text-generation | — |
| KrynexLabs/KrynexAI-1.4-150M-Mobile-Model-ONNX | 2 | 0 | apache-2.0 | text-generation | — |
| alibayram/magibu-melez-304m | 1 | 105 | apache-2.0 | text-generation | — |
| Aman123hx/asta-v1 | 1 | 0 | apache-2.0 | text-generation | — |
| SWARITSHUKLA/gpt2-124m-fineweb-edu | 1 | 203 | mit | text-generation | — |
| Nishra014/tonic-qwen3.5-0.8b | 1 | 54 | apache-2.0 | text-generation | — |
| Mincofficial/Minico-M2-1.7B-ONNX | 1 | 0 | other | text-generation | — |
| Leubi/maitre-du-jeu-qwen3-1.7b-onnx | 1 | 0 | apache-2.0 | text-generation | — |
| openai-community/gpt2-large | 367 | 1306799 | mit | text-generation | — |
| Norod78/distilgpt2-base-pretrained-he | 1 | 973 | mit | text-generation | — |
| Norod78/hebrew-gpt_neo-small | 1 | 671 | mit | text-generation | — |
| Norod78/hebrew-gpt_neo-tiny | 1 | 502 | mit | text-generation | — |
| Norod78/hebrew-gpt_neo-xl | 9 | 425 | mit | text-generation | — |
| pszemraj/t5-large-for-lexical-analysis | 3 | 30 | bsd-3-clause | text-generation | — |
| shibing624/macbert4csc-base-chinese | 122 | 7409 | apache-2.0 | text-generation | — |
| stefan-it/german-gpt2-larger | 8 | 463 | mit | text-generation | — |
| arampacha/gpt-neo-therapist-small | 2 | 146 | apache-2.0 | text-generation | — |
| bigscience/bloom-560m | 374 | 445897 | bigscience-bloom-rail-1.0 | text-generation | — |
| bigscience/bloom-1b1 | 67 | 4740 | bigscience-bloom-rail-1.0 | text-generation | — |
| TextCortex/codegen-350M-optimized | 1 | 334 | bsd-3-clause | text-generation | — |
| postbot/distilgpt2-emailgen-V2 | 5 | 271 | apache-2.0 | text-generation | — |
| postbot/gpt2-medium-emailgen | 6 | 788 | apache-2.0 | text-generation | — |
| bigscience/mt0-base | 32 | 2181 | apache-2.0 | text-generation | — |
| bigscience/mt0-small | 32 | 3602 | apache-2.0 | text-generation | — |
| bigscience/mt0-large | 48 | 1398 | apache-2.0 | text-generation | — |
| optimum/gpt2 | 6 | 1369 | mit | text-generation | — |
| fxmarty/t5-small-onnx | 0 | 12 | apache-2.0 | text-generation | — |
| fxmarty/bugged-myelin-tensorrt-gptj | 0 | 22 | apache-2.0 | text-generation | — |
| iricardoxd/optimum-gpt2 | 0 | 14 | mit | text-generation | — |
| FredZhang7/danbooru-tag-generator | 20 | 138 | creativeml-openrail-m | text-generation | — |

## Seen on X (manual)

Recorded by hand from public posts. The script makes no X API call and
does not scrape. Treat each link as a pointer to check, not as a ranking.

| Repo | Post | Date | Why it was noted |
| --- | --- | --- | --- |
| `litert-community/Qwen4-35B-A3B` | [@xiangxiang103](https://x.com/xiangxiang103/status/2128741271187628188) | 2026-12-04 | Qwen 4 open-weights thread; calls out the single-file LiteRT-LM bundle for on-device use. |

## Rejected by the gate

| Repo | Why |
| --- | --- |
| litert-community/medgemma-2-e4b-it-litert-lm | gated (auto) |
| KrynexLabs/KrynexAI-1.6-350M-Instruct-Mobile-GGUF | no .onnx file |
| onnx-community/SmolLM2-135M-ONNX | no licence tag |
| mradermacher/KrynexAI-1.4-150M-Mobile-Model-GGUF | no .onnx file |
| mradermacher/KrynexAI-1.6-350M-Instruct-Mobile-GGUF | no .onnx file |
| mradermacher/KrynexAI-1.6-350M-Instruct-Mobile-i1-GGUF | no .onnx file |
| Langame/gpt2-starter | no licence tag |
| jppaolim/homerGPT2 | no licence tag |
| proxyht/mdsister | no licence tag |
| Langame/distilgpt2-starter-classification | no licence tag |
| SirWaffle/codegen-350M-multi-onnx | no licence tag |
| DQLiu/rrferrglgf-NLP | no licence tag |

## Refresh

```sh
npm run trending
```

The script sends no token and reports no visitor data: it runs at curation
time on a developer machine, not in a visitor's browser.

