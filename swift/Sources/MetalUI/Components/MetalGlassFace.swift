import CoreText
import SwiftUI

// Glass faces. Mirrors the glass-face recipe (MetalRecipes.glassFace): a bezel in the colorway around a
// screen with a glare and a shaded rim, a tag with an LED. A link face glows in a hue taken from
// its host; a code face shows numbered lines. Every value is the recipe's.

/// Whether a glass face wears its bezel. `.bare` drops the rim and the glare: the screen fills the
/// face's outline at the bezel's outer radius and keeps only the bezel's blurred outer shadows (no
/// hairline ring), so it still floats. The face's outer size is the same either way.
public enum MetalFaceFrame: Sendable, Equatable {
    case framed, bare
}

private struct MetalFaceFrameKey: EnvironmentKey {
    static let defaultValue: MetalFaceFrame = .framed
}

extension EnvironmentValues {
    /// Whether glass faces below wear their bezel.
    public var metalFaceFrame: MetalFaceFrame {
        get { self[MetalFaceFrameKey.self] }
        set { self[MetalFaceFrameKey.self] = newValue }
    }
}

extension View {
    /// Sets whether glass faces below wear their bezel.
    public func metalFaceFrame(_ frame: MetalFaceFrame) -> some View {
        environment(\.metalFaceFrame, frame)
    }
}

extension MetalFaceFrame {
    /// The screen's inset from the face's outline.
    public var inset: CGFloat { self == .framed ? MetalRecipes.glassFace.points("self.pad") : .zero }
    /// The screen's corner radius: inside the bezel, or the bezel's own outline when bare.
    public var screenRadius: CGFloat {
        MetalRecipes.glassFace.points(self == .framed ? "screen.radius" : "self.radius")
    }
}

/// Around a screen: the bezel when framed; only the bezel's outer shadows when bare.
private struct MetalFaceShell: ViewModifier {
    let frame: MetalFaceFrame
    @Environment(\.metalColorway) private var colorway

    func body(content: Content) -> some View {
        let r = MetalRecipes.glassFace
        let outline = RoundedRectangle(cornerRadius: r.points("self.radius"), style: .continuous)
        if frame == .framed {
            content
                .padding(frame.inset)
                .metalObjectRecipe(r, part: "self", in: outline)
        } else {
            content.background {
                // The lift only: a hairline ring (no blur) would draw the rim's edge back.
                MetalOuterShadows(layers: r.shadows("self", colorway: MetalRecipeColorway(colorway)).filter { !$0.inset && $0.blur > 0 },
                                  shape: outline, excludesInterior: true)
                    .allowsHitTesting(false)
            }
        }
    }
}

/// The bezel and screen every glass face shares; `screen` names the screen's fill part, if the face has one there.
private struct MetalGlassBody<Content: View>: View {
    let screen: String?
    let own: MetalRGBA?
    let screenRecipe: MetalObjectRecipe?
    let underlay: Image?
    let underlayOpacity: Double
    let content: Content
    @Environment(\.metalColorway) private var colorway
    @Environment(\.metalFaceFrame) private var frame

    init(screen: String?, own: MetalRGBA? = nil, screenRecipe: MetalObjectRecipe? = nil,
         underlay: Image? = nil, underlayOpacity: Double = .one, @ViewBuilder content: () -> Content) {
        self.screen = screen
        self.own = own
        self.screenRecipe = screenRecipe
        self.underlay = underlay
        self.underlayOpacity = underlayOpacity
        self.content = content()
    }

    /// The screen's radial glow as an ellipse sized like the CSS one (its `reach` is the ellipse's
    /// horizontal radius over the screen's width, the recipe's `<screen>.reach`).
    private var glow: (stops: [MetalRecipeStop], center: UnitPoint, reach: CGFloat)? {
        let r = MetalRecipes.glassFace
        guard let screen, let reach = r.number(screen + ".reach"),
              case .radial(let center, let stops)? = r.fills(screen).first else { return nil }
        return (stops, UnitPoint(x: center.x, y: center.y), CGFloat(reach))
    }

