#if os(macOS)
import AppKit
#endif
import SwiftUI

// Two places side by side, or one over the other, with a divider you can move.
//
//   rest      a hairline with a small raised grip at its middle, the switch's thumb
//   hover     the grip lifts, and the cursor says which way it moves
//   drag      the panes follow the pointer one to one. Nothing springs while it is held
//   let go    near the usual size it snaps there on the part spring, a detent. Under its minimum it goes back to it. A pane
//             that can shut does so from half its minimum
//   keys      on the divider, an arrow steps 8 on the settle spring, Home and End go to the limits (Home shuts a pane that
//             can), Return goes back to the usual size
//   twice     a double click goes back to the usual size
// Reduce Motion: snaps and steps land at once.
//
// The same layout on both platforms. It places the panes and the divider from one number, so they move as one.

/// Two places whose balance a person changes: a list beside its details, an editor over its preview.
///
///     MetalSplitPane("Resize the notes", size: $share, min: 20, max: 70, collapsible: true) {
///         NoteList()
///     } second: {
///         NoteDetail()
///     }
///
/// Sizes are the first pane's share of the whole, in percent. A pane cuts what doesn't fit, so give a long one a
/// `MetalScrollArea`.
public struct MetalSplitPane<First: View, Second: View>: View {
    private let label: String
    private let axis: Axis
    private let size: Binding<Double>?
    private let least: Double
    private let most: Double
    /// The usual size: where the detent is, and where Return and a double click go.
    private let home: Double
    private let collapsible: Bool
    private let first: First
    private let second: Second

    /// A hand on the divider: how far from the line it took hold, and whether it has moved.
    private struct Hold { var from: CGFloat; var moved: Bool }

