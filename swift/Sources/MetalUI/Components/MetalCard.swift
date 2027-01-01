import SwiftUI

// A person's thing, held on a raised plate.
//
//   rest      the raised surface: a picture, a title, a line, what the host adds, and a footer of actions
//   hover     only a card that opens something moves. It rises one grid step on the settle spring and the shadow under
//             it grows, and both go back when the pointer leaves
//   pressed   it comes back down, in the time a button takes to sink
//   focus     the green ring, when Tab has reached the card
//   selected  one of a set: the green ring, a little further out
// Reduce Motion: it stays where it is, and the shadow still grows.
//
// The pointer is read where the card rests, which doesn't move. So the rise can't take the card's edge out from under it.

/// One thing among several of its kind: a document, a project, a place.
///
///     MetalCard("Trip to Lisbon", description: "14 notes, 3 photos, a tram map.", selected: chosen)
///         .media { Image("lisbon").resizable().scaledToFill() }
///         .actions { MetalButton("Share", icon: .share, size: .compact, action: share) }
///         .onOpen { open(trip) }
///
/// A card with `onOpen` is pressed as a whole. Its actions are buttons of their own, above that press, so anything else
/// that can be pressed goes in `actions` too.
public struct MetalCard<Content: View, Media: View, Actions: View>: View {
    private let title: String
    private let description: String?
    private let selected: Bool
    private let content: Content
    private let picture: Media
    private let footer: Actions
    private let open: (() -> Void)?

    @State private var hovering = false
    @State private var pressed = false
    @FocusState private var focused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway
    @MetalMotionPreference private var reduceMotion

    /// - Parameter selected: one of a set, chosen: the green ring.
    public init(_ title: String, description: String? = nil, selected: Bool = false, @ViewBuilder content: () -> Content = { EmptyView() })
        where Media == EmptyView, Actions == EmptyView {
        self.init(title: title, description: description, selected: selected, content: content(), picture: EmptyView(), footer: EmptyView(), open: nil)
    }

    private init(title: String, description: String?, selected: Bool, content: Content, picture: Media, footer: Actions, open: (() -> Void)?) {
        self.title = title
        self.description = description
        self.selected = selected
        self.content = content
        self.picture = picture
        self.footer = footer
        self.open = open
    }

    /// What fills the top of the plate, out to its edges. It is cut to the place, so give a picture `scaledToFill()`.
    public func media<Picture: View>(@ViewBuilder _ media: () -> Picture) -> MetalCard<Content, Picture, Actions> {
        MetalCard<Content, Picture, Actions>(title: title, description: description, selected: selected, content: content,
                                             picture: media(), footer: footer, open: open)
    }

    /// The buttons at the foot of the card. They wrap when there is no room for them side by side.
    public func actions<Footer: View>(@ViewBuilder _ actions: () -> Footer) -> MetalCard<Content, Media, Footer> {
        MetalCard<Content, Media, Footer>(title: title, description: description, selected: selected, content: content,
                                          picture: picture, footer: actions(), open: open)
    }

    /// Where the card goes. With it the whole card is pressed, and it rises under the pointer.
    public func onOpen(_ open: @escaping () -> Void) -> MetalCard<Content, Media, Actions> {
        MetalCard(title: title, description: description, selected: selected, content: content, picture: picture, footer: footer, open: open)
    }

    private var corner: CGFloat { CGFloat(MetalRecipes.surface.points("radius.card")) }
    private var raised: Bool { open != nil && hovering && isEnabled }
    private var lift: CGFloat { raised && !pressed && !reduceMotion ? -CGFloat(MetalSpace.s4) : .zero }

