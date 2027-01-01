import SwiftUI

// Tooltip (Soft Hardware spec §2, §8). Mirrors components/tooltip from MetalTooltipMetrics: a label chip in the colorway,
// "SELECT · V", 10 from its trigger after 120 ms, a fade on settle. It takes no hits.

/// One shown tooltip, published to the host at the window root.
public struct MetalTooltipEntry: Identifiable {
    public let id: String
    let label: String
    let shortcut: String?
    let edge: VerticalEdge
    let anchor: Anchor<CGRect>
}

/// Shown tooltips, as anchors: the host draws them above everything.
public struct MetalTooltipAnchorKey: PreferenceKey {
    public static let defaultValue: [MetalTooltipEntry] = []
    public static func reduce(value: inout [MetalTooltipEntry], nextValue: () -> [MetalTooltipEntry]) {
        value.append(contentsOf: nextValue())
    }
}

private struct MetalTooltipHostedKey: EnvironmentKey {
    static let defaultValue = false
}

private struct MetalTooltipEdgeKey: EnvironmentKey {
    static let defaultValue: VerticalEdge? = nil
}

private struct MetalTooltipsHeldKey: EnvironmentKey {
    static let defaultValue = false
}

extension EnvironmentValues {
    /// The side tooltips open on inside a container, where a control doesn't name one:
    /// a toolbar under the thing it acts on opens them below, off that thing's words.
    /// True while the container's own surface is open over its controls (a toolbar's menu):
    /// no tooltip shows, and one showing goes, so a name never sits over the rows.
    var metalTooltipsHeld: Bool {
        get { self[MetalTooltipsHeldKey.self] }
        set { self[MetalTooltipsHeldKey.self] = newValue }
    }

    var metalTooltipEdge: VerticalEdge? {
        get { self[MetalTooltipEdgeKey.self] }
        set { self[MetalTooltipEdgeKey.self] = newValue }
    }

    /// True under `metalTooltipHost()`: tooltips publish anchors instead of
    /// drawing in their trigger's layer.
    var metalTooltipHosted: Bool {
        get { self[MetalTooltipHostedKey.self] }
        set { self[MetalTooltipHostedKey.self] = newValue }
    }
}

private struct MetalTooltipModifier: ViewModifier {
    let label: String
    let shortcut: String?
    let named: VerticalEdge?
    @State private var shown = false
    @State private var pending: Task<Void, Never>?
    @State private var id = UUID().uuidString
    @MetalMotionPreference private var reduceMotion
    @Environment(\.metalTooltipHosted) private var hosted
    @Environment(\.metalTooltipEdge) private var inherited
    @Environment(\.metalTooltipsHeld) private var held
    /// The control's own edge, else its container's, else above.
    private var edge: VerticalEdge { named ?? inherited ?? .top }
    private var said: String { [label, shortcut].compactMap { $0?.metalWords }.joined(separator: ", ") }

    func body(content: Content) -> some View {
        content
            // Hosted: the chip is drawn at the window root, above every sibling and
            // outside every clip (the trigger's own layer cut it off, audit F-008).
            .anchorPreference(key: MetalTooltipAnchorKey.self, value: .bounds) { anchor in
                hosted && shown && !held ? [MetalTooltipEntry(id: id, label: label, shortcut: shortcut, edge: edge, anchor: anchor)] : []
            }
            // On its own, the chip has a small window: no sibling covers it, no scroller or window edge cuts it.
            .metalFloat(isPresented: .constant(shown && !hosted && !held), edge: edge == .top ? .top : .bottom, align: .center,
                        gap: CGFloat(MetalTooltipMetrics.gap), takesKeyboard: false, takesPointer: false, closesOutside: false) {
                MetalTooltipChip(label: label, shortcut: shortcut)
            }
            .onHover { hovering in
                pending?.cancel()
                if hovering, !said.isEmpty {
                    pending = Task { @MainActor in
                        try? await Task.sleep(for: .milliseconds(Int(MetalTooltipMetrics.delayMs)))
                        guard !Task.isCancelled else { return }
                        withMetalAnimation(.settle, reduceMotion: reduceMotion) { shown = true }
                    }
                } else {
                    withMetalAnimation(.settle, reduceMotion: reduceMotion) { shown = false }
                }
            }
            .simultaneousGesture(TapGesture().onEnded { pending?.cancel(); shown = false })
            // Held, a showing name goes for good: it doesn't return when the hold ends.
            .onChange(of: held) { _, now in if now { pending?.cancel(); shown = false } }
            .onDisappear { pending?.cancel(); shown = false }
            .accessibilityHint(said)
    }
}

