import SwiftUI
#if os(macOS)
import AppKit
#endif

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

/// For a control that takes the keyboard on a click. The ring is for who came by key, so after a click it waits for the first
/// one. Put it between `focused` and the control's own `onKeyPress`, which may not let a key past.
private struct MetalRingByKey: ViewModifier {
    let focused: Bool
    @Binding var ringed: Bool

    func body(content: Content) -> some View {
        content
            .onChange(of: focused) { _, now in
                #if os(macOS)
                ringed = now && NSApp.currentEvent?.type == .keyDown
                #else
                ringed = now
                #endif
            }
            .onKeyPress(phases: .down) { _ in ringed = true; return .ignored }
    }
}

extension View {
    func metalRingByKey(_ focused: Bool, _ ringed: Binding<Bool>) -> some View { modifier(MetalRingByKey(focused: focused, ringed: ringed)) }
}

private struct MetalKeyboardStop: ViewModifier {
    let enabled: Bool
    let holds: Bool
    let press: (() -> Void)?
    @Environment(\.metalKeyboardStops) private var stops
    @Environment(\.metalKeyboardReach) private var reach
    @Environment(\.isEnabled) private var isEnabled

    @ViewBuilder func body(content: Content) -> some View {
        let on = enabled && isEnabled && reach
        // The button inside gives up its own stop, so there is one, and the keys and the ring are the same either way.
        let button = content.focusable(false)
        if stops {
            // A view that takes the keyboard always takes it on a click as well, so the control doesn't: this empty one
            // behind it does, and nothing can click it.
            button.background { Color.clear.focusable(on).focusEffectDisabled().allowsHitTesting(false).accessibilityHidden(true) }
                .modifier(MetalStopKeys(holds: holds, press: press))
        } else {
            button.focusable(on, interactions: .activate)
                .modifier(MetalStopKeys(holds: holds, press: press))
        }
    }
}

/// The keyboard is around the button or behind it, so the button itself never hears Space.
private struct MetalStopKeys: ViewModifier {
    let holds: Bool
    let press: (() -> Void)?
    @ViewBuilder func body(content: Content) -> some View {
        if let press {
            content.onKeyPress(keys: holds ? [.space] : [.space, .return], phases: .down) { _ in press(); return .handled }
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

/// A row of choices that is one keyboard stop: where its ring is, and where a key takes the choice.
struct MetalChoiceRow<Value: Hashable> {
    /// The values that can be chosen, each once.
    let able: [Value]
    /// The chosen value, or the first that can be when what is chosen isn't in the row.
    let cursor: Value?
    private let chosen: Value

    init<Option>(_ options: [Option], chosen: Value, value: (Option) -> Value, disabled: (Option) -> Bool = { _ in false }) {
        able = options.filter { !disabled($0) }.metalFirsts(by: value).map(value)
        cursor = options.contains { value($0) == chosen } ? chosen : able.first
        self.chosen = chosen
    }

    /// The entry the ring is on: of several with the value, the first.
    var ringed: MetalNth<Value>? { cursor.map { MetalNth($0) } }

    func key(_ press: KeyPress, reading: LayoutDirection, along axes: Axis.Set = [.horizontal, .vertical], choose: (Value) -> Void) -> KeyPress.Result {
        let step: Int
        switch press.key {
        case .space:
            if let cursor, cursor != chosen, able.contains(cursor) { choose(cursor) }
            return .handled
        case .leftArrow where axes.contains(.horizontal): step = -reading.metalRight
        case .rightArrow where axes.contains(.horizontal): step = reading.metalRight
        case .upArrow where axes.contains(.vertical): step = -1
        case .downArrow where axes.contains(.vertical): step = 1
        case .home:
            if let first = able.first { choose(first) }
            return .handled
        case .end:
            if let last = able.last { choose(last) }
            return .handled
        default: return .ignored
        }
        guard !able.isEmpty else { return .ignored }
        // It goes round at the ends.
        if let at = able.firstIndex(where: { $0 == cursor }) { choose(able[(at + step + able.count) % able.count]) }
        else { choose(step > 0 ? able[0] : able[able.count - 1]) }
        return .handled
    }
}
