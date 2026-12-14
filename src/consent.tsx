import { createEffect, createSignal, onCleanup, onMount, Show } from 'solid-js';
import { render } from 'solid-js/web';
import {
  allowPdfEngine,
  canStoreActivity,
  canStoreModels,
  canUsePdfEngine,
  chooseAllow,
  chooseEssential,
  consent,
  eraseActivity,
  eraseEverything,
  forgetPdfEngine,
  formatBytes,
  hasChosen,
  modelBytes,
  pdfEngineBytes,
  setActivity,
  setModelStorage,
  storageEstimate,
} from './consent-store';

type ConfirmTarget = 'activity' | 'models' | 'all' | null;

function Toggle(props: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      class="switch"
      role="switch"
      aria-checked={props.on ? 'true' : 'false'}
      aria-label={props.label}
      onClick={() => props.onChange(!props.on)}
    >
      <span class="switch-knob" aria-hidden="true" />
    </button>
  );
}

function Consent() {
  const [dialog, setDialog] = createSignal<HTMLDialogElement>();
  const [usage, setUsage] = createSignal<{ usage: number; quota: number } | null>(null);
  const [weights, setWeights] = createSignal(0);
  const [engine, setEngine] = createSignal(0);
  const [status, setStatus] = createSignal('');
  const [confirming, setConfirming] = createSignal<ConfirmTarget>(null);
  let armedTimer = 0;

  const refresh = (): void => {
    void (async () => {
      setUsage(await storageEstimate());
      setWeights(await modelBytes());
      setEngine(await pdfEngineBytes());
    })();
  };

  const open = (): void => {
    setStatus('');
    setConfirming(null);
    refresh();
    dialog()?.showModal();
  };

  window.addEventListener('tinymodel:open-privacy', open);
  document.addEventListener('click', (event) => {
    const trigger = (event.target as Element | null)?.closest('[data-open-privacy]');
    if (!trigger) return;
    event.preventDefault();
    open();
  });

  const arm = (target: Exclude<ConfirmTarget, null>, question: string): void => {
    window.clearTimeout(armedTimer);
    if (confirming() === target) {
      setConfirming(null);
      if (target === 'activity') {
        eraseActivity();
        setStatus('Local history deleted.');
      } else if (target === 'models') {
        void (async () => {
          const before = weights();
          await setModelStorage(false);
          setStatus(`Deleted ${formatBytes(before)} of model weights.`);
          refresh();
        })();
      } else {
        setStatus('Deleting every trace of this site…');
        void eraseEverything();
      }
      return;
    }
    setConfirming(target);
    setStatus(question);
    armedTimer = window.setTimeout(() => {
      setConfirming(null);
      setStatus('');
    }, 4000);
  };

  const confirmLabel = (target: Exclude<ConfirmTarget, null>, label: string): string =>
    confirming() === target ? 'Confirm - click again' : label;

  const storageLine = () => {
    const estimate = usage();
    if (!estimate) return 'Storage used: not reported by this browser.';
    return `Storage used: ${formatBytes(estimate.usage)} of ${formatBytes(estimate.quota)} available. Model weights: ${formatBytes(weights())}. PDF engine: ${formatBytes(engine())}.`;
  };

  // The conversation shrinks by exactly the bar's height while the bar is on
  // screen, so the composer is never covered. style.css reads --consent-h.
  let barEl: HTMLElement | undefined;
  const syncConsentHeight = (): void => {
    // Distance from the bar's top edge to the viewport bottom, not just its
    // height: the bar floats above the bottom edge.
    const height =
      barEl?.isConnected === true
        ? Math.round(window.innerHeight - barEl.getBoundingClientRect().top)
        : 0;
    document.documentElement.style.setProperty('--consent-h', `${height}px`);
  };

  createEffect(() => {
    void hasChosen();
    queueMicrotask(syncConsentHeight);
  });

  onMount(() => {
    // The bar slides in, so its first measured top is 8px off; re-measure when
    // the entrance animation ends.
    barEl?.addEventListener('animationend', syncConsentHeight);
    window.addEventListener('resize', syncConsentHeight);
    onCleanup(() => {
      barEl?.removeEventListener('animationend', syncConsentHeight);
      window.removeEventListener('resize', syncConsentHeight);
      document.documentElement.style.setProperty('--consent-h', '0px');
    });
  });

  return (
    <>
      <Show when={!hasChosen()}>
        <section
          class="consent-bar"
          ref={(el) => (barEl = el)}
          aria-labelledby="consent-title"
          aria-describedby="consent-text"
        >
          <div class="consent-copy">
            <p class="consent-title" id="consent-title">
              No cookies. No tracking.
            </p>
            <p class="consent-text" id="consent-text">
              This is a static site: nothing you type is uploaded. Settings stay on this device,
              and chats, ratings, notes and benchmark history are saved only if you allow them.
            </p>
          </div>
          <div class="consent-actions">
            <button class="btn primary" type="button" onClick={() => chooseAllow()}>
              Keep local history
            </button>
            <button class="btn ghost" type="button" onClick={() => chooseEssential()}>
              Essential only
            </button>
            <button class="text-btn" type="button" onClick={open}>
              Details
            </button>
          </div>
        </section>
      </Show>

      <dialog
        class="consent-dialog"
        ref={setDialog}
        aria-labelledby="privacy-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div class="consent-sheet">
          <header class="consent-head">
            <div>
              <p class="consent-kicker">Privacy &amp; local data</p>
              <h2 id="privacy-title">What this site keeps on your device</h2>
            </div>
            <button
              class="icon-btn"
              type="button"
              aria-label="Close privacy settings"
              onClick={() => dialog()?.close()}
            >
              <svg
                viewBox="0 0 24 24"
                width="15"
                height="15"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </header>

          <p class="consent-lede">
            No cookies, no analytics, no accounts. These controls only affect storage in this
            browser, and turning one off deletes what it held.
          </p>

          <ul class="consent-list">
            <li class="consent-row">
              <div>
                <p class="consent-row-title">Settings</p>
                <p class="consent-row-note">
                  Theme, last model, and the record of this choice. Always on, because the site
                  cannot work without them.
                </p>
              </div>
              <span class="consent-fixed">Always on</span>
            </li>
            <li class="consent-row">
              <div>
                <p class="consent-row-title">Local history</p>
                <p class="consent-row-note">
                  Chats, notes, ratings, benchmark runs, evaluated replies and the scores they
                  produce. Stored in this browser and shown only to you.
                </p>
              </div>
              <Toggle
                on={canStoreActivity()}
                label="Keep local history"
                onChange={(on) => {
                  setActivity(on);
                  setStatus(on ? 'Local history is on.' : 'Local history deleted.');
                }}
              />
            </li>
            <li class="consent-row">
              <div>
                <p class="consent-row-title">Downloaded models</p>
                <p class="consent-row-note">
                  Weights you chose to download, kept so a model opens without downloading again.
                  Several models can reach about 1.5 GB. Turning this off deletes them all.
                </p>
              </div>
              <Toggle
                on={canStoreModels()}
                label="Keep downloaded models"
                onChange={(on) => {
                  void (async () => {
                    const before = weights();
                    await setModelStorage(on);
                    setStatus(
                      on
                        ? 'Model storage is on; the next download will be kept.'
                        : `Deleted ${formatBytes(before)} of model weights. Reload a playground tab to free memory.`,
                    );
                    refresh();
                  })();
                }}
              />
            </li>
            <li class="consent-row">
              <div>
                <p class="consent-row-title">PDF engine</p>
                <p class="consent-row-note">
                  The parser (23 MB on disk, about 8 MB compressed) and the 7 MB OCR
                  model, kept so a PDF opens without downloading again. It only arrives
                  after you press download on the PDF page.
                </p>
              </div>
              <Toggle
                on={canUsePdfEngine()}
                label="Keep the PDF engine on this device"
                onChange={(on) => {
                  void (async () => {
                    if (on) {
                      allowPdfEngine();
                      setStatus('PDF engine allowed.');
                    } else {
                      const before = engine();
                      await forgetPdfEngine();
                      setStatus(`Deleted ${formatBytes(before)} of PDF engine files.`);
                    }
                    refresh();
                  })();
                }}
              />
            </li>
            <li class="consent-row">
              <div>
                <p class="consent-row-title">Offline app shell</p>
                <p class="consent-row-note">
                  A service worker stores the page, fonts and scripts so the site opens offline
                  after the first visit.
                </p>
              </div>
              <span class="consent-fixed">Always on</span>
            </li>
          </ul>

          <p class="consent-storage">{storageLine()}</p>
          <p class="consent-status" role="status">
            {status()}
          </p>

          <div class="consent-erase">
            <button
              class="text-btn"
              type="button"
              onClick={() => arm('activity', 'Delete local history? Click again to confirm.')}
            >
              {confirmLabel('activity', 'Delete local history')}
            </button>
            <button
              class="text-btn"
              type="button"
              onClick={() => arm('models', 'Delete downloaded model weights? Click again to confirm.')}
            >
              {confirmLabel('models', 'Delete downloaded models')}
            </button>
            <button
              class="text-btn danger"
              type="button"
              onClick={() => arm('all', 'Delete everything, including your choice? Click again to confirm.')}
            >
              {confirmLabel('all', 'Delete everything')}
            </button>
          </div>

          <footer class="consent-foot">
            <span>
              {consent().at
                ? `Choice recorded ${new Date(consent().at).toLocaleString()}`
                : 'No choice recorded yet'}
            </span>
            <a href="/privacy" onClick={() => dialog()?.close()}>
              Read the full notice
            </a>
          </footer>
        </div>
      </dialog>
    </>
  );
}

export function mountConsent(root: HTMLElement): void {
  render(() => <Consent />, root);
}
