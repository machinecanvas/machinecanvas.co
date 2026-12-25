// Runs on a Mac: checks the widget's midnight logic, then draws each face to a picture and reads it back.
// swiftc scripts/widget-check/main.swift ios/App/BetWidget/{Days,Face}.swift -o check && ./check <output folder>
import AppKit
import SwiftUI
import Vision

var failed = false
func check(_ name: String, _ ok: Bool) {
    print(ok ? "ok   \(name)" : "FAIL \(name)")
    if !ok { failed = true }
}

var london = Calendar(identifier: .gregorian)
london.timeZone = TimeZone(identifier: "Europe/London")!
func at(_ d: Int, _ h: Int) -> Date { london.date(from: DateComponents(year: 2026, month: 3, day: d, hour: h))! }
func day(_ d: Int) -> WidgetDay { WidgetDay(date: "2026-03-0\(d)", line: "Line \(d)", total: 3, done: 0) }

let plan = Days.schedule([day(2), day(3)], now: at(2, 9), calendar: london)
check("today now, tomorrow at midnight, then empty", plan.map(\.start) == [at(2, 9), at(3, 0), at(4, 0)] && plan.map(\.day) == [day(2), day(3), .empty])
check("days gone by are skipped", Days.schedule([day(2), day(3)], now: at(3, 9), calendar: london).map(\.day) == [day(3), .empty])
check("out of date shows empty", Days.schedule([day(2)], now: at(9, 9), calendar: london).map(\.day) == [.empty])
check("nothing saved shows empty", Days.schedule(Days.read(nil), now: at(2, 9), calendar: london).map(\.day) == [.empty])
var thai = Calendar(identifier: .buddhist)
thai.timeZone = london.timeZone
check("works on a phone set to another calendar", Days.schedule([day(2)], now: at(2, 9), calendar: thai).first?.day == day(2))

let out = URL(fileURLWithPath: CommandLine.arguments[1])
func line(_ text: String, _ total: Int, _ done: Int) -> WidgetDay { WidgetDay(date: "2026-03-02", line: text, total: total, done: done) }
let long = "I run my own busy bakery in Leeds and people queue round the corner for it now"
let faces: [(String, WidgetDay, [String])] = [
    ("part", line("I run my own bakery", 3, 1), ["bakery", "1 of 3 landed"]),
    ("done", line("I run my own bakery", 3, 3), ["All landed today"]),
    ("rest", line("I run my own bakery", 0, 0), ["Rest day"]),
    ("long", line(long, 4, 0), ["corner for it now", "4 steps today"]),
    ("empty", .empty, ["Back yourself", "Tap to place your bet"]),
]

MainActor.assumeIsolated {
    for (name, day, words) in faces {
        // The smallest iPhone sizes, where text is most likely to be cut off.
        for (size, width) in [("small", 141.0), ("medium", 292.0)] {
            let face = Face(day: day, wide: size == "medium").padding(14).frame(width: width, height: 141).background(Color.bookie)
            let renderer = ImageRenderer(content: face)
            renderer.scale = 4
            guard let image = renderer.cgImage else { check("\(name) \(size) draws", false); continue }
            try? NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])?.write(to: out.appendingPathComponent("widget-\(name)-\(size).png"))
            let request = VNRecognizeTextRequest()
            try? VNImageRequestHandler(cgImage: image).perform([request])
            let read = (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }.joined(separator: " ")
            check("\(name) \(size): \(read)", words.allSatisfy { read.localizedCaseInsensitiveContains($0) })
        }
    }
}
exit(failed ? 1 : 0)
