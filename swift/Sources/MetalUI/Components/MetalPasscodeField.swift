import SwiftUI
#if os(macOS)
import AppKit
#endif

/// Which characters a passcode takes. Anything else typed or pasted is dropped.
public enum MetalPasscodeKind: Sendable {
    case numeric, alphanumeric, alpha

    func clean(_ text: String) -> String {
        text.filter { character in
            guard character.isASCII else { return false }
            switch self {
            case .numeric: return character.isNumber
            case .alpha: return character.isLetter
            case .alphanumeric: return character.isNumber || character.isLetter
            }
        }
    }
}

public enum MetalPasscodeSize: String, Sendable { case large, regular }

/// A short code with a socket for each character: the one someone was sent, or a PIN.
///
/// One real text input lies over the drawn sockets, so the keyboard, one-time-code autofill, paste and
/// VoiceOver are the system's. It edits from the end: Backspace takes back the last character.
/// The host owns the request; pass its result as `state`. A refused code stays until it is edited, and
/// typing on after a refusal starts over.
public struct MetalPasscodeField: View {
    private let label: String
    @Binding private var text: String
    private let length: Int
    private let split: Int
    private let kind: MetalPasscodeKind
    private let size: MetalPasscodeSize
    private let masked: Bool
    private let state: MetalButtonState?
    private let waitingLabel: String
    private let doneLabel: String
    private let errorLabel: String
    private let onComplete: (String) -> Void

    /// The code that was refused, until it changes.
    @State private var refusedCode: String?
    @State private var refusals = 0
    @State private var focused = false
    @Environment(\.isEnabled) private var isEnabled
    @MetalMotionPreference private var reduceMotion

    /// - Parameters:
    ///   - split: characters per group. Six and eight split in half on their own; 0 keeps one row.
    ///   - state: idle, waiting, done or error once a check exists; nil when nothing is checked here.
    ///   - onComplete: every socket is filled. Runs again when a refused code has been corrected.
    public init(_ label: String, text: Binding<String>, length: Int = 6, split: Int? = nil,
                kind: MetalPasscodeKind = .numeric, size: MetalPasscodeSize = .large, masked: Bool = false,
                state: MetalButtonState? = nil, waitingLabel: String = "Checking the code",
                doneLabel: String = "Code accepted", errorLabel: String = "Code not accepted",
                onComplete: @escaping (String) -> Void = { _ in }) {
        self.label = label
        self._text = text
        self.length = max(1, length)
        self.split = max(0, split ?? (length == 6 || length == 8 ? length / 2 : 0))
        self.kind = kind
        self.size = size
        self.masked = masked
        self.state = state
        self.waitingLabel = waitingLabel
        self.doneLabel = doneLabel
        self.errorLabel = errorLabel
        self.onComplete = onComplete
    }

    private var locked: Bool { !isEnabled || state == .waiting || state == .done }
    private var refused: Bool { refusedCode != nil && refusedCode == text }
    private var gaps: Int { split > 0 ? (length + split - 1) / split - 1 : 0 }
    /// With one gap the result is told there; with none or several, after the last socket.
    private var markAtEnd: Bool { state != nil && gaps != 1 }

    public var body: some View {
        MetalWaitingPresentation(state: state ?? .idle) { phase, _ in
            sockets(phase: phase)
                .onChange(of: phase) { _, now in land(now) }
        }
        .overlay {
            MetalPasscodeInput(label: label, code: text, length: length, kind: kind, masked: masked,
                               focused: $focused, accept: accept, submit: submit)
                #if os(macOS)
                .allowsHitTesting(false) // a click would move the insertion point; the tap below only focuses
                #endif
        }
        .contentShape(Rectangle())
        #if os(macOS)
        .onTapGesture { focused = true }
        #endif
        .opacity(isEnabled ? Double.one : MetalRecipes.passcodeField.scalar("self.disabled"))
        .onChange(of: state) { _, now in announce(now) }
        // A code reads left to right in every script.
        .environment(\.layoutDirection, .leftToRight)
    }

