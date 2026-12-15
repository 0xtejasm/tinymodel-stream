// Prerender the model and task routes.
//
// The built index.html is one shell. Vite preview and Cloudflare Assets both
// serve `<path>.html` for an extensionless path (with `drop-trailing-slash` on
// Workers), so each route gets a real response: its own title, description,
// canonical, structured data and readable body. JavaScript then mounts over the
// same markup, so the visible page is unchanged.
//
// This is deliberately data-driven: the pages are built from src/tasks.ts and
// src/models.ts, the same source the app renders from.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { transformWithOxc } from 'vite';

const SITE = 'https://tinymodel.stream';
const DIST = 'dist';

/** Load a dependency-free TS data module from the source tree. */
async function loadTs(relativePath) {
  const source = await readFile(relativePath, 'utf8');
  const { code } = await transformWithOxc(source, relativePath, {
    lang: 'ts',
    sourceType: 'module',
    target: 'es2022',
  });
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}

const modelsModule = await loadTs('src/models.ts');
const tasksModule = await loadTs('src/tasks.ts');
const { MODELS, modelPageDescription, modelPageTitle } = modelsModule;
const {
  TASKS,
  TASK_INDEX_DESCRIPTION,
  TASK_INDEX_FINE,
  TASK_INDEX_LEDE,
  TASK_INDEX_TITLE,
  taskBySlug,
} = tasksModule;

const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const jsonForScript = (value) =>
  JSON.stringify(value)
    .replaceAll('<', '\\u003c')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');

const xmlEsc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

const taskPath = (slug) => `/tasks/${encodeURIComponent(slug)}`;
const modelPath = (id) => `/models/${id.split('/').map(encodeURIComponent).join('/')}`;

function replaceOnce(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`prerender: ${label} not found in dist/index.html`);
  return html.replace(pattern, replacement);
}

function injectMeta(html, { title, description, canonical, jsonLd }) {
  let out = html;
  out = replaceOnce(out, /<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`, 'title');
  out = replaceOnce(
    out,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${esc(description)}" />`,
    'description',
  );
  out = replaceOnce(
    out,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    'canonical',
  );
  out = replaceOnce(
    out,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${esc(title)}" />`,
    'og:title',
  );
  out = replaceOnce(
    out,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${esc(description)}" />`,
    'og:description',
  );
  out = replaceOnce(
    out,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    'og:url',
  );
  if (jsonLd) {
    out = replaceOnce(
      out,
      /<\/head>/,
      `  <script type="application/ld+json" id="route-jsonld">${jsonForScript(jsonLd)}</script>\n  </head>`,
      'head close',
    );
  }
  return out;
}

const LANDING_OPENERS = [
  '<section class="hero" id="top">',
  '<section class="models" id="models">',
  '<section class="why" id="why">',
  '<section class="limits" id="limits">',
];

function hideLanding(html) {
  let out = html;
  for (const opener of LANDING_OPENERS) {
    if (!out.includes(opener)) throw new Error(`prerender: landing marker missing: ${opener}`);
    out = out.replace(opener, opener.replace('>', ' hidden>'));
  }
  return out;
}

function setTasksSection(html, inner) {
  const marker = '<section id="tasks-page" hidden></section>';
  if (!html.includes(marker)) throw new Error('prerender: #tasks-page marker missing');
  return html.replace(marker, `<section id="tasks-page">${inner}</section>`);
}

function setModelSection(html, inner) {
  const start = html.indexOf('<section class="model-detail" id="model-detail" hidden>');
  if (start === -1) throw new Error('prerender: #model-detail marker missing');
  const end = html.indexOf('</section>', start);
  if (end === -1) throw new Error('prerender: #model-detail close missing');
  return (
    html.slice(0, start) +
    `<section class="model-detail" id="model-detail">${inner}</section>` +
    html.slice(end + '</section>'.length)
  );
}

const engineLabel = (task) =>
  task.engine === 'reader' ? 'One-time engine · 15 MB wire / 30 MB disk' : 'No engine download';

