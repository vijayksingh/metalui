import SwiftUI

/* ─────────────────────────────────────────────────────────
 * MENUBAR, an app's commands under a few words across the top
 *
 *   rest      quiet words; the one under the pointer lifts (the list row's look)
 *   open      a press on a word opens the menu's plate 6 below it, in the same frame
 *   across    while a menu is open, one lifted cap glides from word to word on the chrome spring as the pointer or
 *             ← → move across; the next menu opens at once while the last one fades
 *   close     Escape, a click outside, the same word again, or a choice; the keyboard is back where it was
 * Reduce Motion: the cap moves at once.
 * The plates and the rows are the menu's; the menubar recipe adds the words.
 * ───────────────────────────────────────────────────────── */

/// One word on a menu bar and the menu it opens.
public struct MetalMenubarMenu {
    let label: String
    let heading: String?
    let disabled: Bool
    let items: [MetalMenuItem]

    /// - Parameter heading: what the menu acts on, engraved over its rows.
    public init(_ label: String, heading: String? = nil, disabled: Bool = false, items: [MetalMenuItem]) {
        self.label = label
        self.heading = heading
        self.disabled = disabled
        self.items = items
    }
}

/// An app's commands under a few words: File, Edit, View.
///
///     MetalMenubar("App", menus: [
///         MetalMenubarMenu("File", items: [
///             MetalMenuItem("New canvas", icon: .board, shortcut: "⌘N", action: newCanvas),
///             .separator,
///             MetalMenuItem("Export…", icon: .download, shortcut: "⇧⌘E", action: export),
///         ]),
///         MetalMenubarMenu("Edit", items: [MetalMenuItem("Undo", icon: .undo, shortcut: "⌘Z", action: undo)]),
///     ])
///
/// A Mac app's own commands belong in the system's menu bar (`.commands`). This one is for commands that act on something
/// inside a window. With `content` it only lays out the controls it is given, as a strip that scrolls when it is tight.
public struct MetalMenubar<Content: View>: View {
    private let content: Content
    /// The content is the whole bar, not things to put in one.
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

extension MetalMenubar where Content == MetalMenubarKeys {
    /// - Parameter label: names the bar for assistive technology.
    public init(_ label: String = "Menu bar", menus: [MetalMenubarMenu]) {
        self.init(whole: MetalMenubarKeys(label: label, menus: menus))
    }
}

/// The strip of a menu bar or a navigation menu whose words are the host's own views.
struct MetalBarStrip<Content: View>: View {
    private let content: Content

    init(@ViewBuilder content: () -> Content) { self.content = content() }

    var body: some View {
        let recipe = MetalRecipes.menubar
        let pad = CGFloat(recipe.points("self.pad"))
        MetalStripRow(spacing: CGFloat(recipe.points("self.gap")), inset: pad * 2) { content }
            .padding(pad)
            .metalScrollsWhenTight(in: Rectangle(), words: true)
            .accessibilityElement(children: .contain)
    }
}

/// The words of a `MetalMenubar` and their menus. You don't make one yourself: `MetalMenubar(_:menus:)` does.
public struct MetalMenubarKeys: View {
    private let label: String
    private let menus: [MetalMenubarMenu]
    /// The word whose menu is open.
    @State private var open: String?
    /// The word the keyboard is on.
    @State private var current: String?
    /// The word under the pointer.
    @State private var over: String?
    @FocusState private var focused: Bool
    @MetalMotionPreference private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway
    @Environment(\.layoutDirection) private var direction

    init(label: String, menus: [MetalMenubarMenu]) {
        self.label = label
        self.menus = menus
    }

    private typealias Word = MetalKeyed<MetalMenubarMenu>
    /// Two menus with one name are still two.
    private var words: [Word] { menus.metalKeyed { $0.label } }
    private var able: [String] { words.filter { !$0.element.disabled }.map(\.id) }
    /// Where the keyboard is, or comes in.
    private var stop: String? {
        let able = self.able
        return able.first { $0 == current } ?? able.first
    }

