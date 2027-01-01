import SwiftUI
#if canImport(AppKit)
import AppKit
#elseif canImport(UIKit)
import UIKit
#endif

/// A place's status and choices in one body in the host colorway: the brightest bone cap on bone,
/// graphite-deep on graphite (Surface chrome).
public struct MetalIsland: View {
    public enum Tone: String, Sendable {
        case live, working, offline, quiet

        var lamp: MetalLEDKind {
            switch self {
            case .live: return .live
            case .working: return .waiting
            case .offline: return .failed
            case .quiet: return .off
            }
        }
    }

    private let title: String
    private let detail: String?
    private let tone: Tone
    private let toneLabel: String?
    private let announce: String?
    private let panel: AnyView?
    private let openBinding: Binding<Bool>?
    private let action: (() -> Void)?
    @State private var ownOpen = false
    @State private var passing: String?
    @FocusState private var capFocused: Bool
    /// The host walks the keyboard itself and has it on the capsule.
    @State private var stopFocused = false
    @Environment(\.metalKeyboardStops) private var stops
    @Environment(\.metalStopFocus) private var stop
    @MetalMotionPreference private var reduceMotion
    @Environment(\.metalSnapshot) private var snapshot

    /// Without a panel, the host may use the capsule as its own menu trigger.
    public init(_ title: String, detail: String? = nil, tone: Tone = .quiet,
                toneLabel: String? = nil, announce: String? = nil,
                open: Binding<Bool>? = nil, action: (() -> Void)? = nil) {
        self.title = title; self.detail = detail; self.tone = tone
        self.toneLabel = toneLabel; self.announce = announce
        self.openBinding = open; self.action = action; self.panel = nil
    }

    /// The capsule becomes the panel; an omitted binding lets the island own its open state.
    public init<Panel: View>(_ title: String, detail: String? = nil, tone: Tone = .quiet,
                            toneLabel: String? = nil, announce: String? = nil,
                            open: Binding<Bool>? = nil, @ViewBuilder panel: () -> Panel) {
        self.title = title; self.detail = detail; self.tone = tone
        self.toneLabel = toneLabel; self.announce = announce
        self.openBinding = open; self.action = nil; self.panel = AnyView(panel())
    }

    private var open: Bool { openBinding?.wrappedValue ?? ownOpen }
    private var out: Bool { open && panel != nil }
    private var spoken: String { [title, detail, toneLabel ?? tone.rawValue].compactMap { $0 }.filter { !$0.isEmpty }.joined(separator: ". ") }

