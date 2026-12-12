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
    id: 'onnx-community/Qwen2.5-Coder-0.5B-Instruct',
    name: 'Qwen2.5 Coder 0.5B',
    params: '0.5B',
    license: 'Apache-2.0',
    approxSize: '~555 MB',
    note: 'Code-tuned sibling of the 0.5B.',
    goodAt: 'Short code completions, explaining snippets, regex drafts.',
    notFor: 'Large refactors, debugging without the source.',
    examples: [
      'Write a Python one-liner to reverse a list.',
      'Explain this SQL: SELECT count(*) FROM users GROUP BY country;',
      'Turn this into a regex: dates like 2026-12-11.',
    ],
  },
  {
    id: 'Xenova/Qwen1.5-0.5B-Chat',
    name: 'Qwen1.5 0.5B Chat',
    params: '0.5B',
    license: 'Apache-2.0',
    approxSize: '~494 MB',
    note: 'Older chat-tuned Qwen; light and quick on CPU.',
    goodAt: 'Short chat, rewrites, simple extraction.',
    notFor: 'Facts, math, long context.',
    examples: [
      'Rewrite this politely: send me the file.',
      'List two uses for an on-device model.',
      'Summarize in one line: The train was delayed by an hour.',
    ],
  },
  {
    id: 'Xenova/TinyLlama-1.1B-Chat-v1.0',
    name: 'TinyLlama 1.1B Chat',
    params: '1.1B',
    license: 'Apache-2.0',
    approxSize: '~714 MB',
    note: 'Biggest model that fits here; slower on CPU.',
    goodAt: 'Longer chat answers, drafting, simple explanations.',
    notFor: 'Instant replies on weak hardware, precise facts.',
    examples: [
      'Explain what quantization is in two sentences.',
      'Draft a short friendly reply to a customer asking for a refund.',
      'Turn these notes into a to-do list: buy milk, call Ada, ship the report.',
    ],
  },
  {
    id: 'onnx-community/Apertus-v1.1-0.5B-Instruct-QAD-INT4-ONNX',
    name: 'Apertus 0.5B',
    params: '0.5B',
    license: 'Apache-2.0',
    approxSize: '~517 MB',
    note: 'Open European model from Swiss AI; wants short prompts.',
    goodAt: 'Short answers, multilingual snippets, tidy rewrites.',
    notFor: 'Precise facts, math, long context.',
    examples: [
      'Explain what a token is in one sentence.',
      'Rewrite politely: send me the file.',
      'Translate to French: The model runs in your browser.',
    ],
  },
  {
    id: 'onnx-community/Qwen3-0.6B-Instruct-ONNX',
    name: 'Qwen3 0.6B Instruct',
    params: '0.6B',
    license: 'Apache-2.0',
    approxSize: '~570 MB',
    note: 'Instruct-tuned Qwen3; chatty but uneven on structured tasks.',
    goodAt: 'Conversation, short explanations, multilingual replies.',
    notFor: 'STRICT JSON, math, long context.',
    examples: [
      'Explain what a token is in two sentences.',
      'Rewrite politely: send me the report.',
      'Translate to Spanish: The model runs in your browser.',
    ],
  },
];

/** Measured grounded scores (CPU-only test machine, one run each). */
export const REFERENCE_SCORES: [string, string][] = [
  ['SmolLM2 135M', '55'],
  ['SmolLM2 360M', '62'],
  ['Qwen2.5 0.5B', '100'],
  ['Qwen3 0.6B', '45'],
  ['Qwen2.5 Coder 0.5B', '90'],
  ['Qwen1.5 0.5B Chat', '90'],
  ['TinyLlama 1.1B Chat', '62'],
];

export const DEFAULT_MODEL = MODELS[1].id;
