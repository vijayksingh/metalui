import SwiftUI

// A folder on the canvas: a thing that holds blocks and takes little space. It is the closed state of a container.
// Unfolded, the same container is a region washed in the folder's colour.
//
//   shape     a translucent paper back with a tab, and a frosted flap in front. Both taper toward the foot, like a pocket
//   rest      up to six of its blocks peek up as cards, leaning 10° at the back to -5° at the front
//   hover     (and keyboard focus) the cards rise and fan, the back first and each 45 ms after the one behind it, on the
//             object spring. The flap tips to 45° on the hinge spring. Leaving, the front settles first
//   open      a block is held over it: the cards rise further and the flap opens to 55°. Also the first beat of unfolding
//   joining   a card is added at the front and the others make room. Its slot stays empty (`waiting`) until the block is
//             there. Past six, the oldest slides down into the pocket
//   landing   the flap swings shut past its rest and settles. The count changes at once
//   empty     no cards, and a count of 0
// Reduce Motion: every pose is there at once.

/// The six papers a folder comes in. The region it unfolds into takes the same one.
public typealias MetalFolderHue = MetalRegionHue

/// The picture at the top of a card.
public enum MetalFolderThumb {
    case blank
    case image(Image)
    /// A colour or a gradient, for a swatch or a link's tint.
    case fill(AnyShapeStyle)
    /// A picture to load. While it loads the place is empty.
    case url(URL)
}

/// One of a folder's blocks, seen over the flap.
public struct MetalFolderPeek {
    /// Who it is, so the card glides to its new place when another joins. Without one, its position is used.
    public var id: String?
    public var thumb: MetalFolderThumb
    /// A link's card has a blue line under its title.
    public var link: Bool
    /// Held empty: a thing is on its way into this slot, and becomes the card when it arrives.
    public var waiting: Bool

    public init(id: String? = nil, thumb: MetalFolderThumb = .blank, link: Bool = false, waiting: Bool = false) {
        self.id = id
        self.thumb = thumb
        self.link = link
        self.waiting = waiting
    }

    public init<Fill: ShapeStyle>(id: String? = nil, fill: Fill, link: Bool = false, waiting: Bool = false) {
        self.init(id: id, thumb: .fill(AnyShapeStyle(fill)), link: link, waiting: waiting)
    }
}

/// A folder on the canvas.
///
///     MetalFolder("poster refs", count: 3, peeks: blocks.suffix(3).map { MetalFolderPeek(id: $0.id, thumb: .image($0.picture)) },
///                 hue: .violet, open: isOver, landed: drops) { unfold(folder) }
///
/// A click is left to the host, which selects or drags it. A double-click opens it, and so does Return once Tab has reached it.
public struct MetalFolder: View {
    private let name: String
    private let count: Int
    private let peeks: [MetalFolderPeek]
    private let hue: MetalFolderHue
    private let open: Bool
    private let landed: Int
    private let onUnfold: (() -> Void)?

