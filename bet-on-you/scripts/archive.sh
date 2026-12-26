#!/bin/bash
# Makes the release archive with no Apple account, ready to be signed at export.
# Signing here instead would need a registered iPhone and leave a new certificate behind each time.
# Usage: archive.sh <App.xcarchive> <build number>
set -euo pipefail
ARCHIVE=$1 BUILD=$2
cd "$(dirname "$0")/../ios/App"

xcodebuild -project App.xcodeproj -scheme App -configuration Release -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE" CURRENT_PROJECT_VERSION="$BUILD" CODE_SIGNING_ALLOWED=NO archive \
  | grep -E "error:|\*\* ARCHIVE|failed"

# The export reads what each part is allowed to do from its signature, so write that in. Inside parts go first.
APP="$ARCHIVE/Products/Applications/App.app"
codesign --force --sign - --entitlements BetWidget/BetWidget.entitlements "$APP/PlugIns/BetWidget.appex"
codesign --force --sign - --entitlements App/App.entitlements "$APP"

for part in "$APP" "$APP/PlugIns/BetWidget.appex"; do
  [ "$(plutil -extract CFBundleVersion raw "$part/Info.plist")" = "$BUILD" ]
  codesign -d --entitlements - --xml "$part" 2>/dev/null | grep -q group.com.machinecanvas.betonyou
  echo "ok   $(basename "$part") is build $BUILD and can share with the widget"
done
