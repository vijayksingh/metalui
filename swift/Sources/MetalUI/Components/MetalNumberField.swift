import SwiftUI
#if os(macOS)
import AppKit
#endif

/* ─────────────────────────────────────────────────────────
 * NUMBER FIELD, in step with number-field.tsx
 *
 *   step      − and + are keycaps at the ends of a pill well. A press sinks the cap and turns the value one drum step
 *             on the settle spring: + rolls up, − rolls down. Held, it goes on stepping
 *   arrows    ↑ ↓ step the same way, ⇧ by the large step; Home and End go to the limits
 *   scrub     drag the label sideways, one step for 2 points, counted from where the drag began. Past a limit the number
 *             waits there until the pointer has come back
 *   limit     that keycap is disabled; an arrow past it shakes only the digits, a nest aside
 *   type      plain text, no drum. The number is taken as it is typed and written out when the keyboard leaves
 * A change soon after the last one isn't rolled: the new digits are there at once.
 * Reduce Motion: the drum crossfades and nothing shakes.
 * ───────────────────────────────────────────────────────── */

/// A number you step, scrub or type, held inside a range.
public struct MetalNumberField: View {
    private let label: String
    @Binding private var value: Int
    private let range: ClosedRange<Int>
    private let step: Int
    private let largeStep: Int
    private let invalid: Bool
    private let readOnly: Bool
    private let decrementLabel: String
    private let incrementLabel: String
    private let format: ((Int) -> String)?

