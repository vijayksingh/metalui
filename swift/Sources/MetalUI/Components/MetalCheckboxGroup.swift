import SwiftUI

/* ─────────────────────────────────────────────────────────
 * CHECKBOX GROUP, in step with checkbox-group.tsx
 *
 *   rows      the row-size checkbox beside its label; the whole row is pressed
 *   parent    optional: ticks or clears every row. Some ticked shows a dash, and the dash bends into the tick
 *   cascade   the parent ticks the rows from the top, one every 30 ms: each key goes dark in turn and its pen draws
 *   clear     every tick withdraws together. Letting go is quicker than taking
 *   keys      each checkbox is a stop, and Space ticks it
 * Reduce Motion: no cascade; ticks and the dash are whole at once.
 * ───────────────────────────────────────────────────────── */

/// Several independent choices in a form, with an optional row that ticks them all.
public struct MetalCheckboxGroup: View {
    private let label: String
    private let options: [(value: String, label: String)]
    @Binding private var selection: Set<String>
    private let all: String?
    private let unavailable: Set<String>
    /// What was ticked row by row. Pressing a cleared parent brings it back before it ticks everything.
    @State private var byHand: Set<String>
    /// Each row's turn in a cascade, by value.
    @State private var turns: [String: Int] = [:]
    @Environment(\.metalFieldInvalid) private var fieldInvalid
    @Environment(\.metalFieldWords) private var fieldWords

    /// - Parameters:
    ///   - label: names the group for a screen reader. A form field or a fieldset around it does that too.
    ///   - all: the label of a first row that ticks or clears the others.
    ///   - disabled: the values that can't be changed. The parent leaves them as they are.
    public init(_ label: String = "", options: [(value: String, label: String)], selection: Binding<Set<String>>, all: String? = nil,
                disabled: Set<String> = []) {
        self.label = label
        self.options = options
        self._selection = selection
        self.all = all
        self.unavailable = disabled
        _byHand = State(initialValue: selection.wrappedValue)
    }

    private var values: Set<String> { Set(options.map { $0.value }) }

    public var body: some View {
        let recipe = MetalRecipes.checkboxGroup
        VStack(alignment: .leading, spacing: recipe.points("self.gap")) {
            if let all { parent(all) }
            ForEach(options.metalApart { $0.value }) { entry in
                item(entry.element.value, entry.element.label)
            }
        }
        .accessibilityElement(children: .contain)
        .metalFieldName(label)
        .accessibilityHint(metalFieldHint(fieldWords, invalid: fieldInvalid))
    }

    private func parent(_ words: String) -> some View {
        let values = self.values
        let ticked = selection.intersection(values)
        let whole = !values.isEmpty && ticked == values
        return MetalCheckRow(label: words, on: whole, mixed: !ticked.isEmpty && !whole, inset: .zero, turn: 0, press: tickAll)
            .disabled(values.isSubset(of: unavailable))
    }

    private func item(_ value: String, _ words: String) -> some View {
        let inset: Double = all == nil ? .zero : MetalRecipes.checkboxGroup.points("self.indent")
        return MetalCheckRow(label: words, on: selection.contains(value), mixed: false, inset: inset, turn: turns[value] ?? 0) { tick(value) }
            .disabled(unavailable.contains(value))
    }

    private func tick(_ value: String) {
        var next = selection
        if next.contains(value) { next.remove(value) } else { next.insert(value) }
        turns = [:]
        byHand = next
        selection = next
    }

    /// Some ticked: all of them. All of them: none. None: what was ticked by hand, or all.
    private func tickAll() {
        let values = self.values
        let now = selection.intersection(values)
        let fixed = now.intersection(unavailable)
        let most = values.subtracting(unavailable).union(fixed)
        let mine = byHand.intersection(values).subtracting(unavailable).union(fixed)
        let next: Set<String>
        if now == most { next = fixed }
        else if now == fixed, mine != fixed { next = mine }
        else { next = most }

        // Two or more at once come in from the top, one after another.
        let fresh = options.map { $0.value }.metalFirsts { $0 }.filter { next.contains($0) && !now.contains($0) }
        var order: [String: Int] = [:]
        if fresh.count > 1 {
            for (index, value) in fresh.enumerated() { order[value] = index }
        }
        turns = order
        // A value the group doesn't list isn't its to clear.
        selection = selection.subtracting(values).union(next)
        // The turns are for this press alone. A change the host makes once the last row has landed comes at once.
        let wait = Double(order.count) * MetalRecipes.checkboxGroup.durationSeconds("self.cascade") + MetalMotionTokens.appear
        Task { @MainActor in
            try? await Task.sleep(for: .metalWait(wait))
            if turns == order { turns = [:] }
        }
    }
}

