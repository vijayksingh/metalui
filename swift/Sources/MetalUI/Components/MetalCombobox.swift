import SwiftUI

/* ─────────────────────────────────────────────────────────
 * COMBOBOX, type to find one of many
 *
 *   rest      a field well with a hint
 *   type      the menu's plate opens under the well; rows filter at once, never behind the fingers, while the
 *             plate takes the new height on the settle spring
 *   move      ↑ ↓, Home and End, or the pointer: one highlight glides from row to row on the chrome spring
 *   choose    ↩ or a click fills the field, and the plate is gone in 100 ms
 *   clear     a cross fades in once a value is chosen; it takes the choice away
 *   nothing   one quiet row: "No matches"
 * The field keeps the keyboard the whole time. Reduce Motion: the height and the highlight are simply where they belong.
 * The well is the form field's, the plate and the rows are the menu's; the combobox recipe adds the width, the rows
 * shown and the cross.
 * ───────────────────────────────────────────────────────── */

/// The form field's two heights.
public enum MetalComboboxSize: String, Sendable { case regular, compact }

/// Type to find one of many: a city, a person, a typeface.
///
///     MetalCombobox("Choose a city", items: cities, selection: $city)
///
/// What is typed only filters. The value changes when a row is chosen, or when the field is emptied; anything else typed
/// gives way to the chosen value when the list closes. A word that is in the list twice is one choice.
public struct MetalCombobox: View {
    private let prompt: String
    private let label: String
    private let items: [String]
    @Binding private var selection: String?
    private let size: MetalComboboxSize
    private let invalid: Bool
    private let emptyText: String
    private let startsOpen: Bool
    private let takesFocus: Bool
    private let face: ((String) -> AnyView)?

    /// The words in the line.
    @State private var query: String
    /// Whether they were typed since the list opened. Until then every row shows, not only the chosen one.
    @State private var typed = false
    @State private var open = false
    /// The row under the pointer or the arrows.
    @State private var lit: String?
    /// The row a key went to last, for the list to bring into view.
    @State private var reached: MetalComboboxReach?
    @State private var overClear = false
    @FocusState private var focused: Bool
    @MetalMotionPreference private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway
    @Environment(\.metalFieldInvalid) private var fieldInvalid
    @Environment(\.metalFieldWords) private var fieldWords
    @Environment(\.metalFieldAsked) private var asked

    /// - Parameters:
    ///   - label: names the field for assistive technology, where no visible label does. The prompt when left out.
    ///   - invalid: the value will not be accepted.
    ///   - emptyText: said in the one quiet row when nothing matches.
    ///   - startsOpen: the list is open as the field appears, for a completion that is already under way.
    ///   - takesFocus: the field takes the keyboard as it appears.
    public init(_ prompt: String, items: [String], selection: Binding<String?>, label: String? = nil,
                size: MetalComboboxSize = .regular, invalid: Bool = false, emptyText: String = "No matches",
                startsOpen: Bool = false, takesFocus: Bool = false) {
        self.init(prompt: prompt, items: items, selection: selection, label: label, size: size, invalid: invalid,
                  emptyText: emptyText, startsOpen: startsOpen, takesFocus: takesFocus, drawing: nil)
    }

    /// The same, each row drawn by the host. The word stays the value, and what a screen reader says.
    public init<Face: View>(_ prompt: String, items: [String], selection: Binding<String?>, label: String? = nil,
                            size: MetalComboboxSize = .regular, invalid: Bool = false, emptyText: String = "No matches",
                            startsOpen: Bool = false, takesFocus: Bool = false, @ViewBuilder face: @escaping (String) -> Face) {
        self.init(prompt: prompt, items: items, selection: selection, label: label, size: size, invalid: invalid,
                  emptyText: emptyText, startsOpen: startsOpen, takesFocus: takesFocus, drawing: { word in AnyView(face(word)) })
    }

    private init(prompt: String, items: [String], selection: Binding<String?>, label: String?, size: MetalComboboxSize,
                 invalid: Bool, emptyText: String, startsOpen: Bool, takesFocus: Bool, drawing: ((String) -> AnyView)?) {
        self.prompt = prompt
        self.label = label?.metalWords ?? prompt
        self.items = items
        self._selection = selection
        self.size = size
        self.invalid = invalid
        self.emptyText = emptyText
        self.startsOpen = startsOpen
        self.takesFocus = takesFocus
        self.face = drawing
        _query = State(initialValue: selection.wrappedValue ?? "")
    }

