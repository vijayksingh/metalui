import CoreGraphics
import Foundation
import SwiftUI

/* ─────────────────────────────────────────────────────────
 * FROSTED DRAWING: what a frosted icon is drawn from, and how
 *
 * The data is Resources/MetalFrosted.generated.txt, a line an icon: every part in each of
 * its four poses, read from the web icons (scripts/bake-frosted.mjs, build-frosted-swift.mjs).
 *
 *   weights   how far the icon is into hover, press and selected. Four springing numbers;
 *             every part's path, moves and strengths are worked out from them, so the parts
 *             of an icon arrive together and an interrupted move goes on from where it is.
 *   order     as on the web (icons/frosted/draw.tsx): the back, its sheet, the glass's shadow;
 *             cut to the glass, the ground, the back again, blurred, the frost and the lit top
 *             edge; the marks; a second sheet of glass that lifts off.
 *   numbers   paths are in hundredths of the 24-unit grid. Everything is brought to points
 *             before it is drawn, so a blur is the same size whatever moved the part.
 * ───────────────────────────────────────────────────────── */

// MARK: - Weights

/// How far an icon is into each of its poses. At rest all of them are 0.
struct MetalFrostedWeights: Equatable, Sendable {
    var hover: Double
    var press: Double
    var selected: Double
    /// A press on an icon that stays selected: its result is held and only the glass answers.
    var push: Double

    init(_ pose: MetalFrostedPose, pushed: Bool = false) {
        hover = pose == .hover ? 1 : 0
        press = pose == .press ? 1 : 0
        selected = pose == .selected ? 1 : 0
        push = pushed ? 1 : 0
    }

    /// The same without a spring's overshoot, for what can't pass its ends: an opacity, a line being drawn.
    var held: MetalFrostedWeights {
        var copy = self
        copy.hover = hover.within(0, 1)
        copy.press = press.within(0, 1)
        copy.selected = selected.within(0, 1)
        copy.push = push.within(0, 1)
        return copy
    }

    /// The glass takes a push as it takes a press.
    var onGlass: MetalFrostedWeights {
        var copy = self
        copy.press += push
        return copy
    }

    /// Rest, hover, press and selected, in the order the data has them.
    var shares: [Double] { [1 - hover - press - selected, hover, press, selected] }

    /// The pose it is most in: what can't be blended is taken from there.
    var lead: Int {
        let all = shares
        var best = 0
        for index in 1..<4 where all[index] > all[best] { best = index }
        return best
    }
}

// MARK: - Data

/// A value that is the same in every pose, or one for each: rest, hover, press, selected.
struct MetalFrostedPosed<Value: Decodable & Sendable>: Decodable, Sendable {
    let poses: [Value]

    init(from decoder: Decoder) throws {
        let box = try decoder.singleValueContainer()
        if let one = try? box.decode(Value.self) {
            poses = [one]
            return
        }
        let each = try box.decode([Value].self)
        guard each.count == 4 else {
            throw DecodingError.dataCorruptedError(in: box, debugDescription: "a value for each of four poses")
        }
        poses = each
    }

    func value(_ pose: Int) -> Value { poses.count == 4 ? poses[pose] : poses[0] }
}

extension MetalFrostedPosed where Value == [Double] {
    /// The numbers at these weights. A pose with none of its own is like rest.
    func blended(_ weights: MetalFrostedWeights) -> [Double] {
        let rest = poses[0]
        guard poses.count == 4 else { return rest }
        var out = rest
        let shares = weights.shares
        for pose in 1..<4 where shares[pose] != 0 && poses[pose].count == rest.count {
            for place in out.indices { out[place] += shares[pose] * (poses[pose][place] - rest[place]) }
        }
        return out
    }

    func first(_ weights: MetalFrostedWeights, or usual: Double) -> Double { blended(weights).first ?? usual }
}