    public var body: some View {
        let recipe = MetalRecipes.menubar
        let pad = CGFloat(recipe.points("self.pad"))
        MetalStripRow(spacing: CGFloat(recipe.points("self.gap")), inset: pad * 2) {
            ForEach(words) { word in key(word) }
        }
        .backgroundPreferenceValue(MetalWordFrames.self) { frames in cap(frames) }
        .padding(pad)
        .metalScrollsWhenTight(in: Rectangle(), showing: open ?? stop ?? "", words: true)
        .metalKeyboardStop(!able.isEmpty) { if let stop { show(stop) } }
        .focused($focused)
        .focusEffectDisabled()
        .onKeyPress(phases: [.down, .repeat]) { walk($0) }
        .onChange(of: isEnabled) { _, now in if !now { show(nil) } }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    // MARK: Opening

    private func show(_ next: String?) {
        guard open != next else { return }
        if let next { current = next }
        open = next
    }

    private func presented(_ id: String) -> Binding<Bool> {
        // A menu that closes as the next one opens has nothing to say about the next one.
        Binding(get: { open == id && isEnabled }, set: { now in if !now, open == id { show(nil) } })
    }

    private func pointer(_ here: Bool, _ word: Word) {
        guard here else {
            if over == word.id { over = nil }
            return
        }
        guard over != word.id else { return }
        over = word.id
        if open != nil, !word.element.disabled, isEnabled { show(word.id) }
    }

    /// The word so many steps along, round the ends.
    private func along(_ step: Int, from id: String?) -> String? {
        let able = self.able
        guard !able.isEmpty else { return nil }
        guard let id, let at = able.firstIndex(of: id) else { return able.first }
        return able[(at + step + able.count) % able.count]
    }

    /// The keys while the keyboard is on the bar. Once a menu is open it has them.
    private func walk(_ press: KeyPress) -> KeyPress.Result {
        switch press.key {
        case .leftArrow: current = along(-direction.metalRight, from: stop)
        case .rightArrow: current = along(direction.metalRight, from: stop)
        case .home: current = able.first
        case .end: current = able.last
        case .downArrow: if let stop { show(stop) }
        default: return .ignored
        }
        return .handled
    }

    // MARK: A word

    /// The cap under the open word. It is one view, so it travels from word to word; the first time it is simply there.
    private func cap(_ frames: [String: Anchor<CGRect>]) -> some View {
        GeometryReader { geometry in
            if let open, let anchor = frames[open] {
                let at = geometry[anchor]
                MetalBarCap(radius: CGFloat(MetalRecipes.menubar.points("key.radius")))
                    .frame(width: at.width, height: at.height)
                    .offset(x: at.minX, y: at.minY)
                    .animation(reduceMotion ? nil : MetalSprings.chrome.animation, value: open)
            }
        }
        .metalFromLeft()
        .allowsHitTesting(false)
    }

    private func key(_ word: Word) -> some View {
        let menu = word.element
        let recipe = MetalRecipes.menubar
        let radius = CGFloat(recipe.points("key.radius"))
        let isOpen = open == word.id
        // While a menu is open the gliding cap is the only one.
        let lifts = over == word.id && open == nil && !menu.disabled && isEnabled
        return Button {} label: {
            Text(menu.label)
                .metalType(MetalType.ui)
                .foregroundStyle(colorway.tokens.ink.color)
                .lineLimit(1)
                .padding(.horizontal, recipe.points("key.pad-x"))
                .frame(height: recipe.points("key.height"))
                .contentShape(Rectangle())
        }
        // It opens as the word goes down, as the system's menu bar does.
        .buttonStyle(MetalMenubarPress { show(open == word.id ? nil : word.id) })
        .focusable(false)
        .disabled(menu.disabled)
        .background { if lifts { MetalBarCap(radius: radius) } }
        .metalFocusRing(focused && isEnabled && open == nil && stop == word.id, radius: Double(radius))
        .opacity(menu.disabled || !isEnabled ? MetalRecipes.button.scalar("self.disabled") : Double.one)
        .anchorPreference(key: MetalWordFrames.self, value: .bounds) { [word.id: $0] }
        .metalPointerMoves { at in pointer(at != nil, word) }
        .metalFloat(isPresented: presented(word.id), gap: CGFloat(MetalMenuMetrics.offset)) { menuPanel(word) }
        .accessibilityValue(isOpen ? "Expanded" : "Collapsed")
        .accessibilityAction { show(isOpen ? nil : word.id) }
    }

    private func menuPanel(_ word: Word) -> some View {
        let radius = CGFloat(MetalRecipes.menu.points("self.radius"))
        return MetalMenuPanel(heading: word.element.heading, items: word.element.items, plated: false) {
            if open == word.id { show(nil) }
        }
        // More rows than the screen has room for scroll.
        .metalScrollsWhenTall(atMost: .infinity)
        .clipShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
        .metalFloatPlate(radius: radius)
        .onKeyPress(keys: [.leftArrow, .rightArrow], phases: [.down, .repeat]) { press in
            let right = direction.metalRight
            show(along(press.key == .rightArrow ? right : -right, from: word.id))
            return .handled
        }
    }
}

/// The list row's lifted look under a word of a bar.
struct MetalBarCap: View {
    let radius: CGFloat
    var body: some View {
        Color.clear.metalObjectRecipe(MetalRecipes.row, part: "list", state: "hover", in: RoundedRectangle(cornerRadius: radius, style: .continuous))
    }
}

/// Answers as the button goes down. Its look doesn't change: the word's cap and the menu say it was pressed.
private struct MetalMenubarPress: ButtonStyle {
    let press: () -> Void

    func makeBody(configuration: Configuration) -> some View {
        configuration.label.onChange(of: configuration.isPressed) { _, down in if down { press() } }
    }
}
