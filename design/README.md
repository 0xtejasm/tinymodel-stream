# Design

The live design system is documented in [`../DESIGN.md`](../DESIGN.md). Its
palette, type and signature rules come from the hand-drawn logo
(`tinymodels-logo.svg`), which is the source of truth.

This folder keeps the original exploration files:

- `tinymodels-logo.svg` — the canonical logo, mirrored at `public/tinymodels-logo.svg`.
- `landing.html` — the early static mock. It predates the SolidJS implementation
  and is kept for history only; it is **not** the source of truth.
- `landing.fig` — editable OpenPencil document imported from that mock.
- `landing.png` — preview render of the `.fig`.

The mock used gradient text and other effects the shipped site intentionally
dropped. Change the code (`src/style.css`, `src/*.tsx`) and this folder's logo
instead of editing the mock.
