import SwiftUI

/* ─────────────────────────────────────────────────────────
 * NAVIGATION MENU, a site's sections across the top, with panels of links
 *
 *   words     the menu bar's quiet words; one with a panel carries a chevron that turns over on the settle spring
 *             while its panel is open; a plain link is a word too
 *   open      the pointer rests on a word, or it is clicked: the menu's plate opens 8 below it
 *   across    on to the next word: the same plate slides under it and takes the new panel's size on the settle
 *             spring, while the links move two grid steps the way you went and cross over in 140 ms
 *   links     a title and a line about what is there; a link lifts under the pointer (the list row's look)
 *   close     Escape, moving away, a click outside or a choice: gone in 100 ms
 * Reduce Motion: size and place are simply the new ones; the links cross over without moving.
 * ───────────────────────────────────────────────────────── */

private enum MetalNavigationTimes {
    /// How long the pointer stays on a word before its panel opens, in seconds. Passing over opens nothing.
    static let rest: Double = 0.05
    /// A click this soon after the pointer opened a panel was meant to open it: it stays.
    static let patience: TimeInterval = 0.5
}

/// A link: a title and a line about what is there. It goes in a panel of a `MetalNavigationMenu`.
///
///     MetalNavigationLink("Typography", description: "The type roles every control uses.") { go(.type) }
public struct MetalNavigationLink: View {
    private let title: String
    private let description: String?
    private let active: Bool
    private let destination: URL?
    private let action: (() -> Void)?
    @State private var over = false
    @FocusState private var focused: Bool
    @Environment(\.metalNavigationLit) private var lit
    @Environment(\.metalNavigationClose) private var close
    @Environment(\.openURL) private var openURL
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway

    /// - Parameter active: this is the page someone is on. It stays lifted.
    public init(_ title: String, description: String? = nil, active: Bool = false, action: @escaping () -> Void) {
        self.title = title
        self.description = description
        self.active = active
        self.destination = nil
        self.action = action
    }

    public init(_ title: String, description: String? = nil, active: Bool = false, destination: URL) {
        self.title = title
        self.description = description
        self.active = active
        self.destination = destination
        self.action = nil
    }

    public var body: some View {
        let recipe = MetalRecipes.navigationMenu
        let lifted = isEnabled && (active || over || focused || lit == true)
        Button(action: follow) { words }
            .buttonStyle(.plain)
            .background {
                MetalBarCap(radius: CGFloat(recipe.points("link.radius")))
                    .opacity(lifted ? Double.one : Double.zero)
                    .animation(.easeInOut(duration: MetalRecipes.row.durationSeconds("self.fade")), value: lifted)
            }
            .opacity(isEnabled ? Double.one : MetalRecipes.button.scalar("self.disabled"))
            .metalPointerMoves { at in
                let here = at != nil
                if over != here { over = here }
            }
            // In a panel the menu laid out itself, the arrows go from link to link and the panel is one stop.
            .metalKeyboardStop(lit == nil, press: follow)
            .focused($focused)
            .focusEffectDisabled()
            .accessibilityAddTraits(active ? [.isLink, .isSelected] : .isLink)
            .accessibilityRemoveTraits(.isButton)
            .accessibilityValue(active ? "Current page" : "")
    }

    private var words: some View {
        let recipe = MetalRecipes.navigationMenu
        return VStack(alignment: .leading, spacing: recipe.points("link.gap")) {
            if let title = title.metalWords {
                Text(title).metalLines(MetalType.ui).foregroundStyle(colorway.tokens.ink.color)
            }
            if let description = description?.metalWords {
                Text(description).metalLines(MetalType.body).foregroundStyle(colorway.tokens.ink2.color)
            }
        }
        .multilineTextAlignment(.leading)
        .fixedSize(horizontal: false, vertical: true)
        .padding(.horizontal, recipe.points("link.pad-x"))
        .padding(.vertical, recipe.points("link.pad-y"))
        .frame(maxWidth: .infinity, alignment: .leading)
        .contentShape(Rectangle())
    }

    private func follow() { go(openURL, closing: close) }

    /// Goes where it leads. The panel that holds it closes first.
    func go(_ openURL: OpenURLAction, closing close: () -> Void) {
        close()
        if let action { action() } else if let destination { openURL(destination) }
    }
}

