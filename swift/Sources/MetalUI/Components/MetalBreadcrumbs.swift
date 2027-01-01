import SwiftUI

// Where you are, as a path you can climb.
//
//   levels   the ones above in the second ink, full ink under the pointer; the current one in full ink and not a link;
//            small engraved chevrons between
//   deeper   a new crumb arrives one grid step from the end of the row on the settle spring as it fades in
//   up       the path simply shortens
//   long     the first level, a quiet key that opens a menu of the levels between, and the last two
// Only changes move: the first drawing is still. Reduce Motion: the new crumb fades in without travel.

/// One level of a path.
public struct MetalCrumb: Identifiable, Sendable {
    /// Stable for the level: its own path works.
    public let id: String
    public let label: String

    public init(_ id: String, _ label: String) {
        self.id = id
        self.label = label
    }
}

/// Where you are, as a path you can climb. The last level is the current one.
///
/// The middle folds into a menu when there are more levels than `max`, or when the row is too narrow for all of them.
public struct MetalBreadcrumbs: View {
    private let items: [MetalCrumb]
    private let most: Int
    private let label: String
    private let choose: (Int) -> Void
    /// The levels that were on screen before this change; nothing before the first drawing.
    @State private var seen: Set<String>?
    /// The width of its place, and what the whole path would take.
    @State private var room = CGFloat.infinity
    @State private var whole = CGFloat.zero
    @State private var open = false

    /// - Parameters:
    ///   - path: the names, from the top down. A level is known by its place in the path.
    ///   - max: more levels than this fold the middle.
    ///   - onSelect: the place in `path` of the level that was chosen, from the row or from the menu.
    public init(path: [String], max: Int = 4, accessibilityLabel: String = "Breadcrumb", onSelect: @escaping (Int) -> Void) {
        self.items = path.enumerated().map { MetalCrumb(String($0.offset), $0.element) }
        self.most = Swift.max(1, max)
        self.label = accessibilityLabel
        self.choose = onSelect
    }

    /// The same for levels with ids of their own, so going from one folder to its neighbour counts as a change.
    public init(items: [MetalCrumb], max: Int = 4, accessibilityLabel: String = "Breadcrumb", onSelect: @escaping (MetalCrumb) -> Void) {
        self.items = items
        self.most = Swift.max(1, max)
        self.label = accessibilityLabel
        self.choose = { at in if items.indices.contains(at) { onSelect(items[at]) } }
    }

    /// Something in the row: a level, by its place in the path, or the key the middle folds into.
    private struct Entry: Identifiable {
        let id: String
        let at: Int?
    }

    private var levels: [Entry] {
        items.metalKeyed(by: { $0.id }).enumerated().map { Entry(id: $0.element.id, at: $0.offset) }
    }

    /// With three levels there is no middle to fold.
    private var canFold: Bool { items.count > 3 }
    private var folds: Bool { canFold && (items.count > most || whole > room + 0.5) }

    private func entries(_ levels: [Entry]) -> [Entry] {
        guard folds, let first = levels.first else { return levels }
        // A character no id is likely to hold.
        return [first, Entry(id: "\u{1F}fold", at: nil)] + Array(levels.suffix(2))
    }

