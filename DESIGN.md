# tinymodel.stream design system

The logo is the source of truth. `public/tinymodels-logo.svg` (mirrored at
`design/tinymodels-logo.svg`) was drawn by hand, so the site borrows its palette,
geometry and one signature move — it does not invent a separate brand.

The token layer follows the **Skins UI** model: structure is fixed, and the skin
is a named set of tokens (surfaces, ink, lines, states, accent, status,
elevation, motion). Swapping the skin is a token edit, not a rewrite. Legacy
names (`--bg`, `--panel`, `--text`, `--line`) remain as aliases so the older
rules keep working while new work uses the semantic names.

## Skin tokens

| Group | Tokens | Dark | Light |
| --- | --- | --- | --- |
| Surfaces | `--surface-floor`, `--surface`, `--surface-raised`, `--surface-overlay`, `--surface-well` | `#08090c` → `#121a22` | `#f7f8fa` → `#fdfefe` |
| Ink | `--ink`, `--ink-muted`, `--ink-faint` | `#eceff1`, `#99a3a8`, `#7f898e` | `#0b0f12`, `#4d565c`, `#667075` |
| Lines | `--hairline`, `--border`, `--border-strong` | alpha white 7 / 13 / 24% | alpha black 7 / 13 / 28% |
| States | `--state-hover`, `--state-press`, `--state-menu-on` | alpha white 5 / 9 / 7% | alpha black 4 / 8 / 5.5% |
| Accent | `--accent`, `-hover`, `-active`, `-fg`, `-subtle`, `-subtle-fg`, `-border`, `--ring`, `--link` | the ribbon's emerald `#34d399` | `#047857` |
| Status | `--danger`, `--success`, `--warning`, `--info` (+ `-soft`), `--danger-solid` | ribbon red / green / amber / blue | same roles, darker |
| Elevation | `--shadow-ring`, `-card`, `-raised`, `-popover`, `-modal`, `-inset`, `--edge-light` | each shadow carries its own hairline | tinted, low-alpha |
| Motion | `--motion-fast/base/slow` + `-exit`, `--ease-out`, `--ease-in` | 100 / 150 / 220ms, exits 60 / 120 / 160ms | same |

Two rules matter more than the values:

1. **Lines and states are alpha**, so one rule reads correctly on every surface.
   Do not invent a hover colour per component.
2. **Status colours never follow the accent.** A warning looks like a warning.

## Brand

Sampled from the logo's ribbon and cube:

| Token | Dark | Light | Where it comes from |
| --- | --- | --- | --- |
| `--brand-red` | `#ff5263` | `#dc2626` | the ribbon's coral start / cube top |
| `--brand-blue` | `#3b82f6` | `#2563eb` | cube left / ribbon midpoint |
| `--brand-green` | `#34d399` | `#059669` | cube right / ribbon end |
| `--ribbon` | red → blue → green | same | the logo's ribbon gradient |

The ribbon appears in exactly five places: the kicker tick, the 3px line at the
top of the viewport, the top edge of the hero score sheet, the top edge of the
chat panel, and the score meters. Score bands reuse the same three signal
colours — **green ≥ 90, blue 60–89, red < 60** — so a lower score is not a
warning tint invented for the UI, it is the logo's red doing its job.

Background atmosphere is the ribbon blurred into the field with `color-mix`, at
8–13% strength. Light mode is cool paper (`#f7f8fa`), never warm cream, and no
surface is pure `#fff`.

## Type

- Display and UI: **IBM Plex Sans**, self-hosted in four cuts (400/500/600/700).
  Deliberately not Inter or a system stack: the page should read as an
  instrument, not a template.
- Figures: **IBM Plex Mono** (400/500), tabular, for scores, ranks, sizes and
  speeds. Mono carries measurement, so it never becomes decoration.
- No tracked-uppercase monospace labels. Labels are sentence case in the body
  face, one step smaller.
- Display heads use `text-wrap: balance`.

## Signature

The hero is one sentence in one ink: **“Tiny models, real numbers.”** There is
no italic accent word and no gradient text. Colour is reserved for data — the
ribbon at the edges, and the green/blue/red score bands. The leaderboard is a
score sheet (a rule, ranks, hairlines, mono figures), not a floating widget.

## Layout

- Shell: `max-width: 88rem`, gutters `clamp(1.25rem, 3.5vw, 2.75rem)`.
- The playground is a two-column sheet: a `--rail` (22rem) of model controls,
  and the chat beside it. Under 1080px it stacks, controls first, because the
  consent gate must come before the chat.
- The chat column, like every chat product, is `--measure` (48rem) wide and
  centred. A transcript wider than that is unreadable, and the space beside it
  is the cost of reading.
- The PDF workbench is three columns: a 9.5rem page rail, the stage, and a
  24rem read/export panel. Under 1180px the panels move below the stage; under
  760px the rail becomes a horizontal strip and everything stacks. The stage
  fits the page to both the available width and height, so a landscape page
  never pushes the toolbar off-screen.

