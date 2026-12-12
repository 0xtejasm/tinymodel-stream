# tinymodel.stream design system

The logo is the source of truth. `public/tinymodels-logo.svg` (mirrored at
`design/tinymodels-logo.svg`) was drawn by hand, so the site borrows its palette,
geometry and one signature move — it does not invent a separate brand.

## Palette

Sampled directly from the logo's ribbon and cube:

| Token | Dark | Light | Where it comes from |
| --- | --- | --- | --- |
| `--bg` | `#08090c` | `#f7f8fa` | the logo's obsidian field |
| `--panel` | `#0c1015` | `#fcfdfd` | one step up from the field |
| `--text` | `#eceff1` | `#0b0f12` | ice highlight |
| `--muted` | `#99a3a8` | `#4d565c` | — |
| `--accent` | `#34d399` | `#047857` | the ribbon's emerald end |
| `--brand-red` | `#ff5263` | `#dc2626` | the ribbon's coral start / cube top |
| `--brand-blue` | `#3b82f6` | `#2563eb` | cube left / ribbon midpoint |
| `--brand-green` | `#34d399` | `#059669` | cube right / ribbon end |
| `--ribbon` | red → blue → green | same | the logo's ribbon gradient |

The ribbon appears in exactly four places: the kicker tick, the 3px line at the
top of the viewport, the top edge of the hero score sheet, and the score meters. Score
bands reuse the same three signal colours — **green ≥ 90, blue 60–89, red < 60** —
so a lower score is not a warning tint invented for the UI, it is the logo's
red doing its job.

Background atmosphere is the ribbon blurred into the field with `color-mix`, at
8–13% strength. Light mode is a cool paper (`#f7f8fa`), not warm cream.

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

## Components

- **Controls** are 30–34px tall, 4px radius, `--line` border; pressed state
  swaps the border and ink to `--accent`. Buttons only.
- **Primary buttons** are ink on paper (near-white on obsidian, near-black on
  paper) and square at 4px; accent green is feedback on hover, not the resting
  fill. There are no rounded pills.
- **Cards** are 4px radius with a 1px `--line` edge, no decorative gradient and
  no lift-on-hover. Height is content-driven, and grids stretch cards to equal
  height.
- **Score meters** are 3px tracks with 1px ends; the fill is the band colour, so
  the catalog reads as a measurement, not decoration.
- **Icons** are inline SVG with a single 1.7px stroke. No emoji as icons.
- **No pure white.** Light surfaces are tinted (`#fcfdfd`), and accent ink is
  `#f7fffb`.

## Motion

- One easing curve: `cubic-bezier(0.16, 1, 0.3, 1)`.
- Sections fade and rise 14px on first view. The hidden state is scoped to
  `.js`, so content is fully visible if JavaScript never runs.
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
- No gradient text, no blinking carets, no decorative section counters, no
  purple-to-blue AI gradient.