/// One word across the top: a section with a panel of links, or a link of its own.
public struct MetalNavigationItem {
    enum Kind {
        case panel(AnyView)
        case link(active: Bool, go: () -> Void)
    }

    let label: String
    let kind: Kind

    /// A section whose links stand in columns of one width.
    /// - Parameter width: the panel's own, without its padding. As wide as the longest link needs when left out.
    public init(_ label: String, columns: Int = 1, width: CGFloat? = nil, links: [MetalNavigationLink]) {
        self.label = label
        self.kind = .panel(AnyView(MetalNavigationLinks(links: links, columns: columns, width: width.metalSize)))
    }

    private init(label: String, kind: Kind) {
        self.label = label
        self.kind = kind
    }

    /// A section with a panel of your own making, out of `MetalNavigationLink`.
    public static func panel<Panel: View>(_ label: String, @ViewBuilder content: () -> Panel) -> MetalNavigationItem {
        MetalNavigationItem(label: label, kind: .panel(AnyView(content())))
    }

    /// A word that goes somewhere itself and opens nothing.
    public static func link(_ label: String, active: Bool = false, action: @escaping () -> Void) -> MetalNavigationItem {
        MetalNavigationItem(label: label, kind: .link(active: active, go: action))
    }

    var hasPanel: Bool {
        if case .panel = kind { return true }
        return false
    }

    var isActive: Bool {
        if case .link(let active, _) = kind { return active }
        return false
    }
}

/// A site's sections with their links, across the top of a window.
///
///     MetalNavigationMenu("Site", items: [
///         MetalNavigationItem("Foundations", width: 300, links: [
///             MetalNavigationLink("Typography", description: "The type roles every control uses.") { go(.type) },
///         ]),
///         .link("Icons") { go(.icons) },
///     ])
///
/// With `content` it only lays out the controls it is given, as a strip that scrolls when it is tight.
public struct MetalNavigationMenu<Content: View>: View {
    private let content: Content
    /// The content is the whole menu, not things to put in one.
    private let whole: Bool

    public init(@ViewBuilder content: () -> Content) {
        self.content = content()
        whole = false
    }

    fileprivate init(whole content: Content) {
        self.content = content
        whole = true
    }

    public var body: some View {
        if whole {
            content
        } else {
            MetalBarStrip { content }
        }
    }
}

extension MetalNavigationMenu where Content == MetalNavigationKeys {
    /// - Parameters:
    ///   - label: names the menu for assistive technology.
    ///   - delay: how long the pointer rests on a word before its panel opens, in seconds.
    ///   - closeDelay: how long a panel stays after the pointer has left it and its word, in seconds: the time it takes
    ///     to cross from one to the other. The preview card's when left out.
    public init(_ label: String = "Site", items: [MetalNavigationItem], delay: Double? = nil, closeDelay: Double? = nil) {
        self.init(whole: MetalNavigationKeys(label: label, items: items, delay: delay, closeDelay: closeDelay))
    }
}

/// The words of a `MetalNavigationMenu` and the plate under them. You don't make one yourself:
/// `MetalNavigationMenu(_:items:)` does.
public struct MetalNavigationKeys: View {
    private let label: String
    private let items: [MetalNavigationItem]
    private let delay: Duration
    private let closeDelay: Duration

    /// The word whose panel is open.
    @State private var open: String?
    /// What is on the plate: the open panel, after the one it took the place of while that fades.
    @State private var pages: [MetalNavigationPage] = []
    @State private var turn = 0
    /// Opened by a click or a key. Moving the pointer away doesn't close it.
    @State private var held = false
    /// The keyboard is in the panel.
    @State private var entered = false
    @State private var openedAt = Date.distantPast
    /// The word under the pointer.
    @State private var over: String?
    @State private var overPlate = false
    /// The word the keyboard is on.
    @State private var current: String?
    /// The rest before a panel opens, or the time it stays when the pointer has gone.
    @State private var waiting: Task<Void, Never>?
    @State private var fading: Task<Void, Never>?
    @FocusState private var focused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway
    @Environment(\.layoutDirection) private var direction

    init(label: String, items: [MetalNavigationItem], delay: Double?, closeDelay: Double?) {
        self.label = label
        self.items = items
        self.delay = Duration.metalWait(delay ?? MetalNavigationTimes.rest)
        if let closeDelay {
            self.closeDelay = Duration.metalWait(closeDelay)
        } else {
            self.closeDelay = Duration.milliseconds(Int(whole: MetalRecipes.previewCard.points("self.close")))
        }
    }

