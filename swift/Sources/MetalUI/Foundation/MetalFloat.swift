import SwiftUI
#if canImport(AppKit)
import AppKit
#elseif canImport(UIKit)
import UIKit
#endif

// A panel that opens beside the thing that asked for it: a popover, a list, a preview, a tooltip.
//
// On the Mac it has a window of its own, so a scroller, a card or the window's edge can't cut it, and the app has nothing
// to set up. On iOS it lies on top of the window it was opened in.
//
//     0 ms   the plate at .96, its corner nearest the trigger held still
//   140 ms   it can be read
//            the rest of the growth is on the chrome spring
//   close    gone in 100 ms, without travelling, and clicks go through it from the first frame
//
// Opened with a key it is there at once. Reduce Motion keeps the fades and drops the growth.

/// Where along the trigger's side a panel lines up. `start` is the side reading begins on.
enum MetalFloatAlign: Sendable { case start, center, end }

struct MetalFloatPlan: Equatable {
    var edge: Edge
    var align: MetalFloatAlign
    var gap: CGFloat
    var takesKeyboard: Bool
    var takesPointer: Bool
    var closesOutside: Bool
    var slides: Bool
    /// How far round the trigger a click still counts as one on it, from its left, top, right and bottom.
    var spares: EdgeInsets = EdgeInsets()

    /// The trigger with that room round it, with y going down.
    func own(_ trigger: CGRect) -> CGRect {
        CGRect(x: trigger.minX - spares.leading, y: trigger.minY - spares.top,
               width: trigger.width + spares.leading + spares.trailing, height: trigger.height + spares.top + spares.bottom)
    }
}

// MARK: Where it goes

/// The panel's place, in the same space as the trigger it was asked for, with y going down.
struct MetalFloatPlace: Equatable {
    let frame: CGRect
    /// The point of the panel nearest the trigger: it grows from there.
    let from: UnitPoint

    private enum Side { case top, bottom, left, right }

    /// On the side asked for, or the other one when only that has room; then moved along until it is inside.
    static func find(beside trigger: CGRect, size: CGSize, within bounds: CGRect, plan: MetalFloatPlan, rightToLeft: Bool) -> MetalFloatPlace {
        let asked: Side, other: Side
        switch plan.edge {
        case .top: asked = .top; other = .bottom
        case .bottom: asked = .bottom; other = .top
        case .leading: asked = rightToLeft ? .right : .left; other = rightToLeft ? .left : .right
        case .trailing: asked = rightToLeft ? .left : .right; other = rightToLeft ? .right : .left
        }
        func room(_ side: Side) -> CGFloat {
            switch side {
            case .top: return trigger.minY - plan.gap - bounds.minY
            case .bottom: return bounds.maxY - trigger.maxY - plan.gap
            case .left: return trigger.minX - plan.gap - bounds.minX
            case .right: return bounds.maxX - trigger.maxX - plan.gap
            }
        }
        let upright = asked == .top || asked == .bottom
        let need = upright ? size.height : size.width
        let side = room(asked) < need && room(other) > room(asked) ? other : asked

        var origin = CGPoint.zero
        if upright {
            origin.y = side == .top ? trigger.minY - plan.gap - size.height : trigger.maxY + plan.gap
            let left = trigger.minX, right = trigger.maxX - size.width
            switch plan.align {
            case .start: origin.x = rightToLeft ? right : left
            case .center: origin.x = trigger.midX - size.width / 2
            case .end: origin.x = rightToLeft ? left : right
            }
        } else {
            origin.x = side == .left ? trigger.minX - plan.gap - size.width : trigger.maxX + plan.gap
            switch plan.align {
            case .start: origin.y = trigger.minY
            case .center: origin.y = trigger.midY - size.height / 2
            case .end: origin.y = trigger.maxY - size.height
            }
        }
        origin.x = min(max(origin.x, bounds.minX), max(bounds.minX, bounds.maxX - size.width))
        origin.y = min(max(origin.y, bounds.minY), max(bounds.minY, bounds.maxY - size.height))
        let frame = CGRect(origin: origin, size: size)

        func along(_ at: CGFloat, _ start: CGFloat, _ length: CGFloat) -> CGFloat {
            length > .zero ? min(max((at - start) / length, .zero), 1) : .zero
        }
        let from: UnitPoint
        switch side {
        case .bottom: from = UnitPoint(x: along(trigger.midX, frame.minX, frame.width), y: 0)
        case .top: from = UnitPoint(x: along(trigger.midX, frame.minX, frame.width), y: 1)
        case .right: from = UnitPoint(x: 0, y: along(trigger.midY, frame.minY, frame.height))
        case .left: from = UnitPoint(x: 1, y: along(trigger.midY, frame.minY, frame.height))
        }
        return MetalFloatPlace(frame: frame, from: from)
    }
}

// MARK: What a panel and its window tell each other

/// The plate's outer shadows. They are drawn in a window that takes no clicks, so a shadow never lies on a button.
struct MetalFloatPlate: Equatable {
    let shadows: [MetalShadow]
    let radius: CGFloat

    /// How far the shadows reach past the plate.
    var reach: CGFloat {
        let most = shadows.map { (shadow: MetalShadow) -> Double in
            shadow.blur + max(abs(shadow.x), abs(shadow.y)) + max(shadow.spread, 0)
        }.max() ?? 0
        return CGFloat(most)
    }
}

