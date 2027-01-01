import CoreText
import SwiftUI
#if os(macOS)
import AppKit
#endif

/// How large the words are: `large` is for prose, and the other two match a form's other fields.
public enum MetalTextareaSize: Sendable { case large, regular, compact }

/* ─────────────────────────────────────────────────────────
 * TEXTAREA, in step with textarea.tsx
 *
 *   rest      the field well, its fewest rows tall
 *   grow      a new line grows the well on the settle spring and a deleted one shrinks it, with no overshoot; the words
 *             stay at the top. At the most rows it stops, and the words scroll
 *   count     with a limit, a counter's row comes out below at 80 % of it, and turns red at the limit
 *   refused   typing or pasting past the limit shakes only the counter, a nest aside. The words that were there stay,
 *             and a screen reader hears it once
 * Reduce Motion: the height is there at once and nothing shakes; the counter still fades in and turns red.
 * ───────────────────────────────────────────────────────── */

/// Several lines of text in the field well, which grows with what is written.
public struct MetalTextarea: View {
    private let label: String
    @Binding private var text: String
    private let minRows: Int
    private let maxRows: Int
    private let limit: Int?
    private let invalid: Bool
    private let size: MetalTextareaSize
    private let counterThreshold: Double
    private let prompt: String?
    private let readOnly: Bool

    /// What stands in the input. It is ahead of `text` only while an edit is being weighed against the limit.
    @State private var draft: String
    /// The well's height; nil until the words have been measured.
    @State private var height: CGFloat?
    @State private var refusals = 0
    /// A screen reader has been told that the limit is reached.
    @State private var told = false
    @FocusState private var focused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway
    @Environment(\.metalFieldInvalid) private var fieldInvalid
    @Environment(\.metalFieldWords) private var fieldWords
    @Environment(\.metalFieldLabel) private var fieldLabel
    @Environment(\.metalFieldAsked) private var asked
    @MetalMotionPreference private var reduceMotion

    /// - Parameters:
    ///   - label: the field's name. It also stands in the empty field, unless a form field around it shows the same words.
    ///   - counterThreshold: how much of the limit is used before the counter shows: 0 always, 1 only at the limit.
    ///   - prompt: what the empty field says in place of the label. An empty string shows nothing.
    public init(_ label: String, text: Binding<String>, minRows: Int = 3, maxRows: Int = 8, limit: Int? = nil, invalid: Bool = false,
                size: MetalTextareaSize = .large, counterThreshold: Double? = nil, prompt: String? = nil, readOnly: Bool = false) {
        self.label = label
        self._text = text
        self.minRows = max(1, min(minRows, maxRows))
        self.maxRows = max(1, minRows, maxRows)
        self.limit = limit.map { max(0, $0) }
        self.invalid = invalid
        self.size = size
        let usual = MetalRecipes.textarea.scalar("count.show")
        self.counterThreshold = (counterThreshold ?? usual).finite(or: usual).within(0, 1)
        self.prompt = prompt
        self.readOnly = readOnly
        _draft = State(initialValue: text.wrappedValue)
    }

    private var recipe: MetalObjectRecipe { MetalRecipes.textarea }
    private var role: MetalTypeRole { size == .large ? MetalType.content : MetalType.ui }
    private var refused: Bool { invalid || fieldInvalid }
    private var full: Bool { limit.map { draft.count >= $0 } ?? false }

    public var body: some View {
        VStack(alignment: .leading, spacing: .zero) {
            well
            if let limit { counter(limit) }
        }
        .onChange(of: text) { _, now in if draft != now { draft = now } }
        .onChange(of: draft) { old, now in take(now, over: old) }
        .onChange(of: full) { _, now in if !now { told = false } }
        .onChange(of: asked) { _, _ in if isEnabled { focused = true } }
    }

    // MARK: The well

    private var well: some View {
        let radius = recipe.points("self.radius")
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        return MetalWell(.field, radius: radius) {
            input
                // As tall as its words, whatever the well has come to.
                .fixedSize(horizontal: false, vertical: true)
                .onGeometryChange(for: CGFloat.self, of: { $0.size.height }) { fit($0) }
                .padding(.horizontal, recipe.points("self.pad-x"))
                .padding(.vertical, edge)
                .frame(maxWidth: .infinity, alignment: .leading)
                .frame(height: height, alignment: .top)
                .clipShape(shape)
                .contentShape(shape)
                .onTapGesture { if isEnabled { focused = true } }
        }
        .overlay {
            if refused { shape.strokeBorder(colorway.tokens.invalid.color, lineWidth: MetalRing.invalidWidth).allowsHitTesting(false) }
        }
        .overlay {
            if focused && isEnabled {
                RoundedRectangle(cornerRadius: radius + MetalRing.focusWidth, style: .continuous)
                    .strokeBorder(MetalShared.focus.color, lineWidth: MetalRing.focusWidth)
                    .padding(-MetalRing.focusWidth)
                    .allowsHitTesting(false)
            }
        }
        .opacity(isEnabled ? Double.one : recipe.scalar("self.disabled"))
    }

    private var input: some View {
        TextField("", text: $draft, prompt: hint, axis: .vertical)
            .textFieldStyle(.plain)
            .metalType(role)
            .lineSpacing(leading)
            .lineLimit(minRows...rows)
            .foregroundStyle(ink("field.ink"))
            .tint(MetalShared.focus.color)
            .focused($focused)
            .onKeyPress(phases: [.down, .repeat]) { hear($0) }
            .accessibilityLabel(label.metalWords ?? fieldLabel)
            .accessibilityHint(metalFieldHint(fieldWords, invalid: refused, also: counted))
    }

