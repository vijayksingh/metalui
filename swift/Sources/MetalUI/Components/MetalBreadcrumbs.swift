import SwiftUI

// WIP: MetalBreadcrumbs is a placeholder that keeps the React API's shape (a path and a selection
// callback). It lays out buttons and chevrons in a row, not yet the fold menu or the arrival from
// breadcrumbs.agent.md. Web is the reference.

/// Where you are, as a path you can climb. Work in progress: see breadcrumbs.agent.md.
public struct MetalBreadcrumbs: View {
    private let path: [String]
    private let onSelect: (Int) -> Void

    public init(path: [String], onSelect: @escaping (Int) -> Void) {
        self.path = path
        self.onSelect = onSelect
    }

    public var body: some View {
        MetalStripRow(spacing: MetalRecipes.breadcrumbs.points("self.gap")) {
            ForEach(Array(path.enumerated()), id: \.offset) { i, name in
                if i == path.count - 1 {
                    Text(name).lineLimit(1).accessibilityAddTraits(.isHeader)
                } else {
                    Button(name) { onSelect(i) }.lineLimit(1).buttonStyle(.plain).metalPressStop(ring: MetalRadius.key) { onSelect(i) }.foregroundStyle(.secondary)
                    MetalIcon(.chevron, size: MetalRecipes.breadcrumbs.points("sep.size"), interaction: MetalIconInteraction())
                        .rotationEffect(.degrees(270)).foregroundStyle(.tertiary)
                }
            }
        }
        // The place you are in is the last one: a path too long for its row opens there.
        .metalScrollsWhenTight(in: Rectangle(), showing: path.count - 1, words: true)
    }
}
