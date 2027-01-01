import SwiftUI

// Moving through pages of results.
//
//   rest     the switcher's sunk track: previous, page numbers, next
//   choose   the raised thumb glides to the new page on the chrome spring, and the numbers change at once
//   long     the first and last pages, the current one and its neighbours; quiet ellipses between
//   ends     previous is disabled on the first page, next on the last
// Reduce Motion: the thumb moves at once.

/// One key of the row, or a gap in it.
private enum MetalPageKey: Hashable {
    case previous, next
    case page(Int)
    /// Pages that are folded away, before the current one or after it.
    case before, after
}

/// Page numbers with a key at each end. A long range folds: a million pages take no more room than ten.
///
///     MetalPagination(page: $page, count: 12)
public struct MetalPagination: View {
    @Binding private var page: Int
    private let count: Int
    private let siblings: Int
    private let label: String
    @State private var previousActs = 0
    @State private var nextActs = 0
    @FocusState private var focused: MetalPageKey?
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.layoutDirection) private var direction

    /// - Parameters:
    ///   - page: the page shown, from 1. One past the end shows as the last, and pressing that one goes there.
    ///   - count: how many pages there are.
    ///   - siblings: how many pages are shown on each side of the current one.
    public init(page: Binding<Int>, count: Int, siblings: Int = 1, accessibilityLabel: String = "Pagination") {
        self._page = page
        self.count = min(max(0, count), Self.most)
        self.siblings = min(max(0, siblings), Self.mostBeside)
        self.label = accessibilityLabel
    }

    /// Arithmetic on a page can still add to this.
    private static let most = 1_000_000_000_000_000
    private static let mostBeside = 20

    /// The page shown: the host's, held to the pages there are.
    private var here: Int { min(max(1, page), max(1, count)) }

    /// The pages to show, and the gaps between them.
    private var shown: [MetalPageKey] {
        guard count > 1 else { return [.page(1)] }
        let here = self.here
        let low = max(2, here - siblings), high = min(count - 1, here + siblings)
        var keys: [MetalPageKey] = [.page(1)]
        // A gap of one page shows that page: it takes no more room than the ellipsis.
        if low > 2 { keys.append(low == 3 ? .page(2) : .before) }
        if low <= high { for p in low...high { keys.append(.page(p)) } }
        if high < count - 1 { keys.append(high == count - 2 ? .page(count - 1) : .after) }
        keys.append(.page(count))
        return keys
    }

    public var body: some View {
        let recipe = MetalRecipes.switcher
        let corner = CGFloat(recipe.points("option.height-regular") / 2 + recipe.points("self.pad"))
        let track = RoundedRectangle(cornerRadius: corner, style: .continuous)
        HStack(spacing: .zero) {
            previousKey
            ForEach(shown, id: \.self) { key in cell(key) }
            nextKey
        }
        .backgroundPreferenceValue(MetalPageHere.self) { anchor in MetalPageThumb(anchor: anchor, page: here) }
        .padding(recipe.points("self.pad"))
        .metalScrollsWhenTight(in: track, showing: MetalPageKey.page(here))
        .metalObjectRecipe(recipe, part: "self", in: track)
        .opacity(isEnabled ? Double.one : recipe.scalar("option.disabled"))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    private var previousKey: some View {
        MetalPageCell(name: "Previous page", key: .previous, on: false, able: here > 1, focus: $focused, press: { previousActs += 1; go(here - 1) }) {
            arrow(previousActs, left: direction != .rightToLeft)
        }
    }

    private var nextKey: some View {
        MetalPageCell(name: "Next page", key: .next, on: false, able: here < count, focus: $focused, press: { nextActs += 1; go(here + 1) }) {
            arrow(nextActs, left: direction == .rightToLeft)
        }
    }

    /// The chevron points down at rest: a quarter turn makes it point along the row.
    private func arrow(_ acts: Int, left: Bool) -> some View {
        MetalIcon(.chevron, size: MetalRecipes.pagination.points("arrow.size"), act: acts)
            .rotationEffect(.degrees(left ? 90 : -90))
    }

    @ViewBuilder private func cell(_ key: MetalPageKey) -> some View {
        if case .page(let p) = key {
            MetalPageCell(name: "Page \(p)", key: key, on: p == here, able: true, focus: $focused, press: { go(p) }) {
                Text(verbatim: String(p)).monospacedDigit()
            }
        } else {
            MetalPageGap()
        }
    }

    private func go(_ p: Int) {
        guard p >= 1, p <= count, p != page else { return }
        // The arrow is about to be disabled under the keyboard. It goes to the page it arrived at.
        if focused == .previous && p == 1 || focused == .next && p == count { focused = .page(p) }
        page = p
    }
}

