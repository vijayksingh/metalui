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
    @Environment(\.layoutDirection) private var direction

    public init(selection: Binding<Value>, axis: Axis = .vertical, options: [MetalRadioOption<Value>]) {
        self._selection = selection
        self.axis = axis
        self.options = options
    }

    public var body: some View {
        let layout = axis == .vertical ? AnyLayout(VStackLayout(alignment: .leading)) : AnyLayout(HStackLayout(alignment: .firstTextBaseline))
        layout {
            ForEach(options.metalApart { $0.value }) { entry in
                let option = entry.element
                Button {
                    selection = option.value
                } label: {
                    Label(option.label, systemImage: selection == option.value ? "largecircle.fill.circle" : "circle")
                }
                .buttonStyle(.plain)
                .disabled(option.isDisabled)
                .focusable(false)
                .metalFocusRing(focused && entry.id == cursor, radius: MetalRadius.key)
                .accessibilityAddTraits(selection == option.value ? .isSelected : [])
            }
        }
        .metalKeyboardStop()
        .focused($focused)
        .focusEffectDisabled()
        .onKeyPress(phases: [.down, .repeat], action: key)
        .accessibilityElement(children: .contain)
    }

    private var cursor: MetalNth<Value>? {
        (options.first { $0.value == selection } ?? options.first { !$0.isDisabled }).map { MetalNth($0.value) }
    }

    private func key(_ press: KeyPress) -> KeyPress.Result {
        if press.key == .space { if let cursor { selection = cursor.value }; return .handled }
        let able = options.filter { !$0.isDisabled }.metalFirsts { $0.value }.map(\.value)
        guard let next = press.metalChoice(among: able, from: selection, reading: direction) else { return .ignored }
        selection = next
        return .handled
    }
}
