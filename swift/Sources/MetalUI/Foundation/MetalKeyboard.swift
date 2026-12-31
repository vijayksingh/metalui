import SwiftUI

// How a control that is pressed takes the keyboard. One rule, so a form never has some controls Tab reaches and
// others it passes over.
//
// A click never takes it. Someone typing who clicks Bold keeps their caret, as with the Mac's own buttons.
// Tab reaches the control when the Mac's Keyboard navigation is on, or when the host sets `metalKeyboardStops`.
// A row of choices is one stop. The arrow keys move the choice, and the ring is on it.
//
// Controls that hold a value the arrow keys turn (slider, dial, number cue, tree, calendar, menu) take the keyboard on
// a click too: they use `focusable` themselves.

private struct MetalKeyboardStopsKey: EnvironmentKey { static let defaultValue = false }
private struct MetalKeyboardReachKey: EnvironmentKey { static let defaultValue = true }
extension EnvironmentValues {
    /// Tab reaches every control inside, whatever the Mac's Keyboard navigation setting says. Off by default: a
    /// control follows the Mac.
    public var metalKeyboardStops: Bool {
        get { self[MetalKeyboardStopsKey.self] }
        set { self[MetalKeyboardStopsKey.self] = newValue }
    }
    /// Whether what is inside can be seen now. Tab passes over what is folded away.
    var metalKeyboardReach: Bool {
        get { self[MetalKeyboardReachKey.self] }
        set { self[MetalKeyboardReachKey.self] = newValue }
    }
}

/// What Tab lands on where the host asks for every control. A view that takes the keyboard takes it on a click as well,
/// so the control doesn't: this empty one behind it does, and nothing can click it.
private struct MetalStopPlace: View {
    let enabled: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalKeyboardReach) private var reach
    var body: some View {
        Color.clear.focusable(enabled && isEnabled && reach).focusEffectDisabled()
            .allowsHitTesting(false).accessibilityHidden(true)
    }
}

private struct MetalKeyboardStop: ViewModifier {
    let enabled: Bool
    let holds: Bool
    let press: (() -> Void)?
    @Environment(\.metalKeyboardStops) private var stops

    @ViewBuilder func body(content: Content) -> some View {
        if stops {
            let stop = content.focusable(false).background { MetalStopPlace(enabled: enabled) }
            if let press {
                // The keyboard is behind the button, so the button itself never hears Space.
                stop.onKeyPress(keys: holds ? [.space] : [.space, .return], phases: .down) { _ in press(); return .handled }
            } else {
                stop
            }
        } else if press == nil {
            content.focusable(false).focusable(enabled, interactions: .activate)
        } else {
            content
        }
    }
}

private struct MetalPressStop: ViewModifier {
    let ring: Double?
    let holds: Bool
    let press: () -> Void
    @Environment(\.isEnabled) private var isEnabled
    @FocusState private var focused: Bool

    func body(content: Content) -> some View {
        content
            .environment(\.metalButtonFocused, ring == nil && focused)
            .metalKeyboardStop(holds: holds, press: press)
            .focused($focused)
            .focusEffectDisabled()
            .metalFocusRing(focused && isEnabled && ring != nil, radius: ring ?? .zero)
    }
}

extension View {
    /// For a control that draws its own ring: put `focused` after this and read it.
    /// - Parameters:
    ///   - holds: the control holds a value, as a switch does. Space changes it. Return is left to the form's own button.
    ///   - press: what Space does. Without it the control reads its keys itself, as a row of choices does.
    func metalKeyboardStop(_ enabled: Bool = true, holds: Bool = false, press: (() -> Void)? = nil) -> some View {
        modifier(MetalKeyboardStop(enabled: enabled, holds: holds, press: press))
    }

    /// For a button with nothing of its own for the keyboard: the stop, the keys and the ring. Put it before `disabled`.
    /// - Parameter ring: the corner radius of the control. Leave it out where a `MetalButtonStyle` draws the ring.
    func metalPressStop(ring: Double? = nil, holds: Bool = false, press: @escaping () -> Void) -> some View {
        modifier(MetalPressStop(ring: ring, holds: holds, press: press))
    }

    func metalFocusRing(_ on: Bool, radius: Double) -> some View {
        overlay {
            if on {
                MetalRounded(radius: radius).inset(by: -(MetalRing.focusOffset + MetalRing.focusWidth / 2))
                    .stroke(MetalShared.focus.color, lineWidth: MetalRing.focusWidth)
                    .allowsHitTesting(false)
            }
        }
    }
}

extension LayoutDirection {
    /// How far one press of the right arrow goes along a row: a step on, or back where the row reads right to left.
    var metalRight: Int { self == .rightToLeft ? -1 : 1 }
}

extension KeyPress {
    /// The choice this key moves to in a row that is one stop. It goes round at the ends.
    func metalChoice<Value: Equatable>(among values: [Value], from current: Value, reading: LayoutDirection, along axes: Axis.Set = [.horizontal, .vertical]) -> Value? {
        let step: Int
        switch key {
        case .leftArrow where axes.contains(.horizontal): step = -reading.metalRight
        case .rightArrow where axes.contains(.horizontal): step = reading.metalRight
        case .upArrow where axes.contains(.vertical): step = -1
        case .downArrow where axes.contains(.vertical): step = 1
        case .home: return values.first
        case .end: return values.last
        default: return nil
        }
        guard let at = values.firstIndex(of: current) else { return step > 0 ? values.first : values.last }
        return values[(at + step + values.count) % values.count]
    }
}
