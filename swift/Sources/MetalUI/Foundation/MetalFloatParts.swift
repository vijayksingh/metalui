import CoreText
import SwiftUI
#if canImport(AppKit)
import AppKit
#endif

// What the lists and menus in a MetalFloat share: a plate that takes a new size, the pointer in a window that doesn't
// have the keyboard, where the words of a bar are, and lines as tall as the type says.

/// The plate of a panel whose contents change while it is open: a list as its rows filter, one panel after another.
///
/// The contents have their new size at once, and so does the room they ask for, so the window hears of it once. Only what is
/// drawn travels: the plate goes from the old size to the new on the settle spring, and shows what it covers.
/// Reduce Motion: the plate is the new size at once.
struct MetalFloatFit<Content: View>: View {
    private let radius: CGFloat
    private let content: Content
    /// The size the plate is drawn at, or on its way to.
    @State private var drawn: CGSize?
    @MetalMotionPreference private var reduceMotion
    @Environment(\.layoutDirection) private var direction
    @Environment(\.metalFloatState) private var window

    init(radius: CGFloat, @ViewBuilder content: () -> Content) {
        self.radius = radius
        self.content = content()
    }

    var body: some View {
        if let window {
            // Opened above its trigger, the plate stays on the trigger's side while it shrinks.
            MetalFloatWatch(state: window) { above in fitted(above ? .bottomLeading : .topLeading) }
        } else {
            fitted(.topLeading)
        }
    }

    private func fitted(_ held: Alignment) -> some View {
        content
            .environment(\.layoutDirection, direction)
            .onGeometryChange(for: CGSize.self, of: { $0.size }) { next in take(next) }
            .mask(alignment: held) {
                MetalRounded(radius: radius).frame(width: drawn?.width, height: drawn?.height)
            }
            .background(alignment: held) {
                Color.clear.frame(width: drawn?.width, height: drawn?.height).metalFloatPlate(radius: radius)
            }
            // The panel is placed by its left edge, so the plate grows from there whichever way the app reads.
            .metalFromLeft()
            .onAppear { window?.fits = true }
    }

    private func take(_ next: CGSize) {
        guard drawn != next else { return }
        guard drawn != nil, !reduceMotion else { drawn = next; return }
        withAnimation(MetalSprings.settle.animation) { drawn = next }
    }
}

/// Draws again when a panel goes to the other side of its trigger.
private struct MetalFloatWatch<Content: View>: View {
    @ObservedObject var state: MetalFloatState
    @ViewBuilder let content: (Bool) -> Content
    var body: some View { content(state.from.y > 0.5) }
}

/// Rows that are whole where there is room for them. Where there isn't they scroll, and the row a key goes to comes into view.
private struct MetalListRoom<ID: Hashable>: ViewModifier {
    let lit: ID?
    /// The plate's corners: rows that scroll are cut by them.
    let radius: CGFloat
    /// Goes up by one with each key: the pointer's own row is in view already, and shouldn't move under it.
    let keyed: Int
    @Environment(\.metalSnapshot) private var snapshot

    @ViewBuilder func body(content: Content) -> some View {
        // A still can't draw what is inside a scroll view.
        if snapshot {
            content
        } else {
            ScrollViewReader { reader in
                ViewThatFits(in: .vertical) {
                    content
                    // Without its bar, which would take its room from the rows.
                    ScrollView(.vertical, showsIndicators: false) { content }
                        .clipShape(MetalRounded(radius: radius))
                        .onAppear { if let lit { reader.scrollTo(lit) } }
                }
                .onChange(of: keyed) { _, _ in if let lit { reader.scrollTo(lit) } }
            }
        }
    }
}

extension View {
    func metalListRoom<ID: Hashable>(lit: ID?, radius: CGFloat, keyed: Int) -> some View { modifier(MetalListRoom(lit: lit, radius: radius, keyed: keyed)) }
}

/// Where the words of a bar are, by the name each goes by in it.
struct MetalWordFrames: PreferenceKey {
    static let defaultValue: [String: Anchor<CGRect>] = [:]
    static func reduce(value: inout [String: Anchor<CGRect>], nextValue: () -> [String: Anchor<CGRect>]) {
        value.merge(nextValue()) { _, new in new }
    }
}

