import SwiftUI

public enum MetalTagFieldSize: String, Sendable { case regular, compact }

/// Several short values in one field: tags on a note, people to invite, words to filter by.
///
/// ↩ takes the highlighted suggestion and a comma takes exactly what was typed; the word stays where it
/// was typed and a key seats under it. ⌫ at the start of the line picks up the last tag, and ⌫ again
/// removes it. Leaving the field adds the word in progress. Tags are compared without case.
/// The suggestions open over what follows the field, so give the field room below or a higher `zIndex`.
public struct MetalTagField: View {
    private let label: String
    @Binding private var tags: [String]
    private let suggestions: [String]?
    private let creatable: Bool
    private let normalize: ((String) -> String?)?
    private let max: Int?
    private let prompt: String
    private let size: MetalTagFieldSize
    private let invalid: Bool

    @State private var query = ""
    /// The tag ⌫ or ← has picked up.
    @State private var picked: String?
    @State private var open = false
    @State private var highlight = 0
    /// Tags that were here before: only a tag added since then drops in.
    @State private var settled: Set<String>
    @State private var refusals: [String: Int] = [:]
    @State private var wordRefusals = 0
    /// Text this field put in the line itself: it isn't typing, so it opens no menu.
    @State private var placed: String?
    @State private var spoken: String?
    @FocusState private var focused: Bool
    @MetalMotionPreference private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @Namespace private var glide

    /// - Parameters:
    ///   - suggestions: offered in a menu as you type; nil takes free text and opens no menu.
    ///   - creatable: whether a word outside the suggestions may be added.
    ///   - normalize: tidy a new word before it is added, or return nil to refuse it.
    public init(_ label: String, tags: Binding<[String]>, suggestions: [String]? = nil, creatable: Bool = true,
                max: Int? = nil, prompt: String = "", size: MetalTagFieldSize = .regular, invalid: Bool = false,
                normalize: ((String) -> String?)? = nil) {
        self.label = label
        self._tags = tags
        self.suggestions = suggestions
        self.creatable = creatable
        self.normalize = normalize
        self.max = max
        self.prompt = prompt
        self.size = size
        self.invalid = invalid
        _settled = State(initialValue: Set(tags.wrappedValue))
    }

    private var recipe: MetalObjectRecipe { MetalRecipes.tagField }
    private func points(_ key: String) -> CGFloat { recipe.points("\(size.rawValue).\(key)") }