/// A path as its commands (M, L, C, Z) and their numbers, apart, so two poses can be blended.
struct MetalFrostedOutline: Decodable, Sendable {
    let commands: [UInt8]
    let numbers: [Double]

    init(from decoder: Decoder) throws {
        let box = try decoder.singleValueContainer()
        let text = try box.decode(String.self)
        let found = MetalFrostedOutline.read(text)
        var needed = 0
        for command in found.commands {
            guard let size = MetalFrostedOutline.size(command) else {
                throw DecodingError.dataCorruptedError(in: box, debugDescription: "a path command other than M, L, C and Z")
            }
            needed += size
        }
        let begins = found.commands.first.map { $0 == UInt8(ascii: "M") } ?? true
        guard begins, needed == found.numbers.count else {
            throw DecodingError.dataCorruptedError(in: box, debugDescription: "a path with numbers missing")
        }
        commands = found.commands
        numbers = found.numbers
    }

    private static func size(_ command: UInt8) -> Int? {
        switch command {
        case UInt8(ascii: "M"), UInt8(ascii: "L"): return 2
        case UInt8(ascii: "C"): return 6
        case UInt8(ascii: "Z"): return 0
        default: return nil
        }
    }

    /// Whole numbers in hundredths of a unit: "M1200 300L1850 300Z".
    private static func read(_ text: String) -> (commands: [UInt8], numbers: [Double]) {
        var commands: [UInt8] = []
        var numbers: [Double] = []
        var value: Double = 0
        var sign: Double = 1
        var open = false
        for byte in text.utf8 {
            if byte >= 0x30 && byte <= 0x39 {
                value = value * 10 + Double(byte - 0x30)
                open = true
                continue
            }
            if open {
                numbers.append(sign * value / 100)
                value = 0
                sign = 1
                open = false
            }
            if byte == UInt8(ascii: "-") {
                sign = -1
            } else if byte != UInt8(ascii: " ") {
                commands.append(byte)
            }
        }
        if open { numbers.append(sign * value / 100) }
        return (commands, numbers)
    }

    /// The path these commands draw through other numbers.
    func path(through n: [Double]) -> Path {
        var path = Path()
        guard n.count == numbers.count else { return path }
        var at = 0
        for command in commands {
            switch command {
            case UInt8(ascii: "M"):
                path.move(to: CGPoint(x: n[at], y: n[at + 1]))
                at += 2
            case UInt8(ascii: "L"):
                path.addLine(to: CGPoint(x: n[at], y: n[at + 1]))
                at += 2
            case UInt8(ascii: "C"):
                path.addCurve(
                    to: CGPoint(x: n[at + 4], y: n[at + 5]),
                    control1: CGPoint(x: n[at], y: n[at + 1]),
                    control2: CGPoint(x: n[at + 2], y: n[at + 3])
                )
                at += 6
            default:
                path.closeSubpath()
            }
        }
        return path
    }
}

extension MetalFrostedPosed where Value == MetalFrostedOutline {
    /// The outline at these weights: blended between the poses whose commands are those of the nearest one.
    func path(_ weights: MetalFrostedWeights) -> Path {
        guard poses.count == 4 else { return poses[0].path(through: poses[0].numbers) }
        // An empty pose is like rest.
        let each: [MetalFrostedOutline] = poses.map { $0.commands.isEmpty ? poses[0] : $0 }
        let shares = weights.shares
        let lead = each[weights.lead]
        var numbers = lead.numbers
        for pose in 0..<4 where shares[pose] != 0 && each[pose].commands == lead.commands {
            let other = each[pose].numbers
            for place in numbers.indices { numbers[place] += shares[pose] * (other[place] - lead.numbers[place]) }
        }
        return lead.path(through: numbers)
    }
}

/// What a part is painted with.
enum MetalFrostedPaint: String, Decodable, Sendable {
    case clear = "none"
    /// The marks' gradient, and its upper colour alone.
    case ink, line
    /// The dark shape's gradient.
    case back
    /// Light paper, white, and the pale paper of an empty back shape.
    case light, white, paper
    /// A gradient of the part's own.
    case own
}

