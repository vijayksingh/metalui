import SwiftUI

/* ─────────────────────────────────────────────────────────
 * FORM FIELD and FIELDSET, in step with form-field.tsx
 *
 *   label        above the control; a click on it puts the keyboard in a control that is typed in
 *   description  below, quieter; read with the control
 *   error        below that, in red. Its row comes out from under the control on the settle spring while it fades
 *                in, so what is underneath moves and doesn't jump. It leaves on the release spring, its words still in it
 * Reduce Motion: the row is there or gone at once; the fade stays.
 * ───────────────────────────────────────────────────────── */

// What a form field tells the control inside it, as Base UI's Field does on the web.
private struct MetalFieldInvalidKey: EnvironmentKey { static let defaultValue = false }
private struct MetalFieldWordsKey: EnvironmentKey { static let defaultValue = "" }
private struct MetalFieldLabelKey: EnvironmentKey { static let defaultValue = "" }
private struct MetalFieldAskedKey: EnvironmentKey { static let defaultValue = 0 }
extension EnvironmentValues {
    /// The form field around this control doesn't accept its value. The library's own controls draw their red ring for it;
    /// a control of your own can read it and do the same.
    public var metalFieldInvalid: Bool {
        get { self[MetalFieldInvalidKey.self] }
        set { self[MetalFieldInvalidKey.self] = newValue }
    }
    /// What the form field says under this control: its description, then its error. Read it out with the control:
    /// `.accessibilityHint(fieldWords)`.
    public var metalFieldWords: String {
        get { self[MetalFieldWordsKey.self] }
        set { self[MetalFieldWordsKey.self] = newValue }
    }
    /// The form field's label, so a control with a label of its own doesn't show the same words twice.
    var metalFieldLabel: String {
        get { self[MetalFieldLabelKey.self] }
        set { self[MetalFieldLabelKey.self] = newValue }
    }
    /// Goes up by one when the form field's label is clicked: a control that is typed in takes the keyboard.
    var metalFieldAsked: Int {
        get { self[MetalFieldAskedKey.self] }
        set { self[MetalFieldAskedKey.self] = newValue }
    }
}

/// A control with its words: a label, a description, and an error that says why its value isn't accepted.
public struct MetalFormField<Control: View>: View {
    private let label: String
    private let description: String?
    private let error: String?
    private let invalid: Bool
    private let control: Control
    /// The last thing that was wrong. It can still be read while its row closes.
    @State private var told: String
    @State private var asked = 0
    @Environment(\.metalColorway) private var colorway
    @Environment(\.isEnabled) private var isEnabled

    /// - Parameters:
    ///   - error: why the value isn't accepted. The control is invalid for as long as there is one.
    ///   - invalid: the control is invalid, with nothing said about it here.
    public init(_ label: String, description: String? = nil, error: String? = nil, invalid: Bool = false, @ViewBuilder control: () -> Control) {
        self.label = label
        self.description = description
        self.error = error
        self.invalid = invalid
        self.control = control()
        _told = State(initialValue: error?.metalWords ?? "")
    }

    private var gap: Double { MetalRecipes.formField.points("self.gap") }
    /// Why it isn't accepted, when there are words for it.
    private var wrong: String? { error?.metalWords }
    private var refused: Bool { invalid || wrong != nil }
    private var words: String {
        let why: String? = wrong ?? (invalid ? metalNotAccepted : nil)
        return [description?.metalWords, why].compactMap { $0 }.joined(separator: " ")
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: .zero) {
            VStack(alignment: .leading, spacing: gap) {
                if let words = label.metalWords { name(words) }
                held
                if let words = description?.metalWords { line(words, ink: colorway.tokens.ink3) }
            }
            MetalOpeningRow(open: wrong != nil) {
                line(wrong ?? told, ink: errorInk).padding(.top, gap)
            }
        }
        .onChange(of: error) { _, now in
            if let now = now?.metalWords { told = now }
        }
    }

    private var errorInk: MetalRGBA {
        MetalRecipes.formField.color("error.ink", colorway: MetalRecipeColorway(colorway)) ?? colorway.tokens.danger
    }

    private func name(_ words: String) -> some View {
        Text(words)
            .metalType(MetalType.ui)
            .foregroundStyle(colorway.tokens.ink.color)
            .fixedSize(horizontal: false, vertical: true)
            .frame(minHeight: MetalType.ui.line)
            .opacity(isEnabled ? Double.one : MetalRecipes.field.scalar("state.disabled"))
            .contentShape(Rectangle())
            .onTapGesture { if isEnabled { asked += 1 } }
    }

    private func line(_ words: String, ink: MetalRGBA) -> some View {
        Text(words)
            .metalType(MetalType.meta)
            .foregroundStyle(ink.color)
            .fixedSize(horizontal: false, vertical: true)
            .frame(minHeight: MetalType.meta.line)
    }

    private var held: some View {
        control
            .environment(\.metalFieldInvalid, refused)
            .environment(\.metalFieldWords, words)
            .environment(\.metalFieldLabel, label)
            .environment(\.metalFieldAsked, asked)
            .metalFieldName(label)
    }
}

