import SwiftUI
import WidgetKit

struct DayEntry: TimelineEntry {
    let date: Date
    let day: WidgetDay
}

struct DayProvider: TimelineProvider {
    private let sample = WidgetDay(date: "sample", line: "I back myself every day", total: 3, done: 2)

    func placeholder(in context: Context) -> DayEntry { DayEntry(date: Date(), day: sample) }

    func getSnapshot(in context: Context, completion: @escaping (DayEntry) -> Void) {
        completion(context.isPreview ? placeholder(in: context) : entries()[0])
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DayEntry>) -> Void) {
        // The app asks for a new timeline whenever something changes.
        completion(Timeline(entries: entries(), policy: .never))
    }

    private func entries() -> [DayEntry] {
        let data = Shared.daysFile.flatMap { try? Data(contentsOf: $0) }
        return Days.schedule(Days.read(data), now: Date()).map { DayEntry(date: $0.start, day: $0.day) }
    }
}

struct DayView: View {
    @Environment(\.widgetFamily) private var family
    let entry: DayEntry

    var body: some View {
        let face = Face(day: entry.day, wide: family != .systemSmall)
        if #available(iOS 17.0, *) {
            face.containerBackground(Color.bookie, for: .widget)
        } else {
            face.padding(16).background(Color.bookie)
        }
    }
}

@main
struct BetWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "BetWidget", provider: DayProvider()) { DayView(entry: $0) }
            .configurationDisplayName("Your line")
            .description("Who you're becoming, and today's steps.")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}
