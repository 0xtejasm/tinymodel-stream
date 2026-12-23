# Trending candidates

Generated 2026-12-22 from Hugging Face's public trending API.

**This is a curation worksheet, not product data.** Nothing here is
downloaded, measured, or listed on tinymodel.stream or in Aether. A
candidate becomes real only after it passes the eligibility rules, runs on
the benchmark, and is added by hand.

Eligibility: ungated (anonymous download), a known licence, and a real
artifact (a `.litertlm` bundle for Android, ONNX weights for the browser).

The speech shelf started as a pointer list. One candidate,
KingNish/Chotu-TTS-v0.3, now powers the optional read-aloud button on
`/chat`: its weights and pronunciation data are fetched only after a sized
consent, and its engine speed is measured in the tab. Its voice quality is
not scored, and every other row here is still a pointer to evaluate, not a
model we can call tested.

X signals are entered by hand in `scripts/signals.json` from public posts.
There is no X API call and no scraping in this script.

## Android / LiteRT-LM

| Repo | Likes | Downloads | License | Bundles | Seen on X |
| --- | --- | --- | --- | --- | --- |
| litert-community/Qwen4-35B-A3B | 52 | 92982 | apache-2.0 | 3 | [1](https://x.com/xiangxiang103/status/2128741271187628188) |
| DuoNeural/Gemma-4-Abliterated-LiteRT | 25 | 0 | gemma | 4 | — |
| litert-community/FastVLM-0.5B | 17 | 3053 | apple-amlr | 3 | — |
| litert-community/Qwen3.5-4B-3D-Coder | 14 | 1264 | apache-2.0 | 4 | — |
| litert-community/LFM3-1.7B-LiteRT | 12 | 4988 | other | 9 | — |
| litert-community/Spark-X2.5-4B | 10 | 394 | apache-2.0 | 2 | — |
| brine7302/gemma-4-E2B-abliterated-litert-lm | 6 | 0 | gemma | 1 | — |
| litert-community/Muse-Glimmer-1.5-30B | 4 | 64 | apache-2.0 | 1 | — |
| litert-community/LFM2.5-VL-450M | 4 | 1596 | other | 9 | — |
| litert-community/cohere-transcribe-2.0-nano | 3 | 300 | apache-2.0 | 1 | — |

Why each one is worth a look:

- `litert-community/Qwen4-35B-A3B` — qwen4-35b-a3b-q2.litertlm, qwen4-35b-a3b-q3.litertlm, qwen4-35b-a3b.litertlm
- `DuoNeural/Gemma-4-Abliterated-LiteRT` — Gemma-4-E2B-Abliterated-512ctx.litertlm, Gemma-4-E2B-Abliterated.litertlm, Gemma-4-E4B-Abliterated-512ctx.litertlm
- `litert-community/FastVLM-0.5B` — FastVLM-0.5B.litertlm, FastVLM-0.5B.qualcomm.sm8750.litertlm, FastVLM-0.5B.qualcomm.sm8850.litertlm
- `litert-community/Qwen3.5-4B-3D-Coder` — Qwen3.5-4B-3D-Coder_mixed_int4_ekv16384.litertlm, Qwen3.5-4B-3D-Coder_mixed_int4_ekv16384_gpu_composite_v0200.litertlm, Qwen3.5-4B-3D-Coder_mixed_int4_ekv32768.litertlm
- `litert-community/LFM3-1.7B-LiteRT` — LFM3-1.7B_Google_Tensor_G6.litertlm, LFM3-1.7B_Qualcomm_SM8850.litertlm, LFM3-1.7B_int4_gpu_ekv2048.litertlm
- `litert-community/Spark-X2.5-4B` — Spark-X2.5-4B_int4.litertlm, Spark-X2.5-4B_int8.litertlm
- `brine7302/gemma-4-E2B-abliterated-litert-lm` — model.litertlm
- `litert-community/Muse-Glimmer-1.5-30B` — muse-glimmer-1.5-30b.litertlm
- `litert-community/LFM2.5-VL-450M` — LFM2.5-VL-450M_Google_Tensor_G6.litertlm, LFM2.5-VL-450M_Qualcomm_SM8850.litertlm, LFM2.5-VL-450M_int4.litertlm
- `litert-community/cohere-transcribe-2.0-nano` — cohere-transcribe-2.0-nano_int8.litertlm

## Browser / ONNX text

| Repo | Likes | Downloads | License | Pipeline | Seen on X |
| --- | --- | --- | --- | --- | --- |
| openai-community/gpt2 | 3811 | 28398828 | mit | text-generation | — |
| HuggingFaceTB/SmolLM-135M-Instruct | 149 | 38855 | apache-2.0 | text-generation | — |
| HuggingFaceTB/SmolLM2-1.7B-Instruct | 782 | 218967 | apache-2.0 | text-generation | — |
| HuggingFaceTB/SmolLM3-3B-Base | 185 | 122208 | apache-2.0 | text-generation | — |
| skypro1111/lilnormalizer-uk | 4 | 285 | apache-2.0 | text-generation | — |
| openai-community/gpt2-large | 368 | 1076620 | mit | text-generation | — |
| openai-community/gpt2-medium | 214 | 170971 | mit | text-generation | — |
| bigscience/bloom-560m | 373 | 436174 | bigscience-bloom-rail-1.0 | text-generation | — |
| HuggingFaceTB/SmolLM-135M | 280 | 208971 | apache-2.0 | text-generation | — |
| jinaai/ReaderLM-v2 | 825 | 39257 | cc-by-nc-4.0 | text-generation | — |
| danelcsb/localagent-tiny-30m-byte | 1 | 21 | mit | text-generation | — |
| tp-di/psyche-diffuse-66m | 1 | 0 | apache-2.0 | text-generation | — |
| egomnia/emma-5 | 21 | 41 | openrail | text-generation | — |
| thantzinphyo/Hey-Function-270M | 1 | 869 | gemma | text-generation | — |
| microsoft/Aion-1.0-Instruct-2.3B-ONNX-WebGPU | 16 | 264 | mit | text-generation | — |
| ekremcet/humanizer-tr | 3 | 817 | apache-2.0 | text-generation | — |
| pvlabs/Hlupak-2-13M-Instruct | 2 | 410 | apache-2.0 | text-generation | — |
| alibayram/magibu-melez-304m | 2 | 202 | apache-2.0 | text-generation | — |
| sabamaryam/gpt2-next-word-wikitext | 1 | 202 | mit | text-generation | — |
| Xylolabs/Llama-3.2-3B-Instruct-QC | 1 | 76 | llama3.2 | text-generation | — |
| compactintelligence-ai/Terminus-1-ONNX | 1 | 0 | other | text-generation | — |
| vishwanathtanmai/nova-v361-82m | 1 | 206 | apache-2.0 | text-generation | — |
| vishwanathtanmai/nova-omni-1.3b | 1 | 150 | apache-2.0 | text-generation | — |
| AkshatTm/vidura-models | 1 | 416 | other | text-generation | — |
| kocahmet1/kalfa-214m-tr | 1 | 0 | apache-2.0 | text-generation | — |
| KawiLM/kawi-100m | 1 | 322 | apache-2.0 | text-generation | — |
| KawiLM/kawi-100m-instruct | 1 | 289 | apache-2.0 | text-generation | — |
| mohammadjafari-dev/local-ai-toolkit | 36 | 2042 | other | text-generation | — |
| sallani/MrCompliance-CyberAgent-Qwen3-1.7B-Uncensored-ONNX | 1 | 129 | apache-2.0 | text-generation | — |
| Norod78/distilgpt2-base-pretrained-he | 1 | 1030 | mit | text-generation | — |
| Norod78/hebrew-gpt_neo-small | 1 | 601 | mit | text-generation | — |
| Norod78/hebrew-gpt_neo-tiny | 1 | 502 | mit | text-generation | — |
| Norod78/hebrew-gpt_neo-xl | 9 | 445 | mit | text-generation | — |
| pszemraj/t5-large-for-lexical-analysis | 3 | 48 | bsd-3-clause | text-generation | — |
| shibing624/macbert4csc-base-chinese | 122 | 8413 | apache-2.0 | text-generation | — |
| stefan-it/german-gpt2-larger | 8 | 412 | mit | text-generation | — |
| arampacha/gpt-neo-therapist-small | 2 | 157 | apache-2.0 | text-generation | — |
| bigscience/bloom-1b1 | 67 | 4390 | bigscience-bloom-rail-1.0 | text-generation | — |
| TextCortex/codegen-350M-optimized | 1 | 309 | bsd-3-clause | text-generation | — |
| postbot/distilgpt2-emailgen-V2 | 5 | 241 | apache-2.0 | text-generation | — |
| postbot/gpt2-medium-emailgen | 6 | 728 | apache-2.0 | text-generation | — |
| bigscience/mt0-base | 32 | 2006 | apache-2.0 | text-generation | — |
| bigscience/mt0-small | 32 | 3427 | apache-2.0 | text-generation | — |
| bigscience/mt0-large | 48 | 1243 | apache-2.0 | text-generation | — |
| optimum/gpt2 | 6 | 1737 | mit | text-generation | — |
| fxmarty/t5-small-onnx | 0 | 31 | apache-2.0 | text-generation | — |
| fxmarty/bugged-myelin-tensorrt-gptj | 0 | 21 | apache-2.0 | text-generation | — |
| iricardoxd/optimum-gpt2 | 0 | 12 | mit | text-generation | — |

## Browser / ONNX speech

| Repo | Likes | Downloads | License | Smallest ONNX | Seen on X |
| --- | --- | --- | --- | --- | --- |
| Supertone/supertonic-3 | 1069 | 129172 | openrail | 3.70 MB | — |
| FunAudioLLM/Fun-CosyVoice3-0.5B-2512 | 708 | 127760 | apache-2.0 | 28.30 MB | — |
| Ekam/Libra-TTS | 427 | 11531 | apache-2.0 | 175.27 MB | — |
| Supertone/supertonic-2 | 385 | 10280 | openrail | 1.52 MB | — |
| onnx-community/Kokoro-82M-v1.0-ONNX | 314 | 1226346 | apache-2.0 | 86.03 MB | — |
| KingNish/Chotu-TTS-v0.3 | 285 | 1209 | apache-2.0 | 0.99 MB | — |
| inclusionAI/Ming-3.0-tts-0.5B | 267 | 18688 | mit | 28.30 MB | — |
| ZzWater/ViiTorVoice-NAR | 139 | 137 | apache-2.0 | 196.90 MB | — |
| pnnbao-ump/VieNeu-TTS-v3-Turbo | 130 | 2778577 | apache-2.0 | 0.31 MB | — |
| inclusionAI/Ming-3.0-tts-tiny | 77 | 4353 | mit | 28.30 MB | — |
| KittenML/kitten-tts-2-mini | 73 | 34246 | apache-2.0 | 47.47 MB | — |
| zeroweight-ai/ZeroTTS | 58 | 4614 | mit | 0.35 MB | — |
| zaakirio/kokoro-ru | 37 | 134042 | openrail | 138.29 MB | — |
| patriotyk/HolosTTS | 34 | 132 | mit | 2.47 MB | — |
| remsky/kokoro-inno-clone-tuner | 32 | 1731751 | apache-2.0 | 31.49 MB | — |
| sahilmahendrakar/Paradee-8M-v1.1 | 30 | 1744 | apache-2.0 | 8.46 MB | — |
| sahilmahendrakar/Paradee-8M-v1.3 | 29 | 22122 | apache-2.0 | 8.46 MB | — |
| SebastianBodza/Kartoffel-TinyVoca-Small | 28 | 679 | cc-by-4.0 | 8.21 MB | — |
| YeeNyunn/nara-mini-v1 | 27 | 1335 | apache-2.0 | 78.27 MB | — |
| SebastianBodza/Kartoffel-TinyVoca-Nano | 26 | 669 | cc-by-4.0 | 8.21 MB | — |
| Nimaone/pocket-tts-farsi-v2-onnx | 22 | 0 | cc-by-nc-4.0 | 0.40 MB | — |
| notmax123/BlueV3-onnx | 20 | 0 | mit | 1.51 MB | — |
| ai-sage/GigaEdge-Models | 19 | 139 | mit | 0.01 MB | — |
| ipsilondev/chatterbox-multilingual-ONNX-q4 | 16 | 0 | mit | 68.42 MB | — |
| mesmertech/mesm-tts | 15 | 133 | apache-2.0 | 2.29 MB | — |
| onnx-community/OmniVoice-Onnx | 15 | 497 | apache-2.0 | 0.00 MB | — |
| dcx514ai/piper_tts_turkish_high | 14 | 822 | mit | 30.82 MB | — |
| t8star/Drama-3-Comfy | 13 | 1305 | other | 2.31 MB | — |
| islomov/gapi-uz-gapiring-v2 | 12 | 0 | cc-by-4.0 | 8.27 MB | — |
| anak10thn/pocket-tts-indonesian | 12 | 0 | cc-by-4.0 | 9.94 MB | — |
| drmhse/nano-edge-tts-standalone | 11 | 1131 | apache-2.0 | 0.02 MB | — |
| region23/tiny-vanya | 10 | 446 | openrail | 43.79 MB | — |
| Achilles822/bambu-breeze | 9 | 0 | apache-2.0 | 23.08 MB | — |
| Enpeai/enpe-ai-tts | 8 | 680 | apache-2.0 | 9.69 MB | — |
| Zhu-FaceOnLive/Chotu-TTS-v0.3 | 8 | 45 | apache-2.0 | 0.99 MB | — |
| monydochev/bgmtts3 | 5 | 0 | mit | 2.25 MB | — |
| supertone-oss-archive/supertonic-3 | 5 | 9157 | openrail | 3.70 MB | — |
| HojoAI/Hojo-TTS-Light-V2 | 4 | 199 | apache-2.0 | 92.23 MB | — |
| Prince-1/OmniVoice | 4 | 35 | apache-2.0 | 0.73 MB | — |
| ayousanz/Hojo-TTS-Light-V2-ja | 3 | 51 | apache-2.0 | 92.23 MB | — |
| santoshdahal/meena-large | 3 | 0 | cc-by-4.0 | 354.56 MB | — |
| typangaa/canto-tts-nano | 3 | 0 | apache-2.0 | 0.05 MB | — |
| V1tali/phonon-31m-en-WebGPU-ONNX | 2 | 46 | apache-2.0 | 20.32 MB | — |
| seslen-tr/seslen-tts | 2 | 0 | cc-by-sa-4.0 | 78.26 MB | — |
| notmax123/BlueTTS2.5-onnx | 1 | 0 | mit | 1.51 MB | — |
| marwanelamami/nabra-82m-sherpa-onnx | 1 | 0 | apache-2.0 | 56.93 MB | — |
| onnx-community/VibeVoice-1.5B-Onnx | 1 | 0 | mit | 0.17 MB | — |

Not measured here. A speech model needs its own text-to-phoneme step and
an audio output path; neither is in the site today. Do not list one on the
site or in the app until that path is built and benchmarked.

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
| litert-community/embeddinggemma-biomed-740m-litert-lm | gated (auto) |
| MSaadAsad/dl-grpo | no licence tag |
| amd/gemma-4-e2b-it-mobius-int4_rai_1.9.0_m_1.0.1_npu | gated (manual) |
| onnx-community/Qwen3-0.6B-ONNX-OPT | no licence tag |
| Langame/gpt2-starter | no licence tag |
| jppaolim/homerGPT2 | no licence tag |
| proxyht/mdsister | no licence tag |
| Langame/distilgpt2-starter-classification | no licence tag |
| SirWaffle/codegen-350M-multi-onnx | no licence tag |
| DQLiu/rrferrglgf-NLP | no licence tag |
| 77ethers/alpa-svara | no licence tag |
| OpenFormosa/BlueMagpie-TTS-v2 | gated (auto) |
| teochew-gonghang/CosyVoice3-Teochew-TTS | gated (manual) |
| nuhmanpk/mozhi-tts-v1 | gated (auto) |
| blaze-voice-ai/vienue-v3-turbo-enhanced | gated (auto) |
| gradium/phonon-40m-compute-flow | gated (auto) |
| speaches-ai/piper-ar_JO-kareem-medium | no licence tag |
| k2-fsa/ZipVoice | no licence tag |
| systemofapwne/piper-en_US-glados-high | no licence tag |

## Refresh

```sh
npm run trending
```

The script sends no token and reports no visitor data: it runs at curation
time on a developer machine, not in a visitor's browser.

