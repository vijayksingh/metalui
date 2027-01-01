import SwiftUI

// A region that scrolls up and down, over the system's own scroll view.
//
//   rest      no bar. The content fades out at an edge only when there is more past it
//   show      scrolling, or the pointer over the region: the bar fades in on the settle spring. The edge fades grow as
//             you move away from an edge and shrink as you come back to it
//   stop      600 ms later the bar fades out on the release spring
//   reach     the pointer on the bar widens the thumb from 4 to 8 on the part spring. On the Mac it can be dragged, and
//             a press beside it brings it there
//   keys      Tab stops at the region when there is more than shows: arrows, Page Up and Down, Space, Home and End scroll it
// Reduce Motion: the thumb's width snaps. The fades stay, because nothing in them travels.

/// A list or a text inside a fixed frame. Give it a height: like every scroll view, it takes all that it is offered.
///
///     MetalScrollArea("Notes") { ForEach(notes) { NoteRow($0) } }
///         .frame(height: 240)
///
/// To scroll it from outside, put it in a `ScrollViewReader` and scroll to the id of something inside.
public struct MetalScrollArea<Content: View>: View {
    private let label: String?
    private let radius: CGFloat
    private let onScroll: ((CGFloat) -> Void)?
    private let content: Content

    /// Where it is scrolled to. Kept out of the view's own state, so scrolling redraws the fades and the bar and nothing else.
    @State private var reading = MetalScrollReading()
    /// Whether there is more than shows.
    @State private var tall = false
    @State private var over = false
    @FocusState private var focused: Bool
    @Namespace private var whole
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalSnapshot) private var snapshot

    /// - Parameters:
    ///   - label: names the region for VoiceOver, when it is a place of its own.
    ///   - radius: the corners of the place it fills. The content is cut to them and the focus ring follows them.
    ///   - onScroll: how far down it is, in points, each time that changes.
    public init(_ label: String? = nil, radius: CGFloat = .zero, onScroll: ((CGFloat) -> Void)? = nil, @ViewBuilder content: () -> Content) {
        self.label = label
        self.radius = max(.zero, radius.finite(or: .zero))
        self.onScroll = onScroll
        self.content = content()
    }

    public var body: some View {
        if snapshot {
            // A still can't draw what is inside a scroll view.
            Color.clear
                .overlay(alignment: .top) { column }
                .clipShape(MetalRounded(radius: radius))
        } else {
            area
        }
    }

    private var column: some View {
        VStack(alignment: .leading, spacing: .zero) { content }
            .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var area: some View {
        ScrollViewReader { reader in
            scroller
                .mask { MetalScrollFade(reading: reading) }
                .clipShape(MetalRounded(radius: radius))
                .overlay(alignment: .trailing) {
                    if tall { MetalScrollBar(reading: reading, over: over, go: { share in go(to: share, reader) }) }
                }
                .background { stop(reader) }
                .overlay { ring }
                .onHover { over = $0 }
        }
        .modifier(MetalScrollName(label: label?.metalWords))
    }

    private var scroller: some View {
        ScrollView(.vertical, showsIndicators: false) {
            column
                .id(whole)
                .background { measure }
        }
        .coordinateSpace(.named(MetalScrollMetrics.space))
        .onGeometryChange(for: CGFloat.self, of: { $0.size.height }) { height in
            var place = reading.place
            place.shown = height
            keep(place)
        }
    }

    /// `onScrollGeometryChange` needs macOS 15 and iOS 18. Where the content is in the region says the same.
    private var measure: some View {
        GeometryReader { geometry in
            Color.clear.onChange(of: geometry.frame(in: .named(MetalScrollMetrics.space)), initial: true) { _, frame in
                var place = reading.place
                place.offset = -frame.minY
                place.whole = frame.height
                keep(place)
            }
        }
    }

    private func keep(_ place: MetalScrollPlace) {
        let was = reading.place
        guard place != was else { return }
        reading.place = place
        if tall != (place.most > MetalScrollMetrics.hair) { tall.toggle() }
        if place.offset != was.offset { onScroll?(place.offset) }
    }

    /// Lines up the same share of the content and of the region, which is that share of the whole way down.
    private func go(to share: CGFloat, _ reader: ScrollViewProxy) {
        reader.scrollTo(whole, anchor: UnitPoint(x: CGFloat.zero, y: share.within(0, 1)))
    }

    // MARK: The keyboard

    /// An empty stop behind the region. On the content itself it would take the keyboard from a field with every click.
    private func stop(_ reader: ScrollViewProxy) -> some View {
        Color.clear
            .metalKeyboardStop(tall)
            .focused($focused)
            .focusEffectDisabled()
            .onKeyPress(phases: [.down, .repeat]) { press in key(press, reader) }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }

    @ViewBuilder private var ring: some View {
        if focused && isEnabled {
            MetalRounded(radius: radius)
                .inset(by: -CGFloat(MetalRing.focusWidth) / 2)
                .stroke(MetalShared.focus.color, lineWidth: MetalRing.focusWidth)
                .allowsHitTesting(false)
        }
    }

    private func key(_ press: KeyPress, _ reader: ScrollViewProxy) -> KeyPress.Result {
        let place = reading.place
        guard place.most > .zero, press.modifiers.isDisjoint(with: [.command, .control, .option]) else { return .ignored }
        let line = CGFloat(MetalSpace.s40)
        // A page keeps what was fading at the edge in view.
        let page = max(line, place.shown - CGFloat(MetalRecipes.scrollArea.points("fade.size")))
        let to: CGFloat
        switch press.key {
        case .downArrow: to = place.offset + line
        case .upArrow: to = place.offset - line
        case .pageDown: to = place.offset + page
        case .pageUp: to = place.offset - page
        case .space: to = place.offset + (press.modifiers.contains(.shift) ? -page : page)
        case .home: to = .zero
        case .end: to = place.most
        default: return .ignored
        }
        go(to: to / place.most, reader)
        return .handled
    }
}