/// Moves as the list of functions they are: `t` a travel, `r` a turn, `s` a scale, `k` a slant, outermost first.
struct MetalFrostedMoves: Sendable {
    let list: String
    let amounts: MetalFrostedPosed<[Double]>

    /// `unwound`: a turn made on the way in is not undone on the way home, only the part of a turn it is off by.
    func transform(_ weights: MetalFrostedWeights, unwound: Bool) -> CGAffineTransform {
        let n = amounts.blended(weights)
        var all = CGAffineTransform.identity
        var at = 0
        for move in list.utf8 {
            let pair = move == UInt8(ascii: "t") || move == UInt8(ascii: "s")
            guard at + (pair ? 2 : 1) <= n.count else { return .identity }
            let x = CGFloat(n[at])
            let y = pair ? CGFloat(n[at + 1]) : 0
            let one: CGAffineTransform
            switch move {
            case UInt8(ascii: "t"):
                one = CGAffineTransform(translationX: x, y: y)
            case UInt8(ascii: "s"):
                one = CGAffineTransform(scaleX: x, y: y)
            case UInt8(ascii: "r"):
                let spare = unwound ? CGFloat(wholeTurns(at) * weights.selected) : 0
                one = CGAffineTransform(rotationAngle: (x - spare) * .pi / 180)
            default:
                one = CGAffineTransform(a: 1, b: 0, c: tan(x * .pi / 180), d: 1, tx: 0, ty: 0)
            }
            all = one.concatenating(all)
            at += pair ? 2 : 1
        }
        return all
    }

    /// The whole turns, in degrees, between rest and selected.
    private func wholeTurns(_ at: Int) -> Double {
        guard amounts.poses.count == 4, amounts.poses[3].indices.contains(at), amounts.poses[0].indices.contains(at) else { return 0 }
        let way = amounts.poses[3][at] - amounts.poses[0][at]
        return way - way.truncatingRemainder(dividingBy: 360)
    }
}

/// One drawn shape: a back shape, a sheet, a mark.
struct MetalFrostedPart: Decodable, Sendable {
    let outline: MetalFrostedPosed<MetalFrostedOutline>
    private let moveList: String?
    private let moveAmounts: MetalFrostedPosed<[Double]>?
    let opacity: MetalFrostedPosed<[Double]>?
    let fill: MetalFrostedPosed<MetalFrostedPaint>?
    let fillAlpha: MetalFrostedPosed<[Double]>?
    let stroke: MetalFrostedPosed<MetalFrostedPaint>?
    let strokeAlpha: MetalFrostedPosed<[Double]>?
    let width: MetalFrostedPosed<[Double]>?
    private let roundCap: Int?
    private let roundJoin: Int?
    /// Drawn, left out, and how far into that the line begins.
    let dash: MetalFrostedPosed<[Double]>?
    /// How bright: 1 as painted.
    let shade: MetalFrostedPosed<[Double]>?
    /// Across, down, blur and strength.
    let shadow: MetalFrostedPosed<[Double]>?
    private let whiteShadow: Int?
    private let cutToGlass: Int?
    /// The only part of the grid it shows in: x, y, width, height.
    let window: MetalFrostedPosed<[Double]>?
    /// Its own gradient: where it runs from and to, and its stops (place, colour, strength).
    let axis: MetalFrostedPosed<[Double]>?
    let stops: [[Double]]?

    private enum CodingKeys: String, CodingKey {
        case outline = "d", moveList = "m", moveAmounts = "t", opacity = "o"
        case fill = "f", fillAlpha = "fa", stroke = "s", strokeAlpha = "sa", width = "w"
        case roundCap = "c", roundJoin = "j", dash = "a", shade = "b", shadow = "h", whiteShadow = "g"
        case cutToGlass = "k", window = "q", axis = "l", stops = "z"
    }

