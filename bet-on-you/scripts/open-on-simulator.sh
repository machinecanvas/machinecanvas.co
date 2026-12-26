#!/bin/bash
# Opens a built app on a simulated iPhone, first empty and then with a goal saved, and
# passes if the right words can be read each time and the widget is given its line.
# Usage: open-on-simulator.sh <App.app> <phone id> <output folder>
set -uo pipefail
APP=$1 PHONE=$2 OUT=$3
ID=com.machinecanvas.betonyou
LINE="I run my own bakery"
mkdir -p "$OUT"
result=0

cat > "$OUT/read.swift" <<'SWIFT'
import Foundation
import Vision
let request = VNRecognizeTextRequest()
try VNImageRequestHandler(url: URL(fileURLWithPath: CommandLine.arguments[1])).perform([request])
print((request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: " "))
SWIFT
swiftc "$OUT/read.swift" -o "$OUT/read" || exit 1

# open_app <name> <words to wait for> [launch arguments]
open_app() {
  local name=$1 words=$2 found=1
  shift 2
  xcrun simctl launch --terminate-running-process --console-pty "$PHONE" "$ID" "$@" > "$OUT/$name.log" 2>&1 &
  for _ in $(seq 1 30); do
    sleep 4
    xcrun simctl io "$PHONE" screenshot "$OUT/$name.png" > /dev/null 2>&1
    "$OUT/read" "$OUT/$name.png" > "$OUT/$name.txt" 2>&1
    if grep -qi "$words" "$OUT/$name.txt"; then found=0; break; fi
  done
  echo "== $name, after ${SECONDS}s: $([ $found = 0 ] && echo found || echo MISSING) \"$words\""
  cat "$OUT/$name.txt"
  echo "== $name log"; tail -60 "$OUT/$name.log" | cut -c1-600
  [ $found = 0 ] || result=1
}

xcrun simctl bootstatus "$PHONE" -b > /dev/null || exit 1
xcrun simctl install "$PHONE" "$APP" || exit 1

open_app opening "Back yourself"

# iOS reads launch arguments as saved settings, which is where the app keeps its data.
TODAY=$(date +%F)
SAVED=$(jq -rn --arg day "$TODAY" --arg line "$LINE" '{version: 3, state: {
  goals: [{id: "g", title: "Open a bakery", raw: "open a bakery", statement: $line, category: "Business", startsOn: $day, milestones: [], archived: false,
    legs: [{id: "l", goalId: "g", title: "Cost one loaf", minutes: 20, effort: 1, days: [0,1,2,3,4,5,6], tip: "", starter: ""}]}],
  rewards: {daily: {name: "Tea", icon: "coffee"}, cashout: {name: "", icon: "coffee"}, weekly: {name: "Cake", icon: "cake"}, weeklyPartial: {name: "", icon: "tv"}},
  rules: {dailyPct: 100, cashoutPct: 50, weeklyDays: 5, weeklyPartialDays: 3}, days: {}, vouchers: [], startDate: $day,
  settings: {name: "Sam", morningTime: "08:00", morningBell: false, coachVoice: false, aiConsent: false},
  isDemo: false, morningSeen: null, openedOn: null, rituals: []}} | tojson | tojson')
open_app goal "Back myself today" -CapacitorStorage.bet-on-you "$SAVED"

echo "== Widget"
sleep 3
FOLDER=$(xcrun simctl get_app_container "$PHONE" "$ID" group.com.machinecanvas.betonyou)
head -c 300 "$FOLDER/widget-days.json"; echo
if [ "$(jq -r '.[0] | "\(.date) \(.line) \(.total)"' "$FOLDER/widget-days.json")" = "$TODAY $LINE 1" ]; then echo "ok   the app gave the widget today's line"; else echo "FAIL widget data"; result=1; fi
if xcrun simctl spawn "$PHONE" pluginkit -m -p com.apple.widgetkit-extension | grep "$ID.BetWidget"; then echo "ok   the iPhone lists the widget"; else echo "note: widget not listed by pluginkit"; fi

for report in ~/Library/Logs/DiagnosticReports/{App,BetWidget}-*.ips; do
  [ -f "$report" ] && { echo "== Crash report"; head -c 6000 "$report"; result=1; }
done
xcrun simctl terminate "$PHONE" "$ID" > /dev/null 2>&1
rm -f "$OUT/read" "$OUT/read.swift"
exit $result