    public var body: some View {
        let recipe = MetalRecipes.island
        // One body in every state (MetalMorphShape): closed it is the capsule, open the capsule
        // lies flush as the panel's title row. Its outline, the row and the panel move on one spring.
        MetalMorphShape(open: out, material: .chrome, from: .top,
                        closedRadius: MetalRecipes.button.points("graphite.height") / 2,
                        openRadius: MetalRecipes.surface.points("radius.card"),
                        openWidth: recipe.points("self.panel-width")) {
            capsule(focused: snapshot ? false : capFocused || stopFocused, focus: snapshot ? nil : $capFocused)
        } contents: {
            if let panel {
                panel
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, recipe.points("self.panel-pad"))
                    .padding(.top, recipe.points("self.panel-gap"))
                    .padding(.bottom, recipe.points("self.panel-pad"))
                    .accessibilityElement(children: .contain)
                    .accessibilityLabel(title)
            }
        }
        // Closed, the capsule's ring lies outside the body's outline, which clips what it holds:
        // the ring is drawn over the body instead (F291: Tab rang the pill and nothing showed).
        .onPreferenceChange(MetalIslandRingKey.self) { stopFocused = $0 }
        .overlay {
            if !snapshot, !out, stopFocused || capFocused {
                let button = MetalRecipes.button
                MetalRounded(radius: MetalRadius.pill)
                    .inset(by: -(button.points("self.focus-offset") + button.points("self.focus-width") / 2))
                    .stroke(MetalShared.focus.color, lineWidth: button.points("self.focus-width"))
                    .allowsHitTesting(false)
            }
        }
        // A change made without a morph (a host setting the binding) still rides the right spring.
        .animation(MetalMotion.resolve(out ? .part : .release, reduceMotion: reduceMotion).animation, value: out)
        .onKeyPress(.escape) {
            guard out else { return .ignored }
            setOpen(false)
            return .handled
        }
        .background {
            if !snapshot { MetalIslandDismissal(isOpen: out, close: { setOpen(false) }) }
        }
        .onChange(of: out) { wasOpen, isOpen in
            // Shut by a key, the capsule has the keyboard. Shut by a click, the keyboard is where the click put it.
            if wasOpen, !isOpen, MetalInput.shared.byKey {
                if stops, let stop { stop.binding.wrappedValue = stop.id } else { capFocused = true }
            }
        }
        .task(id: announce) { await showAnnouncement() }
    }

    private func capsule(focused: Bool, focus: FocusState<Bool>.Binding?) -> some View {
        let recipe = MetalRecipes.island
        return Button(action: activate) {
            HStack(spacing: recipe.points("self.gap")) {
                MetalLED(tone.lamp, gesture: tone == .working ? .breathe : .steady)
                // A new title (another place) nests in as the detail does: the old words leave
                // upward, the new rise in, over each other, and the capsule settles to the new
                // width on the same spring. Side by side, the outline took the new width in one
                // frame and its clip cut the leaving words at both ends.
                MetalIslandNested(key: title, transition: nested, reduceMotion: reduceMotion) {
                    Text(title).metalYields(atMost: recipe.points("self.title-max"))
                }
                if let shown = passing ?? detail, !shown.isEmpty {
                    MetalIslandNested(key: shown, transition: nested, reduceMotion: reduceMotion) {
                        MetalLabel(shown, style: .readoutDim).metalYields(atMost: MetalRecipes.tooltip.points("self.max-width"))
                    }
                    .transition(.opacity)
                }
                MetalIcon(.chevron, size: MetalRecipes.button.points("compact.glyph"))
                    .rotationEffect(.degrees(open ? 180 : .zero))
            }
            .clipped()
        }
        .buttonStyle(MetalIslandCapStyle(focused: focused, flush: out))
        // On the whole capsule, its outline included: inside the label, the outline (the
        // button style's) took a new width in one frame.
        .metalAnimation(.settle, value: passing)
        .metalAnimation(.settle, value: title)
        .metalAnimation(.settle, value: detail)
        .modifier(MetalIslandFocus(focus: focus, action: activate))
        .accessibilityLabel(spoken)
        .accessibilityValue(panel != nil ? (open ? "Expanded" : "Collapsed") : "")
    }

    private var nested: AnyTransition {
        reduceMotion ? .opacity : .asymmetric(
            insertion: .offset(y: MetalMotionTokens.nest).combined(with: .opacity),
            removal: .offset(y: -MetalMotionTokens.nest).combined(with: .opacity))
    }

    private func activate() {
        if panel != nil { setOpen(!open) }
        else { action?() }
    }

    private func setOpen(_ next: Bool) {
        withMetalMorph(next ? .open : .close, reduceMotion: reduceMotion) {
            if let openBinding { openBinding.wrappedValue = next }
            else { ownOpen = next }
        }
    }

    @MainActor private func showAnnouncement() async {
        guard let announce, !announce.isEmpty else { passing = nil; return }
        withMetalAnimation(.settle, reduceMotion: reduceMotion) { passing = announce }
        #if canImport(AppKit)
        if NSWorkspace.shared.isVoiceOverEnabled {
            NSAccessibility.post(element: NSApp as Any, notification: .announcementRequested,
                userInfo: [.announcement: announce, .priority: NSAccessibilityPriorityLevel.low.rawValue])
        }
        #elseif canImport(UIKit)
        if UIAccessibility.isVoiceOverRunning { UIAccessibility.post(notification: .announcement, argument: announce) }
        #endif
        do { try await Task.sleep(for: .milliseconds(MetalToastMetrics.plainMs)) }
        catch { return }
        withMetalAnimation(.settle, reduceMotion: reduceMotion) { passing = nil }
    }
}


/// The capsule has the keys through a host's stop (MetalStopFocus).
private struct MetalIslandRingKey: PreferenceKey {
    static let defaultValue = false
    static func reduce(value: inout Bool, nextValue: () -> Bool) { value = value || nextValue() }
}