    var body: some View {
        let r = MetalRecipes.glassFace
        let screenShape = RoundedRectangle(cornerRadius: frame.screenRadius, style: .continuous)
        ZStack {
            Color.clear.metalObjectRecipe(r, part: "screen", in: screenShape)
            if let glow {
                // CSS `radial-gradient(120% 90% at 85% 0%, …)`: an ellipse wider than the screen.
                screenShape.fill(EllipticalGradient(
                    stops: glow.stops.map { Gradient.Stop(color: $0.paint.resolved(self: own).color, location: $0.location) },
                    center: glow.center, startRadiusFraction: 0, endRadiusFraction: glow.reach))
            } else if let screen {
                Color.clear.metalObjectRecipe(r, part: screen, in: screenShape, self: own)
            }
            if let screenRecipe {
                Color.clear.metalObjectRecipe(screenRecipe, part: "screen", in: screenShape, self: own)
            }
            if let underlay {
                GeometryReader { geometry in
                    underlay.resizable().scaledToFill()
                        .frame(width: geometry.size.width, height: geometry.size.height)
                        .opacity(underlayOpacity)
                        .overlay {
                            let dark = screenRecipe?.fills("screen", colorway: MetalRecipeColorway(colorway)).last.flatMap { fill -> Color? in
                                guard case .radial(_, let stops) = fill,
                                      let last = stops.last else { return nil }
                                return last.paint.resolved(self: own).color
                            } ?? .clear
                            LinearGradient(colors: [.clear, dark], startPoint: .top, endPoint: .bottom)
                        }
                        .clipped()
                }
            }
            if frame == .framed {
                Color.clear.metalObjectRecipe(r, part: "glare", in: screenShape)
            }
            content
        }
        .clipShape(screenShape)
        .modifier(MetalFaceShell(frame: frame))
    }
}

/// An image inside the shared glass bezel. The screen glare sits over the
/// pixels, as the reference's `.glass .screen::after` does.
public struct MetalImageFace<Content: View>: View {
    public let size: CGSize
    private let content: Content
    @Environment(\.metalFaceFrame) private var frame

    public init(size: CGSize, @ViewBuilder content: () -> Content) {
        self.size = size
        self.content = content()
    }

    public var body: some View {
        let recipe = MetalRecipes.glassFace
        let pad = frame.inset
        let screen = RoundedRectangle(cornerRadius: frame.screenRadius, style: .continuous)
        ZStack {
            Color.clear.metalObjectRecipe(recipe, part: "screen", in: screen)
            content
                .frame(width: max(.zero, size.width - pad - pad), height: max(.zero, size.height - pad - pad))
                .clipped()
            if frame == .framed {
                Color.clear.metalObjectRecipe(recipe, part: "glare", in: screen)
                    .allowsHitTesting(false)
            }
        }
        .frame(width: max(.zero, size.width - pad - pad), height: max(.zero, size.height - pad - pad))
        .clipShape(screen)
        .modifier(MetalFaceShell(frame: frame))
        .frame(width: size.width, height: size.height)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Image")
    }
}

/// Optional metadata already fetched by the host; image loading stays with the host.
public struct MetalLinkPreview {
    public let title: String?
    public let description: String?
    public let image: Image?
    public let icon: Image?

    public init(title: String? = nil, description: String? = nil, image: Image? = nil, icon: Image? = nil) {
        self.title = title
        self.description = description
        self.image = image
        self.icon = icon
    }
}

/// A link as a glass object. The card is static; only its OPEN control acts.
public struct MetalLinkFace: View {
    let url: URL?
    let raw: String
    let suppliedHost: String?
    let suppliedPath: String?
    let hue: MetalRGBA?
    let tag: String
    let openLabel: String
    let preview: MetalLinkPreview?
    let open: (() -> Void)?
    /// The face's width; nil is the recipe's (`link-card.self.width`). The height stays the recipe's.
    let width: CGFloat?
    @MetalMotionPreference private var reduceMotion
    @Environment(\.metalColorway) private var colorway
    @Environment(\.openURL) private var openURL

