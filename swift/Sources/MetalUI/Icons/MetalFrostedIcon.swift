import SwiftUI

/// The colours a frosted icon comes in: the dark shape behind the glass, and the marks printed on it, each from top to
/// bottom. The glass is the same silver in every tone. There are thirteen (`.graphite`, `.cobalt`, `.volt` and so on), or
/// make your own:
///
///     MetalFrostedTone(back: (0x5E5E60, 0x2B2B2D), mark: (0x4B4B4D, 0x252526))
public struct MetalFrostedTone: Hashable, Sendable {
    let backTop: UInt32
    let backBottom: UInt32
    let markTop: UInt32
    let markBottom: UInt32

    /// Colours as 0xRRGGBB.
    public init(back: (UInt32, UInt32), mark: (UInt32, UInt32)) {
        backTop = back.0
        backBottom = back.1
        markTop = mark.0
        markBottom = mark.1
    }

    /// A 0xRRGGBB colour, made lighter (above 1) or darker by `shade`.
    static func color(_ hex: UInt32, shade: Double, alpha: Double) -> Color {
        let red = Double((hex >> 16) & 0xFF) / 255
        let green = Double((hex >> 8) & 0xFF) / 255
        let blue = Double(hex & 0xFF) / 255
        return Color(.sRGB, red: min(1, red * shade), green: min(1, green * shade), blue: min(1, blue * shade), opacity: alpha)
    }
}

/// What a frosted icon shows.
public enum MetalFrostedPose: String, CaseIterable, Sendable {
    case rest
    /// A preview of what selecting it does.
    case hover
    case press
    /// The result, held.
    case selected
    /// Rest, dimmed.
    case disabled
}

/// A frosted icon: a dark shape behind a sheet of frosted glass.
///
///     MetalFrostedIcon(.folder, size: 48)
///     MetalFrostedIcon(.play, size: 48, tone: .cobalt, selected: isPlaying)
///     MetalFrostedIcon(.folder, size: 48, pose: .hover)   // a still
///
/// - Hover and press come from the control it sits in (`metalIconInteraction`, set by `MetalButton` and the others), else
///   hover comes from the pointer over the icon itself.
/// - `selected` holds the result. The icon never changes it by itself. A press on a selected icon keeps the result, and
///   only the glass answers.
/// - Disabled (`.disabled(true)` on it or around it) it is at rest, dimmed, and answers nothing.
/// - `ground` is the surface it sits on, seen blurred through its glass. The pale grey it has keeps the glass clear on
///   light and dark pages alike.
/// - A part may reach past the box while it moves, so leave it some room.
/// - Under Reduce Motion each pose is there at once. Nothing runs at rest.
/// - Without an `accessibilityLabel` it is decoration, and VoiceOver passes over it.
public struct MetalFrostedIcon: View {
    /// What the glass blurs when no ground is given.
    public static let ground = Color(.sRGB, red: 228.0 / 255, green: 229.0 / 255, blue: 233.0 / 255, opacity: 1)

    private let name: MetalFrostedIconName
    private let size: CGFloat
    private let tone: MetalFrostedTone
    private let surface: Color
    private let isSelected: Bool
    private let heldPose: MetalFrostedPose?
    private let spokenName: String?

    @Environment(\.isEnabled) private var isEnabled
    @Environment(\.metalIconInteraction) private var hostInteraction
    @MetalMotionPreference private var reduceMotion
    @State private var ownHover = false
    @State private var unwound = false
    @State private var drawn = MetalFrostedDrawn()

    public init(
        _ name: MetalFrostedIconName, size: CGFloat = 24, tone: MetalFrostedTone = .graphite, ground: Color = MetalFrostedIcon.ground,
        selected: Bool = false, pose: MetalFrostedPose? = nil, accessibilityLabel: String? = nil
    ) {
        self.name = name
        // No screen shows one larger than this, and a blur as wide as a host's mistake would never end.
        self.size = size.isFinite && size >= 0 ? min(size, 1024) : 24
        self.tone = tone
        surface = ground
        isSelected = selected
        heldPose = pose
        spokenName = accessibilityLabel?.metalWords
    }

    private var interaction: MetalIconInteraction { hostInteraction ?? MetalIconInteraction(isHovered: ownHover) }

    /// One at a time, worked out and never stored.
    private var showing: MetalFrostedShowing {
        if let heldPose { return MetalFrostedShowing(pose: heldPose, isPushed: false) }
        guard isEnabled else { return MetalFrostedShowing(pose: .disabled, isPushed: false) }
        if isSelected { return MetalFrostedShowing(pose: .selected, isPushed: interaction.isPressed) }
        if interaction.isPressed { return MetalFrostedShowing(pose: .press, isPushed: false) }
        return MetalFrostedShowing(pose: interaction.isHovered ? .hover : .rest, isPushed: false)
    }

