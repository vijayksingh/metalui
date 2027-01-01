import SwiftUI

struct MetalTrackOption<Value: Hashable>: Identifiable {
    let value: Value
    let title: String
    var disabled = false
    var id: Value { value }
}

/// Shared track and travelling thumb for Switcher values and Tabs panels.
struct MetalSwitchTrack<Value: Hashable>: View {
    enum Role { case value, tab }

    let label: String
    @Binding var selection: Value
    let options: [MetalTrackOption<Value>]
    let size: MetalSwitcher<Value>.Size
    let role: Role
    var vertical = false

    @Environment(\.metalColorway) private var colorway
    @Environment(\.isEnabled) private var isEnabled
    @MetalMotionPreference private var reduceMotion
    @Namespace private var thumb
    @State private var hovering: MetalNth<Value>?
    @FocusState private var focused: Bool
    @Environment(\.layoutDirection) private var direction

    @ViewBuilder
    var body: some View {
        // With nothing to choose there is no track: its empty well would be a dot.
        if options.isEmpty {
            EmptyView()
        } else if role == .tab {
            track.accessibilityRepresentation {
                TabView(selection: $selection) {
                    ForEach(options.metalApart { $0.value }) { entry in
                        let option = entry.element
                        Color.clear
                            .tabItem { Text(option.title) }
                            .tag(option.value)
                            .disabled(option.disabled)
                    }
                }
                .accessibilityLabel(label)
            }
        } else {
            track
        }
    }

    private var track: some View {
        let recipe = MetalRecipes.switcher
        let cw = MetalRecipeColorway(colorway)
        let h = recipe.points(size == .compact ? "option.height" : "option.height-regular")
        let radius = h / 2 + recipe.points("self.pad")
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        let strip = MetalStripRow(inset: recipe.points("self.pad") * 2, vertical: vertical) {
            ForEach(options.metalApart { $0.value }) { entry in
                let option = entry.element
                // One cap: of two options with the chosen value, the first has it.
                let on = entry.id == MetalNth(selection)
                Button { choose(option.value) } label: {
                    Text(option.title).lineLimit(1)
                        .font(recipe.font("option.font"))
                        .tracking(recipe.tracking("option.tracking", size: recipe.fontSize("option.font")))
                        .foregroundColor((recipe.color(on || hovering == entry.id ? "option.ink-on" : "option.ink", colorway: cw) ?? colorway.tokens.ink).color)
                        .padding(.horizontal, recipe.points("option.pad-x"))
                        .frame(maxWidth: vertical ? .infinity : nil, alignment: .leading)
                        .frame(height: h)
                        .background {
                            if on {
                                Color.clear
                                    .metalObjectRecipe(recipe, part: "thumb", in: Capsule(style: .continuous))
                                    .matchedGeometryEffect(id: "thumb", in: thumb)
                            }
                        }
                        .contentShape(Capsule())
                        .overlay {
                            if focused && isEnabled && entry.id == row.ringed {
                                MetalRounded(radius: h / 2).inset(by: recipe.points("option.focus-width") / 2)
                                    .stroke(MetalShared.focus.color, lineWidth: recipe.points("option.focus-width"))
                            }
                        }
                }
                .buttonStyle(.plain)
                .disabled(option.disabled)
                .focusable(false)
                .onHover { hovering = $0 ? entry.id : nil }
                .accessibilityAddTraits(on ? [.isSelected] : [])
            }
        }
        .padding(recipe.points("self.pad"))
        return Group {
            if vertical { strip.metalYields(ownHeight: false) } else { strip.metalScrollsWhenTight(in: shape, showing: MetalNth(selection), words: true) }
        }
        .metalObjectRecipe(recipe, part: "self", in: shape)
        .opacity(isEnabled ? Double.one : recipe.scalar("option.disabled"))
        .metalKeyboardStop(!row.able.isEmpty)
        .focused($focused)
        .focusEffectDisabled()
        .onKeyPress(phases: [.down, .repeat]) { press in
            row.key(press, reading: direction, along: vertical ? .vertical : .horizontal) { choose($0) }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    private func choose(_ value: Value) {
        withMetalAnimation(.chrome, reduceMotion: reduceMotion) { selection = value }
    }

    private var row: MetalChoiceRow<Value> { MetalChoiceRow(options, chosen: selection, value: { $0.value }, disabled: { $0.disabled }) }
}

/// A pill of pills: one of a few values. The thumb glides on the part spring.
public struct MetalSwitcher<Value: Hashable>: View {
    public enum Size: Sendable { case compact, regular }

    let label: String
    let options: [(value: Value, title: String)]
    @Binding var selection: Value
    let size: Size

    public init(_ label: String, selection: Binding<Value>, options: [(value: Value, title: String)], size: Size = .regular) {
        self.label = label
        _selection = selection
        self.options = options
        self.size = size
    }

    public var body: some View {
        MetalSwitchTrack(label: label, selection: $selection,
                         options: options.map { MetalTrackOption(value: $0.value, title: $0.title) },
                         size: size, role: .value)
    }
}

@available(*, deprecated, renamed: "MetalSwitcher")
public typealias MetalSegmented = MetalSwitcher