    /// What stands in the input: the number written out, or what is being typed.
    @State private var draft: String
    /// The draft is what someone typed, and hasn't been written out yet.
    @State private var typed = false
    @State private var turn = MetalNumberTurn()
    /// The drum shows and the input's own text doesn't.
    @State private var turning = false
    @State private var moves = 0
    @State private var lastMove: Date?
    @State private var refusals = 0
    @State private var scrubbed: MetalNumberScrub?
    /// The pointer is on the label.
    @State private var pointed = false
    @GestureState private var dragging = false
    @FocusState private var focused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.locale) private var locale
    @Environment(\.metalColorway) private var colorway
    @Environment(\.metalFieldInvalid) private var fieldInvalid
    @Environment(\.metalFieldWords) private var fieldWords
    @Environment(\.metalFieldLabel) private var fieldLabel
    @Environment(\.metalFieldAsked) private var asked
    @MetalMotionPreference private var reduceMotion

    /// - Parameters:
    ///   - label: shown above, where it is also what you drag to scrub. Inside a form field with the same label it isn't
    ///     shown a second time.
    ///   - step: how far one press or arrow goes. One that isn't above zero counts as 1.
    ///   - largeStep: how far ⇧ and an arrow go, or ⇧ and a scrub.
    ///   - format: how the number is written, such as `{ "\($0) pt" }`. By default, as the reader's language writes it.
    public init(_ label: String, value: Binding<Int>, in range: ClosedRange<Int>, step: Int = 1, largeStep: Int = 10,
                invalid: Bool = false, readOnly: Bool = false, decrementLabel: String = "Decrease", incrementLabel: String = "Increase",
                format: ((Int) -> String)? = nil) {
        self.label = label
        self._value = value
        self.range = range
        self.step = step > 0 ? step : 1
        self.largeStep = largeStep > 0 ? largeStep : 10
        self.invalid = invalid
        self.readOnly = readOnly
        self.decrementLabel = decrementLabel
        self.incrementLabel = incrementLabel
        self.format = format
        _draft = State(initialValue: Self.written(value.wrappedValue, format, .current))
    }

    private var recipe: MetalObjectRecipe { MetalRecipes.numberField }
    private var mutable: Bool { isEnabled && !readOnly }
    private var refused: Bool { invalid || fieldInvalid }
    private var name: String { label.metalWords ?? fieldLabel.metalWords ?? "Number" }

    public var body: some View {
        VStack(alignment: .leading, spacing: recipe.points("self.gap")) {
            if let words = label.metalWords, words != fieldLabel { title(words) }
            group
        }
        .onChange(of: value) { _, now in follow(now) }
        .onChange(of: locale, initial: true) { _, _ in if !typed { draft = words(value) } }
        .onChange(of: focused) { _, now in if !now { commit() } }
        .onChange(of: asked) { _, _ in if isEnabled { focused = true } }
        .task(id: moves) {
            guard moves > 0 else { return }
            try? await Task.sleep(for: .metalWait(MetalSprings.settle.duration))
            guard !Task.isCancelled else { return }
            turning = false
        }
        .accessibilityElement(children: .contain)
    }

    // MARK: The label

    private func title(_ words: String) -> some View {
        Text(words)
            .metalType(MetalType.ui)
            .foregroundStyle(colorway.tokens.ink.color)
            .fixedSize(horizontal: false, vertical: true)
            .frame(minHeight: MetalType.ui.line)
            .contentShape(Rectangle())
            .onTapGesture { if isEnabled { focused = true } }
            .gesture(DragGesture(minimumDistance: CGFloat(MetalSpace.s2))
                .updating($dragging) { _, on, _ in on = true }
                .onChanged { scrub(to: $0.translation.width) })
            .onChange(of: dragging) { _, on in if !on { drop() } }
            #if os(macOS)
            .onContinuousHover { phase in
                guard mutable else { return }
                switch phase {
                case .active: pointed = true; NSCursor.resizeLeftRight.set()
                case .ended: pointed = false; if scrubbed == nil { NSCursor.arrow.set() }
                }
            }
            .onDisappear { if pointed || scrubbed != nil { NSCursor.arrow.set() } }
            #endif
            // The input has the name.
            .accessibilityHidden(true)
    }

    private func scrub(to x: CGFloat) {
        guard mutable else { return }
        if scrubbed == nil {
            commit()
            #if os(macOS)
            focused = true
            #endif
        }
        var held = scrubbed ?? MetalNumberScrub(raw: value)
        let steps = Int(whole: (Double(x) / MetalSpace.s2).rounded(.towardZero))
        let by = steps - held.steps
        if by != 0 {
            held.steps = steps
            held.raw = Self.moved(held.raw, by: by, of: size(large: Self.shifted))
        }
        scrubbed = held
        if by != 0 { put(held.raw) }
    }

    private func drop() {
        guard scrubbed != nil else { return }
        scrubbed = nil
        #if os(macOS)
        NSCursor.arrow.set()
        #endif
    }

    // MARK: The well

    private var group: some View {
        let height = recipe.points("self.height"), width = recipe.points("self.width")
        let shape = Capsule(style: .circular)
        return HStack(spacing: .zero) {
            key(.minus, -1, decrementLabel)
            window
            key(.plus, 1, incrementLabel)
        }
        .padding(recipe.points("self.pad"))
        .frame(height: height)
        .frame(idealWidth: width, maxWidth: width)
        .metalObjectRecipe(MetalRecipes.well, part: "self", state: "field", in: shape)
        .overlay {
            if refused { shape.strokeBorder(colorway.tokens.invalid.color, lineWidth: MetalRing.invalidWidth) }
        }
        .overlay {
            if focused && isEnabled {
                MetalRounded(radius: height / 2).inset(by: -MetalRing.focusWidth / 2)
                    .stroke(MetalShared.focus.color, lineWidth: MetalRing.focusWidth)
                    .allowsHitTesting(false)
            }
        }
        .opacity(isEnabled ? Double.one : recipe.scalar("self.disabled"))
    }

    private func key(_ icon: MetalIconName, _ way: Int, _ verb: String) -> some View {
        let able = mutable && canGo(way)
        return MetalNumberKey(icon: icon, able: able, move: { press(way) })
            // A field that is disabled dims as one thing, so a key in it doesn't dim again.
            .disabled(isEnabled && !able)
            .environment(\.isEnabled, true)
            .allowsHitTesting(mutable)
            .accessibilityLabel("\(verb) \(name)")
            .accessibilityHidden(!mutable)
    }

    private var window: some View {
        ZStack {
            input
                .opacity(turning ? Double.zero : Double.one)
                .animation(nil, value: turning)
            MetalNumberDrum(turn: turn, made: turn.count, still: reduceMotion)
                .animation(MetalMotion.resolve(.settle, reduceMotion: reduceMotion).animation, value: turn.count)
                .opacity(turning ? Double.one : Double.zero)
                .animation(nil, value: turning)
                .allowsHitTesting(false)
                .accessibilityHidden(true)
        }
        .metalType(MetalType.lead)
        .monospacedDigit()
        .foregroundStyle(colorway.tokens.ink.color)
        .multilineTextAlignment(.center)
        .lineLimit(1)
        .frame(minWidth: .zero, maxWidth: .infinity, maxHeight: .infinity)
        .clipped()
        .contentShape(Rectangle())
        .onTapGesture { if isEnabled { focused = true } }
        .modifier(MetalFieldShake(trigger: refusals))
    }

    private var input: some View {
        TextField("", text: $draft)
            .textFieldStyle(.plain)
            .tint(MetalShared.focus.color)
            .autocorrectionDisabled()
            #if os(iOS)
            .keyboardType(range.lowerBound < 0 ? .numbersAndPunctuation : .numberPad)
            #endif
            .focused($focused)
            .onKeyPress(keys: [.upArrow, .downArrow, .home, .end, .return], phases: [.down, .repeat]) { hear($0) }
            .onChange(of: draft) { _, now in entered(now) }
            .accessibilityLabel(name)
            .accessibilityHint(metalFieldHint(fieldWords, invalid: refused))
            .accessibilityAdjustableAction { direction in
                switch direction {
                case .increment: _ = press(1)
                case .decrement: _ = press(-1)
                @unknown default: break
                }
            }
    }

    // MARK: Typing

    /// The input's text changed: by this field, which wrote the number out, or by someone typing.
    private func entered(_ now: String) {
        guard now != words(value) else { typed = false; return }
        guard mutable else { draft = words(value); return }
        let kept = clean(now)
        // Anything that isn't part of a number is dropped, and this is asked again about what is left.
        guard kept == now else { draft = kept; return }
        typed = true
        // What is typed is seen at once, whatever the drum was doing.
        turning = false
        if let number = read(now) { value = hold(number) }
    }

    /// The number changed. What is being typed stays as it is, unless someone else changed it.
    private func follow(_ now: Int) {
        if typed, let number = read(draft), hold(number) == now { return }
        typed = false
        draft = words(now)
    }

    /// Writes out what was typed. With no number in it, the last one comes back.
    private func commit() {
        guard typed else { return }
        if mutable, let number = read(draft) { value = hold(number) }
        typed = false
        draft = words(value)
    }

    private func hear(_ press: KeyPress) -> KeyPress.Result {
        guard mutable, !metalIsComposing, press.modifiers.isDisjoint(with: [.command, .control]) else { return .ignored }
        switch press.key {
        case .upArrow: move(1, large: press.modifiers.contains(.shift))
        case .downArrow: move(-1, large: press.modifiers.contains(.shift))
        // A range as wide as the numbers go has no end to jump to, and the key moves the caret.
        case .home where range.lowerBound > .min: commit(); put(range.lowerBound)
        case .end where range.upperBound < .max: commit(); put(range.upperBound)
        // Return belongs to the form. What was typed is written out first.
        case .return: commit(); return .ignored
        default: return .ignored
        }
        return .handled
    }

    private static let minus: Set<Character> = ["-", "−", "–"]

    private static func digit(_ character: Character) -> Int? {
        guard let digit = character.wholeNumberValue, (0...9).contains(digit) else { return nil }
        return digit
    }

    /// What of this text can be part of the number: digits of any script, a minus, the separators, and the letters it is
    /// written with itself.
    private func clean(_ text: String) -> String {
        let own = Set(words(value))
        let separators: String = (locale.groupingSeparator ?? "") + (locale.decimalSeparator ?? "")
        let marks: Set<Character> = Self.minus.union(separators)
        return text.filter { Self.digit($0) != nil || marks.contains($0) || own.contains($0) }
    }

    /// The whole number in this text. One with more digits than fit is the last number there is.
    private func read(_ text: String) -> Int? {
        let point = locale.decimalSeparator ?? "."
        var sum = 0, found = false, below = false
        for character in text {
            if found, String(character) == point { break }
            if !found, Self.minus.contains(character) { below = true }
            guard let digit = Self.digit(character) else { continue }
            found = true
            let tens = sum.multipliedReportingOverflow(by: 10)
            guard !tens.overflow else { return below ? Int.min : Int.max }
            let next = below ? tens.partialValue.subtractingReportingOverflow(digit) : tens.partialValue.addingReportingOverflow(digit)
            guard !next.overflow else { return below ? Int.min : Int.max }
            sum = next.partialValue
        }
        return found ? sum : nil
    }

    private static func written(_ number: Int, _ format: ((Int) -> String)?, _ locale: Locale) -> String {
        if let format { return format(number) }
        return IntegerFormatStyle<Int>(locale: locale).format(number)
    }

    private func words(_ number: Int) -> String { Self.written(number, format, locale) }

    // MARK: Moving

    private func hold(_ number: Int) -> Int { min(max(number, range.lowerBound), range.upperBound) }
    private func canGo(_ way: Int) -> Bool { way > 0 ? value < range.upperBound : value > range.lowerBound }
    private func size(large: Bool) -> Int { large ? largeStep : step }

    private static var shifted: Bool {
        #if os(macOS)
        return NSEvent.modifierFlags.contains(.shift)
        #else
        return false
        #endif
    }

    /// So many steps on from here, or the last number there is when that would pass it.
    private static func moved(_ from: Int, by steps: Int, of size: Int) -> Int {
        let way = steps.multipliedReportingOverflow(by: size)
        let far = way.overflow ? (steps < 0 ? Int.min : Int.max) : way.partialValue
        let sum = from.addingReportingOverflow(far)
        return sum.overflow ? (far < 0 ? Int.min : Int.max) : sum.partialValue
    }

    /// One step by key. Past a limit the digits shake.
    private func move(_ way: Int, large: Bool) {
        commit()
        guard canGo(way) else { refuse(); return }
        put(Self.moved(value, by: way, of: size(large: large)))
    }

    /// One step by keycap. False when there is nowhere further to go.
    private func press(_ way: Int) -> Bool {
        commit()
        guard mutable, canGo(way) else { return false }
        put(Self.moved(value, by: way, of: step))
        return true
    }

    private func put(_ number: Int) {
        let before = value, next = hold(number)
        guard next != before else { return }
        value = next
        // What the host made of it.
        let now = value
        typed = false
        draft = words(now)
        guard now != before else { return }
        roll(from: words(before), to: words(now), up: now > before)
    }

    private func roll(from old: String, to new: String, up: Bool) {
        let now = Date()
        // About as long as one turn takes to read as done. Sooner than that, the digits are simply there.
        let busy = lastMove.map { now.timeIntervalSince($0) < MetalSprings.settle.duration / 2 } ?? false
        lastMove = now
        moves += 1
        turning = true
        if busy { turn.to = new }
        else { turn = MetalNumberTurn(from: old, to: new, way: up ? 1 : -1, count: turn.count + 1) }
    }

    private func refuse() {
        MetalHaptic.refusal.perform()
        if MetalMotion.resolve(.refusal, reduceMotion: reduceMotion).allowsTravel { refusals += 1 }
    }
}

