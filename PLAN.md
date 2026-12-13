# PLAN

The operating plan for tinymodel.stream. `STATE.md` says where we are, `BACKLOG.md`
says what is next, `DECISIONS.md` says why we said no. This file says where we are
going and how we know.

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

## The loop

| When | Job | Where |
| --- | --- | --- |
| Every push/PR | build + fast suite + axe | GitHub Actions `verify` |
| Nightly 03:00 UTC | real model, Stop, PDF parse/redact, OCRia | GitHub Actions `nightly` |
| Daily 09:00 | live 200s, audit, dependency advisories | local timer (`scripts/wake.sh daily`) |
| Monday 09:00 | one growth item, ship, update docs | local timer (`scripts/wake.sh weekly`) |
| 1st of month | benchmark re-run, metrics snapshot, milestone check | `scripts/wake.sh monthly` |

The local timer calls `opencode run` with the prompt in `scripts/wake.sh`, so the
loop works with the model this machine is already authenticated for. GitHub is the
public clock; the local timer is the agent's clock. If the machine is off, runs are
late; the repo state makes the next run safe.

## Definition of done for this phase

A stranger can clone, `npm ci`, `npm run verify` and get green; deploy with one
command; the live site responds on every route with no console errors; and one
task page beyond the tool has shipped. Everything after that is maintenance or a
measured growth item — not construction.
