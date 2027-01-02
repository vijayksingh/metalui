import SwiftUI

/* ─────────────────────────────────────────────────────────
 * POPOVER, a small panel that comes out of its trigger
 *
 *    0 ms   the plate appears at .96, its side nearest the trigger held still, and grows into place on the
 *           chrome spring (no overshoot)
 *  140 ms   it can be read
 *   close   Escape, a click outside, or the trigger again: gone in 100 ms where it stands; the keyboard is back
 *           where it was
 * Opened by a key it is there at once. Reduce Motion: a fade.
 * The plate is the menu's frost; the popover recipe adds the padding, the width and the text.
 * ───────────────────────────────────────────────────────── */

/// Where along its trigger a popover lines up. `start` is the side reading begins on.
public enum MetalPopoverAlign: Sendable { case start, center, end }

/// A small panel that comes out of its trigger: a title, a line, and a few controls for one task.
///
///     MetalPopover("Rename region", description: "The name shows on its edge and in search.", isPresented: $open) {
///         MetalButton("Rename…") { open.toggle() }
///     } content: {
///         TextField("Name", text: $name)
///     }
///
/// To put the keyboard in a field of it yourself, keep the field and its `@FocusState` in a view of their own inside
/// `content`. On the Mac the popover is a window, and focus kept by the view it opens from doesn't reach into it.
///
/// The trigger's own action opens and closes it. To hold it open while something is being saved, give it a binding that
/// doesn't take the change.
public struct MetalPopover<Trigger: View, Content: View>: View {
    @Binding private var isPresented: Bool
    private let title: String
    private let description: String?
    private let arrowEdge: Edge
    private let align: MetalPopoverAlign
    private let trigger: Trigger
    private let content: Content
    @Environment(\.metalColorway) private var colorway

    /// - Parameters:
    ///   - arrowEdge: the side of the trigger it opens on. It takes the other side when only that has room.
    ///   - align: where along that side it lines up.
    public init(
        _ title: String,
        description: String? = nil,
        isPresented: Binding<Bool>,
        arrowEdge: Edge = .bottom,
        align: MetalPopoverAlign = .center,
        @ViewBuilder trigger: () -> Trigger,
        @ViewBuilder content: () -> Content
    ) {
        self.title = title
        self.description = description
        self._isPresented = isPresented
        self.arrowEdge = arrowEdge
        self.align = align
        self.trigger = trigger()
        self.content = content()
    }

    private var recipe: MetalObjectRecipe { MetalRecipes.popover }

    private var line: MetalFloatAlign {
        switch align {
        case .start: return .start
        case .center: return .center
        case .end: return .end
        }
    }

    public var body: some View {
        trigger.metalFloat(isPresented: $isPresented, edge: arrowEdge, align: line, gap: CGFloat(recipe.points("self.offset"))) { plate }
    }

    private var plate: some View {
        let radius = CGFloat(recipe.points("self.radius"))
        return MetalPopoverRoom(least: CGFloat(recipe.points("self.min-width")), most: CGFloat(recipe.points("self.max-width"))) {
            words
                .padding(recipe.points("self.pad"))
                // Taller than the room beside the trigger, it scrolls: its last button stays in reach.
                .metalScrollsWhenTall(atMost: .infinity)
        }
        .clipShape(MetalRounded(radius: radius))
        .metalFloatPlate(radius: radius)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(title)
    }

    private var words: some View {
        let title = self.title.metalWords, description = self.description?.metalWords
        let bodyGap = CGFloat(recipe.points("self.body-gap"))
        return VStack(alignment: .leading, spacing: .zero) {
            if let title {
                Text(title)
                    .metalLines(MetalType.title)
                    .foregroundStyle(colorway.tokens.ink.color)
                    .accessibilityAddTraits(.isHeader)
            }
            if let description {
                Text(description)
                    .metalLines(MetalType.body)
                    .foregroundStyle(colorway.tokens.ink2.color)
                    .padding(.top, title == nil ? .zero : CGFloat(recipe.points("self.gap")))
            }
            if Content.self != EmptyView.self {
                VStack(alignment: .leading, spacing: bodyGap) { content }
                    .padding(.top, title == nil && description == nil ? .zero : bodyGap)
            }
        }
        .multilineTextAlignment(.leading)
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// As wide as what is in it, between two widths. Past the wider one, words wrap; short of the other, what stretches fills it.
private struct MetalPopoverRoom: Layout {
    let least: CGFloat
    let most: CGFloat

    private func width(_ offered: CGFloat?, _ panel: LayoutSubview) -> CGFloat {
        let own = panel.sizeThatFits(.unspecified).width
        let wide = min(max(own.finite(or: most), least), most)
        guard let offered, offered.isFinite else { return wide }
        return min(wide, max(.zero, offered))
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let panel = subviews.first else { return .zero }
        let wide = width(proposal.width, panel)
        return CGSize(width: wide, height: panel.sizeThatFits(ProposedViewSize(width: wide, height: proposal.height)).height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, anchor: .topLeading, proposal: ProposedViewSize(bounds.size))
    }
}