    public init(_ href: String, host: String? = nil, path: String? = nil, hue: MetalRGBA? = nil,
                tag: String = "LINK", openLabel: String = "OPEN", preview: MetalLinkPreview? = nil,
                width: CGFloat? = nil, open: (() -> Void)? = nil) {
        self.width = width.metalSize
        self.raw = href
        self.url = URL(string: href)
        self.suppliedHost = host
        self.suppliedPath = path
        self.hue = hue
        self.tag = tag
        self.openLabel = openLabel
        self.preview = preview
        self.open = open
    }

    public init(url: String, host: String? = nil, path: String? = nil, hue: MetalRGBA? = nil,
                tag: String = "LINK", openLabel: String = "OPEN", preview: MetalLinkPreview? = nil,
                open: (() -> Void)? = nil) {
        self.init(url, host: host, path: path, hue: hue, tag: tag, openLabel: openLabel, preview: preview, width: nil, open: open)
    }

    public var body: some View {
        let r = MetalRecipes.linkCard
        let cw = MetalRecipeColorway(colorway)
        let host = suppliedHost ?? Self.host(url, raw: raw)
        let path = suppliedPath ?? Self.path(url)
        let title = preview?.title?.trimmingCharacters(in: .whitespacesAndNewlines)
        let hasPreview = title.map { !$0.isEmpty } ?? false
        let hostRole = r.typeRole("host.font", trackingKey: "host.tracking")
        let pathRole = r.typeRole("path.font", trackingKey: "path.tracking")
        let titleRole = r.typeRole("title.font", trackingKey: "title.tracking")
        let glass = MetalRecipes.glassFace
        let bezel = glass.points("self.pad")
        let screenHeight = r.points(hasPreview ? "preview.height" : "screen.height")
        let fade = Animation.easeOut(duration: r.durationSeconds("preview.fade"))
        MetalGlassBody(screen: nil, own: hue ?? Self.hue(for: host, colorway: cw), screenRecipe: r,
                       underlay: hasPreview ? preview?.image : nil,
                       underlayOpacity: r.scalar("preview.image-opacity")) {
            ZStack(alignment: .topLeading) {
                // One row: apart, each took the whole width and long words lay over each other.
                HStack(alignment: .top, spacing: 0) {
                    MetalChip(.glass) {
                        MetalChipLead(led: .link) { EmptyView() }
                        MetalChipText { Text(tag.uppercased()) }
                    }
                    Spacer(minLength: r.points("meta.gap"))
                    openControl(host: host)
                }
                .padding(r.points("chip.inset"))
                VStack(alignment: .leading, spacing: r.points("meta.gap")) {
                    Spacer(minLength: 0)
                    if hasPreview, let title {
                        Text(title)
                            .font(.metal(titleRole)).tracking(titleRole.trackingPoints)
                            .foregroundStyle(r.color("title.ink", colorway: cw)?.color ?? .clear)
                            .lineLimit(Int(r.scalar("title.lines")))
                            .transition(.opacity.animation(fade))
                        HStack(spacing: r.points("meta.gap")) {
                            if let icon = preview?.icon {
                                icon.resizable().scaledToFit()
                                    .frame(width: r.points("meta.icon"), height: r.points("meta.icon"))
                                    .foregroundStyle(r.color("meta.ink", colorway: cw)?.color ?? .clear)
                                    .clipShape(Circle())
                                    .accessibilityHidden(true)
                            }
                            Text(host + (path == "/" ? "" : " · " + path))
                                .font(.metal(pathRole)).tracking(pathRole.trackingPoints)
                                .foregroundStyle(r.color("meta.ink", colorway: cw)?.color ?? .clear)
                                .textCase(.uppercase)
                                .lineLimit(1).truncationMode(.tail)
                        }
                        .transition(.opacity.animation(fade))
                    } else {
                        Text(host).font(.metal(hostRole)).tracking(hostRole.trackingPoints)
                            .foregroundStyle(r.color("host.ink", colorway: cw)?.color ?? .clear).lineLimit(1)
                        Text(path.uppercased()).font(.metal(pathRole)).tracking(pathRole.trackingPoints)
                            .foregroundStyle(r.color("path.ink", colorway: cw)?.color ?? .clear)
                            .lineLimit(1).truncationMode(.tail)
                    }
                }
                .padding(.horizontal, r.points("screen.pad-x"))
                .padding(.top, r.points("screen.pad-y"))
                .padding(.bottom, r.points("screen.pad-bottom"))
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
            }
        }
        .frame(width: width ?? r.points("self.width"), height: screenHeight + bezel + bezel)
        .animation(reduceMotion ? nil : MetalSprings.settle.animation, value: hasPreview)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Link \(title ?? host)")
    }