    private func sockets(phase: MetalButtonState) -> some View {
        HStack(spacing: MetalRecipes.passcodeField.points("self.gap")) {
            ForEach(0..<length, id: \.self) { index in
                if split > 0, index > 0, index % split == 0 {
                    MetalPasscodeMark(phase: gaps == 1 ? phase : .idle, dash: true, size: size)
                }
                MetalPasscodeSocket(code: text, index: index, size: size, masked: masked,
                                    latched: phase == .done, refused: refused,
                                    active: focused && !locked && index == min(text.count, length - 1),
                                    refusals: refusals)
            }
            if markAtEnd { MetalPasscodeMark(phase: phase, dash: false, size: size) }
        }
        .accessibilityHidden(true)
    }

    /// One edit from the input: the raw text it holds now.
    private func accept(_ raw: String) {
        guard !locked else { return }
        var next = kind.clean(raw)
        if next.hasPrefix(text) {
            let added = next.dropFirst(text.count)
            // A whole code replaces what is there; after a refusal, so does the first character typed.
            if added.count >= length || (refused && !added.isEmpty) { next = String(added) }
        }
        next = String(next.prefix(length))
        guard next != text else { return }
        refusedCode = nil
        text = next
        if next.count == length { onComplete(next) }
    }

    private func submit() {
        guard !locked, text.count == length else { return }
        onComplete(text)
    }

    /// The presented result: a refusal rattles the keys once.
    private func land(_ phase: MetalButtonState) {
        guard phase == .error else { refusedCode = nil; return }
        refusedCode = text
        MetalHaptic.refusal.perform()
        if MetalMotion.resolve(.refusal, reduceMotion: reduceMotion).allowsTravel { refusals += 1 }
    }

    private func announce(_ state: MetalButtonState?) {
        switch state {
        case .waiting: AccessibilityNotification.Announcement(waitingLabel).post()
        case .done: AccessibilityNotification.Announcement(doneLabel).post()
        case .error: AccessibilityNotification.Announcement(errorLabel).post()
        case .idle, .none: break
        }
    }
}

/// One position: the socket, and the key seated in it.
private struct MetalPasscodeSocket: View {
    let code: String
    let index: Int
    let size: MetalPasscodeSize
    let masked: Bool
    let latched: Bool
    let refused: Bool
    let active: Bool
    let refusals: Int
    /// The key keeps its last character while it lifts out.
    @State private var face: String
    @State private var seated: Bool
    @MetalMotionPreference private var reduceMotion
    @Environment(\.metalColorway) private var colorway

    init(code: String, index: Int, size: MetalPasscodeSize, masked: Bool, latched: Bool, refused: Bool, active: Bool, refusals: Int) {
        self.code = code
        self.index = index
        self.size = size
        self.masked = masked
        self.latched = latched
        self.refused = refused
        self.active = active
        self.refusals = refusals
        let first = Self.character(of: code, at: index)
        _face = State(initialValue: first)
        _seated = State(initialValue: !first.isEmpty)
    }

    private static func character(of code: String, at index: Int) -> String {
        guard index < code.count else { return "" }
        return String(code[code.index(code.startIndex, offsetBy: index)])
    }

    private func points(_ key: String) -> CGFloat { MetalRecipes.passcodeField.points("\(size.rawValue).\(key)") }
    private var beat: Double { MetalRecipes.passcodeField.durationSeconds("self.beat") }
    private var role: MetalTypeRole { size == .large ? MetalType.display : MetalType.content }

    var body: some View {
        let radius = points("radius")
        let socket = RoundedRectangle(cornerRadius: radius, style: .continuous)
        MetalWell(.field, radius: radius) {
            Color.clear
                .frame(minWidth: .zero, maxWidth: points("width"))
                .frame(height: points("height"))
        }
        .overlay {
            if active && !seated {
                Capsule().fill(MetalShared.focus.color).frame(width: MetalRing.invalidWidth, height: role.size)
            }
        }
        .overlay { key(radius: points("key-radius")).padding(points("seat")) }
        .overlay {
            if refused { socket.strokeBorder(colorway.tokens.invalid.color, lineWidth: MetalRing.invalidWidth) }
        }
        .overlay {
            if active {
                RoundedRectangle(cornerRadius: radius + MetalRing.focusWidth, style: .continuous)
                    .strokeBorder(MetalShared.focus.color, lineWidth: MetalRing.focusWidth)
                    .padding(-MetalRing.focusWidth)
            }
        }
        .onChange(of: code) { old, new in change(from: old, to: new) }
    }

