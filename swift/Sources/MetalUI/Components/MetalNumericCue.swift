import SwiftUI
#if os(macOS)
import AppKit
#endif

/// Canonical quantity and a presentation unit. Unit conversion never changes the quantity.
public struct MetalNumericCueValue: Equatable, Sendable {
    public var value: Double
    public var unit: String
    public init(value: Double, unit: String) { self.value = value; self.unit = unit }
}

/// The host supplies all conversion factors, display formats and lossless source spellings.
public struct MetalNumericCueUnit {
    public var id: String
    public var label: String
    public var factor: Double
    public var step: Double
    public var smallStep: Double
    public var largeStep: Double
    public var format: (Double) -> String
    public var source: (Double) -> String
    public init(id: String, label: String, factor: Double, step: Double = 1,
                smallStep: Double = 0.1, largeStep: Double = 10,
                format: @escaping (Double) -> String, source: @escaping (Double) -> String) {
        if !(factor.isFinite && factor > 0) { metalWarn("the unit \"\(id)\" needs a positive factor, not \(factor); it counts as 1") }
        self.id = id; self.label = label; self.factor = factor.isFinite && factor > 0 ? factor : 1
        self.step = step; self.smallStep = smallStep; self.largeStep = largeStep
        self.format = format; self.source = source
    }
}

public enum MetalNumericCueCancelReason: Sendable { case escape, external, pointer }

/// A numeric component embedded in text. Its held scale is an instrument, never present at rest.
public struct MetalNumericCue: View {
    private let label: String
    @Binding private var value: MetalNumericCueValue
    private let units: [MetalNumericCueUnit]
    private let bounds: ClosedRange<Double>
    private let footprint: [String]
    private let kind: MetalCueKind
    private let meaning: MetalCueMeaning?
    private let raw: Bool
    private let readOnly: Bool
    private let allowTyping: Bool
    private let hint: Bool
    private let resolved: String?
    private let onOpenPicker: (() -> Void)?
    private let locale: Locale
    private let onBegin: () -> Bool
    private let onSourceChange: (String) -> Void
    private let onCommit: () -> Void
    private let onCancel: (MetalNumericCueCancelReason) -> Void
    @Environment(\.isEnabled) private var enabled
    @Environment(\.metalColorway) private var colorway
    @Environment(\.metalCuePresentation) private var presentation
    @MetalMotionPreference private var reduceMotion
    @FocusState private var focused: Bool
    @State private var typing = false
    @State private var held = false
    @State private var draft = ""
    @State private var initial: MetalNumericCueValue?
    @State private var initialSource: String?
    @State private var expected: MetalNumericCueValue?
    @State private var axis: Axis?
    @State private var lastStop = 0
    /// What a drag comes to before the limits: past one, the amount waits there until the pointer has come back.
    @State private var unheld: Double?
    @State private var blockedDrag = false

    public init(_ label: String, value: Binding<MetalNumericCueValue>, units: [MetalNumericCueUnit],
                in bounds: ClosedRange<Double>, footprint: [String], kind: MetalCueKind = .measurement,
                meaning: MetalCueMeaning? = nil, raw: Bool = false, readOnly: Bool = false, allowTyping: Bool = true,
                locale: Locale = .current, resolved: String? = nil, hint: Bool = true, onOpenPicker: (() -> Void)? = nil, onBegin: @escaping () -> Void = {},
                onSourceChange: @escaping (String) -> Void = { _ in }, onCommit: @escaping () -> Void = {},
                onCancel: @escaping (MetalNumericCueCancelReason) -> Void = { _ in }) {
        self.label = label; _value = value; self.footprint = footprint.isEmpty ? [label] : footprint
        self.units = units.isEmpty ? [Self.plain] : units.metalFirsts { $0.id }; self.bounds = Self.real(bounds)
        self.kind = kind; self.meaning = meaning; self.raw = raw; self.readOnly = readOnly; self.allowTyping = allowTyping; self.locale = locale; self.resolved = resolved; self.hint = hint; self.onOpenPicker = onOpenPicker
        self.onBegin = { onBegin(); return true }; self.onSourceChange = onSourceChange; self.onCommit = onCommit; self.onCancel = onCancel
    }

