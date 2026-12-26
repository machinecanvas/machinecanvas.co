#!/usr/bin/env bash
# Puts the AI server on Vercel. Safe to run again: it updates what's there.
# Needs VERCEL_TOKEN and ANTHROPIC_API_KEY in the environment, and the Vercel CLI as $VERCEL.
set -euo pipefail
: "${VERCEL_TOKEN:?Add the VERCEL_TOKEN secret}" "${ANTHROPIC_API_KEY:?Add the ANTHROPIC_API_KEY secret}"

PROJECT=bet-on-you-ai
RULE="Plans per address"
export VERCEL_TELEMETRY_DISABLED=1
vc() { "$VERCEL" --scope machinecanvas "$@"; }

echo "1. Project"
vc project inspect "$PROJECT" >/dev/null 2>&1 || vc project add "$PROJECT"
printf server | vc env add BUILD_TARGET --environment production --no-sensitive --force --yes --project "$PROJECT"

echo "2. Limit: 5 tries per address every 10 minutes. This comes before the key, so the key is never there without it."
RULES=$(vc firewall rules list --json --project "$PROJECT")
if [[ $RULES != *"$RULE"* ]]; then
  vc firewall rules add "$RULE" --condition '{"type":"path","op":"pre","value":"/api"}' \
    --action rate_limit --rate-limit-window 600 --rate-limit-requests 5 --rate-limit-keys ip --yes --project "$PROJECT"
  # A draft left behind would look finished to the next run, so take it away if it can't go live.
  vc firewall publish --project "$PROJECT" --confirm-name "$PROJECT" || { vc firewall rules remove "$RULE" --yes --project "$PROJECT"; exit 1; }
fi

echo "3. Key"
printf %s "$ANTHROPIC_API_KEY" | vc env add ANTHROPIC_API_KEY --environment production --sensitive --force --yes --project "$PROJECT"

echo "4. Deploy"
# From a clean copy, so nothing but the app's own source is sent.
COPY=$(mktemp -d)
git archive HEAD . ':!ios' ':!scripts' | tar -x -C "$COPY"
vc deploy "$COPY" --prod --yes --project "$PROJECT"
