import SwiftUI

// Where content will be, before it arrives.
//
//     0 ms   there, and not seen: a fast load never flashes it
//   300 ms   the shapes fade in on the settle spring, in the field well's sunk look, where the content will stand
//   always   a soft light passes across them, once in 1.6 s
//   arrive   MetalSkeletonSwap: the shapes go and the content fades in on the settle spring, in the same place
// Reduce Motion: no light. The fades stay.
//
// The light is the only clock. It starts when the shapes are seen, and stops when they go, when the app isn't active, and
// under Reduce Motion.

/// A block where something will be: an image, a card, a control.
public struct MetalSkeleton: View {
    private let width: CGFloat?
    private let height: CGFloat

    /// - Parameter width: what the thing will take. Without it the block is as wide as its place.
    public init(width: CGFloat? = nil, height: CGFloat = MetalRecipes.skeleton.points("self.line")) {
        self.width = MetalSkeletonSize.of(width)
        self.height = MetalSkeletonSize.of(height) ?? CGFloat(MetalRecipes.skeleton.points("self.line"))
    }

    public var body: some View {
        MetalSkeletonShape(shape: RoundedRectangle(cornerRadius: MetalRecipes.skeleton.points("self.radius"), style: .continuous))
            .frame(width: width, height: height)
    }
}

/// Lines of text. The last one is shorter, as text is.
public struct MetalSkeletonText: View {
    private let lines: Int
    private let width: CGFloat?

    public init(lines: Int = 3, width: CGFloat? = nil) {
        self.lines = min(100, max(0, lines))
        self.width = MetalSkeletonSize.of(width)
    }

    public var body: some View {
        let recipe = MetalRecipes.skeleton
        MetalSkeletonLines(line: recipe.points("self.line"), gap: recipe.points("self.line-gap"), last: recipe.scalar("self.last")) {
            ForEach(0..<lines, id: \.self) { _ in MetalSkeletonShape(shape: Capsule(style: .continuous)) }
        }
        .frame(width: width)
    }
}

/// A circle where an avatar or a glyph will be.
public struct MetalSkeletonCircle: View {
    private let size: CGFloat

    public init(size: CGFloat = MetalSpace.s32) {
        self.size = MetalSkeletonSize.of(size) ?? CGFloat(MetalSpace.s32)
    }

    public var body: some View {
        MetalSkeletonShape(shape: Circle()).frame(width: size, height: size)
    }
}

/// The shapes while it loads, and the content in the same place once it is here.
///
///     MetalSkeletonSwap(loading: notes == nil, label: "Loading notes") {
///         NoteList(notes ?? [])
///     } fallback: {
///         HStack(alignment: .top, spacing: MetalSpace.s12) { MetalSkeletonCircle(); MetalSkeletonText(lines: 2) }
///     }
///
/// Content that was here from the start just stands there. It fades in only when it took the shapes' place.
public struct MetalSkeletonSwap<Content: View, Shapes: View>: View {
    private let loading: Bool
    private let label: String
    private let content: Content
    private let shapes: Shapes
    @MetalMotionPreference private var reduceMotion

    /// - Parameter label: what is loading, for VoiceOver: "Loading notes".
    public init(loading: Bool, label: String = "Loading", @ViewBuilder content: () -> Content, @ViewBuilder fallback: () -> Shapes) {
        self.loading = loading
        self.label = label
        self.content = content()
        self.shapes = fallback()
    }

    public var body: some View {
        ZStack(alignment: .topLeading) {
            if loading {
                VStack(alignment: .leading, spacing: .zero) { shapes }
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(label.metalWords ?? "Loading")
                    .accessibilityAddTraits(.updatesFrequently)
                    .transition(.asymmetric(insertion: .identity, removal: going))
            } else {
                VStack(alignment: .leading, spacing: .zero) { content }
                    .transition(.asymmetric(insertion: coming, removal: .identity))
            }
        }
    }