function renderTaskCard(task) {
  return `<a class="task-card" href="${taskPath(task.slug)}">
  <span class="mono-label">Local PDF task</span>
  <h2>${esc(task.h1)}</h2>
  <p>${esc(task.description)}</p>
  <span class="task-card-meta">${esc(engineLabel(task))} <span aria-hidden="true">→</span></span>
</a>`;
}

function renderTaskIndex() {
  return `<div class="task-page">
  <a class="back-link" href="/">← tinymodel.stream</a>
  <p class="mono-label">Local document work</p>
  <h1 class="detail-name">PDF tasks that never upload the file</h1>
  <p class="task-lede">${esc(TASK_INDEX_LEDE)}</p>
  <div class="task-actions">
    <a class="btn primary" href="/pdf">Open a PDF</a>
    <span class="task-fine">${esc(TASK_INDEX_FINE)}</span>
  </div>
  <div class="task-grid">
    ${TASKS.map(renderTaskCard).join('\n    ')}
  </div>
</div>`;
}

function renderTaskPage(task) {
  const related = task.related
    .map((slug) => taskBySlug(slug))
    .filter(Boolean)
    .map((entry) => `<li><a href="${taskPath(entry.slug)}">${esc(entry.h1)}</a></li>`)
    .join('');
  return `<article class="task-page">
  <a class="back-link" href="/tasks">← All local PDF tasks</a>
  <p class="mono-label">Local PDF task</p>
  <h1 class="detail-name">${esc(task.h1)}</h1>
  <p class="task-lede">${esc(task.lede)}</p>
  <div class="task-actions">
    <a class="btn primary" href="/pdf">${esc(task.ctaLabel)}</a>
    <span class="task-fine">${esc(task.engineNote)}</span>
  </div>
  <ul class="task-facts" aria-label="At a glance">
    <li><strong>0</strong> uploads</li>
    <li><strong>0</strong> accounts</li>
    <li>${esc(task.time)}</li>
  </ul>
  <section class="task-section">
    <h2>How it works</h2>
    <ol class="task-steps">${task.steps.map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
  </section>
  <section class="task-section">
    <h2>What it does not do</h2>
    <ul class="task-limits">${task.limits.map((limit) => `<li>${esc(limit)}</li>`).join('')}</ul>
  </section>
  <section class="task-section">
    <h2>Questions</h2>
    ${task.faqs
      .map(
        (faq) =>
          `<details class="about-faq task-faq"><summary>${esc(faq.q)}</summary><p>${esc(faq.a)}</p></details>`,
      )
      .join('\n    ')}
  </section>
  <section class="task-section task-related">
    <h2>Other local PDF tasks</h2>
    <ul class="task-list">${related}</ul>
  </section>
</article>`;
}

function renderModelPage(model) {
  const playground = `/playground?model=${encodeURIComponent(model.id)}`;
  const examples = model.examples
    .map(
      (example) =>
        `<a class="suggestion" href="${esc(`${playground}&prompt=${encodeURIComponent(example)}`)}">${esc(example)}</a>`,
    )
    .join('');
  return `<a class="back-link" href="/#models">← All models</a>
  <h1 class="detail-name">${esc(model.name)}</h1>
  <p class="detail-meta">${esc(model.params)} params · ${esc(model.approxSize)} · ${esc(model.license)}</p>
  <p class="detail-cache">Cached by your browser after the first download.</p>
  <p class="detail-note">${esc(model.note)}</p>
  <dl class="detail-specs">
    <div><dt>Good at</dt><dd>${esc(model.goodAt)}</dd></div>
    <div><dt>Not for</dt><dd>${esc(model.notFor)}</dd></div>
    <div><dt>Download</dt><dd>${esc(model.approxSize)}</dd></div>
    <div><dt>Parameters</dt><dd>${esc(model.params)}</dd></div>
    <div><dt>License</dt><dd>${esc(model.license)}</dd></div>
    <div><dt>Your device</dt><dd>not measured yet</dd></div>
  </dl>
  <div class="detail-examples">
    <div class="detail-examples-head">
      <p class="mono-label">Try these prompts</p>
    </div>
    <div class="suggestions">${examples}</div>
  </div>
  <div class="detail-actions">
    <a class="btn primary" href="${esc(playground)}">Run this model</a>
    <span class="detail-fine">Runs entirely in your browser. First load downloads the weights; after that it works offline.</span>
  </div>`;
}