/// One checkbox and its words. The checkbox keeps the keyboard and the ring; the press belongs to the whole row.
private struct MetalCheckRow: View {
    let label: String
    let on: Bool
    let mixed: Bool
    let inset: Double
    /// Its place in the cascade, from 0.
    let turn: Int
    let press: () -> Void
    /// What the checkbox shows. In a cascade it comes a little after `on`.
    @State private var shown: Bool
    @State private var changes = 0
    @State private var hovering = false
    @State private var pressed = false
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway
    @MetalMotionPreference private var reduceMotion

    init(label: String, on: Bool, mixed: Bool, inset: Double, turn: Int, press: @escaping () -> Void) {
        self.label = label
        self.on = on
        self.mixed = mixed
        self.inset = inset
        self.turn = turn
        self.press = press
        _shown = State(initialValue: on)
    }

    private var recipe: MetalObjectRecipe { MetalRecipes.checkboxGroup }

    var body: some View {
        HStack(spacing: recipe.points("row.gap")) {
            box
            if let words = label.metalWords { name(words) }
        }
        .frame(minHeight: recipe.points("row.height"))
        .padding(.leading, inset)
        .overlay { target }
        .onHover { hovering = $0 }
        // One thing to a screen reader, as large as the row.
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label)
        .accessibilityValue(mixed ? "Mixed" : on ? "Checked" : "Not checked")
        .accessibilityAddTraits(.isToggle)
        .accessibilityAction { if isEnabled { press() } }
        .onChange(of: on) { _, now in land(now) }
    }

    private var box: some View {
        MetalDimple(isOn: Binding(get: { shown }, set: { _ in press() }), mixed: mixed, size: .row, label: label)
            .environment(\.metalDimpleRow, MetalDimpleRow(hovering: hovering && isEnabled, pressed: pressed && isEnabled))
    }

    private func name(_ words: String) -> some View {
        Text(words)
            .metalType(MetalType.ui)
            .foregroundStyle(colorway.tokens.ink.color)
            .fixedSize(horizontal: false, vertical: true)
            // The checkbox dims itself.
            .opacity(isEnabled ? Double.one : recipe.scalar("self.disabled"))
            .accessibilityHidden(true)
    }

    /// Over the whole row, the checkbox too, so a press anywhere on it is the same press.
    private var target: some View {
        Button(action: press) { Color.clear.contentShape(Rectangle()) }
            .buttonStyle(MetalPressReport { pressed = $0 })
            .focusable(false)
            .accessibilityHidden(true)
    }

    private func land(_ now: Bool) {
        changes += 1
        let wait = Double(turn) * recipe.durationSeconds("self.cascade")
        guard now, wait > .zero, !reduceMotion else { shown = now; return }
        let this = changes
        DispatchQueue.main.asyncAfter(deadline: .now() + wait) { if changes == this { shown = true } }
    }
}

// MARK: A checkbox in a row

/// What the row around a checkbox tells it, where the whole row is the target: it is pointed at, or held down.
struct MetalDimpleRow: Equatable {
    var hovering = false
    var pressed = false
}
private struct MetalDimpleRowKey: EnvironmentKey { static let defaultValue = MetalDimpleRow() }
extension EnvironmentValues {
    var metalDimpleRow: MetalDimpleRow {
        get { self[MetalDimpleRowKey.self] }
        set { self[MetalDimpleRowKey.self] = newValue }
    }
}

/// A button that draws only its label, and says when it goes down and comes up. Dragging off counts as coming up.
struct MetalPressReport: ButtonStyle {
    let report: (Bool) -> Void

    init(_ report: @escaping (Bool) -> Void) { self.report = report }

    func makeBody(configuration: Configuration) -> some View {
        configuration.label.onChange(of: configuration.isPressed) { _, now in report(now) }
    }
}