/// Draws every shown tooltip above the content it hosts: centred on its
/// trigger, `gap` away, kept inside the host's bounds and flipped to the other
/// side when there is no room. It takes no hits.
private struct MetalTooltipHost: ViewModifier {
    @Environment(\.layoutDirection) private var direction

    func body(content: Content) -> some View {
        content
            .environment(\.metalTooltipHosted, true)
            .overlayPreferenceValue(MetalTooltipAnchorKey.self) { entries in
                GeometryReader { proxy in
                    ZStack(alignment: .topLeading) {
                        Color.clear
                        ForEach(entries) { entry in
                            let trigger = proxy[entry.anchor]
                            let bounds = proxy.size
                            MetalTooltipChip(label: entry.label, shortcut: entry.shortcut)
                                .environment(\.layoutDirection, direction)
                                .alignmentGuide(.leading) { d in
                                    let margin = MetalTooltipMetrics.gap
                                    return -min(max(trigger.midX - d.width / 2, margin), bounds.width - d.width - margin)
                                }
                                .alignmentGuide(.top) { d in
                                    let gap = MetalTooltipMetrics.gap
                                    let above = trigger.minY - gap - d.height
                                    let below = trigger.maxY + gap
                                    let fitsAbove = above >= gap
                                    let fitsBelow = below + d.height <= bounds.height - gap
                                    let top = entry.edge == .top ? (fitsAbove || !fitsBelow ? above : below)
                                                                 : (fitsBelow || !fitsAbove ? below : above)
                                    return -top
                                }
                                .transition(.opacity)
                        }
                    }
                }
                .metalFromLeft()
                .allowsHitTesting(false)
            }
    }
}

/// The chip in the colorway: the name, then the key dimmed.
struct MetalTooltipChip: View {
    let label: String
    let shortcut: String?
    @Environment(\.metalColorway) private var colorway

    /// Nothing to say, nothing shown.
    var body: some View { if label.metalWords != nil || shortcut?.metalWords != nil { chip } }

    private var chip: some View {
        let recipe = MetalRecipes.tooltip
        let cw = MetalRecipeColorway(colorway)
        let name = label.metalWords ?? "", key = shortcut?.metalWords ?? ""
        return (Text(name.uppercased()).foregroundColor((recipe.color("self.ink", colorway: cw) ?? colorway.tokens.ink).color)
            + Text(name.isEmpty || key.isEmpty ? key : " · \(key)").foregroundColor((recipe.color("key.ink", colorway: cw) ?? colorway.tokens.ink3).color))
            .font(.metal(MetalType.label))
            .tracking(MetalType.label.trackingPoints)
            .metalYields(floating: MetalRecipes.tooltip.points("self.max-width"))
            .padding(.vertical, MetalTooltipMetrics.padY)
            .padding(.horizontal, MetalTooltipMetrics.padX)
            .metalFloatPlate(recipe, radius: CGFloat(MetalRadius.pill))
            .accessibilityHidden(true)
    }
}

extension View {
    /// Names this icon-only control and its key, one hover away: `SELECT · V`.
    ///
    ///     Button(action: undo) { MetalIcon(.undo, size: 16) }
    ///         .accessibilityLabel("Undo")
    ///         .metalTooltip("Undo", shortcut: "⌘Z")
    ///
    /// The control keeps its own accessibility label: the tooltip is visual.
    public func metalTooltip(_ label: String, shortcut: String? = nil, edge: VerticalEdge? = nil) -> some View {
        modifier(MetalTooltipModifier(label: label, shortcut: shortcut, named: edge))
    }

    /// Holds every tooltip inside back while `held` (a toolbar whose menu is open over it).
    public func metalTooltipsHeld(_ held: Bool) -> some View {
        environment(\.metalTooltipsHeld, held)
    }

    /// The side the tooltips inside open on, where a control doesn't name its own.
    public func metalTooltipEdge(_ edge: VerticalEdge) -> some View {
        environment(\.metalTooltipEdge, edge)
    }

    /// Draws the tooltips of everything inside in this view instead of in small
    /// windows of their own. An app doesn't need it: a tooltip finds its own
    /// place on the screen. Use it where no window may open, such as a picture
    /// made from a view, and put it on a view that spans the whole of it.
    public func metalTooltipHost() -> some View {
        modifier(MetalTooltipHost())
    }

    /// The tooltip chip on its own, always shown: for docs and stills.
    public func metalTooltipChip(_ label: String, shortcut: String? = nil) -> some View {
        overlay(alignment: .top) {
            MetalTooltipChip(label: label, shortcut: shortcut)
                .alignmentGuide(.top) { d in d[.bottom] + MetalTooltipMetrics.gap }
        }
    }
}
