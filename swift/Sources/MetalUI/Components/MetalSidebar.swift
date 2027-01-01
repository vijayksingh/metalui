import SwiftUI

// An app's side place, for moving between places.
//
//   rest      a header, sections under engraved titles, items (a glyph and a word), a footer
//   choose    one lifted highlight glides to the new item on the chrome spring
//   collapse  the words are gone in 100 ms while the width settles to the rail
//   expand    the width leads and the words fade back in
//   rail      only the glyphs, where they were; a name shows beside its glyph under the pointer or the keyboard
// Reduce Motion: width, words and highlight change at once.

/// One place a sidebar leads to, or a key that does something.
public struct MetalSidebarItem: Identifiable {
    public let id: String
    public let label: String
    public let icon: MetalIconName
    /// How many things wait there. Nothing is shown for none.
    public let count: Int?
    public let disabled: Bool
    let action: (() -> Void)?

    /// - Parameter action: what a press does, for a key such as Search. Without it a press chooses this place.
    public init(_ id: String, _ label: String, icon: MetalIconName, count: Int? = nil, disabled: Bool = false, action: (() -> Void)? = nil) {
        self.id = id
        self.label = label
        self.icon = icon
        self.count = count
        self.disabled = disabled
        self.action = action
    }
}

/// Some places under an engraved title.
public struct MetalSidebarSection {
    public let title: String?
    public let items: [MetalSidebarItem]

    public init(_ title: String? = nil, items: [MetalSidebarItem]) {
        self.title = title
        self.items = items
    }
}

/// An app's side place: sections of items, one highlight that glides to the current one, and a rail of glyphs when it
/// is collapsed. It has its own width and is as tall as its place; the sections scroll between the header and the foot.
///
///     MetalSidebar("Spaces", selection: $here, sections: [
///         MetalSidebarSection("Spaces", items: [
///             MetalSidebarItem("board", "Board", icon: .board),
///             MetalSidebarItem("notes", "Notes", icon: .note, count: 12),
///         ]),
///     ], collapsed: $collapsed)
public struct MetalSidebar<Content: View>: View {
    private let label: String
    @Binding private var collapsed: Bool
    private let content: Content
    @MetalMotionPreference private var reduceMotion

    /// A sidebar of the host's own views, in a column that scrolls.
    public init(_ label: String = "Sidebar", collapsed: Bool = false, @ViewBuilder content: () -> Content) {
        self.label = label
        self._collapsed = .constant(collapsed)
        self.content = content()
    }

    public var body: some View {
        let recipe = MetalRecipes.sidebar
        let width = CGFloat(recipe.points(collapsed ? "self.rail" : "self.width"))
        column
            .padding(recipe.points("self.pad"))
            .modifier(MetalSidebarWidth(width: width))
            .frame(maxHeight: .infinity, alignment: .top)
            .clipped()
            .environment(\.metalSidebarRail, collapsed)
            .animation(reduceMotion ? nil : MetalSprings.settle.animation, value: collapsed)
            .accessibilityElement(children: .contain)
            .accessibilityLabel(label)
    }

    @ViewBuilder private var column: some View {
        let recipe = MetalRecipes.sidebar
        if Content.self == MetalSidebarList.self {
            content
        } else {
            VStack(alignment: .leading, spacing: recipe.points("self.gap")) { content }
                .metalScrollsWhenTall(atMost: .infinity, room: recipe.points("self.pad"))
        }
    }
}

extension MetalSidebar where Content == MetalSidebarList {
    /// - Parameters:
    ///   - label: names the navigation: "Spaces".
    ///   - selection: the id of the current place.
    ///   - header: items that stay above the sections, such as Search.
    ///   - footer: items that stay below them.
    ///   - collapsed: whether it is a rail. With it the sidebar has a key at its foot that collapses it and back.
    public init(_ label: String, selection: Binding<String?>, sections: [MetalSidebarSection],
                header: [MetalSidebarItem] = [], footer: [MetalSidebarItem] = [], collapsed: Binding<Bool>? = nil) {
        self.label = label
        self._collapsed = collapsed ?? .constant(false)
        self.content = MetalSidebarList(selection: selection, sections: sections, header: header, footer: footer, collapsed: collapsed)
    }
}