## Chat grammar

The playground follows the convergent grammar of ChatGPT, Claude, Gemini,
DeepSeek and MiniMax rather than inventing a chat look:

- **One measure.** A 48rem transcript and composer. The composer is pinned to
  the bottom of a fixed-height panel, so the page never scrolls out from under
  the input.
- **No speaker labels.** The user's message is a filled bubble, right-aligned,
  78% max, 14px radius. The assistant's answer is plain text at full measure,
  no bubble, no avatar, no name.
- **One round action.** A 32px circular send button, ink at rest, accent on
  hover; it becomes the same circle with a square while tokens arrive and stops
  the generation for real (`InterruptableStoppingCriteria`). Enter sends,
  Shift+Enter breaks the line; the hint appears only while the composer is
  focused.
- **Quiet actions.** Copy, good, bad and regenerate are 26px icon buttons under
  the answer, faint until hovered. Copy confirms with a check, not a toast.
- **Empty state teaches.** A short greeting, one honest line ("It runs in this
  tab. Nothing is uploaded."), and four starter prompts in a 2×2 grid that
  collapse to one column on phones.
- **Streaming.** A caret at the end of the text, the ribbon edge breathes, and a
  `Latest` jump chip appears if the reader scrolls away. No typing dots, no
  spinner in the bubble.
- **Errors are messages.** A failed generation is text in the transcript with a
  retry path, not a toast or a modal.

## Conversation surface (v2, scheduled)

The current playground is a control panel beside a bordered chat. It reads as a
benchmark tool. The v2 surface makes the page the conversation, the way ChatGPT,
Claude and Gemini do — without copying their costume.

**Target screen, top to bottom**

- **Top bar.** `New chat` on the left, the model as a pill in the centre
  (`SmolLM2 135M · 118 MB · 3.6 tok/s`), `Local` and `Benchmark` on the right. The
  pill and `Local` open the same sheet.
- **Transcript.** One 48rem column, no card border, no panel shadow, air on both
  sides. The user turn is a filled bubble; the answer is plain text. Hovering an
  answer reveals copy, good, bad, regenerate. A `· 3.6 tok/s` chip sits at the
  end of a finished answer, not in a status bar.
- **Composer.** Docked to the bottom of the viewport, 48rem, 1–6 rows, circular
  send that becomes stop. A hairline fade separates it from the transcript. On
  first visit the empty state's title sits above it; after the first message the
  transcript owns the screen.
- **Empty state.** One line of intent ("What should it do?") and four task
  cards, not four chat prompts: `Summarize a PDF`, `Extract JSON`, `Rewrite
  plainly`, `Redact a page`. Each says what will run and what will download.
- **History rail.** Appears only once there are conversations: 15rem, on-device,
  grouped Today / Previous 7 days / Older, with rename and delete. Collapsible;
  a drawer under 900px. No account, no sync, no server.
- **Local sheet.** The current model card, moved off the page: model picker and
  size, download gate, cache and delete, benchmark, notes. Opened from the
  model pill. It never blocks the composer.

**Local agentic, not chatbot cosplay**

A run is a first-class object with visible steps, not vibes:

```
Read report.pdf            parsed 3 pages · 1.2s
Split into 6 sections      local
Summarize each             SmolLM2 135M · WebGPU · 6.4s
Merge + cite pages         done · artifact: summary.md
```

Steps appear as they happen, each with duration and device. The artifact
(Markdown, exported PDF, JSON) is downloadable and stays in memory. No fake
"thinking" animation, no invented tool calls, no autonomous loop that pretends to
plan. If a step needs a 23 MB engine or a 7 MB OCR model, the step says so and
waits for consent.

**What we do not copy**

- No avatars, name labels, or gradient glows.
- No "thinking…" shimmer that hides latency; a real stage name is better.
- No model picker that hides size, licence, or speed.
- No account, sync, upgrade banner, or usage meter.
- No assistant bubble: the answer is text on paper.

**Acceptance for the first slice**

- `/playground` at 1440×900 is one column; no bordered chat panel and no sticky
  model card on the page.
- The composer is reachable with one click from load and focused with `/`.
- The model sheet shows size, licence, cache and the download gate; closing it
  leaves the transcript intact.
- 360px has no horizontal overflow; the composer stays above the keyboard in a
  mobile viewport.
- `npm run verify` stays green, axe stays clean.

_Shipped 2026-12-13:_ one column, a bar with New chat / model pill / Local, the
transcript as the page, the docked composer, and the model card in a
non-modal Local sheet. The sheet opens on first visit, closes itself when the
model is ready, and shrinks the conversation by the consent bar's measured
height so the composer is never covered. `/` focuses the composer, or opens the
sheet while no model is loaded.

## PDF surface

- **The empty state is a promise, not a mockup.** A dashed field, three plain
  capabilities and one sentence: the file stays in the tab. No fake document
  preview, no illustration.
- **The stage is a sheet of paper on a grid**, not a browser chrome imitation.
  The toolbar is icon-only with titles and labels; page count sits in mono.
- **Redaction is a real operation.** The UI says the exported page becomes a
  flat image and the text underneath is removed. The implementation paints the
  boxes into a rasterized page instead of drawing a rectangle over live text.
  Never soften that copy.
- **The engine gate is a download, not a modal nag.** It names the 23 MB parser,
  the 7 MB Latin OCR model, what each is for, and the OCRia licence. It offers
  one affirmative button and states that editing works without it. No download
  starts from opening a file.
- **Text is shown as text.** The read panel renders Markdown in a `<pre>`, so a
  hostile PDF cannot inject HTML. Copy and `.md`/`.txt` downloads act on the
  same string.
- **One panel, two jobs.** Read and Export share the card grammar; the export
  button is ink on paper like every other primary action.

## Consent and local data

The first-run notice is a bar, not a modal wall: two equally weighted actions
("Keep local history", "Essential only"), a details link, and no pre-ticked
optional switch. The panel behind it is the real control surface.

- **Itemised rows.** Settings, local history, downloaded models, PDF engine,
  offline shell. Each row states what is stored, where, why and for how long.
- **Off means deleted.** Switching off local history erases the keys it covers;
  switching off models or the PDF engine deletes their cache entries. There is
  no "off but still keep it" state.
- **Versioned record.** The choice and its timestamp are stored under
  `tinymodel.consent`; raising `CONSENT_VERSION` invalidates the old choice and
  asks again. The panel shows the date.
- **Erasure is one action.** "Delete everything" removes `tinymodel.*` keys,
  every cache, IndexedDB databases and the service worker registration, then
  reloads.
- **No dark patterns.** No "accept all" emphasis, no nag on refusal, no
  disabled decline, no cookie euphemism. The site sets no cookie of its own;
  the notice says so and names Cloudflare's possible security cookie.

## Components

- **Controls** are 30–34px tall, 4px radius, `--border` edge; pressed state
  swaps the border and ink to `--accent`. Buttons only.
- **Primary buttons** are ink on paper (near-white on obsidian, near-black on
  paper) and square at 4px; accent green is feedback on hover, not the resting
  fill. There are no rounded pills, except the chat send button, which is
  round in every product this one is measured against.
- **Cards** are 4px radius (panels 6px) with a 1px `--border` edge, no
  decorative gradient and no lift-on-hover. Hover is a surface step plus a
  border step. Height is content-driven, and grids stretch cards to equal
  height.
- **Score meters** are 3px tracks (2px on the hero board) with 1px ends; the fill
  is the band colour and animates in with `scaleX`, so the catalog reads as a
  measurement landing, not decoration.
- **Switches** are 36×21px, track `--surface-well`, knob `--ink-muted`; the on
  state is accent. The whole 2.25rem control is the hit target.
- **Icons** are inline SVG with a single 1.7px stroke. No emoji as icons.

## Motion

- Three speeds with exits: `--motion-fast` 100ms, `--motion-base` 150ms,
  `--motion-slow` 220ms; exits 60/120/160ms. One curve, `--ease-out`.
- Bigger things move slower; things leaving move faster than things arriving.
- Download progress where the byte count is unknowable is an indeterminate
  3px bar, not a fake percentage. The page rail shimmers while thumbnails
  render; redaction boxes appear as they are drawn.
- The ribbon draws across the top edge once on load, the meters fill once, and
  the chat ribbon breathes while tokens arrive. Nothing else loops.
- Progress uses `transform: scaleX()`, never `width`.
- All motion is disabled under `prefers-reduced-motion: reduce`.

## Implementation

The UI is SolidJS, not a static page with scripts bolted on:

- `vite-plugin-solid` compiles every `.tsx` file; `solid-js` is a runtime
  dependency (`package.json`, `vite.config.ts`).
- Every surface is a Solid component mounted with `render()` from
  `solid-js/web`: landing catalog/activity/hero board, model card, cache row,
  chat log, chat controls, model detail, cookbook, changelog, about, palette,
  install prompt and the command palette.
- Lists, tables and scores are reactive (`createSignal`, `createMemo`, `For`,
  `Show`), so benchmark results and cache state patch the existing DOM instead
  of rebuilding strings.
- `src/main.ts` owns only the imperative edges Solid should not: routing the
  shared document, `localStorage`, the transformers.js worker and the consent
  gate.

## Guardrails

- Never download weights without a click.
- Never claim a score that was not measured; local runs are labelled `yours`,
  reference runs are labelled `reference`.
- No third-party requests: fonts, icons and images are local.
- No gradient text, no decorative blinking carets (the streaming cursor is the
  one exception), no decorative section counters, no purple-to-blue AI gradient.
