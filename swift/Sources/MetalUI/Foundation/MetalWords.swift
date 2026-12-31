import SwiftUI

/// One view, as wide as its words until its place is narrower. Then the words end in an ellipsis.
///
/// `fixedSize()` measures the same way but never gives way, so a long word lies across whatever comes next.
/// With room to spare the two draw the same thing.
struct MetalYield: Layout {
    enum Room: Equatable {
        /// The width it is offered.
        case offered
        /// The width it is offered, and never more than this.
        case atMost(CGFloat)
        /// For something that floats over its object and may be wider than it: this much, whatever is offered.
        case floating(CGFloat)
    }
    var room = Room.offered
    /// Whether the height is the content's own, or the one it is offered.
    var ownHeight = true
    /// False takes the width it is offered, like any other view.
    var hugs = true
    /// Shortened to less than this, it isn't shown at all: one cut letter says nothing.
    var least = CGFloat.zero

    /// The content's own width, by the height it was asked at.
    typealias Cache = [CGFloat: CGFloat]
    func makeCache(subviews: Subviews) -> Cache { [:] }
    func updateCache(_ cache: inout Cache, subviews: Subviews) { cache = [:] }

    private func offer(_ proposal: ProposedViewSize, to content: LayoutSubview, _ cache: inout Cache) -> ProposedViewSize {
        let height = ownHeight ? nil : proposal.height
        guard hugs else { return ProposedViewSize(width: proposal.width, height: height) }
        let hugged = ProposedViewSize(width: nil, height: height)
        let most: CGFloat?
        switch room {
        case .offered: most = proposal.width
        case .atMost(let limit): most = min(limit, proposal.width ?? limit)
        case .floating(let limit): most = limit
        }
        guard let most, most.isFinite else { return hugged }
        let own = cache[height ?? -1] ?? content.sizeThatFits(hugged).width
        cache[height ?? -1] = own
        // A hair short is rounding, not a tight place.
        guard own > most + 0.01 else { return hugged }
        return ProposedViewSize(width: most < least ? .zero : max(.zero, most), height: height)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout Cache) -> CGSize {
        guard let content = subviews.first else { return .zero }
        let offered = offer(proposal, to: content, &cache), size = content.sizeThatFits(offered)
        return least > .zero && offered.width == .zero ? CGSize(width: .zero, height: size.height) : size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout Cache) {
        guard let content = subviews.first else { return }
        content.place(at: bounds.origin, proposal: offer(proposal, to: content, &cache))
    }

    // A label keeps its baseline, so a row can still line up on it.
    func explicitAlignment(of guide: VerticalAlignment, in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout Cache) -> CGFloat? {
        guard let content = subviews.first, let at = content.dimensions(in: offer(proposal, to: content, &cache))[explicit: guide] else { return nil }
        return bounds.minY + at
    }

    func explicitAlignment(of guide: HorizontalAlignment, in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout Cache) -> CGFloat? {
        guard let content = subviews.first, let at = content.dimensions(in: offer(proposal, to: content, &cache))[explicit: guide] else { return nil }
        return bounds.minX + at
    }
}

extension View {
    /// One line that ends in an ellipsis when its place is narrower than its words. For one view: a slot that may
    /// hold several, or none, keeps its own layout.
    ///
    /// It asks before its stretchy neighbours do. Otherwise a row splits its width evenly and shortens words that fit.
    func metalYields(ownHeight: Bool = true, hugs: Bool = true) -> some View {
        MetalYield(ownHeight: ownHeight, hugs: hugs) { lineLimit(1) }.layoutPriority(hugs ? 1 : 0)
    }

    /// The same, never wider than `most`.
    func metalYields(atMost most: CGFloat, hugs: Bool = true) -> some View {
        MetalYield(room: .atMost(most), hugs: hugs) { lineLimit(1) }.layoutPriority(hugs ? 1 : 0)
    }

    /// Words that matter less than their neighbour's. They take what is left, and go when that is less than `least`.
    func metalYieldsOrGoes(under least: CGFloat = metalFewLetters) -> some View {
        MetalYield(least: least) { lineLimit(1) }.clipped()
    }

    /// A count, or anything else that says nothing once it is shortened: whole, or not there.
    func metalWholeOrGoes() -> some View {
        MetalYield(least: .infinity) { lineLimit(1) }.clipped()
    }

    /// The same for something that floats over its object: it may be wider than the object, but no wider than `most`.
    func metalYields(floating most: CGFloat) -> some View {
        MetalYield(room: .floating(most)) { lineLimit(1) }
    }