    public var body: some View {
        let levels = self.levels
        MetalCrumbRoom {
            row(entries(levels))
                // Out of sight, the whole path in a line: it says when there is room to unfold again.
                .background(alignment: .topLeading) { if canFold && items.count <= most { measure(levels) } }
            Color.clear.onGeometryChange(for: CGFloat.self, of: { $0.size.width }) { room = $0 }
                .allowsHitTesting(false).accessibilityHidden(true)
        }
        .layoutPriority(Double.one)
        // Its menu lies over what comes after it.
        .zIndex(open ? Double.one : .zero)
        .onChange(of: levels.map(\.id), initial: true) { _, now in seen = Set(now) }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    private func row(_ entries: [Entry]) -> some View {
        MetalStripRow(spacing: MetalRecipes.breadcrumbs.points("self.gap")) {
            ForEach(entries) { entry in
                crumb(entry)
                    .modifier(MetalCrumbArrival(arrives: arrives(entry)))
                    .zIndex(entry.at == nil ? Double.one : .zero)
            }
        }
        // The place you are in is the last one: a path too long for its row, even folded, opens there.
        .metalScrollsWhenTight(in: Rectangle(), showing: entries.last?.id ?? "", words: true)
    }

    private func arrives(_ entry: Entry) -> Bool {
        guard let seen, entry.at != nil else { return false }
        return !seen.contains(entry.id)
    }

    @ViewBuilder private func crumb(_ entry: Entry) -> some View {
        HStack(spacing: MetalRecipes.breadcrumbs.points("self.gap")) {
            if let at = entry.at, items.indices.contains(at) {
                if at == items.count - 1 {
                    MetalCrumbHere(label: items[at].label)
                } else {
                    MetalCrumbLink(label: items[at].label) { choose(at) }
                    MetalCrumbStep()
                }
            } else {
                MetalCrumbFold(rows: middle, open: $open)
                MetalCrumbStep()
            }
        }
    }

    /// The levels the fold holds, for its menu.
    private var middle: [MetalMenuItem] {
        guard canFold else { return [] }
        return (1..<(items.count - 2)).map { at in MetalMenuItem(items[at].label) { choose(at) } }
    }

    private func measure(_ levels: [Entry]) -> some View {
        let recipe = MetalRecipes.breadcrumbs
        return HStack(spacing: recipe.points("self.gap")) {
            ForEach(levels) { entry in
                if let at = entry.at, items.indices.contains(at) {
                    Text(items[at].label).metalType(MetalType.ui).lineLimit(1)
                    if at < items.count - 1 { Color.clear.frame(width: recipe.points("sep.size"), height: recipe.points("sep.size")) }
                }
            }
        }
        .fixedSize()
        .hidden()
        .onGeometryChange(for: CGFloat.self, of: { $0.size.width }) { whole = $0 }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// A new crumb comes in from a step further along. What was there before it, and everything on the first drawing, is
/// simply there.
private struct MetalCrumbArrival: ViewModifier {
    @State private var here: Bool
    @MetalMotionPreference private var reduceMotion

    /// `arrives` is read once, when the crumb is made.
    init(arrives: Bool) { _here = State(initialValue: !arrives) }

    func body(content: Content) -> some View {
        content
            .opacity(here ? Double.one : .zero)
            .offset(x: here || reduceMotion ? .zero : MetalSpace.s4)
            .onAppear {
                guard !here else { return }
                withMetalAnimation(.settle, reduceMotion: reduceMotion) { here = true }
            }
    }
}

/// The current level: not a link.
private struct MetalCrumbHere: View {
    let label: String
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        Text(label)
            .metalType(MetalType.ui)
            .lineLimit(1)
            .foregroundStyle(colorway.tokens.ink.color)
            .accessibilityValue("Current page")
    }
}

/// A level above: it goes there.
private struct MetalCrumbLink: View {
    let label: String
    let press: () -> Void
    @State private var hovering = false
    @Environment(\.metalColorway) private var colorway
    @Environment(\.isEnabled) private var isEnabled

    var body: some View {
        let lit = hovering && isEnabled
        Button(action: press) {
            Text(label)
                .metalType(MetalType.ui)
                .lineLimit(1)
                .foregroundStyle((lit ? colorway.tokens.ink : colorway.tokens.ink2).color)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .metalPressStop(ring: MetalRadius.key, press: press)
        .onHover { hovering = $0 }
        .metalAnimation(.settle, value: lit)
        .accessibilityAddTraits(.isLink)
    }
}

/// A small engraved chevron along the path. It names nothing and does nothing, so it never plays.
private struct MetalCrumbStep: View {
    @Environment(\.metalColorway) private var colorway
    @Environment(\.layoutDirection) private var direction

    var body: some View {
        MetalIcon(.chevron, size: MetalRecipes.breadcrumbs.points("sep.size"), interaction: MetalIconInteraction())
            .rotationEffect(.degrees(direction == .rightToLeft ? 90 : -90))
            .foregroundStyle(colorway.tokens.ink3.color)
            .allowsHitTesting(false)
    }
}

/// The key the middle folds into. Space, Return or the down arrow opens its menu.
private struct MetalCrumbFold: View {
    let rows: [MetalMenuItem]
    @Binding var open: Bool
    @State private var hovering = false
    /// Whether the menu was opened from the keyboard, which then comes back here.
    @State private var byKey = false
    @FocusState private var focused: Bool
    @Environment(\.metalColorway) private var colorway
    @Environment(\.isEnabled) private var isEnabled

    var body: some View {
        let recipe = MetalRecipes.breadcrumbs
        let shape = RoundedRectangle(cornerRadius: recipe.points("fold.radius"), style: .continuous)
        let lit = hovering && isEnabled
        Button(action: toggle) {
            MetalIcon(.more, size: recipe.points("fold.glyph"))
                .foregroundStyle((lit ? colorway.tokens.ink : colorway.tokens.ink2).color)
                .padding(.horizontal, recipe.points("fold.pad"))
                .frame(height: recipe.points("fold.height"))
                .contentShape(shape)
        }
        .buttonStyle(MetalCrumbPress(hovering: lit))
        .background { if lit || open { Color.clear.metalObjectRecipe(MetalRecipes.row, part: "list", state: "hover", in: shape) } }
        .metalKeyboardStop(press: toggle)
        .focused($focused)
        .focusEffectDisabled()
        .metalFocusRing(focused && isEnabled, radius: recipe.points("fold.radius"))
        .onKeyPress(.downArrow) { toggle(); return .handled }
        .onHover { hovering = $0 }
        .accessibilityLabel("\(rows.count) more levels")
        .metalMenu(isPresented: $open, items: rows)
        .onChange(of: open) { _, now in
            guard !now, byKey else { return }
            byKey = false
            // Closed by a click somewhere else, the keyboard has gone there.
            if MetalInput.shared.byKey { focused = true }
        }
    }

    private func toggle() {
        byKey = focused && !open
        open.toggle()
    }
}

/// The glyph inside plays from the key's own hover and press.
private struct MetalCrumbPress: ButtonStyle {
    let hovering: Bool
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .metalIconInteraction(MetalIconInteraction(isHovered: hovering, isPressed: configuration.isPressed))
    }
}

/// As wide as the row, with a second view as wide as the place, however short the row is: the row's own width says
/// nothing about the room it has.
private struct MetalCrumbRoom: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        subviews.first?.sizeThatFits(proposal) ?? .zero
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, proposal: proposal)
        let room = proposal.width.flatMap { $0.isFinite ? max(.zero, $0) : nil } ?? 10_000
        subviews.last?.place(at: bounds.origin, proposal: ProposedViewSize(width: room, height: .zero))
    }
}
