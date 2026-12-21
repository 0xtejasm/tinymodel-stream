# AGILE

The never-ending loop. `PLAN.md` is the destination, `STATE.md` is where we are,
`BACKLOG.md` is the queue, `RETRO.md` is what we learned, and this file is the
method. Read it first on every run.

## Horizon

- **1 year** — reach M2–M3: a task page ranks, the PDF studio becomes a habit,
  and engine downloads cross 10,000.
- **3 years** — reach M4–M5: the neutral default for "do this to my document
  without uploading it", 1,000,000 engine downloads, cited by model vendors.
- **10 years** — the default private layer for on-device document and model
  work: more languages, more platforms, agent tasks, and the same promise. The
  million is a checkpoint, not the finish.

The ladder is asymptotic. After M5, add M6 and M7 and new dimensions (languages,
platforms, artifact types). Every milestone is chosen so it creates the next
question. There is no final release.

## Cadence

| When | Mode | Job | Output |
| --- | --- | --- | --- |
| Every 6 hours | pulse | one verified increment | deploy + commit + STATE line |
| Daily 08:00 | health | live 200s, audit, advisories | log in `.wake/` |
| Manual (owner-run) | weekly | retrospective + grooming + one growth item | `RETRO.md` + `BACKLOG.md` |
| 1st of the month | monthly | benchmark, metrics, milestone, re-plan | `METRICS.md` + ladder |

The 6-hour pulse is the heartbeat. The weekly is where the method changes, but
the owner deleted its 09:00 automation on 2026-12-21, so it now runs only when
someone asks for it. The monthly is where the destination is re-checked. None of
them may be marked "done"; the cron repeats forever.

## One item, one loop

1. Take the first *ready* item from `BACKLOG.md` → `next`: dated items wait for
   their date, and an item without a defined check is not ready. WIP limit:
   three.
2. Write the observable outcome and the check that fails today and passes after.
3. Build the smallest reversible increment.
4. Verify: `npm run verify`; add `verify:full` for model/PDF paths and
   `verify:firefox` / `verify:webkit` for UI paths.
5. Deploy, then check the live route and the browser console.
6. Commit, push, update `STATE.md`; add a dated `METRICS.md` line if a number
   moved.
7. Append one retro line: what worked, what slowed us, what to try next.
8. Groom the queue (below). Then stop. The next pulse starts the loop again.

## Definition of ready

An item may enter `next` only when it:

- names a user-visible outcome, not an implementation;
- names the check that proves it and fails today;
- fits one pulse, or is sliced until it does;
- is not dated for a future run (it becomes ready on that date);
- needs no approval-gated dependency (paid service, PR merge, new dependency,
  host change). If it does, record the gate in `STATE.md` and pick another.

## Definition of done

- `npm run verify` green, plus the relevant full/Firefox/WebKit gate.
- Deployed and live-checked: status, console, and no analytics beacon.
- `STATE.md` updated; `METRICS.md` if a number moved; `DECISIONS.md` if a "no"
  was made.
- Non-negotiables intact (no uploads, accounts, beacons, cookies, trackers;
  sized consent; redaction guarantee).
- One retro line appended.

## Never-empty queue

The loop must always have somewhere to go:

1. If `next` is empty, promote the highest-value unblocked item from `later`.
2. If `later` is empty, run a short audit: read the funnel in `PLAN.md`, the last
   four `RETRO.md` entries, and the non-negotiables; write the smallest provable
   improvement as the next item.
3. Only then may the pulse stop for the day. The queue is never left empty.

## Learning loop

Metric → hypothesis → smallest test → measure → keep, iterate, or revert. One
variable at a time. A redesign needs four flat weeks and a specific new page or
proof to test, not boredom. A failed check is data; write it in `STATE.md` and
move to another item after two attempts on the same item.

## Retrospective ritual

- **Pulse:** one line in `RETRO.md` after the item ships.
- **Weekly:** read the last four entries, keep the cadence, and change one
  process thing. The change goes in `AGILE.md` or the maintainer prompt, not in
  a chat message.
- **Monthly:** check whether the process change from the last month moved a
  leading indicator; if not, revert it and say so.

## Guardrails

- The non-negotiables in `PLAN.md` outrank any speed goal.
- Numbers are measured or labelled "estimated". No invented metrics.
- Increments are reversible; a big unreviewed change is a regression.
- The product is the proof: if a page promises it, the shipped tool must do it.
- Never say "I can't"; find the open-source path or write the blocker honestly.
