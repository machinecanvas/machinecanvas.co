import Foundation

/// One day as written by `src/lib/widget.ts`.
struct WidgetDay: Codable, Equatable {
    let date: String
    let line: String
    let total: Int
    let done: Int

    /// Shown before the first bet, and if the app hasn't been opened for two weeks.
    static let empty = WidgetDay(date: "", line: "Back yourself", total: 0, done: 0)

    var status: String {
        if date.isEmpty { return "Tap to place your bet" }
        if total == 0 { return "Rest day" }
        if done >= total { return "All landed today" }
        if done == 0 { return total == 1 ? "1 step today" : "\(total) steps today" }
        return "\(done) of \(total) landed"
    }
}

enum Days {
    static func read(_ data: Data?) -> [WidgetDay] {
        data.flatMap { try? JSONDecoder().decode([WidgetDay].self, from: $0) } ?? []
    }

    /// What to show from now on: today straight away, then each later day from its own midnight.
    static func schedule(_ days: [WidgetDay], now: Date, calendar: Calendar = .current) -> [(start: Date, day: WidgetDay)] {
        let today = calendar.startOfDay(for: now)
        var plan = days.compactMap { day -> (start: Date, day: WidgetDay)? in
            guard let start = midnight(day.date, calendar), start >= today else { return nil }
            return (max(start, now), day)
        }
        if plan.first.map({ $0.start > now }) ?? true { plan.insert((now, .empty), at: 0) }
        if let last = days.last.flatMap({ midnight($0.date, calendar) }), last >= today,
           let after = calendar.date(byAdding: .day, value: 1, to: last) {
            plan.append((after, .empty))
        }
        return plan
    }

    private static func midnight(_ key: String, _ calendar: Calendar) -> Date? {
        let parts = key.split(separator: "-").compactMap { Int($0) }
        guard parts.count == 3 else { return nil }
        // The app writes ordinary calendar dates, whatever calendar the phone is set to.
        var gregorian = Calendar(identifier: .gregorian)
        gregorian.timeZone = calendar.timeZone
        return gregorian.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2]))
    }
}