    private func points(_ key: String) -> CGFloat { CGFloat(MetalRecipes.field.points("\(size.rawValue).\(key)")) }

    public var body: some View {
        let rows = matches
        let radius = points("radius")
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        well(radius)
            .overlay {
                if invalid || fieldInvalid { shape.strokeBorder(colorway.tokens.invalid.color, lineWidth: MetalRing.invalidWidth) }
            }
            .overlay {
                if focused && isEnabled {
                    RoundedRectangle(cornerRadius: radius + MetalRing.focusWidth, style: .continuous)
                        .strokeBorder(MetalShared.focus.color, lineWidth: MetalRing.focusWidth)
                        .padding(-MetalRing.focusWidth)
                }
            }
            .opacity(isEnabled ? Double.one : MetalRecipes.field.scalar("state.disabled"))
            .metalFloat(isPresented: listed(rows), gap: CGFloat(MetalMenuMetrics.offset), takesKeyboard: false) { list(rows) }
            .onChange(of: selection) { _, now in
                // Emptied by hand it is already empty, and a space typed since then stays.
                if !(typed && now == nil) { query = now ?? "" }
            }
            .onChange(of: focused) { _, now in
                // Tab only arrives, and so does a window that gives its first field the keyboard: a press, an arrow or a
                // letter opens the list.
                if !now { close() } else if touches { show(from: nil) }
            }
            .onChange(of: isEnabled) { _, now in if !now { close() } }
            .onChange(of: asked) { _, _ in if isEnabled { focused = true } }
            .task {
                // Asked once the field is in its window: before that there is nothing to give the keyboard to.
                if takesFocus { focused = true }
                if startsOpen { show(from: nil) }
            }
    }

    /// On iOS a field has the keyboard because a finger touched it.
    private var touches: Bool {
        #if os(iOS)
        return true
        #else
        return false
        #endif
    }

    // MARK: The field

    private func well(_ radius: CGFloat) -> some View {
        MetalWell(.field, radius: radius) {
            HStack(spacing: points("gap")) {
                line
                if selection != nil { clear.transition(appearing) }
            }
            .padding(.leading, points("pad-left"))
            .padding(.trailing, points("pad-right"))
            .frame(height: points("height"))
            .frame(minWidth: MetalRecipes.combobox.points("self.min-width"), maxWidth: .infinity, alignment: .leading)
            .contentShape(Rectangle())
            .onTapGesture { press() }
        }
    }

    private var line: some View {
        let finish = MetalRecipeColorway(colorway)
        let ink = MetalRecipes.field.color("field.ink", colorway: finish) ?? colorway.tokens.ink
        let hint = MetalRecipes.field.color("field.hint", colorway: finish) ?? colorway.tokens.ink3
        return TextField("", text: Binding(get: { query }, set: { wrote($0) }), prompt: Text(prompt).foregroundColor(hint.color))
            .textFieldStyle(.plain)
            .metalType(MetalType.ui)
            .foregroundStyle(ink.color)
            .tint(MetalShared.focus.color)
            .autocorrectionDisabled()
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .focused($focused)
            .onSubmit { if open, let lit { take(lit) } }
            .onKeyPress(keys: [.upArrow, .downArrow, .return, .escape], phases: [.down, .repeat]) { key($0) }
            #if os(macOS)
            // While the field types, Escape can arrive as a command from its editor instead of a key.
            .onExitCommand(perform: leaving)
            #endif
            .metalPressed { show(from: nil) }
            .accessibilityLabel(label)
            .accessibilityHint(metalFieldHint(fieldWords, invalid: invalid || fieldInvalid, also: open ? "" : "Down Arrow lists the choices"))
    }

