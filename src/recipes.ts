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
    why: 'Short outputs with the source in front of you - easy to check.',
  },
  {
    task: 'Extract fields',
    modelId: 'HuggingFaceTB/SmolLM2-135M-Instruct',
    prompt: 'Extract the name, email and date as JSON from:\n\n<text>',
    why: 'Tiny models are decent at copying spans out of text you give them.',
  },
  {
    task: 'Rewrite politely',
    modelId: 'HuggingFaceTB/SmolLM2-135M-Instruct',
    prompt: 'Rewrite this message to be polite and short:\n\n<message>',
    why: 'A transformation of your text - no world knowledge needed.',
  },
  {
    task: 'Classify a review',
    modelId: 'HuggingFaceTB/SmolLM2-360M-Instruct',
    prompt: 'Is this review positive or negative? Answer with one word.\n\n<review>',
    why: 'A single label is easy to check and hard to hallucinate.',
  },
  {
    task: 'Translate a snippet',
    modelId: 'onnx-community/Qwen2.5-0.5B-Instruct',
    prompt: 'Translate to French:\n\n<sentence>',
    why: 'Qwen is the strongest of the three at multilingual text.',
  },
  {
    task: 'Explain simply',
    modelId: 'HuggingFaceTB/SmolLM2-360M-Instruct',
    prompt: 'Explain what a token is to a five year old, in two sentences.',
    why: 'Short, creative answers fit comfortably in its context.',
  },
];
