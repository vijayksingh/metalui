import SwiftUI

// A person as a small raised disc, and people together as a stack of them.
//
//   rest      the initials in the second ink on the raised surface
//   photo     fades in over the initials on the settle spring once it has loaded; one that fails never shows
//   presence  the lamp at the lower end corner, on a ring of the page's ground
//   group     discs overlap, each ringed in the ground; a +N disc counts the rest
//   open      under the pointer the discs spread one grid step apart on the object spring, and go back together on the
//             release spring
// Reduce Motion: the photo is there at once and the stack doesn't spread.

public enum MetalAvatarSize: Sendable {
    case small, regular, large

    fileprivate var side: CGFloat {
        switch self {
        case .small: return CGFloat(MetalRecipes.avatar.points("size.small"))
        case .regular: return CGFloat(MetalRecipes.avatar.points("size.regular"))
        case .large: return CGFloat(MetalRecipes.avatar.points("size.large"))
        }
    }

    fileprivate var type: MetalTypeRole {
        switch self {
        case .small: return MetalType.meta
        case .regular: return MetalType.ui
        case .large: return MetalType.title
        }
    }
}

/// Whether the person is here. The lamp holds steady: `waiting` is someone who is away, and nothing is loading.
public enum MetalAvatarPresence: Sendable {
    case live, waiting, off

    fileprivate var lamp: MetalLEDKind {
        switch self {
        case .live: return .live
        case .waiting: return .waiting
        case .off: return .off
        }
    }

    fileprivate var words: String {
        switch self {
        case .live: return "here"
        case .waiting: return "away"
        case .off: return "offline"
        }
    }
}

/// A person as a small raised disc: a photo, or their initials until there is one.
///
///     MetalAvatar(name: "Ana Rocha", photo: ana.photo, size: .large, presence: .live)
public struct MetalAvatar: View {
    private let name: String
    private let image: Image?
    private let photo: URL?
    private let size: MetalAvatarSize
    private let presence: MetalAvatarPresence?
    private let label: String
    @MetalMotionPreference private var reduceMotion

    /// - Parameters:
    ///   - name: gives the initials, and the label with the presence: "Ana Rocha, here".
    ///   - image: their photo, when the host has it. Given later, it fades in.
    ///   - photo: where their photo is. The initials stay until it has loaded, and for good if it fails.
    ///   - accessibilityLabel: the whole label, independent of the initials, so say the presence in it when it matters.
    ///     An empty one makes the disc decorative.
    public init(name: String, image: Image? = nil, photo: URL? = nil, size: MetalAvatarSize = .regular,
                presence: MetalAvatarPresence? = nil, accessibilityLabel: String? = nil) {
        self.name = name
        self.image = image
        self.photo = photo
        self.size = size
        self.presence = presence
        let own = name.metalWords.map { words in presence.map { "\(words), \($0.words)" } ?? words }
        self.label = accessibilityLabel ?? own ?? ""
    }

    private var fade: Animation? { reduceMotion ? nil : MetalSprings.settle.animation }

    public var body: some View {
        MetalAvatarDisc(size: size) {
            MetalAvatarLetters(text: MetalInitials.of(name), size: size)
            picture
        }
        .animation(fade, value: image != nil)
        .overlay(alignment: .bottomTrailing) { lamp }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(label)
        .accessibilityAddTraits(.isImage)
        .accessibilityHidden(label.isEmpty)
    }

    @ViewBuilder private var picture: some View {
        if let image {
            fitted(image).transition(.opacity)
        } else if let photo {
            AsyncImage(url: photo, transaction: Transaction(animation: fade)) { phase in
                // The clear layer is always there: with nothing drawn the loading never starts.
                ZStack {
                    Color.clear
                    if let image = phase.image { fitted(image).transition(.opacity) }
                }
            }
        }
    }

    private func fitted(_ image: Image) -> some View {
        image.resizable().scaledToFill()
            .frame(width: size.side, height: size.side)
            .clipShape(Circle())
    }

    @ViewBuilder private var lamp: some View {
        if let presence {
            MetalLED(presence.lamp, size: size == .large ? .default : .small, gesture: .steady)
                .background { MetalAvatarGround() }
        }
    }
}

/// Someone in a `MetalAvatarGroup`.
public struct MetalAvatarPerson {
    public let name: String
    public let image: Image?
    public let photo: URL?
    public let presence: MetalAvatarPresence?
    public let accessibilityLabel: String?

    public init(_ name: String, image: Image? = nil, photo: URL? = nil, presence: MetalAvatarPresence? = nil, accessibilityLabel: String? = nil) {
        self.name = name
        self.image = image
        self.photo = photo
        self.presence = presence
        self.accessibilityLabel = accessibilityLabel
    }
}