    /// A row of controls that scrolls sideways when it has more than fits, inside the shape that holds it.
    /// `words` is for a `MetalStripRow`, where no one item may be wider than the place.
    func metalScrollsWhenTight<S: Shape>(in shape: S, words: Bool = false) -> some View {
        modifier(MetalStripScroll(shape: shape, chosen: Int?.none, words: words))
    }

    /// The same, bringing the chosen item into view.
    func metalScrollsWhenTight<S: Shape, Chosen: Hashable>(in shape: S, showing chosen: Chosen, words: Bool = false) -> some View {
        modifier(MetalStripScroll(shape: shape, chosen: Optional(chosen), words: words))
    }
}

/// About eight letters: the least of a word worth showing.
let metalFewLetters: CGFloat = 64
/// About four letters and an ellipsis: what a row's own words keep beside a long trail.
let metalFewestLetters: CGFloat = 32

private struct MetalStripWidthKey: EnvironmentKey { static let defaultValue = CGFloat.infinity }
private extension EnvironmentValues {
    /// The width of the strip a row is scrolling in, which the scroller itself can't tell it.
    var metalStripWidth: CGFloat {
        get { self[MetalStripWidthKey.self] }
        set { self[MetalStripWidthKey.self] = newValue }
    }
}

/// The items of a strip whose words can be any length: tabs, crumbs, menu words. An item wider than the strip ends
/// in an ellipsis. Scrolled, it would be cut at both ends and never show whole.
struct MetalStripRow<Content: View>: View {
    let spacing: CGFloat
    /// What the strip keeps around the row, both sides together.
    let inset: CGFloat
    let vertical: Bool
    let content: Content
    @Environment(\.metalStripWidth) private var strip

    init(spacing: CGFloat = .zero, inset: CGFloat = .zero, vertical: Bool = false, @ViewBuilder content: () -> Content) {
        self.spacing = spacing; self.inset = inset; self.vertical = vertical; self.content = content()
    }

    var body: some View {
        let layout = vertical ? AnyLayout(VStackLayout(alignment: .leading, spacing: spacing))
            : AnyLayout(MetalStripRowLayout(spacing: spacing, most: strip - inset))
        layout { content }.lineLimit(1)
    }
}

/// An `HStack` that offers each item the whole strip, not a share of it.
private struct MetalStripRowLayout: Layout {
    let spacing: CGFloat
    let most: CGFloat

    static var layoutProperties: LayoutProperties {
        var properties = LayoutProperties()
        properties.stackOrientation = .horizontal
        return properties
    }

    private func sizes(_ width: CGFloat?, _ subviews: Subviews) -> [CGSize] {
        let limit = max(.zero, min(most, width ?? .infinity))
        return subviews.map { item in
            let own = item.sizeThatFits(.unspecified)
            return own.width > limit ? item.sizeThatFits(ProposedViewSize(width: limit, height: nil)) : own
        }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let items = sizes(proposal.width, subviews)
        return CGSize(width: items.map(\.width).reduce(.zero, +) + spacing * CGFloat(max(0, items.count - 1)),
                      height: items.map(\.height).max() ?? .zero)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX
        for (item, size) in zip(subviews, sizes(proposal.width, subviews)) {
            item.place(at: CGPoint(x: x, y: bounds.midY), anchor: .leading, proposal: ProposedViewSize(width: size.width, height: bounds.height))
            x += size.width + spacing
        }
    }
}

/// The row is drawn as it is while it fits. It moves into a scroller only when it doesn't, so an ordinary row
/// keeps its focus, its motion and its place in a rendered picture.
private struct MetalStripScroll<S: Shape, Chosen: Hashable>: ViewModifier {
    let shape: S
    let chosen: Chosen?
    let words: Bool
    @State private var own = CGSize.zero
    @State private var room = CGFloat.infinity
    @MetalMotionPreference private var reduceMotion
    /// Room inside the scroller for what an item draws around itself: its shadow, its focus ring. The scroller's own picture ends at its edge.
    private let edge = CGFloat(MetalSpace.s8)

