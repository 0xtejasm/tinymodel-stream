# Launch notes

Drafts for the owner to publish from a personal account. They are not posted by
the maintainer, and nothing here creates an account. Read each community's
self-promotion rules first; if a subreddit restricts launch posts, use its
weekly thread or skip it. Do not ask for upvotes, and do not post the same text
to all three on the same day.

The one-sentence claim, used everywhere:

> tinymodel.stream runs a PDF studio and a tiny-model benchmark in the browser
> tab. The document is never uploaded, there is no account, and there is no
> analytics beacon.

## Prove it before posting

\`\`\`bash
node scripts/proof-no-upload.mjs
\`\`\`

It opens the live `/pdf`, selects `tests/fixtures/text.pdf`, exports a new file,
and records any request carrying the filename or a `%PDF` body, any POST/PUT to
the site's own origin after the file is chosen, and any Cloudflare analytics
request. Expected tail:

\`\`\`
proof: document requests    0
proof: analytics requests   0
proof: PASS — no request carried the document
\`\`\`

The script proves the requests the browser made. It cannot prove a negative
about the browser itself; the code is MIT and there is no backend for the file.
Say that if someone asks.

## Show HN

**Title:** Show HN: A browser-only PDF studio and tiny-model bench, no uploads

**Body:**

Hi HN — I built tinymodel.stream. It has two halves: a PDF studio (redact, OCR,
extract, split, rotate, remove metadata) and a benchmark and playground for tiny
open models. Everything runs in the tab. There is no backend for the document,
no account, no cookie and no analytics beacon.

The PDF side is what I use: open a file, mark a box, export. A marked page
becomes an image with no text operators; the other pages keep their text. There
is also an opt-in “flatten every page” export and a clean-export path that drops
the Title, Author, Subject, Keywords, Producer, Creator and date fields.

Limits, because they matter: redaction only burns the pages you mark, and it is
not a compliance certificate; OCR reads Latin script and needs a one-time ~15 MB
engine download; the reader takes files up to 60 MB and 400 pages; the models
are 135M–1.1B and will not match a hosted model.

Code (MIT): https://github.com/0xtejasm/tinymodel-stream

I would rather hear where it breaks than where it is clever.

## r/privacy

**Title:** A browser PDF tool that makes no request with your file — here is the proof script

**Body:**

I maintain tinymodel.stream, a static site with a PDF studio and a tiny-model
bench. It has no account, sets no cookies, and ships no analytics or third-party
scripts. The PDF is read in the tab; the only optional download is the open
OCR/parser engine, after a sized consent.

So that “no upload” is not just a sentence on a page, I wrote a Playwright
script that opens the live tool, selects a PDF, exports it, and records any
request whose URL or body carries the file, any POST/PUT to the site's own
origin after the file is chosen, and any Cloudflare analytics request. It prints
zero for all three:

\`\`\`bash
node scripts/proof-no-upload.mjs
\`\`\`

Honest limits: Cloudflare still sees the request metadata needed to serve the
page, as any host does; the proof covers the requests this browser made, not a
negative about the browser; and the redaction is page-level, not a compliance
certificate.

Tool: https://tinymodel.stream/pdf
Privacy page: https://tinymodel.stream/privacy
Terms, including device load and data cost: https://tinymodel.stream/terms

## r/pdf

**Title:** A no-upload PDF studio: redact a page, OCR a scan, extract or split pages

**Body:**

I got tired of upload-first PDF sites, so tinymodel.stream opens the file in the
tab and keeps it there. No account, no server copy, no watermark.

What works today: view page thumbnails; rotate, reorder, delete and extract
pages; draw redaction boxes and export (a marked page becomes a flat image with
no text operators); flatten every page on export; export a new file with no
Title/Author/Subject/Keywords/Producer/Creator/dates; OCR a scan or an invoice
with a local engine; extract text; split or read offline.

What it does not do: it is not a compliance certificate, redaction only burns
the pages you mark, attachments or annotations on copied pages may survive, OCR
reads Latin script, and the reader takes up to 60 MB / 400 pages. The OCR engine
is a one-time ~15 MB download; page edits need no engine.

https://tinymodel.stream/pdf

If you try it, tell me which job failed and on what file size — that is more
useful than a star.

## 30-second proof clip

Record the screen, not a slide.

1. 0:00 — Open `https://tinymodel.stream/pdf` with DevTools → Network, “Preserve
   log” on, then clear the list.
2. 0:05 — Choose a PDF. Point at the Network list: page assets only.
3. 0:12 — Type `text.pdf` in the Network filter: no results. Clear it; filter
   `POST`: none.
4. 0:18 — Draw one redaction box and press Export. Show the download and the
   still-empty `POST` filter.
5. 0:26 — End on `/privacy` and the line “no cookies, no tracking”.
6. Post the terminal output from `node scripts/proof-no-upload.mjs` beside it.

## Do not claim

- “100% secure”, “anonymous”, “untraceable”, or “GDPR compliant”.
- “Replaces Adobe”, “unlimited”, or “works with every PDF”.
- That a redaction is a legal compliance certificate.
- That the tiny models match a hosted model.
- That the site has users, downloads or rankings it has not measured.

## After posting

- Reply with the real limits, not a sales line.
- If a thread turns hostile, link the proof script and stop arguing.
- Record the referrer and the engine-download count in `METRICS.md` only if the
  edge numbers actually moved; do not infer from a post.