@MainActor final class MetalFloatState: ObservableObject {
    @Published var arrived = false
    @Published var seen = false
    @Published var from = UnitPoint.top
    @Published var plate: MetalFloatPlate?
    /// The panel's place on the screen, with y going down. It travels there.
    @Published var spot = CGRect.zero
    /// The corner of the window it is drawn in. That one never travels: it is moved while the panel stands still on the screen.
    @Published var corner = CGPoint.zero
    /// The most room there is for the panel.
    @Published var most = CGSize(width: CGFloat.infinity, height: CGFloat.infinity)
    /// What is typed goes to the panel. It is so a moment after its contents appear.
    @Published var hasKeyboard = false
    /// Its plate goes from one size to the next by itself. Any other plate is its new size at once, and so is its shadow.
    var fits = false
    var reduceMotion = false
    /// Hears every change of the panel's own size.
    var sized: (CGSize) -> Void = { _ in }
    /// Hears that the plate has other shadows, which need more room or less.
    var painted: () -> Void = {}

    func paint(_ next: MetalFloatPlate) {
        guard plate != next else { return }
        plate = next
        painted()
    }

    // Everything changes plainly here, and each view says which of it travels. Two animations begun in one pass don't both
    // run: the view reads the values once, and the first one's timing is used for all of them.

    /// A key opened it, so it is there at once.
    private(set) var instant = false
    /// On its way from one size or place to another.
    private(set) var gliding = false
    private(set) var slides = false

    /// What opens and what settles, and nothing under Reduce Motion.
    var settles: Animation? { gliding && !reduceMotion ? MetalSprings.settle.animation : nil }

    func open(instant: Bool) {
        self.instant = instant
        seen = true
        arrived = true
    }

    func leave() {
        instant = false
        seen = false
    }

    /// The app's models, for what it puts in the panel.
    let models = MetalFloatModels()

    /// - Parameter travels: it is in view and goes there; otherwise it is simply there.
    func put(_ next: CGRect, travels: Bool, slides: Bool) {
        gliding = travels
        self.slides = slides
        if spot != next { spot = next }
    }
}

private struct MetalFloatStateKey: EnvironmentKey { static let defaultValue: MetalFloatState? = nil }
private struct MetalFloatWidthKey: EnvironmentKey { static let defaultValue: CGFloat? = nil }
private struct MetalInFloatKey: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    /// Inside a panel, where it is and what its plate looks like.
    var metalFloatState: MetalFloatState? {
        get { self[MetalFloatStateKey.self] }
        set { self[MetalFloatStateKey.self] = newValue }
    }
    /// Inside a panel, which shuts itself on a click outside.
    var metalInFloat: Bool {
        get { self[MetalInFloatKey.self] }
        set { self[MetalInFloatKey.self] = newValue }
    }
    /// Inside a panel, how wide the thing it opened from is.
    var metalFloatWidth: CGFloat? {
        get { self[MetalFloatWidthKey.self] }
        set { self[MetalFloatWidthKey.self] = newValue }
    }
}

private struct MetalFloatMotion: ViewModifier {
    @ObservedObject var state: MetalFloatState

    func body(content: Content) -> some View {
        let small = state.arrived || state.reduceMotion ? Double.one : MetalRecipes.popover.scalar("self.enter-scale")
        content
            .scaleEffect(CGFloat(small), anchor: state.from)
            .animation(state.instant || state.reduceMotion ? nil : MetalSprings.chrome.animation, value: state.arrived)
            .opacity(state.seen ? Double.one : Double.zero)
            .animation(state.instant ? nil : .easeOut(duration: state.seen ? MetalMotionTokens.appear : MetalMotionTokens.vanish), value: state.seen)
    }
}

/// As big as the panel wants to be, and no bigger than there is room for.
private struct MetalFloatRoom: Layout {
    let most: CGSize

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let panel = subviews.first else { return .zero }
        let own = panel.sizeThatFits(.unspecified)
        if own.width <= most.width && own.height <= most.height { return own }
        let width = min(own.width, most.width)
        var fitted = own.width > most.width ? panel.sizeThatFits(ProposedViewSize(width: width, height: nil)) : own
        if fitted.height > most.height { fitted = panel.sizeThatFits(ProposedViewSize(width: width, height: most.height)) }
        return CGSize(width: min(fitted.width, most.width), height: min(fitted.height, most.height))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, anchor: .topLeading, proposal: ProposedViewSize(bounds.size))
    }
}

/// The panel at the top left of whatever it is given, telling its window how big it is.
private struct MetalFloatRoot: View {
    @ObservedObject var state: MetalFloatState
    let panel: AnyView

    var body: some View {
        MetalFloatRoom(most: state.most) { panel }
            .background {
                GeometryReader { proxy in
                    Color.clear.onChange(of: proxy.size, initial: true) { _, size in state.sized(size) }
                }
            }
            .modifier(MetalFloatMotion(state: state))
            .fixedSize()
            #if canImport(AppKit)
            // Along a row of words it glides. Up and down it doesn't: there the plate grows or shrinks by itself.
            .offset(x: state.spot.minX)
            .animation(state.slides ? state.settles : nil, value: state.spot.minX)
            .offset(x: -state.corner.x, y: state.spot.minY - state.corner.y)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            #endif
            // Places are counted from the left. The panel inside reads its own way: its environment is set closer to it.
            .metalFromLeft()
            .ignoresSafeArea()
    }
}