    var cap: CGLineCap { roundCap == nil ? .butt : .round }
    var join: CGLineJoin { roundJoin == nil ? .miter : .round }
    var glows: Bool { whiteShadow != nil }
    var staysInGlass: Bool { cutToGlass != nil }

    func transform(_ weights: MetalFrostedWeights, unwound: Bool) -> CGAffineTransform {
        guard let moveList, let moveAmounts else { return .identity }
        return MetalFrostedMoves(list: moveList, amounts: moveAmounts).transform(weights, unwound: unwound)
    }
}

/// The glass's outline, and how the light is on it.
struct MetalFrostedGlass: Decodable, Sendable {
    let outline: MetalFrostedPosed<MetalFrostedOutline>
    private let moveList: String?
    private let moveAmounts: MetalFrostedPosed<[Double]>?
    /// How far the back blurs through it, how far down its shadow falls and how dark that is, how wide its lit edge is, how
    /// bright its face is.
    private let light: MetalFrostedPosed<[Double]>

    private enum CodingKeys: String, CodingKey { case outline = "d", moveList = "m", moveAmounts = "t", light = "v" }

    func transform(_ weights: MetalFrostedWeights, unwound: Bool) -> CGAffineTransform {
        guard let moveList, let moveAmounts else { return .identity }
        return MetalFrostedMoves(list: moveList, amounts: moveAmounts).transform(weights, unwound: unwound)
    }

    func light(_ weights: MetalFrostedWeights) -> MetalFrostedLight { MetalFrostedLight(light.blended(weights.onGlass)) }
}

struct MetalFrostedLight {
    let blur: Double
    let drop: Double
    let dark: Double
    let rim: Double
    let wake: Double

    init(_ numbers: [Double]) {
        let n = numbers.count == 5 ? numbers : [1.6, 0.8, 0.14, 1.3, 1]
        blur = max(0, n[0])
        drop = n[1]
        dark = n[2].within(0, 1)
        rim = max(0, n[3])
        wake = max(0, n[4])
    }
}

/// A second sheet of glass with the same marks. It lies on the first until it lifts off.
struct MetalFrostedGhost: Decodable, Sendable {
    private let moveList: String?
    private let moveAmounts: MetalFrostedPosed<[Double]>?
    let opacity: MetalFrostedPosed<[Double]>?
    let parts: [MetalFrostedPart]

    private enum CodingKeys: String, CodingKey { case moveList = "m", moveAmounts = "t", opacity = "o", parts = "i" }

    func transform(_ weights: MetalFrostedWeights, unwound: Bool) -> CGAffineTransform {
        guard let moveList, let moveAmounts else { return .identity }
        return MetalFrostedMoves(list: moveList, amounts: moveAmounts).transform(weights, unwound: unwound)
    }
}

/// One icon.
struct MetalFrostedDrawing: Decodable, Sendable {
    let back: [MetalFrostedPart]
    let glass: MetalFrostedGlass
    let marks: [MetalFrostedPart]
    let ghost: MetalFrostedGhost?
    /// How far past the grid its parts may reach, in units.
    private let reach: Double
    private let whole: Int?

    private enum CodingKeys: String, CodingKey { case back = "b", glass = "g", marks = "i", ghost = "x", reach = "r", whole = "u" }

    var room: CGFloat { CGFloat(reach.within(0, 24)) }
    /// Whether selecting it takes something round a whole turn, which needs the longer spring.
    var turns: Bool { whole != nil }
}

/// The drawings, read from the bundle when one is first asked for.
enum MetalFrostedLibrary {
    private static let lines: [String: Data] = load()
    private static let lock = NSLock()
    nonisolated(unsafe) private static var drawings: [String: MetalFrostedDrawing] = [:]
    nonisolated(unsafe) private static var broken: Set<String> = []