const taskJsonLd = (task) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'tinymodel.stream', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Local PDF tasks', item: `${SITE}/tasks` },
        {
          '@type': 'ListItem',
          position: 3,
          name: task.h1,
          item: `${SITE}${taskPath(task.slug)}`,
        },
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: task.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: { '@type': 'Answer', text: faq.a },
      })),
    },
  ],
});

const taskIndexJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'tinymodel.stream', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Local PDF tasks', item: `${SITE}/tasks` },
      ],
    },
    {
      '@type': 'CollectionPage',
      name: TASK_INDEX_TITLE,
      description: TASK_INDEX_DESCRIPTION,
      url: `${SITE}/tasks`,
    },
    {
      '@type': 'ItemList',
      itemListElement: TASKS.map((task, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: task.h1,
        url: `${SITE}${taskPath(task.slug)}`,
      })),
    },
  ],
};

const modelJsonLd = (model) => ({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: model.name,
  description: modelPageDescription(model),
  url: `${SITE}${modelPath(model.id)}`,
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any (web browser)',
  browserRequirements: 'Requires WebAssembly; WebGPU improves speed.',
  isAccessibleForFree: true,
});

const shell = await readFile(join(DIST, 'index.html'), 'utf8');

async function writeHtml(relativePath, html) {
  const file = join(DIST, relativePath);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

/* Task index */
{
  let html = hideLanding(shell);
  html = setTasksSection(html, renderTaskIndex());
  html = injectMeta(html, {
    title: TASK_INDEX_TITLE,
    description: TASK_INDEX_DESCRIPTION,
    canonical: `${SITE}/tasks`,
    jsonLd: taskIndexJsonLd,
  });
  await writeHtml('tasks.html', html);
}

/* One page per task */
for (const task of TASKS) {
  let html = hideLanding(shell);
  html = setTasksSection(html, renderTaskPage(task));
  html = injectMeta(html, {
    title: task.title,
    description: task.description,
    canonical: `${SITE}${taskPath(task.slug)}`,
    jsonLd: taskJsonLd(task),
  });
  await writeHtml(join('tasks', `${task.slug}.html`), html);
}

/* One page per measured model */
for (const model of MODELS) {
  let html = hideLanding(shell);
  html = setModelSection(html, renderModelPage(model));
  html = injectMeta(html, {
    title: modelPageTitle(model),
    description: modelPageDescription(model),
    canonical: `${SITE}${modelPath(model.id)}`,
    jsonLd: modelJsonLd(model),
  });
  await writeHtml(join('models', `${model.id}.html`), html);
}

/* Sitemap, generated from the same data so it cannot drift. */
const staticRoutes = [
  ['/', 'weekly'],
  ['/playground', 'weekly'],
  ['/about', 'monthly'],
  ['/cookbook', 'monthly'],
  ['/changelog', 'weekly'],
  ['/pdf', 'monthly'],
  ['/tasks', 'monthly'],
  ['/privacy', 'yearly'],
];
const sitemapRoutes = [
  ...staticRoutes.map(([path, changefreq]) => ({ path, changefreq })),
  ...TASKS.map((task) => ({ path: taskPath(task.slug), changefreq: 'monthly' })),
  ...MODELS.map((model) => ({ path: modelPath(model.id), changefreq: 'monthly' })),
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapRoutes
  .map(
    ({ path, changefreq }) =>
      `  <url>\n    <loc>${xmlEsc(`${SITE}${path}`)}</loc>\n    <changefreq>${changefreq}</changefreq>\n  </url>`,
  )
  .join('\n')}
</urlset>
`;
await writeFile(join(DIST, 'sitemap.xml'), sitemap);

console.log(
  `prerender: wrote ${TASKS.length + 1} task routes, ${MODELS.length} model routes, and a ${sitemapRoutes.length}-URL sitemap.`,
);