/// People together: overlapping discs that spread under the pointer, like a stack opening.
///
///     MetalAvatarGroup("Shared with", people: [MetalAvatarPerson("Ana Rocha"), MetalAvatarPerson("Ben Okafor")])
public struct MetalAvatarGroup: View {
    private let label: String
    private let people: [MetalAvatarPerson]
    private let rest: Int
    private let size: MetalAvatarSize
    @State private var spread = false
    @MetalMotionPreference private var reduceMotion

    /// - Parameters:
    ///   - label: names the group: "Shared with".
    ///   - max: with more people than this, the last disc counts the ones that aren't shown.
    public init(_ label: String, people: [MetalAvatarPerson], max: Int = 4, size: MetalAvatarSize = .regular) {
        let most = Swift.max(1, max)
        let shown = people.count > most ? Array(people.prefix(most - 1)) : people
        self.label = label
        self.people = shown
        self.rest = people.count - shown.count
        self.size = size
    }

    public var body: some View {
        let keyed = Array(people.metalKeyed(by: { $0.name }).enumerated())
        HStack(spacing: -CGFloat(MetalRecipes.avatar.points("group.overlap"))) {
            ForEach(keyed, id: \.element.id) { entry in
                disc(at: entry.offset) { avatar(entry.element.element) }
            }
            if rest > 0 { disc(at: people.count) { more } }
        }
        .onHover { spread = $0 }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(label)
    }

    private func avatar(_ person: MetalAvatarPerson) -> some View {
        MetalAvatar(name: person.name, image: person.image, photo: person.photo, size: size,
                    presence: person.presence, accessibilityLabel: person.accessibilityLabel)
    }

    private var more: some View {
        MetalAvatarDisc(size: size) { MetalAvatarLetters(text: "+\(rest)", size: size) }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("\(rest) more")
            .accessibilityAddTraits(.isImage)
    }

    private func disc<Disc: View>(at place: Int, @ViewBuilder _ disc: () -> Disc) -> some View {
        let step = CGFloat(MetalRecipes.avatar.points("group.spread"))
        let apart = spread && !reduceMotion
        return disc()
            .background { MetalAvatarGround() }
            .offset(x: apart ? step * CGFloat(place) : .zero)
            .animation(MetalMotion.resolve(spread ? .object : .release, reduceMotion: reduceMotion).animation, value: apart)
    }
}

// MARK: The parts

private struct MetalAvatarDisc<Face: View>: View {
    let size: MetalAvatarSize
    let face: Face

    init(size: MetalAvatarSize, @ViewBuilder face: () -> Face) {
        self.size = size
        self.face = face()
    }

    var body: some View {
        ZStack { face }
            .frame(width: size.side, height: size.side)
            .metalObjectRecipe(MetalRecipes.surface, part: "self", state: "raise-sm", in: Circle())
            .contentShape(Circle())
    }
}

/// Letters that stay inside the disc: two emoji, or a count of thousands, are drawn smaller.
private struct MetalAvatarLetters: View {
    let text: String
    let size: MetalAvatarSize
    @Environment(\.metalColorway) private var colorway
    private let least: CGFloat = 0.5

    var body: some View {
        Text(verbatim: text)
            .metalType(size.type)
            .monospacedDigit()
            .lineLimit(1)
            .minimumScaleFactor(least)
            .foregroundStyle(colorway.tokens.ink2.color)
    }
}

/// A ring of the page's ground, so a disc or a lamp stands clear of the disc under it.
private struct MetalAvatarGround: View {
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let recipe = MetalRecipes.avatar
        let ink = recipe.color("ring.ink", colorway: MetalRecipeColorway(colorway)) ?? colorway.tokens.s
        let width = CGFloat(recipe.points("ring.width"))
        Circle().inset(by: -width).fill(ink.color).allowsHitTesting(false)
    }
}

/// The first letters of the first and last names: "Ana Rocha" is AR.
enum MetalInitials {
    static func of(_ name: String) -> String {
        let letters = name.split(whereSeparator: { $0.isWhitespace }).compactMap { letter(of: $0) }
        guard let first = letters.first else { return "" }
        guard letters.count > 1, let last = letters.last else { return first.uppercased() }
        // Arabic letters side by side join into a syllable. A mark between them keeps them two initials.
        let joins = joining(first) && joining(last)
        return (first + (joins ? "\u{200C}" : "") + last).uppercased()
    }

    /// One whole letter as a reader sees it: a flag or a family is several characters inside, and half of one is a broken
    /// box. The marks that only say which way a name reads aren't letters.
    private static func letter(of word: Substring) -> String? {
        word.first { mark in !mark.unicodeScalars.allSatisfy { silent($0) } }.map { String($0) }
    }

    private static func silent(_ scalar: Unicode.Scalar) -> Bool {
        let kind = scalar.properties.generalCategory
        return kind == .format || kind == .control
    }

    private static func joining(_ letter: String) -> Bool {
        letter.unicodeScalars.contains { scalar in
            (0x0600...0x08FF).contains(scalar.value) || (0xFB50...0xFDFF).contains(scalar.value) || (0xFE70...0xFEFC).contains(scalar.value)
        }
    }
}