    /// The drawing of this name, or nil when there is none that can be read.
    static func drawing(_ name: String) -> MetalFrostedDrawing? {
        lock.lock()
        defer { lock.unlock() }
        if let known = drawings[name] { return known }
        if broken.contains(name) { return nil }
        guard let line = lines[name], let found = try? JSONDecoder().decode(MetalFrostedDrawing.self, from: line) else {
            broken.insert(name)
            metalWarn("the frosted icon \(name) has no drawing that can be read, so its place is left empty")
            return nil
        }
        drawings[name] = found
        return found
    }

    /// The name, a tab and the drawing, on a line of their own.
    private static func load() -> [String: Data] {
        guard let url = Bundle.module.url(forResource: "MetalFrosted.generated", withExtension: "txt"),
              let data = try? Data(contentsOf: url) else { return [:] }
        var found: [String: Data] = [:]
        for line in data.split(separator: UInt8(ascii: "\n")) {
            guard let tab = line.firstIndex(of: UInt8(ascii: "\t")) else { continue }
            let name = String(decoding: line[line.startIndex..<tab], as: UTF8.self)
            found[name] = Data(line[line.index(after: tab)...])
        }
        return found
    }
}

// MARK: - Painting

/// Draws one icon at one moment. `unit` is how many points one grid unit takes.
struct MetalFrostedPainter {
    let drawing: MetalFrostedDrawing
    let weights: MetalFrostedWeights
    let unwound: Bool
    let tone: MetalFrostedTone
    let ground: Color
    let unit: CGFloat

    /// From the grid to points, with the room round it.
    private var grid: CGAffineTransform {
        CGAffineTransform(translationX: drawing.room, y: drawing.room)
            .concatenating(CGAffineTransform(scaleX: unit, y: unit))
    }

    func paint(in context: GraphicsContext) {
        let shape = drawing.glass.outline.path(weights.onGlass)
        let place = drawing.glass.transform(weights.onGlass, unwound: unwound).concatenating(grid)
        let light = drawing.glass.light(weights)
        for part in drawing.back { paint(part, in: context, onto: grid, grained: true) }
        paintShadow(shape, place: place, light: light, in: context)
        paintGlass(shape, place: place, light: light, in: context)
        for part in drawing.marks { paint(part, in: context, onto: grid, grained: false) }
        if let ghost = drawing.ghost { paintGhost(ghost, in: context) }
    }

    /// The glass's own shadow, over the back and under the glass.
    private func paintShadow(_ shape: Path, place: CGAffineTransform, light: MetalFrostedLight, in context: GraphicsContext) {
        let fallen = CGAffineTransform(translationX: 0, y: CGFloat(light.drop)).concatenating(place)
        var soft = context
        soft.opacity = context.opacity * light.dark
        soft.addFilter(.blur(radius: 0.8 * unit))
        soft.fill(shape.applying(fallen), with: .color(.black))
    }

    /// Cut to the glass: the ground, the back blurred, the frost, and the light along the top edge.
    private func paintGlass(_ shape: Path, place: CGAffineTransform, light: MetalFrostedLight, in context: GraphicsContext) {
        let outline = shape.applying(place)
        let square = Path(CGRect(x: 0, y: 0, width: 24, height: 24)).applying(grid)
        let box = MetalFrostedPainter.unitSquare(onto: shape.boundingRect).concatenating(place)
        let frost = shading(
            from: CGPoint(x: 0.2, y: 0), to: CGPoint(x: 0.5, y: 1), through: box,
            stops: [
                Gradient.Stop(color: MetalFrostedTone.color(0xF8F8F9, shade: light.wake, alpha: 0.75), location: 0),
                Gradient.Stop(color: MetalFrostedTone.color(0xC9C9CD, shade: light.wake, alpha: 0.75), location: 1),
            ]
        )
        // Drawn on the outline, and only its inner half shows.
        let lit = shading(
            from: CGPoint(x: 0, y: 0), to: CGPoint(x: 0, y: 1), through: box,
            stops: [
                Gradient.Stop(color: Color(.sRGB, white: 1, opacity: 1), location: 0),
                Gradient.Stop(color: Color(.sRGB, white: 1, opacity: 0), location: 0.35),
            ]
        )
        let edge = shape.strokedPath(StrokeStyle(lineWidth: CGFloat(light.rim), miterLimit: 4)).applying(place)
        var inside = context
        inside.clip(to: outline)
        // A layer of its own, so the back is blurred whole and cut to the glass afterwards.
        inside.drawLayer { layer in
            layer.fill(square, with: .color(ground))
            var behind = layer
            behind.addFilter(.blur(radius: CGFloat(light.blur) * unit))
            behind.drawLayer { blurred in
                for part in drawing.back { paint(part, in: blurred, onto: grid, grained: false) }
            }
            layer.fill(outline, with: frost)
            layer.fill(edge, with: lit)
        }
    }

