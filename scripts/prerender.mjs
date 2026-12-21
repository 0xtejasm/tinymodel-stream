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
const pageMetaModule = await loadTs('src/page-meta.ts');
const recipesModule = await loadTs('src/recipes.ts');
const privacyModule = await loadTs('src/privacy-data.ts');
const termsModule = await loadTs('src/terms-data.ts');
const { MODELS, modelPageDescription, modelPageTitle } = modelsModule;
const {
  TASKS,
  TASK_INDEX_DESCRIPTION,
  TASK_INDEX_FINE,
  TASK_INDEX_LEDE,
  TASK_INDEX_TITLE,
  taskBySlug,
} = tasksModule;
const { PAGE_META } = pageMetaModule;
const { RECIPES } = recipesModule;
const { PRIVACY_LEDE, PRIVACY_ROWS } = privacyModule;
const { TERMS_FOOT, TERMS_LEDE, TERMS_SECTIONS } = termsModule;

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

function injectMeta(html, { title, description, canonical, jsonLd, noindex = false }) {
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
  if (canonical) {
    out = replaceOnce(
      out,
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${esc(canonical)}" />`,
      'canonical',
    );
    out = replaceOnce(
      out,
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${esc(canonical)}" />`,
      'og:url',
    );
  } else {
    out = replaceOnce(
      out,
      /\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
      '',
      'canonical removal',
    );
    out = replaceOnce(
      out,
      /\s*<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
      '',
      'og:url removal',
    );
  }
  if (noindex) {
    out = replaceOnce(
      out,
      /<\/head>/,
      `  <meta name="robots" content="noindex, follow" />\n  </head>`,
      'noindex head close',
    );
  }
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

function unhideSection(html, id) {
  const pattern = new RegExp(`<section[^>]*id="${id}"[^>]*>`);
  const match = pattern.exec(html);
  if (!match) throw new Error(`prerender: #${id} marker missing`);
  const open = match[0].replace(/\s+hidden(?=[\s>])/, '');
  return html.slice(0, match.index) + open + html.slice(match.index + match[0].length);
}

function replaceEmptySection(html, id, inner) {
  const pattern = new RegExp(`<section[^>]*id="${id}"[^>]*>`);
  const match = pattern.exec(html);
  if (!match) throw new Error(`prerender: #${id} marker missing`);
  const open = match[0].replace(/\s+hidden(?=[\s>])/, '');
  const innerStart = match.index + match[0].length;
  const closeStart = html.indexOf('</section>', innerStart);
  if (closeStart === -1) throw new Error(`prerender: #${id} close missing`);
  if (html.slice(innerStart, closeStart).trim() !== '') {
    throw new Error(`prerender: #${id} is not empty`);
  }
  return (
    html.slice(0, match.index) +
    open +
    inner +
    '</section>' +
    html.slice(closeStart + '</section>'.length)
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
    <a class="btn primary" href="/pdf?job=${task.slug}">${esc(task.ctaLabel)}</a>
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

function renderAboutSummary() {
  return `<a class="back-link" href="/">← tinymodel.stream</a>
  <h1 class="detail-name">How it works</h1>
  <p class="detail-note">
    Everything here runs in your browser. There is no backend, no API key and no account -
    the only thing that leaves your device is the request for the model and runtime files.
  </p>
  <dl class="detail-specs about-specs">
    <div>
      <dt>Tokens</dt>
      <dd>Models read chunks of text a few characters long. A reply is generated one token at a time, which is why answers stream in.</dd>
    </div>
    <div>
      <dt>Quantization</dt>
      <dd>The site downloads 4-bit weights instead of 16-bit ones - q4f16 on WebGPU, q4 on CPU. That cuts SmolLM2 135M from roughly 270 MB to ~118 MB, at the cost of a little accuracy.</dd>
    </div>
    <div>
      <dt>Privacy</dt>
      <dd>Nothing you type is sent anywhere. Open DevTools while a model answers: no network request carries your text.</dd>
    </div>
    <div>
      <dt>Proof</dt>
      <dd>For the PDF tools, the repository carries a script you can run yourself: <a href="https://github.com/0xtejasm/tinymodel-stream/blob/main/scripts/proof-no-upload.mjs">proof-no-upload.mjs</a>. It opens the live tool, exports a file and records zero requests carrying it: <code>npm run proof</code>.</dd>
    </div>
    <div>
      <dt>Offline</dt>
      <dd>A service worker caches the app shell, and the runtime and weights stay in browser caches after the first load. Reopen the site offline and it still works.</dd>
    </div>
    <div>
      <dt>Limits</dt>
      <dd>These are 135M-1.1B parameter models, not frontier systems. They invent facts, are weak at math and long documents, and do not know recent events.</dd>
    </div>
  </dl>`;
}

function renderPdfSummary() {
  return `<div class="pdf-page">
  <a class="back-link" href="/">← tinymodel.stream</a>
  <p class="mono-label">Local document work</p>
  <h1 class="detail-name">Your PDFs stay on your device.</h1>
  <p class="detail-note">
    Open a PDF, read its text, redact a page, OCR a scan, extract, rotate, remove or split pages.
    The file is read in this tab and is never uploaded.
  </p>
  <p class="detail-note">
    Every export is a new file with no document information: no Title, Author, Subject, Keywords, Producer, Creator or dates. Attachments and annotations on copied pages may still come along.
  </p>
  <p class="detail-note">
    This tool needs JavaScript. The optional reading engine is a one-time download: about 15 MB
    over the network, 30 MB on disk. Page edits and splits need no engine.
  </p>
  <div class="detail-actions">
    <a class="btn primary" href="/tasks">See the twelve PDF tasks</a>
    <a class="btn ghost" href="/about">How it works</a>
  </div>
</div>`;
}

function modelName(id) {
  return MODELS.find((model) => model.id === id)?.name ?? id;
}

function renderRecipe(recipe) {
  const href = `/playground?model=${encodeURIComponent(recipe.modelId)}&prompt=${encodeURIComponent(recipe.prompt)}`;
  return `<article class="recipe" data-task="${esc(recipe.task)}">
  <div class="recipe-head">
    <h2>${esc(recipe.task)}</h2>
    <a class="recipe-model" href="${modelPath(recipe.modelId)}">${esc(modelName(recipe.modelId))}</a>
  </div>
  <pre class="recipe-prompt">${esc(recipe.prompt)}</pre>
  <p class="recipe-why">${esc(recipe.why)}</p>
  <div class="recipe-actions">
    <a class="text-btn" href="${esc(href)}">Try it ↗</a>
  </div>
</article>`;
}

function renderCookbookSummary() {
  return `<a class="back-link" href="/">← tinymodel.stream</a>
  <h1 class="detail-name">Prompt cookbook</h1>
  <p class="detail-note">
    ${RECIPES.length} jobs a tiny model can actually do. Each card names the model that fits best
    and a starter prompt - paste your own text where it says &lt;...&gt;.
  </p>
  <div class="recipe-grid">${RECIPES.map(renderRecipe).join('\n    ')}</div>
  <p class="task-note">
    Working with a PDF instead? <a href="/tasks">Eleven local PDF tasks</a> - redact a page or
    a filing, flatten, OCR a scan or an invoice, extract text, pull or remove pages, rotate and
    reorder, split, and read offline. The file never leaves the tab.
  </p>`;
}

function renderChangelogSummary(commits) {
  const rows = commits
    .slice(0, 12)
    .map(
      (commit) =>
        `<li><span class="changelog-hash">${esc(commit.hash)}</span><span class="changelog-date">${esc(commit.date)}</span><span>${esc(commit.subject)}</span></li>`,
    )
    .join('\n    ');
  return `<a class="back-link" href="/">← tinymodel.stream</a>
  <h1 class="detail-name">Changelog</h1>
  <p class="detail-note">What shipped, straight from the repository history.</p>
  <ol class="changelog-list">${rows}</ol>
  <p class="muted small">The full list loads from the repository history in a JavaScript-capable browser.</p>`;
}

function renderPrivacySummary() {
  const rows = PRIVACY_ROWS.map(
    (row) =>
      `<tr><th scope="row">${esc(row.what)}</th><td>${esc(row.where)}</td><td>${esc(row.why)}</td><td>${esc(row.keep)}</td></tr>`,
  ).join('\n      ');
  return `<div class="privacy-page">
  <a class="back-link" href="/">← tinymodel.stream</a>
  <h1>Privacy, in plain words</h1>
  <p class="privacy-lede">${esc(PRIVACY_LEDE)}</p>
  <h2>The short version</h2>
  <ul class="privacy-list">
    <li><strong>No cookies.</strong> The site does not set a single cookie.</li>
    <li><strong>No tracking.</strong> No analytics, advertising, fingerprinting or third-party scripts.</li>
    <li><strong>Optional storage is off until you choose.</strong> Chats, ratings, notes and benchmark history are saved only after you allow local history. Model weights are stored only when you tick storage on a download and press the button.</li>
    <li><strong>Withdrawal is a switch.</strong> Turning a category off deletes what that category held, immediately.</li>
  </ul>
  <h2>What is processed, where, and for how long</h2>
  <div class="table-wrap">
    <table class="privacy-table">
      <thead><tr><th scope="col">What</th><th scope="col">Where it lives</th><th scope="col">Why</th><th scope="col">How long</th></tr></thead>
      <tbody>
      ${rows}
      </tbody>
    </table>
  </div>
  <p class="muted small">The interactive privacy panel opens on this page in a JavaScript-capable browser.</p>
</div>`;
}

function renderTermsSummary() {
  const sections = TERMS_SECTIONS.map((section) => {
    const paragraphs = section.paragraphs.map((text) => `<p>${esc(text)}</p>`).join('\n  ');
    const bullets =
      section.bullets && section.bullets.length > 0
        ? `\n  <ul class="privacy-list">${section.bullets
            .map((text) => `<li>${esc(text)}</li>`)
            .join('')}</ul>`
        : '';
    return `<h2>${esc(section.heading)}</h2>\n  ${paragraphs}${bullets}`;
  }).join('\n  ');
  return `<div class="privacy-page">
  <a class="back-link" href="/">← tinymodel.stream</a>
  <h1>Terms, in plain words</h1>
  <p class="privacy-lede">${esc(TERMS_LEDE)}</p>
  ${sections}
  <p class="privacy-foot">${esc(TERMS_FOOT)}</p>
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
let changelogCommits = [];
try {
  changelogCommits = JSON.parse(await readFile(join(DIST, 'changelog.json'), 'utf8'));
} catch {
  console.warn('prerender: dist/changelog.json missing; the changelog summary will be empty.');
}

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

/* Remaining static routes: per-route metadata and a readable no-JS body. */
{
  let html = hideLanding(shell);
  html = unhideSection(html, 'playground');
  html = injectMeta(html, {
    title: PAGE_META.playground.title,
    description: PAGE_META.playground.description,
    canonical: `${SITE}/playground`,
  });
  await writeHtml('playground.html', html);
}

{
  let html = hideLanding(shell);
  html = replaceEmptySection(html, 'about-page', renderAboutSummary());
  html = injectMeta(html, {
    title: PAGE_META.about.title,
    description: PAGE_META.about.description,
    canonical: `${SITE}/about`,
  });
  await writeHtml('about.html', html);
}

{
  let html = hideLanding(shell);
  html = replaceEmptySection(html, 'cookbook-page', renderCookbookSummary());
  html = injectMeta(html, {
    title: PAGE_META.cookbook.title,
    description: PAGE_META.cookbook.description,
    canonical: `${SITE}/cookbook`,
  });
  await writeHtml('cookbook.html', html);
}

{
  let html = hideLanding(shell);
  html = replaceEmptySection(html, 'changelog-page', renderChangelogSummary(changelogCommits));
  html = injectMeta(html, {
    title: PAGE_META.changelog.title,
    description: PAGE_META.changelog.description,
    canonical: `${SITE}/changelog`,
  });
  await writeHtml('changelog.html', html);
}

{
  let html = hideLanding(shell);
  html = replaceEmptySection(html, 'pdf-page', renderPdfSummary());
  html = injectMeta(html, {
    title: PAGE_META.pdf.title,
    description: PAGE_META.pdf.description,
    canonical: `${SITE}/pdf`,
  });
  await writeHtml('pdf.html', html);
}

{
  let html = hideLanding(shell);
  html = replaceEmptySection(html, 'privacy-page', renderPrivacySummary());
  html = injectMeta(html, {
    title: PAGE_META.privacy.title,
    description: PAGE_META.privacy.description,
    canonical: `${SITE}/privacy`,
  });
  await writeHtml('privacy.html', html);
}

{
  let html = hideLanding(shell);
  html = replaceEmptySection(html, 'terms-page', renderTermsSummary());
  html = injectMeta(html, {
    title: PAGE_META.terms.title,
    description: PAGE_META.terms.description,
    canonical: `${SITE}/terms`,
  });
  await writeHtml('terms.html', html);
}

/* A real 404: Cloudflare serves this file with a 404 status. */
{
  let html = hideLanding(shell);
  html = unhideSection(html, 'not-found');
  html = injectMeta(html, {
    title: 'Page not found · tinymodel.stream',
    description: 'That page does not exist.',
    noindex: true,
  });
  await writeHtml('404.html', html);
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
  ['/terms', 'yearly'],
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
  `prerender: wrote ${6 + TASKS.length + 1} task/static routes, ${MODELS.length} model routes, a 404, and a ${sitemapRoutes.length}-URL sitemap.`,
);
