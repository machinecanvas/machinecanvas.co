#!/usr/bin/env bash
# Asks the live AI server for one real plan. Costs a few pence.
set -euo pipefail
URL=${1:-https://bet-on-you-ai.vercel.app}
OUT=$(mktemp)

code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
# A new address takes a moment to reach everywhere. The icon isn't under /api, so waiting doesn't use up the limit.
for _ in $(seq 30); do READY=$(code "$URL/icon.svg" || true); [ "$READY" = 200 ] && break; sleep 2; done
echo "Server ready: $READY"
[ "$READY" = 200 ]

HOME_PAGE=$(code "$URL/"); echo "Home page: $HOME_PAGE"
[ "$HOME_PAGE" = 404 ] || { echo "The home page should show nothing"; exit 1; }
STRANGER=$(code -d '{}' "$URL/api/plan"); echo "Stranger: $STRANGER"
[ "$STRANGER" = 403 ] || { echo "Strangers should be refused"; exit 1; }

echo "Privacy page: $(code "$URL/privacy"), help page: $(code "$URL/support") (503 means COMPANY_DETAILS or SUPPORT_EMAIL is missing)"

# Only the count is printed, as these logs are public.
LIST=$(mktemp)
ACCOUNTS=$(curl -sS --max-time 20 -o "$LIST" -w '%{http_code}' -H 'Origin: capacitor://localhost' -H 'Content-Type: application/json' -d '{}' "$URL/api/people/list")
case $ACCOUNTS in
  200) echo "Accounts: on, $(jq '.people | length' "$LIST") on the list" ;;
  503) echo "Accounts: not switched on yet" ;;
  *) echo "Accounts: got $ACCOUNTS"; exit 1 ;;
esac

curl -sS --max-time 70 -w 'Status %{http_code} after %{time_total}s\n' -o "$OUT" -H 'Origin: capacitor://localhost' -H 'Content-Type: application/json' "$URL/api/plan" \
  -d '{"goal":"Open my own bakery","minutesPerDay":60,"daysPerWeek":5,"months":12,"level":"new","have":"A good oven and a sister who does accounts","hurdle":"I work full time"}'
jq . "$OUT"
[ "$(jq -r .source "$OUT")" = claude ] || { echo "That was a starter plan, so the AI didn't answer. Check the key and the credit."; exit 1; }

for _ in 1 2 3 4 5 6; do LAST=$(code -d '{}' "$URL/api/plan"); done
[ "$LAST" = 429 ] || { echo "The limit isn't working (got $LAST). Remove the key in Vercel until it is."; exit 1; }
echo "Real plan, no screens, strangers refused, limit working."