/// A scrub under way: the steps taken from where it began, and what they come to before the limits.
private struct MetalNumberScrub {
    var steps = 0
    var raw: Int
}

/// One turn of the drum: what leaves, what arrives, and which way.
private struct MetalNumberTurn: Equatable {
    var from = ""
    var to = ""
    /// 1 when the number went up, and -1 when it went down.
    var way: CGFloat = 1
    var count: CGFloat = 0
}

/// The digits as they change. Both faces ride one spring, a grid step apart, and together they are always one whole face.
private struct MetalNumberDrum: View, Animatable {
    let turn: MetalNumberTurn
    /// How many turns are done. It follows `turn.count`, and is part of a turn short while one is under way.
    var made: CGFloat
    /// A crossfade, for reduced motion.
    let still: Bool

    var animatableData: CGFloat {
        get { made }
        set { made = newValue }
    }

    var body: some View {
        let here: CGFloat = min(1, max(0, 1 - (turn.count - made)))
        ZStack {
            face(turn.from, shown: 1 - here, off: -here)
            face(turn.to, shown: here, off: 1 - here)
        }
    }

    private func face(_ words: String, shown: CGFloat, off: CGFloat) -> some View {
        let travel: CGFloat = still ? 0 : off * turn.way * CGFloat(MetalSpace.s4)
        let haze: CGFloat = still ? 0 : abs(off) * CGFloat(MetalSpace.s2)
        return Text(words)
            .blur(radius: haze)
            .offset(y: travel)
            .opacity(Double(shown))
    }
}