private extension AnyView {
    /// What the place it opens from says about language, colours and the app's own models. See MetalFloatCarry. What is set
    /// nearest the panel wins.
    /// - Parameter models: whether the app's own views may be in it. A tooltip has only words.
    @MainActor func metalInFloat(width: CGFloat, state: MetalFloatState, environment: EnvironmentValues, models: Bool) -> AnyView {
        let panel = AnyView(
            self.environment(\.metalFloatWidth, width)
                .environment(\.metalFloatState, state)
                .environment(\.metalInFloat, true)
                .transformEnvironment(\.self) { $0.metalTake(from: environment) }
        )
        return models ? state.models.carry(from: environment, into: panel) : panel
    }
}

// MARK: The modifier

/// Only there while the panel is, so a control with a tooltip costs nothing until it is shown.
private struct MetalFloatAnchor: View {
    let plan: MetalFloatPlan
    let onHover: ((Bool) -> Void)?
    let close: () -> Void
    let panel: AnyView
    /// What of it goes along is in MetalFloatCarry.
    @Environment(\.self) private var environment
    @Environment(\.layoutDirection) private var direction
    @MetalMotionPreference private var reduceMotion

    var body: some View {
        GeometryReader { proxy in
            MetalFloatBridge(
                plan: plan, at: proxy.frame(in: .global), rightToLeft: direction == .rightToLeft, reduceMotion: reduceMotion,
                onHover: onHover, close: close,
                panel: panel, width: proxy.size.width, environment: environment
            )
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

private struct MetalFloatModifier<Panel: View>: ViewModifier {
    @Binding var isPresented: Bool
    let plan: MetalFloatPlan
    let onHover: ((Bool) -> Void)?
    let panel: () -> Panel

    func body(content: Content) -> some View {
        content.background {
            if isPresented {
                MetalFloatAnchor(plan: plan, onHover: onHover, close: { isPresented = false }, panel: AnyView(panel()))
                    // Closed inside an animation, SwiftUI would fade this empty view before it lets it go, and the panel would
                    // stay open and still for as long. The panel has its own way out.
                    .transition(.identity)
            }
        }
    }
}

extension View {
    /// Opens `panel` beside this view. The panel draws its own plate with `metalFloatPlate`.
    /// - Parameters:
    ///   - edge: the side of this view it opens on. It takes the other side when only that has room.
    ///   - takesKeyboard: keys go to the panel, Escape closes it, and the keyboard goes back when it has closed. Without it
    ///     the keyboard stays where it is, as under a field that lists what it found.
    ///   - closesOutside: a click anywhere else closes it. A click on this view doesn't: its own action decides.
    ///   - slides: the panel glides after this view when it moves, as one plate does along a row of words.
    ///   - spares: how far round this view a click still counts as one on it: the other words of its bar.
    ///   - onHover: whether the pointer is over the panel.
    func metalFloat<Panel: View>(
        isPresented: Binding<Bool>,
        edge: Edge = .bottom,
        align: MetalFloatAlign = .start,
        gap: CGFloat = CGFloat(MetalSpace.s8),
        takesKeyboard: Bool = true,
        takesPointer: Bool = true,
        closesOutside: Bool = true,
        slides: Bool = false,
        spares: EdgeInsets = EdgeInsets(),
        onHover: ((Bool) -> Void)? = nil,
        @ViewBuilder panel: @escaping () -> Panel
    ) -> some View {
        let plan = MetalFloatPlan(edge: edge, align: align, gap: gap, takesKeyboard: takesKeyboard, takesPointer: takesPointer, closesOutside: closesOutside, slides: slides, spares: spares)
        return modifier(MetalFloatModifier(isPresented: isPresented, plan: plan, onHover: onHover, panel: panel))
    }

    /// The plate of a panel: frost, fill and shadows from a recipe, and the opaque twin under Reduce Transparency.
    func metalFloatPlate(_ recipe: MetalObjectRecipe = MetalRecipes.menu, radius: CGFloat) -> some View {
        modifier(MetalFloatPlateModifier(recipe: recipe, radius: radius))
    }
}

private struct MetalFloatPlateModifier: ViewModifier {
    let recipe: MetalObjectRecipe
    let radius: CGFloat
    @Environment(\.metalColorway) private var colorway
    @Environment(\.metalFloatState) private var window
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    /// The Mac draws the shadows in a window underneath.
    private var apart: Bool {
        #if canImport(AppKit)
        return window != nil
        #else
        return false
        #endif
    }
    /// Its corners and its shadow's are one path. Apple draws a low plate's own corners rounder than its outline says.
    private var shape: MetalRounded { MetalRounded(radius: radius) }
    private var shadows: [MetalShadow] { recipe.shadows("self", colorway: MetalRecipeColorway(colorway)) }

    func body(content: Content) -> some View {
        let plate = MetalFloatPlate(shadows: shadows.filter { !$0.inset }, radius: radius)
        content
            .background { face(plate).allowsHitTesting(false) }
            .onChange(of: plate, initial: true) { _, now in window?.paint(now) }
    }

    private func face(_ plate: MetalFloatPlate) -> some View {
        ZStack {
            if !apart { MetalOuterShadows(layers: plate.shadows, shape: shape, excludesInterior: true) }
            back
            ForEach(Array(recipe.fills("self", colorway: MetalRecipeColorway(colorway)).enumerated().reversed()), id: \.offset) { _, fill in
                fill.view(in: shape, self: nil)
            }
            MetalInnerShadows(layers: shadows.filter(\.inset), shape: shape)
        }
    }

    /// What is behind the plate, blurred. A recipe without a blur has an opaque fill and needs none.
    @ViewBuilder private var back: some View {
        if let blur = recipe.filterNumber("self.blur", function: "blur") {
            if reduceTransparency {
                shape.fill(colorway.tokens.frostOpaque.color)
            } else {
                #if canImport(AppKit)
                if window != nil {
                    MetalBehindWindow(dark: colorway == .graphite, radius: radius)
                } else {
                    frost(blur)
                }
                #else
                frost(blur)
                #endif
            }
        }
    }

    private func frost(_ blur: Double) -> some View {
        MetalBackdropView(backdrop: MetalBackdrop(
            blur: blur, saturation: recipe.filterNumber("self.blur", function: "saturate") ?? Double.one, dark: colorway == .graphite
        )).clipShape(shape)
    }
}

#if canImport(AppKit)

/// The blur of what lies under the panel's own window. SwiftUI's materials only blur what is in their window.
private struct MetalBehindWindow: NSViewRepresentable {
    let dark: Bool
    let radius: CGFloat

    func makeNSView(context: Context) -> MetalFrostView {
        let view = MetalFrostView()
        view.blendingMode = .behindWindow
        view.state = .active
        view.material = .popover
        return view
    }

    func updateNSView(_ view: MetalFrostView, context: Context) {
        view.appearance = NSAppearance(named: dark ? .darkAqua : .aqua)
        view.radius = radius
    }
}

/// A blur with the plate's corners. What is behind a window can only be cut by an image.
private final class MetalFrostView: NSVisualEffectView {
    private struct Cut: Equatable { let size: CGSize, radius: CGFloat, stretches: Bool }
    private var cut: Cut?
    var radius = CGFloat.zero { didSet { if radius != oldValue { needsLayout = true } } }

    override func layout() {
        super.layout()
        guard radius.isFinite, radius > .zero, bounds.width > .zero, bounds.height > .zero else { cut = nil; maskImage = nil; return }
        // Nine parts: the corners keep their size and the middle stretches. A continuous corner is longer than its radius.
        // A plate too low or too narrow for that gets an image of its own size.
        let corner = (radius * 2).rounded(.up), side = corner * 2 + 1
        let stretches = min(bounds.width, bounds.height) > side
        let now = Cut(size: stretches ? CGSize(width: side, height: side) : bounds.size, radius: radius, stretches: stretches)
        guard now != cut else { return }
        cut = now
        let shape = MetalRounded(radius: radius)
        let image = NSImage(size: now.size, flipped: false) { rect in
            guard let context = NSGraphicsContext.current?.cgContext else { return false }
            context.addPath(shape.path(in: rect).cgPath)
            context.setFillColor(CGColor(gray: .zero, alpha: 1))
            context.fillPath()
            return true
        }
        if stretches {
            image.capInsets = NSEdgeInsets(top: corner, left: corner, bottom: corner, right: corner)
            image.resizingMode = .stretch
        }
        maskImage = image
    }
}

/// The plate's shadows on their own, in a window that lets every click through.
private struct MetalFloatShade: View {
    @ObservedObject var state: MetalFloatState

    var body: some View {
        if let plate = state.plate {
            MetalOuterShadows(layers: plate.shadows, shape: MetalRounded(radius: plate.radius), excludesInterior: true)
                .frame(width: max(state.spot.width, .zero), height: max(state.spot.height, .zero))
                .animation(state.settles, value: state.spot.size)
                // The side by the trigger stands still while the other one moves.
                .frame(width: max(state.spot.width, .zero), height: max(state.spot.height, .zero), alignment: state.from.y > 0.5 ? .bottomLeading : .topLeading)
                .modifier(MetalFloatMotion(state: state))
                .offset(x: state.spot.minX)
                .animation(state.slides ? state.settles : nil, value: state.spot.minX)
                .offset(x: plate.reach - state.corner.x, y: state.spot.minY + plate.reach - state.corner.y)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                .metalFromLeft()
                .ignoresSafeArea()
        }
    }
}

private final class MetalFloatWindow: NSPanel {
    var takesKeyboard = false { didSet { if takesKeyboard { since = Date() } } }
    var escaped: () -> Void = {}
    /// Keys pressed after the panel opened and before anything in it could hear them.
    private var early: [NSEvent] = []
    private var passing = false
    private var since = Date.distantPast

    init(level: NSWindow.Level) {
        super.init(contentRect: CGRect(x: 0, y: 0, width: 1, height: 1), styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: true)
        self.level = level
        isOpaque = false
        backgroundColor = .clear
        hasShadow = false
        hidesOnDeactivate = false
        isReleasedWhenClosed = false
        animationBehavior = .none
        collectionBehavior = [.fullScreenAuxiliary, .transient, .ignoresCycle]
    }

    override var canBecomeKey: Bool { takesKeyboard }
    override var canBecomeMain: Bool { false }
    /// It has been given its place already, on the screen its trigger is on.
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect { frameRect }
    /// What is inside hears Escape first; this is what nothing in there wanted.
    override func cancelOperation(_ sender: Any?) { escaped() }
    override func keyDown(with event: NSEvent) {
        if event.keyCode == Self.escape { escaped() } else { super.keyDown(with: event) }
    }

    // SwiftUI hands the keyboard to what asks for it a moment after the window appears, and a second press of an arrow can be
    // quicker. Until then keys wait here in a line.
    private static let escape: UInt16 = 53, tab: UInt16 = 48
    private var opening: Bool { Date().timeIntervalSince(since) < 1 }

    override func sendEvent(_ event: NSEvent) {
        switch event.type {
        case .keyDown where waits(event):
            early.append(event)
        case .leftMouseDown, .rightMouseDown, .otherMouseDown:
            early = []
            super.sendEvent(event)
        default:
            super.sendEvent(event)
        }
    }
    override func makeFirstResponder(_ responder: NSResponder?) -> Bool {
        let taken = super.makeFirstResponder(responder)
        if taken, firstResponder !== self, !early.isEmpty, !passing {
            passing = true
            // SwiftUI may be in the middle of an update here.
            DispatchQueue.main.async { [weak self] in self?.pass() }
        }
        return taken
    }
    /// A key waits for something to take the keyboard, and behind any that waits already. Escape and Tab don't: they leave,
    /// and what was pressed before them would land on something else.
    private func waits(_ event: NSEvent) -> Bool {
        guard opening, event.keyCode != Self.escape, event.keyCode != Self.tab,
              event.modifierFlags.isDisjoint(with: [.command, .control]) else { early = []; return false }
        return firstResponder === self || !early.isEmpty
    }
    /// One at a time, so that SwiftUI shows what a key did before the next one comes, as between two presses.
    private func pass() {
        guard opening, takesKeyboard, isKeyWindow, firstResponder !== self, !early.isEmpty else { early = []; passing = false; return }
        super.sendEvent(early.removeFirst())
        DispatchQueue.main.asyncAfter(deadline: .now() + .milliseconds(16)) { [weak self] in self?.pass() }
    }
}

private final class MetalFloatHosting: NSHostingView<MetalFloatRoot> {
    /// The first click on a panel without the keyboard does what it says instead of only bringing it forward.
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

private final class MetalFloatPointer: NSResponder {
    var changed: (Bool) -> Void = { _ in }
    override func mouseEntered(with event: NSEvent) { changed(true) }
    override func mouseExited(with event: NSEvent) { changed(false) }
}

private final class MetalFloatTrigger: NSView {
    var joined: () -> Void = {}
    override func viewDidMoveToWindow() { super.viewDidMoveToWindow(); joined() }
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
}

private struct MetalFloatBridge: NSViewRepresentable {
    let plan: MetalFloatPlan
    let at: CGRect
    let rightToLeft: Bool
    let reduceMotion: Bool
    let onHover: ((Bool) -> Void)?
    let close: () -> Void
    let panel: AnyView
    let width: CGFloat
    let environment: EnvironmentValues

    func makeCoordinator() -> MetalFloatHost { MetalFloatHost() }
    func makeNSView(context: Context) -> MetalFloatTrigger {
        let view = MetalFloatTrigger()
        let host = context.coordinator
        host.trigger = view
        view.joined = { [weak host] in host?.later() }
        return view
    }

    func updateNSView(_ view: MetalFloatTrigger, context: Context) {
        let host = context.coordinator
        host.plan = plan
        host.rightToLeft = rightToLeft
        host.onHover = onHover
        host.close = close
        host.state.reduceMotion = reduceMotion
        host.show(panel.metalInFloat(width: width, state: host.state, environment: environment, models: plan.takesPointer))
    }

    static func dismantleNSView(_ view: MetalFloatTrigger, coordinator: MetalFloatHost) { coordinator.leave() }
}

@MainActor private final class MetalFloatHost {
    let state = MetalFloatState()
    var plan = MetalFloatPlan(edge: .bottom, align: .start, gap: .zero, takesKeyboard: false, takesPointer: false, closesOutside: false, slides: false)
    var rightToLeft = false
    var onHover: ((Bool) -> Void)?
    var close: () -> Void = {}
    weak var trigger: MetalFloatTrigger?

    private var panel: AnyView = AnyView(EmptyView())
    private var window: MetalFloatWindow?
    private var shade: MetalFloatWindow?
    private var hosting: MetalFloatHosting?
    private let pointer = MetalFloatPointer()
    private var size = CGSize.zero
    private var clicks: Any?
    private var watching: [NSObjectProtocol] = []
    private var waiting = false
    private var left = false
    /// Where the panel is, or is on its way to, on the screen with y going down.
    private var placed = CGRect.zero
    /// What the window covers, in the same space.
    private var covered = CGRect.zero
    private var tidying: Task<Void, Never>?

    /// Called while SwiftUI is drawing, when nothing it is showing may change: the rest waits for the end of the frame.
    func show(_ next: AnyView) {
        panel = next
        hosting?.rootView = root
        later()
    }

    func later() {
        guard !waiting else { return }
        waiting = true
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            self.waiting = false
            self.settle()
        }
    }

    private var root: MetalFloatRoot { MetalFloatRoot(state: state, panel: panel) }

    private func settle() {
        guard !left, let parent = trigger?.window else { return }
        guard let window else { open(in: parent); return }
        window.ignoresMouseEvents = !plan.takesPointer
        // A panel opened under the pointer can be given the keyboard later, by an arrow key.
        if plan.takesKeyboard != window.takesKeyboard {
            if window.isKeyWindow { parent.makeKey() }
            window.takesKeyboard = plan.takesKeyboard
            if plan.takesKeyboard { window.makeKey() }
            state.hasKeyboard = plan.takesKeyboard
        }
        // The trigger's move and the panel's new size are one move.
        hosting?.layoutSubtreeIfNeeded()
        place()
    }

    private func open(in parent: NSWindow) {
        let window = MetalFloatWindow(level: parent.level), shade = MetalFloatWindow(level: parent.level)
        window.takesKeyboard = plan.takesKeyboard
        window.ignoresMouseEvents = !plan.takesPointer
        window.escaped = { [weak self] in self?.close() }
        shade.ignoresMouseEvents = true
        let hosting = MetalFloatHosting(rootView: root)
        hosting.sizingOptions = []
        hosting.safeAreaRegions = []
        pointer.changed = { [weak self] over in self?.onHover?(over) }
        hosting.addTrackingArea(NSTrackingArea(rect: .zero, options: [.mouseEnteredAndExited, .activeAlways, .inVisibleRect], owner: pointer, userInfo: nil))
        window.contentView = hosting
        let shadows = NSHostingView(rootView: MetalFloatShade(state: state))
        shadows.sizingOptions = []
        shadows.safeAreaRegions = []
        shade.contentView = shadows
        self.window = window
        self.shade = shade
        self.hosting = hosting
        room(around: parent)
        state.sized = { [weak self] size in self?.grew(size) }
        state.painted = { [weak self] in
            guard let self, !self.covered.isEmpty else { return }
            self.cover(self.covered)
        }
        // Laid out once before it is seen, so it opens at its own size.
        hosting.layoutSubtreeIfNeeded()
        if size == .zero { size = hosting.fittingSize }
        place()
        parent.addChildWindow(shade, ordered: .above)
        parent.addChildWindow(window, ordered: .above)
        if plan.takesKeyboard {
            window.makeKey()
            state.hasKeyboard = true
        }
        watch(parent)
        state.open(instant: MetalInput.shared.byKey)
    }

    private func grew(_ next: CGSize) {
        guard next != size, next.width > .zero, next.height > .zero else { return }
        size = next
        if window?.isVisible == true { later() } else { place() }
    }

    private func room(around parent: NSWindow) {
        let screen = ground(of: parent)
        let most = CGSize(width: screen.width - CGFloat(MetalSpace.s8) * 2, height: screen.height - CGFloat(MetalSpace.s8) * 2)
        if state.most != most { state.most = most }
    }

    /// Where a panel may be: the screen its trigger is on. A window on no screen keeps its panels to itself.
    private func ground(of parent: NSWindow) -> CGRect { parent.screen?.visibleFrame ?? parent.frame }

    private func place() {
        guard !left, window != nil, let trigger, let parent = trigger.window else { return }
        guard !trigger.visibleRect.isEmpty || trigger.bounds.isEmpty else { close(); return }
        // The screen counts from its bottom; a place is found with y going down.
        func down(_ rect: CGRect) -> CGRect { CGRect(x: rect.minX, y: -rect.maxY, width: rect.width, height: rect.height) }
        let at = down(parent.convertToScreen(trigger.convert(trigger.bounds, to: nil)))
        let edge = CGFloat(MetalSpace.s8)
        let place = MetalFloatPlace.find(beside: at, size: size, within: down(ground(of: parent)).insetBy(dx: edge, dy: edge), plan: plan, rightToLeft: rightToLeft)
        if state.from != place.from { state.from = place.from }
        move(to: place.frame)
    }

    /// Takes the panel to its place. While it changes its size or slides, the window covers where it was and where it is
    /// going until it has settled, or the window would cut the plate on its way.
    private func move(to next: CGRect) {
        let before = placed
        guard before != next else { return }
        placed = next
        tidying?.cancel()
        tidying = nil
        let travels = before.size != next.size || (plan.slides && before.origin != next.origin)
        guard travels, state.seen, !before.isEmpty, !state.reduceMotion else {
            cover(next)
            state.put(next, travels: false, slides: plan.slides)
            return
        }
        // Turned round halfway, it is somewhere between the two, and the window covers that already.
        if !covered.contains(next) { cover(covered.union(next)) }
        state.put(next, travels: plan.slides || state.fits, slides: plan.slides)
        tidying = Task { @MainActor [weak self] in
            try? await Task.sleep(for: .metalWait(MetalSprings.settle.duration))
            guard !Task.isCancelled, let self, !self.left else { return }
            self.cover(self.placed)
        }
    }

    /// Puts both windows over a part of the screen, with y going down. Nothing in them moves on the screen.
    private func cover(_ part: CGRect) {
        covered = part
        if state.corner != part.origin { state.corner = part.origin }
        let frame = CGRect(x: part.minX, y: -part.maxY, width: part.width, height: part.height)
        let reach = state.plate?.reach ?? .zero, wide = frame.insetBy(dx: -reach, dy: -reach)
        if let window, window.frame != frame { window.setFrame(frame, display: true) }
        if let shade, shade.frame != wide { shade.setFrame(wide, display: true) }
    }

    private func watch(_ parent: NSWindow) {
        let center = NotificationCenter.default
        for name in [NSWindow.didResizeNotification, NSWindow.didMoveNotification] {
            watching.append(center.addObserver(forName: name, object: parent, queue: .main) { [weak self] _ in
                MainActor.assumeIsolated { self?.later() }
            })
        }
        watching.append(center.addObserver(forName: NSWindow.willCloseNotification, object: parent, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.close(); self?.remove() }
        })
        guard plan.closesOutside else { return }
        watching.append(center.addObserver(forName: NSApplication.didResignActiveNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.close() }
        })
        clicks = NSEvent.addLocalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown, .otherMouseDown]) { [weak self] event in
            MainActor.assumeIsolated { self?.clicked(event) }
            return event
        }
    }

    /// A click anywhere but here, in something opened from here, or on the trigger closes it, and still does what it was for.
    private func clicked(_ event: NSEvent) {
        // While the panel has the keyboard, macOS would spend this click on bringing the other window forward.
        if let window, window.isKeyWindow, let other = event.window, other === trigger?.window { other.makeKey() }
        var at = event.window
        while let here = at {
            if here === window { return }
            at = here.parent
        }
        if let trigger, event.window === trigger.window {
            let at = trigger.convert(event.locationInWindow, from: nil), bounds = trigger.bounds
            // An AppKit view counts from its bottom.
            let own = plan.own(CGRect(x: bounds.minX, y: .zero, width: bounds.width, height: bounds.height))
            if own.contains(CGPoint(x: at.x, y: trigger.isFlipped ? at.y - bounds.minY : bounds.maxY - at.y)) { return }
        }
        close()
    }

    /// Closed, or the trigger has gone. It fades where it is, out of the way of the next click.
    func leave() {
        guard !left else { return }
        left = true
        tidying?.cancel()
        unwatch()
        guard let window else { return }
        window.ignoresMouseEvents = true
        // What was opened from in here goes too.
        window.childWindows?.forEach { ($0 as? MetalFloatWindow)?.escaped() }
        // Only if it still has the keyboard: the next panel may have taken it already.
        if window.isKeyWindow {
            // Two panels can close at once, and one that is closing can't take it.
            var back = window.parent
            while let panel = back as? MetalFloatWindow, !panel.takesKeyboard { back = panel.parent }
            back?.makeKey()
        }
        window.takesKeyboard = false
        // This keeps the panel until it has faded: nothing else holds on to it now.
        Task { @MainActor in
            self.state.leave()
            try? await Task.sleep(for: .metalWait(MetalMotionTokens.vanish))
            self.remove()
        }
    }

    private func unwatch() {
        for one in watching { NotificationCenter.default.removeObserver(one) }
        watching = []
        if let clicks { NSEvent.removeMonitor(clicks) }
        clicks = nil
    }

    private func remove() {
        left = true
        unwatch()
        hosting = nil
        for gone in [window, shade].compactMap({ $0 }) {
            gone.contentView = nil
            gone.parent?.removeChildWindow(gone)
            gone.orderOut(nil)
        }
        window = nil
        shade = nil
    }
}