    public var body: some View {
        let showing = showing
        let drawing = MetalFrostedLibrary.drawing(name.rawValue)
        picture(drawing, showing)
            .frame(width: size, height: size)
            .opacity(showing.pose == .disabled ? 0.4 : 1)
            // A picture: it faces the same way in every script.
            .metalFromLeft()
            .contentShape(Rectangle())
            .onHover { hovering in
                guard hostInteraction == nil else { return }
                ownHover = hovering
            }
            .onChange(of: showing.pose) { old, pose in
                // A turn that was finished counts as no turn on the way home. One that was not goes back the way it came.
                if old == .selected, drawn.selected > 0.98 { unwound = true }
                if pose == .selected, drawn.selected < 0.02 { unwound = false }
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text(verbatim: spokenName ?? ""))
            .accessibilityAddTraits(.isImage)
            .accessibilityHidden(spokenName == nil)
    }

    @ViewBuilder
    private func picture(_ drawing: MetalFrostedDrawing?, _ showing: MetalFrostedShowing) -> some View {
        if let drawing, size >= 1 {
            MetalFrostedFrame(
                drawing: drawing, size: size, tone: tone, ground: surface, unwound: unwound, drawn: drawn,
                weights: MetalFrostedWeights(showing.pose, pushed: showing.isPushed)
            )
            .animation(motion(to: showing, drawing), value: showing)
        } else {
            Color.clear
        }
    }

    /// The springs the web icons use (icons/frosted/kit.ts). Going home is quicker than arriving.
    private func motion(to showing: MetalFrostedShowing, _ drawing: MetalFrostedDrawing) -> Animation? {
        guard !reduceMotion, heldPose == nil else { return nil }
        if showing.isPushed { return MetalFrostedSpring.press }
        switch showing.pose {
        case .rest, .disabled: return MetalFrostedSpring.home
        case .press: return MetalFrostedSpring.press
        case .hover: return MetalFrostedSpring.open
        case .selected: return drawing.turns ? MetalFrostedSpring.turn : MetalFrostedSpring.open
        }
    }
}

/// What the icon shows, and whether a press is on a selected one.
private struct MetalFrostedShowing: Equatable {
    let pose: MetalFrostedPose
    let isPushed: Bool
}

/// icons/frosted/time.ts counts these in frames at 30 a second. Motion's visual duration is 1/1.2 of a spring's response.
private enum MetalFrostedSpring {
    /// 11 frames: an icon opening up.
    static let open = Animation.spring(response: 11.0 / 30 * 1.2, dampingFraction: 0.7)
    /// 4 frames: a press.
    static let press = Animation.spring(response: 4.0 / 30 * 1.2, dampingFraction: 1)
    /// 15 frames: a whole turn.
    static let turn = Animation.spring(response: 15.0 / 30 * 1.2, dampingFraction: 0.88)
    /// 5 frames: back to rest.
    static let home = Animation.spring(response: 5.0 / 30 * 1.2, dampingFraction: 1)
}

/// How selected the icon was in the frame last drawn.
private final class MetalFrostedDrawn { var selected = 0.0 }

/// One frame. Only the weights spring; everything drawn is worked out from them.
private struct MetalFrostedFrame: View, Animatable {
    let drawing: MetalFrostedDrawing
    let size: CGFloat
    let tone: MetalFrostedTone
    let ground: Color
    let unwound: Bool
    let drawn: MetalFrostedDrawn
    var weights: MetalFrostedWeights

    /// In thousandths, so a spring ends within a hair of its place: a turn of 540 degrees shows half a hundredth.
    var animatableData: AnimatablePair<AnimatablePair<Double, Double>, AnimatablePair<Double, Double>> {
        get {
            AnimatablePair(
                AnimatablePair(weights.hover * 1000, weights.press * 1000),
                AnimatablePair(weights.selected * 1000, weights.push * 1000)
            )
        }
        set {
            weights.hover = newValue.first.first / 1000
            weights.press = newValue.first.second / 1000
            weights.selected = newValue.second.first / 1000
            weights.push = newValue.second.second / 1000
        }
    }

    var body: some View {
        let unit = size / 24
        let side = size + 2 * drawing.room * unit
        let painter = MetalFrostedPainter(drawing: drawing, weights: weights, unwound: unwound, tone: tone, ground: ground, unit: unit)
        Canvas { context, _ in
            drawn.selected = painter.weights.selected
            painter.paint(in: context)
        }
        .frame(width: side, height: side)
    }
}
