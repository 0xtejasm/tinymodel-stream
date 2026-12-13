#!/usr/bin/env bash
# The agent's clock.
#
#   scripts/wake.sh daily     health, audit, live routes        (no model spend)
#   scripts/wake.sh weekly    one backlog item, shipped + pushed
#   scripts/wake.sh monthly   benchmark + metrics + milestone
#
# `weekly` and `monthly` call `opencode run` with the standing prompt, so they
# work wherever this machine is authenticated. Logs land in `.wake/`.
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

Mode for this run: ${mode}. Start by reading PLAN.md, STATE.md, BACKLOG.md and DECISIONS.md in $(pwd)." \
      >>"$log" 2>&1
    ;;

  *)
    echo "usage: $0 [daily|weekly|monthly]" >&2
    exit 2
    ;;
esac

echo "log: $log"
