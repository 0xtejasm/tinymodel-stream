# RETRO

Append-only. One short entry per shipped pulse; a longer one per weekly review.
Newest entries go at the bottom. The point is to change one thing, not to write
a diary.

Format:

```
## YYYY-MM-DD — mode

Shipped:
- ...
Worked:
- ...
Slowed us:
- ...
Try next:
- ...
```

## 2026-12-15 — bootstrap + first pulses

Shipped:
- Run inspector with real measured stages and a tok/s chip.
- Mobile and keyboard pass: `?` shortcut map, drawer swipe, 320/360/768 audit,
  Firefox route gate.
- The process itself: `AGILE.md`, `RETRO.md`, and a maintainer prompt that reads
  the repo instead of carrying stale instructions in an automation.

Worked:
- Reading the edge aggregates found a real privacy bug (injected Web Analytics)
  that no code review would have caught. Measure the live system, not just the
  source.
- Small, verified increments: fast suite, full suite, Firefox, axe, live check,
  then commit. Every release was reversible in one commit.
- Writing the "done when" before building kept the run inspector honest: the
  chat worker has no chunk/merge step, so neither row was shown.

Slowed us:
- Deploying before the final commit leaves `/changelog` one commit behind by
  construction. Accept it or build the changelog from a tag.
- WebKit downloaded but would not launch: 101 missing host packages. We accepted
  Firefox as the second engine and wrote the gap down.
- Two test flushes: the shortcut key mapping and the drawer transition needed
  the test to wait for the slide-in. Test the observable state, then wait for it.

Try next:
- Prerender per-route metadata for task and model pages; the server still sends
  the SPA shell's head.
- Keep the weekly retro real: one process change per week, measured next month.
- When the queue is empty, audit the funnel against the non-negotiables instead
  of inventing a redesign.