    func body(content: Content) -> some View {
        let tight = own.width > room + 0.5
        MetalStripRoom(own: tight ? own : nil, words: words) {
            if tight {
                ScrollViewReader { reader in
                    ScrollView(.horizontal, showsIndicators: false) { measured(content).environment(\.metalStripWidth, room).padding(.vertical, edge) }
                        .scrollClipDisabled()
                        .padding(.vertical, -edge)
                        .clipShape(MetalStripClip(shape: shape))
                        .onAppear { if let chosen { reader.scrollTo(chosen, anchor: .center) } }
                        .onChange(of: chosen) { _, now in
                            guard let now else { return }
                            withMetalAnimation(.part, reduceMotion: reduceMotion) { reader.scrollTo(now, anchor: .center) }
                        }
                }
            } else { measured(content) }
            // As wide as the place, however short the row is: the row's own width says nothing about the room it has.
            Color.clear.onGeometryChange(for: CGFloat.self, of: { $0.size.width }) { room = $0 }
                .allowsHitTesting(false).accessibilityHidden(true)
        }
        // Beside something that stretches it is asked first. Otherwise it gets half the row, and scrolls with room to spare.
        .layoutPriority(1)
    }

    private func measured(_ content: Content) -> some View {
        content.fixedSize(horizontal: !words, vertical: true).onGeometryChange(for: CGSize.self, of: { $0.size }) { own = $0 }
    }
}

/// As wide as the row, or its place if that is narrower.
private struct MetalStripRoom: Layout {
    /// The row's own size, once it is inside a scroller and can't say.
    let own: CGSize?
    /// Whether the row is told how wide its place is.
    let words: Bool

    private func offer(_ proposal: ProposedViewSize) -> ProposedViewSize { ProposedViewSize(width: words ? proposal.width : nil, height: nil) }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let size = own ?? subviews.first?.sizeThatFits(offer(proposal)) ?? .zero
        return CGSize(width: min(size.width, max(.zero, proposal.width ?? size.width)), height: size.height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, proposal: own == nil ? offer(proposal) : ProposedViewSize(bounds.size))
        let room = proposal.width.flatMap { $0.isFinite ? max(.zero, $0) : nil } ?? 10_000
        subviews.last?.place(at: bounds.origin, proposal: ProposedViewSize(width: room, height: .zero))
    }
}

/// Cuts at the row's own ends and nothing above or below, where names and focus rings are drawn.
private struct MetalStripClip<S: Shape>: Shape {
    let shape: S
    func path(in rect: CGRect) -> Path {
        var path = shape.path(in: rect)
        path.addRect(CGRect(x: rect.minX, y: rect.minY - 400, width: rect.width, height: 400))
        path.addRect(CGRect(x: rect.minX, y: rect.maxY, width: rect.width, height: 400))
        return path
    }
}

extension View {
    /// Its own height, until that is more than `limit` or more than its place has: then it scrolls, and what is around
    /// it stays put. `gap` is the space above it, which goes when there is nothing in it; `room` is what a focus ring
    /// or a shadow may draw past its edges.
    func metalScrollsWhenTall(atMost limit: CGFloat, gap: CGFloat = .zero, room: CGFloat = .zero) -> some View {
        MetalTall(limit: limit, gap: gap, room: room, content: self)
    }
}

private struct MetalTall<Content: View>: View {
    let limit: CGFloat
    let gap: CGFloat
    let room: CGFloat
    let content: Content
    @State private var whole = CGFloat.zero
    @State private var shown = CGFloat.zero
    @Environment(\.metalSnapshot) private var snapshot

    var body: some View {
        // While all of it shows, nothing scrolls and nothing is cut: a list a field opens, or a shadow, may pass the edge.
        let tall = whole > shown + 0.5
        MetalTallLayout(limit: limit, gap: gap) {
            // A still can't draw what is inside a scroll view.
            if snapshot { content }
            else {
                ScrollView {
                    content.frame(maxWidth: .infinity, alignment: .leading)
                        .onGeometryChange(for: CGFloat.self, of: { $0.size.height }) { whole = $0 }
                }
                .scrollDisabled(!tall)
                .scrollClipDisabled()
                .onGeometryChange(for: CGFloat.self, of: { $0.size.height }) { shown = $0 }
                .clipShape(MetalTallClip(room: tall ? room : 400))
            }
        }
    }
}

private struct MetalTallClip: Shape {
    let room: CGFloat
    func path(in rect: CGRect) -> Path { Path(rect.insetBy(dx: -room, dy: -room)) }
}

private struct MetalTallLayout: Layout {
    let limit: CGFloat
    let gap: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let body = subviews.first else { return .zero }
        let whole = body.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil))
        guard whole.height > .zero else { return CGSize(width: whole.width, height: .zero) }
        return CGSize(width: whole.width, height: min(whole.height + gap, limit, max(proposal.height ?? .infinity, .zero)))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let height = max(bounds.height - gap, .zero)
        subviews.first?.place(at: CGPoint(x: bounds.minX, y: bounds.maxY - height), proposal: ProposedViewSize(width: bounds.width, height: height))
    }
}