    public var body: some View {
        let radius = MetalRecipes.field.points("\(size.rawValue).radius")
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        MetalWell(.field, radius: radius) {
            MetalTagRows(spacing: recipe.points("self.gap"), inputMinimum: recipe.points("self.input-min")) {
                ForEach(tags.metalKeyed { $0 }) { entry in
                    let tag = entry.element
                    MetalTagKey(tag: tag, size: size, arrives: !settled.contains(tag), picked: picked == tag,
                                refusals: refusals[tag, default: 0]) { remove(tag) }
                        .transition(leaving)
                }
                input
            }
            .padding(points("pad"))
            .frame(maxWidth: .infinity, minHeight: points("min-height"), alignment: .topLeading)
            .fixedSize(horizontal: false, vertical: true)
            .contentShape(Rectangle())
            .onTapGesture { if isEnabled { focused = true } }
        }
        .overlay {
            if invalid { shape.strokeBorder(colorway.tokens.invalid.color, lineWidth: MetalRing.invalidWidth) }
        }
        .overlay {
            if focused {
                RoundedRectangle(cornerRadius: radius + MetalRing.focusWidth, style: .continuous)
                    .strokeBorder(MetalShared.focus.color, lineWidth: MetalRing.focusWidth)
                    .padding(-MetalRing.focusWidth)
            }
        }
        .overlay(alignment: .topLeading) { menu }
        .zIndex(menuShown ? Double.one : Double.zero)
        .opacity(isEnabled ? Double.one : MetalRecipes.field.scalar("state.disabled"))
        // With motion off the keys are simply where they belong; one that arrives or leaves still fades.
        .animation(reduceMotion ? nil : MetalMotion.resolve(.settle, reduceMotion: false).animation, value: tags)
        .onChange(of: tags) { _, _ in
            // Said once the host has taken the change, not when it was asked for.
            if let spoken { AccessibilityNotification.Announcement(spoken).post() }
            spoken = nil
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    /// A tag that leaves lifts out one grid step on the release spring.
    private var leaving: AnyTransition {
        let release = MetalMotion.resolve(.release, reduceMotion: reduceMotion).animation
        let out = reduceMotion ? AnyTransition.opacity : .opacity.combined(with: .offset(y: -MetalSpace.s4))
        return .asymmetric(insertion: .identity, removal: out.animation(release))
    }

    // MARK: The input

    private var input: some View {
        // No title: without a prompt a field shows its title in the prompt's place, beside the tags.
        TextField("", text: $query, prompt: tags.isEmpty && !prompt.isEmpty ? Text(prompt) : nil)
            .textFieldStyle(.plain)
            .metalType(MetalType.ui)
            .foregroundStyle(colorway.tokens.ink.color)
            .tint(MetalShared.focus.color)
            .autocorrectionDisabled()
            #if os(iOS)
            .textInputAutocapitalization(.never)
            #endif
            .padding(.leading, points("tag-pad"))
            .frame(height: points("tag-height"))
            .modifier(MetalTagRattle(trigger: wordRefusals))
            .focused($focused)
            .onSubmit(submit)
            .onChange(of: query) { _, now in typed(now) }
            .onChange(of: focused) { _, now in if !now { leave() } }
            .onKeyPress(.delete) { backspace() }
            .onKeyPress(.leftArrow) { step(-1) }
            .onKeyPress(.rightArrow) { step(1) }
            .onKeyPress(.upArrow) { move(-1) }
            .onKeyPress(.downArrow) { move(1) }
            .onKeyPress(.escape) { escape() }
            .accessibilityLabel(label)
            .accessibilityHint(tags.isEmpty ? "" : "Left Arrow reaches the tags")
    }

    /// A comma in any script, a tab or a line break ends a word.
    private static let separators: Set<Character> = [",", "，", "、", "،", "\n", "\t"]

    private func put(_ text: String) {
        placed = text
        query = text
    }

    private func typed(_ now: String) {
        let own = placed == now
        placed = nil
        if own { return }
        if !now.isEmpty { picked = nil }
        guard now.contains(where: Self.separators.contains) else {
            highlight = 0
            open = suggestions != nil && !now.isEmpty
            return
        }
        var words = now.split(omittingEmptySubsequences: false, whereSeparator: Self.separators.contains).map(String.init)
        let rest = words.removeLast()
        let kept = add(words)
        put((kept + [rest.trimmingCharacters(in: .whitespaces)]).filter { !$0.isEmpty }.joined(separator: " "))
        open = false
    }

    private func submit() {
        if menuShown, rows.indices.contains(highlight) { take(rows[highlight]) }
        else if !query.isEmpty { put(add([query]).joined(separator: " ")) }
        open = false
        focused = true
    }

    private func leave() {
        picked = nil
        open = false
        if creatable, !query.isEmpty { put(add([query]).joined(separator: " ")) }
    }

    private func escape() -> KeyPress.Result {
        guard !metalIsComposing else { return .ignored }
        if menuShown { open = false; return .handled }
        guard !query.isEmpty else { return .ignored }
        put("")
        return .handled
    }

    /// The tags as the arrows step through them, from the end: a repeated one counts where it is last.
    private var steps: [String] { Array(tags.reversed().metalFirsts { $0 }.reversed()) }

    /// The first press picks up the last tag; the second takes it away.
    private func backspace() -> KeyPress.Result {
        guard query.isEmpty, !metalIsComposing, let last = tags.last else { return .ignored }
        guard let current = picked, let at = steps.firstIndex(of: current) else { picked = last; return .handled }
        remove(current)
        let left = steps
        picked = left.isEmpty ? nil : left[min(at, left.count - 1)]
        return .handled
    }

    private func step(_ by: Int) -> KeyPress.Result {
        guard query.isEmpty, !metalIsComposing, !tags.isEmpty else { return .ignored }
        let all = steps
        guard let current = picked, let at = all.firstIndex(of: current) else {
            guard by < 0 else { return .ignored }
            picked = all.last
            return .handled
        }
        // Past the last tag is the line itself; before the first there is nothing, so it stays.
        picked = at + by < 0 ? current : all.indices.contains(at + by) ? all[at + by] : nil
        return .handled
    }

    // MARK: Adding and taking away

    private func same(_ a: String, _ b: String) -> Bool { a.localizedCaseInsensitiveCompare(b) == .orderedSame }

    private func clean(_ text: String) -> String? {
        let word = text.split(whereSeparator: \.isWhitespace).joined(separator: " ")
        guard !word.isEmpty else { return nil }
        guard let normalize else { return word }
        return normalize(word)
    }

    /// Adds words in order and returns the ones it would not take, for the person to edit.
    private func add(_ words: [String]) -> [String] {
        var kept: [String] = [], added: [String] = [], next = tags
        var note: String?
        for word in words where !word.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            let made = clean(word)
            let known = suggestions?.first { same($0, made ?? word.trimmingCharacters(in: .whitespaces)) }
            guard let tag = known ?? (creatable ? made : nil) else {
                kept.append(word)
                refuse(nil)
                continue
            }
            if let twin = next.first(where: { same($0, tag) }) {
                refuse(twin)
                note = "\(twin) is already added"
                continue
            }
            if let max, next.count >= max {
                refuse(next.last)
                note = "No more than \(max)"
                kept.append(word)
                continue
            }
            next.append(tag)
            added.append(tag)
        }
        if !added.isEmpty {
            spoken = "Added \(added.joined(separator: ", "))"
            tags = next
        } else if let note { AccessibilityNotification.Announcement(note).post() }
        return kept
    }

    private func remove(_ tag: String) {
        settled.remove(tag)
        spoken = "Removed \(tag)"
        tags.removeAll { $0 == tag }
    }

    /// The tag that refused rattles, or the word itself.
    private func refuse(_ tag: String?) {
        MetalHaptic.refusal.perform()
        guard MetalMotion.resolve(.refusal, reduceMotion: reduceMotion).allowsTravel else { return }
        if let tag { refusals[tag, default: 0] += 1 } else { wordRefusals += 1 }
    }

    // MARK: The menu

    private struct Row: Identifiable {
        let word: String
        let isNew: Bool
        var id: String { (isNew ? "new:" : "") + word }
    }

    /// An exact match first, then the words that begin with what was typed, then the ones that hold it.
    private var rows: [Row] {
        guard let suggestions else { return [] }
        let text = clean(query) ?? query.trimmingCharacters(in: .whitespaces)
        let free = suggestions.filter { word in !tags.contains { same($0, word) } }
        let matches = free.filter { text.isEmpty || $0.localizedCaseInsensitiveContains(text) }
        let exact = matches.filter { same($0, text) }
        let others = matches.filter { !same($0, text) }
        let begins = others.filter { $0.range(of: text, options: [.caseInsensitive, .diacriticInsensitive, .anchored]) != nil }
        let holds = others.filter { word in !begins.contains(word) }
        var result = (exact + begins + holds).metalKeyed { $0 }.filter { $0.id == $0.element }.map { Row(word: $0.element, isNew: false) }
        if creatable, exact.isEmpty, let made = clean(query), !tags.contains(where: { same($0, made) }) {
            result.append(Row(word: made, isNew: true))
        }
        return Array(result.prefix(Int(whole: MetalRecipes.combobox.points("self.max-rows"))))
    }

    private var menuShown: Bool { open && focused && isEnabled && suggestions != nil && (!rows.isEmpty || !query.isEmpty) }

    private func take(_ row: Row) {
        // A word the field has no room for stays in the line.
        put(add([row.word]).joined(separator: " "))
        open = false
    }

    private func move(_ by: Int) -> KeyPress.Result {
        guard suggestions != nil, !metalIsComposing else { return .ignored }
        guard menuShown else { open = true; highlight = 0; return .handled }
        highlight = Swift.min(Swift.max(highlight + by, 0), Swift.max(rows.count - 1, 0))
        return .handled
    }

    private var menu: some View {
        GeometryReader { field in
            if menuShown {
                plate(width: field.size.width)
                    .offset(y: field.size.height + MetalMenuMetrics.offset)
                    .transition(.opacity)
            }
        }
        .metalAnimation(menuShown ? .settle : .release, value: menuShown)
    }

    private func plate(width: CGFloat) -> some View {
        let menu = MetalRecipes.menu
        let shape = RoundedRectangle(cornerRadius: menu.points("self.radius"), style: .continuous)
        return VStack(alignment: .leading, spacing: .zero) {
            if rows.isEmpty {
                let twin = clean(query).flatMap { made in tags.first { same($0, made) } }
                line(twin.map { "\($0) is already added" } ?? "No matches", ink: colorway.tokens.ink3)
            }
            ForEach(Array(rows.enumerated()), id: \.element.id) { index, row in
                line(row.isNew ? "Add “\(row.word)”" : row.word, ink: colorway.tokens.ink)
                    .background {
                        if index == highlight { MetalListGlide().matchedGeometryEffect(id: "highlight", in: glide) }
                    }
                    .contentShape(Rectangle())
                    .onHover { if $0 { highlight = index } }
                    .onTapGesture { take(row); focused = true }
                    .accessibilityAddTraits(index == highlight ? [.isButton, .isSelected] : .isButton)
            }
        }
        .padding(menu.points("self.pad"))
        .frame(width: width, alignment: .leading)
        .animation(reduceMotion ? nil : MetalMotion.resolve(.settle, reduceMotion: false).animation, value: highlight)
        .modifier(MetalMenuPlate(plated: true, shape: shape, recipe: menu, opaque: colorway.tokens.frostOpaque,
                                 reduceTransparency: reduceTransparency, dark: colorway == .graphite))
    }

    private func line(_ text: String, ink: MetalRGBA) -> some View {
        let menu = MetalRecipes.menu
        return Text(text)
            .font(menu.font("row.font"))
            .tracking(menu.tracking("row.tracking", size: menu.fontSize("row.font")))
            .foregroundStyle(ink.color)
            .lineLimit(1)
            .padding(.horizontal, menu.points("row.pad"))
            .frame(maxWidth: .infinity, alignment: .leading)
            .frame(height: menu.points("row.height"))
    }
}

/// One tag: its word, and the key under it.
private struct MetalTagKey: View {
    let tag: String
    let size: MetalTagFieldSize
    let picked: Bool
    let refusals: Int
    let remove: () -> Void
    @State private var seated: Bool
    @State private var hovering = false
    @MetalMotionPreference private var reduceMotion
    @Environment(\.metalColorway) private var colorway

