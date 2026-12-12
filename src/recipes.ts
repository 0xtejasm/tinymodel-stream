export interface Recipe {
  task: string;
  modelId: string;
  prompt: string;
  why: string;
}

/**
 * Tasks a tiny model can genuinely handle, each with the model that fits
 * best of our three and a starter prompt. "<...>" marks where to paste text.
 */
export const RECIPES: Recipe[] = [
  {
    task: 'Summarize a page',
    modelId: 'HuggingFaceTB/SmolLM2-360M-Instruct',
    prompt: 'Summarize the following text in three short bullet points:\n\n<text>',
    why: 'Short outputs with the source in front of you - check each bullet against it.',
  },
  {
    task: 'Extract fields',
    modelId: 'HuggingFaceTB/SmolLM2-135M-Instruct',
    prompt: 'Extract the name, email and date as JSON from:\n\n<text>',
    why: 'Copying spans out of text is easier than knowing things; verify every field.',
  },
  {
    task: 'Rewrite politely',
    modelId: 'HuggingFaceTB/SmolLM2-135M-Instruct',
    prompt: 'Rewrite this message to be polite and short:\n\n<message>',
    why: 'Transformation only: the tone changes, the meaning stays yours.',
  },
  {
    task: 'Classify a review',
    modelId: 'HuggingFaceTB/SmolLM2-360M-Instruct',
    prompt: 'Is this review positive or negative? Answer with one word.\n\n<review>',
    why: 'A one-word answer is quick to spot-check.',
  },
  {
    task: 'Translate a snippet',
    modelId: 'onnx-community/Qwen2.5-0.5B-Instruct',
    prompt: 'Translate to French:\n\n<sentence>',
    why: 'Qwen is the strongest of the three at multilingual text - still check names.',
  },
  {
    task: 'Write a tiny script',
    modelId: 'onnx-community/Qwen2.5-Coder-0.5B-Instruct',
    prompt: 'Write a Python one-liner that reverses a list. Answer with code only.',
    why: 'The code-tuned 0.5B handles short snippets; read the output before running it.',
  },
  {
    task: 'Draft a longer answer',
    modelId: 'Xenova/TinyLlama-1.1B-Chat-v1.0',
    prompt: 'Explain what quantization is in three short sentences.',
    why: 'The largest model here keeps more context, but it is slow on CPU.',
  },
  {
    task: 'Explain a term',
    modelId: 'onnx-community/Apertus-v1.1-0.5B-Instruct-QAD-INT4-ONNX',
    prompt: 'Explain "quantization" to a beginner in two sentences.',
    why: 'Scored 90 overall here; short, concrete questions fit its style.',
  },
  {
    task: 'Explain simply',
    modelId: 'HuggingFaceTB/SmolLM2-360M-Instruct',
    prompt: 'Explain what a token is to a five year old, in two sentences.',
    why: 'Short, creative answers fit its context; expect simplification, not accuracy.',
  },
];
