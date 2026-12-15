#!/usr/bin/env bash
# The agent's clock. The OpenCode automations are the primary clock; this is the
# manual fallback and the daily health job.
#
#   scripts/wake.sh daily     health, audit, live routes        (no model spend)
#   scripts/wake.sh weekly    one backlog item, shipped + pushed
#   scripts/wake.sh monthly   benchmark + metrics + milestone
#
# `weekly` and `monthly` call `opencode run` with the standing prompt in
# scripts/MAINTAINER_PROMPT.md, so the process lives in the repo. Logs land in
# `.wake/`.
set -euo pipefail
cd "$(dirname "$0")/.."

mode="${1:-daily}"
mkdir -p .wake
log=".wake/$(date -u +%Y-%m-%dT%H%M)-${mode}.log"
model="${OPENCODE_MODEL:-console-opendesign/deepseek-v4.1-flash}"

say() { printf '%s %s\n' "$(date -u +%FT%TZ)" "$*"; }

case "$mode" in
  daily)
    {
      say "daily health"
      npm audit --audit-level=high || say "npm audit reported findings"
      PORT="${PORT:-4181}" npm run verify
      for route in / /playground /pdf /privacy /changelog; do
        code=$(curl -fsS -o /dev/null -w '%{http_code}' "https://tinymodel.stream${route}" || echo 000)
        say "live ${route} ${code}"
        [ "$code" = "200" ] || exit 1
      done
      say "daily ok"
    } >>"$log" 2>&1
    ;;

  weekly|monthly)
    prompt="$(cat scripts/MAINTAINER_PROMPT.md)"
    say "agent run: ${mode}"
    opencode run \
      --auto \
      --archived \
      --title "tinymodel ${mode} $(date -u +%F)" \
      --model "$model" \
      "${prompt}

Mode for this run: ${mode}. Work in $(pwd); the repo is the memory and the loop never ends." \
      >>"$log" 2>&1
    ;;

  *)
    echo "usage: $0 [daily|weekly|monthly]" >&2
    exit 2
    ;;
esac

echo "log: $log"