    private func key(radius: CGFloat) -> some View {
        let cap = RoundedRectangle(cornerRadius: radius, style: .continuous)
        let release = MetalMotion.resolve(.release, reduceMotion: reduceMotion).animation
        let latch = latched ? release?.delay(Double(index) * beat) : release
        return ZStack {
            Color.clear.metalObjectRecipe(MetalRecipes.button, part: "self", state: "pressed", in: cap)
            Color.clear.metalObjectRecipe(MetalRecipes.button, part: "compact", in: cap)
                .opacity(latched ? Double.zero : Double.one)
            Group {
                if masked {
                    Circle().fill(colorway.tokens.ink.color).frame(width: points("pip"), height: points("pip"))
                } else {
                    Text(face)
                        .metalType(role)
                        .monospacedDigit()
                        .foregroundStyle(colorway.tokens.ink.color)
                        .contentTransition(reduceMotion ? .opacity : .numericText())
                }
            }
            .offset(y: latched && !reduceMotion ? MetalRing.invalidWidth : .zero)
        }
        .animation(latch, value: latched)
        .opacity(seated ? Double.one : Double.zero)
        .offset(y: seated || reduceMotion ? .zero : -MetalSpace.s4)
        .keyframeAnimator(initialValue: Double.zero, trigger: refusals) { content, nudge in
            content.offset(x: nudge)
        } keyframes: { _ in
            KeyframeTrack {
                MoveKeyframe(Double(points("seat")))
                SpringKeyframe(.zero, duration: MetalSprings.refusal.duration,
                               spring: Spring(mass: .one, stiffness: MetalSprings.refusal.stiffness, damping: MetalSprings.refusal.damping))
            }
        }
        .allowsHitTesting(false)
    }

    /// A key arrives, leaves, or turns to its new character.
    private func change(from old: String, to new: String) {
        let was = Self.character(of: old, at: index), now = Self.character(of: new, at: index)
        guard was != now else { return }
        let settle = MetalMotion.resolve(.settle, reduceMotion: reduceMotion).animation
        if now.isEmpty {
            withAnimation(MetalMotion.resolve(.release, reduceMotion: reduceMotion).animation) { seated = false }
        } else if was.isEmpty {
            var still = Transaction(animation: nil)
            still.disablesAnimations = true
            withTransaction(still) { face = now }
            // A pasted code lands a beat apart, counted from the first new key.
            let wait = new.count - old.count > 1 && !reduceMotion ? Double(max(0, index - old.count)) * beat : .zero
            let landing = MetalMotion.resolve(.part, reduceMotion: reduceMotion).animation ?? settle
            withAnimation(landing?.delay(wait)) { seated = true }
        } else {
            withAnimation(settle) { face = now }
        }
    }
}

/// The dash between the halves, which also carries the result: arc while waiting, then the tick.
private struct MetalPasscodeMark: View {
    let phase: MetalButtonState
    let dash: Bool
    let size: MetalPasscodeSize
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let recipe = MetalRecipes.passcodeField
        let box = recipe.points("\(size.rawValue).mark")
        ZStack {
            MetalTickGlyph(mark: phase == .done ? .tick : dash && phase != .waiting ? .dash : nil,
                           side: recipe.points("\(size.rawValue).glyph"),
                           color: phase == .done ? MetalShared.greenDeep.color : colorway.tokens.ink3.color)
            if phase == .waiting {
                MetalSpinner(size: .small, announce: false, showDelay: .zero, minVisible: .zero)
                    .foregroundStyle(colorway.tokens.ink3.color)
            }
        }
        .frame(width: box, height: box)
    }
}

// MARK: - The input

#if os(macOS)
/// AppKit selects a field's whole text on focus, which would let one key replace a half-typed code.
/// This field keeps its insertion point at the end and draws neither text nor caret: the sockets do.
private final class MetalPasscodeTextField: NSTextField {
    var focusChanged: ((Bool) -> Void)?
    /// The window shares one editor between its fields, so what is hidden here is put back on the way out.
    private var shown: (caret: NSColor, selection: [NSAttributedString.Key: Any])?

    override func becomeFirstResponder() -> Bool {
        let accepted = super.becomeFirstResponder()
        if accepted {
            focusChanged?(true)
            DispatchQueue.main.async { [weak self] in self?.holdAtEnd() }
        }
        return accepted
    }

