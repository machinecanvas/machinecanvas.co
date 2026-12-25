#!/bin/bash
# Opens a built app on a simulated iPhone and passes once the first screen can be read.
# Usage: open-on-simulator.sh <App.app> <phone id> <output folder>
set -uo pipefail
APP=$1 PHONE=$2 OUT=$3
ID=com.machinecanvas.betonyou
WORDS="Back yourself"
mkdir -p "$OUT"

xcrun simctl bootstatus "$PHONE" -b > /dev/null || exit 1
xcrun simctl install "$PHONE" "$APP" || exit 1
xcrun simctl launch --console-pty "$PHONE" "$ID" > "$OUT/app.log" 2>&1 &

cat > "$OUT/read.swift" <<'SWIFT'
import Foundation
import Vision
let request = VNRecognizeTextRequest()
try VNImageRequestHandler(url: URL(fileURLWithPath: CommandLine.arguments[1])).perform([request])
for line in request.results ?? [] { print(line.topCandidates(1).first?.string ?? "") }
SWIFT
swiftc "$OUT/read.swift" -o "$OUT/read" || exit 1

result=1
for _ in $(seq 1 24); do
  sleep 5
  xcrun simctl io "$PHONE" screenshot "$OUT/opening.png" > /dev/null 2>&1
  "$OUT/read" "$OUT/opening.png" > "$OUT/words.txt" 2>&1
  if grep -qi "$WORDS" "$OUT/words.txt"; then result=0; break; fi
done
rm -f "$OUT/read" "$OUT/read.swift"

echo "== Words on screen after ${SECONDS}s"; cat "$OUT/words.txt"
echo "== Process"; xcrun simctl spawn "$PHONE" launchctl list | grep "$ID" || echo "not running"
echo "== App log"; tail -100 "$OUT/app.log"
for report in ~/Library/Logs/DiagnosticReports/App-*.ips; do
  [ -f "$report" ] && { echo "== Crash report"; head -c 6000 "$report"; result=1; }
done
xcrun simctl terminate "$PHONE" "$ID" > /dev/null 2>&1
exit $result
