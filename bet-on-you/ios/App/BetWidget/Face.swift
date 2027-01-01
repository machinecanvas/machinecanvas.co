import SwiftUI

extension Color {
    static let bookie = Color(red: 6 / 255, green: 122 / 255, blue: 67 / 255)
    static let win = Color(red: 166 / 255, green: 240 / 255, blue: 76 / 255)
}

/// The widget's contents. The background is added by the widget itself.
struct Face: View {
    let day: WidgetDay
    let wide: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(day.line)
                .font(.system(size: wide ? 40 : 30, weight: .black).width(.compressed))
                // Small enough for the longest line the app allows, on the smallest iPhone.
                .minimumScaleFactor(0.38)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            if day.total > 0 {
                HStack(spacing: 4) {
                    ForEach(0..<min(day.total, 12), id: \.self) { i in
                        Capsule().fill(i < day.done ? Color.win : Color.white.opacity(0.3)).frame(height: 6)
                    }
                }
                .accessibilityHidden(true)
            }
            Text(day.status).font(.system(size: 14, weight: .semibold)).lineLimit(1).minimumScaleFactor(0.8)
        }
        .foregroundColor(.white)
    }
}
