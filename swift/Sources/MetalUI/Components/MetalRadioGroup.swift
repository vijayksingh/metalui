import SwiftUI

// WIP: MetalRadioGroup is a placeholder that keeps the React API's shape (selection, axis, options
// with labels). It lays the options out and binds the choice, but does not yet draw the checkbox
// well, the pip, or the press-and-latch motion from radio.agent.md. Web is the reference for now.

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

/// One choice from a short list. Work in progress: see radio.agent.md for the finished behaviour.
public struct MetalRadioGroup<Value: Hashable>: View {
    @Binding private var selection: Value
    private let options: [MetalRadioOption<Value>]
    private let axis: Axis
    @FocusState private var focused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.layoutDirection) private var direction

    public init(selection: Binding<Value>, axis: Axis = .vertical, options: [MetalRadioOption<Value>]) {
        self._selection = selection
        self.axis = axis
        self.options = options
    }

    public var body: some View {
        let recipe = MetalRecipes.radio
        let layout = axis == .vertical ? AnyLayout(VStackLayout(alignment: .leading, spacing: recipe.points("group.gap")))
            : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: recipe.points("group.gap-across")))
        layout {
            ForEach(options.metalApart { $0.value }) { entry in
                let option = entry.element
                Button {
                    selection = option.value
                } label: {
                    Label(option.label, systemImage: selection == option.value ? "largecircle.fill.circle" : "circle")
                        .frame(minHeight: recipe.points("row.height"))
                        // A plain button answers only where something is drawn, and an empty circle is hollow.
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .disabled(option.isDisabled)
                .focusable(false)
                .metalFocusRing(focused && isEnabled && entry.id == row.ringed, radius: MetalRadius.key)
                .accessibilityAddTraits(selection == option.value ? .isSelected : [])
            }
        }
        .metalKeyboardStop(!row.able.isEmpty)
        .focused($focused)
        .focusEffectDisabled()
        .onKeyPress(phases: [.down, .repeat]) { press in row.key(press, reading: direction) { selection = $0 } }
        .accessibilityElement(children: .contain)
    }

    private var row: MetalChoiceRow<Value> { MetalChoiceRow(options, chosen: selection, value: { $0.value }, disabled: { $0.isDisabled }) }
}
