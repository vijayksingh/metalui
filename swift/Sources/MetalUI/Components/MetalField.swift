import SwiftUI

/* ─────────────────────────────────────────────────────────
 * FIELD and SEARCH FIELD, in step with field.tsx
 *
 *   rest      the field well, with a glyph before the words and keycaps after them
 *   focus     the form sizes show the green ring, flush with the well. The large one is a palette's, which always has the
 *             keyboard: there the caret is the focus
 *   invalid   the red ring, also when the form field around it isn't accepted
 *   disabled  the whole field at 40 %
 *   search    a button in a well that opens search, with the key that does the same at its end
 * Nothing in either moves.
 * ───────────────────────────────────────────────────────── */

/// How tall a field is: `large` is a palette's, and the other two line up with a form's selects and buttons.
public enum MetalFieldSize: String, Sendable { case large, regular, compact }

/// One line of text in a well.
///
///     MetalField("Region name", text: $name, prompt: "Trip to Lisbon", icon: .pen)
///
///     MetalField("Search", text: $query, prompt: "Search notes", icon: .search) { MetalKbd("⌘K", size: .small) }
///
/// The label names it for a screen reader. Show one beside it with `MetalFormField`, which also says what is wrong.
public struct MetalField<Trail: View>: View {
    private let label: String
    @Binding private var text: String
    private let prompt: String
    private let icon: MetalIconName?
    private let size: MetalFieldSize
    private let invalid: Bool
    private let secure: Bool
    private let trail: Trail

    @FocusState private var focused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway
    @Environment(\.metalFieldInvalid) private var fieldInvalid
    @Environment(\.metalFieldWords) private var fieldWords
    @Environment(\.metalFieldAsked) private var asked

    /// - Parameters:
    ///   - label: the field's name, for a screen reader.
    ///   - prompt: what the empty field says. It isn't a label: it goes with the first letter.
    ///   - invalid: the value won't be accepted.
    ///   - secure: what is typed shows as dots.
    ///   - trail: what stands at the end, such as a keycap or a unit.
    public init(_ label: String, text: Binding<String>, prompt: String = "", icon: MetalIconName? = nil, size: MetalFieldSize = .regular,
                invalid: Bool = false, secure: Bool = false, @ViewBuilder trail: () -> Trail) {
        self.label = label
        self._text = text
        self.prompt = prompt
        self.icon = icon
        self.size = size
        self.invalid = invalid
        self.secure = secure
        self.trail = trail()
    }

    private var recipe: MetalObjectRecipe { MetalRecipes.field }
    private var finish: MetalRecipeColorway { MetalRecipeColorway(colorway) }
    private var refused: Bool { invalid || fieldInvalid }

    /// The large size is the recipe's own; the form sizes go by their names.
    private func points(_ key: String) -> CGFloat {
        CGFloat(recipe.points(size == .large ? "field.\(key)" : "\(size.rawValue).\(key)"))
    }

    public var body: some View {
        let radius = points("radius")
        let shape = RoundedRectangle(cornerRadius: radius, style: .continuous)
        MetalWell(.field, radius: radius) { line }
            .overlay {
                if refused { shape.strokeBorder(colorway.tokens.invalid.color, lineWidth: MetalRing.invalidWidth) }
            }
            .overlay {
                if focused && isEnabled && size != .large { ring(radius) }
            }
            .opacity(isEnabled ? Double.one : recipe.scalar("state.disabled"))
            .onChange(of: asked) { _, _ in if isEnabled { focused = true } }
    }

    private func ring(_ radius: CGFloat) -> some View {
        RoundedRectangle(cornerRadius: radius + MetalRing.focusWidth, style: .continuous)
            .strokeBorder(MetalShared.focus.color, lineWidth: MetalRing.focusWidth)
            .padding(-MetalRing.focusWidth)
            .allowsHitTesting(false)
    }