/// The items of a `MetalSidebar` made from data.
public struct MetalSidebarList: View {
    @Binding private var selection: String?
    private let sections: [MetalSidebarSection]
    private let header: [MetalSidebarItem]
    private let footer: [MetalSidebarItem]
    private let collapsed: Binding<Bool>?

    fileprivate init(selection: Binding<String?>, sections: [MetalSidebarSection], header: [MetalSidebarItem],
                     footer: [MetalSidebarItem], collapsed: Binding<Bool>?) {
        self._selection = selection
        self.sections = sections.filter { !$0.items.isEmpty || $0.title?.metalWords != nil }
        self.header = header
        self.footer = footer
        self.collapsed = collapsed
    }

    fileprivate typealias Row = MetalKeyed<MetalSidebarItem>

    /// The header's rows, then each section's, then the footer's. Keyed together, so an id used twice has two rows.
    private var groups: [[Row]] {
        let lists: [[MetalSidebarItem]] = [header] + sections.map(\.items) + [footer]
        let all: [MetalSidebarItem] = Array(lists.joined())
        var rest: ArraySlice<Row> = all.metalKeyed(by: { $0.id })[...]
        var out: [[Row]] = []
        for list in lists {
            out.append(Array(rest.prefix(list.count)))
            rest = rest.dropFirst(list.count)
        }
        return out
    }

    public var body: some View {
        let groups = self.groups
        // One choice has one mark: of two items with the chosen id, the first.
        let here: String? = groups.joined().first { $0.element.id == selection && $0.element.action == nil }?.id
        VStack(alignment: .leading, spacing: MetalRecipes.sidebar.points("self.gap")) {
            if !header.isEmpty { edge(groups[0], here) }
            places(groups, here)
            if !footer.isEmpty || collapsed != nil { foot(groups[groups.count - 1], here) }
        }
    }

    private func edge(_ rows: [Row], _ here: String?) -> some View {
        MetalSidebarGroup(here: here) {
            VStack(alignment: .leading, spacing: MetalRecipes.sidebar.points("section.gap")) {
                ForEach(rows) { entry in row(entry, here) }
            }
        }
    }

    private func foot(_ rows: [Row], _ here: String?) -> some View {
        MetalSidebarGroup(here: here) {
            VStack(alignment: .leading, spacing: MetalRecipes.sidebar.points("section.gap")) {
                ForEach(rows) { entry in row(entry, here) }
                if let collapsed { MetalSidebarToggle(collapsed: collapsed) }
            }
        }
    }

    /// The sections scroll between the header and the foot, and a row the keyboard reaches is brought into view.
    private func places(_ groups: [[Row]], _ here: String?) -> some View {
        let recipe = MetalRecipes.sidebar
        return ScrollViewReader { reader in
            MetalSidebarGroup(here: here) {
                VStack(alignment: .leading, spacing: recipe.points("self.gap")) {
                    ForEach(sections.indices, id: \.self) { at in
                        section(sections[at].title, groups[at + 1], here) { reader.scrollTo($0) }
                    }
                }
            }
            .metalScrollsWhenTall(atMost: .infinity, room: recipe.points("self.pad"))
        }
        .frame(maxHeight: .infinity, alignment: .top)
    }

