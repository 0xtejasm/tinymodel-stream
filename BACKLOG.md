# BACKLOG

One line per item. Only three may be `next` at a time. `later` is not a promise.

## next

1. **Ship five task pages** — redact without uploading, OCR a scan offline,
   flatten a PDF, remove pages, extract pages. Each embeds the existing tool,
   one H1 matching the query, three FAQs, sibling links, and a 40-second clip.
   _Done when_ the routes are live, linked from `/pdf`, and in the sitemap.
2. **Prerender model and task routes** — per-route `<title>`, description, OG
   image, canonical. _Done when_ `curl` shows distinct metadata for
   `/models/<id>` and each task route.
3. **Metrics snapshot** — Search Console + Cloudflare aggregates into
   `METRICS.md` with a date and the ladder position. No beacons.
   _Done when_ the first entry exists and M0 is either met or the gap is listed.

## later

- Commit a Firefox/WebKit route smoke run; state the supported matrix.
- Precache the PDF chunk so `/pdf` opens offline after the first visit.
- A shareable result card (`?run=` encoded, no account).
- Five more task pages (metadata, court filing, invoice OCR, split, compress).
- Email capture with double opt-in, after 10k monthly visits.
- Desktop/Tauri build for files above the browser memory ceiling.

## no

- Uploads, server processing, or a "large file" cloud tier.
- Accounts, credits, per-page metering, or client-side DRM.
- Analytics beacons, cookies, or third-party trackers.
- React/Next.js rewrite.
- Model vendor sponsorship that changes ranking or placement.
