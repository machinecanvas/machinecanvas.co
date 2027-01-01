#!/usr/bin/env bash
# Puts the server on Vercel. Safe to run again: it updates what's there.
# Needs VERCEL_TOKEN and ANTHROPIC_API_KEY in the environment, and the Vercel CLI as $VERCEL.
# DATABASE_URL and RESEND_API_KEY switch on accounts and the People list. REPORTS_TO is where reports are emailed. PROOF_TO is where people email their proof, and they see it.
set -euo pipefail
: "${VERCEL_TOKEN:?Add the VERCEL_TOKEN secret}" "${ANTHROPIC_API_KEY:?Add the ANTHROPIC_API_KEY secret}"

PROJECT=bet-on-you-ai
RULE="Plans per address"
export VERCEL_TELEMETRY_DISABLED=1
vc() { "$VERCEL" --scope machinecanvas "$@"; }

echo "1. Project"
vc project inspect "$PROJECT" >/dev/null 2>&1 || vc project add "$PROJECT"
printf server | vc env add BUILD_TARGET --environment production --no-sensitive --force --yes --project "$PROJECT"

LIMIT='{"type":"path","op":"pre","value":"/api/plan"}'
echo "2. Limit on plans: 5 tries per address every 10 minutes. This comes before the key, so the key is never there without it."
RULES=$(vc firewall rules list --json --project "$PROJECT")
if [[ $RULES != *"$RULE"* ]]; then
  vc firewall rules add "$RULE" --condition "$LIMIT" \
    --action rate_limit --rate-limit-window 600 --rate-limit-requests 5 --rate-limit-keys ip --yes --project "$PROJECT"
  # A draft left behind would look finished to the next run, so take it away if it can't go live.
  vc firewall publish --project "$PROJECT" --confirm-name "$PROJECT" || { vc firewall rules remove "$RULE" --yes --project "$PROJECT"; exit 1; }
elif [[ $RULES != *"/api/plan"* ]]; then
  # The first version covered all of /api, which would lock people out of their accounts. Those have limits of their own.
  vc firewall rules update "$RULE" --condition "$LIMIT" --yes --project "$PROJECT"
  vc firewall publish --project "$PROJECT" --confirm-name "$PROJECT" || { vc firewall rules update "$RULE" --condition '{"type":"path","op":"pre","value":"/api"}' --yes --project "$PROJECT"; exit 1; }
fi

echo "3. Key"
printf %s "$ANTHROPIC_API_KEY" | vc env add ANTHROPIC_API_KEY --environment production --sensitive --force --yes --project "$PROJECT"

# Shown on /privacy and /support, which stay off until both are there.
for NAME in COMPANY_DETAILS SUPPORT_EMAIL; do
  [ -z "${!NAME:-}" ] || printf %s "${!NAME}" | vc env add "$NAME" --environment production --sensitive --force --yes --project "$PROJECT"
done

echo "4. Accounts"
if [ -n "${DATABASE_URL:-}" ] && [ -n "${RESEND_API_KEY:-}" ]; then
  psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 -f db/schema.sql
  secret() { printf %s "$2" | vc env add "$1" --environment production --sensitive --force --yes --project "$PROJECT"; }
  secret DATABASE_URL "$DATABASE_URL"
  secret RESEND_API_KEY "$RESEND_API_KEY"
  [ -z "${REPORTS_TO:-}" ] || secret REPORTS_TO "$REPORTS_TO"
  [ -z "${PROOF_TO:-}" ] || secret PROOF_TO "$PROOF_TO"
  # Resend's own test address, which only reaches the email the Resend account was opened with. Swap it once there's a verified domain.
  printf 'Bet On You <onboarding@resend.dev>' | vc env add MAIL_FROM --environment production --no-sensitive --force --yes --project "$PROJECT"
else
  echo "Left off: DATABASE_URL and RESEND_API_KEY aren't both there yet."
fi

echo "5. Deploy"
# From a clean copy, so nothing but the app's own source is sent.
COPY=$(mktemp -d)
git archive HEAD . ':!ios' ':!scripts' | tar -x -C "$COPY"
vc deploy "$COPY" --prod --yes --project "$PROJECT"
