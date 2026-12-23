export interface PrivacyRow {
  what: string;
  where: string;
  why: string;
  keep: string;
}

/** The on-device storage table, shared by the page and the prerenderer. */
export const PRIVACY_ROWS: PrivacyRow[] = [
  {
    what: 'Settings',
    where: 'localStorage: theme, last model, dismissed notices, consent record',
    why: 'So the site looks and behaves the way you left it, and can remember this choice',
    keep: 'Until you delete it',
  },
  {
    what: 'Local history (optional)',
    where: 'localStorage: chats, notes, ratings, benchmark runs, evaluated replies, scores',
    why: 'Only to show your own chats and measurements back to you. Off until you allow it.',
    keep: 'Until you delete it',
  },
  {
    what: 'Downloaded models (optional)',
    where: 'Browser Cache Storage, from huggingface.co',
    why: 'So a language model you chose to download opens without downloading again',
    keep: 'Until you clear it; several models can reach about 1.5 GB',
  },
  {
    what: 'Read-aloud voice (optional)',
    where:
      'Browser Cache Storage: 0.99 MB of voice weights from huggingface.co, 0.91 MB of pronunciation data from this domain, plus the shared 26.9 MB ORT engine',
    why: 'To read a finished answer aloud, only after you press Read aloud and accept its sized notice',
    keep: 'Until you clear it',
  },
  {
    what: 'PDF engine (optional)',
    where: 'Browser Cache Storage: a 23 MB parser from this domain (about 8 MB over the network, zstd/Brotli-compressed), a 7 MB OCR model from huggingface.co',
    why: 'To read a PDF locally, including scanned pages. Only after you press download on the PDF page.',
    keep: 'Until you turn it off; the OCR model licence is shown before download',
  },
  {
    what: 'PDFs you open (optional tool)',
    where: 'Memory only. Never uploaded, never written to storage.',
    why: 'To read and re-arrange pages locally',
    keep: 'Until you close or reload the tab',
  },
  {
    what: 'Request metadata',
    where: 'Cloudflare, our static host: IP address and standard request headers',
    why: 'To serve the page, keep it online and stop abuse',
    keep: 'Per Cloudflare’s own retention policy',
  },
];

export const PRIVACY_LEDE =
  'tinymodel.stream has no accounts, no analytics and no server that stores what you type. Models and PDFs are processed in your browser. The only data this site can keep is on your own device, and you decide how much of it exists.';