    private var clear: some View {
        let recipe = MetalRecipes.combobox
        let side = CGFloat(recipe.points("clear.size"))
        return Button { empty(); focused = true } label: {
            MetalIcon(.close, size: CGFloat(recipe.points("clear.glyph")))
                .foregroundStyle((overClear ? colorway.tokens.ink : colorway.tokens.ink3).color)
                .frame(width: side, height: side)
                .contentShape(Circle())
        }
        .buttonStyle(.plain)
        // Escape empties the field, so Tab goes past the cross.
        .focusable(false)
        .onHover { overClear = $0 }
        .onDisappear { overClear = false }
        .accessibilityLabel("Clear")
    }

    private var appearing: AnyTransition {
        .asymmetric(insertion: .opacity.animation(MetalMotion.resolve(.settle, reduceMotion: reduceMotion).animation),
                    removal: .opacity.animation(.easeOut(duration: MetalMotionTokens.vanish)))
    }

    // MARK: The list

    /// Every choice once, and none that has no words to show.
    private var choices: [String] { items.metalFirsts { $0 }.filter { $0.metalWords != nil } }

    private var matches: [String] {
        let text = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard typed, !text.isEmpty else { return choices }
        return choices.filter { $0.range(of: text, options: [.caseInsensitive, .diacriticInsensitive], locale: .current) != nil }
    }

    private func listed(_ rows: [String]) -> Binding<Bool> {
        Binding(get: { open && isEnabled && !(rows.isEmpty && emptyText.metalWords == nil) }, set: { now in if !now { close() } })
    }

    private func list(_ rows: [String]) -> some View {
        MetalComboboxList(rows: rows, lit: lit, chosen: selection, reached: reached, emptyText: emptyText, label: label, face: face,
                          point: { row in reached = nil; lit = row }, take: take)
    }

    private func press() {
        guard isEnabled else { return }
        focused = true
        show(from: nil)
    }

    /// - Parameter step: the arrow that opened it: down starts at the first row, up at the last. The chosen row comes first.
    private func show(from step: Int?) {
        guard isEnabled, !open else { return }
        typed = false
        open = true
        let rows = choices
        if let selection, rows.contains(selection) { lit = selection }
        else if let step { lit = step > 0 ? rows.first : rows.last }
        else { lit = nil }
    }

    private func close() {
        open = false
        typed = false
        lit = nil
        reached = nil
        // Words that were typed and not chosen give way to the value.
        query = selection ?? ""
    }

    private func take(_ row: String) {
        query = row
        selection = row
        // The host may have refused it: the field shows what the value is now.
        close()
    }

    private func empty() {
        selection = nil
        close()
    }

    private func wrote(_ now: String) {
        guard now != query else { return }
        query = now
        typed = true
        lit = nil
        reached = nil
        if now.isEmpty { selection = nil }
        if now.metalWords != nil { open = true }
    }

    // MARK: The keyboard

    private func key(_ press: KeyPress) -> KeyPress.Result {
        // Composing an accent, the keys belong to the input method. With a modifier they move in the line.
        guard isEnabled, !metalIsComposing, press.modifiers.isDisjoint(with: [.command, .control, .option, .shift]) else { return .ignored }
        switch press.key {
        case .downArrow: move(1)
        case .upArrow: move(-1)
        case .return:
            guard open else { return .ignored }
            // With no row lit Return is the form's.
            guard let lit else { close(); return .ignored }
            take(lit)
        case .escape: return leave() ? .handled : .ignored
        default: return .ignored
        }
        return .handled
    }

    private func move(_ step: Int) {
        guard open else { show(from: step); return }
        let rows = matches
        guard !rows.isEmpty else { return }
        guard let lit, let at = rows.firstIndex(of: lit) else { reach(step > 0 ? rows.first : rows.last); return }
        // Past either end no row is lit, and the next press comes in at the other.
        reach(rows.indices.contains(at + step) ? rows[at + step] : nil)
    }

    private func reach(_ row: String?) {
        lit = row
        guard let row else { reached = nil; return }
        reached = MetalComboboxReach(row: row, turn: (reached?.turn ?? 0) &+ 1)
        // The keyboard stays in the field, so a screen reader has to be told which row is lit.
        AccessibilityNotification.Announcement(row).post()
    }

    /// Escape closes the list. In a closed field it takes the choice away.
    @discardableResult private func leave() -> Bool {
        guard !metalIsComposing else { return false }
        if open { close(); return true }
        guard selection != nil || !query.isEmpty else { return false }
        empty()
        return true
    }