    init(tag: String, size: MetalTagFieldSize, arrives: Bool, picked: Bool, refusals: Int, remove: @escaping () -> Void) {
        self.tag = tag
        self.size = size
        self.picked = picked
        self.refusals = refusals
        self.remove = remove
        _seated = State(initialValue: !arrives)
    }

    var body: some View {
        let recipe = MetalRecipes.tagField
        let radius = recipe.points("\(size.rawValue).tag-radius"), height = recipe.points("\(size.rawValue).tag-height")
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        HStack(spacing: .zero) {
            Text(tag)
                .metalType(MetalType.ui)
                .foregroundStyle(colorway.tokens.ink.color)
                .lineLimit(1)
                .truncationMode(.tail)
            Button(action: remove) {
                MetalIcon(.close, size: recipe.points("remove.glyph"))
                    .foregroundStyle((hovering ? colorway.tokens.ink : colorway.tokens.ink3).color)
                    .frame(width: recipe.points("remove.width"), height: height)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            // The arrows and Backspace reach a tag from the field, so Tab doesn't stop on every cross.
            .focusable(false)
            .onHover { hovering = $0 }
            .opacity(seated ? Double.one : Double.zero)
            .accessibilityLabel("Remove \(tag)")
        }
        .padding(.leading, recipe.points("\(size.rawValue).tag-pad"))
        .frame(height: height)
        .background {
            Color.clear
                .metalObjectRecipe(MetalRecipes.button, part: "compact", in: shape)
                .opacity(seated ? Double.one : Double.zero)
                .offset(y: seated || reduceMotion ? .zero : -MetalSpace.s4)
        }
        .overlay {
            if picked {
                RoundedRectangle(cornerRadius: radius + MetalRing.focusWidth, style: .continuous)
                    .strokeBorder(MetalShared.focus.color, lineWidth: MetalRing.focusWidth)
                    .padding(-MetalRing.focusWidth)
            }
        }
        .modifier(MetalTagRattle(trigger: refusals))
        .onAppear {
            guard !seated else { return }
            let landing = MetalMotion.resolve(.part, reduceMotion: reduceMotion).animation
                ?? MetalMotion.resolve(.settle, reduceMotion: reduceMotion).animation
            withAnimation(landing) { seated = true }
        }
        .accessibilityElement(children: .contain)
        .accessibilityAddTraits(picked ? .isSelected : [])
    }
}

/// A refusal: one nest aside, ringing out on the refusal spring.
private struct MetalTagRattle: ViewModifier {
    let trigger: Int
    func body(content: Content) -> some View {
        content.keyframeAnimator(initialValue: Double.zero, trigger: trigger) { view, nudge in
            view.offset(x: nudge)
        } keyframes: { _ in
            KeyframeTrack {
                MoveKeyframe(MetalMotionTokens.nest)
                SpringKeyframe(.zero, duration: MetalSprings.refusal.duration,
                               spring: Spring(mass: .one, stiffness: MetalSprings.refusal.stiffness, damping: MetalSprings.refusal.damping))
            }
        }
    }
}

/// The tags in rows, with the input (the last child) taking what is left of its row, or a row of its own
/// when less than its minimum is left.
private struct MetalTagRows: Layout {
    let spacing: CGFloat
    let inputMinimum: CGFloat