    private func section(_ title: String?, _ rows: [Row], _ here: String?, show: @escaping (String) -> Void) -> some View {
        let recipe = MetalRecipes.sidebar
        return VStack(alignment: .leading, spacing: recipe.points("section.gap")) {
            if let title = title?.metalWords {
                MetalLabel(title, style: .engraved)
                    .padding(.horizontal, recipe.points("section.title-pad"))
                    .modifier(MetalSidebarWords())
                    .modifier(MetalSidebarSlot())
                    .accessibilityAddTraits(.isHeader)
            }
            ForEach(rows) { entry in row(entry, here, show: show) }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(title ?? "")
    }

    private func row(_ entry: Row, _ here: String?, show: @escaping (String) -> Void = { _ in }) -> some View {
        MetalSidebarRow(item: entry.element, chosen: entry.id == here, press: { press(entry.element) }, show: { show(entry.id) })
    }

    private func press(_ item: MetalSidebarItem) {
        if let action = item.action { action() } else { selection = item.id }
    }
}

// MARK: The highlight

private struct MetalSidebarHere: PreferenceKey {
    static let defaultValue: Anchor<CGRect>? = nil
    static func reduce(value: inout Anchor<CGRect>?, nextValue: () -> Anchor<CGRect>?) { value = value ?? nextValue() }
}

/// Some rows with the highlight behind them. It lies under every row, so it never passes over a word on its way.
private struct MetalSidebarGroup<Rows: View>: View {
    let here: String?
    let rows: Rows
    @MetalMotionPreference private var reduceMotion

    init(here: String?, @ViewBuilder rows: () -> Rows) {
        self.here = here
        self.rows = rows()
    }

    var body: some View {
        rows.backgroundPreferenceValue(MetalSidebarHere.self) { anchor in
            GeometryReader { place in
                if let anchor { highlight(place[anchor]) }
            }
            // Measured from the left, so it is drawn from the left.
            .metalFromLeft()
            .allowsHitTesting(false)
            .accessibilityHidden(true)
        }
    }

    private func highlight(_ at: CGRect) -> some View {
        let shape = RoundedRectangle(cornerRadius: MetalRecipes.sidebar.points("item.radius"), style: .continuous)
        return Color.clear
            .frame(width: at.width, height: at.height)
            .metalObjectRecipe(MetalRecipes.row, part: "list", state: "hover", in: shape)
            .offset(x: at.minX, y: at.minY)
            // Only a new choice moves it. When the sidebar changes width it stays with its row.
            .animation(reduceMotion ? nil : MetalSprings.chrome.animation, value: here)
    }
}

// MARK: One item

private struct MetalSidebarRow: View {
    let item: MetalSidebarItem
    let chosen: Bool
    let press: () -> Void
    let show: () -> Void
    @State private var hovering = false
    @FocusState private var focused: Bool
    @Environment(\.metalColorway) private var colorway
    @Environment(\.isEnabled) private var isEnabled

    private var able: Bool { isEnabled && !item.disabled }
    private var count: Int? { item.count.flatMap { $0 > 0 ? $0 : nil } }

    var body: some View {
        let recipe = MetalRecipes.sidebar
        Button(action: press) { face }
            .buttonStyle(MetalSidebarPress(hovering: hovering && able))
            .metalKeyboardStop(!item.disabled, press: press)
            .focused($focused)
            .focusEffectDisabled()
            .metalFocusRing(focused && able, radius: recipe.points("item.radius"))
            .anchorPreference(key: MetalSidebarHere.self, value: .bounds) { chosen ? $0 : nil }
            .onHover { hovering = $0 }
            .onChange(of: focused) { _, now in if now { show() } }
            .modifier(MetalSidebarName(name: item.label, focused: focused))
            .disabled(item.disabled)
            .opacity(able ? Double.one : MetalRecipes.button.scalar("self.disabled"))
            .accessibilityLabel(item.label)
            .accessibilityValue(count.map { String($0) } ?? "")
            .accessibilityAddTraits(chosen ? [.isSelected] : [])
    }

    private var face: some View {
        let recipe = MetalRecipes.sidebar
        let lit = chosen || (hovering && able)
        let ink = lit ? colorway.tokens.ink : colorway.tokens.ink2
        return HStack(spacing: recipe.points("item.gap")) {
            MetalIcon(item.icon, size: recipe.points("item.glyph"))
            words.modifier(MetalSidebarWords())
        }
        .foregroundStyle(ink.color)
        .padding(.horizontal, recipe.points("item.pad-x"))
        .frame(height: recipe.points("item.height"))
        .modifier(MetalSidebarSlot())
        .contentShape(Rectangle())
        .metalAnimation(.settle, value: lit)
    }