    private typealias Word = MetalKeyed<MetalNavigationItem>
    /// Two sections with one name are still two.
    private var words: [Word] { items.metalKeyed { $0.label } }
    /// Where the keyboard is, or comes in.
    private var stop: String? {
        let words = self.words
        return (words.first { $0.id == current } ?? words.first)?.id
    }

    public var body: some View {
        let recipe = MetalRecipes.menubar
        let pad = CGFloat(recipe.points("self.pad"))
        MetalStripRow(spacing: CGFloat(recipe.points("self.gap")), inset: pad * 2) {
            ForEach(words) { word in key(word) }
        }
        .overlayPreferenceValue(MetalWordFrames.self) { frames in plate(frames) }
        .padding(pad)
        .metalScrollsWhenTight(in: Rectangle(), showing: open ?? stop ?? "", words: true)
        .metalKeyboardStop(!items.isEmpty) { enter() }
        .focused($focused)
        .focusEffectDisabled()
        .onKeyPress(phases: [.down, .repeat]) { walk($0) }
        .onChange(of: isEnabled) { _, now in if !now { show(nil) } }
        .onDisappear {
            waiting?.cancel()
            fading?.cancel()
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    // MARK: Opening

    private func place(_ id: String) -> Int { words.firstIndex { $0.id == id } ?? 0 }

    private func show(_ next: String?, held: Bool = false, entered: Bool = false) {
        waiting?.cancel()
        self.held = next != nil && held
        self.entered = next != nil && entered
        if next == nil { overPlate = false }
        guard open != next else { return }
        if let next {
            turn &+= 1
            turnPage(to: next)
            current = next
            openedAt = Date()
        }
        open = next
    }

    /// The panel that was there leaves the way you came from, and the new one comes from where you went.
    private func turnPage(to next: String) {
        fading?.cancel()
        guard let open, var last = pages.last else {
            pages = [MetalNavigationPage(id: turn, key: next, way: .zero, leaving: false)]
            return
        }
        let way: CGFloat = place(next) > place(open) ? 1 : -1
        last.way = way
        last.leaving = true
        pages = [last, MetalNavigationPage(id: turn, key: next, way: way, leaving: false)]
        fading = Task { @MainActor in
            try? await Task.sleep(for: Duration.metalWait(MetalMotionTokens.appear))
            guard !Task.isCancelled else { return }
            pages.removeAll { $0.leaving }
        }
    }

    private var presented: Binding<Bool> {
        Binding(get: { open != nil && isEnabled }, set: { now in if !now { show(nil) } })
    }

    private func wait(_ time: Duration, then act: @escaping @MainActor () -> Void) {
        waiting?.cancel()
        waiting = Task { @MainActor in
            try? await Task.sleep(for: time)
            guard !Task.isCancelled else { return }
            act()
        }
    }

    // MARK: The pointer

    private func pointer(_ here: Bool, _ word: Word) {
        guard here else {
            guard over == word.id else { return }
            over = nil
            loosen()
            return
        }
        guard over != word.id, isEnabled else { return }
        over = word.id
        guard word.element.hasPanel else { loosen(); return }
        if open == word.id {
            waiting?.cancel()
        } else if open != nil {
            // With a panel open the next one doesn't wait, and one that was clicked open stays so.
            show(word.id, held: held)
        } else {
            wait(delay) { if over == word.id { show(word.id) } }
        }
    }

    private func crossed(_ here: Bool) {
        overPlate = here
        if here { waiting?.cancel() } else { loosen() }
    }

    /// The pointer has left a word or the plate. The panel stays long enough to cross from one to the other.
    private func loosen() {
        waiting?.cancel()
        guard open != nil, !held else { return }
        wait(closeDelay) { if !overPlate && over != open { show(nil) } }
    }

    private func press(_ word: Word) {
        guard isEnabled else { return }
        switch word.element.kind {
        case .link(_, let go):
            show(nil)
            go()
        case .panel:
            guard open == word.id else { show(word.id, held: true); return }
            let soon = Date().timeIntervalSince(openedAt) < MetalNavigationTimes.patience
            if !held && soon { held = true } else { show(nil) }
        }
    }

    // MARK: The keyboard

    /// Opens the word the keyboard is on and goes into its panel, or follows the link it is.
    private func enter() {
        guard let word = words.first(where: { $0.id == stop }) else { return }
        if word.element.hasPanel { show(word.id, held: true, entered: true) } else { press(word) }
    }

    /// From inside a panel, on to the next section that has one.
    private func step(_ way: Int) {
        let able = words.filter { $0.element.hasPanel }
        guard able.count > 1, let at = able.firstIndex(where: { $0.id == open }) else { return }
        show(able[(at + way + able.count) % able.count].id, held: true, entered: true)
    }

    private func walk(_ press: KeyPress) -> KeyPress.Result {
        let ids = words.map(\.id)
        guard !ids.isEmpty else { return .ignored }
        let at = ids.firstIndex { $0 == stop } ?? 0
        switch press.key {
        case .leftArrow: current = ids[(at - direction.metalRight + ids.count) % ids.count]
        case .rightArrow: current = ids[(at + direction.metalRight + ids.count) % ids.count]
        case .home: current = ids.first
        case .end: current = ids.last
        case .downArrow:
            guard words[at].element.hasPanel else { return .ignored }
            enter()
        case .escape:
            guard open != nil else { return .ignored }
            show(nil)
        default: return .ignored
        }
        return .handled
    }

    // MARK: A word

    private func key(_ word: Word) -> some View {
        let recipe = MetalRecipes.menubar
        let radius = CGFloat(recipe.points("key.radius"))
        let isOpen = open == word.id
        let lifted = isEnabled && (isOpen || over == word.id || word.element.isActive)
        return Button { press(word) } label: { face(word, isOpen: isOpen) }
            .buttonStyle(.plain)
            .focusable(false)
            .background { if lifted { MetalBarCap(radius: radius) } }
            .metalFocusRing(focused && isEnabled && !entered && stop == word.id, radius: Double(radius))
            .opacity(isEnabled ? Double.one : MetalRecipes.button.scalar("self.disabled"))
            .anchorPreference(key: MetalWordFrames.self, value: .bounds) { [word.id: $0] }
            .metalPointerMoves { at in pointer(at != nil, word) }
            .accessibilityValue(said(word, isOpen: isOpen))
            .accessibilityAddTraits(word.element.hasPanel ? .isButton : .isLink)
    }

    private func said(_ word: Word, isOpen: Bool) -> String {
        if word.element.hasPanel { return isOpen ? "Expanded" : "Collapsed" }
        return word.element.isActive ? "Current page" : ""
    }

    private func face(_ word: Word, isOpen: Bool) -> some View {
        let recipe = MetalRecipes.menubar
        return HStack(spacing: recipe.points("self.gap")) {
            Text(word.element.label)
                .metalType(MetalType.ui)
                .foregroundStyle(colorway.tokens.ink.color)
                .lineLimit(1)
            if word.element.hasPanel {
                MetalMorphIcon(.chevron, size: CGFloat(MetalRecipes.navigationMenu.points("chevron.size")), turn: isOpen ? .up : .down)
                    .foregroundStyle(colorway.tokens.ink2.color)
            }
        }
        .padding(.horizontal, recipe.points("key.pad-x"))
        .frame(height: recipe.points("key.height"))
        .contentShape(Rectangle())
    }

    // MARK: The plate

    /// One plate for every section. It hangs from an empty view that stands where the open word is, and follows it.
    private func plate(_ frames: [String: Anchor<CGRect>]) -> some View {
        GeometryReader { geometry in
            let at: CGRect = open.flatMap { frames[$0] }.map { geometry[$0] } ?? .zero
            Color.clear
                .frame(width: at.width, height: at.height)
                .metalFloat(isPresented: presented, align: .center, gap: CGFloat(MetalRecipes.navigationMenu.points("plate.offset")),
                            takesKeyboard: entered, slides: true,
                            // The whole bar is its own: a press on another word slides the plate there.
                            spares: EdgeInsets(top: at.minY, leading: at.minX, bottom: max(.zero, geometry.size.height - at.maxY),
                                               trailing: max(.zero, geometry.size.width - at.maxX)),
                            onHover: { here in crossed(here) }) { contents }
                // The panel reads the way the app does, though its place is counted from the left.
                .environment(\.layoutDirection, direction)
                .offset(x: at.minX, y: at.minY)
        }
        .metalFromLeft()
        .allowsHitTesting(false)
    }

    private var contents: some View {
        let words = self.words
        let name = words.first(where: { $0.id == open })?.element.label ?? label
        return MetalFloatFit(radius: CGFloat(MetalRecipes.menu.points("self.radius"))) {
            MetalNavigationPages {
                ForEach(pages) { page in
                    MetalNavigationSheet(page: page, panel: Self.panel(page.key, in: words))
                }
            }
        }
        .environment(\.metalNavigationClose, { show(nil) })
        .environment(\.metalNavigationStep, { step($0) })
        .environment(\.metalNavigationEntered, entered)
        // Inside a panel Tab always goes from link to link.
        .environment(\.metalKeyboardStops, true)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(name)
    }

    private static func panel(_ key: String, in words: [Word]) -> AnyView {
        guard let word = words.first(where: { $0.id == key }), case .panel(let panel) = word.element.kind else { return AnyView(EmptyView()) }
        return panel
    }
}

// MARK: What is on the plate

private struct MetalNavigationPage: Identifiable, Equatable {
    /// Each opening has its own number, so going back to a section is a new page and not the one still fading.
    let id: Int
    let key: String
    /// Which way the pointer went: 1 on along the bar, -1 back, and 0 when nothing was open.
    var way: CGFloat
    var leaving: Bool
}

/// The newest page gives the size. The one before it fades where it stands and takes no room.
private struct MetalNavigationPages: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        subviews.last?.sizeThatFits(proposal) ?? .zero
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (index, page) in subviews.enumerated() {
            let newest = index == subviews.count - 1
            page.place(at: bounds.origin, anchor: .topLeading, proposal: newest ? ProposedViewSize(bounds.size) : .unspecified)
        }
    }
}

