import Observation
import SwiftUI

// What a panel takes along from the place it opens from.
//
// A panel is in a window of its own, where SwiftUI starts with a new environment. Handing it its trigger's whole
// environment looked simplest, and broke the keyboard: SwiftUI also keeps in there, privately, who has the keyboard and who
// hears the keys. A key pressed in an open menu was answered by the bar the menu hung from. So a panel keeps what is the
// window's, and takes only this:
//
//   settings   language, reading direction, text size, light or dark, links, and MetalUI's own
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
        openURL = place.openURL
        scenePhase = place.scenePhase

        metalColorwayOverride = place.metalColorwayOverride
        metalReduceMotion = place.metalReduceMotion
        metalKeyboardStops = place.metalKeyboardStops
        metalUntinted = place.metalUntinted
        metalTooltipEdge = place.metalTooltipEdge
        metalCuePresentation = place.metalCuePresentation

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

/// The models an app shares through the environment. SwiftUI has no list of them, and a view that asks for one that isn't
/// there stops the app, so they are looked for. If SwiftUI ever keeps them another way, none are found and nothing breaks here.
enum MetalFloatObjects {
    /// The nearest one of each type.
    static func found(in place: EnvironmentValues) -> [AnyObject] {
        var objects: [AnyObject] = [], types = Set<ObjectIdentifier>(), left = most
        var waiting: [Any] = [Mirror(reflecting: place).descendant("_plist", "elements")].compactMap { $0 }
        while let next = waiting.popLast(), left > 0 {
            left -= 1
            guard let node = bare(next) else { continue }
            let mirror = Mirror(reflecting: node)
            if let value = mirror.children.first(where: { $0.label == "value" })?.value, let object = model(in: value),
               types.insert(ObjectIdentifier(type(of: object))).inserted {
                objects.append(object)
            }
            let links = mirror.superclassMirror?.children ?? mirror.children
            // The last one in is looked at first: what was set nearer, then what was set further out.
            for name in ["after", "before"] {
                if let link = links.first(where: { $0.label == name })?.value { waiting.append(link) }
            }
        }
        return objects
    }

    /// More settings than any place has, in case the list should ever go round.
    private static let most = 4096

    private static func bare(_ value: Any) -> Any? {
        let mirror = Mirror(reflecting: value)
        return mirror.displayStyle == .optional ? mirror.children.first?.value : value
    }

    private static func model(in value: Any) -> AnyObject? {
        guard let value = bare(value), Mirror(reflecting: value).displayStyle == .class else { return nil }
        guard value is any ObservableObject || value is any (AnyObject & Observable) else { return nil }
        let name = String(reflecting: type(of: value))
        return ["SwiftUI", "MetalUI."].contains { name.hasPrefix($0) } ? nil : value as AnyObject
    }

    @MainActor static func share(_ objects: [AnyObject], with view: AnyView) -> AnyView {
        objects.reduce(view) { view, object in
            var view = view
            if let object = object as? any ObservableObject { view = shared(object, view) }
            if let object = object as? any (AnyObject & Observable) { view = watched(object, view) }
            return view
        }
    }

    @MainActor private static func shared<Model: ObservableObject>(_ model: Model, _ view: AnyView) -> AnyView {
        AnyView(view.environmentObject(model))
    }

    @MainActor private static func watched<Model: AnyObject & Observable>(_ model: Model, _ view: AnyView) -> AnyView {
        AnyView(view.environment(model))
    }
}