    /// Nothing when there is nothing to leave, so Escape goes on to close a dialog.
    private var leaving: (() -> Void)? {
        guard open || selection != nil || !query.isEmpty else { return nil }
        return { leave() }
    }
}

/// A row a key went to. The same row twice is two visits: the list may have been scrolled away from it in between.
private struct MetalComboboxReach: Equatable {
    let row: String
    let turn: Int
}

private struct MetalComboboxList: View {
    let rows: [String]
    let lit: String?
    let chosen: String?
    let reached: MetalComboboxReach?
    let emptyText: String
    let label: String
    let face: ((String) -> AnyView)?
    let point: (String?) -> Void
    let take: (String) -> Void
    @Environment(\.metalFloatWidth) private var field
    @Environment(\.metalColorway) private var colorway
    @MetalMotionPreference private var reduceMotion

    private var menu: MetalObjectRecipe { MetalRecipes.menu }
    private var rowHeight: CGFloat { CGFloat(menu.points("row.height")) }
    /// How many rows show before the list scrolls.
    private var most: Int { max(1, Int(whole: MetalRecipes.combobox.points("self.max-rows"))) }

    var body: some View {
        let width = max(field ?? .zero, CGFloat(menu.points("self.min-width")))
        MetalFloatFit(radius: CGFloat(menu.points("self.radius"))) {
            Group { if rows.isEmpty { nothing } else { scroller } }
                .padding(menu.points("self.pad"))
                .frame(width: width, alignment: .leading)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    private var nothing: some View {
        Text(emptyText)
            .metalLines(MetalType.ui)
            .foregroundStyle(colorway.tokens.ink3.color)
            .lineLimit(1)
            .padding(.horizontal, menu.points("row.pad"))
            .padding(.vertical, menu.points("heading.pad-bottom"))
            .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var scroller: some View {
        ScrollViewReader { reader in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: .zero) {
                    ForEach(rows, id: \.self) { word in row(word) }
                }
                // Inside what scrolls, so the highlight goes along.
                .background(alignment: .topLeading) { highlight }
                .metalPointerMoves { at in rest(at) }
            }
            .scrollDisabled(rows.count <= most)
            .frame(height: rowHeight * CGFloat(min(rows.count, most)))
            .onAppear { if let lit { reader.scrollTo(lit, anchor: .center) } }
            // Only the keys bring a row into view. If the pointer did, the list would pull against the wheel.
            .onChange(of: reached) { _, now in if let now { reader.scrollTo(now.row) } }
            .onChange(of: rows) { _, now in if let first = now.first { reader.scrollTo(first, anchor: .top) } }
        }
    }

    /// Rows are all one height, so the place of the lit one is its number.
    private var highlight: some View {
        Group {
            if let lit, let at = rows.firstIndex(of: lit) {
                MetalListGlide()
                    .frame(height: rowHeight)
                    .offset(y: rowHeight * CGFloat(at))
                    .transition(.identity)
            }
        }
        .animation(reduceMotion ? nil : MetalSprings.chrome.animation, value: lit)
    }

    private func rest(_ at: CGPoint?) {
        guard let at, rowHeight > .zero else { point(nil); return }
        let index = Int(whole: Double((at.y / rowHeight).rounded(.down)), fallback: -1)
        guard rows.indices.contains(index) else { return }
        if rows[index] != lit { point(rows[index]) }
    }

    private func row(_ word: String) -> some View {
        words(word)
            .padding(.horizontal, menu.points("row.pad"))
            .frame(maxWidth: .infinity, alignment: .leading)
            .frame(height: rowHeight)
            .contentShape(Rectangle())
            .onTapGesture { take(word) }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(word)
            .accessibilityAddTraits(word == chosen ? [.isButton, .isSelected] : .isButton)
            .accessibilityAction { take(word) }
    }

    @ViewBuilder private func words(_ word: String) -> some View {
        if let face {
            face(word).lineLimit(1)
        } else {
            Text(word)
                .font(menu.font("row.font"))
                .tracking(menu.tracking("row.tracking", size: menu.fontSize("row.font")))
                .foregroundStyle(colorway.tokens.ink.color)
                .lineLimit(1)
        }
    }
}