private enum MetalScrollMetrics {
    /// A region inside a region finds its own: the nearest with the name.
    static let space = "metalui.scroll-area"
    /// Less than this is rounding, not more to see.
    static let hair: CGFloat = 0.5
    /// The shortest a thumb gets, however long the content is.
    static let thumb = CGFloat(MetalSpace.s16)
}

private struct MetalScrollPlace: Equatable {
    /// How far down it is. Past an end while a finger pulls it there.
    var offset = CGFloat.zero
    var whole = CGFloat.zero
    var shown = CGFloat.zero

    var most: CGFloat { max(.zero, whole - shown) }
    var above: CGFloat { min(max(.zero, offset), most) }
    var share: CGFloat { most > .zero ? above / most : .zero }
}

private final class MetalScrollReading: ObservableObject {
    @Published var place = MetalScrollPlace()
}

private struct MetalScrollName: ViewModifier {
    let label: String?

    @ViewBuilder func body(content: Content) -> some View {
        if let label {
            content.accessibilityElement(children: .contain).accessibilityLabel(label)
        } else {
            content
        }
    }
}

/// What the region shows through: whole, but for an edge with more past it. An edge fades as far as there is to go, and no
/// further than the recipe's twenty.
private struct MetalScrollFade: View {
    @ObservedObject var reading: MetalScrollReading

    var body: some View {
        let place = reading.place
        let size = CGFloat(MetalRecipes.scrollArea.points("fade.size"))
        VStack(spacing: .zero) {
            LinearGradient(colors: [.clear, .black], startPoint: .top, endPoint: .bottom)
                .frame(height: min(size, place.above))
            Color.black
            LinearGradient(colors: [.black, .clear], startPoint: .top, endPoint: .bottom)
                .frame(height: min(size, place.most - place.above))
        }
    }
}

/// What the bar waits on: it goes some time after the last of these changed.
private struct MetalScrollStir: Equatable {
    let offset: CGFloat
    let busy: Bool
}

private struct MetalScrollBar: View {
    @ObservedObject var reading: MetalScrollReading
    /// The pointer is over the region.
    let over: Bool
    /// Scrolls to a share of the way down.
    let go: (CGFloat) -> Void
    @State private var shown = false
    @State private var reached = false
    /// Where on the thumb the hand is, while it is held.
    @State private var hold: CGFloat?
    @GestureState private var held = false
    @MetalMotionPreference private var reduceMotion
    @Environment(\.metalColorway) private var colorway

    private var inset: CGFloat { CGFloat(MetalRecipes.scrollArea.points("bar.inset")) }
    private var track: CGFloat { max(.zero, reading.place.shown - inset * 2) }
    private var length: CGFloat {
        let place = reading.place
        guard place.whole > .zero else { return .zero }
        return min(track, max(MetalScrollMetrics.thumb, track * place.shown / place.whole))
    }
    private var top: CGFloat { (track - length) * reading.place.share }

    var body: some View {
        let recipe = MetalRecipes.scrollArea
        let busy = over || hold != nil
        thumb
            .offset(y: inset + top)
            .frame(maxHeight: .infinity, alignment: .top)
            .frame(width: recipe.points("bar.size"))
            .contentShape(Rectangle())
            .onHover { reached = $0 }
            .modifier(MetalScrollGrip(drag: drag))
            .opacity(shown ? Double.one : .zero)
            .accessibilityHidden(true)
            .onChange(of: reading.place.offset) { show() }
            .onChange(of: busy, initial: true) { _, now in if now { show() } }
            .onChange(of: held) { _, now in if !now { hold = nil } }
            .task(id: MetalScrollStir(offset: reading.place.offset, busy: busy)) {
                guard !busy else { return }
                try? await Task.sleep(for: .metalWait(recipe.durationSeconds("bar.idle")))
                guard !Task.isCancelled else { return }
                withMetalAnimation(.release, reduceMotion: reduceMotion) { shown = false }
            }
    }

    private var thumb: some View {
        let recipe = MetalRecipes.scrollArea
        let wide = reached || hold != nil
        let ink = recipe.color("thumb.ink", colorway: MetalRecipeColorway(colorway)) ?? colorway.tokens.ink3
        return Capsule(style: .continuous)
            .fill(ink.color)
            .frame(width: recipe.points(wide ? "thumb.hover" : "thumb.width"), height: length)
            .metalAnimation(.part, value: wide)
    }

    private func show() {
        guard !shown else { return }
        withMetalAnimation(.settle, reduceMotion: reduceMotion) { shown = true }
    }

    private var drag: some Gesture {
        DragGesture(minimumDistance: .zero)
            .updating($held) { _, held, _ in held = true }
            .onChanged { gesture in follow(gesture) }
    }

    private func follow(_ gesture: DragGesture.Value) {
        let way = track - length
        guard way > .zero else { return }
        let start = gesture.startLocation.y - inset
        // Taken by the thumb, it stays under the hand where it was taken. Pressed beside it, the thumb comes to the hand.
        let onThumb = start >= top && start <= top + length
        let from = hold ?? (onThumb ? start - top : length / 2)
        hold = from
        go(((gesture.location.y - inset - from) / way).within(0, 1))
    }
}

/// On the Mac the bar takes the pointer. A finger scrolls the content itself, so there the bar lets it through.
private struct MetalScrollGrip<Drag: Gesture>: ViewModifier {
    let drag: Drag

    func body(content: Content) -> some View {
        #if os(macOS)
        content.gesture(drag)
        #else
        content.allowsHitTesting(false)
        #endif
    }
}