    @State private var hovering = false
    @State private var landing = MetalFolderLanding.still
    @State private var closing: Task<Void, Never>?
    @FocusState private var focused: Bool
    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalColorway) private var colorway
    @Environment(\.layoutDirection) private var direction
    @Environment(\.accessibilityReduceTransparency) private var reduceTransparency
    @MetalMotionPreference private var reduceMotion

    /// - Parameters:
    ///   - count: how many blocks it holds.
    ///   - peeks: the blocks that show, the front one last. The last six do, and a seventh is the one leaving.
    ///   - open: a block is held over it, or it is starting to unfold.
    ///   - landed: change it each time a block drops in (a counter), and the flap swings shut.
    ///   - onUnfold: open it into its region.
    public init(_ name: String, count: Int, peeks: [MetalFolderPeek] = [], hue: MetalFolderHue = .neutral,
                open: Bool = false, landed: Int = 0, onUnfold: (() -> Void)? = nil) {
        self.name = name
        self.count = max(0, count)
        self.peeks = peeks
        self.hue = hue
        self.open = open
        self.landed = landed
        self.onUnfold = onUnfold
    }

    /// Where the front card is while the folder is open: its centre, from the folder's top left corner, and its lean. A
    /// block being put in flies there before its card stops waiting.
    /// - Parameter cards: how many peek, the new one among them.
    public static func frontSlot(of cards: Int) -> (center: CGPoint, lean: Angle) {
        let recipe = MetalRecipes.folder
        let fan = MetalFolderFan(count: min(max(1, cards), MetalFolderFan.most))
        let place = fan.place(fan.count - 1, .open)
        let half = recipe.points("card.height") / 2, turn = place.lean * .pi / 180
        let foot = recipe.points("self.height") - recipe.points("card.bottom") + place.y
        let center = CGPoint(x: recipe.points("self.width") / 2 + place.x + half * sin(turn), y: foot - half * cos(turn))
        return (center, .degrees(place.lean))
    }

    private var finish: MetalRecipeColorway { MetalRecipeColorway(colorway) }
    private var unfolds: Bool { onUnfold != nil && isEnabled }
    private var pose: MetalFolderPose { open ? .open : isEnabled && (hovering || focused) ? .hover : .rest }
    private var blocks: String { "\(count) " + (count == 1 ? "block" : "blocks") }

    public var body: some View {
        let recipe = MetalRecipes.folder
        pocket
            .contentShape(MetalFolderReach(rise: pose.rise))
            .onHover { hovering = $0 }
            .simultaneousGesture(TapGesture(count: 2).onEnded { unfold() }, including: unfolds ? .all : .subviews)
            .metalKeyboardStop(unfolds, press: { unfold() })
            .focused($focused)
            .focusEffectDisabled()
            .metalFocusRing(focused && isEnabled, radius: recipe.points("back.radius"))
            .accessibilityElement(children: .ignore)
            .accessibilityLabel((name.metalWords ?? "No name") + ", folder of " + blocks)
            .accessibilityAddTraits(onUnfold == nil ? [] : .isButton)
            .accessibilityHint(unfolds ? "Opens the folder" : "")
            .accessibilityAction { unfold() }
            .onChange(of: landed) { _, _ in land() }
            .onDisappear { closing?.cancel(); landing = .still }
    }

    private func unfold() {
        if unfolds { onUnfold?() }
    }

    // MARK: The pocket

    private var pocket: some View {
        let recipe = MetalRecipes.folder
        return ZStack(alignment: .bottom) {
            shade(MetalFolderShade.back, tabbed: true, height: backHeight)
            back
            cards
            shade(MetalFolderShade.flap, tabbed: false, height: recipe.points("flap.height")).zIndex(recipe.scalar("shade.z"))
            flap.zIndex(recipe.scalar("flap.z"))
        }
        .frame(width: recipe.points("self.width"), height: recipe.points("self.height"), alignment: .bottom)
        // The tab is on the left in every language, as on the web. The words on the flap get their own direction back.
        .metalFromLeft()
    }

    private var backHeight: Double { MetalRecipes.folder.points("back.height") + MetalRecipes.folder.points("back.tab-rise") }

    private func ink(_ key: String) -> Color { MetalRecipes.folder.color(key, colorway: finish)?.color ?? .clear }

    private func shade(_ shade: MetalFolderShade, tabbed: Bool, height: Double) -> some View {
        MetalFolderOutline(tabbed: tabbed)
            .fill(ink("shade.ink"))
            .frame(height: height)
            .blur(radius: shade.blur)
            .scaleEffect(x: shade.across, y: shade.down, anchor: .bottom)
            .offset(y: shade.drop)
            .opacity(shade.strength)
            .allowsHitTesting(false)
    }

    private var back: some View {
        let outline = MetalFolderOutline(tabbed: true)
        let clear = MetalFolderGauge.read("shape.translucency") / 100
        let paper = [ink("hue.\(hue.rawValue)-top").opacity(clear), ink("hue.\(hue.rawValue)-bottom").opacity(clear)]
        return ZStack {
            outline.fill(LinearGradient(colors: paper, startPoint: .top, endPoint: .bottom))
                .metalAnimation(.settle, value: hue)
            edge(outline)
        }
        .frame(height: backHeight)
    }

    /// The light just inside the paper's edge, then the hairline on it.
    private func edge(_ outline: MetalFolderOutline) -> some View {
        ZStack {
            outline.stroke(ink("shape.light"), lineWidth: MetalFolderDraw.light)
                .clipShape(outline)
                .offset(y: MetalFolderDraw.hairline)
            outline.stroke(ink("shape.edge"), lineWidth: MetalFolderDraw.hairline)
        }
        .allowsHitTesting(false)
    }

    // MARK: The cards

    private var cards: some View {
        let shown = Array(peeks.suffix(MetalFolderFan.most + 1))
        // One more than the fan holds: the oldest, on its way down into the pocket.
        let pocketed = shown.count > MetalFolderFan.most ? 1 : 0
        let fan = MetalFolderFan(count: shown.count - pocketed)
        let keyed = Array(shown.enumerated()).metalKeyed { $0.element.id ?? "\($0.offset)" }
        return ForEach(Array(keyed.enumerated()), id: \.element.id) { index, one in
            card(one.element.element, at: index - pocketed, in: fan)
                .zIndex(Double(index + 1))
        }
    }

    private func card(_ peek: MetalFolderPeek, at index: Int, in fan: MetalFolderFan) -> some View {
        let recipe = MetalRecipes.folder
        let place = fan.place(index, pose), pocketed = index < 0
        let spring: Animation? = MetalMotion.resolve(.object, reduceMotion: reduceMotion).animation
        let travel: Animation? = spring?.delay(fan.wait(index, rising: pose != .rest))
        let fade: Animation? = reduceMotion ? nil : .easeOut(duration: recipe.durationSeconds("card.fade"))
        return MetalFolderCard(peek: peek)
            .opacity(peek.waiting ? Double.zero : Double.one)
            .animation(nil, value: peek.waiting)
            .opacity(pocketed ? Double.zero : Double.one)
            .animation(fade, value: pocketed)
            .rotationEffect(.degrees(place.lean), anchor: .bottom)
            .offset(x: place.x, y: place.y - recipe.points("card.bottom"))
            .animation(travel, value: place)
            .transition(.identity)
    }

    // MARK: The flap

    private var angle: Double { landing == .shutting ? MetalFolderDraw.shut : pose.flap }

    /// The web gives each half of the landing the whole spring, in its share of the time.
    private var swing: Animation? {
        let hinge: Animation? = MetalMotion.resolve(.hinge, reduceMotion: reduceMotion).animation
        switch landing {
        case .still: return hinge
        case .shutting: return hinge?.speed(1 / MetalFolderDraw.shutShare)
        case .settling: return hinge?.speed(1 / (1 - MetalFolderDraw.shutShare))
        }
    }

    private func land() {
        closing?.cancel()
        guard !reduceMotion else { landing = .still; return }
        landing = .shutting
        let whole = MetalSprings.hinge.duration
        closing = Task { @MainActor in
            try? await Task.sleep(for: .metalWait(whole * MetalFolderDraw.shutShare))
            guard !Task.isCancelled else { return }
            landing = .settling
            try? await Task.sleep(for: .metalWait(whole * (1 - MetalFolderDraw.shutShare)))
            guard !Task.isCancelled else { return }
            landing = .still
        }
    }

    private var flap: some View {
        let recipe = MetalRecipes.folder
        let outline = MetalFolderOutline(tabbed: false)
        return ZStack(alignment: .bottom) {
            if !reduceTransparency { frost.clipShape(outline) }
            outline.fill(flapPaper)
                .metalAnimation(.settle, value: hue)
            edge(outline)
            words
        }
        .frame(height: recipe.points("flap.height"))
        .modifier(MetalFolderHinge(angle: angle, distance: recipe.points("self.perspective"), eye: recipe.points("self.height") / 2))
        .animation(swing, value: angle)
    }

    private var frost: some View {
        let recipe = MetalRecipes.folder
        return MetalBackdropView(backdrop: MetalBackdrop(
            blur: recipe.filterNumber("flap.frost", function: "blur") ?? .zero,
            saturation: recipe.filterNumber("flap.frost", function: "saturate") ?? .one,
            dark: colorway == .graphite))
    }

    /// The paper's own colour, lifted, and thin enough for the cards behind to show. Solid under Reduce Transparency.
    private var flapPaper: Color {
        let recipe = MetalRecipes.folder
        guard let paper = recipe.color("hue.\(hue.rawValue)-top", colorway: finish),
              let lift = recipe.color("flap.lift", colorway: finish) else { return .clear }
        let share = MetalFolderDraw.paperShare, rest = 1 - share
        let thin = Double(recipe.text("flap.fill-opacity", colorway: finish) ?? "") ?? .one
        let mixed = MetalRGBA(paper.red * share + lift.red * rest, paper.green * share + lift.green * rest,
                              paper.blue * share + lift.blue * rest, reduceTransparency ? .one : thin)
        return mixed.color
    }

    private var words: some View {
        let recipe = MetalRecipes.folder
        return HStack(alignment: .bottom, spacing: MetalSpace.s8) {
            VStack(alignment: .leading, spacing: recipe.points("name.gap")) {
                if let name = name.metalWords { MetalLabel(name, style: .title) }
                MetalLabel("Folder · " + blocks)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            chip
        }
        .padding(.horizontal, recipe.points("flap.pad-x"))
        .padding(.bottom, recipe.points("flap.pad-bottom"))
        .environment(\.layoutDirection, direction)
    }

    private var chip: some View {
        let recipe = MetalRecipes.folder
        let size = recipe.points("count.size")
        let shape = Capsule(style: .continuous)
        let shadows = MetalFolderPaint.chip[finish] ?? []
        return Text(verbatim: "\(count)")
            .font(.metal(MetalFolderDraw.figure))
            .foregroundStyle(colorway.tokens.ink.color)
            .lineLimit(1)
            .padding(.horizontal, recipe.points("count.pad"))
            .frame(minWidth: size)
            .frame(height: size)
            .background {
                ZStack {
                    MetalOuterShadows(layers: shadows.filter { !$0.inset }, shape: shape, excludesInterior: true)
                    shape.fill(ink("count.background"))
                    MetalInnerShadows(layers: shadows.filter(\.inset), shape: shape)
                }
            }
            .fixedSize()
            .layoutPriority(1)
    }
}