private struct MetalPageHere: PreferenceKey {
    static let defaultValue: Anchor<CGRect>? = nil
    static func reduce(value: inout Anchor<CGRect>?, nextValue: () -> Anchor<CGRect>?) { value = value ?? nextValue() }
}

/// The switcher's raised thumb, under the numbers. It is one thing with a place of its own, so it can travel while the
/// numbers around it change.
private struct MetalPageThumb: View {
    let anchor: Anchor<CGRect>?
    let page: Int
    @MetalMotionPreference private var reduceMotion

    var body: some View {
        GeometryReader { place in
            if let anchor { thumb(place[anchor]) }
        }
        // Measured from the left, so it is drawn from the left.
        .metalFromLeft()
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private func thumb(_ at: CGRect) -> some View {
        Color.clear
            .frame(width: at.width, height: at.height)
            .metalObjectRecipe(MetalRecipes.switcher, part: "thumb", in: Capsule(style: .continuous))
            .offset(x: at.minX, y: at.minY)
            .animation(reduceMotion ? nil : MetalSprings.chrome.animation, value: page)
    }
}

private struct MetalPageCell<Face: View>: View {
    let name: String
    let key: MetalPageKey
    let on: Bool
    let able: Bool
    let focus: FocusState<MetalPageKey?>.Binding
    let press: () -> Void
    let face: Face
    @State private var hovering = false
    @Environment(\.metalColorway) private var colorway
    @Environment(\.isEnabled) private var isEnabled

    init(name: String, key: MetalPageKey, on: Bool, able: Bool, focus: FocusState<MetalPageKey?>.Binding,
         press: @escaping () -> Void, @ViewBuilder face: () -> Face) {
        self.name = name
        self.key = key
        self.on = on
        self.able = able
        self.focus = focus
        self.press = press
        self.face = face()
    }

    var body: some View {
        let recipe = MetalRecipes.switcher
        let lit = on || (hovering && able && isEnabled)
        let ink = recipe.color(lit ? "option.ink-on" : "option.ink", colorway: MetalRecipeColorway(colorway)) ?? colorway.tokens.ink
        Button(action: press) {
            face
                .font(recipe.font("option.font"))
                .tracking(recipe.tracking("option.tracking", size: recipe.fontSize("option.font")))
                .foregroundStyle(ink.color)
                .padding(.horizontal, recipe.points("option.pad-x"))
                .frame(minWidth: MetalRecipes.pagination.points("page.min-width"))
                .frame(height: recipe.points("option.height-regular"))
                .contentShape(Capsule())
        }
        .buttonStyle(MetalPagePress(hovering: hovering && able && isEnabled))
        .metalKeyboardStop(able, press: press)
        .focused(focus, equals: key)
        .focusEffectDisabled()
        .overlay { if focus.wrappedValue == key && able && isEnabled { ring } }
        .anchorPreference(key: MetalPageHere.self, value: .bounds) { on ? $0 : nil }
        .onHover { hovering = $0 }
        .disabled(!able)
        // The whole row dims by itself.
        .opacity(able || !isEnabled ? Double.one : recipe.scalar("option.disabled"))
        .accessibilityLabel(name)
        .accessibilityAddTraits(on ? [.isSelected] : [])
    }

    /// Inside the key, as the switcher's: the keys stand side by side.
    private var ring: some View {
        let recipe = MetalRecipes.switcher
        let width = recipe.points("option.focus-width"), corner = recipe.points("option.height-regular") / 2
        return MetalRounded(radius: corner).inset(by: width / 2)
            .stroke(MetalShared.focus.color, lineWidth: width)
            .allowsHitTesting(false)
    }
}

/// The glyph inside plays from its key's own hover and press.
private struct MetalPagePress: ButtonStyle {
    let hovering: Bool
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .metalIconInteraction(MetalIconInteraction(isHovered: hovering, isPressed: configuration.isPressed))
    }
}

private struct MetalPageGap: View {
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let recipe = MetalRecipes.switcher
        Text(verbatim: "…")
            .font(recipe.font("option.font"))
            .foregroundStyle(colorway.tokens.ink3.color)
            .frame(minWidth: MetalRecipes.pagination.points("page.min-width"))
            .frame(height: recipe.points("option.height-regular"))
            .accessibilityHidden(true)
    }
}