/// Fields, or one group of choices, under a legend.
public struct MetalFieldset<Content: View>: View {
    private let legend: String
    private let content: Content
    @Environment(\.isEnabled) private var isEnabled

    public init(_ legend: String, @ViewBuilder content: () -> Content) {
        self.legend = legend
        self.content = content()
    }

    public var body: some View {
        let recipe = MetalRecipes.formField
        VStack(alignment: .leading, spacing: recipe.points("self.legend-gap")) {
            if let words = legend.metalWords {
                // The controls inside dim themselves, so only the legend does here.
                MetalLabel(words, style: .engraved)
                    .opacity(isEnabled ? Double.one : MetalRecipes.field.scalar("state.disabled"))
            }
            VStack(alignment: .leading, spacing: recipe.points("self.fieldset-gap")) { content }
        }
        .accessibilityElement(children: .contain)
        .metalFieldName(legend)
    }
}

// MARK: What the form controls share

/// Said of a control that is invalid when nothing else says why.
let metalNotAccepted = "Not accepted."

/// What is read after a control's name: the form field's words, or that it isn't accepted, then what the control adds.
func metalFieldHint(_ words: String, invalid: Bool, also: String = "") -> String {
    let first = words.isEmpty && invalid ? metalNotAccepted : words
    return [first, also].filter { !$0.isEmpty }.joined(separator: " ")
}

extension View {
    /// Names a control, or a group of them, for a screen reader. Without words it leaves the name it has.
    @ViewBuilder func metalFieldName(_ name: String) -> some View {
        if let name = name.metalWords { accessibilityLabel(name) } else { self }
    }
}

/// A row that comes out from under what is above it, and goes back. Its content keeps its own height, from the top; the
/// row shows a share of it.
struct MetalOpeningRow<Content: View>: View {
    private let open: Bool
    private let closing: MetalSpring
    private let fade: Animation?
    private let content: Content
    @MetalMotionPreference private var reduceMotion

    /// - Parameter fade: the fade's own timing. Without it the fade goes along with the spring.
    init(open: Bool, closing: MetalSpring = MetalSprings.release, fade: Animation? = nil, @ViewBuilder content: () -> Content) {
        self.open = open
        self.closing = closing
        self.fade = fade
        self.content = content()
    }

    var body: some View {
        let spring: Animation = (open ? MetalSprings.settle : closing).animation
        let share: CGFloat = open ? 1 : .zero
        MetalOpeningLayout(share: share) { content }
            .clipShape(MetalOpeningClip())
            .animation(reduceMotion ? nil : spring, value: open)
            .opacity(open ? Double.one : .zero)
            .animation(fade ?? spring, value: open)
            .accessibilityHidden(!open)
    }
}

private struct MetalOpeningLayout: Layout {
    var share: CGFloat
    var animatableData: CGFloat {
        get { share }
        set { share = newValue }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        // Shut, it takes no width either: words nobody sees would widen what is above them.
        guard share > .zero, let content = subviews.first else { return .zero }
        let size = content.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil))
        return CGSize(width: size.width, height: size.height * share)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(width: proposal.width, height: nil))
    }
}

/// Cuts above and below. A counter that shakes may pass the sides.
private struct MetalOpeningClip: Shape {
    func path(in rect: CGRect) -> Path { Path(rect.insetBy(dx: -CGFloat(MetalSpace.s16), dy: .zero)) }
}

/// A refusal: one nest aside, ringing out on the refusal spring. It runs once each time `trigger` changes.
struct MetalFieldShake: ViewModifier {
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
