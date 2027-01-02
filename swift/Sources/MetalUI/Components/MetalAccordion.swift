import SwiftUI

// Sections that open in place.
//
//   rest      a row for each section, a chevron at its end, engraved rules between them
//   hover     the row lifts, as a panel's row does
//   open      the place under the header grows to its content on the settle spring, without overshoot, and the content
//             fades in where it will stay. The chevron turns from the end to down
//   close     height and content leave on the release spring, which is quicker. The chevron turns back
//   focus     the green ring just inside the header. Tab goes from header to header, Space or Return opens
//   disabled  the header is dimmed and doesn't react
// Reduce Motion: a section is open or shut at once, and its content fades in.
//
// What is folded away isn't there, as on the web: Tab can't reach it, and it starts fresh when it opens again.

/// One section that opens in place.
public struct MetalAccordion<Content: View>: View {
    private let title: String
    @Binding private var expanded: Bool
    private let content: Content
    @MetalMotionPreference private var reduceMotion

    public init(_ title: String, expanded: Binding<Bool>, @ViewBuilder content: () -> Content) {
        self.title = title
        self._expanded = expanded
        self.content = content()
    }

    public var body: some View {
        MetalAccordionItem(title: title, open: expanded, disabled: false, toggle: toggle, panel: { content })
    }

    private func toggle() {
        let opening = !expanded
        withTransaction(MetalAccordionMotion.change(opening: opening, reduceMotion: reduceMotion)) { expanded = opening }
    }
}

/// One section of a `MetalAccordionGroup`.
public struct MetalAccordionSection<Value: Hashable> {
    public let value: Value
    public let title: String
    public let disabled: Bool

    public init(_ value: Value, title: String, disabled: Bool = false) {
        self.value = value
        self.title = title
        self.disabled = disabled
    }
}

/// Several sections under one another, parted by engraved rules.
///
///     MetalAccordionGroup(expanded: $open, sections: [
///         MetalAccordionSection("export", title: "Export options"),
///         MetalAccordionSection("sharing", title: "Sharing"),
///     ]) { section in
///         Text(section == "export" ? "PNG at 2×, SVG or PDF." : "Anyone with the link can view.")
///     }
public struct MetalAccordionGroup<Value: Hashable, Panel: View>: View {
    @Binding private var expanded: Set<Value>
    private let sections: [MetalAccordionSection<Value>]
    private let multiple: Bool
    private let panel: (Value) -> Panel
    @MetalMotionPreference private var reduceMotion

    /// - Parameters:
    ///   - expanded: the values of the open sections.
    ///   - multiple: several can be open at once. Without it, opening one shuts the one that was.
    public init(expanded: Binding<Set<Value>>, sections: [MetalAccordionSection<Value>], multiple: Bool = false,
                @ViewBuilder panel: @escaping (Value) -> Panel) {
        self._expanded = expanded
        self.sections = sections
        self.multiple = multiple
        self.panel = panel
    }

    public var body: some View {
        let entries = Array(sections.metalApart { $0.value }.enumerated())
        VStack(alignment: .leading, spacing: .zero) {
            ForEach(entries, id: \.element.id) { index, entry in
                item(entry.element)
                    .overlay(alignment: .top) { if index > 0 { rule } }
            }
        }
    }

    private func item(_ section: MetalAccordionSection<Value>) -> some View {
        MetalAccordionItem(title: section.title, open: expanded.contains(section.value), disabled: section.disabled,
                           toggle: { toggle(section.value) }, panel: { panel(section.value) })
    }

    private var rule: some View {
        MetalRule(.horizontal)
            .padding(.horizontal, MetalRecipes.accordion.points("trigger.pad-x"))
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }

    private func toggle(_ value: Value) {
        let opening = !expanded.contains(value)
        var next = expanded
        if !opening { next.remove(value) } else if multiple { next.insert(value) } else { next = [value] }
        // One that opens as another shuts is one movement. On a spring each, the headers between them would part.
        withTransaction(MetalAccordionMotion.change(opening: opening, reduceMotion: reduceMotion)) { expanded = next }
    }
}