#elseif canImport(UIKit)

private final class MetalFloatTrigger: UIView {
    var joined: () -> Void = {}
    override func didMoveToWindow() { super.didMoveToWindow(); joined() }
}

/// Spans the window and takes only the touches on its panel. A touch beside the panel closes it and goes on to what it touched.
private final class MetalFloatLayer: UIView {
    var closesOutside = false
    var takesPointer = true
    var trigger: () -> CGRect = { .zero }
    var close: () -> Void = {}

    /// An iPad's own keyboard has an Escape key. What is typed in hears it first.
    override var keyCommands: [UIKeyCommand]? {
        takesKeyboard ? [UIKeyCommand(input: UIKeyCommand.inputEscape, modifierFlags: [], action: #selector(escaped))] : nil
    }
    var takesKeyboard = false
    /// The panel over it has closed, and what is typed goes to this one again.
    var regained: () -> Void = {}
    override var canBecomeFirstResponder: Bool { takesKeyboard }
    @objc private func escaped() { close() }
    /// VoiceOver's own way out of what is open.
    override func accessibilityPerformEscape() -> Bool {
        guard takesKeyboard else { return false }
        close()
        return true
    }

    /// VoiceOver reads the panel in front and nothing behind it. A tooltip or a list under a field is read with the rest.
    @discardableResult static func readInFront(of window: UIWindow?) -> MetalFloatLayer? {
        let open = window?.subviews.compactMap { $0 as? MetalFloatLayer } ?? []
        let front = open.last { $0.takesKeyboard }
        open.forEach { $0.accessibilityViewIsModal = $0 === front }
        return front
    }

    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        if let panel = subviews.first, panel.frame.contains(point) {
            return takesPointer ? super.hitTest(point, with: event) : nil
        }
        if closesOutside, event?.type == .touches, !trigger().contains(point) {
            let close = self.close
            DispatchQueue.main.async { close() }
        }
        return nil
    }
}

private struct MetalFloatBridge: UIViewRepresentable {
    let plan: MetalFloatPlan
    let at: CGRect
    let rightToLeft: Bool
    let reduceMotion: Bool
    let onHover: ((Bool) -> Void)?
    let close: () -> Void
    let panel: AnyView
    let width: CGFloat
    let environment: EnvironmentValues