    /// The field draws a line only if the gap under it fits as well, so the last of too many was missing. At rest it gets one row
    /// more, which the well cuts off. While someone writes in it the caret has to stay in view, and there every line is drawn.
    private var rows: Int { focused || maxRows == .max ? maxRows : maxRows + 1 }

    private func ink(_ key: String) -> Color {
        (MetalRecipes.field.color(key, colorway: MetalRecipeColorway(colorway)) ?? colorway.tokens.ink).color
    }

    private var hint: Text? {
        let own: String = label == fieldLabel ? "" : label
        guard let words = (prompt ?? own).metalWords else { return nil }
        return Text(words).foregroundColor(ink("field.hint"))
    }

    /// What the type role's line has over the font's own height.
    private var leading: CGFloat {
        let font = MetalFonts.ctFont(role, size: role.size)
        let own: CGFloat = CTFontGetAscent(font) + CTFontGetDescent(font) + CTFontGetLeading(font)
        return max(.zero, CGFloat(role.line) - own)
    }

    /// The well's own edge, and half of what a line has to spare, as CSS shares it out above and below.
    private var edge: CGFloat { CGFloat(recipe.points("self.pad-y")) + leading / 2 }

    /// The words are this tall now. The first time the well is simply that size.
    private func fit(_ words: CGFloat) {
        let least = Double(minRows) * role.line + 2 * recipe.points("self.pad-y")
        let most = Double(maxRows) * role.line + 2 * recipe.points("self.pad-y")
        let next: CGFloat = min(CGFloat(most), max(CGFloat(least), words + 2 * edge))
        guard next != height else { return }
        guard height != nil, !reduceMotion else { height = next; return }
        withAnimation(MetalSprings.settle.animation) { height = next }
    }

    // MARK: The counter

    /// Read with the field, as the web links it with `aria-describedby`.
    private var counted: String {
        guard let limit, shows(limit) else { return "" }
        return "\(draft.count) of \(limit) characters"
    }

    private func shows(_ limit: Int) -> Bool { Double(draft.count) >= Double(limit) * counterThreshold }

    private func counter(_ limit: Int) -> some View {
        let count = draft.count
        let fade = Animation.easeInOut(duration: recipe.durationSeconds("count.fade"))
        return MetalOpeningRow(open: shows(limit), closing: MetalSprings.settle, fade: fade) {
            Text(verbatim: "\(count)/\(limit)")
                .metalType(MetalType.meta)
                .monospacedDigit()
                .foregroundStyle((count >= limit ? colorway.tokens.danger : colorway.tokens.ink3).color)
                .frame(minHeight: MetalType.meta.line)
                .modifier(MetalFieldShake(trigger: refusals))
                .padding(.top, recipe.points("count.gap"))
                .frame(maxWidth: .infinity, alignment: .trailing)
        }
        .accessibilityHidden(true)
    }

    // MARK: Typing

    /// An edit: the host hears what the limit leaves of it.
    private func take(_ now: String, over old: String) {
        guard now != text else { return }
        guard !readOnly else { draft = text; return }
        let kept = fitted(now, over: old)
        if kept != text { text = kept }
        guard kept != now else { return }
        draft = kept
        refuse()
    }

    /// The words that were there, and as much of the new ones as there is room for. A text that was too long to begin with
    /// can be made shorter and not longer.
    private func fitted(_ now: String, over old: String) -> String {
        guard let limit, now.count > limit, now.count > old.count else { return now }
        let start = zip(old, now).prefix(while: { pair in pair.0 == pair.1 }).count
        let tail = zip(old.reversed(), now.reversed()).prefix(while: { pair in pair.0 == pair.1 }).count
        let end = min(tail, old.count - start)
        let added = now.dropFirst(start).dropLast(end)
        let room = max(0, limit - start - end)
        return String(now.prefix(start)) + String(added.prefix(room)) + String(now.suffix(end))
    }

    private func refuse() {
        MetalHaptic.refusal.perform()
        if MetalMotion.resolve(.refusal, reduceMotion: reduceMotion).allowsTravel { refusals += 1 }
        guard let limit, !told else { return }
        told = true
        AccessibilityNotification.Announcement("Limit reached, \(limit) characters").post()
    }

    /// On the Mac a field sends Return to its form. Here it starts a line, and ⌘Return is the form's.
    /// A key with no room left is stopped before it writes, so the caret stays where it is.
    private func hear(_ press: KeyPress) -> KeyPress.Result {
        #if os(macOS)
        guard isEnabled, !metalIsComposing, press.modifiers.isDisjoint(with: [.command, .control]) else { return .ignored }
        let line = press.key == .return
        if readOnly, press.key == .delete || press.key == .deleteForward { return .handled }
        guard line || Self.writes(press.characters), let editor else { return .ignored }
        guard !readOnly else { return .handled }
        if full, editor.selectedRange().length == 0 { refuse(); return .handled }
        guard line else { return .ignored }
        editor.insertNewlineIgnoringFieldEditor(nil)
        return .handled
        #else
        return .ignored
        #endif
    }

    #if os(macOS)
    /// The window's editor, which is in the field that is being typed in.
    private var editor: NSTextView? {
        let window: NSWindow? = NSApp.keyWindow ?? NSApp.windows.first(where: { $0.isKeyWindow })
        return window?.firstResponder as? NSTextView
    }

    /// Whether a key puts something in the text. Arrows, Delete and Tab have characters too, and none of these.
    private static func writes(_ characters: String) -> Bool {
        guard let first = characters.first else { return false }
        return first == " " || first.isLetter || first.isNumber || first.isPunctuation || first.isSymbol
    }
    #endif
}
