import { For } from 'solid-js';
import { render } from 'solid-js/web';
import { openPrivacy } from './consent-store';

const ROWS: { what: string; where: string; why: string; keep: string }[] = [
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
    keep: 'Per Cloudflare\u2019s own retention policy',
  },
];

function Privacy() {
  return (
    <div class="privacy-page">
      <a class="back-link" href="/">
        ← tinymodel.stream
      </a>
      <h1>Privacy, in plain words</h1>
      <p class="privacy-lede">
        tinymodel.stream has no accounts, no analytics and no server that stores what you type.
        Models and PDFs are processed in your browser. The only data this site can keep is on your
        own device, and you decide how much of it exists.
      </p>

      <div class="privacy-actions">
        <button class="btn primary" type="button" onClick={openPrivacy}>
          Manage local data
        </button>
        <a class="btn ghost" href="/about">
          How it works
        </a>
      </div>

      <h2>The short version</h2>
      <ul class="privacy-list">
        <li>
          <strong>No cookies.</strong> The site does not set a single cookie. The first-run notice
          you may see is about storage on this device, not cookies; there is no cookie banner
          because there is nothing of that kind to consent to.
        </li>
        <li>
          <strong>No tracking.</strong> No analytics, advertising, fingerprinting or third-party
          scripts. Fonts, icons and images are served from this domain.
        </li>
        <li>
          <strong>Optional storage is off until you choose.</strong> Chats, ratings, notes and
          benchmark history are saved only after you allow local history. Model weights are stored only when
          you tick storage on a download and press the button. The PDF engine is a separate
          download with its own record of consent.
        </li>
        <li>
          <strong>Withdrawal is a switch.</strong> Turning a category off in{' '}
          <button class="link-btn" type="button" onClick={openPrivacy}>
            Privacy &amp; local data
          </button>{' '}
          deletes what that category held, immediately.
        </li>
      </ul>

      <h2>What is processed, where, and for how long</h2>
      <div class="table-wrap">
        <table class="privacy-table">
          <thead>
            <tr>
              <th scope="col">What</th>
              <th scope="col">Where it lives</th>
              <th scope="col">Why</th>
              <th scope="col">How long</th>
            </tr>
          </thead>
          <tbody>
            <For each={ROWS}>
              {(row) => (
                <tr>
                  <th scope="row">{row.what}</th>
                  <td>{row.where}</td>
                  <td>{row.why}</td>
                  <td>{row.keep}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>

      <h2>Who is responsible</h2>
      <p>
        tinymodel.stream is an independent, open-source project maintained by the author of{' '}
        <a href="https://github.com/0xtejasm/tinymodel-stream" target="_blank" rel="noreferrer">
          github.com/0xtejasm/tinymodel-stream
        </a>
        . For questions, access requests or grievances, open an issue in that repository with
        “privacy” in the title. There is no data protection officer because there is no
        organisation collecting personal data on a server; the maintainer handles privacy
        requests directly.
      </p>

      <h2>Your rights</h2>
      <p>
        Under India’s Digital Personal Data Protection Act, 2023 you have the right to access,
        correct and erase your personal data, to withdraw consent, to grievance redressal, and to
        nominate someone to exercise your rights. Because your data never leaves your device, you
        can exercise most of these directly:
      </p>
      <ul class="privacy-list">
        <li>
          <strong>Access and portability:</strong> the data is in this browser’s local storage and
          cache. “Copy diagnostics” in the playground exports a plain-text summary you can keep.
        </li>
        <li>
          <strong>Correction:</strong> edit or reset notes, ratings and benchmark entries on the
          model page, or clear them from the privacy panel.
        </li>
        <li>
          <strong>Erasure:</strong> delete one category, or every trace of the site, from{' '}
          <button class="link-btn" type="button" onClick={openPrivacy}>
            Privacy &amp; local data
          </button>
          . Withdrawing consent deletes the data it covered.
        </li>
        <li>
          <strong>Nomination:</strong> there is no account to nominate against. Someone you trust
          can exercise these rights by using this browser profile, or by erasing the site’s
          storage from it.
        </li>
        <li>
          <strong>Grievance:</strong> open an issue in the repository. If you are not satisfied,
          you may complain to the Data Protection Board of India.
        </li>
      </ul>

      <h2>Processors and third parties</h2>
      <p>
        The site is served as static files by <strong>Cloudflare</strong>, which processes request
        metadata such as your IP address to deliver the site and protect it from abuse. When you
        choose to download model weights, a PDF engine or an OCR model, your browser requests
        those files directly from <strong>Hugging Face</strong>, which therefore sees your IP
        address and the file requested. No other third party is involved, and neither processor
        receives the text you type or the documents you open: PDF bytes never leave the tab.
      </p>
      <p class="privacy-links">
        <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noreferrer">
          Cloudflare privacy policy
        </a>
        <a href="https://huggingface.co/privacy" target="_blank" rel="noreferrer">
          Hugging Face privacy policy
        </a>
      </p>
      <p>
        Cloudflare and Hugging Face operate globally, so request metadata may be processed outside
        India. The site itself has no server-side store to transfer. Cloudflare may set a
        strictly necessary security cookie if it challenges a request; the site sets none of its
        own.
      </p>

      <h2>Children</h2>
      <p>
        This is a developer tool, not a service for children. It is not directed at anyone under
        18, and the site does not knowingly process children’s data. Do not use it if you are
        under 18.
      </p>

      <h2>Security and retention</h2>
      <p>
        The site is served over HTTPS, runs no server-side application, and stores data only in
        your browser’s sandbox. Anyone with access to your unlocked device can read that storage,
        so use your device’s own lock and profile controls. We keep nothing to retain: if you
        erase local data, the copy on your device is gone.
      </p>

      <h2>Changes</h2>
      <p>
        The notice is versioned with the consent record. If the way the site handles data changes,
        the version is raised and you are asked again. The current version is 1, last updated 13
        December 2026.
      </p>

      <h2>Model and OCR licences</h2>
      <p>
        The language models are published under their own open-weight licences, listed on each
        model page. The optional PDF OCR model is OCRia-nano by LlamaIndex. Its weights use a
        modified Open RAIL-M licence: free for projects under $2M in revenue or funding, and not
        for building a competing OCR product. The licence is shown before the download starts.
      </p>

      <p class="privacy-foot">
        This page describes what the code actually does. It is written to align with the DPDP Act,
        2023, but it is not legal advice.
      </p>
    </div>
  );
}

export function renderPrivacyPage(root: HTMLElement): void {
  render(() => <Privacy />, root);
}
