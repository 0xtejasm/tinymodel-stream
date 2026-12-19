export interface TermsSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

/**
 * Plain-language terms, shared by the page and the prerenderer.
 *
 * This is not a hosted service and not an agent harness: the browser does the
 * work, no server receives the file, and no model output is executed against
 * the operating system. The wording says that, plus the two risks a visitor
 * actually takes on: their device's load and their data cost.
 */
export const TERMS_LEDE =
  'tinymodel.stream is a free, static website that runs its tools in your browser. These terms are short because the site does very little of its own: your device does the work, the files stay with you, and there is no account to sign. They are written in plain words, not to hide anything in boilerplate.';

export const TERMS_SECTIONS: TermsSection[] = [
  {
    heading: 'What this service is',
    paragraphs: [
      'A set of local tools: a PDF studio (view, rotate, reorder, delete, extract, redact, flatten, OCR, text extraction) and a benchmark and playground for small open models. Page operations are plain code in the tab. Text extraction and OCR download an open-source engine or model only after you see its size and press the button.',
      'It is not an agent harness and it is not a hosted service. The playground model writes text; it cannot run commands on your computer, install software, or reach files you have not opened. No server receives your document, prompt, OCR text or export.',
      'There is no account, no payment, no subscription and no stored copy on a server. No model or engine is guaranteed to stay available.',
    ],
  },
  {
    heading: 'Your device and your data cost',
    paragraphs: [
      'Model and OCR runs use your CPU or GPU. They can make the tab busy, drain the battery, warm the device, or crash a browser under memory pressure. Close the tab to stop a run. Do not start a long job on a device that cannot take the load.',
      'Model weights, the PDF engine and the OCR model are downloaded only after you see the size and choose it. If your connection is metered, that data cost is yours.',
      'The tools write new files. Keep the originals and check every export before you rely on it or send it. Do not process documents you have no right to process.',
    ],
  },
  {
    heading: 'Limits of the tools',
    paragraphs: [
      'Each task page names what its tool cannot do. Redaction flattens only marked pages; flattening removes the text layer; metadata removal covers the document information fields, not attachments, annotations or information hidden in page content. Check the export against your own requirement. These tools are not a compliance certificate, not legal advice and not a professional service.',
    ],
  },
  {
    heading: 'No warranty',
    paragraphs: [
      'The site and tools are provided as is and as available, without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose and non-infringement. There is no service level and no promise of uptime. The site may change, break or be withdrawn at any time.',
    ],
  },
  {
    heading: 'Limitation of liability',
    paragraphs: [
      'To the maximum extent permitted by applicable law, the maintainer is not liable for indirect, incidental, special, consequential or punitive damages, or for lost data, profits or goodwill, arising from the use of or inability to use the site.',
      'That includes damage to hardware, overheating, battery drain, data charges, a browser crash, and a document that still contains information you expected to be removed.',
      'Nothing in these terms excludes or limits liability that cannot be excluded or limited by law, including your mandatory consumer rights.',
    ],
  },
  {
    heading: 'Third-party software and services',
    paragraphs: [
      'The models, the ONNX runtime, the PDF parser and the OCR model are third-party open-source projects under their own licences; their terms and disclaimers apply, and each model page names its licence. Cloudflare serves the site and Hugging Face serves the files you choose to download; their terms and privacy policies apply to those requests.',
    ],
  },
  {
    heading: 'Fair use',
    paragraphs: [
      'Do not use the site to break the law or infringe someone else’s rights, and do not try to disrupt the site or other people’s use of it. There is no account to suspend; abusive traffic may be blocked at the edge. This page has no bearing on the licence of the open-source code itself, which stays under its repository licence.',
    ],
  },
  {
    heading: 'Changes, and which law applies',
    paragraphs: [
      'This page is dated. If the terms change materially, the date changes and the changelog notes it; continuing to use the site means the new terms apply. You can stop using the site at any time.',
      'These terms are governed by the laws of India, and the courts at the maintainer’s place of residence have jurisdiction, without taking away protections you have under the mandatory law of the country where you live.',
    ],
  },
  {
    heading: 'Questions',
    paragraphs: [
      'Open an issue at github.com/0xtejasm/tinymodel-stream with “terms” in the title. There is no support contract and no guaranteed response time.',
    ],
  },
];

export const TERMS_FOOT =
  'Last updated 19 December 2026. This page is a plain-language statement of how the site is offered, not legal advice; if you need certainty about liability where you live, ask a lawyer.';