    private func frames(_ subviews: Subviews, width: CGFloat) -> [CGRect] {
        var frames: [CGRect] = []
        var x = CGFloat.zero, y = CGFloat.zero, line = CGFloat.zero
        for (index, view) in subviews.enumerated() {
            let isInput = index == subviews.count - 1
            let ideal = view.sizeThatFits(isInput ? ProposedViewSize(width: inputMinimum, height: nil) : .unspecified)
            var size = CGSize(width: Swift.min(isInput ? inputMinimum : ideal.width, width), height: ideal.height)
            if x > .zero, x + size.width > width {
                x = .zero
                y += line + spacing
                line = .zero
            }
            if isInput { size.width = Swift.max(size.width, width - x) }
            frames.append(CGRect(origin: CGPoint(x: x, y: y), size: size))
            x += size.width + spacing
            line = Swift.max(line, size.height)
        }
        return frames
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.replacingUnspecifiedDimensions(by: CGSize(width: MetalRecipes.combobox.points("self.min-width"), height: .zero)).width
        return CGSize(width: width, height: frames(subviews, width: width).map(\.maxY).max() ?? .zero)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (view, frame) in zip(subviews, frames(subviews, width: bounds.width)) {
            view.place(at: CGPoint(x: bounds.minX + frame.minX, y: bounds.minY + frame.minY), proposal: ProposedViewSize(frame.size))
        }
    }
}