    @State private var own: Double
    @State private var place = CGSize.zero
    @State private var hold: Hold?
    @State private var hovering = false
    @GestureState private var held = false
    @FocusState private var focused: Bool
    @ObservedObject private var input = MetalInput.shared
    @MetalMotionPreference private var reduceMotion
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.layoutDirection) private var direction
    @Environment(\.metalKeyboardReach) private var reach

    /// - Parameters:
    ///   - label: what the divider is called: "Resize the sidebar".
    ///   - axis: side by side (horizontal), or the first over the second.
    ///   - size: the first pane's share in percent, when the host keeps it. Without it the pane keeps its own, from `defaultSize`.
    ///   - min: the first pane's smallest share, and `max` its largest. They work in either order.
    ///   - collapsible: the first pane can be shut, by dragging it past half its minimum or with Home. `defaultSize: 0` starts it shut.
    public init(_ label: String = "Resize the panes", axis: Axis = .horizontal, size: Binding<Double>? = nil, defaultSize: Double = 30,
                min: Double = 15, max: Double = 85, collapsible: Bool = false,
                @ViewBuilder first: () -> First, @ViewBuilder second: () -> Second) {
        let usual = 30.0
        let ends = metalRange(min.finite(or: 15).within(0, 100), max.finite(or: 85).within(0, 100))
        // One that starts shut goes back to the usual share.
        let shut = collapsible && defaultSize == 0
        let home = (shut ? usual : defaultSize.finite(or: usual)).within(ends.lowerBound, ends.upperBound)
        self.label = label
        self.axis = axis
        self.size = size
        self.least = ends.lowerBound
        self.most = ends.upperBound
        self.home = home
        self.collapsible = collapsible
        self.first = first()
        self.second = second()
        _own = State(initialValue: shut ? 0 : home)
    }

    private var current: Double { (size?.wrappedValue ?? own).finite(or: own).within(0, most) }
    private var extent: CGFloat { axis == .horizontal ? place.width : place.height }

    public var body: some View {
        let shut = current <= 0
        MetalSplitPaneLayout(share: current, axis: axis, hit: MetalRecipes.splitPane.points("divider.hit")) {
            pane(first)
                // What is folded away can't be reached.
                .environment(\.metalKeyboardReach, reach && !shut)
                .allowsHitTesting(!shut)
                .accessibilityHidden(shut)
            pane(second)
            divider
        }
        .onGeometryChange(for: CGSize.self, of: { $0.size }) { place = $0 }
        .coordinateSpace(.named(MetalSplitPaneMetrics.space))
        // It also ends when something takes the drag away, which no gesture says.
        .onChange(of: held) { _, now in if !now { letGo() } }
    }

    private func pane<Inside: View>(_ inside: Inside) -> some View {
        VStack(alignment: .leading, spacing: .zero) { inside }
            .frame(minWidth: .zero, maxWidth: .infinity, minHeight: .zero, maxHeight: .infinity, alignment: .topLeading)
            .clipped()
    }

    private var divider: some View {
        MetalSplitPaneDivider(axis: axis, hovering: hovering && isEnabled, held: hold != nil)
            .contentShape(Rectangle())
            .metalFocusRing(focused && isEnabled && input.byKey, radius: MetalShared.zero)
            .onContinuousHover { phase in point(phase) }
            #if os(macOS)
            // Taken away under the pointer, it can't put the arrow back later.
            .onDisappear { if hovering || hold != nil { NSCursor.arrow.set() } }
            #endif
            .focusable(isEnabled && reach)
            .focusEffectDisabled()
            .focused($focused)
            .onKeyPress(phases: [.down, .repeat]) { press in key(press) }
            .gesture(drag)
            .simultaneousGesture(TapGesture(count: 2).onEnded { set(home, on: .part) })
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(label)
            .accessibilityValue("\(Int(whole: current)) percent")
            .accessibilityAdjustableAction { way in
                switch way {
                case .increment: step(1)
                case .decrement: step(-1)
                @unknown default: break
                }
            }
    }

    // MARK: Moving it

    private func set(_ share: Double, on spring: MetalSpringClass? = nil) {
        // A pane with no size yet has no shares to give.
        guard share.isFinite, isEnabled else { return }
        let next = (share.within(0, most) * 10).rounded() / 10
        guard let spring, !reduceMotion else { store(next); return }
        withAnimation(spring.spring.animation) { store(next) }
    }

    private func store(_ share: Double) {
        if let size { size.wrappedValue = share } else { own = share }
    }

    /// One step of the keys: 1 gives the first pane more room, -1 less.
    private func step(_ way: Double) {
        guard extent > .zero else { return }
        let stride = MetalRecipes.splitPane.points("self.step") / Double(extent) * 100
        let now = current
        if way > 0 {
            // Out of shut, it opens to the least it can be.
            set(now <= 0 ? least : now + stride, on: .settle)
        } else if now > least {
            set(Swift.max(least, now - stride), on: .settle)
        } else {
            set(collapsible ? 0 : least, on: .settle)
        }
    }

    private func key(_ press: KeyPress) -> KeyPress.Result {
        guard press.modifiers.isDisjoint(with: [.command, .control, .option]) else { return .ignored }
        input.used(key: true)
        let right = Double(direction.metalRight)
        switch press.key {
        case .leftArrow where axis == .horizontal: step(-right)
        case .rightArrow where axis == .horizontal: step(right)
        case .upArrow where axis == .vertical: step(-1)
        case .downArrow where axis == .vertical: step(1)
        case .home: set(collapsible ? 0 : least, on: .settle)
        case .end: set(most, on: .settle)
        case .return: set(home, on: .part)
        default: return .ignored
        }
        return .handled
    }

    // MARK: The pointer

    private var drag: some Gesture {
        DragGesture(minimumDistance: .zero, coordinateSpace: .named(MetalSplitPaneMetrics.space))
            .updating($held) { _, held, _ in held = true }
            .onChanged { gesture in follow(gesture) }
    }

    /// Where a point is along the way, from the first pane's own side. Places are measured from the left in every script.
    private func along(_ point: CGPoint) -> CGFloat {
        guard axis == .horizontal else { return point.y }
        return direction == .rightToLeft ? extent - point.x : point.x
    }

    private func follow(_ gesture: DragGesture.Value) {
        guard isEnabled, extent > .zero else { return }
        let line = extent * CGFloat(current / 100)
        // Taking hold doesn't move it: the line keeps its distance from the hand.
        let from = hold?.from ?? along(gesture.startLocation) - line
        if hold == nil {
            focused = true
            input.used(key: false)
        }
        let moved = (hold?.moved ?? false) || gesture.translation != .zero
        hold = Hold(from: from, moved: moved)
        guard moved else { return }
        let share = Double((along(gesture.location) - from) / extent) * 100
        set(share.within(collapsible ? 0 : least, most))
    }

    private func letGo() {
        guard let hold else { return }
        self.hold = nil
        #if os(macOS)
        if !hovering { NSCursor.arrow.set() }
        #endif
        guard hold.moved else { return }
        let now = current
        if collapsible && now < least / 2 {
            set(0, on: .part)
        } else if now < least {
            set(least, on: .part)
        } else if now != home && abs(now - home) <= MetalRecipes.splitPane.points("self.detent") {
            set(home, on: .part)
            MetalHaptic.detent.perform()
        }
    }

    private func point(_ phase: HoverPhase) {
        switch phase {
        case .active:
            hovering = true
            #if os(macOS)
            if isEnabled { (axis == .horizontal ? NSCursor.resizeLeftRight : NSCursor.resizeUpDown).set() }
            #endif
        case .ended:
            hovering = false
            #if os(macOS)
            if hold == nil { NSCursor.arrow.set() }
            #endif
        }
    }
}

