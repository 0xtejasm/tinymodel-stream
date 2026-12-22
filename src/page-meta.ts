export interface PageMeta {
  title: string;
  description: string;
}

/**
 * Titles and descriptions for the non-model, non-task routes. The app and the
 * prerenderer both read this map so a route cannot ship one title in the browser
 * and another in the raw response.
 */
export const PAGE_META = {
  chat: {
    title: 'Chat · tinymodel.stream',
    description:
      'Chat with tiny language models that run entirely in your browser, and open a PDF in the local workbench - no server, no API key, no upload.',
  },
  about: {
    title: 'How it works · tinymodel.stream',
    description:
      'Tokens, quantization, the R2-hosted runtime, privacy and limits - how tinymodel.stream works.',
  },
  cookbook: {
    title: 'Prompt cookbook · tinymodel.stream',
    description:
      'What tiny models are good for: six tasks with a recommended model and a starter prompt.',
  },
  changelog: {
    title: 'Changelog · tinymodel.stream',
    description: 'What shipped on tinymodel.stream, from the repository history.',
  },
  pdf: {
    title: 'PDF · tinymodel.stream',
    description:
      'Read, redact and rearrange PDFs in your browser. OCRia-nano OCR runs locally; files are never uploaded.',
  },
  privacy: {
    title: 'Privacy · tinymodel.stream',
    description:
      'No cookies, no tracking, no server copy. What tinymodel.stream stores on your device, why, and how to erase it.',
  },
  terms: {
    title: 'Terms · tinymodel.stream',
    description:
      'How tinymodel.stream is offered: local tools, no account, no warranty, and the device and data cost that stays yours.',
  },
} satisfies Record<string, PageMeta>;