/// One panel, arriving from the way you went or leaving the way you came.
private struct MetalNavigationSheet: View {
    let page: MetalNavigationPage
    let panel: AnyView
    @State private var arrived: Bool
    @MetalMotionPreference private var reduceMotion

    init(page: MetalNavigationPage, panel: AnyView) {
        self.page = page
        self.panel = panel
        // The first one opens with the plate. Only what takes another's place moves.
        _arrived = State(initialValue: page.way == .zero)
    }

    private var shift: CGFloat {
        guard !reduceMotion else { return .zero }
        let step = CGFloat(MetalMotionTokens.content)
        if page.leaving { return -page.way * step }
        return arrived ? .zero : page.way * step
    }

    private var shown: Double { page.leaving || !arrived ? Double.zero : Double.one }

    var body: some View {
        panel
            .padding(MetalRecipes.navigationMenu.points("plate.pad"))
            .offset(x: shift)
            .animation(MetalSprings.chrome.animation, value: shift)
            .opacity(shown)
            .animation(.easeOut(duration: MetalMotionTokens.appear), value: shown)
            .allowsHitTesting(!page.leaving)
            .accessibilityHidden(page.leaving)
            .onAppear { arrived = true }
    }
}

/// The links of one section, in columns. For the keyboard it is one stop, and the arrows go from link to link.
private struct MetalNavigationLinks: View {
    let links: [MetalNavigationLink]
    let columns: Int
    let width: CGFloat?
    /// The link the keyboard is on.
    @State private var cursor: Int?
    @FocusState private var focused: Bool
    @Environment(\.metalNavigationEntered) private var entered
    @Environment(\.metalNavigationClose) private var close
    @Environment(\.metalNavigationStep) private var step
    @Environment(\.openURL) private var openURL
    @Environment(\.layoutDirection) private var direction

