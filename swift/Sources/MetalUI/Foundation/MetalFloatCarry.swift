import Observation
import SwiftUI

// What a panel takes along from the place it opens from.
//
// A panel is in a window of its own, where SwiftUI starts with a new environment. Handing it its trigger's whole
// environment looked simplest, and broke the keyboard: SwiftUI also keeps in there, privately, who has the keyboard and who
// hears the keys. A key pressed in an open menu was answered by the bar the menu hung from. So a panel keeps what is the
// window's, and takes only this:
//
//   settings   language, reading direction, text size, light or dark, disabled or not, links, and MetalUI's own
//   objects    the app's models, from `environmentObject(_:)` and `environment(_:)`
//   kept       the app's own settings it names with `metalPanels(keep:)`

/// One setting of the app's that goes along.
struct MetalKept {
    let setting: AnyKeyPath
    let copy: (EnvironmentValues, inout EnvironmentValues) -> Void
}

private struct MetalKeptKey: EnvironmentKey { static let defaultValue: [MetalKept] = [] }

extension EnvironmentValues {
    var metalKept: [MetalKept] {
        get { self[MetalKeptKey.self] }
        set { self[MetalKeptKey.self] = newValue }
    }

    /// Makes a panel's environment read as the one at its trigger does.
    mutating func metalTake(from place: EnvironmentValues) {
        locale = place.locale
        calendar = place.calendar
        timeZone = place.timeZone
        layoutDirection = place.layoutDirection
        dynamicTypeSize = place.dynamicTypeSize
        legibilityWeight = place.legibilityWeight
        colorScheme = place.colorScheme
        font = place.font
        controlSize = place.controlSize
        isEnabled = place.isEnabled
        redactionReasons = place.redactionReasons
        autocorrectionDisabled = place.autocorrectionDisabled
        openURL = place.openURL
        scenePhase = place.scenePhase
        #if os(iOS)
        horizontalSizeClass = place.horizontalSizeClass
        verticalSizeClass = place.verticalSizeClass
        #endif

        metalColorwayOverride = place.metalColorwayOverride
        metalReduceMotion = place.metalReduceMotion
        metalKeyboardStops = place.metalKeyboardStops
        metalKeyboardReach = place.metalKeyboardReach
        metalUntinted = place.metalUntinted
        metalTooltipEdge = place.metalTooltipEdge
        metalTooltipsHeld = place.metalTooltipsHeld
        metalCuePresentation = place.metalCuePresentation
        metalFaceFrame = place.metalFaceFrame
        metalSnapshot = place.metalSnapshot

        metalKept = place.metalKept
        for kept in place.metalKept { kept.copy(place, &self) }
    }
}

extension View {
    /// Menus, popovers and everything else that opens in a panel keep this setting of yours.
    ///
    ///     ContentView()
    ///         .environment(\.planner, planner)
    ///         .metalPanels(keep: \.planner)
    ///
    /// Panels take the language, the reading direction, the text size, the colorway and your model objects by themselves. An
    /// `EnvironmentKey` of your own, or one of another framework's such as SwiftData's `\.modelContext`, has to be named.
    /// Once is enough, near the top of the app.
    public func metalPanels<Value>(keep setting: WritableKeyPath<EnvironmentValues, Value>) -> some View {
        transformEnvironment(\.metalKept) { kept in
            guard !kept.contains(where: { $0.setting == setting }) else { return }
            kept.append(MetalKept(setting: setting) { place, panel in panel[keyPath: setting] = place[keyPath: setting] })
        }
    }
}

// MARK: - The app's objects

/// A model as the environment holds it: maybe none, and under the type it was shared as, which may be a parent of its own.
private protocol MetalSharedModel { @MainActor func share(with view: AnyView) -> AnyView }
private protocol MetalWatchedModel { @MainActor func watch(in view: AnyView) -> AnyView }

extension Optional: MetalSharedModel where Wrapped: ObservableObject {
    @MainActor fileprivate func share(with view: AnyView) -> AnyView {
        guard let self else { return view }
        return AnyView(view.environmentObject(self))
    }
}

extension Optional: MetalWatchedModel where Wrapped: AnyObject & Observable {
    @MainActor fileprivate func watch(in view: AnyView) -> AnyView { AnyView(view.environment(self)) }
}

/// The models an app shares through the environment. SwiftUI has no list of them, and a view that asks for one that isn't
/// there stops the app, so they are looked for. If SwiftUI ever keeps them another way, none are found and nothing breaks here.
@MainActor final class MetalFloatModels {
    private var list: AnyObject?
    private var models: [Any] = []

    /// Puts the models of a place round a panel. They are looked for again only when the place has other settings than before.
    func carry(from place: EnvironmentValues, into view: AnyView) -> AnyView {
        guard let root = Self.bare(Mirror(reflecting: place).descendant("_plist", "elements")) else { return view }
        let now = root as AnyObject
        if now !== list {
            list = now
            models = Self.found(from: root)
        }
        return models.reduce(view) { view, model in
            var view = view
            if let model = model as? any MetalSharedModel { view = model.share(with: view) }
            if let model = model as? any MetalWatchedModel { view = model.watch(in: view) }
            return view
        }
    }

    /// The nearest model under each of SwiftUI's own keys for them. Nothing set nearer counts as well: it hides what is
    /// further out.
    private static func found(from root: Any) -> [Any] {
        var models: [Any] = [], keys = Set<ObjectIdentifier>(), seen = Set<ObjectIdentifier>()
        var waiting: [Any] = [root]
        while let node = waiting.popLast() {
            guard type(of: node) is AnyClass, seen.insert(ObjectIdentifier(node as AnyObject)).inserted else { continue }
            var parts: [String: Any] = [:], level: Mirror? = Mirror(reflecting: node)
            while let mirror = level {
                for (name, part) in mirror.children { if let name, parts[name] == nil { parts[name] = part } }
                level = mirror.superclassMirror
            }
            if let key = parts["keyType"] as? Any.Type, let value = parts["value"], isModel(value, under: key), keys.insert(ObjectIdentifier(key)).inserted {
                models.append(value)
            }
            // The last one in is looked at first: what was set nearer, then what was set further out.
            for link in ["after", "before"] {
                if let next = bare(parts[link]) { waiting.append(next) }
            }
        }
        return models
    }

    /// A model of the app's, under a key of SwiftUI's. What the app keeps under a key of its own is for it to name.
    private static func isModel(_ value: Any, under key: Any.Type) -> Bool {
        guard value is any MetalSharedModel || value is any MetalWatchedModel else { return false }
        let name = String(reflecting: key)
        guard let open = name.firstIndex(of: "<") else { return false }
        let inner = name[name.index(after: open)...]
        guard inner.hasPrefix("SwiftUI.") || inner.hasPrefix("SwiftUICore.") else { return false }
        let model = String(reflecting: type(of: value))
        return !model.contains("<SwiftUI.") && !model.contains("<SwiftUICore.")
    }

    private static func bare(_ value: Any?) -> Any? {
        guard let value else { return nil }
        let mirror = Mirror(reflecting: value)
        return mirror.displayStyle == .optional ? mirror.children.first?.value : value
    }
}