    func holdAtEnd() {
        guard let editor = currentEditor() as? NSTextView else { return }
        if shown == nil { shown = (editor.insertionPointColor, editor.selectedTextAttributes) }
        editor.insertionPointColor = .clear
        editor.selectedTextAttributes = [.foregroundColor: NSColor.clear]
        editor.setSelectedRange(NSRange(location: (editor.string as NSString).length, length: 0))
    }

    override func textDidEndEditing(_ notification: Notification) {
        if let editor = notification.object as? NSTextView, let shown {
            editor.insertionPointColor = shown.caret
            editor.selectedTextAttributes = shown.selection
        }
        shown = nil
        super.textDidEndEditing(notification)
        focusChanged?(false)
    }
}

private struct MetalPasscodeInput: NSViewRepresentable {
    let label: String
    let code: String
    let length: Int
    let kind: MetalPasscodeKind
    let masked: Bool
    @Binding var focused: Bool
    let accept: (String) -> Void
    let submit: () -> Void

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeNSView(context: Context) -> MetalPasscodeTextField {
        let input = MetalPasscodeTextField(string: code)
        input.isBezeled = false
        input.drawsBackground = false
        input.focusRingType = .none
        input.usesSingleLineMode = true
        input.textColor = .clear
        input.contentType = masked ? nil : .oneTimeCode
        input.delegate = context.coordinator
        input.focusChanged = { now in context.coordinator.owner.focused = now }
        return input
    }

    func updateNSView(_ input: MetalPasscodeTextField, context: Context) {
        context.coordinator.owner = self
        context.coordinator.show(code, in: input)
        input.isEnabled = context.environment.isEnabled
        input.setAccessibilityLabel(label)
        input.setAccessibilityHelp("\(code.count) of \(length) characters")
        if focused, input.currentEditor() == nil {
            DispatchQueue.main.async { input.window?.makeFirstResponder(input) }
        }
    }

    final class Coordinator: NSObject, NSTextFieldDelegate {
        var owner: MetalPasscodeInput
        init(_ owner: MetalPasscodeInput) { self.owner = owner }

        /// The input holds exactly the accepted code, so a dropped character is never left behind in it.
        func show(_ code: String, in input: MetalPasscodeTextField) {
            guard input.stringValue != code else { return }
            input.stringValue = code
            input.holdAtEnd()
        }

        func controlTextDidChange(_ notification: Notification) {
            guard let input = notification.object as? MetalPasscodeTextField else { return }
            owner.accept(input.stringValue)
            DispatchQueue.main.async { self.show(self.owner.code, in: input) }
        }

        func control(_ control: NSControl, textView: NSTextView, doCommandBy command: Selector) -> Bool {
            if command == #selector(NSResponder.insertNewline(_:)) { owner.submit(); return true }
            // The insertion point stays at the end.
            return NSStringFromSelector(command).hasPrefix("move")
        }
    }
}
#else
private struct MetalPasscodeInput: View {
    let label: String
    let code: String
    let length: Int
    let kind: MetalPasscodeKind
    let masked: Bool
    @Binding var focused: Bool
    let accept: (String) -> Void
    let submit: () -> Void
    @State private var draft = ""
    @FocusState private var editing: Bool

    var body: some View {
        TextField(label, text: $draft)
            .focused($editing)
            .textFieldStyle(.plain)
            .foregroundStyle(.clear)
            .tint(.clear)
            #if os(iOS)
            .keyboardType(kind == .numeric ? .numberPad : .asciiCapable)
            .textContentType(masked ? nil : .oneTimeCode)
            .textInputAutocapitalization(.never)
            #endif
            .autocorrectionDisabled()
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .contentShape(Rectangle())
            .onSubmit(submit)
            .onAppear { draft = code }
            .onChange(of: draft) { _, raw in
                guard raw != code else { return }
                accept(raw)
                // The input holds exactly the accepted code, so a dropped character is never left behind in it.
                DispatchQueue.main.async { if draft != code { draft = code } }
            }
            .onChange(of: code) { _, now in if draft != now { draft = now } }
            .onChange(of: editing) { _, now in focused = now }
            .accessibilityLabel(label)
            .accessibilityValue("\(code.count) of \(length) characters")
    }
}
#endif
