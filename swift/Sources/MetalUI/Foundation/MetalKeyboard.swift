import SwiftUI

// How a control that is pressed takes the keyboard. One rule, so a form never has some controls Tab reaches and
// others it passes over.
//
// A click never takes it. Someone typing who clicks Bold keeps their caret, as with the Mac's own buttons.
// Tab reaches the control when the Mac's Keyboard navigation is on, or when the host sets `metalKeyboardStops`.
//
// Controls that hold a value the arrow keys turn (slider, dial, number cue, tree, menu) take it on a click too:
// they use `focusable` themselves.

private struct MetalKeyboardStopsKey: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    /// Tab reaches every control inside, whatever the Mac's Keyboard navigation setting says.
    /// A click then takes the keyboard too. Off by default: a control follows the Mac.
    public var metalKeyboardStops: Bool {
        get { self[MetalKeyboardStopsKey.self] }
        set { self[MetalKeyboardStopsKey.self] = newValue }
    }
}

private struct MetalKeyboardStop: ViewModifier {
    let enabled: Bool
    let press: @MainActor () -> Void
    @Environment(\.metalKeyboardStops) private var stops
    @Environment(\.isEnabled) private var isEnabled

    @ViewBuilder func body(content: Content) -> some View {
        if stops {
            // The keyboard is on what surrounds the button, so the button never hears Space.
            content.focusable(enabled && isEnabled)
                .onKeyPress(keys: [.space, .return], phases: .down) { _ in press(); return .handled }
        } else {
            content
        }
    }
}

extension LayoutDirection {
    /// How far one press of the right arrow goes along a row: a step on, or back where the row reads right to left.
    var metalRight: Int { self == .rightToLeft ? -1 : 1 }
}

extension View {
    /// Put it on the button and `focused` after it. The control draws its own ring from that focus.
    func metalKeyboardStop(_ enabled: Bool = true, press: @escaping @MainActor () -> Void) -> some View {
        modifier(MetalKeyboardStop(enabled: enabled, press: press))
    }
}