    func makeCoordinator() -> MetalFloatHost { MetalFloatHost() }
    func makeUIView(context: Context) -> MetalFloatTrigger {
        let view = MetalFloatTrigger()
        view.isUserInteractionEnabled = false
        let host = context.coordinator
        host.trigger = view
        view.joined = { [weak host] in host?.later() }
        return view
    }

    func updateUIView(_ view: MetalFloatTrigger, context: Context) {
        let host = context.coordinator
        host.plan = plan
        host.rightToLeft = rightToLeft
        host.close = close
        host.state.reduceMotion = reduceMotion
        host.show(panel.metalInFloat(width: width, state: host.state, environment: environment, models: plan.takesPointer))
    }

    static func dismantleUIView(_ view: MetalFloatTrigger, coordinator: MetalFloatHost) { coordinator.leave() }
}

@MainActor private final class MetalFloatHost {
    let state = MetalFloatState()
    var plan = MetalFloatPlan(edge: .bottom, align: .start, gap: .zero, takesKeyboard: false, takesPointer: false, closesOutside: false, slides: false)
    var rightToLeft = false
    var close: () -> Void = {}
    weak var trigger: MetalFloatTrigger?

    private var panel: AnyView = AnyView(EmptyView())
    private var layer: MetalFloatLayer?
    private var hosting: UIHostingController<MetalFloatRoot>?
    private var size = CGSize.zero
    private var waiting = false
    private var left = false
    private var typing: NSObjectProtocol?