    private func paintGhost(_ ghost: MetalFrostedGhost, in context: GraphicsContext) {
        let opacity = (ghost.opacity?.first(weights.held, or: 1) ?? 1).within(0, 1)
        guard opacity > 0.002 else { return }
        let place = ghost.transform(weights, unwound: unwound).concatenating(grid)
        var lifted = context
        lifted.opacity = context.opacity * opacity
        lifted.drawLayer { layer in
            layer.addFilter(.shadow(color: Color(.sRGB, white: 0, opacity: 0.18), radius: 0.8 * unit, x: 0, y: 0.6 * unit))
            layer.drawLayer { sheet in
                for part in ghost.parts { paint(part, in: sheet, onto: place, grained: false) }
            }
        }
    }

    // MARK: One part

    private func paint(_ part: MetalFrostedPart, in context: GraphicsContext, onto base: CGAffineTransform, grained: Bool) {
        let opacity = (part.opacity?.first(weights.held, or: 1) ?? 1).within(0, 1)
        guard opacity > 0.002 else { return }
        let shape = part.outline.path(weights)
        guard !shape.isEmpty else { return }
        let place = part.transform(weights, unwound: unwound).concatenating(base)
        let isBoth = paintOf(part.fill) != .clear && paintOf(part.stroke) != .clear

        var frame = context
        frame.opacity = context.opacity * opacity
        if part.staysInGlass {
            let glass = drawing.glass
            frame.clip(to: glass.outline.path(weights.onGlass).applying(glass.transform(weights.onGlass, unwound: unwound).concatenating(base)))
        }
        if let window = part.window?.blended(weights), window.count == 4 {
            let rect = CGRect(x: window[0], y: window[1], width: max(0, window[2]), height: max(0, window[3]))
            frame.clip(to: Path(rect).applying(place))
        }
        // See-through, its shadow would show in it, and a line over its own fill would show twice. A layer fades as one.
        if opacity < 1 || (isBoth && part.shadow != nil) || part.staysInGlass || part.window != nil {
            frame.drawLayer { layer in ink(part, shape, place: place, in: layer) }
        } else {
            ink(part, shape, place: place, in: frame)
        }
        let fill = paintOf(part.fill)
        if grained, fill == .back || fill == .own { grain(shape.applying(place), in: frame) }
    }

    private func paintOf(_ posed: MetalFrostedPosed<MetalFrostedPaint>?) -> MetalFrostedPaint {
        posed?.value(weights.lead) ?? MetalFrostedPaint.clear
    }

    /// Its fill, and its line over it.
    private func ink(_ part: MetalFrostedPart, _ shape: Path, place: CGAffineTransform, in context: GraphicsContext) {
        let held = weights.held
        let shade = max(0, part.shade?.first(held, or: 1) ?? 1)
        var target = context
        addShadow(of: part, place: place, to: &target)
        let fill = paintOf(part.fill)
        if fill != .clear {
            let alpha = (part.fillAlpha?.first(held, or: 1) ?? 1).within(0, 1)
            target.fill(shape.applying(place), with: shading(fill, of: part, shape, place: place, shade: shade, alpha: alpha))
        }
        let stroke = paintOf(part.stroke)
        if stroke != .clear, let style = strokeStyle(part) {
            let alpha = (part.strokeAlpha?.first(held, or: 1) ?? 1).within(0, 1)
            let line = shape.strokedPath(style).applying(place)
            target.fill(line, with: shading(stroke, of: part, shape, place: place, shade: shade, alpha: alpha))
        }
    }

