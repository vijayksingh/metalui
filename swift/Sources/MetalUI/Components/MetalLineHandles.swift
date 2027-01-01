import SwiftUI
#if os(macOS)
import AppKit
#endif

// The presence of a drawn line or arrow. A box-like shape (a rectangle, an ellipse, a stroke) has MetalSelectionFrame's
// eight handles. A line is its two ends, so it gets two.
//
//   rest      nothing
//   hover     a soft green halo along the line and a hollow dot at each end, on the part spring
//   selected  the halo stays, and each end is a handle: drag it to move that end
// Reduce Motion: they come and go at once.

/// The two ends of a hovered or selected line, in a canvas's own coordinates.
///
///     MetalLineHandles(from: line.from, to: line.to, state: isSelected ? .selected : isHovered ? .hover : .rest, scale: zoom,
///                      onHandleDrag: { end, point in line.move(end, to: snap(point)) }, onHandleRelease: { _ in clearGuides() })
///
/// Put it inside the transformed canvas, over the line. The halo and the handles keep their size on screen at every `scale`.
/// Only the handles take the pointer, so the line under them is still the host's to hover and press.
public struct MetalLineHandles: View {
    public enum State: Sendable { case rest, hover, selected }
    public enum End: String, CaseIterable, Sendable { case from, to }

    /// The end that is held: where it was, and where the pointer went down.
    private struct Grip {
        let end: End
        let origin: CGPoint
        let start: CGPoint
    }

    private let from: CGPoint
    private let to: CGPoint
    private let state: State
    private let scale: CGFloat
    private let onHandlePress: ((End) -> Void)?
    private let onHandleDrag: ((End, CGPoint) -> Void)?
    private let onHandleRelease: ((End) -> Void)?

    @SwiftUI.State private var grip: Grip?
    @GestureState private var dragging = false
    @SwiftUI.State private var pointed = false
    @Environment(\.metalColorway) private var colorway

    /// - Parameters:
    ///   - scale: the canvas scale, 1 at 100 %.
    ///   - onHandlePress: an end was pressed (selected only).
    ///   - onHandleDrag: where a held end would go, in the same coordinates as `from` and `to`, from the press on. The host
    ///     snaps it and draws the line.
    ///   - onHandleRelease: the end was let go.
    public init(from: CGPoint, to: CGPoint, state: State, scale: CGFloat = 1, onHandlePress: ((End) -> Void)? = nil,
                onHandleDrag: ((End, CGPoint) -> Void)? = nil, onHandleRelease: ((End) -> Void)? = nil) {
        self.from = from
        self.to = to
        self.state = state
        self.scale = scale
        self.onHandlePress = onHandlePress
        self.onHandleDrag = onHandleDrag
        self.onHandleRelease = onHandleRelease
    }

    /// Nothing is drawn more than a thousand times its size, which is what a smaller scale would ask for.
    private var zoom: CGFloat { scale.isFinite && scale > 0 ? max(scale, 0.001) : 1 }
    private var green: Color { (colorway == .graphite ? MetalPresence.guideDark : MetalPresence.guide).color }
    private func ink(_ key: String) -> Color {
        MetalRecipes.connector.color(key, colorway: MetalRecipeColorway(colorway))?.color ?? .clear
    }

    /// A line needs both of its ends to be somewhere.
    public var body: some View {
        if [from.x, from.y, to.x, to.y].allSatisfy(\.isFinite) { chrome }
    }

    private var chrome: some View {
        ZStack(alignment: .topLeading) {
            halo
            ForEach(End.allCases, id: \.self) { end in mark(end) }
        }
        // The system can break a drag off without an end, and a handle can go while it is held.
        .onChange(of: dragging) { _, now in if !now { letGo() } }
        .onDisappear { letGo() }
        .opacity(state == .rest ? Double.zero : Double.one)
        .metalAnimation(.part, value: state == .rest)
        .coordinateSpace(.named(Self.space))
        // Places on a canvas are measured from its left in every language.
        .metalFromLeft()
        .allowsHitTesting(state == .selected)
        .accessibilityHidden(true)
    }

    private static let space = "metal-line-handles"

    private var halo: some View {
        Path { path in
            path.move(to: from)
            path.addLine(to: to)
        }
        .stroke(ink("halo.ink"), style: StrokeStyle(lineWidth: MetalRecipes.connector.points("halo.width") / zoom, lineCap: .round, lineJoin: .round))
        .allowsHitTesting(false)
    }

    @ViewBuilder private func mark(_ end: End) -> some View {
        let point = end == .from ? from : to
        if state == .selected {
            handle(end, at: point).transition(.identity)
        } else {
            dot.position(point).allowsHitTesting(false).transition(.identity)
        }
    }

    private var dot: some View {
        let recipe = MetalRecipes.connector
        return circle(radius: recipe.points("end.size"), fill: ink("end.free-fill"), line: recipe.points("end.ring"))
    }

    private func handle(_ end: End, at point: CGPoint) -> some View {
        let recipe = MetalRecipes.connector
        return circle(radius: recipe.points("handle.size"), fill: ink("handle.fill"), line: recipe.points("handle.line"))
            .shadow(color: MetalLineHandleDrop.ink.color, radius: MetalLineHandleDrop.blur / zoom, x: .zero, y: MetalLineHandleDrop.fall / zoom)
            // As easy to press as a selection frame's handle.
            .contentShape(Circle().inset(by: -CGFloat(MetalPresence.handleHit) / zoom))
            .onHover { hover($0) }
            .onDisappear {
                if pointed { hover(false) }
                if grip?.end == end { letGo() }
            }
            .gesture(drag(end, from: point))
            .position(point)
    }

    private func circle(radius: Double, fill: Color, line: Double) -> some View {
        let size = CGFloat(radius) * 2 / zoom
        return Circle()
            .fill(fill)
            .overlay { Circle().stroke(green, lineWidth: CGFloat(line) / zoom) }
            .frame(width: size, height: size)
    }

    // MARK: Dragging an end

    private func drag(_ end: End, from point: CGPoint) -> some Gesture {
        DragGesture(minimumDistance: .zero, coordinateSpace: .named(Self.space))
            .updating($dragging) { _, held, _ in held = true }
            .onChanged { value in
                // A drag the system broke off never says that it ended, so a new one is told by where it began.
                var origin = point
                if let grip, grip.end == end, grip.start == value.startLocation {
                    origin = grip.origin
                } else {
                    grip = Grip(end: end, origin: point, start: value.startLocation)
                    cursor(held: true)
                    onHandlePress?(end)
                }
                onHandleDrag?(end, CGPoint(x: origin.x + value.translation.width, y: origin.y + value.translation.height))
            }
            .onEnded { _ in letGo() }
    }

    /// Once for each time an end was taken hold of, however it came to be let go.
    private func letGo() {
        guard let end = grip?.end else { return }
        grip = nil
        cursor(held: false)
        onHandleRelease?(end)
    }

    private func hover(_ inside: Bool) {
        pointed = inside
        #if os(macOS)
        guard grip == nil else { return }
        let cursor: NSCursor = inside ? .openHand : .arrow
        cursor.set()
        #endif
    }

    private func cursor(held: Bool) {
        #if os(macOS)
        let cursor: NSCursor = held ? .closedHand : pointed ? .openHand : .arrow
        cursor.set()
        #endif
    }
}

/// The shadow under a handle, which the web writes in its class and not in the recipe. CSS blur is twice SwiftUI's radius.
private enum MetalLineHandleDrop {
    static let fall: CGFloat = 1
    static let blur: CGFloat = 0.75
    static let ink = MetalRGBA(0, 0, 0, 0.2)
}
