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
  /** Prompts this model can plausibly handle, offered on its page. */
  examples: string[];
  /** Optional hardware caveat shown in the catalog. */
  memory?: string;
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
    examples: [
      'Summarize in one line: The meeting moved to Friday because two people were traveling.',
      'Extract the email from: Contact ada@example.com before Monday.',
      'Rewrite politely: Send me the report now.',
    ],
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
    examples: [
      'Explain what a token is in two sentences.',
      'Is this review positive or negative? "The battery lasts forever."',
      'Turn these notes into a short email: meeting moved to 4pm.',
    ],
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
    examples: [
      'Translate to French: The model runs in your browser.',
      'Extract the date and amount: Invoice 42, due 2026-01-15, total $19.',
      'Answer briefly: why cache model weights?',
    ],
  },
  {
    id: 'onnx-community/Qwen3-0.6B-ONNX',
    name: 'Qwen3 0.6B',
    params: '0.6B',
    license: 'Apache-2.0',
    approxSize: '~570 MB',
    note: 'Newest architecture, a bit heavier.',
    goodAt: 'Multilingual snippets, structured extraction, chat.',
    notFor: 'Precise facts, arithmetic, long context.',
    examples: [
      'Translate to German: The model runs in your browser.',
      'Extract the amount and date: Invoice 7, due 2026-02-01, total $42.',
      'Answer briefly: what is quantization?',
    ],
  },
  {
    id: 'onnx-community/Qwen2.5-1.5B-Instruct',
    name: 'Qwen2.5 1.5B',
    params: '1.5B',
    license: 'Apache-2.0',
    approxSize: '~1 GB',
    memory: '~2 GB free memory',
    note: 'Largest option; needs ~2 GB free memory and is slow on CPU.',
    goodAt: 'Longer summaries, reasoning, multilingual drafts.',
    notFor: 'Instant answers on weak hardware, low-memory devices.',
    examples: [
      'Summarize this in three bullets: <text>',
      'Explain the difference between a token and a word.',
      'Draft a short polite email asking for a status update.',
    ],
  },
];

/** Measured grounded scores (CPU-only test machine, one run each). */
export const REFERENCE_SCORES: [string, string][] = [
  ['SmolLM2 135M', '55'],
  ['SmolLM2 360M', '62'],
  ['Qwen2.5 0.5B', '100'],
  ['Qwen3 0.6B', '45'],
  ['Qwen2.5 1.5B', 'not scored'],
];

export const DEFAULT_MODEL = MODELS[1].id;
