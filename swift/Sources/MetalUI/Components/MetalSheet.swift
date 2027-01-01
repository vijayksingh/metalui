import SwiftUI
#if os(macOS)
import AppKit
#endif

// A panel that slides in from an edge of the window.
//
//   open    the scrim fades; the sheet slides its whole size in on the surface spring; the keyboard goes into it
//   drag    it follows the finger one to one, away from its place and never past it
//   let go  more than half-way, or with a flick, it leaves on the release spring, sooner for a harder flick;
//           short of that it goes home on the settle spring
//   close   Escape, a click on the scrim, or a button of the host's: it leaves on the release spring, clicks go through
//           it from the first frame, and the keyboard goes back to where it was
// Reduce Motion: it fades in and out, with no slide.
//
// The plate and the scrim are the dialog's. The sheet recipe adds the edge, the grip and the sizes.

/// The edge a sheet comes from.
public enum MetalSheetEdge: Sendable {
    /// Beside the work, at the side reading ends on: an inspector.
    case trailing
    /// From below, as tall as what is in it: a phone sheet.
    case bottom
}

public extension View {
    /// A panel from an edge, drawn over this view. Put it on the window's root view: it fills the view it is on, and
    /// covers nothing outside it.
    ///
    ///     canvas.metalSheet("Region", description: "Trip to Lisbon · 14 notes", isPresented: $inspecting) {
    ///         MetalSwitch("Show on the canvas", isOn: $shown, showsLabel: true)
    ///         Spacer()
    ///         MetalButton("Done") { inspecting = false }
    ///     }
    ///
    /// The content is a column, and it scrolls when it is taller than the sheet may be. Keep a button in it that closes
    /// it: the drag and Escape are shortcuts.
    func metalSheet<Content: View>(_ title: String? = nil, description: String? = nil, isPresented: Binding<Bool>,
                                   edge: MetalSheetEdge = .trailing, @ViewBuilder content: @escaping () -> Content) -> some View {
        modifier(MetalSheetPresenter(title: title, description: description, isPresented: isPresented, edge: edge, panel: content))
    }
}

/// The sheet as a type, for the registry and parity checks.
public enum MetalSheet {}

/// How a drag ends. The same numbers as the web's drawer (Base UI), with speeds in points a second.
private enum MetalSheetPull {
    /// Let go past this share of its size, it leaves.
    static let share: CGFloat = 0.5
    /// However small it is, this far at least.
    static let least: CGFloat = 10
    /// Let go at this speed, it leaves from anywhere.
    static let flick: CGFloat = 500
    /// The speeds a flick is measured between.
    static let slowest: CGFloat = 200, fastest: CGFloat = 4000
    /// The times, in seconds, the rest of the way could take at that speed.
    static let soonest: CGFloat = 0.08, latest: CGFloat = 0.36
    /// The part of the release spring's time the hardest flick takes.
    static let hurry: CGFloat = 0.1

    /// The part of the release spring's time the rest of the way takes, for a speed: 1 for a slow one.
    static func time(rest: CGFloat, speed: CGFloat) -> Double {
        guard speed > slowest, rest > .zero else { return .one }
        let seconds = (rest / speed.within(slowest, fastest)).within(soonest, latest)
        let part = (seconds - soonest) / (latest - soonest)
        return Double(hurry + part * (1 - hurry))
    }
}

private struct MetalSheetPresenter<Panel: View>: ViewModifier {
    let title: String?
    let description: String?
    @Binding var isPresented: Bool
    let edge: MetalSheetEdge
    let panel: () -> Panel

    /// Whether it is drawn at all: from before it slides in until it has slid out.
    @State private var mounted = false
    /// Whether it is in its place. Otherwise it is its whole size away.
    @State private var open = false
    /// How far a finger has pulled it away from its place.
    @State private var pulled = CGFloat.zero
    @State private var speed = CGFloat.zero
    @State private var moved = Date.distantPast
    /// The part of the release spring's time it takes to leave.
    @State private var hurry = Double.one
    /// Its size along the way it slides; zero until it has been laid out.
    @State private var length = CGFloat.zero
    @State private var keyboard = MetalSheetKeyboard()
    @MetalMotionPreference private var reduceMotion
    @Environment(\.layoutDirection) private var direction
    @Environment(\.metalColorway) private var colorway
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    func body(content: Content) -> some View {
        content
            // Tab stays in the sheet: it passes over the controls behind it.
            .environment(\.metalKeyboardReach, !isPresented)
            .overlay {
                if mounted {
                    GeometryReader { geo in place(geo.size, geo.safeAreaInsets) }
                }
            }
            .zIndex(mounted ? Double.one : .zero)
            .onChange(of: isPresented, initial: true) { _, now in if now { ask() } else { leave() } }
            // Laid out, it knows how far away to start.
            .onChange(of: length) { _, now in if now > .zero { enter() } }
            .task(id: open) { await clear() }
    }

    // MARK: Its parts

