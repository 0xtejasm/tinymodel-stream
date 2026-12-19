export interface LocalTask {
  slug: string;
  nav: string;
  h1: string;
  title: string;
  description: string;
  lede: string;
  ctaLabel: string;
  time: string;
  engine: 'reader' | 'none';
  engineNote: string;
  steps: string[];
  limits: string[];
  faqs: { q: string; a: string }[];
  related: string[];
}

/**
 * Search-intent pages for work that already runs in the PDF studio. Each page
 * describes only what the shipped tool does, names the download cost before it
 * is paid, and links back to the tool. No page downloads anything on load.
 */
export const TASKS: LocalTask[] = [
  {
    slug: 'redact-pdf',
    nav: 'Redact a PDF',
    h1: 'Redact a PDF without uploading it',
    title: 'Redact a PDF without uploading it · tinymodel.stream',
    description:
      'Black out names, account numbers and other sensitive text in a PDF entirely in your browser. The file is never uploaded, and the covered text is removed from the export.',
    lede: 'Black out names, account numbers and anything else that must not travel with the file. The PDF opens in this tab, you drag a box over each item, and the export rebuilds that page as an image with the box burned in, so the hidden text cannot be selected.',
    ctaLabel: 'Open a PDF to redact',
    time: 'No account · no reading engine needed',
    engine: 'none',
    engineNote: 'Page edits use code already in the page, so there is no engine download before you start.',
    steps: [
      'Open the PDF in the local reader. It stays in this tab; the page never makes a request with the file.',
      'Turn on Redact, then drag a box over each name, number or paragraph that must go.',
      'Export a new PDF. The redacted page is rebuilt as an image with the boxes burned in, and the text layer for that page is dropped.',
      'Open the export in a second viewer and try to select the hidden text before you send it.',
    ],
    limits: [
      'The export is a new file. Your original PDF on disk is not modified, so keep it if you need an unredacted copy.',
      'For a scan with no text layer, a box hides the pixels. Check the exported page in another viewer before relying on it.',
      'This is a file tool, not legal advice or a compliance certification. Verify the output against your own requirement.',
    ],
    faqs: [
      {
        q: 'Is the PDF uploaded anywhere?',
        a: 'No. The file is read in the tab. The only network requests the PDF page makes are for the optional reading engine, and redaction does not need it.',
      },
      {
        q: 'Does redaction remove the text or just cover it?',
        a: 'It rebuilds the page as an image with the box burned in and drops that page’s text layer, so selecting the export does not reveal the hidden text. The original file is untouched.',
      },
      {
        q: 'Does it work on scanned documents?',
        a: 'Yes, you can draw boxes over a scan. There is no text layer to remove, so the box covers the pixels. Check the export in another viewer.',
      },
    ],
    related: ['extract-text-from-pdf', 'split-pdf-pages', 'read-pdf-offline', 'remove-pdf-metadata'],
  },
  {
    slug: 'ocr-scanned-pdf',
    nav: 'OCR a scanned PDF',
    h1: 'OCR a scanned PDF in your browser',
    title: 'OCR a scanned PDF in your browser · tinymodel.stream',
    description:
      'Turn a scanned PDF into selectable text with OCRia-nano running in your browser. The scan is never uploaded. The OCR model is a one-time 7 MB download.',
    lede: 'A scan is a picture, not text. OCRia-nano reads that picture in a worker on this device and gives you selectable text you can copy or download as Markdown. The scan never leaves the tab.',
    ctaLabel: 'Open a scan to OCR',
    time: 'One-time engine download · 15 MB wire, 30 MB on disk',
    engine: 'reader',
    engineNote:
      'The reader engine is a one-time download: about 15 MB over the network (23 MB parser plus the 7 MB OCR model), 30 MB on disk, then cached.',
    steps: [
      'Open the scanned PDF, up to 60 MB. The page reads it locally.',
      'Allow the one-time engine download. It is sized before it starts and cached for later visits.',
      'Choose a page and run OCR. The 7 MB Latin OCR model reads the page image in a worker.',
      'Copy the text, or download it as Markdown or plain text and correct the errors before you use it.',
    ],
    limits: [
      'The bundled OCRia-nano model is for Latin-script text. It is not a multilingual OCR system.',
      'Handwriting, faint scans and complex layouts produce errors. Always check names, numbers and dates against the page.',
      'OCR runs page by page on your device, so a long scan takes time on a CPU-only machine.',
    ],
    faqs: [
      {
        q: 'Is OCR done on my device?',
        a: 'Yes. The page image is passed to a worker in the same tab. No image or text is sent to a server.',
      },
      {
        q: 'How large is the download?',
        a: 'About 15 MB over the network the first time: a 23 MB WebAssembly parser compressed by the CDN plus the 7 MB OCR model. It takes about 30 MB on disk. Both are cached after that.',
      },
      {
        q: 'Can I OCR just one page?',
        a: 'Yes. OCR is offered per page, and you can stop it while it runs. The rest of the document is not processed.',
      },
    ],
    related: ['extract-text-from-pdf', 'redact-pdf', 'read-pdf-offline', 'ocr-invoice-offline'],
  },
  {
    slug: 'extract-text-from-pdf',
    nav: 'Extract text',
    h1: 'Extract text from a PDF locally',
    title: 'Extract text from a PDF locally · tinymodel.stream',
    description:
      'Copy text out of a PDF, page by page, or save the whole document as Markdown or plain text. Parsing happens in your browser; the PDF is never uploaded.',
    lede: 'Pull the text layer out of a PDF, page by page, and copy it or save it as Markdown or plain text. The parser runs in a worker in this tab, so the document never goes to a server.',
    ctaLabel: 'Open a PDF to extract text',
    time: 'One-time engine download · 15 MB wire, 30 MB on disk',
    engine: 'reader',
    engineNote:
      'The parser is a one-time download: about 8 MB over the network for the 23 MB engine, 23 MB on disk, then cached. Scanned pages need the separate 7 MB OCR model.',
    steps: [
      'Open the PDF, up to 60 MB. The first page renders while the parser loads.',
      'Allow the one-time parser download. It is sized before it starts and cached after the first use.',
      'Read the text panel, copy a single page, or download the document as .md or .txt.',
      'If a page is a scan, run the separate OCR step to create text for it first.',
    ],
    limits: [
      'Extraction reads the PDF text layer. A scan has none until you run OCR.',
      'Reading order is approximated. Multi-column pages and tables can come out in a different order than the printed page.',
      'The parser does not turn tables into spreadsheet cells or preserve every font and layout detail.',
    ],
    faqs: [
      {
        q: 'Where does the extracted text go?',
        a: 'Nowhere until you copy or download it. The text is produced in the tab and is not sent to a server.',
      },
      {
        q: 'Why is there a download before extraction?',
        a: 'The parser is about 23 MB of WebAssembly. The site asks first, shows the network and disk size, and caches it for later documents.',
      },
      {
        q: 'Can it read a scanned page?',
        a: 'Not without OCR. The reader detects that a page has no text layer and offers the 7 MB OCR model as a separate step.',
      },
    ],
    related: ['ocr-scanned-pdf', 'redact-pdf', 'split-pdf-pages'],
  },
  {
    slug: 'read-pdf-offline',
    nav: 'Read offline',
    h1: 'Read a PDF offline in your browser',
    title: 'Read a PDF offline in your browser · tinymodel.stream',
    description:
      'Cache the local PDF reader once, then open and read PDFs with the network off. No account, no server copy, and no request carries your document.',
    lede: 'After one visit, the reader, its engine and the app shell are cached on your device. Open a PDF on a plane or with the network off. The file never needs to reach a server because it never does.',
    ctaLabel: 'Cache the reader and open a PDF',
    time: 'One-time engine download · 15 MB wire, 30 MB on disk',
    engine: 'reader',
    engineNote:
      'The first visit downloads the reader engine: about 15 MB over the network, 30 MB on disk. After that the page and engine work offline.',
    steps: [
      'Visit the PDF page once and allow the engine download.',
      'Let the page finish caching. The service worker stores the app shell; the browser keeps the engine files.',
      'Turn off the network, then reopen the site or the installed app.',
      'Open a PDF from your device and use the same reading, page and export tools.',
    ],
    limits: [
      'The first use needs a connection for the engine and app shell. Offline support starts after that.',
      'Clearing site data or the browser cache removes the offline copy; the next visit downloads it again.',
      'Your PDF files are not stored by the site. They are opened into memory in the tab and are not kept after you close it.',
    ],
    faqs: [
      {
        q: 'Does it really work with no network?',
        a: 'Yes, after the first load. The service worker caches the shell and the browser caches the engine; inference and document work then run locally.',
      },
      {
        q: 'Is my PDF saved on the site?',
        a: 'No. The site stores the app shell and engine, not your documents. A file you open lives in the tab and is released when you close it.',
      },
      {
        q: 'How much space does the offline copy take?',
        a: 'About 30 MB on disk for the reader engine, plus the small app shell. Your browser may report the cache under site data.',
      },
    ],
    related: ['extract-text-from-pdf', 'ocr-scanned-pdf', 'redact-pdf'],
  },
  {
    slug: 'split-pdf-pages',
    nav: 'Split pages',
    h1: 'Split a PDF or export selected pages',
    title: 'Split a PDF or export selected pages · tinymodel.stream',
    description:
      'Keep the pages you need and drop the rest. Select, reorder, rotate or delete pages and export a new PDF, all in your browser. No upload and no reading engine.',
    lede: 'Keep the pages you need and drop the rest. Tick a selection, reorder or rotate pages if the scan came in sideways, then export a new PDF. The original file on your disk is untouched.',
    ctaLabel: 'Open a PDF to split',
    time: 'No account · no reading engine needed',
    engine: 'none',
    engineNote: 'Page operations use code already in the page, so there is no engine download before you start.',
    steps: [
      'Open the PDF, up to 60 MB. Thumbnails render in the tab.',
      'Tick the pages to keep, or use the current page for a single-page export.',
      'Reorder, rotate or delete pages if the document needs it.',
      'Export all pages or just the selection. A new PDF downloads from this tab.',
    ],
    limits: [
      'The export writes a new file. Your original is not modified or replaced.',
      'This is a one-selection export, not a batch splitter that produces many files in one run.',
      'Some links, form fields or bookmarks may not survive a page rewrite. Check the exported copy.',
    ],
    faqs: [
      {
        q: 'Is the PDF uploaded to split it?',
        a: 'No. Pages are copied and written into a new PDF in the tab. No request carries the file.',
      },
      {
        q: 'Do I need to download the reading engine?',
        a: 'No. Splitting, reordering, rotating and deleting use code already in the page. The engine is only for text and OCR.',
      },
      {
        q: 'Can I export just one page?',
        a: 'Yes. Choose the current page or tick individual pages, then export the selection.',
      },
    ],
    related: ['redact-pdf', 'extract-text-from-pdf', 'read-pdf-offline'],
  },
  {
    slug: 'remove-pdf-pages',
    nav: 'Remove pages',
    h1: 'Remove pages from a PDF without uploading it',
    title: 'Remove pages from a PDF · tinymodel.stream',
    description:
      'Delete blank, duplicate or unwanted pages from a PDF in your browser, then export the rest as a new file. No upload, no account and no reading engine.',
    lede: 'Delete the pages you do not want and export the rest as a new PDF. The file is opened in this tab, the page list is edited in memory, and no request carries the document. The original on your disk is untouched.',
    ctaLabel: 'Open a PDF to remove pages',
    time: 'No account · no reading engine needed',
    engine: 'none',
    engineNote: 'Page edits use code already in the page, so there is no engine download before you start.',
    steps: [
      'Open the PDF, up to 60 MB. Thumbnails render in the tab so you can see which page is which.',
      'Select a page and press its Delete (trash) button. It leaves the working copy, not the file on your disk.',
      'Repeat for every page to drop. Use Discard changes to restore the original page order before exporting.',
      'Press Export all pages. A new PDF with the remaining pages downloads from this tab.',
    ],
    limits: [
      'The export is a new file. The original PDF is not modified, so keep it if you may need the removed pages later.',
      'Changes live in memory until you export. Reloading or closing the tab discards them.',
      'The remaining pages are renumbered. Links, form fields or bookmarks may not survive a page rewrite; check the new file.',
      'A PDF needs at least one page, so the tool refuses to remove the last one.',
    ],
    faqs: [
      {
        q: 'Is the PDF uploaded to remove pages?',
        a: 'No. Deleting a page changes a list in the tab. The export writes a new PDF on your device; no request carries the file.',
      },
      {
        q: 'Do I need to download the reading engine?',
        a: 'No. Deleting pages uses code already in the page. The engine is only for text extraction and OCR.',
      },
      {
        q: 'Can I undo a deletion?',
        a: 'Before exporting, Discard changes restores the original page order. After export, your original file on disk is unchanged, so reopen it to start over.',
      },
    ],
    related: ['split-pdf-pages', 'redact-pdf', 'extract-text-from-pdf'],
  },
  {
    slug: 'rotate-pdf-pages',
    nav: 'Rotate & reorder',
    h1: 'Rotate and reorder PDF pages without uploading it',
    title: 'Rotate and reorder PDF pages · tinymodel.stream',
    description:
      'Straighten sideways pages and put pages in a different order in your browser, then export a new PDF. No upload, no account and no reading engine.',
    lede: 'Turn a sideways or upside-down page upright and drag pages into a different running order. The PDF opens in this tab, the edits stay in memory, and the export writes a new file. The original on your disk is not touched.',
    ctaLabel: 'Open a PDF to rotate and reorder',
    time: 'No account · no reading engine needed',
    engine: 'none',
    engineNote: 'Page rotation and reordering use code already in the page, so there is no engine download before you start.',
    steps: [
      'Open the PDF, up to 60 MB. Thumbnails render in this tab so you can see which page is which.',
      'To rotate, select a page and press Rotate left or Rotate right. Press twice for a half turn; the thumbnail turns with it.',
      'To reorder, drag a page card in the rail to its new place, or use the Move page left and right arrows on the selected page.',
      'Press Export all pages. A new PDF in the new order, with the rotations applied, downloads from this tab.',
    ],
    limits: [
      'The export is a new file. The original PDF is not modified, so keep it if you may need the old order later.',
      'Changes live in memory until you export. Reloading or closing the tab, or pressing Discard changes, restores the original order and rotation.',
      'Rotation is applied on export. A quarter turn swaps the page width and height in the new file.',
      'The remaining pages are renumbered. Links, form fields or bookmarks may not survive a page rewrite; check the new file.',
    ],
    faqs: [
      {
        q: 'Is the PDF uploaded to rotate or reorder pages?',
        a: 'No. Rotation and order are lists held in the tab. The export writes a new PDF on your device; no request carries the file.',
      },
      {
        q: 'Do I need to download the reading engine?',
        a: 'No. Rotating and reordering use code already in the page. The engine is only for text extraction and OCR.',
      },
      {
        q: 'Does rotating a page move a redaction box off the text?',
        a: 'No. A box drawn before rotating is rotated with its page, so it still covers the same words when the page is exported.',
      },
    ],
    related: ['remove-pdf-pages', 'split-pdf-pages', 'redact-pdf'],
  },
  {
    slug: 'extract-pdf-pages',
    nav: 'Extract pages',
    h1: 'Extract pages from a PDF without uploading it',
    title: 'Extract pages from a PDF · tinymodel.stream',
    description:
      'Pull the pages you need out of a large PDF and save them as a smaller file, in your browser. No upload, no account and no reading engine.',
    lede: 'Tick the pages you want and export only those into a new, smaller PDF. The file opens in this tab, the ticks stay in memory, and the export is written on your device. The original on your disk is not touched.',
    ctaLabel: 'Open a PDF to extract pages',
    time: 'No account · no reading engine needed',
    engine: 'none',
    engineNote: 'Selecting and exporting pages uses code already in the page, so there is no engine download before you start.',
    steps: [
      'Open the PDF, up to 60 MB. Thumbnails render in this tab so you can find the pages you need.',
      'Tick the checkbox under each page card to include. The Export panel counts them as "ticked".',
      'Or select one page and press Extract this page to save just that page.',
      'Press Export N ticked. A new PDF with only those pages, in the order shown, downloads from this tab.',
    ],
    limits: [
      'The export is a new file. The original PDF is not modified, so keep it if you may need the other pages later.',
      'Only ticked pages are written. Untick everything and the "Export N ticked" button disappears.',
      'Ticked pages keep their rotation and redactions; the extracted file is not a plain copy of the bytes.',
      'Ticks live in memory. Reloading, closing the tab, or pressing Discard changes clears them.',
      'Links, form fields or bookmarks may not survive a page rewrite; check the new file.',
    ],
    faqs: [
      {
        q: 'Is the PDF uploaded to extract pages?',
        a: 'No. Ticking a page changes a list in the tab. The export writes a new PDF on your device; no request carries the file.',
      },
      {
        q: 'Do I need to download the reading engine?',
        a: 'No. Selecting and exporting pages uses code already in the page. The engine is only for text extraction and OCR.',
      },
      {
        q: 'Does a page I ticked keep its rotation or redaction?',
        a: 'Yes. The export applies the rotation you set and burns in any redaction boxes, so the extracted page matches what the tab shows.',
      },
    ],
    related: ['split-pdf-pages', 'remove-pdf-pages', 'rotate-pdf-pages'],
  },
  {
    slug: 'ocr-invoice-offline',
    nav: 'OCR an invoice',
    h1: 'OCR an invoice offline without uploading it',
    title: 'OCR an invoice offline · tinymodel.stream',
    description:
      'Turn a scanned invoice into selectable text on your device, then copy it or download Markdown or plain text. The invoice is never uploaded; the OCR model is a one-time 7 MB download.',
    lede: 'An invoice is a scan full of numbers, and the numbers are the part you cannot retype wrong. OCRia-nano reads the page in a worker on this device and gives you text you can copy or download. The invoice never leaves the tab, and the line items still have to be checked against the page by eye.',
    ctaLabel: 'Open a scanned invoice',
    time: 'One-time engine download · 15 MB wire, 30 MB on disk',
    engine: 'reader',
    engineNote:
      'The reader engine is a one-time download: about 15 MB over the network (23 MB parser plus the 7 MB OCR model), 30 MB on disk, then cached.',
    steps: [
      'Open the scanned invoice, up to 60 MB. If the PDF already has a text layer, the page reads it locally and OCR is not needed.',
      'Allow the one-time engine download when the page offers it. It is sized before it starts and cached for later visits.',
      'On a page with no usable text, press Run OCR · 7 MB, or OCR the scans in the document. Each page takes about 1–4 seconds on a CPU.',
      'Check every total, tax line and invoice number against the image, then Copy the text or download it as .md or .txt.',
    ],
    limits: [
      'The bundled OCRia-nano model reads Latin script only. Other scripts are outside what this tool can do.',
      'This is text extraction, not invoice parsing. It does not build a line-item table, a CSV or an accounting entry, and the reading order of a complex layout may not match the printed one.',
      'Faint scans, stamps, handwriting and coloured backgrounds produce errors. Treat the OCR output as a draft and verify the numbers.',
      'The text view covers the first 100 pages of a document; page editing and export cover all of them.',
      'OCR runs page by page on your device. A long invoice takes seconds per page and is not sent anywhere.',
    ],
    faqs: [
      {
        q: 'Is the invoice uploaded to OCR it?',
        a: 'No. The page image is passed to a worker in the same tab. No image, text or number is sent to a server.',
      },
      {
        q: 'Does it extract invoice fields or export a CSV?',
        a: 'No. It returns the text it reads, which you can copy or download as Markdown or plain text. Line items and totals still need checking against the page.',
      },
      {
        q: 'How large is the download?',
        a: 'About 15 MB over the network the first time: a 23 MB WebAssembly parser compressed by the CDN plus the 7 MB OCR model. It takes about 30 MB on disk and is cached after that.',
      },
    ],
    related: ['ocr-scanned-pdf', 'extract-text-from-pdf', 'split-pdf-pages'],
  },
  {
    slug: 'redact-pdf-court-filing',
    nav: 'Redact for filing',
    h1: 'Redact a PDF for a court filing without uploading it',
    title: 'Redact a PDF for a court filing · tinymodel.stream',
    description:
      'Black out sealed names, addresses and account numbers before a filing, with the text under each box removed rather than covered. The file stays in your browser; inspect the export before you file it.',
    lede: 'A filing redaction has to survive someone selecting the page. Here the page you mark becomes an image with the covered text gone from the file, not a black rectangle over selectable words. The PDF never leaves this tab. What this cannot do is decide what is confidential or certify that your court will accept the result; that is still your check.',
    ctaLabel: 'Open a PDF to redact',
    time: 'No account · no reading engine needed',
    engine: 'none',
    engineNote: 'Redaction uses the renderer already in the page, so there is no engine download before you start.',
    steps: [
      'Open the PDF, up to 60 MB. Every page is rendered from the bytes in this tab.',
      'Select a page, press Redact, and drag a box over each name, address or number that must not be filed as text.',
      'Repeat on every page that needs it. Undo box and Clear page fix a mistake before export; boxes follow the page if you rotate it.',
      'Press Export all pages, or tick only the pages to file. Marked pages are flattened; the new PDF downloads from this tab.',
    ],
    limits: [
      'This is not legal advice and not a compliance certificate. Court rules differ; inspect the exported file and follow the filing instructions you were given.',
      'Only a page with at least one box is flattened. A page you leave unmarked keeps its selectable text, so check the whole document, not just the marked pages.',
      'A flattened page is an image at about 144 dpi. Very small print can soften; read the export at 100% before filing.',
      'The export is a new PDF with no Title, Author, Subject, Keywords, Producer, Creator or dates written into it. Attachments or annotations on unmarked pages may still travel with the file, so this is not a complete metadata scrubber.',
      'Comments, annotations or attachments on unmarked pages may survive the rewrite. Open the export in a viewer that lists annotations before relying on it.',
    ],
    faqs: [
      {
        q: 'Is the text under the box really removed?',
        a: 'Yes, on a marked page. The page is rendered to an image and the original text operators are not written, so selecting the export cannot reveal what was covered. A page with no box is copied and keeps its text.',
      },
      {
        q: 'Is the result ready to file?',
        a: 'That is your call. The tool removes covered text from marked pages, but it cannot know your court rules, your protective order or what else in the document is sensitive. Inspect every page of the export before filing.',
      },
      {
        q: 'Does it strip the document metadata?',
        a: 'The new file has no Title, Author, Subject, Keywords, Producer, Creator or dates. What it does not promise is everything else: attachments or annotations on copied pages may still carry information. Treat metadata as something to inspect, not something this tool fully scrubs.',
      },
    ],
    related: ['redact-pdf', 'extract-pdf-pages', 'split-pdf-pages', 'remove-pdf-metadata'],
  },
  {
    slug: 'flatten-pdf-before-sharing',
    nav: 'Flatten a PDF',
    h1: 'Flatten a PDF before sharing without uploading it',
    title: 'Flatten a PDF before sharing · tinymodel.stream',
    description:
      'Turn every page of a PDF into an image so the file carries no selectable text, in your browser. No upload, no account, no reading engine; the file gets larger.',
    lede: 'Sometimes a document should travel as pictures, not as editable text. Tick Flatten every page and the export writes each page as an image, so nothing in it can be selected, searched or copied. The PDF never leaves this tab. Flattening is not redaction: whatever is visible on the page is still visible in the image.',
    ctaLabel: 'Open a PDF to flatten',
    time: 'No account · no reading engine needed',
    engine: 'none',
    engineNote: 'Flattening uses the renderer already in the page, so there is no engine download before you start.',
    steps: [
      'Open the PDF, up to 60 MB. Every page is rendered from the bytes in this tab.',
      'Make any page edits first: rotate, reorder, delete or redact. Flattening happens at export, after those edits.',
      'In the Export panel, tick Flatten every page. The note under it says the file will get larger.',
      'Press Export all pages, or export only the ticked ones. Each exported page is an image in a new PDF.',
    ],
    limits: [
      'A flattened page has no text layer: you cannot select, search or copy its words, and a screen reader gets an image unless it runs its own OCR.',
      'The file gets much larger, because every page becomes a PNG. A 40-page document can grow several times over.',
      'Pages are rendered at about 144 dpi. Very small print can soften; read the export at 100% before sending it.',
      'This is not redaction. A flattened page still shows everything that was visible, so box anything sensitive with Redact before exporting.',
      'The export is a new PDF with no Title, Author, Subject, Keywords, Producer, Creator or dates written into it. Attachments or annotations on copied pages may still carry information, so this is not a complete metadata scrubber.',
    ],
    faqs: [
      {
        q: 'Is the PDF uploaded to flatten it?',
        a: 'No. Each page is rendered to an image in the tab and written into a new file on your device. No request carries the document.',
      },
      {
        q: 'Does flattening remove hidden or invisible text?',
        a: 'On a flattened page, yes: the page is an image, so every text operator is gone, including an invisible OCR layer. Text that is visible on the page is still visible as pixels, which is why flattening is not redaction.',
      },
      {
        q: 'Do I need to download the reading engine?',
        a: 'No. Flattening uses the renderer already in the page. The engine is only for text extraction and OCR.',
      },
    ],
    related: ['redact-pdf', 'split-pdf-pages', 'extract-pdf-pages', 'remove-pdf-metadata'],
  },
  {
    slug: 'remove-pdf-metadata',
    nav: 'Remove PDF metadata',
    h1: 'Remove PDF metadata without uploading it',
    title: 'Remove PDF metadata without uploading it · tinymodel.stream',
    description:
      'Open a PDF and export a fresh copy with no Title, Author, Subject, Keywords, Producer, Creator or dates in it, in your browser. The file is never uploaded and no reading engine is needed.',
    lede: 'Open the PDF in this tab and export it. The export is a new document assembled from the pages, so the original Title, Author, Subject, Keywords, Producer, Creator and dates are not carried over. The file never leaves this tab; you get a new PDF on your device and the original on disk stays as it was.',
    ctaLabel: 'Open a PDF to export a clean copy',
    time: 'No account · no reading engine needed',
    engine: 'none',
    engineNote: 'The export uses code already in the page, so there is no engine download before you start.',
    steps: [
      'Open the PDF, up to 60 MB. It is read in this tab; no request carries the document.',
      'Leave the pages as they are, or rotate, reorder, delete or redact them first. Exporting always builds a new file.',
      'Press Export all pages, or export only the ticked pages.',
      'Check the new file in another viewer: Properties or Get Info should show no Title, Author or Producer from the original.',
    ],
    limits: [
      'It removes the document information fields only: Title, Author, Subject, Keywords, Producer, Creator, creation date and modification date. It is not a full metadata audit.',
      'Attachments or annotations on copied pages may still carry information, so this is not a complete scrubber. Inspect the export if the file must be anonymous.',
      'The export is a new file. The original on disk keeps its metadata until you delete or replace it.',
      'A flattened page is an image and carries no text or document fields, but it is also no longer searchable; flattening is a separate choice from removing metadata.',
    ],
    faqs: [
      {
        q: 'Which metadata is removed?',
        a: 'The new file has no document Info dictionary: no Title, Author, Subject, Keywords, Producer, Creator, CreationDate or ModDate. A fast check loads an export with metadata updates disabled and asserts the trailer has no Info reference and every getter is undefined.',
      },
      {
        q: 'Is the PDF uploaded to do this?',
        a: 'No. The file is parsed and rebuilt in this tab. The PDF page only fetches the optional reading engine, and this export does not need it. No request carries the document.',
      },
      {
        q: 'Does this remove metadata hidden inside the pages?',
        a: 'Not necessarily. It removes the document information fields. Attachments or annotations on copied pages may still travel with the file, and a PDF can carry information the page never shows. Inspect the export if it must be anonymous.',
      },
    ],
    related: ['flatten-pdf-before-sharing', 'redact-pdf', 'redact-pdf-court-filing'],
  },
];

export const taskBySlug = (slug: string): LocalTask | undefined =>
  TASKS.find((task) => task.slug === slug);

export const TASK_INDEX_TITLE = 'Local PDF tasks · tinymodel.stream';
export const TASK_INDEX_DESCRIPTION =
  'Twelve PDF jobs that run entirely in your browser: redact a page or a filing, flatten, remove document metadata, OCR a scan or an invoice, extract text, pull or remove pages, rotate and reorder, split pages, and read offline. No uploads, no account.';
export const TASK_INDEX_LEDE =
  'Twelve document jobs that run in this tab: redact a page or a filing, flatten, remove document metadata, OCR a scan or an invoice, extract text, pull or remove pages, rotate and reorder, split pages, and read offline. No account, no server copy, and no request carries your PDF.';
export const TASK_INDEX_FINE =
  'Text and OCR need a one-time reader engine: about 15 MB over the network, 30 MB on disk. Page edits, flattening, extraction, removals, rotation and splits need no engine.';
