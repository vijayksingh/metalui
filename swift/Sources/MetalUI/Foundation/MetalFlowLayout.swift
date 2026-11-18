import SwiftUI

/// Lays its children in rows, left to right, starting a new row when the next child would pass
/// the proposed width: every child stays in view, where a horizontal scroller hides its ends.
/// Each child takes its ideal size (capped at the row's width); rows align their children to
/// the centre line.
public struct MetalFlowLayout: Layout {
    public var spacing: CGFloat
    public var rowSpacing: CGFloat

    public init(spacing: CGFloat = MetalSpace.s8, rowSpacing: CGFloat = MetalSpace.s8) {
        self.spacing = spacing
        self.rowSpacing = rowSpacing
    }

    private struct Row { var indices: [Int] = []; var width: CGFloat = 0; var height: CGFloat = 0 }

    private func rows(_ subviews: Subviews, width: CGFloat?) -> ([Row], [CGSize]) {
        let limit = width ?? .infinity
        let sizes = subviews.map { view -> CGSize in
            let ideal = view.sizeThatFits(.unspecified)
            return ideal.width > limit ? view.sizeThatFits(ProposedViewSize(width: limit, height: nil)) : ideal
        }
        var rows: [Row] = [Row()]
        for (index, size) in sizes.enumerated() {
            let gap = rows[rows.count - 1].indices.isEmpty ? 0 : spacing
            if !rows[rows.count - 1].indices.isEmpty, rows[rows.count - 1].width + gap + size.width > limit {
                rows.append(Row())
            }
            let last = rows.count - 1
            rows[last].width += (rows[last].indices.isEmpty ? 0 : spacing) + size.width
            rows[last].height = max(rows[last].height, size.height)
            rows[last].indices.append(index)
        }
        return (rows, sizes)
    }

    public func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let (rows, _) = rows(subviews, width: proposal.width)
        let width = rows.map(\.width).max() ?? 0
        let height = rows.map(\.height).reduce(0, +) + rowSpacing * CGFloat(max(0, rows.count - 1))
        return CGSize(width: width, height: height)
    }

    public func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let (rows, sizes) = rows(subviews, width: bounds.width)
        var y = bounds.minY
        for row in rows {
            var x = bounds.minX
            for index in row.indices {
                let size = sizes[index]
                subviews[index].place(at: CGPoint(x: x, y: y + (row.height - size.height) / 2),
                                      proposal: ProposedViewSize(size))
                x += size.width + spacing
            }
            y += row.height + rowSpacing
        }
    }
}
