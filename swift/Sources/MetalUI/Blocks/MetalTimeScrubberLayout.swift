import SwiftUI

/// Retains one handled track while its readout moves from above the bar to beside the disc.
/// In a narrow slot the dial's readout goes above it, as on the web's wrapping coil. The third view only measures the place.
struct MetalTimeScrubberLayout: Layout {
    let shape: MetalTimeScrubber.Shape

    /// The room under the bar's line inside the track's frame (the slider's slot and the winding
    /// dial both keep it), so the track always sits flush with the bottom and its line never moves.
    static var room: Double { MetalScrubberMetrics.height / 2 - MetalRecipes.dial.points("self.knob") / 2 }

    /// A bar is as long as its place when that is shorter than the bar; a dial keeps its size.
    private func measure(_ width: CGFloat?, _ subviews: Subviews) -> (CGSize, CGSize) {
        let room = shape == .bar ? ProposedViewSize(width: width, height: nil) : .unspecified
        return (subviews[0].sizeThatFits(room), subviews[1].sizeThatFits(room))
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard subviews.count == 3 else { return .zero }
        let (dial, read) = measure(proposal.width, subviews)
        let gap = MetalScrubberMetrics.readoutGap
        if shape == .bar {
            return CGSize(width: max(dial.width, read.width),
                          height: max(MetalScrubberMetrics.height, dial.height - Self.room + read.height + gap))
        }
        let width = dial.width + gap + read.width
        let stacked = proposal.width.map { $0 < width } ?? false
        return CGSize(width: stacked ? max(dial.width, read.width) : width,
                      height: stacked ? dial.height + read.height + gap : max(dial.height, read.height))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard subviews.count == 3 else { return }
        let (dial, read) = measure(bounds.width, subviews)
        let gap = MetalScrubberMetrics.readoutGap
        let stacked = shape == .bar || bounds.width < dial.width + gap + read.width
        let stackedOrigin = read.height + gap
        let centeredOrigin = (bounds.height - dial.height) / 2
        let room = proposal.width.flatMap { $0.isFinite ? max(.zero, $0) : nil } ?? CGFloat(MetalScrubberMetrics.width)
        subviews[2].place(at: bounds.origin, anchor: .topLeading, proposal: ProposedViewSize(width: room, height: .zero))
        // As a bar the track sits flush with the bottom, its line at the scrubber's centre (the
        // tools' centre line) with the readout over its top, as the bar has always sat; a dial
        // still unwinding keeps the same footing, so nothing jumps when the shape turns.
        let dialY = shape == .bar ? bounds.height - dial.height
            : stacked ? stackedOrigin : centeredOrigin
        subviews[0].place(at: CGPoint(x: bounds.minX, y: bounds.minY + dialY), anchor: .topLeading, proposal: ProposedViewSize(dial))
        subviews[1].place(at: CGPoint(x: bounds.minX + (stacked ? .zero : dial.width + gap),
                                     y: bounds.minY + (stacked ? .zero : (bounds.height - read.height) / 2)),
                          anchor: .topLeading, proposal: ProposedViewSize(read))
    }
}