    private var across: Int { max(1, min(columns, links.count)) }

    var body: some View {
        MetalNavigationColumns(columns: across, gap: CGFloat(MetalRecipes.navigationMenu.points("link.gap")),
                               most: CGFloat(MetalRecipes.popover.points("self.max-width"))) {
            ForEach(links.indices, id: \.self) { index in
                links[index].environment(\.metalNavigationLit, focused && cursor == index)
            }
        }
        .frame(width: width)
        .focusable(!links.isEmpty)
        .focusEffectDisabled()
        .focused($focused)
        .onKeyPress(phases: [.down, .repeat]) { key($0) }
        .task(id: entered) {
            guard entered, !links.isEmpty else { return }
            // Asked once the panel's window has been told to take the keyboard.
            await Task.yield()
            if cursor == nil { cursor = 0 }
            focused = true
        }
    }

    private func key(_ press: KeyPress) -> KeyPress.Result {
        guard !links.isEmpty else { return .ignored }
        let at = min(max(cursor ?? 0, 0), links.count - 1)
        let next: Int
        switch press.key {
        case .downArrow: next = at + across
        case .upArrow: next = at - across
        case .leftArrow, .rightArrow:
            let way = press.key == .rightArrow ? direction.metalRight : -direction.metalRight
            let column = at % across + way
            // Past the last column of links, to the section beside this one.
            guard (0..<across).contains(column), links.indices.contains(at + way) else { step(way); return .handled }
            next = at + way
        case .home: next = 0
        case .end: next = links.count - 1
        case .tab:
            next = press.modifiers.contains(.shift) ? at - 1 : at + 1
            // Past the last link the panel shuts, and the keyboard is back on the bar.
            guard links.indices.contains(next) else { close(); return .handled }
        case .return, .space:
            guard press.phase == .down else { return .handled }
            links[at].go(openURL, closing: close)
            return .handled
        default: return .ignored
        }
        if links.indices.contains(next) { cursor = next }
        return .handled
    }
}