    func show(_ next: AnyView) {
        panel = next
        hosting?.rootView = root
        later()
    }

    func later() {
        guard !waiting else { return }
        waiting = true
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            self.waiting = false
            self.settle()
        }
    }

    private var root: MetalFloatRoot { MetalFloatRoot(state: state, panel: panel) }

    private func settle() {
        guard !left, let window = trigger?.window else { return }
        guard let layer else { open(in: window); return }
        layer.closesOutside = plan.closesOutside
        layer.takesPointer = plan.takesPointer
        if layer.takesKeyboard != plan.takesKeyboard {
            layer.takesKeyboard = plan.takesKeyboard
            if plan.takesKeyboard { layer.becomeFirstResponder() } else { layer.resignFirstResponder() }
            MetalFloatLayer.readInFront(of: window)
            state.hasKeyboard = plan.takesKeyboard
        }
        place()
    }

    private func open(in window: UIWindow) {
        let layer = MetalFloatLayer(frame: window.bounds)
        layer.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        layer.backgroundColor = .clear
        layer.closesOutside = plan.closesOutside
        layer.takesPointer = plan.takesPointer
        layer.close = { [weak self] in self?.close() }
        layer.regained = { [weak self] in
            self?.state.hasKeyboard = false
            DispatchQueue.main.async { self?.state.hasKeyboard = true }
        }
        layer.trigger = { [weak self] in self.map { $0.plan.own($0.at) } ?? .zero }
        let hosting = UIHostingController(rootView: root)
        hosting.view.backgroundColor = .clear
        hosting.safeAreaRegions = []
        layer.addSubview(hosting.view)
        window.addSubview(layer)
        self.layer = layer
        self.hosting = hosting
        // The keyboard comes up after the panel has opened, and would cover it.
        typing = NotificationCenter.default.addObserver(forName: UIResponder.keyboardWillChangeFrameNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.later() }
        }
        let bounds = self.bounds(of: window)
        state.most = bounds.size
        state.sized = { [weak self] size in self?.grew(size) }
        size = hosting.sizeThatFits(in: bounds.size)
        place()
        layer.takesKeyboard = plan.takesKeyboard
        // So that Escape is heard before anything in the panel is typed in.
        if plan.takesKeyboard {
            layer.becomeFirstResponder()
            // What asks for the keyboard in there asks after the layer, or the layer would keep it.
            state.hasKeyboard = true
            MetalFloatLayer.readInFront(of: window)
            UIAccessibility.post(notification: .screenChanged, argument: hosting.view)
        }
        state.open(instant: false)
    }

    /// The trigger in the window's own space.
    private var at: CGRect { trigger.map { $0.convert($0.bounds, to: nil) } ?? .zero }

    /// The window less its bars and the keyboard.
    private func bounds(of window: UIWindow) -> CGRect {
        let edge = CGFloat(MetalSpace.s8)
        var safe = window.safeAreaLayoutGuide.layoutFrame
        let keys = window.keyboardLayoutGuide.layoutFrame
        if keys.height > .zero, keys.minY < safe.maxY { safe.size.height = max(.zero, keys.minY - safe.minY) }
        return safe.insetBy(dx: min(edge, safe.width / 2), dy: min(edge, safe.height / 2))
    }

    private func grew(_ next: CGSize) {
        guard next != size, next.width > .zero, next.height > .zero else { return }
        size = next
        place()
    }

    private func place() {
        guard !left, let window = trigger?.window, let view = hosting?.view else { return }
        let bounds = self.bounds(of: window)
        if state.most != bounds.size { state.most = bounds.size }
        let place = MetalFloatPlace.find(beside: at, size: size, within: bounds, plan: plan, rightToLeft: rightToLeft)
        if view.frame != place.frame {
            if plan.slides, state.seen, !state.reduceMotion {
                UIView.animate(withDuration: MetalSprings.settle.duration, delay: .zero, options: [.beginFromCurrentState, .curveEaseOut]) { view.frame = place.frame }
            } else {
                view.frame = place.frame
            }
        }
        if state.from != place.from { state.from = place.from }
    }

    func leave() {
        guard !left else { return }
        left = true
        if let typing { NotificationCenter.default.removeObserver(typing) }
        typing = nil
        if let layer {
            layer.isUserInteractionEnabled = false
            layer.accessibilityElementsHidden = true
            if layer.takesKeyboard {
                layer.takesKeyboard = false
                layer.endEditing(true)
                layer.resignFirstResponder()
                // A month list closes over its date picker: that one is in front again.
                let front = MetalFloatLayer.readInFront(of: layer.window)
                front?.becomeFirstResponder()
                front?.regained()
                UIAccessibility.post(notification: .screenChanged, argument: front)
            }
        }
        Task { @MainActor in
            self.state.leave()
            try? await Task.sleep(for: .metalWait(MetalMotionTokens.vanish))
            self.layer?.removeFromSuperview()
            self.layer = nil
            self.hosting = nil
        }
    }
}

#endif
