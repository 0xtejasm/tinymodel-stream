# BACKLOG

One line per item. Only three may be `next` at a time. `later` is not a promise.

## next

1. **Prerender model and task routes for per-route metadata.** The served HTML
   is the SPA shell; title, description and FAQ JSON-LD are set after JS runs.
   _Done when_ a crawler that does not execute JavaScript sees each route's real
   title, description, canonical and structured data in the response body.
2. **Four agentic task cards** with local pipelines and downloadable artifacts
   (Mon 4 Jan).
3. **Metrics snapshot** from Search Console + Cloudflare aggregates.

## later

- Email capture with double opt-in, after 10k monthly visits.
- Desktop/Tauri build for files above the browser memory ceiling.
- WebKit route run once the host has its system libraries; Firefox is the
  current second-engine gate (`npm run verify:firefox`).

## shipped

- **Mobile and keyboard pass** (2026-12-15) — a `?` shortcut map (dialog with a
  focus trap, Escape, footer trigger, axe-clean in both themes), swipe-left to
  close the history drawer, a 320/360/768 overflow audit across 14 routes, and a
  repeatable Firefox route gate (`npm run verify:firefox`, 16/16). WebKit is
  blocked by 101 missing host libraries and was not run; Firefox is the second
  engine. 212/212 fast checks, 15/15 full checks.
- **Run inspector** (2026-12-15) — every finished answer carries a tok/s chip;
  expanding it shows the stages that actually ran, their durations, the device
  and the artifact. The chat pipeline reads the prompt and writes the reply, so
  those are the only two stages listed: no chunk or merge row appears because
  the worker never runs one. Held in memory for the tab; restored chats carry no
  fake numbers. 15/15 full checks.
- **Five local PDF task pages** (2026-12-15) — `/tasks` plus redact, OCR,
  extract text, split pages and read offline. Each page names its engine cost,
  states its limits, carries FAQ structured data and opens the real tool. No
  page loads a model or engine on open; 178/178 checks, axe 0.
- **No analytics beacon** (2026-12-15) — Cloudflare was injecting Web Analytics
  into browser HTML at the edge. HTML now sends `Cache-Control: no-transform`
  (which stops the injection) and a targeted CSP; browser loads of `/`,
  `/playground`, `/pdf`, a model page and a task page make zero requests to
  `cloudflareinsights.com` or `/cdn-cgi/rum`. Assets keep compression.
- **On-device history rail** (2026-12-14) — `/playground` lists saved chats
  grouped Today / 7 days / Older, with rename, delete and New chat; a column on
  wide screens, a drawer under 900px. Chats are stored only when local history
  is on; delete removes the record and its message body; turning local history
  off erases both.
- **Conversation surface** (2026-12-13) — `/playground` is one 48rem column:
  bar with New chat, model pill and Local, transcript as the page, docked
  composer, model card in a non-modal sheet.

## no

- Uploads, server processing, or a "large file" cloud tier.
- Accounts, credits, per-page metering, or client-side DRM.
- Analytics beacons, cookies, or third-party trackers.
- React/Next.js rewrite.
- Model vendor sponsorship that changes ranking or placement.
- Avatars, fake "thinking" animations, or a chat skin that hides model size.