    private func addShadow(of part: MetalFrostedPart, place: CGAffineTransform, to context: inout GraphicsContext) {
        guard let n = part.shadow?.blended(weights.held), n.count == 4, n[3] > 0.002 else { return }
        // It falls down the part's own way, so it turns with it.
        let from = CGPoint.zero.applying(place)
        let to = CGPoint(x: n[0], y: n[1]).applying(place)
        let color = Color(.sRGB, white: part.glows ? 1 : 0, opacity: n[3].within(0, 1))
        context.addFilter(.shadow(color: color, radius: CGFloat(max(0, n[2])) * unit, x: to.x - from.x, y: to.y - from.y))
    }

    /// How its line is drawn, or nil when none of it is yet.
    private func strokeStyle(_ part: MetalFrostedPart) -> StrokeStyle? {
        let held = weights.held
        let width = part.width?.first(held, or: 0) ?? 0
        guard width > 0.01 else { return nil }
        guard let n = part.dash?.blended(held), n.count == 3, n[0] >= 0, n[1] >= 0, n[0] + n[1] > 0.01 else {
            return StrokeStyle(lineWidth: CGFloat(width), lineCap: part.cap, lineJoin: part.join, miterLimit: 4)
        }
        let round = n[0] + n[1]
        var phase = n[2].truncatingRemainder(dividingBy: round)
        if phase < 0 { phase += round }
        // A line that draws itself on starts a whole dash in, where a round cap would leave a dot.
        if n[1] >= n[0], phase >= n[0] - 0.01, n[2] > 0 { return nil }
        return StrokeStyle(
            lineWidth: CGFloat(width), lineCap: part.cap, lineJoin: part.join, miterLimit: 4,
            dash: [CGFloat(n[0]), CGFloat(n[1])], dashPhase: CGFloat(phase)
        )
    }

    // MARK: Colour

    private func shading(
        _ paint: MetalFrostedPaint, of part: MetalFrostedPart, _ shape: Path, place: CGAffineTransform, shade: Double, alpha: Double
    ) -> GraphicsContext.Shading {
        switch paint {
        case .ink:
            return shading(
                from: CGPoint(x: 0, y: 10), to: CGPoint(x: 0, y: 20), through: place,
                stops: twoStops(tone.markTop, tone.markBottom, shade: shade, alpha: alpha)
            )
        case .back:
            return shading(
                from: CGPoint(x: 0, y: 0), to: CGPoint(x: 0, y: 1),
                through: MetalFrostedPainter.unitSquare(onto: shape.boundingRect).concatenating(place),
                stops: twoStops(tone.backTop, tone.backBottom, shade: shade, alpha: alpha)
            )
        case .own:
            guard let axis = part.axis?.blended(weights), axis.count == 4, let stops = part.stops else { return .color(.clear) }
            let own: [Gradient.Stop] = stops.filter { $0.count == 3 }.map { stop in
                let hex = UInt32(stop[1].within(0, 16_777_215))
                return Gradient.Stop(color: MetalFrostedTone.color(hex, shade: shade, alpha: alpha * stop[2]), location: CGFloat(stop[0]))
            }
            return shading(from: CGPoint(x: axis[0], y: axis[1]), to: CGPoint(x: axis[2], y: axis[3]), through: place, stops: own)
        case .line: return .color(MetalFrostedTone.color(tone.markTop, shade: shade, alpha: alpha))
        case .light: return .color(MetalFrostedTone.color(0xFBFBFC, shade: shade, alpha: alpha))
        case .white: return .color(MetalFrostedTone.color(0xFFFFFF, shade: shade, alpha: alpha))
        case .paper: return .color(MetalFrostedTone.color(0xCDD0D6, shade: shade, alpha: alpha))
        case .clear: return .color(.clear)
        }
    }

