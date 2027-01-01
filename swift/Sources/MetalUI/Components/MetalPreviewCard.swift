import SwiftUI

/* ─────────────────────────────────────────────────────────
 * PREVIEW CARD, what is behind a link, seen by resting on it
 *
 *   rest      the link, as it is
 *   wait      the pointer stays on it for 600 ms: passing over a link never flashes the card
 *   open      the popover's plate grows out of the link and can be read in 140 ms: an optional picture, the title,
 *             a line, where it goes
 *   linger    the pointer can move onto the card; it stays 300 ms after the pointer has left both
 *   close     gone in 100 ms
 * A link that takes the keyboard shows its card too. Reduce Motion: a fade.
 * ───────────────────────────────────────────────────────── */

/// What is behind a link: a picture, a title, a line and the host it goes to, on the popover's plate.
///
/// On its own it is the card. `metalPreviewCard` shows it beside a link:
///
///     MetalLink("Base UI", destination: url, external: true)
///         .metalPreviewCard { MetalPreviewCard("Base UI", description: "Unstyled, accessible parts.", host: "base-ui.com") }
public struct MetalPreviewCard: View {
    private let title: String
    private let description: String?
    private let host: String?
    private let image: URL?
    /// The picture that didn't load.
    @State private var missing: URL?
    @Environment(\.metalColorway) private var colorway

    /// - Parameter image: a picture of the destination. One that doesn't load is left out.
    public init(_ title: String, description: String? = nil, host: String? = nil, image: URL? = nil) {
        self.title = title
        self.description = description
        self.host = host
        self.image = image
    }

    private var recipe: MetalObjectRecipe { MetalRecipes.previewCard }

    public var body: some View {
        let width = CGFloat(recipe.points("self.width"))
        words
            .padding(MetalRecipes.popover.points("self.pad"))
            // Its own width, or its place when that is narrower.
            .frame(idealWidth: width, maxWidth: width, alignment: .leading)
            .metalFloatPlate(radius: CGFloat(MetalRecipes.popover.points("self.radius")))
            .accessibilityElement(children: .combine)
    }

    private var words: some View {
        VStack(alignment: .leading, spacing: recipe.points("self.gap")) {
            if let image, image != missing { picture(image) }
            if let title = title.metalWords {
                Text(title).metalLines(MetalType.title).foregroundStyle(colorway.tokens.ink.color)
            }
            if let description = description?.metalWords {
                Text(description).metalLines(MetalType.body).foregroundStyle(colorway.tokens.ink2.color)
            }
            if let host = host?.metalWords {
                Text(host).metalLines(MetalType.meta).foregroundStyle(colorway.tokens.ink3.color)
            }
        }
        .multilineTextAlignment(.leading)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// Its room is kept while it loads, so the words don't move when it arrives.
    private func picture(_ address: URL) -> some View {
        AsyncImage(url: address) { phase in
            switch phase {
            case .success(let image): pane(image)
            case .failure: Color.clear.frame(height: .zero).onAppear { missing = address }
            default: pane(nil)
            }
        }
        .accessibilityHidden(true)
    }

    private func pane(_ image: Image?) -> some View {
        Color.clear
            .frame(maxWidth: .infinity)
            .frame(height: recipe.points("self.image"))
            .overlay {
                if let image { image.resizable().aspectRatio(contentMode: .fill) }
            }
            .clipShape(RoundedRectangle(cornerRadius: recipe.points("self.radius"), style: .continuous))
    }
}

extension View {
    /// Shows a card about where this link goes, once the pointer has rested on it or the keyboard has reached it.
    ///
    /// Nothing in the card may be needed: the link itself says where it goes, and someone using touch never sees the card.
    /// - Parameters:
    ///   - isEnabled: false while there is nothing to show yet. The link works, and no card opens.
    ///   - edge: the side of the link it opens on. It takes the other side when only that has room.
    ///   - card: the card, or nil when there is none for this link.
    public func metalPreviewCard(isEnabled: Bool = true, edge: VerticalEdge = .bottom, card: @escaping () -> MetalPreviewCard?) -> some View {
        modifier(MetalPreviewCardModifier(edge: edge, card: isEnabled ? card() : nil))
    }
}

private struct MetalPreviewCardModifier: ViewModifier {
    let edge: VerticalEdge
    let card: MetalPreviewCard?
    @State private var shown = false
    @State private var overLink = false
    @State private var overCard = false
    /// The wait before it opens, or the time it stays after the pointer has gone.
    @State private var waiting: Task<Void, Never>?
    @FocusState private var focused: Bool
    @ObservedObject private var input = MetalInput.shared

    func body(content: Content) -> some View {
        content
            .focused($focused)
            .onKeyPress(.escape) {
                guard shown else { return .ignored }
                hide()
                return .handled
            }
            .metalPointerMoves { at in link(at != nil) }
            .metalFloat(isPresented: presented, edge: edge == .top ? .top : .bottom, align: .center,
                        gap: CGFloat(MetalRecipes.popover.points("self.offset")), takesKeyboard: false,
                        onHover: { over in plate(over) }) {
                card
            }
            // The card says more than the link's own name would, so the name doesn't open as well.
            .transformEnvironment(\.metalTooltipsHeld) { held in held = held || card != nil }
            .onChange(of: focused) { _, now in
                if now, input.byKey { ask() } else if !now { loosen() }
            }
            .onChange(of: card == nil) { _, none in if none { hide() } }
            // A link that is followed doesn't leave its card behind.
            .simultaneousGesture(TapGesture().onEnded { hide() })
            .onDisappear { waiting?.cancel() }
    }

    private var presented: Binding<Bool> {
        Binding(get: { shown && card != nil }, set: { now in if !now { hide() } })
    }

    private func link(_ over: Bool) {
        guard over != overLink else { return }
        overLink = over
        if over { ask() } else { loosen() }
    }

    private func plate(_ over: Bool) {
        overCard = over
        if over { waiting?.cancel() } else { loosen() }
    }

    private func wait(_ key: String, then act: @escaping @MainActor () -> Void) {
        waiting?.cancel()
        let time = Duration.milliseconds(Int(whole: MetalRecipes.previewCard.points(key)))
        waiting = Task { @MainActor in
            try? await Task.sleep(for: time)
            guard !Task.isCancelled else { return }
            act()
        }
    }

    private func ask() {
        waiting?.cancel()
        guard !shown, card != nil else { return }
        wait("self.delay") { if overLink || focused { shown = true } }
    }

    private func loosen() {
        waiting?.cancel()
        guard shown else { return }
        wait("self.close") { if !overLink && !overCard && !focused { hide() } }
    }

    private func hide() {
        waiting?.cancel()
        shown = false
        overCard = false
    }
}