extension View {
    /// Hears the pointer each time it moves over this view, from the view's top left, and nil when it leaves.
    ///
    /// It works in a window that doesn't have the keyboard: the words of a menu bar while a menu has it, or a list that
    /// leaves it with the field. Nothing is said while the pointer rests, so a list that opens or scrolls under it doesn't
    /// light a row.
    func metalPointerMoves(_ heard: @escaping (CGPoint?) -> Void) -> some View {
        #if canImport(AppKit)
        return modifier(MetalPointerMoves(heard: heard))
        #else
        return onContinuousHover { phase in
            switch phase {
            case .active(let at): heard(at)
            case .ended: heard(nil)
            }
        }
        #endif
    }

    /// Hears a press on this view even when what is in it keeps the press to itself, as a text field does.
    func metalPressed(_ act: @escaping () -> Void) -> some View {
        #if canImport(AppKit)
        return background { MetalPressWatch(act: act) }
        #else
        return simultaneousGesture(TapGesture().onEnded { act() })
        #endif
    }
}

extension View {
    /// A type role with its own line height, as CSS lays it out: the room a line has over its letters is shared above and
    /// below it. SwiftUI sets lines as close as the font allows, and a panel of several lines came out shorter than the web's.
    func metalLines(_ role: MetalTypeRole) -> some View {
        let font = MetalFonts.ctFont(role, size: role.size)
        let letters = (CTFontGetAscent(font) + CTFontGetDescent(font) + CTFontGetLeading(font)).rounded(.up)
        let extra = max(CGFloat.zero, CGFloat(role.line) - letters)
        return metalType(role).lineSpacing(extra).padding(.vertical, extra / 2)
    }
}

#if canImport(AppKit)
private struct MetalPointerMoves: ViewModifier {
    let heard: (CGPoint?) -> Void
    @Environment(\.metalSnapshot) private var snapshot

    // A still has no pointer, and can't draw a view of the system's.
    func body(content: Content) -> some View {
        content.background { if !snapshot { MetalPointerWatch(heard: heard) } }
    }
}

private struct MetalPointerWatch: NSViewRepresentable {
    let heard: (CGPoint?) -> Void

    func makeNSView(context: Context) -> MetalPointerView {
        let view = MetalPointerView(frame: .zero)
        view.heard = heard
        return view
    }

    func updateNSView(_ view: MetalPointerView, context: Context) { view.heard = heard }
}

/// Takes no click. It only follows the pointer.
private final class MetalPointerView: NSView {
    var heard: (CGPoint?) -> Void = { _ in }

    override init(frame: NSRect) {
        super.init(frame: frame)
        addTrackingArea(NSTrackingArea(rect: .zero, options: [.mouseMoved, .mouseEnteredAndExited, .activeInActiveApp, .inVisibleRect],
                                       owner: self, userInfo: nil))
    }

    required init?(coder: NSCoder) { return nil }

    override var isFlipped: Bool { true }
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        appeared = NSEvent.mouseLocation
    }
    /// Where the pointer was when this came into its window.
    private var appeared = NSPoint.zero
    /// The pointer came in, and may have stopped at once. Or this came in under the pointer, which is not the same.
    override func mouseEntered(with event: NSEvent) {
        let at = NSEvent.mouseLocation
        if at != appeared, at != MetalInput.shared.rested { heard(convert(event.locationInWindow, from: nil)) }
    }
    override func mouseMoved(with event: NSEvent) { heard(convert(event.locationInWindow, from: nil)) }
    override func mouseExited(with event: NSEvent) { heard(nil) }
}

private struct MetalPressWatch: NSViewRepresentable {
    let act: () -> Void

    func makeNSView(context: Context) -> MetalPressView {
        let view = MetalPressView(frame: .zero)
        view.act = act
        return view
    }

    func updateNSView(_ view: MetalPressView, context: Context) { view.act = act }
    static func dismantleNSView(_ view: MetalPressView, coordinator: ()) { view.stop() }
}

/// Sees the button go down on its place in the window, and lets the press through to what it was for.
private final class MetalPressView: NSView {
    var act: () -> Void = {}
    private var monitor: Any?

    override func hitTest(_ point: NSPoint) -> NSView? { nil }

    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        stop()
        guard window != nil else { return }
        monitor = NSEvent.addLocalMonitorForEvents(matching: .leftMouseDown) { [weak self] event in
            MainActor.assumeIsolated { self?.pressed(event) }
            return event
        }
    }

    func stop() {
        if let monitor { NSEvent.removeMonitor(monitor) }
        monitor = nil
    }

    private func pressed(_ event: NSEvent) {
        guard let window, event.window === window, visibleRect.contains(convert(event.locationInWindow, from: nil)) else { return }
        act()
    }
}
#endif