    private var travel: Animation? {
        guard !reduceMotion else { return nil }
        return pressed ? .easeOut(duration: MetalRecipes.button.durationSeconds("self.press")) : MetalSprings.settle.animation
    }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: corner, style: .continuous)
        plate
            .metalObjectRecipe(MetalRecipes.surface, part: "self", state: "raise", in: shape)
            .background { shade(shape) }
            .overlay { ring }
            .offset(y: lift)
            .animation(travel, value: lift)
            .background { cover(shape) }
            .contentShape(shape)
            .onHover { hovering = $0 }
            .accessibilityElement(children: .contain)
    }

    // MARK: What is on the plate

    private var plate: some View {
        let recipe = MetalRecipes.card
        let pad = recipe.points("self.pad")
        let pictured = Media.self != EmptyView.self
        return VStack(alignment: .leading, spacing: .zero) {
            if pictured { bleed }
            words
                .padding(.horizontal, pad)
                .padding(.top, pictured ? recipe.points("self.footer-gap") : pad)
                .padding(.bottom, pad)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var bleed: some View {
        Color.clear
            .frame(height: MetalRecipes.card.points("self.media"))
            .frame(maxWidth: .infinity)
            .overlay { picture }
            .clipShape(UnevenRoundedRectangle(topLeadingRadius: corner, topTrailingRadius: corner, style: .continuous))
            .allowsHitTesting(open == nil)
    }

    private var words: some View {
        let recipe = MetalRecipes.card
        return VStack(alignment: .leading, spacing: recipe.points("self.gap")) {
            if let name = title.metalWords {
                Text(name)
                    .metalType(MetalType.title)
                    .foregroundStyle(colorway.tokens.ink.color)
                    .fixedSize(horizontal: false, vertical: true)
                    .allowsHitTesting(open == nil)
                    .accessibilityAddTraits(selected ? [.isHeader, .isSelected] : .isHeader)
                    // A card that opens says its name once, on the press that covers it.
                    .accessibilityHidden(open != nil)
            }
            if let line = description?.metalWords {
                Text(line)
                    .metalType(MetalType.body)
                    .foregroundStyle(colorway.tokens.ink2.color)
                    .fixedSize(horizontal: false, vertical: true)
                    .allowsHitTesting(open == nil)
            }
            content
                .metalType(MetalType.body)
                .foregroundStyle(colorway.tokens.ink2.color)
                .allowsHitTesting(open == nil)
            if Actions.self != EmptyView.self { buttons }
        }
        .multilineTextAlignment(.leading)
    }

    private var buttons: some View {
        let gap = CGFloat(MetalRecipes.card.points("self.footer-gap"))
        return MetalFlowLayout(spacing: gap, rowSpacing: gap) { footer }
            .padding(.top, gap)
    }

    // MARK: What is round it

    /// The press lies under the words, which let clicks through, and over nothing: the actions are in front of it.
    @ViewBuilder private func cover(_ shape: RoundedRectangle) -> some View {
        if let open {
            Button(action: open) { Color.clear.contentShape(shape) }
                .buttonStyle(MetalCardPress(pressed: $pressed))
                .metalKeyboardStop(press: open)
                .focused($focused)
                .focusEffectDisabled()
                .accessibilityLabel(title)
                .accessibilityAddTraits(selected ? [.isHeader, .isSelected] : .isHeader)
        }
    }

    private func shade(_ shape: RoundedRectangle) -> some View {
        MetalOuterShadows(layers: colorway == .graphite ? MetalCardLift.graphite : MetalCardLift.bone, shape: shape, excludesInterior: true)
            .opacity(raised ? Double.one : .zero)
            .metalAnimation(.settle, value: raised)
    }

    @ViewBuilder private var ring: some View {
        let card = MetalRecipes.card
        if focused && isEnabled && open != nil {
            outline(width: MetalRing.focusWidth, offset: MetalRing.focusOffset)
        } else if selected {
            outline(width: card.points("self.select-width"), offset: card.points("self.select-offset"))
        }
    }

    private func outline(width: Double, offset: Double) -> some View {
        MetalRounded(radius: corner)
            .inset(by: -CGFloat(offset + width / 2))
            .stroke(MetalShared.focus.color, lineWidth: width)
            .allowsHitTesting(false)
    }
}

/// Tells the card that it is held down.
private struct MetalCardPress: ButtonStyle {
    @Binding var pressed: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label.onChange(of: configuration.isPressed) { _, now in pressed = now }
    }
}

/// The shadow under a card that has risen. The recipe keeps it as CSS: across, down, blur, spread, colour.
private enum MetalCardLift {
    static let bone = read(.bone)
    static let graphite = read(.graphite)

    private static func read(_ colorway: MetalRecipeColorway) -> [MetalShadow] {
        guard let raw = MetalRecipes.card.text("lift.shadow", colorway: colorway),
              let paint = raw.range(of: "("), let close = raw.lastIndex(of: ")"), paint.upperBound <= close else { return [] }
        let lengths = raw[..<paint.lowerBound].split(separator: " ").compactMap { Double($0.replacingOccurrences(of: "px", with: "")) }
        let channels = raw[paint.upperBound..<close].split(separator: ",").compactMap { Double($0) }
        guard lengths.count == 4, channels.count == 4 else {
            metalWarn("the card recipe's lift.shadow can't be read")
            return []
        }
        let color = MetalRGBA(channels[0], channels[1], channels[2], channels[3])
        return [MetalShadow(inset: false, x: lengths[0], y: lengths[1], blur: lengths[2], spread: lengths[3], color: color)]
    }
}

/// A picture from an address, for a card's `media`. One that doesn't load leaves its place, in the well, and still says
/// what it was.
public struct MetalCardPicture: View {
    private let url: URL?
    private let label: String

    /// - Parameter label: what the picture shows, for VoiceOver. Without one it is passed over, as decoration is.
    public init(_ url: URL?, label: String = "") {
        self.url = url
        self.label = label
    }

    public var body: some View {
        place
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(label)
            .accessibilityAddTraits(.isImage)
            .accessibilityHidden(label.metalWords == nil)
    }

    @ViewBuilder private var place: some View {
        if let url {
            AsyncImage(url: url) { phase in
                if let image = phase.image { image.resizable().scaledToFill() }
                else if phase.error != nil { well }
                else { Color.clear }
            }
        } else { well }
    }

    private var well: some View {
        Color.clear.metalObjectRecipe(MetalRecipes.well, part: "self", state: "field", in: Rectangle())
    }
}
