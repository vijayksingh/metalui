import SwiftUI

/// World-space feedback for a held stroke. Recognition and the final geometry belong to the host.
public struct MetalPerfectPreview: View {
    public enum Phase: Sendable { case idle, holding, done, tuning }

    public struct Tune: Sendable {
        public let centre: CGPoint
        public let pointer: CGPoint
        public let angle: Double
        public let scale: Double

        public init(centre: CGPoint, pointer: CGPoint, angle: Double, scale: Double) {
            self.centre = centre
            self.pointer = pointer
            self.angle = angle
            self.scale = scale
        }
    }

    public let outline: Path
    public let phase: Phase
    public let tune: Tune?
    public let scale: CGFloat
    public let holdDuration: TimeInterval
    public let onHeld: () -> Void

    @Environment(\.metalColorway) private var colorway
    @MetalMotionPreference private var reduceMotion
    @State private var trace: CGFloat = 0

    public init(outline: Path, phase: Phase, tune: Tune? = nil, scale: CGFloat = 1,
                holdDuration: TimeInterval = 0.45,
                onHeld: @escaping () -> Void = {}) {
        self.outline = outline
        self.phase = phase
        self.tune = tune
        self.scale = scale
        self.holdDuration = holdDuration
        self.onHeld = onHeld
    }

    public var body: some View {
        let recipe = MetalRecipes.perfect
        let zoom = scale.isFinite && scale > 0 ? scale : 1
        let ink = (colorway == .graphite ? MetalPresence.guideDark : MetalPresence.guide).color
        ZStack(alignment: .topLeading) {
            if phase == .holding || phase == .done {
                outline.trimmedPath(from: 0, to: reduceMotion ? 1 : trace)
                    .stroke(ink.opacity(recipe.scalar("self.opacity")),
                            style: StrokeStyle(lineWidth: recipe.points("self.line") / zoom, lineCap: .round))
                    .opacity(phase == .done ? .zero : .one)
            }
            if phase == .tuning, let tune {
                let centreDiameter = recipe.points("tune.centre") + recipe.points("tune.centre")
                Path { path in
                    path.move(to: tune.centre)
                    path.addLine(to: tune.pointer)
                }
                .stroke(ink, style: StrokeStyle(lineWidth: recipe.points("self.line") / zoom,
                                                dash: [3 / zoom, 3 / zoom]))
                Circle().fill(ink)
                    .frame(width: centreDiameter / zoom, height: centreDiameter / zoom)
                    .position(tune.centre)
                Text("\(Int(whole: tune.angle))° · \(Int(whole: tune.scale * 100, fallback: 100)) %")
                    .font(.system(size: CGFloat(MetalType.meta.size) / zoom, weight: .medium, design: .rounded))
                    .foregroundStyle(ink)
                    .position(x: tune.pointer.x, y: tune.pointer.y - recipe.points("tune.readout-gap") / zoom)
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
        .task(id: phase) {
            guard phase == .holding else { trace = 0; return }
            trace = reduceMotion ? 1 : 0
            if !reduceMotion {
                withAnimation(.linear(duration: holdDuration.finite(or: .zero))) { trace = 1 }
            }
            try? await Task.sleep(for: .metalWait(holdDuration))
            if !Task.isCancelled { onHeld() }
        }
    }
}
