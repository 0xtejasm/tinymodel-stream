#!/usr/bin/env bash
# Deploy the Worker and its static assets.
#
# Local use needs a logged-in wrangler (`npx wrangler login`). CI supplies
# CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID instead.
#
#   npm run deploy
#   scripts/deploy.sh
#
# Hashed assets from earlier releases are merged into this build before it is
# uploaded (Cloudflare's "include assets needed by older pages" guidance), so a
# page that loaded before the deploy can still fetch its lazy chunks. The
# archive is updated only after a successful deploy; a failed archive is a
# warning, not a failed deploy.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  echo "No CLOUDFLARE_API_TOKEN: using the local wrangler login."
fi

npm run build
node scripts/retain-assets.mjs prepare
node scripts/upload-assets.mjs
npx wrangler deploy
node scripts/retain-assets.mjs archive ||
  echo "warning: could not archive assets; older pages will not be retained"
