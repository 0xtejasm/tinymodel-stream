#!/usr/bin/env bash
# Deploy the Worker and its static assets.
#
# Local use needs a logged-in wrangler (`npx wrangler login`). CI supplies
# CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID instead.
#
#   npm run deploy
#   scripts/deploy.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then
  echo "No CLOUDFLARE_API_TOKEN: using the local wrangler login."
fi

npm run build
exec npx wrangler deploy
