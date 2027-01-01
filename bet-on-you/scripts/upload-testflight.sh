#!/bin/bash
# Signs an archive with Apple and sends it to TestFlight.
# Usage: upload-testflight.sh <App.xcarchive>, with APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_ISSUER_ID and APPLE_API_KEY set.
set -euo pipefail
ARCHIVE=$1
for name in APPLE_TEAM_ID APPLE_KEY_ID APPLE_ISSUER_ID APPLE_API_KEY; do
  [ -n "${!name:-}" ] || { echo "::error::$name is missing from the testflight environment's secrets"; exit 1; }
done

# Values pasted into GitHub often carry a stray space or line break, which Apple then treats as part of the ID.
for name in APPLE_TEAM_ID APPLE_KEY_ID APPLE_ISSUER_ID; do
  printf -v "$name" '%s' "$(printf '%s' "${!name}" | tr -d '[:space:]')"
done
[[ $APPLE_TEAM_ID =~ ^[A-Z0-9]{10}$ ]] || { echo "::error::APPLE_TEAM_ID should be 10 capital letters and numbers"; exit 1; }
[[ $APPLE_KEY_ID =~ ^[A-Z0-9]{10}$ ]] || { echo "::error::APPLE_KEY_ID should be 10 capital letters and numbers"; exit 1; }
[[ $APPLE_ISSUER_ID =~ ^[0-9a-fA-F-]{36}$ ]] || { echo "::error::APPLE_ISSUER_ID should be 36 characters, with dashes"; exit 1; }

WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT
KEY="$WORK/AuthKey_$APPLE_KEY_ID.p8"
# Stops here with a plain reason if Apple won't take the key, and writes a tidy copy of it for Xcode.
export APPLE_TEAM_ID APPLE_KEY_ID APPLE_ISSUER_ID
node "$(dirname "$0")/check-apple.mjs" "$KEY"
unset APPLE_API_KEY

cat > "$WORK/options.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>method</key><string>app-store-connect</string>
	<key>destination</key><string>export</string>
	<key>signingStyle</key><string>automatic</string>
	<key>teamID</key><string>$APPLE_TEAM_ID</string>
	<key>manageAppVersionAndBuildNumber</key><false/>
</dict>
</plist>
PLIST
xcodebuild -exportArchive -archivePath "$ARCHIVE" -exportPath "$WORK/out" -exportOptionsPlist "$WORK/options.plist" \
  -allowProvisioningUpdates -authenticationKeyPath "$KEY" -authenticationKeyID "$APPLE_KEY_ID" -authenticationKeyIssuerID "$APPLE_ISSUER_ID" 2>&1 | tee "$WORK/export.log" || {
    # Xcode's own log says why. This log is public, so show only error codes and titles, never whole replies.
    LOGS=$(sed -n 's/.*Created bundle at path "\(.*\)"\..*/\1/p' "$WORK/export.log" | head -1)
    if [ -d "$LOGS" ]; then
      echo "What Apple told Xcode:"
      grep -rhoE '"(code|status|title|resultCode)" ?[:=] ?"?[^",;]{1,160}|(Response code|status code|statusCode)[^0-9]{0,4}[0-9]{3}|NSURLErrorDomain[^0-9-]{0,8}-?[0-9]+|ITunesConnect[A-Za-z]*Error[A-Za-z]*' "$LOGS" | sort | uniq -c | sort -rn | head -30 || true
      echo "What Xcode asked for, in order, with IDs hidden:"
      grep -rhoE 'https://[a-z0-9.-]*apple\.com/[^ ?"<>,;}]*|"detail" ?: ?"[^"]{1,300}|(Response code|status code|statusCode)[^0-9]{0,4}[0-9]{3}' "$LOGS"/IDEDistribution.standard.log \
        | sed -E 's/[A-Za-z0-9_-]*[0-9][A-Za-z0-9_-]{8,}/(hidden)/g; s/[A-Z0-9]{10,}/(hidden)/g; s/[^ @]+@[^ @]+/(hidden)/g' | uniq | tail -40 || true
    fi
    exit 1
  }

IPA=$(ls "$WORK"/out/*.ipa)
unzip -q "$IPA" -d "$WORK/check"
for part in "$WORK/check/Payload/App.app" "$WORK/check/Payload/App.app/PlugIns/BetWidget.appex"; do
  codesign -d --entitlements - --xml "$part" 2>/dev/null | grep -q group.com.machinecanvas.betonyou \
    || { echo "::error::$(basename "$part") lost its shared folder when signed, so the widget would stay empty. Nothing was uploaded."; exit 1; }
done

API_PRIVATE_KEYS_DIR="$WORK" xcrun altool --upload-app -f "$IPA" -t ios --apiKey "$APPLE_KEY_ID" --apiIssuer "$APPLE_ISSUER_ID"
echo "Sent to TestFlight. Apple usually takes a few minutes to process it."