// MARK: - One card

private struct MetalFolderCard: View {
    let peek: MetalFolderPeek
    @Environment(\.metalColorway) private var colorway

    private var finish: MetalRecipeColorway { MetalRecipeColorway(colorway) }
    private var inset: Double { MetalRecipes.folder.points("card.pad") + MetalFolderDraw.cardEdge }
    private var inner: Double { MetalRecipes.folder.points("card.width") - 2 * inset }

    private func ink(_ key: String) -> Color { MetalRecipes.folder.color(key, colorway: finish)?.color ?? .clear }

    var body: some View {
        let recipe = MetalRecipes.folder
        let shape = RoundedRectangle(cornerRadius: recipe.points("card.radius"), style: .continuous)
        VStack(alignment: .leading, spacing: .zero) {
            thumb
            line("card.line-lg-ink", thick: "card.line-lg", long: MetalFolderDraw.titleLine, below: MetalFolderDraw.wide)
            line(peek.link ? "card.line-blue" : "card.line-ink", thick: "card.line", long: .one, below: MetalFolderDraw.narrow)
            line("card.line-ink", thick: "card.line", long: MetalFolderDraw.lastLine, below: MetalFolderDraw.narrow)
        }
        .padding(.top, inset)
        .frame(width: recipe.points("card.width"), height: recipe.points("card.height"), alignment: .top)
        .background { plate(shape) }
        .overlay { shape.strokeBorder(ink("card.border"), lineWidth: MetalFolderDraw.cardEdge) }
    }

