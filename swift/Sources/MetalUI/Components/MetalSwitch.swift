import SwiftUI

public enum MetalSwitchSize: Sendable {
    case regular, small
}

/// SwiftUI Toggle keeps switch semantics, keyboard handling, and its bound state.
public struct MetalSwitch: View {
    private let label: String
    @Binding private var isOn: Bool
    private let size: MetalSwitchSize
    private let showsLabel: Bool

    public init(_ label: String, isOn: Binding<Bool>, size: MetalSwitchSize = .regular, showsLabel: Bool = false) {
        self.label = label
        self._isOn = isOn
        self.size = size
        self.showsLabel = showsLabel
    }

    public var body: some View {
        Toggle(label, isOn: $isOn)
            .toggleStyle(MetalSwitchStyle(size: size, showsLabel: showsLabel))
            .accessibilityLabel(label)
    }
}

public struct MetalSwitchStyle: ToggleStyle {
    public let size: MetalSwitchSize
    public let showsLabel: Bool

    public init(size: MetalSwitchSize = .regular, showsLabel: Bool = false) { self.size = size; self.showsLabel = showsLabel }

    public func makeBody(configuration: Configuration) -> some View {
        MetalSwitchKey(isOn: configuration.$isOn, label: configuration.label, size: size, showsLabel: showsLabel)
    }
}

private struct MetalSwitchKey<Label: View>: View {
    @Binding var isOn: Bool
    let label: Label
    let size: MetalSwitchSize
    let showsLabel: Bool
    @FocusState private var focused: Bool

    var body: some View {
        Button { isOn.toggle() } label: { label }
            .buttonStyle(MetalSwitchButtonStyle(isOn: isOn, size: size, showsLabel: showsLabel))
            .environment(\.metalButtonFocused, focused)
            .metalKeyboardStop { isOn.toggle() }
            .focused($focused)
            .focusEffectDisabled()
    }
}

private struct MetalSwitchButtonStyle: ButtonStyle {
    let isOn: Bool
    let size: MetalSwitchSize
    let showsLabel: Bool

    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: MetalSpace.s8) {
            MetalSwitchBody(isOn: isOn, size: size, pressed: configuration.isPressed)
            if showsLabel { configuration.label.font(.metal(MetalType.ui)) }
        }
    }
}

private struct MetalSwitchBody: View {
    let isOn: Bool
    let size: MetalSwitchSize
    let pressed: Bool

    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.isFocused) private var isFocused
    @Environment(\.metalButtonFocused) private var focused

    var body: some View {
        let recipe = MetalRecipes.`switch`
        let small = size == .small
        let width = recipe.points(small ? "small.width" : "self.width")
        let height = recipe.points(small ? "small.height" : "self.height")
        let diameter = recipe.points(small ? "small.thumb" : "thumb.size")
        let travel = recipe.points(small ? "small.travel" : "thumb.travel")
        let stretch = pressed && isEnabled ? recipe.points("thumb.stretch") : .zero
        let shape = Capsule(style: .continuous)

        ZStack(alignment: .leading) {
            Color.clear.metalObjectRecipe(recipe, part: "self", in: shape)
            Color.clear.metalObjectRecipe(recipe, part: "self", state: "on", in: shape)
                .opacity(isOn ? Double.one : .zero)
                .animation(.easeInOut(duration: MetalSprings.settle.duration), value: isOn)
            Color.clear
                .frame(width: diameter + stretch, height: diameter)
                .metalObjectRecipe(recipe, part: "thumb", in: shape)
                .offset(x: recipe.points("self.pad") + (isOn ? travel - stretch : .zero))
                .metalAnimation(.part, value: isOn)
                .metalAnimation(.part, value: pressed)
        }
        .frame(width: width, height: height)
        .contentShape(shape)
        .overlay {
            if (isFocused || focused) && isEnabled {
                MetalRounded(radius: MetalRadius.pill)
                    .inset(by: -(MetalRing.focusOffset + MetalRing.focusWidth / 2))
                    .stroke(MetalShared.focus.color, lineWidth: MetalRing.focusWidth)
            }
        }
        .opacity(isEnabled ? Double.one : recipe.scalar("self.disabled"))
    }
}