    private var words: some View {
        HStack(spacing: MetalRecipes.sidebar.points("item.gap")) {
            Text(item.label)
                .metalType(MetalType.ui)
                .lineLimit(1)
                .frame(maxWidth: .infinity, alignment: .leading)
            if let count {
                Text(count, format: .number)
                    .metalType(MetalType.meta)
                    .monospacedDigit()
                    .lineLimit(1)
                    .foregroundStyle(colorway.tokens.ink3.color)
                    .layoutPriority(1)
            }
        }
    }
}

/// The glyph inside plays from the row's own hover and press.
private struct MetalSidebarPress: ButtonStyle {
    let hovering: Bool
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .metalIconInteraction(MetalIconInteraction(isHovered: hovering, isPressed: configuration.isPressed))
    }
}

// MARK: The collapse

private struct MetalSidebarRailKey: EnvironmentKey { static let defaultValue: Bool? = nil }
private extension EnvironmentValues {
    /// Inside a sidebar: whether it is a rail. Anywhere else, nothing.
    var metalSidebarRail: Bool? {
        get { self[MetalSidebarRailKey.self] }
        set { self[MetalSidebarRailKey.self] = newValue }
    }
}

/// The width is worked out again in every frame, so what stands beside the sidebar moves with its edge.
private struct MetalSidebarWidth: ViewModifier, Animatable {
    var width: CGFloat
    var animatableData: CGFloat {
        get { width }
        set { width = newValue }
    }
    func body(content: Content) -> some View { content.frame(width: width, alignment: .leading) }
}

/// A row keeps its full width inside and is cut at the sidebar's edge. The glyph stays where it was, and the words are
/// never shortened letter by letter while the edge comes over them.
private struct MetalSidebarSlot: ViewModifier {
    @Environment(\.metalSidebarRail) private var rail

    @ViewBuilder func body(content: Content) -> some View {
        let recipe = MetalRecipes.sidebar
        let full = CGFloat(recipe.points("self.width") - recipe.points("self.pad") * 2)
        if rail == nil {
            content
        } else {
            content
                .frame(width: full, alignment: .leading)
                .frame(minWidth: .zero, maxWidth: .infinity, alignment: .leading)
                .clipped()
        }
    }
}

/// Gone at once as the sidebar closes, back once it has opened most of the way.
private struct MetalSidebarWords: ViewModifier {
    @Environment(\.metalSidebarRail) private var rail
    @MetalMotionPreference private var reduceMotion

    func body(content: Content) -> some View {
        let gone = rail == true
        return content
            .opacity(gone ? Double.zero : .one)
            .animation(fade(gone), value: gone)
    }

    private func fade(_ gone: Bool) -> Animation? {
        guard !reduceMotion else { return nil }
        guard !gone else { return .easeOut(duration: MetalMotionTokens.vanish) }
        return .easeOut(duration: MetalMotionTokens.appear).delay(MetalMotionTokens.vanish)
    }
}

/// In the rail, the name of what the pointer rests on or the keyboard is on, beside it.
private struct MetalSidebarName: ViewModifier {
    let name: String
    let focused: Bool
    @Environment(\.metalSidebarRail) private var rail
    @State private var shown = false
    @State private var pending: Task<Void, Never>?
    /// When a name last left: the next one, asked for right after, is there at once.
    @MainActor private static var left = Date.distantPast

    func body(content: Content) -> some View {
        content
            .metalFloat(isPresented: $shown, edge: .trailing, align: .center, gap: CGFloat(MetalTooltipMetrics.gap),
                        takesKeyboard: false, takesPointer: false, closesOutside: false) {
                MetalTooltipChip(label: name, shortcut: nil)
            }
            .onHover { inside in if inside { ask() } else { hide() } }
            .onChange(of: focused) { _, now in if now { show() } else { hide() } }
            .onChange(of: rail) { _, _ in hide() }
            .simultaneousGesture(TapGesture().onEnded { hide() })
            .onDisappear { pending?.cancel() }
    }

