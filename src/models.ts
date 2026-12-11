export interface ModelInfo {
  /** Hugging Face repo id with ONNX weights. */
  id: string;
  name: string;
  params: string;
  license: string;
  approxSize: string;
  note: string;
  /** Tasks this size actually handles well. */
  goodAt: string;
  /** Where it will disappoint; keep it honest. */
  notFor: string;
}

/**
 * Only models whose weights are ONNX-converted and licensed for this use.
 * Sizes are the q4f16 (WebGPU) download, roughly.
 */
export const MODELS: ModelInfo[] = [
  {
    id: 'HuggingFaceTB/SmolLM2-135M-Instruct',
    name: 'SmolLM2 135M',
    params: '135M',
    license: 'Apache-2.0',
    approxSize: '~118 MB',
    note: 'Fastest. Good for older laptops and phones.',
    goodAt: 'Short rewrites, extracting fields, one-line summaries.',
    notFor: 'Facts, math, anything longer than a paragraph.',
  },
  {
    id: 'HuggingFaceTB/SmolLM2-360M-Instruct',
    name: 'SmolLM2 360M',
    params: '360M',
    license: 'Apache-2.0',
    approxSize: '~273 MB',
    note: 'Balanced default.',
    goodAt: 'Short answers, simple reasoning, classification.',
    notFor: 'Deep knowledge, code, long documents.',
  },
  {
    id: 'onnx-community/Qwen2.5-0.5B-Instruct',
    name: 'Qwen2.5 0.5B',
    params: '0.5B',
    license: 'Apache-2.0',
    approxSize: '~483 MB',
    note: 'Smarter, a bit heavier.',
    goodAt: 'Multilingual snippets, structured extraction, chat.',
    notFor: 'Precise facts, arithmetic, long context.',
  },
];

export const DEFAULT_MODEL = MODELS[1].id;