    private var line: some View {
        HStack(spacing: points("gap")) {
            if let icon {
                MetalIcon(icon, size: points("glyph"))
                    .foregroundStyle(hint.color)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
            input
            if Trail.self != EmptyView.self {
                // It never takes more than it needs, and the words keep the rest.
                trail.lineLimit(1).layoutPriority(1)
            }
        }
        .padding(.leading, points("pad-left"))
        .padding(.trailing, points("pad-right"))
        .frame(height: points("height"))
        // The whole well is the field, as a label around it is on the web. Behind it, so a button at the end hears its own press.
        .background {
            Color.clear.contentShape(Rectangle()).onTapGesture { if isEnabled { focused = true } }
        }
    }

    private var hint: MetalRGBA { recipe.color("field.hint", colorway: finish) ?? colorway.tokens.ink3 }
    private var ink: MetalRGBA { recipe.color("field.ink", colorway: finish) ?? colorway.tokens.ink }
    private var role: MetalTypeRole { size == .large ? recipe.typeRole("field.font", trackingKey: "field.tracking") : MetalType.ui }

    private var input: some View {
        typed
            .textFieldStyle(.plain)
            .metalType(role)
            .foregroundStyle(ink.color)
            .tint(MetalShared.focus.color)
            .autocorrectionDisabled()
            .focused($focused)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .accessibilityLabel(label.metalWords ?? prompt)
            .accessibilityHint(metalFieldHint(fieldWords, invalid: refused))
    }

    @ViewBuilder private var typed: some View {
        let words = Text(prompt).foregroundColor(hint.color)
        if secure {
            SecureField("", text: $text, prompt: words)
        } else {
            TextField("", text: $text, prompt: words)
        }
    }
}

extension MetalField where Trail == EmptyView {
    public init(_ label: String, text: Binding<String>, prompt: String = "", icon: MetalIconName? = nil, size: MetalFieldSize = .regular,
                invalid: Bool = false, secure: Bool = false) {
        self.init(label, text: text, prompt: prompt, icon: icon, size: size, invalid: invalid, secure: secure) { EmptyView() }
    }
}

/// A button in a well that opens search: nothing is typed in it.
///
///     MetalSearchField("Lens or action") { palette = true }
public struct MetalSearchField: View {
    /// Graphite for a dark strip, and light anywhere else.
    public enum Tone: Sendable { case light, graphite }

    private let words: String
    private let icon: MetalIconName?
    private let shortcut: String?
    private let tone: Tone
    private let open: () -> Void
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway

    /// - Parameter shortcut: the key that opens search too, on a cap at the end. The host listens for it.
    public init(_ words: String, icon: MetalIconName? = .search, shortcut: String? = "⌘K", tone: Tone = .graphite, open: @escaping () -> Void) {
        self.words = words
        self.icon = icon
        self.shortcut = shortcut
        self.tone = tone
        self.open = open
    }

    public var body: some View {
        let radius = MetalRecipes.field.points("search.radius")
        Button(action: open) { face(CGFloat(radius)) }
            .buttonStyle(.plain)
            .metalPressStop(ring: radius, press: open)
            .opacity(isEnabled ? Double.one : MetalRecipes.field.scalar("state.disabled"))
            .accessibilityLabel(words)
            .accessibilityHint(shortcut?.metalWords ?? "")
    }

    private func face(_ radius: CGFloat) -> some View {
        let recipe = MetalRecipes.field
        return MetalWell(tone == .graphite ? .graphite : .field, radius: radius) {
            HStack(spacing: recipe.points("search.gap")) {
                if let icon { MetalIcon(icon, size: recipe.points("search.glyph")) }
                Text(words)
                    .metalType(recipe.typeRole("search.font", trackingKey: "search.tracking"))
                    .lineLimit(1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                if let key = shortcut?.metalWords {
                    MetalKbd(key, surface: tone == .graphite ? .strip : .default).layoutPriority(1)
                }
            }
            .foregroundStyle(ink.color)
            .padding(.leading, recipe.points("search.pad-left"))
            .padding(.trailing, recipe.points("search.pad-right"))
            .frame(minWidth: recipe.points("search.min-width"))
            .frame(height: recipe.points("search.height"))
        }
        .fixedSize(horizontal: false, vertical: true)
        .contentShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
    }

    private var ink: MetalRGBA {
        let key = tone == .graphite ? "search.ink" : "field.hint"
        return MetalRecipes.field.color(key, colorway: MetalRecipeColorway(colorway)) ?? colorway.tokens.ink3
    }
}