    private func twoStops(_ top: UInt32, _ bottom: UInt32, shade: Double, alpha: Double) -> [Gradient.Stop] {
        [
            Gradient.Stop(color: MetalFrostedTone.color(top, shade: shade, alpha: alpha), location: 0),
            Gradient.Stop(color: MetalFrostedTone.color(bottom, shade: shade, alpha: alpha), location: 1),
        ]
    }

    /// The square from 0 to 1 laid over a box: a gradient given in parts of a shape.
    private static func unitSquare(onto box: CGRect) -> CGAffineTransform {
        guard !box.isNull, !box.isInfinite else { return .identity }
        return CGAffineTransform(a: box.width, b: 0, c: 0, d: box.height, tx: box.minX, ty: box.minY)
    }

    /// A gradient from one point to another, as it looks once it is moved. The bands lie square across the line; a move that
    /// stretches or slants them takes them off square, so the line in points is the one their moved bands are square to.
    private func shading(from a: CGPoint, to b: CGPoint, through move: CGAffineTransform, stops: [Gradient.Stop]) -> GraphicsContext.Shading {
        let start = a.applying(move)
        let end = b.applying(move)
        let acrossX: CGFloat = a.y - b.y
        let acrossY: CGFloat = b.x - a.x
        let bandX: CGFloat = move.a * acrossX + move.c * acrossY
        let bandY: CGFloat = move.b * acrossX + move.d * acrossY
        let size: CGFloat = bandX * bandX + bandY * bandY
        let gradient = Gradient(stops: stops)
        guard size > 1e-9 else { return .linearGradient(gradient, startPoint: start, endPoint: end) }
        let reach: CGFloat = ((end.x - start.x) * -bandY + (end.y - start.y) * bandX) / size
        let stop = CGPoint(x: start.x - bandY * reach, y: start.y + bandX * reach)
        return .linearGradient(gradient, startPoint: start, endPoint: stop)
    }

    // MARK: Grain

    /// The fine noise on the back's metal: specks of the tone's deeper colour, one to a pixel, as the web draws it.
    private func grain(_ shape: Path, in context: GraphicsContext) {
        guard let noise = MetalFrostedPainter.noise else { return }
        let specks = Image(decorative: noise, scale: max(1, context.environment.displayScale)).interpolation(.none)
        let bounds = shape.boundingRect.insetBy(dx: -2, dy: -2)
        context.drawLayer { layer in
            layer.fill(shape, with: .color(MetalFrostedTone.color(tone.backBottom, shade: 1, alpha: 1)))
            layer.blendMode = .destinationIn
            layer.fill(Path(bounds), with: .tiledImage(specks))
        }
    }

    /// 64 pixels square, clear but for its specks. Their strengths are spread as the web's noise was measured to be:
    /// most of them nothing, a tenth on average, a quarter for the strongest in ten.
    private static let noise: CGImage? = {
        let side = 64
        var bytes = [UInt8](repeating: 0, count: side * side * 4)
        var state: UInt64 = 4
        func roll() -> Double {
            state = state &* 6_364_136_223_846_793_005 &+ 1_442_695_040_888_963_407
            return Double(state >> 40) / 16_777_216
        }
        for pixel in 0..<(side * side) {
            // Four even numbers added up lie close to a bell curve, 0.577 wide.
            let bell: Double = (roll() + roll() + roll() + roll() - 2) / 0.577
            let strength: Double = (0.063 + 0.145 * bell).within(0, 1)
            bytes[pixel * 4 + 3] = UInt8(strength * 255)
        }
        guard let provider = CGDataProvider(data: Data(bytes) as CFData) else { return nil }
        return CGImage(
            width: side, height: side, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: side * 4,
            space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue),
            provider: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent
        )
    }()
}