/// A keycap that steps as it goes down and goes on stepping while it is held.
private struct MetalNumberKey: View {
    let icon: MetalIconName
    let able: Bool
    /// Takes one step, and says whether it could.
    let move: () -> Bool
    /// The pointer's press has stepped already, so the click that ends it doesn't.
    @State private var stepped = false
    @State private var repeating: Task<Void, Never>?

    var body: some View {
        let recipe = MetalRecipes.numberField
        Button(action: act) { MetalIcon(icon, size: recipe.points("key.glyph")) }
            .buttonStyle(MetalNumberKeyStyle(report: pressed))
            .environment(\.metalButtonGroupWidth, recipe.points("key.size"))
            .focusable(false)
            .onChange(of: able) { _, now in if !now { pressed(false) } }
            .onDisappear { repeating?.cancel() }
    }

    private func pressed(_ down: Bool) {
        repeating?.cancel()
        repeating = nil
        guard down else {
            // The click comes in the same event, before or after this.
            DispatchQueue.main.async { stepped = false }
            return
        }
        stepped = true
        guard move() else { return }
        repeating = Task { @MainActor in
            try? await Task.sleep(for: .metalWait(MetalWaiting.showDelay))
            while !Task.isCancelled, move() {
                try? await Task.sleep(for: .metalWait(MetalRecipes.button.durationSeconds("self.press")))
            }
        }
    }

    /// A press without a pointer, such as VoiceOver's, only ever gets here.
    private func act() {
        if stepped { stepped = false } else { _ = move() }
    }
}

/// The compact cap, saying when it goes down and comes up.
private struct MetalNumberKeyStyle: ButtonStyle {
    let report: (Bool) -> Void

    func makeBody(configuration: Configuration) -> some View {
        MetalButtonStyle(size: .compact).makeBody(configuration: configuration)
            .onChange(of: configuration.isPressed) { _, now in report(now) }
    }
}
