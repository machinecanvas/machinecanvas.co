import Capacitor
import WidgetKit

/// Lets the web side of the app update the home screen widget.
@objc(WidgetPlugin)
class WidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "WidgetPlugin"
    let jsName = "Widget"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setDays", returnType: CAPPluginReturnPromise)
    ]

    @objc func setDays(_ call: CAPPluginCall) {
        guard let json = call.getString("json"), let file = Shared.daysFile else {
            call.reject("The widget's shared folder isn't available")
            return
        }
        do {
            // Readable after the first unlock, so the widget can change at midnight on a locked phone.
            try Data(json.utf8).write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
            WidgetCenter.shared.reloadAllTimelines()
            call.resolve()
        } catch {
            call.reject(error.localizedDescription)
        }
    }
}

class AppViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(WidgetPlugin())
    }
}
