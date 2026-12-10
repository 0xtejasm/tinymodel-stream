#!/usr/bin/env bash
# Attach a custom domain to the Pages project and create its DNS record.
#
# Usage: scripts/connect-domain.sh [domain]   (default: tinymodel.stream)
#
# Requires a token with Pages:Edit, Zone:Read and DNS:Edit, plus:
#   CLOUDFLARE_API_TOKEN
#   CLOUDFLARE_ACCOUNT_ID
set -euo pipefail

DOMAIN="${1:-tinymodel.stream}"
PROJECT="${CF_PAGES_PROJECT:-tinymodel-stream}"
API="https://api.cloudflare.com/client/v4"

: "${CLOUDFLARE_API_TOKEN:?Set CLOUDFLARE_API_TOKEN first}"
: "${CLOUDFLARE_ACCOUNT_ID:?Set CLOUDFLARE_ACCOUNT_ID first}"

AUTH=(-H "Authorization: Bearer $CLOUDFLARE_API_TOKEN")
JSON=(-H "Content-Type: application/json")

echo "Looking up zone for $DOMAIN…"
ZONE_ID=$(curl -sf "${AUTH[@]}" "$API/zones?name=$DOMAIN" | python3 -c '
import json, sys
data = json.load(sys.stdin)
if not data.get("success") or not data.get("result"):
    sys.exit(1)
print(data["result"][0]["id"])
') || { echo "Zone not found. Is $DOMAIN on this Cloudflare account, and does the token have Zone:Read?"; exit 1; }
echo "Zone: $ZONE_ID"

EXISTING=$(curl -s "${AUTH[@]}" "$API/zones/$ZONE_ID/dns_records?name=$DOMAIN")
COUNT=$(printf '%s' "$EXISTING" | python3 -c 'import json, sys; print(len(json.load(sys.stdin).get("result") or []))')

if [ "$COUNT" -eq 0 ]; then
  echo "Creating proxied CNAME $DOMAIN -> $PROJECT.pages.dev…"
  curl -s "${AUTH[@]}" "${JSON[@]}" -X POST "$API/zones/$ZONE_ID/dns_records" \
    --data "{\"type\":\"CNAME\",\"name\":\"$DOMAIN\",\"content\":\"$PROJECT.pages.dev\",\"proxied\":true}" \
    | python3 -c 'import json, sys; d = json.load(sys.stdin); print("  ", "ok" if d.get("success") else d.get("errors"))'
else
  echo "A DNS record for $DOMAIN already exists; leaving it alone."
fi

echo "Attaching $DOMAIN to Pages project '$PROJECT'…"
curl -s "${AUTH[@]}" "${JSON[@]}" -X POST \
  "$API/accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects/$PROJECT/domains" \
  --data "{\"name\":\"$DOMAIN\"}" \
  | python3 -c '
import json, sys
d = json.load(sys.stdin)
if d.get("success"):
    r = d["result"]
    print("  attached:", r.get("name"), "->", r.get("domain") or "")
else:
    print("  errors:", d.get("errors"))
'
