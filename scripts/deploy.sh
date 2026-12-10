#!/usr/bin/env bash
# Build and deploy the site to Cloudflare Pages.
#
# Requires:
#   CLOUDFLARE_API_TOKEN  - Cloudflare dashboard > My Profile > API Tokens
#   CLOUDFLARE_ACCOUNT_ID - Workers & Pages overview page
#
# Optional:
#   CF_PAGES_PROJECT - Pages project name (default: tinymodel-stream)
#   CF_PAGES_BRANCH  - production branch (default: main)
set -euo pipefail
cd "$(dirname "$0")/.."

: "${CLOUDFLARE_API_TOKEN:?Set CLOUDFLARE_API_TOKEN first (My Profile > API Tokens in the Cloudflare dashboard)}"
: "${CLOUDFLARE_ACCOUNT_ID:?Set CLOUDFLARE_ACCOUNT_ID first (shown on the Workers & Pages overview page)}"

PROJECT="${CF_PAGES_PROJECT:-tinymodel-stream}"
BRANCH="${CF_PAGES_BRANCH:-main}"

npm run build

if npx wrangler pages project list 2>/dev/null | grep -q "$PROJECT"; then
  echo "Pages project '$PROJECT' already exists."
else
  echo "Creating Pages project '$PROJECT'…"
  npx wrangler pages project create "$PROJECT" --production-branch "$BRANCH"
fi

npx wrangler pages deploy dist --project-name "$PROJECT" --branch "$BRANCH"
