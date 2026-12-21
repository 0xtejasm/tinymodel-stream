import { For, onMount, Show } from 'solid-js';
import { render } from 'solid-js/web';
import {
  TASKS,
  TASK_INDEX_FINE,
  TASK_INDEX_LEDE,
  taskBySlug,
  type LocalTask,
} from './tasks';

function TaskCard(props: { task: LocalTask }) {
  const engineLabel = (task: LocalTask): string =>
    task.engine === 'reader' ? 'One-time engine · 15 MB wire / 30 MB disk' : 'No engine download';
  return (
    <a class="task-card" href={`/tasks/${props.task.slug}`}>
      <span class="mono-label">Local PDF task</span>
      <h2>{props.task.h1}</h2>
      <p>{props.task.description}</p>
      <span class="task-card-meta">
        {engineLabel(props.task)} <span aria-hidden="true">→</span>
      </span>
    </a>
  );
}

function TaskIndex() {
  return (
    <div class="task-page">
      <a class="back-link" href="/">← tinymodel.stream</a>
      <p class="mono-label">Local document work</p>
      <h1 class="detail-name">PDF tasks that never upload the file</h1>
      <p class="task-lede">{TASK_INDEX_LEDE}</p>
      <div class="task-actions">
        <a class="btn primary" href="/pdf">Open a PDF</a>
        <span class="task-fine">{TASK_INDEX_FINE}</span>
      </div>
      <div class="task-grid">
        <For each={TASKS}>{(task) => <TaskCard task={task} />}</For>
      </div>
      <section class="task-section">
        <h2>Why the file never leaves</h2>
        <p class="task-note">
          There is no backend to upload to. The PDF page reads the file in this tab, runs any
          parser or OCR model in a worker on this device, and writes the export locally. Open
          DevTools while you work: no request carries the document.
        </p>
      </section>
    </div>
  );
}

function TaskPage(props: { task: LocalTask }) {
  const related = (): LocalTask[] =>
    props.task.related.map((slug) => taskBySlug(slug)).filter((task): task is LocalTask => !!task);

  onMount(() => {
    const data = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: props.task.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: { '@type': 'Answer', text: faq.a },
      })),
    };
    // The prerendered route already carries the same structured data. Replace
    // it instead of adding a second script with the same id.
    document.getElementById('task-jsonld')?.remove();
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'task-jsonld';
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  });

  return (
    <article class="task-page">
      <a class="back-link" href="/tasks">← All local PDF tasks</a>
      <p class="mono-label">Local PDF task</p>
      <h1 class="detail-name">{props.task.h1}</h1>
      <p class="task-lede">{props.task.lede}</p>
      <div class="task-actions">
        <a class="btn primary" href={`/pdf?job=${props.task.slug}`}>
          {props.task.ctaLabel}
        </a>
        <span class="task-fine">{props.task.engineNote}</span>
      </div>
      <ul class="task-facts" aria-label="At a glance">
        <li>
          <strong>0</strong> uploads
        </li>
        <li>
          <strong>0</strong> accounts
        </li>
        <li>{props.task.time}</li>
      </ul>

      <section class="task-section">
        <h2>How it works</h2>
        <ol class="task-steps">
          <For each={props.task.steps}>{(step) => <li>{step}</li>}</For>
        </ol>
      </section>

      <section class="task-section">
        <h2>What it does not do</h2>
        <ul class="task-limits">
          <For each={props.task.limits}>{(limit) => <li>{limit}</li>}</For>
        </ul>
      </section>

      <section class="task-section">
        <h2>Questions</h2>
        <For each={props.task.faqs}>
          {(faq) => (
            <details class="about-faq task-faq">
              <summary>{faq.q}</summary>
              <p>{faq.a}</p>
            </details>
          )}
        </For>
      </section>

      <Show when={related().length > 0}>
        <section class="task-section task-related">
          <h2>Other local PDF tasks</h2>
          <ul class="task-list">
            <For each={related()}>
              {(task) => (
                <li>
                  <a href={`/tasks/${task.slug}`}>{task.h1}</a>
                </li>
              )}
            </For>
          </ul>
        </section>
      </Show>
    </article>
  );
}

/** Renders the index at /tasks, or one task page at /tasks/<slug>. */
export function renderTasksPage(root: HTMLElement, slug: string | null): void {
  const task = slug ? taskBySlug(slug) : undefined;
  // The route may arrive with prerendered markup; Solid appends a new root, so
  // clear the response first instead of rendering a second copy.
  root.replaceChildren();
  render(() => (task ? <TaskPage task={task} /> : <TaskIndex />), root);
}