    /// Source-backed hosts may refuse ownership before any value or source changes.
    public init(_ label: String, value: Binding<MetalNumericCueValue>, units: [MetalNumericCueUnit],
                in bounds: ClosedRange<Double>, footprint: [String], kind: MetalCueKind = .measurement,
                meaning: MetalCueMeaning? = nil, raw: Bool = false, readOnly: Bool = false, allowTyping: Bool = true,
                locale: Locale = .current, resolved: String? = nil, hint: Bool = true, onOpenPicker: (() -> Void)? = nil, onBegin: @escaping () -> Bool,
                onSourceChange: @escaping (String) -> Void = { _ in }, onCommit: @escaping () -> Void = {},
                onCancel: @escaping (MetalNumericCueCancelReason) -> Void = { _ in }) {
        self.label = label; _value = value; self.footprint = footprint.isEmpty ? [label] : footprint
        self.units = units.isEmpty ? [Self.plain] : units.metalFirsts { $0.id }; self.bounds = Self.real(bounds)
        self.kind = kind; self.meaning = meaning; self.raw = raw; self.readOnly = readOnly; self.allowTyping = allowTyping; self.locale = locale; self.resolved = resolved; self.hint = hint; self.onOpenPicker = onOpenPicker
        self.onBegin = onBegin; self.onSourceChange = onSourceChange; self.onCommit = onCommit; self.onCancel = onCancel
    }
    private var unit: MetalNumericCueUnit { units.first { $0.id == value.unit } ?? units[0] }
    private var displayed: Double { (value.value.finite(or: bounds.lowerBound) / unit.factor).metalTidy }
    /// With no unit given the number stands as it is.
    private static var plain: MetalNumericCueUnit {
        MetalNumericCueUnit(id: "", label: "", factor: 1, format: { $0.formatted() }, source: { $0.formatted() })
    }
    private static func real(_ bounds: ClosedRange<Double>) -> ClosedRange<Double> {
        let most = Double(Int32.max)
        // Half of the range may be open: a start past the stand-in for infinity is put in order.
        return metalRange(bounds.lowerBound.finite(or: -most), bounds.upperBound.finite(or: most))
    }
    private var words: String { unit.source(displayed) }
    private var formatted: String { unit.format(displayed) }
    private var mutable: Bool { enabled && !readOnly }
    private var numberFormatter: NumberFormatter {
        let formatter = NumberFormatter(); formatter.locale = locale; formatter.numberStyle = .decimal
        formatter.maximumFractionDigits = 16
        return formatter
    }
    /// With no number there is nothing to turn or type over, so a dash stands in the sentence.
    public var body: some View {
        if value.value.isFinite { cue } else { Text("–").font(.metal(MetalType.content)).accessibilityLabel("\(label), no value") }
    }
    private var cue: some View {
        ZStack(alignment: .leading) {
            // Real font metrics establish the maximum once per layout; no per-frame geometry reads.
            if presentation == .surface || initial != nil {
            ForEach(Array(footprint.enumerated()), id: \.offset) { _, words in
                Text(words).font(.metal(MetalType.content)).monospacedDigit().hidden().accessibilityHidden(true)
                    .padding(.leading, presentation == .documentLine && meaning != nil ? MetalRecipes.button.points("compact.glyph") + MetalCue.urlGap : .zero)
                    .padding(.top, presentation == .documentLine ? .zero : MetalRecipes.button.points("compact.glyph") + MetalSpace.s2)
            }
            }
            MetalCueText(raw ? words : formatted, kind: kind, meaning: meaning, label: hint ? label : "", raw: raw || !mutable)
                .opacity(typing ? .zero : .one)
                .contentShape(Rectangle())
                .contentTransition(reduceMotion ? .opacity : .numericText(value: displayed))
                .metalAnimation(.settle, value: value)
                .onTapGesture { startTyping() }
                .gesture(DragGesture(minimumDistance: MetalSpace.s2)
                    .onChanged { drag($0) }
                    // The last move can come with the release and not before it.
                    .onEnded { last in if held { drag(last) }; if !blockedDrag { commit() }; blockedDrag = false })
            if typing { editor }
        }
        .metalYields(ownHeight: false, hugs: presentation == .documentLine)
        .foregroundStyle(colorway.tokens.ink.color)
        .overlay(alignment: .topLeading) {
            if held {
                MetalTooltipChip(label: resolved.map { "\($0) · − │ \(formatted) │ +" } ?? "−  │  \(formatted)  │  +", shortcut: nil)
                    .offset(y: -(MetalRecipes.button.points("compact.height") + MetalSpace.s2))
                    .allowsHitTesting(false).accessibilityHidden(true)
            }
        }
        .focusable(interactions: .edit).focused($focused)
        .onChange(of: focused) { _, next in if !next { typing = false; commit() } }
        .onKeyPress(phases: .down) { press in handleKey(press) }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label).accessibilityValue(resolved.map { "\(formatted), \($0)" } ?? "\(formatted), \(unit.label)")
        .accessibilityHint("Up and down change the value. Option left and right convert units. Escape cancels.")
        .accessibilityAdjustableAction { direction in
            guard mutable else { return }
            guard begin() else { return }; step(direction == .increment ? 1 : -1, amount: unit.step); commit()
        }
        .help(hint ? "Drag vertically to change, horizontally to convert. Shift steps more; Option steps less. Escape cancels." : "")
        .onChange(of: value) { previous, next in
            if initial != nil, next != expected { cancel(.external) }
            else if typing && previous.unit != next.unit { draft = numberFormatter.string(from: NSNumber(value: displayed)) ?? String(displayed) }
        }
        .onChange(of: enabled) { _, next in if !next { cancel(.external) } }
        .onChange(of: readOnly) { _, next in if next { cancel(.external) } }
    }

    private var editor: some View {
        TextField(label, text: $draft).textFieldStyle(.plain).tint(MetalShared.focus.color)
            .font(.metal(MetalType.content)).monospacedDigit()
            .padding(.top, presentation == .documentLine ? .zero : MetalRecipes.button.points("compact.glyph") + MetalSpace.s2)
            .focused($focused)
            .onChange(of: draft) { _, next in
                guard mutable, let number = numberFormatter.number(from: next)?.doubleValue else { return }
                publish(MetalNumericCueValue(value: number * unit.factor, unit: unit.id))
            }
            .onSubmit { typing = false; focused = false; commit() }
    }
    @discardableResult private func begin() -> Bool {
        guard mutable else { return false }
        if initial != nil { return true }
        guard onBegin() else { return false }
        initial = value; initialSource = words; expected = value
        return true
    }
    private func publish(_ next: MetalNumericCueValue, detent: Bool = false) {
        guard mutable, !blockedDrag, next.value.isFinite, let selected = units.first(where: { $0.id == next.unit }) else { return }
        let accepted = MetalNumericCueValue(value: min(bounds.upperBound, max(bounds.lowerBound, next.value)), unit: next.unit)
        guard accepted != value else { return }
        guard begin() else { return }; expected = accepted; value = accepted
        onSourceChange(selected.source((accepted.value / selected.factor).metalTidy))
        if detent { MetalHaptic.detent.perform() }
    }
    private func commit() {
        let active = initial != nil
        initial = nil; initialSource = nil; expected = nil; held = false; axis = nil; lastStop = 0; unheld = nil
        if active { onCommit() }
    }
    private func cancel(_ reason: MetalNumericCueCancelReason) {
        guard let original = initial else { return }
        let originalSource = initialSource
        let wasHeld = held
        initial = nil; initialSource = nil; expected = nil; held = false; typing = false; focused = false; axis = nil; lastStop = 0; unheld = nil
        if reason != .external {
            value = original
            if let originalSource { onSourceChange(originalSource) }
        }
        blockedDrag = wasHeld; onCancel(reason)
    }
    private func startTyping() {
        guard mutable, allowTyping else { return }
        blockedDrag = false; guard begin() else { return }; draft = numberFormatter.string(from: NSNumber(value: displayed)) ?? String(displayed)
        typing = true; focused = true
    }
    private func step(_ direction: Double, amount: Double) {
        publish(MetalNumericCueValue(value: (value.value + direction * amount * unit.factor).metalTidy, unit: value.unit), detent: true)
    }
    /// To the unit `direction` places along, or, in a drag, that far from the one it began in.
    private func convert(_ direction: Int, from start: String? = nil) {
        guard let index = units.firstIndex(where: { $0.id == start ?? value.unit }) else { return }
        let next = units[min(units.count - 1, max(0, index + direction))]
        publish(MetalNumericCueValue(value: value.value, unit: next.id), detent: true)
    }
    private func drag(_ gesture: DragGesture.Value) {
        guard mutable, !blockedDrag else { return }
        guard begin() else { blockedDrag = true; return }; held = true; typing = false
        let x = gesture.translation.width, y = gesture.translation.height
        if axis == nil { axis = abs(x) > abs(y) ? .horizontal : .vertical }
        let stops: Int
        if axis == .horizontal {
            stops = Int(whole: (Double(x) / Double(MetalSpace.s16)).rounded(.towardZero))
            if stops != lastStop { lastStop = stops; convert(stops, from: initial?.unit) }
        } else {
            stops = Int(whole: (Double(-y) / Double(MetalSpace.s2)).rounded(.towardZero))
            var amount = unit.step
            #if os(macOS)
            if NSEvent.modifierFlags.contains(.shift) { amount = unit.largeStep }
            else if NSEvent.modifierFlags.contains(.option) { amount = unit.smallStep }
            #endif
            let difference = stops - lastStop; lastStop = stops
            guard difference != 0 else { return }
            let next = (unheld ?? value.value) + Double(difference) * amount * unit.factor
            unheld = next
            publish(MetalNumericCueValue(value: next.metalTidy, unit: value.unit), detent: true)
        }
    }
    private func handleKey(_ press: KeyPress) -> KeyPress.Result {
        guard mutable else { return .ignored }
        if !allowTyping, let onOpenPicker, press.key == .return || press.key == .space || (press.key == .downArrow && press.modifiers.contains(.option)) { onOpenPicker(); return .handled }
        if press.key == .escape { cancel(.escape); return .handled }
        if press.modifiers.contains(.option) && (press.key == .leftArrow || press.key == .rightArrow) {
            blockedDrag = false; guard begin() else { return .handled }; convert(press.key == .leftArrow ? -1 : 1); commit(); return .handled
        }
        if press.key == .upArrow || press.key == .downArrow {
            blockedDrag = false; guard begin() else { return .handled }
            step(press.key == .upArrow ? 1 : -1, amount: press.modifiers.contains(.shift) ? unit.largeStep : press.modifiers.contains(.option) ? unit.smallStep : unit.step)
            commit(); return .handled
        }
        if allowTyping && !typing && (press.key == .return || press.key == .space) { startTyping(); return .handled }
        return .ignored
    }
}