/// ImageRenderer has no focus system; real islands keep the capsule's focus binding.
private struct MetalIslandFocus: ViewModifier {
    let focus: FocusState<Bool>.Binding?
    let action: () -> Void
    @Environment(\.metalKeyboardStops) private var stops
    @Environment(\.metalStopFocus) private var stop
    @FocusState private var mine: Bool
    @ViewBuilder func body(content: Content) -> some View {
        if let focus {
            if stops {
                // Opted in, the capsule is a stop without the Mac's Keyboard navigation setting.
                // A host that walks its own ring binds it alone: two bindings on the capsule left
                // the host's set and the capsule's own unset, so no ring showed.
                if let stop {
                    // Its own focus beside the host's: the ring reads it.
                    content.focusable().focusEffectDisabled().focused($mine).focused(stop.binding, equals: stop.id)
                        .preference(key: MetalIslandRingKey.self, value: mine)
                        .onKeyPress(keys: [.space, .return], phases: .down) { _ in action(); return .handled }
                } else {
                    content.focusable().focusEffectDisabled().focused(focus)
                        .onKeyPress(keys: [.space, .return], phases: .down) { _ in action(); return .handled }
                }
            } else {
                content.focused(focus)
            }
        } else {
            content
        }
    }
}

/// Island wears the web button's graphite cap (its wash follows the colorway), with no independent material recipe.
struct MetalIslandCapStyle: ButtonStyle {
    let focused: Bool
    /// Open, the capsule is the panel's title row: flush with the body, its cap only on hover.
    var flush = false

    func makeBody(configuration: Configuration) -> some View {
        MetalIslandCapBody(configuration: configuration, focused: focused, flush: flush)
    }
}

/// Words that change in place: the leaving and arriving words overlap, and the width settles
/// from the old words' to the new ones' on the settle spring, never in one frame.
private struct MetalIslandNested<Content: View>: View {
    let key: String
    let transition: AnyTransition
    let reduceMotion: Bool
    @ViewBuilder let content: () -> Content
    @State private var width: CGFloat?

    var body: some View {
        MetalIslandWidth(width: width) {
            ZStack(alignment: .leading) {
                content().id(key).transition(transition)
            }
        }
        .background(alignment: .leading) {
            // Measured at its own size, not at the width the last words left.
            content().fixedSize().hidden().onGeometryChange(for: CGFloat.self, of: { $0.size.width }) { next in
                guard let width, !reduceMotion else { self.width = next; return }
                guard next != width else { return }
                withAnimation(MetalMotion.resolve(.settle, reduceMotion: reduceMotion).animation) { self.width = next }
            }
        }
    }
}

/// The width the words settle through. Growing words keep their full length. They end in an ellipsis only when the
/// island's place is narrower than they are.
private struct MetalIslandWidth: Layout {
    var width: CGFloat?
    var animatableData: CGFloat {
        get { width ?? .zero }
        set { if width != nil { width = newValue } }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let own = subviews.first?.sizeThatFits(.unspecified) ?? .zero
        let wide = width ?? own.width
        return CGSize(width: min(wide, max(.zero, proposal.width ?? wide)), height: own.height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard let words = subviews.first else { return }
        let wide = width ?? words.sizeThatFits(.unspecified).width
        words.place(at: bounds.origin, proposal: bounds.width < wide - 0.5 ? ProposedViewSize(width: bounds.width, height: nil) : .unspecified)
    }
}

private struct MetalIslandCapBody: View {
    let configuration: ButtonStyleConfiguration
    let focused: Bool
    let flush: Bool
    @State private var hovering = false
    @Environment(\.isEnabled) private var enabled
    @Environment(\.metalColorway) private var colorway
    @MetalMotionPreference private var reduceMotion

