import { render } from 'solid-js/web';

function About() {
  return (
    <>
      <a class="back-link" href="/">← tinymodel.stream</a>
      <h1 class="detail-name">How it works</h1>
      <p class="detail-note">
        Everything here runs in your browser. There is no backend, no API key and no account -
        the only thing that leaves your device is the request for the model and runtime files.
      </p>
      <dl class="detail-specs about-specs">
        <div>
          <dt>Tokens</dt>
          <dd>
            Models don’t read words, they read <em>tokens</em> - chunks of text a few characters
            long. A reply is generated one token at a time, which is why answers stream in.
          </dd>
        </div>
        <div>
          <dt>Quantization</dt>
          <dd>
            Open weights are usually stored at 16 bits per number. This site downloads 4-bit
            versions instead - q4f16 on WebGPU, q4 on CPU. That cuts SmolLM2 135M from roughly
            270 MB to ~118 MB, at the cost of a little accuracy.
          </dd>
        </div>
        <div>
          <dt>Why R2</dt>
          <dd>
            Cloudflare caps each deployed asset at 25 MiB, and the ONNX Runtime WebAssembly binary
            is 25.6 MiB - just over the line. It lives in an R2 bucket at assets.tinymodel.stream
            and is fetched on first use, exactly like the weights.
          </dd>
        </div>
        <div>
          <dt>Privacy</dt>
          <dd>
            Nothing you type is sent anywhere. Open DevTools while a model answers: no network
            request carries your text. Weights and runtime files download once and are cached by
            the browser.
          </dd>
        </div>
        <div>
          <dt>Read aloud</dt>
          <dd>
            The optional button on a finished answer turns text into speech with the CMU
            Pronouncing Dictionary (BSD-2-Clause) and a 0.99 MB Apache-2.0 voice model. Both load
            only after a sized consent, and the audio is made in the tab. The dictionary notice
            ships at{' '}
            <a href="/tts/CMUDICT-LICENSE">/tts/CMUDICT-LICENSE</a>.
          </dd>
        </div>
        <div>
          <dt>Proof</dt>
          <dd>
            For the PDF tools, the repository carries a script you can run yourself:{' '}
            <a
              href="https://github.com/0xtejasm/tinymodel-stream/blob/main/scripts/proof-no-upload.mjs"
              target="_blank"
              rel="noreferrer"
            >
              proof-no-upload.mjs
            </a>
            . It opens the live tool, exports a file and records zero requests carrying it:{' '}
            <code>npm run proof</code>.
          </dd>
        </div>
        <div>
          <dt>Offline</dt>
          <dd>
            A service worker caches the app shell, and the runtime and weights stay in browser
            caches after the first load. Reopen the site offline and it still works - even
            inference was verified with the network cut on a warmed device.
          </dd>
        </div>
        <div>
          <dt>Limits</dt>
          <dd>
            These are 135M-1.1B parameter models, not frontier systems. They invent facts, are
            weak at math and long documents, and don’t know recent events. The
            <a href="/#limits">honest limits</a> section spells this out.
          </dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd>
            Measured on a CPU-only test machine (no GPU): the 135M benchmark runs at about 3.9
            tokens/s (76 tokens in ~20s), a first model load takes ~8s, and an offline reload
            starts answering in ~1.4s. A WebGPU-capable device is much faster - the playground
            reports your own numbers.
          </dd>
        </div>
        <div>
          <dt>Stack</dt>
          <dd>
            Vite + TypeScript with SolidJS for interactive pages, Transformers.js v4 for inference
            in a Web Worker, a service worker for offline use, deployed as a Workers static site.
            The source is
            <a href="https://github.com/0xtejasm/tinymodel-stream" target="_blank" rel="noreferrer">
              on GitHub
            </a>
            .
          </dd>
        </div>
      </dl>
      <h2 class="mono-label about-faq-head">FAQ</h2>
      <details class="about-faq">
        <summary>Does it work offline?</summary>
        <p>
          After the first load, yes: a service worker caches the app shell and the browser caches
          the runtime and weights. Inference with the network cut has been verified.
        </p>
      </details>
      <details class="about-faq">
        <summary>Where do the models come from?</summary>
        <p>
          Hugging Face ONNX conversions of openly licensed models (Apache-2.0 among them). Every
          model in the catalog was load-tested in a browser before it was listed.
        </p>
      </details>
      <details class="about-faq">
        <summary>Is my text sent anywhere?</summary>
        <p>
          No. There is no backend and no account; the only network requests are for model and
          runtime files.
        </p>
      </details>
      <details class="about-faq">
        <summary>Does Read aloud send the answer anywhere?</summary>
        <p>
          No. The voice model and pronunciation data are fetched once into the tab, and the audio
          is synthesised on your device. Nothing you read aloud is uploaded.
        </p>
      </details>
      <details class="about-faq">
        <summary>Why are some models slower or worse?</summary>
        <p>
          Size and architecture matter more than parameter count. The measured scores on the
          model pages show a 0.5B model beating a 0.6B one - check numbers, not names.
        </p>
      </details>
    </>
  );
}

export function renderAboutPage(root: HTMLElement): void {
  // A prerendered response may already occupy the root.
  root.replaceChildren();
  render(() => <About />, root);
}