    private func plate(_ shape: RoundedRectangle) -> some View {
        let shadows = MetalFolderPaint.card[finish] ?? []
        return ZStack {
            MetalOuterShadows(layers: shadows.filter { !$0.inset }, shape: shape, excludesInterior: true)
            shape.fill(ink("card.background"))
            MetalInnerShadows(layers: shadows.filter(\.inset), shape: shape)
        }
    }

    private var thumb: some View {
        let recipe = MetalRecipes.folder
        let shape = RoundedRectangle(cornerRadius: recipe.points("card.thumb-radius"), style: .continuous)
        return Color.clear
            .frame(width: inner, height: recipe.points("card.thumb"))
            .overlay { picture }
            .clipShape(shape)
            .overlay { MetalInnerShadows(layers: MetalFolderDraw.thumbShadows, shape: shape) }
            .padding(.bottom, MetalFolderDraw.wide)
    }

    @ViewBuilder private var picture: some View {
        switch peek.thumb {
        case .blank: Color.clear
        case .image(let image): image.resizable().scaledToFill()
        case .fill(let fill): Rectangle().fill(fill)
        case .url(let url): MetalCardPicture(url)
        }
    }

    private func line(_ key: String, thick: String, long: Double, below: Double) -> some View {
        Capsule(style: .continuous)
            .fill(ink(key))
            .frame(width: inner * long, height: MetalRecipes.folder.points(thick))
            .padding(.bottom, below)
    }
}