    private var coming: AnyTransition { .opacity.animation(MetalMotion.resolve(.settle, reduceMotion: reduceMotion).animation) }
    private var going: AnyTransition { .opacity.animation(.easeOut(duration: MetalMotionTokens.vanish)) }
}

private enum MetalSkeletonSize {
    /// Nothing wider can be drawn, and no screen is that wide.
    static let most: CGFloat = 4_000
    /// A size that can be drawn, or nil when it isn't one.
    static func of(_ size: CGFloat?) -> CGFloat? {
        guard let size, size.isFinite, size >= .zero else { return nil }
        return min(size, most)
    }
}

/// One sunk shape, as large as its place.
private struct MetalSkeletonShape<Outline: InsettableShape>: View {
    let shape: Outline
    @State private var seen = false
    @MetalMotionPreference private var reduceMotion
    @Environment(\.metalSnapshot) private var snapshot

    var body: some View {
        // A still is taken at once, before any wait is over.
        let shown = seen || snapshot
        Color.clear
            .metalObjectRecipe(MetalRecipes.well, part: "self", state: "field", in: shape)
            .overlay { if seen && !reduceMotion { MetalSkeletonSheen().clipShape(shape) } }
            .opacity(shown ? Double.one : .zero)
            .accessibilityHidden(true)
            .task {
                guard !seen else { return }
                try? await Task.sleep(for: .metalWait(MetalRecipes.skeleton.durationSeconds("self.delay")))
                guard !Task.isCancelled else { return }
                withMetalAnimation(.settle, reduceMotion: reduceMotion) { seen = true }
            }
    }
}

/// The light that passes: from just off one side to just off the other, at one speed, over and over.
private struct MetalSkeletonSheen: View {
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.metalColorway) private var colorway
    @State private var appeared = false
    @State private var start = Date()

    /// The web's gradient: it leans ten degrees, and lights the middle three fifths.
    private static let lean = 100.0, from = 0.2, middle = 0.5, to = 0.8

    var body: some View {
        GeometryReader { place in
            TimelineView(.animation(paused: !appeared || scenePhase != .active)) { context in
                light.offset(x: place.size.width * way(at: context.date))
            }
        }
        .allowsHitTesting(false)
        // Light comes from the same side whichever way the words run.
        .metalFromLeft()
        .onAppear { appeared = true; start = Date() }
        .onDisappear { appeared = false }
    }

    /// -1 is off the left side, 1 off the right.
    private func way(at date: Date) -> CGFloat {
        let sweep = MetalRecipes.skeleton.durationSeconds("self.sweep")
        guard sweep > .zero else { return -1 }
        let passes = max(.zero, date.timeIntervalSince(start)) / sweep
        return CGFloat(passes.truncatingRemainder(dividingBy: 1) * 2 - 1)
    }

    private var light: some View {
        let ink = MetalRecipes.skeleton.color("sheen.ink", colorway: MetalRecipeColorway(colorway)) ?? MetalRGBA(255, 255, 255, 0)
        // The same colour with nothing of it: fading to a clear black would leave a grey edge.
        let none = MetalRGBA(ink.red, ink.green, ink.blue, 0)
        let sheen = MetalGradient(angle: Self.lean, stops: [.init(none, Self.from), .init(ink, Self.middle), .init(none, Self.to)])
        return Rectangle().fill(sheen.linearGradient)
    }
}

/// Lines under one another, the last a share of the others' width.
private struct MetalSkeletonLines: Layout {
    let line: CGFloat
    let gap: CGFloat
    let last: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let count = CGFloat(subviews.count)
        return CGSize(width: proposal.width ?? CGFloat(MetalLayout.columnMin), height: max(.zero, count * (line + gap) - gap))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        for (index, view) in subviews.enumerated() {
            let short = subviews.count > 1 && index == subviews.count - 1
            let at = CGPoint(x: bounds.minX, y: bounds.minY + CGFloat(index) * (line + gap))
            view.place(at: at, proposal: ProposedViewSize(width: bounds.width * (short ? last : 1), height: line))
        }
    }
}