private enum MetalSplitPaneMetrics {
    /// A pane inside a pane finds its own: the nearest with the name.
    static let space = "metalui.split-pane"
    /// The grip under the pointer, and in the hand. The web's own values.
    static let lifted: CGFloat = 1.1, gripped: CGFloat = 0.95
}

/// The hairline and its grip, in the middle of the strip that can be taken hold of.
private struct MetalSplitPaneDivider: View {
    let axis: Axis
    let hovering: Bool
    let held: Bool
    @MetalMotionPreference private var reduceMotion
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let upright = axis == .horizontal
        ZStack(alignment: upright ? .leading : .top) {
            line(upright)
            grip(upright)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private func line(_ upright: Bool) -> some View {
        let recipe = MetalRecipes.splitPane
        let thickness = CGFloat(recipe.points("divider.line"))
        // It starts where the second pane does.
        let middle = CGFloat(recipe.points("divider.hit")) / 2
        return Rectangle()
            .fill(colorway.tokens.rule.color)
            .frame(width: upright ? thickness : nil, height: upright ? nil : thickness)
            .offset(x: upright ? middle : .zero, y: upright ? .zero : middle)
    }

    private func grip(_ upright: Bool) -> some View {
        let recipe = MetalRecipes.splitPane
        let long = CGFloat(recipe.points("grip.length")), short = CGFloat(recipe.points("grip.thickness"))
        let scale: CGFloat = held ? MetalSplitPaneMetrics.gripped : hovering ? MetalSplitPaneMetrics.lifted : 1
        return Color.clear
            .frame(width: upright ? short : long, height: upright ? long : short)
            .metalObjectRecipe(MetalRecipes.`switch`, part: "thumb", in: Capsule(style: .continuous))
            .scaleEffect(scale)
            .animation(reduceMotion ? nil : MetalSprings.settle.animation, value: scale)
    }
}

/// Places the first pane, the second, and the divider over the line between them. The share is what moves, so an
/// overshoot is held to the place and no pane is ever narrower than nothing.
private struct MetalSplitPaneLayout: Layout {
    /// The first pane's share, in percent.
    var share: Double
    let axis: Axis
    let hit: CGFloat

    var animatableData: Double {
        get { share }
        set { share = newValue }
    }

    private var part: CGFloat { CGFloat(share.within(0, 100) / 100) }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        if let width = proposal.width, let height = proposal.height { return CGSize(width: width, height: height) }
        // Asked for its own size, it is as large as the panes want to be.
        var across = CGFloat.zero, down = CGFloat.zero
        for (index, pane) in subviews.prefix(2).enumerated() {
            var width = proposal.width
            if axis == .horizontal, let whole = width, whole.isFinite { width = whole * (index == 0 ? part : 1 - part) }
            let size = pane.sizeThatFits(ProposedViewSize(width: width, height: nil))
            across = axis == .horizontal ? across + size.width : max(across, size.width)
            down = axis == .horizontal ? max(down, size.height) : down + size.height
        }
        return CGSize(width: proposal.width ?? across, height: proposal.height ?? down)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let extent = axis == .horizontal ? bounds.width : bounds.height
        // On half a point, so the hairline stays sharp while it moves.
        let line = (extent * part * 2).rounded() / 2
        for (index, view) in subviews.enumerated() {
            switch index {
            case 0: put(view, at: .zero, length: line, in: bounds)
            case 1: put(view, at: line, length: extent - line, in: bounds)
            case 2: put(view, at: line - hit / 2, length: hit, in: bounds)
            default: break
            }
        }
    }

    private func put(_ view: LayoutSubview, at start: CGFloat, length: CGFloat, in bounds: CGRect) {
        let long = max(CGFloat.zero, length)
        if axis == .horizontal {
            view.place(at: CGPoint(x: bounds.minX + start, y: bounds.minY), proposal: ProposedViewSize(width: long, height: bounds.height))
        } else {
            view.place(at: CGPoint(x: bounds.minX, y: bounds.minY + start), proposal: ProposedViewSize(width: bounds.width, height: long))
        }
    }
}