/// Columns of one width: a share of the width they are given, or as wide as the longest link, which past `most` wraps.
private struct MetalNavigationColumns: Layout {
    let columns: Int
    let gap: CGFloat
    let most: CGFloat

    private func column(_ offered: CGFloat?, _ subviews: Subviews) -> CGFloat {
        if let offered, offered.isFinite {
            return max(.zero, (offered - gap * CGFloat(columns - 1)) / CGFloat(columns))
        }
        let own = subviews.map { $0.sizeThatFits(.unspecified).width }.max() ?? .zero
        return min(own, most)
    }

    private func rows(_ column: CGFloat, _ subviews: Subviews) -> [CGFloat] {
        stride(from: 0, to: subviews.count, by: columns).map { first in
            let row = subviews[first..<min(first + columns, subviews.count)]
            return row.map { $0.sizeThatFits(ProposedViewSize(width: column, height: nil)).height }.max() ?? .zero
        }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard !subviews.isEmpty else { return .zero }
        let column = self.column(proposal.width, subviews), rows = self.rows(column, subviews)
        return CGSize(width: column * CGFloat(columns) + gap * CGFloat(columns - 1),
                      height: rows.reduce(.zero, +) + gap * CGFloat(max(0, rows.count - 1)))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard !subviews.isEmpty else { return }
        let column = self.column(bounds.width, subviews), rows = self.rows(column, subviews)
        var y = bounds.minY
        for (row, height) in rows.enumerated() {
            for offset in 0..<columns {
                let index = row * columns + offset
                guard index < subviews.count else { break }
                let x = bounds.minX + (column + gap) * CGFloat(offset)
                subviews[index].place(at: CGPoint(x: x, y: y), anchor: .topLeading, proposal: ProposedViewSize(width: column, height: height))
            }
            y += height + gap
        }
    }
}

// MARK: What a panel's links are told

private struct MetalNavigationLitKey: EnvironmentKey { static let defaultValue: Bool? = nil }
private struct MetalNavigationEnteredKey: EnvironmentKey { static let defaultValue = false }
private struct MetalNavigationCloseKey: EnvironmentKey { static let defaultValue: () -> Void = {} }
private struct MetalNavigationStepKey: EnvironmentKey { static let defaultValue: (Int) -> Void = { _ in } }

private extension EnvironmentValues {
    /// Whether the arrows are on this link; nil where a link is on its own and takes the keyboard itself.
    var metalNavigationLit: Bool? {
        get { self[MetalNavigationLitKey.self] }
        set { self[MetalNavigationLitKey.self] = newValue }
    }
    /// The keyboard has come into the panel.
    var metalNavigationEntered: Bool {
        get { self[MetalNavigationEnteredKey.self] }
        set { self[MetalNavigationEnteredKey.self] = newValue }
    }
    /// Closes the panel a link is in.
    var metalNavigationClose: () -> Void {
        get { self[MetalNavigationCloseKey.self] }
        set { self[MetalNavigationCloseKey.self] = newValue }
    }
    /// Goes to the section before or after this one, from inside its panel.
    var metalNavigationStep: (Int) -> Void {
        get { self[MetalNavigationStepKey.self] }
        set { self[MetalNavigationStepKey.self] = newValue }
    }
}