    private func place(_ size: CGSize, _ safe: EdgeInsets) -> some View {
        // It reaches the window's own edges; what is in it stays clear of a notch, a title bar or the iPhone's keyboard.
        let whole = CGSize(width: size.width + safe.leading + safe.trailing, height: size.height + safe.top + safe.bottom)
        return ZStack(alignment: edge == .bottom ? .bottom : .trailing) {
            scrim
            sheet(whole, safe)
        }
        .frame(width: whole.width, height: whole.height)
        .clipped()
        .allowsHitTesting(isPresented)
        .offset(x: -safe.leading, y: -safe.top)
    }

    private var scrim: some View {
        let key = reduceTransparency ? "scrim.opaque" : "scrim.color"
        let ink = MetalRecipes.dialog.color(key, colorway: MetalRecipeColorway(colorway)) ?? colorway.tokens.scrim
        return Rectangle()
            .fill(ink.color)
            .contentShape(Rectangle())
            .onTapGesture { isPresented = false }
            .opacity(open ? Double.one : .zero)
            .animation(.easeOut(duration: open ? MetalMotionTokens.appear : MetalMotionTokens.vanish), value: open)
            .accessibilityHidden(true)
    }

    private func sheet(_ whole: CGSize, _ safe: EdgeInsets) -> some View {
        let side = edge
        let wide = min(CGFloat(MetalRecipes.sheet.points("self.width")) + safe.trailing, whole.width)
        let far = length > .zero ? length : max(whole.width, whole.height)
        let away = open || reduceMotion ? pulled : far
        return MetalSheetPanel(title: title, description: description, edge: edge, whole: whole, safe: safe,
                               close: { isPresented = false }, panel: panel)
            .frame(width: side == .trailing ? wide : whole.width)
            .onGeometryChange(for: CGFloat.self, of: { side == .trailing ? $0.size.width : $0.size.height }) { length = $0 }
            .contentShape(Rectangle())
            .gesture(drag)
            .offset(x: side == .trailing ? away : .zero, y: side == .bottom ? away : .zero)
            .opacity(open || !reduceMotion ? Double.one : .zero)
    }

    // MARK: Coming and going

    @MainActor private func ask() {
        // Asked for again on its way out, it turns round from where it is.
        guard !mounted else {
            keyboard.remember()
            enter()
            return
        }
        keyboard.remember()
        pulled = .zero
        hurry = .one
        length = .zero
        mounted = true
    }

    @MainActor private func enter() {
        guard isPresented, !open else { return }
        withMetalAnimation(.surface, reduceMotion: reduceMotion) {
            open = true
            pulled = .zero
        }
    }

    @MainActor private func leave() {
        guard mounted else { return }
        keyboard.giveBack()
        guard open else { mounted = false; return }
        let release = MetalMotion.resolve(.release, reduceMotion: reduceMotion).animation
        withAnimation(release?.speed(Double.one / max(hurry, Double(MetalSheetPull.hurry)))) { open = false }
    }

    /// Takes it away once it has left.
    @MainActor private func clear() async {
        guard !open, mounted, !isPresented else { return }
        try? await Task.sleep(for: .metalWait(MetalSprings.release.duration))
        guard !Task.isCancelled, !isPresented else { return }
        mounted = false
        pulled = .zero
        length = .zero
    }

    // MARK: The drag

    private var drag: some Gesture {
        // Measured in the window: the sheet itself moves under the finger.
        DragGesture(minimumDistance: MetalSpace.s2, coordinateSpace: .global)
            .onChanged { finger in
                let way = CGFloat(direction.metalRight)
                pulled = max(.zero, edge == .trailing ? finger.translation.width * way : finger.translation.height)
                speed = edge == .trailing ? finger.velocity.width * way : finger.velocity.height
                moved = finger.time
            }
            .onEnded { finger in letGo(at: finger.time) }
    }

    @MainActor private func letGo(at time: Date) {
        // A finger that stopped before it lifted isn't a flick.
        let flick = time.timeIntervalSince(moved) < MetalMotionTokens.vanish ? speed.finite(or: .zero) : .zero
        let past = pulled > max(length * MetalSheetPull.share, MetalSheetPull.least)
        if pulled > .zero, past || flick >= MetalSheetPull.flick {
            hurry = MetalSheetPull.time(rest: length - pulled, speed: flick)
            isPresented = false
        }
        // Short of it, or kept open by its host, it goes home.
        if isPresented {
            hurry = .one
            withMetalAnimation(.settle, reduceMotion: reduceMotion) { pulled = .zero }
        }
    }
}

/// The plate, what is on it, and the keyboard.
private struct MetalSheetPanel<Panel: View>: View {
    let title: String?
    let description: String?
    let edge: MetalSheetEdge
    /// The place it is in, out to the window's edges.
    let whole: CGSize
    let safe: EdgeInsets
    let close: () -> Void
    let panel: () -> Panel

    @FocusState private var focused: Bool
    @Environment(\.metalColorway) private var colorway
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

