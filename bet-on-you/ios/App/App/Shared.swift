import Foundation

/// Where the app leaves the widget's days. Both targets compile this file.
enum Shared {
    static let group = "group.com.machinecanvas.betonyou"

    static var daysFile: URL? {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group)?
            .appendingPathComponent("widget-days.json")
    }
}