    @MainActor private func ask() {
        pending?.cancel()
        guard rail == true else { return }
        let delay = MetalTooltipMetrics.delayMs / 1000
        let wait = Date().timeIntervalSince(Self.left) < delay ? Double.zero : delay
        pending = Task { @MainActor in
            try? await Task.sleep(for: .metalWait(wait))
            guard !Task.isCancelled else { return }
            show()
        }
    }

    @MainActor private func show() {
        guard rail == true, name.metalWords != nil else { return }
        shown = true
    }

    @MainActor private func hide() {
        pending?.cancel()
        if shown { Self.left = Date() }
        shown = false
    }
}

// MARK: The key that collapses it

/// Collapses a sidebar to a rail and back. `MetalSidebar` puts one at its foot when it is given `collapsed`; a host
/// with its own layout can put one anywhere.
public struct MetalSidebarToggle: View {
    @Binding private var collapsed: Bool
    private let customIcon: AnyView?
    @Environment(\.metalColorway) private var colorway
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalSidebarRail) private var rail
    @MetalMotionPreference private var reduceMotion
    @State private var hovering = false
    @FocusState private var focused: Bool

    public init(collapsed: Binding<Bool>) {
        self._collapsed = collapsed
        self.customIcon = nil
    }

    public init<Icon: View>(collapsed: Binding<Bool>, @ViewBuilder icon: () -> Icon) {
        self._collapsed = collapsed
        self.customIcon = AnyView(icon())
    }

    private var name: String { collapsed ? "Expand the sidebar" : "Collapse to a rail" }

    public var body: some View {
        let recipe = MetalRecipes.sidebar
        Button(action: toggle) { face }
            .buttonStyle(.plain)
            .metalKeyboardStop(press: toggle)
            .focused($focused)
            .focusEffectDisabled()
            .metalFocusRing(focused && isEnabled, radius: recipe.points("item.radius"))
            .opacity(isEnabled ? Double.one : MetalRecipes.button.scalar("self.disabled"))
            .accessibilityLabel(name)
            .accessibilityValue(collapsed ? "Collapsed" : "Expanded")
            // In a rail the name shows beside it, as the items' do.
            .help(rail == true ? "" : name)
            .onHover { hovering = $0 }
            .modifier(MetalSidebarName(name: name, focused: focused))
            .animation(reduceMotion ? nil : MetalMotion.resolve(.settle, reduceMotion: false).animation, value: collapsed)
            .transaction { transaction in
                if reduceMotion { transaction.animation = nil; transaction.disablesAnimations = true }
            }
    }

    private func toggle() { collapsed.toggle() }

    private var face: some View {
        let recipe = MetalRecipes.sidebar
        return HStack(spacing: recipe.points("item.gap")) {
            if let customIcon { customIcon.accessibilityHidden(true) }
            else { MetalMorphIcon(collapsed ? .sidebarCollapsed : .sidebar, size: recipe.points("item.glyph")) }
            words.modifier(MetalSidebarWords())
        }
        .font(.metal(MetalType.ui))
        .foregroundStyle((hovering && isEnabled ? colorway.tokens.ink : colorway.tokens.ink2).color)
        .frame(height: recipe.points("item.height"))
        .padding(.horizontal, recipe.points("item.pad-x"))
        .modifier(MetalSidebarSlot())
        .contentShape(RoundedRectangle(cornerRadius: recipe.points("item.radius")))
    }

    private var words: some View {
        // In a rail the words are gone, so inside a sidebar only these are ever read.
        let label = collapsed && rail == nil ? "Expand" : "Collapse"
        return ZStack {
            Text("Collapse").hidden()
            Text("Expand").hidden()
            Text(label).id(label)
                .transition(reduceMotion ? .identity : .asymmetric(insertion: .offset(y: MetalSpace.s4).combined(with: .opacity), removal: .offset(y: -MetalSpace.s4).combined(with: .opacity)))
        }
        .clipped()
    }
}