// MARK: - Poses

private enum MetalFolderLanding { case still, shutting, settling }

private enum MetalFolderPose: String {
    case rest, hover, open

    /// How far the flap is tipped, in degrees.
    var flap: Double { MetalFolderGauge.read("flap.\(rawValue)") }
    /// How far the front card stands above its rest. The pointer may follow it there without leaving the folder.
    var rise: Double { self == .rest ? .zero : -MetalFolderGauge.read("fan.\(rawValue)-y-front") }
}

private struct MetalFolderPlace: Equatable {
    let x: Double
    let y: Double
    let lean: Double
}

/// Where each card of a pile stands. Depth runs from 0 at the back to 1 at the front.
private struct MetalFolderFan {
    static let most = Int(whole: MetalRecipes.folder.scalar("fan.max"))
    let count: Int

    private func depth(_ index: Int) -> Double { count > 1 ? Double(index) / Double(count - 1) : .one }

    /// An index under zero is the card that has gone down into the pocket.
    func place(_ index: Int, _ pose: MetalFolderPose) -> MetalFolderPlace {
        guard index >= 0 else {
            return MetalFolderPlace(x: .zero, y: MetalFolderGauge.read("fan.pocket-y"), lean: MetalFolderGauge.read("fan.pocket-r"))
        }
        let at = depth(index), part = "fan.\(pose.rawValue)"
        // More cards than three widen the fan a little, and fewer close it.
        let wide = (Double(count) / MetalFolderDraw.drawnFor).squareRoot().within(MetalFolderDraw.narrowest, MetalFolderDraw.widest)
        let x = (at - 0.5) * Double(count - 1) * MetalFolderGauge.read("fan.spread")
        let y = between(part + "-y-back", part + "-y-front", at)
        let lean = between(part + "-r-back", part + "-r-front", at) * wide
        return MetalFolderPlace(x: x, y: y, lean: lean)
    }

    /// The back lifts first. On the way down the front settles first.
    func wait(_ index: Int, rising: Bool) -> Double {
        let at = depth(index), turns = (rising ? at : 1 - at) * Double(max(0, count - 1))
        return max(.zero, turns) * MetalRecipes.folder.durationSeconds("fan.stagger")
    }

    private func between(_ back: String, _ front: String, _ at: Double) -> Double {
        let from = MetalFolderGauge.read(back), to = MetalFolderGauge.read(front)
        return from + (to - from) * at
    }
}