    var body: some View {
        let recipe = MetalRecipes.button
        let shape = Capsule(style: .continuous)
        configuration.label
            .font(recipe.font("graphite.font"))
            .foregroundStyle(recipe.color("graphite.ink", colorway: MetalRecipeColorway(colorway))?.color ?? .clear)
            .padding(.horizontal, recipe.points("graphite.pad"))
            .frame(height: recipe.points("graphite.height"))
            .metalYields(ownHeight: false)
            .contentShape(shape)
            .background {
                Color.clear.metalObjectRecipe(recipe, part: "graphite", in: shape)
                    .opacity(flush && !hovering && !configuration.isPressed ? .zero : .one)
                    .animation(reduceMotion ? nil : MetalSprings.release.animation, value: flush)
            }
            .onHover { hovering = $0 }
            .overlay {
                // Shut, the ring is over the whole island: the outline would cut this one off.
                if focused && flush {
                    MetalRounded(radius: MetalRadius.pill).inset(by: -(recipe.points("self.focus-offset") + recipe.points("self.focus-width") / 2))
                        .stroke(MetalShared.focus.color, lineWidth: recipe.points("self.focus-width"))
                }
            }
            .offset(y: enabled && configuration.isPressed ? recipe.points("self.travel") : .zero)
            .animation(reduceMotion ? nil : MetalSprings.release.animation, value: configuration.isPressed)
            .opacity(enabled ? .one : recipe.scalar("self.disabled"))
    }
}

#if canImport(AppKit)
import AppKit

/// Window-scoped events; the probe never receives hits or steals the host's outside click.
struct MetalIslandDismissal: NSViewRepresentable {
    let isOpen: Bool
    let close: () -> Void
    func makeNSView(context: Context) -> MetalIslandEventView { MetalIslandEventView() }
    func updateNSView(_ view: MetalIslandEventView, context: Context) { view.isOpen = isOpen; view.close = close }
    static func dismantleNSView(_ view: MetalIslandEventView, coordinator: ()) { view.detach() }
}

final class MetalIslandEventView: NSView {
    var isOpen = false
    var close: (() -> Void)?
    private var monitor: Any?
    override func hitTest(_ point: NSPoint) -> NSView? { nil }
    override func viewDidMoveToWindow() {
        super.viewDidMoveToWindow()
        detach()
        guard window != nil else { return }
        monitor = NSEvent.addLocalMonitorForEvents(matching: [.leftMouseDown, .rightMouseDown, .keyDown]) { [weak self] event in
            guard let self, self.isOpen, let window = self.window, event.window === window else { return event }
            // Menus and child popups own their Escape before the island does.
            if event.type == .keyDown {
                guard event.keyCode == 53, NSApp.keyWindow === window,
                      NSApp.modalWindow == nil || NSApp.modalWindow === window else { return event }
                self.close?()
                return nil
            }
            if !self.bounds.contains(self.convert(event.locationInWindow, from: nil)) { self.close?() }
            return event
        }
    }
    func detach() { if let monitor { NSEvent.removeMonitor(monitor) }; monitor = nil }
}
#elseif canImport(UIKit)
import UIKit

struct MetalIslandDismissal: UIViewRepresentable {
    let isOpen: Bool
    let close: () -> Void
    func makeUIView(context: Context) -> MetalIslandEventView { MetalIslandEventView() }
    func updateUIView(_ view: MetalIslandEventView, context: Context) { view.isOpen = isOpen; view.close = close }
    static func dismantleUIView(_ view: MetalIslandEventView, coordinator: ()) { view.detach() }
}

final class MetalIslandEventView: UIView, UIGestureRecognizerDelegate {
    var isOpen = false
    var close: (() -> Void)?
    private weak var observedWindow: UIWindow?
    private lazy var tap: UITapGestureRecognizer = {
        let recognizer = UITapGestureRecognizer(target: self, action: #selector(closeIsland))
        recognizer.cancelsTouchesInView = false
        recognizer.delegate = self
        return recognizer
    }()
    override init(frame: CGRect) { super.init(frame: frame); isUserInteractionEnabled = false; isAccessibilityElement = false }
    @available(*, unavailable) required init?(coder: NSCoder) { fatalError() }
    override func didMoveToWindow() {
        super.didMoveToWindow(); detach()
        window?.addGestureRecognizer(tap); observedWindow = window
    }
    func detach() { observedWindow?.removeGestureRecognizer(tap); observedWindow = nil }
    func gestureRecognizer(_ recognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
        guard isOpen, let window, touch.view?.window === window else { return false }
        // A presented popup owns taps and Escape, even when UIKit hosts it in the same window.
        guard window.rootViewController?.presentedViewController == nil else { return false }
        return !bounds.contains(convert(touch.location(in: window), from: window))
    }
    func gestureRecognizer(_ recognizer: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }
    @objc private func closeIsland() { close?() }
}
#endif
