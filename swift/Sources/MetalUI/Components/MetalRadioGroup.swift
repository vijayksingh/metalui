import SwiftUI

/* ─────────────────────────────────────────────────────────
 * RADIO GROUP, in step with radio.tsx
 *
 * Each option is the checkbox's well made round, beside its label; the whole row is pressed.
 *
 *   hover     the well darkens a step, while the option can still be chosen
 *   pressed   the well takes the dark look at once (50 ms): the key is already going down
 *   chosen    on release a white pip latches in on the part spring; in the same frame the pip of the one chosen
 *             before drops out on the release spring, like the buttons on an old radio
 *   cancel    press and drag off: the well fades back and nothing latches
 *   keys      the group is one stop; the arrows move and choose, with no press
 * Reduce Motion: the pip is there or not at once; the well still fades.
 * ───────────────────────────────────────────────────────── */

public struct MetalRadioOption<Value: Hashable>: Identifiable {
    public let value: Value
    public let label: String
    public let isDisabled: Bool
    public var id: Value { value }

    public init(_ value: Value, _ label: String, disabled: Bool = false) {
        self.value = value
        self.label = label
        self.isDisabled = disabled
    }
}

/// One choice from a short list, every option in view.
public struct MetalRadioGroup<Value: Hashable>: View {
    private let label: String
    @Binding private var selection: Value
    private let options: [MetalRadioOption<Value>]
    private let axis: Axis
    private let readOnly: Bool
    private let invalid: Bool
    @FocusState private var focused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.layoutDirection) private var direction
    @Environment(\.metalFieldInvalid) private var fieldInvalid
    @Environment(\.metalFieldWords) private var fieldWords

    /// - Parameters:
    ///   - label: names the group for a screen reader. A form field or a fieldset around it does that too.
    ///   - axis: options stacked, or in a line that goes on to a second when the place is narrow.
    ///   - readOnly: the choice can be read and reached, and not changed.
    public init(_ label: String = "", selection: Binding<Value>, axis: Axis = .vertical, options: [MetalRadioOption<Value>],
                readOnly: Bool = false, invalid: Bool = false) {
        self.label = label
        self._selection = selection
        self.axis = axis
        self.options = options
        self.readOnly = readOnly
        self.invalid = invalid
    }

    public var body: some View {
        arranged
            // A chosen option that is disabled can still be reached, to hear what is held.
            .metalKeyboardStop(row.cursor != nil)
            .focused($focused)
            .focusEffectDisabled()
            .onKeyPress(phases: [.down, .repeat]) { press in row.key(press, reading: direction) { choose($0) } }
            .accessibilityElement(children: .contain)
            .metalFieldName(label)
            .accessibilityValue(readOnly ? "Read only" : "")
            .accessibilityHint(metalFieldHint(fieldWords, invalid: refused))
    }

    private var refused: Bool { invalid || fieldInvalid }
    private var row: MetalChoiceRow<Value> { MetalChoiceRow(options, chosen: selection, value: { $0.value }, disabled: { $0.isDisabled }) }

    @ViewBuilder private var arranged: some View {
        let recipe = MetalRecipes.radio
        if axis == .vertical {
            VStack(alignment: .leading, spacing: recipe.points("group.gap")) { choices }
        } else {
            MetalFlowLayout(spacing: recipe.points("group.gap-across"), rowSpacing: recipe.points("group.gap")) { choices }
        }
    }

    private var choices: some View {
        let ring: MetalNth<Value>? = focused && isEnabled ? row.ringed : nil
        return ForEach(options.metalApart { $0.value }) { entry in
            choice(entry.element, ringed: entry.id == ring)
        }
    }

    private func choice(_ option: MetalRadioOption<Value>, ringed: Bool) -> some View {
        let on = option.value == selection
        return Button { choose(option.value) } label: {
            if let words = option.label.metalWords {
                Text(words).fixedSize(horizontal: false, vertical: true)
            }
        }
        .buttonStyle(MetalRadioStyle(on: on, ringed: ringed, invalid: refused, readOnly: readOnly))
        .disabled(option.isDisabled)
        .focusable(false)
        .accessibilityLabel(option.label)
        .accessibilityValue(on ? "Selected" : "Not selected")
        .accessibilityAddTraits(on ? .isSelected : [])
    }

    private func choose(_ value: Value) {
        guard isEnabled, !readOnly, value != selection else { return }
        selection = value
    }
}

private struct MetalRadioStyle: ButtonStyle {
    let on: Bool
    let ringed: Bool
    let invalid: Bool
    let readOnly: Bool

    func makeBody(configuration: Configuration) -> some View {
        MetalRadioRow(configuration: configuration, on: on, ringed: ringed, invalid: invalid, readOnly: readOnly)
    }
}

/// The round well, its pip, and the words.
private struct MetalRadioRow: View {
    let configuration: ButtonStyleConfiguration
    let on: Bool
    let ringed: Bool
    let invalid: Bool
    let readOnly: Bool
    @State private var hovering = false
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway
    @MetalMotionPreference private var reduceMotion

    private var recipe: MetalObjectRecipe { MetalRecipes.radio }
    /// It can still be chosen: only then does the well answer the pointer.
    private var free: Bool { isEnabled && !readOnly && !on }
    private var pressed: Bool { free && configuration.isPressed }
    private var look: String? { on || pressed ? "on" : free && hovering ? "hover" : nil }

    var body: some View {
        HStack(spacing: recipe.points("row.gap")) {
            well
            configuration.label
        }
        .metalType(MetalType.ui)
        .foregroundStyle(colorway.tokens.ink.color)
        .frame(minHeight: recipe.points("row.height"))
        .contentShape(Rectangle())
        .onHover { hovering = $0 }
        .opacity(isEnabled ? Double.one : recipe.scalar("self.disabled"))
    }

    private var well: some View {
        let side = recipe.points("self.size")
        let fade = recipe.durationSeconds(pressed ? "self.press" : "self.fade")
        return Color.clear
            .frame(width: side, height: side)
            .metalObjectRecipe(MetalRecipes.checkbox, part: "self", state: look, in: Circle())
            .overlay {
                if invalid && !on { Circle().strokeBorder(colorway.tokens.invalid.color, lineWidth: MetalRing.invalidWidth) }
            }
            .animation(.easeInOut(duration: fade), value: look)
            .overlay { pip }
            .metalFocusRing(ringed, radius: side / 2)
    }

    private var pip: some View {
        let side = recipe.points("pip.size")
        let spring: Animation = (on ? MetalSprings.part : MetalSprings.release).animation
        let scale: CGFloat = on ? 1 : .zero
        return Circle()
            .fill((recipe.color("pip.color") ?? MetalCue.tick).color)
            .frame(width: side, height: side)
            .scaleEffect(scale)
            .animation(reduceMotion ? nil : spring, value: on)
            .allowsHitTesting(false)
    }
}