    @ViewBuilder
    private func openControl(host: String) -> some View {
        if let open {
            Button(action: open) {
                openFace
            }
                .buttonStyle(MetalLinkFaceOpenStyle())
                .metalPressStop(ring: MetalRadius.key, press: open)
                .accessibilityLabel("Open \(host)")
        } else if let url {
            Link(destination: url) {
                openFace
            }
                .buttonStyle(MetalLinkFaceOpenStyle())
                .metalPressStop(ring: MetalRadius.key) { openURL(url) }
                .accessibilityLabel("Open \(host)")
        }
    }

    private var openFace: some View {
        MetalChip(.glassAction) {
            // On a narrow card the glyph says it alone, so the words carry the gap and take it with them.
            HStack(spacing: .zero) {
                MetalChipLead { MetalIcon(.external, size: MetalRecipes.button.points("compact.glyph")) }
                MetalChipText {
                    Text(openLabel).padding(.leading, MetalRecipes.chip.points("glass.gap")).metalYieldsOrGoes(under: metalFewestLetters)
                }
            }
        }
    }

    /// The face's size for layout.
    public static var size: CGSize { size(width: nil) }

    /// The face's size at a host's width (nil: the recipe's). The height is the recipe's: the taller
    /// preview screen once a title is known (`hasPreview`), else the bare one.
    public static func size(width: CGFloat?, hasPreview: Bool = false) -> CGSize {
        let r = MetalRecipes.linkCard
        return CGSize(width: width ?? r.points("self.width"),
                      height: r.points(hasPreview ? "preview.height" : "screen.height")
                          + 2 * MetalRecipes.glassFace.points("self.pad"))
    }

    static func host(_ url: URL?, raw: String) -> String {
        let h = url?.host ?? raw
        return h.hasPrefix("www.") ? String(h.dropFirst(4)) : h
    }

    static func path(_ url: URL?) -> String {
        let p = ((url?.path ?? "") + (url?.query.map { "?" + $0 } ?? "")).removingPercentEncoding ?? ""
        return p.isEmpty ? "/" : p
    }

    /// The host's hue: a stable hash of its UTF-16 units into hsl(h, tint-saturation, tint-lightness),
    /// the lightness the colorway's (a pale glow on bone, a deep one on graphite).
    public static func hue(for host: String, colorway: MetalRecipeColorway = .graphite) -> MetalRGBA {
        var h = 0
        for unit in host.utf16 { h = (h * 31 + Int(unit)) % 360 }
        let recipe = MetalRecipes.linkCard
        let percent = { (key: String) in (Double(recipe.text(key, colorway: colorway)?.replacingOccurrences(of: "%", with: "") ?? "") ?? .zero) / 100 }
        let s = percent("screen.tint-saturation"), l = percent("screen.tint-lightness")
        let c = (1 - abs(2 * l - 1)) * s
        let x = c * (1 - abs((Double(h) / 60).truncatingRemainder(dividingBy: 2) - 1))
        let m = l - c / 2
        let (r, g, b): (Double, Double, Double)
        switch h {
        case 0..<60: (r, g, b) = (c, x, 0)
        case 60..<120: (r, g, b) = (x, c, 0)
        case 120..<180: (r, g, b) = (0, c, x)
        case 180..<240: (r, g, b) = (0, x, c)
        case 240..<300: (r, g, b) = (x, 0, c)
        default: (r, g, b) = (c, 0, x)
        }
        return MetalRGBA((r + m) * 255, (g + m) * 255, (b + m) * 255, 1)
    }
}