/// The recipe's lengths, angles and percentages that are written with their unit.
private enum MetalFolderGauge {
    static func read(_ key: String) -> Double {
        let raw = MetalRecipes.folder.text(key) ?? ""
        let number = raw.prefix { $0.isNumber || $0 == "-" || $0 == "." }
        guard let value = Double(String(number)) else {
            metalWarn("the folder recipe has no measure \(key)")
            return .zero
        }
        return value
    }
}

// MARK: - Shapes

/// The paper's outline. It tapers toward its foot. The back has a tab on the left of its top edge, and the flap has none.
private struct MetalFolderOutline: Shape {
    let tabbed: Bool

    func path(in rect: CGRect) -> Path {
        let recipe = MetalRecipes.folder
        let wide = rect.width
        let round = CGFloat(recipe.points(tabbed ? "back.radius" : "flap.radius"))
        let taper = CGFloat(recipe.points(tabbed ? "back.taper" : "flap.taper"))
        let top = tabbed ? CGFloat(recipe.points("back.tab-rise")) : CGFloat.zero
        let foot = rect.height
        guard wide > 2 * (round + taper), foot - top > 2 * round else { return Path(rect) }
        // How far the side has come in by the time the corner ends.
        let slip = taper * round / (foot - top)
        func at(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: rect.minX + x, y: rect.minY + y) }
        var path = Path()
        if tabbed {
            let tab = CGFloat(recipe.points("back.tab-width")), corner = MetalFolderDraw.tabCorner
            path.move(to: at(0, corner))
            path.addQuadCurve(to: at(corner, 0), control: at(0, 0))
            path.addLine(to: at(tab - 14, 0))
            path.addCurve(to: at(tab + 12, top), control1: at(tab - 4, 0), control2: at(tab, top))
        } else {
            path.move(to: at(round, top))
        }
        path.addLine(to: at(wide - round, top))
        path.addQuadCurve(to: at(wide - slip, top + round), control: at(wide, top))
        path.addLine(to: at(wide - taper + slip, foot - round))
        path.addQuadCurve(to: at(wide - taper - round, foot), control: at(wide - taper, foot))
        path.addLine(to: at(taper + round, foot))
        path.addQuadCurve(to: at(taper - slip, foot - round), control: at(taper, foot))
        if tabbed {
            path.addLine(to: at(0, top + round))
        } else {
            path.addLine(to: at(slip, top + round))
            path.addQuadCurve(to: at(round, top), control: at(0, top))
        }
        path.closeSubpath()
        return path
    }
}

/// The folder's box, and the room above it that its cards have risen into.
private struct MetalFolderReach: Shape {
    let rise: Double
    func path(in rect: CGRect) -> Path {
        Path(CGRect(x: rect.minX, y: rect.minY - CGFloat(rise), width: rect.width, height: rect.height + CGFloat(rise)))
    }
}

/// The flap turning on its foot, seen from in front of the middle of the folder.
///
/// SwiftUI's own 3D rotation looks from in front of the hinge, which draws the top of the flap ten points too high.
private struct MetalFolderHinge: GeometryEffect {
    /// Degrees, as CSS counts them: below zero the top edge comes toward you.
    var angle: Double
    let distance: Double
    /// How far above the hinge the eye is.
    let eye: Double

    var animatableData: Double {
        get { angle }
        set { angle = newValue }
    }

    func effectValue(size: CGSize) -> ProjectionTransform {
        let turn = angle * .pi / 180
        let away = CGFloat(sin(turn) / max(1, distance))
        let squash = CGFloat(cos(turn)) + CGFloat(eye) * away
        let middle = size.width / 2, foot = size.height
        var seen = ProjectionTransform()
        seen.m23 = -away
        seen.m33 = 1 + foot * away
        seen.m21 = middle * seen.m23
        seen.m31 = middle * seen.m33 - middle
        seen.m22 = foot * seen.m23 + squash
        seen.m32 = foot * seen.m33 - foot * squash
        return seen
    }
}

// MARK: - Values