    private var recipe: MetalObjectRecipe { MetalRecipes.sheet }
    private var pad: CGFloat { CGFloat(recipe.points("self.pad")) }
    private var gap: CGFloat { CGFloat(recipe.points("self.gap")) }

    var body: some View {
        column
            .background { plate }
            .focusable()
            .focusEffectDisabled()
            .focused($focused)
            .onAppear { focused = true }
            .onKeyPress(.escape) {
                guard !metalIsComposing else { return .ignored }
                close()
                return .handled
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel(title?.metalWords ?? "Sheet")
            .accessibilityHint(description?.metalWords ?? "")
            .accessibilityAddTraits(.isModal)
            .accessibilityAction(.escape) { close() }
    }

    @ViewBuilder private var column: some View {
        switch edge {
        case .trailing: beside
        case .bottom: below
        }
    }

    /// As tall as its place, so a `Spacer` in it sends what follows to the foot.
    private var beside: some View {
        let room = max(.zero, whole.height - safe.top - safe.bottom - pad - pad)
        return words
            .frame(maxWidth: .infinity, minHeight: room, alignment: .topLeading)
            .metalScrollsWhenTall(atMost: .infinity, room: pad)
            .padding(.top, pad + safe.top)
            .padding(.bottom, pad + safe.bottom)
            .padding(.leading, pad)
            .padding(.trailing, pad + safe.trailing)
            .frame(maxHeight: .infinity, alignment: .top)
    }

    /// As tall as what is in it, up to its share of the place. The grip stays put.
    private var below: some View {
        let above = CGFloat(recipe.points("grip.gap")), height = CGFloat(recipe.points("grip.height"))
        let most = max(.zero, whole.height * tallest - above - height - gap - pad - safe.bottom)
        return VStack(spacing: gap) {
            Color.clear
                .frame(width: recipe.points("grip.width"), height: height)
                .metalObjectRecipe(MetalRecipes.`switch`, part: "self", in: Capsule(style: .continuous))
                .padding(.top, above)
                .accessibilityHidden(true)
            words
                .frame(maxWidth: .infinity, alignment: .topLeading)
                .metalScrollsWhenTall(atMost: most, room: gap)
        }
        .padding(.bottom, pad + safe.bottom)
        .padding(.leading, pad + safe.leading)
        .padding(.trailing, pad + safe.trailing)
    }

    private var words: some View {
        VStack(alignment: .leading, spacing: gap) {
            if let title = title?.metalWords {
                Text(title)
                    .metalType(MetalType.title)
                    .foregroundStyle(colorway.tokens.ink.color)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityAddTraits(.isHeader)
            }
            if let description = description?.metalWords {
                Text(description)
                    .metalType(MetalType.body)
                    .foregroundStyle(colorway.tokens.ink2.color)
                    .fixedSize(horizontal: false, vertical: true)
            }
            panel()
        }
    }

    /// Rounded on its inner edge only.
    private var shape: UnevenRoundedRectangle {
        let corner = CGFloat(recipe.points("self.radius"))
        switch edge {
        case .trailing: return UnevenRoundedRectangle(topLeadingRadius: corner, bottomLeadingRadius: corner, style: .continuous)
        case .bottom: return UnevenRoundedRectangle(topLeadingRadius: corner, topTrailingRadius: corner, style: .continuous)
        }
    }

    /// The part of its place's height a sheet from below may take: the recipe writes it as the web does, "85dvh".
    private var tallest: CGFloat {
        let share = (recipe.text("self.max-height") ?? "").replacingOccurrences(of: "dvh", with: "")
        return CGFloat(Double(share) ?? 100) / 100
    }

    private var plate: some View {
        let surface = MetalRecipes.surface
        return ZStack {
            if reduceTransparency {
                shape.fill(colorway.tokens.frostOpaque.color)
            } else {
                MetalBackdropView(backdrop: MetalBackdrop(
                    blur: surface.filterNumber("blur.plate", function: "blur") ?? .zero,
                    saturation: surface.filterNumber("blur.plate", function: "saturate") ?? .one,
                    dark: colorway == .graphite))
                    .clipShape(shape)
            }
            Color.clear.metalObjectRecipe(surface, part: "self", state: "plate", in: shape)
        }
        .allowsHitTesting(false)
    }
}

/// Where the keyboard was when the sheet opened, so it can go back there.
private final class MetalSheetKeyboard {
    #if os(macOS)
    private weak var window: NSWindow?
    private weak var before: NSResponder?
    #endif

    @MainActor func remember() {
        #if os(macOS)
        window = NSApp.currentEvent?.window ?? NSApp.keyWindow
        let held = window?.firstResponder
        // While a text field is typed in, the window's one editor has the keyboard on the field's behalf.
        if let editor = held as? NSTextView, editor.isFieldEditor, let field = editor.delegate as? NSResponder { before = field }
        else { before = held }
        #endif
    }

    @MainActor func giveBack() {
        #if os(macOS)
        defer { window = nil; before = nil }
        guard let window, let view = before as? NSView, view.window === window else { return }
        window.makeFirstResponder(view)
        #endif
    }
}