public typealias MetalLinkCard = MetalLinkFace

/// Code as a glass object: a CODE tag (language, line count) and numbered lines.
public enum MetalCodeDiffClass: String, Sendable {
    case add, remove, context
}

public struct MetalCodeFace: View {
    /// How many lines are drawn when the host doesn't say, as on the web. The tag counts them all.
    public static let mostLines = 18
    /// More lines than a card can usefully hold, since each one is measured and tinted.
    private static let longest = 500
    let code: String
    let language: String?
    let diff: [MetalCodeDiffClass]?
    let maxLines: Int
    let tag: String?
    @Environment(\.metalColorway) private var colorway

    /// - Parameter tag: the host's own words for the tag, in place of the language and the count.
    public init(_ code: String, language: String? = nil, diff: [MetalCodeDiffClass]? = nil, maxLines: Int = MetalCodeFace.mostLines, tag: String? = nil) {
        self.code = code
        self.language = language
        self.diff = diff
        self.maxLines = min(max(0, maxLines), Self.longest)
        self.tag = tag
    }

    public var body: some View {
        let r = MetalRecipes.codeCard
        // The screen and its inks follow the colorway (pale on bone, dark on graphite).
        let cw = MetalRecipeColorway(colorway)
        let role = r.typeRole("code.font", trackingKey: "code.tracking")
        let all = code.components(separatedBy: "\n")
        let lines = Array(all.prefix(maxLines))
        let classes = diff ?? (language == "diff" ? Self.diffClasses(code) : [])
        let label = "Code" + (language?.metalWords.map { " · " + $0 } ?? "") + " · \(all.count) " + (all.count == 1 ? "line" : "lines")
        let lineHeight = r.lineHeight("code.font")
        let size = Self.size(for: code, maxLines: maxLines)
        MetalGlassBody(screen: "screen", screenRecipe: r) {
            ZStack(alignment: .topLeading) {
                MetalChip(.glass) {
                    MetalChipLead(led: .code) { EmptyView() }
                    MetalChipText { Text(tag?.metalWords ?? label.uppercased()) }
                }
                .padding(r.points("chip.inset"))
                VStack(alignment: .leading, spacing: 0) {
                    ForEach(Array(lines.enumerated()), id: \.offset) { index, line in
                        let rowClass = index < classes.count ? classes[index] : .context
                        // The sign is part of a diff's own text. A host that gives the classes itself may leave it out.
                        let signed = (rowClass == .add && line.hasPrefix("+")) || (rowClass == .remove && line.hasPrefix("-"))
                        HStack(spacing: 0) {
                            Text("\(index + 1)")
                                .foregroundStyle((r.color("tint.line", colorway: cw) ?? MetalRGBA(0, 0, 0, 0)).color)
                                .frame(width: r.points("code.number"), alignment: .leading)
                            if signed {
                                Text(String(line.prefix(1)))
                                    .foregroundStyle((r.color(rowClass == .add ? "diff.add-ink" : "diff.remove-ink", colorway: cw) ?? MetalRGBA(0, 0, 0, 0)).color)
                            }
                            Self.highlighted(signed ? String(line.dropFirst()) : line, colorway: cw)
                        }
                        .font(.metal(role))
                        .tracking(role.trackingPoints)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .frame(height: lineHeight, alignment: .leading)
                        .background {
                            if rowClass == .add || rowClass == .remove {
                                (r.color(rowClass == .add ? "diff.add-bg" : "diff.remove-bg") ?? MetalRGBA(0, 0, 0, 0)).color
                            }
                        }
                        .lineLimit(1)
                    }
                }
                .padding(.top, r.points("screen.pad-top"))
                .padding(.horizontal, r.points("screen.pad-x"))
                .padding(.bottom, r.points("screen.pad-bottom"))
                // Code reads from the left in every script.
                .metalFromLeft()
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        }
        .accessibilityElement(children: .combine)
        .frame(width: size.width, height: size.height)
        .accessibilityLabel(tag?.metalWords ?? label)
    }

    /// Core-compatible fallback when a host has no diff classes.
    public static func diffClasses(_ code: String) -> [MetalCodeDiffClass] {
        code.components(separatedBy: "\n").map { line in
            if line.hasPrefix("+") && !line.hasPrefix("+++") { return .add }
            if line.hasPrefix("-") && !line.hasPrefix("---") { return .remove }
            return .context
        }
    }

    // Match each source token once. SwiftUI Text runs never become input to later matches.
    private static let tokenPattern = try! NSRegularExpression(
        pattern: "(\".*?\"|'.*?')|(\\/\\/.*$|#(?!\\d).*$)|(\\b(?:func|let|var|if|else|return|for|in|while|const|function|import|export|from|class|struct|enum|case|switch|guard|def|async|await|new|true|false|nil|null|self|this)\\b)|(\\b[A-Z][A-Za-z0-9]+\\b)|((?<![\\w#&])\\d+(?:\\.\\d+)?\\b)"
    )

    /// One line with the recipe's syntax inks: strings, a trailing comment, keywords, Types, numbers.
    static func highlighted(_ line: String, colorway: MetalRecipeColorway = .graphite) -> Text {
        let r = MetalRecipes.codeCard
        func ink(_ key: String) -> Color { (r.color(key, colorway: colorway) ?? MetalRGBA(0, 0, 0, 0)).color }
        let source = line as NSString
        var out = Text("")
        var cursor = 0
        let keys = ["tint.string", "tint.comment", "tint.keyword", "tint.type", "tint.number"]
        for match in tokenPattern.matches(in: line, range: NSRange(location: 0, length: source.length)) {
            if match.range.location > cursor {
                out = out + Text(source.substring(with: NSRange(location: cursor, length: match.range.location - cursor))).foregroundColor(ink("code.ink"))
            }
            let group = (1...keys.count).first { match.range(at: $0).location != NSNotFound }
            out = out + Text(source.substring(with: match.range)).foregroundColor(ink(group.map { keys[$0 - 1] } ?? "code.ink"))
            cursor = NSMaxRange(match.range)
        }
        if cursor < source.length {
            out = out + Text(source.substring(from: cursor)).foregroundColor(ink("code.ink"))
        }
        return out
    }

    /// The face's size for `code`: the widest line (clamped to the recipe's width range) by its lines.
    public static func size(for code: String, maxLines: Int = MetalCodeFace.mostLines) -> CGSize {
        let r = MetalRecipes.codeCard
        let role = r.typeRole("code.font", trackingKey: "code.tracking")
        let font = MetalFonts.ctFont(role, size: role.size)
        let lines = Array(code.components(separatedBy: "\n").prefix(min(max(0, maxLines), longest)))
        let widest = lines.map { line -> Double in
            let attributed = NSAttributedString(string: line, attributes: [
                NSAttributedString.Key(kCTFontAttributeName as String): font,
                NSAttributedString.Key(kCTKernAttributeName as String): role.trackingPoints,
            ])
            return Double(CTLineGetTypographicBounds(CTLineCreateWithAttributedString(attributed), nil, nil, nil))
        }.max() ?? 0
        let pad = MetalRecipes.glassFace.points("self.pad")
        let inner = widest.rounded(.up) + r.points("code.number") + 2 * r.points("screen.pad-x")
        let width = min(r.points("self.max-width"), max(r.points("self.min-width"), inner + (pad + pad)))
        let height = (pad + pad) + r.points("screen.pad-top") + Double(max(Int(Double.one), lines.count)) * r.lineHeight("code.font")
            + r.points("screen.pad-bottom")
        return CGSize(width: width, height: height.rounded())
    }
}

/// The action owns the shared glyph interaction; no layout or material changes on press.
private struct MetalLinkFaceOpenStyle: ButtonStyle {
    @State private var hovering = false
    @Environment(\.isEnabled) private var enabled
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .metalIconInteraction(MetalIconInteraction(isHovered: enabled && hovering, isPressed: enabled && configuration.isPressed))
            .onHover { hovering = $0 }
    }
}