/// What the web's folder classes say and the recipe doesn't name.
private enum MetalFolderDraw {
    static let hairline: CGFloat = 1
    static let light: CGFloat = 1.5
    static let tabCorner: CGFloat = 18
    static let cardEdge: Double = 0.5
    /// Under the picture and the title line, then under the other lines.
    static let wide: Double = 9, narrow: Double = 6
    static let titleLine: Double = 0.7, lastLine: Double = 0.6
    /// How much of the paper's colour is in the flap. The rest is the lift.
    static let paperShare: Double = 0.55
    /// Where the flap swings to before it settles, in degrees, and how much of the time that takes.
    static let shut: Double = -4, shutShare: Double = 0.55
    /// The fan is drawn for three cards.
    static let drawnFor: Double = 3, narrowest: Double = 0.8, widest: Double = 1.35
    static let thumbShadows = [
        MetalShadow(inset: true, x: 0, y: 0, blur: 0, spread: 0.5, color: MetalRGBA(0, 0, 0, 0.08)),
        MetalShadow(inset: true, x: 0, y: 0, blur: 6, spread: 1, color: MetalRGBA(255, 255, 255, 0.18)),
    ]
    static let figure = MetalTypeRole(
        name: "folder.count", family: .mono, size: MetalType.readout.size, line: MetalType.readout.size, weight: 600,
        tracking: 0, stretch: 1, uppercase: false, tabular: true, maxSize: nil
    )
}

/// The shadow under each paper: its own outline, blurred, a little smaller and lower.
private struct MetalFolderShade {
    let blur: Double
    let drop: Double
    let across: Double
    let down: Double
    let strength: Double

    static let back = MetalFolderShade(blur: MetalRecipes.folder.filterNumber("shape.shadow-blur", function: "blur") ?? .zero,
                                       drop: 14, across: 0.96, down: 0.92, strength: 1)
    static let flap = MetalFolderShade(blur: 8, drop: 6, across: 0.97, down: 0.9, strength: 0.7)
}

/// The recipe's shadows that are written as CSS: "inset x y blur spread colour", with commas between them.
private enum MetalFolderPaint {
    static let card = read("card.shadow")
    static let chip = read("count.shadow")

    private static func read(_ key: String) -> [MetalRecipeColorway: [MetalShadow]] {
        [.bone: stack(key, .bone), .graphite: stack(key, .graphite)]
    }

    private static func stack(_ key: String, _ colorway: MetalRecipeColorway) -> [MetalShadow] {
        var layers = [""], depth = 0
        for letter in MetalRecipes.folder.text(key, colorway: colorway) ?? "" {
            if letter == "(" { depth += 1 }
            if letter == ")" { depth -= 1 }
            if letter == ",", depth == 0 { layers.append("") } else { layers[layers.count - 1].append(letter) }
        }
        let read = layers.compactMap { layer($0) }
        if read.count != layers.count { metalWarn("the folder recipe's \(key) can't be read") }
        return read
    }

    private static func layer(_ raw: String) -> MetalShadow? {
        var words = raw.split(separator: " ").map { String($0) }
        let inset = words.first == "inset"
        if inset { words.removeFirst() }
        guard let last = words.popLast(), let color = paint(last) else { return nil }
        let lengths = words.compactMap { Double($0.replacingOccurrences(of: "px", with: "")) }
        guard lengths.count >= 2 else { return nil }
        return MetalShadow(inset: inset, x: lengths[0], y: lengths[1], blur: lengths.count > 2 ? lengths[2] : 0,
                           spread: lengths.count > 3 ? lengths[3] : 0, color: color)
    }

    private static func paint(_ raw: String) -> MetalRGBA? {
        if raw.hasPrefix("#") { return MetalRGBA(hex: raw) }
        guard let open = raw.firstIndex(of: "("), let close = raw.lastIndex(of: ")"), open < close else { return nil }
        let channels = raw[raw.index(after: open)..<close].split(separator: ",").compactMap { Double($0) }
        guard channels.count >= 3 else { return nil }
        return MetalRGBA(channels[0], channels[1], channels[2], channels.count > 3 ? channels[3] : 1)
    }
}