private enum MetalAccordionMotion {
    /// Opening settles and closing is let go. With motion off the heights change at once, and only the content fades.
    static func change(opening: Bool, reduceMotion: Bool) -> Transaction {
        Transaction(animation: reduceMotion ? nil : opening ? MetalSprings.settle.animation : MetalSprings.release.animation)
    }

    static func arrival(reduceMotion: Bool) -> AnyTransition {
        guard reduceMotion else { return .opacity }
        let fade = MetalMotion.resolve(.settle, reduceMotion: true).animation
        return .asymmetric(insertion: .opacity.animation(fade), removal: .identity)
    }
}

/// A header, and the place under it.
private struct MetalAccordionItem<Panel: View>: View {
    let title: String
    let open: Bool
    let disabled: Bool
    let toggle: () -> Void
    let panel: () -> Panel
    @MetalMotionPreference private var reduceMotion
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        VStack(alignment: .leading, spacing: .zero) {
            MetalAccordionHeader(title: title, open: open, toggle: toggle)
                .disabled(disabled)
                .zIndex(Double.one)
            // Always there, so the height has something to grow. The content stands still and the lower edge uncovers it.
            VStack(alignment: .leading, spacing: .zero) {
                if open { words.transition(MetalAccordionMotion.arrival(reduceMotion: reduceMotion)) }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .clipShape(MetalAccordionSlot())
        }
    }

    private var words: some View {
        let recipe = MetalRecipes.accordion
        return VStack(alignment: .leading, spacing: .zero) { panel() }
            .metalType(MetalType.body)
            .foregroundStyle(colorway.tokens.ink2.color)
            .multilineTextAlignment(.leading)
            .fixedSize(horizontal: false, vertical: true)
            .padding(.horizontal, recipe.points("panel.pad-x"))
            .padding(.bottom, recipe.points("panel.pad-bottom"))
            .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Cuts a panel at its own height. Above it there is room for the focus ring of a control that stands first in it.
private struct MetalAccordionSlot: Shape {
    func path(in rect: CGRect) -> Path {
        let above = CGFloat(MetalRing.focusOffset + MetalRing.focusWidth)
        return Path(CGRect(x: rect.minX, y: rect.minY - above, width: rect.width, height: rect.height + above))
    }
}

private struct MetalAccordionHeader: View {
    let title: String
    let open: Bool
    let toggle: () -> Void
    @State private var hovering = false
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway
    @Environment(\.layoutDirection) private var direction

    var body: some View {
        let recipe = MetalRecipes.accordion
        let radius = recipe.points("trigger.radius")
        let lit = hovering && isEnabled
        Button(action: toggle) { face }
            .buttonStyle(.plain)
            .background {
                if lit {
                    Color.clear
                        .metalObjectRecipe(MetalRecipes.row, part: "panel", state: "hover",
                                           in: RoundedRectangle(cornerRadius: radius, style: .continuous))
                        .transition(.opacity)
                }
            }
            .animation(.easeInOut(duration: MetalRecipes.row.durationSeconds("self.fade")), value: lit)
            .onHover { hovering = $0 }
            .metalPressStop(ring: radius, inside: true, press: toggle)
            .opacity(isEnabled ? Double.one : recipe.scalar("trigger.disabled"))
            .accessibilityLabel(title)
            .accessibilityValue(open ? "Expanded" : "Collapsed")
            .accessibilityAddTraits(.isHeader)
    }

    private var face: some View {
        let recipe = MetalRecipes.accordion
        // A title of two lines keeps this much from the edges of its row.
        let tight = MetalSpace.s6
        return HStack(spacing: recipe.points("trigger.gap")) {
            Text(title)
                .metalType(MetalType.ui)
                .foregroundStyle(colorway.tokens.ink.color)
                .multilineTextAlignment(.leading)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
            MetalMorphIcon(.chevron, size: recipe.points("chevron.size"), turn: turn)
                .foregroundStyle(colorway.tokens.ink2.color)
        }
        .padding(.vertical, tight)
        .padding(.horizontal, recipe.points("trigger.pad-x"))
        .frame(maxWidth: .infinity, minHeight: recipe.points("trigger.height"))
        .contentShape(Rectangle())
    }

    /// Shut, it points the way the script reads.
    private var turn: MetalMorphTurn {
        if open { return .down }
        return direction == .rightToLeft ? .left : .right
    }
}
