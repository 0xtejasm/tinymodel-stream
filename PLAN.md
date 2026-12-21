# PLAN

The operating plan for tinymodel.stream. `STATE.md` says where we are, `BACKLOG.md`
says what is next, `DECISIONS.md` says why we said no, `AGILE.md` says how the
loop never stops, and `RETRO.md` says what we learned. This file says where we
are going and how we know.

## What we are

A neutral, static instrument for tiny open models and local document work. The
benchmark earns trust; the PDF studio earns traffic; the privacy claim is the
brand. The file never leaves the tab. That sentence is the product and the moat.

## The one number

We do not add analytics beacons. A beacon would put a row in the Network tab and
break the only proof we sell. So we count what the edge already sees, and we say
so:

- **Engine downloads** — requests for the 30 MB PDF engine (23 MB parser + 7 MB
  OCR) on `assets.tinymodel.stream`. One download is one person who tried the
  tool and paid the data cost. This is the primary ladder number.
- **Visits and queries** — Cloudflare aggregate request counts and Google Search
  Console (impressions, clicks, position). No identifiers, no cookies.
- **Documents exported / OCR runs** — not observable by design. We estimate from
  engine downloads and say "estimated" whenever we quote it.

**1,000,000 downloads = 1,000,000 cumulative engine downloads.** A download is an
intent event, not a pageview: the visitor read the size, chose it, and got the
tool. It is the closest honest proxy for "someone used this on a real document."

## The ladder

| Milestone | Engine downloads (cumulative) | Leading indicators |
| --- | --- | --- |
| M0 Instrument | 0 | CI green, 10 task routes indexed, Search Console verified |
| M1 Signal | 1,000 | 10 indexed pages, 1 query in top 20, first inbound link |
| M2 Pull | 10,000 | 100 organic clicks/week, 3 queries in top 10, 20% returning |
| M3 Habit | 100,000 | 1,000 clicks/week, 10 task routes ranking, 500 email subscribers |
| M4 Default | 500,000 | "redact pdf without uploading" top 3, cited by 5 model vendors |
| M5 Goal | 1,000,000 | 10,000 clicks/week, 5,000 subscribers, steady "can we pay" inbound |

A milestone moves only when the number is measured, not projected. If four weeks
pass with no movement, the response is a new task page or a better proof clip —
never a redesign.

## Beyond the million

The million is a checkpoint. The long horizon is to be the neutral, private
default for on-device document and model work: more languages, more platforms,
agent tasks, and the same promise that the file never leaves the tab. After M5
the ladder continues (M6, M7, new dimensions), and every milestone is chosen to
create the next question. There is no final release. `AGILE.md` is how the work
keeps moving between milestones.

## The funnel

```
impression → click → tool opened → engine downloaded → document finished → return
```

The middle two are ours. The last two are the user's, on their device, unobserved.
So the growth lever is the first two: match a search query with a page that opens
the tool above the fold and proves the privacy claim in under a minute.

## The growth engine: task pages

One route per real query, each with the tool embedded, a 40-second proof clip,
three FAQ answers, and links to sibling tools. Ten to start:

1. redact a PDF without uploading
2. OCR a scanned PDF locally
3. flatten a PDF before sharing
4. remove pages from a PDF
5. rotate and reorder PDF pages
6. extract pages from a PDF
7. clean PDF metadata
8. redact a PDF for court filing
9. OCR an invoice offline
10. split a PDF without a server

The benchmark is the credibility layer behind every page, not a separate audience.
Do not blur the two in one headline.

## Non-negotiables

- No uploads. No server ever touches a document, prompt, or OCR result.
- No accounts, no pricing, no credits until the audience exists.
- No tracking beacons, cookies, or fingerprinting. Edge aggregates only.
- No model download without an explicit, sized, reversible consent.
- Every published score reproducible from a committed script on a named device.
- "Reference" and "yours" are never blurred.
- No gradient text, emoji-as-icons, or generic generated-UI conventions.

## Design sequence

The conversation surface ships in weekly slices, each one visible and reversible.
One slice per Monday run; no slice starts on a red build.

| Date | Slice | Accepted when |
| --- | --- | --- |
| Mon 14 Dec | **Surface.** The page is the conversation: one 48rem column, top bar, docked composer, model pill opens a Local sheet. The two-column panel is deleted. | `/playground` at 1440 and 360 is one column; composer focuses with `/`; gate still blocks downloads; verify green |
| Mon 21 Dec | **History.** On-device rail: Today / 7 days / Older, rename, delete, new chat. Chats survive reload, never leave the tab. | Two conversations survive reload; delete removes the record and the cache entry; rail is a drawer under 900px |
| Mon 28 Dec | **Runs.** Answer chip (tok/s), hover actions, and a run inspector that shows real stages, durations and device for a generation or a PDF task. | The inspector matches the actual worker stages; no stage appears that did not run |
| Mon 4 Jan | **Tasks.** Four honest task cards that execute local pipelines (summarise a PDF, extract JSON, rewrite, redact) with step timelines and a downloadable artifact. | Each card runs end-to-end locally; OCR/engine consent still precedes any download |
| Mon 11 Jan | **Polish.** Mobile drawer gestures, keyboard map, 320/360 pass, Firefox/WebKit route run, motion budget. | No overflow, no console errors, axe clean on all routes |

Status: the surface slice shipped early on **2026-12-13**: one column, the
conversation bar, the docked composer, and the model card in a Local sheet.
History is now the current item; the remaining dates stand.

Task pages do not disappear: they resume the week after the surface lands, because
search intent is the growth engine and the surface is what makes a first visit
stick. Until then the surface is the only new construction.

## The loop

The method is `AGILE.md`; the canonical instructions are
`scripts/MAINTAINER_PROMPT.md`. The loop never ends.

| When | Mode | Job | Where |
| --- | --- | --- | --- |
| Every 6 hours | pulse | one verified increment, deploy, docs, retro | OpenCode automation |
| Daily 08:00 | health | live 200s, audit, dependency advisories | `scripts/wake.sh daily` |
| Monday 09:00 | weekly | retrospective, grooming, one growth item | manual (automation removed 2026-12-21) |
| 1st of month | monthly | benchmark, metrics, milestone, re-plan | OpenCode automation |

Each run reads the repo first and acts like the owner. The markdown files are the
memory, so a missed or late run is safe: the next run reconciles `STATE.md` with
`git log` and the live site before it ships anything.

## Definition of done for this phase

A stranger can clone, `npm ci`, `npm run verify` and get green; deploy with one
command; the live site responds on every route with no console errors; and one
task page beyond the tool has shipped. Everything after that is maintenance or a
measured growth item — not construction.
