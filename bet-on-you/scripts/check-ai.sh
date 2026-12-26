#!/usr/bin/env bash
# Asks the live AI server for one real plan. Costs a few pence.
set -euo pipefail
URL=${1:-https://bet-on-you-ai.vercel.app}
OUT=$(mktemp)

code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
[ "$(code "$URL/")" = 404 ] || { echo "The home page should show nothing"; exit 1; }
[ "$(code -d '{}' "$URL/api/plan")" = 403 ] || { echo "Strangers should be refused"; exit 1; }

curl -sS --max-time 70 -w 'Status %{http_code} after %{time_total}s\n' -o "$OUT" -H 'Origin: capacitor://localhost' -H 'Content-Type: application/json' "$URL/api/plan" \
  -d '{"goal":"Open my own bakery","minutesPerDay":60,"daysPerWeek":5,"months":12,"level":"new","have":"A good oven and a sister who does accounts","hurdle":"I work full time"}'
jq . "$OUT"
[ "$(jq -r .source "$OUT")" = claude ] || { echo "That was a starter plan, so the AI didn't answer. Check the key and the credit."; exit 1; }

for _ in 1 2 3 4 5 6; do LAST=$(code -d '{}' "$URL/api/plan"); done
[ "$LAST" = 429 ] || { echo "The limit isn't working (got $LAST). Remove the key in Vercel until it is."; exit 1; }
echo "Real plan, no screens, strangers refused, limit working."
