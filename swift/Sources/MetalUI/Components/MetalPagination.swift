import SwiftUI

// WIP: MetalPagination is a placeholder that keeps the React API's shape (page and count). It lays
// out previous, page numbers and next as plain buttons, not yet the switcher's track, the gliding
// thumb or the folded window from pagination.agent.md. Web is the reference.

/// Moving through pages of results. Work in progress: see pagination.agent.md.
public struct MetalPagination: View {
    @Binding private var page: Int
    private let count: Int
    @State private var previousActs = 0
    @State private var nextActs = 0

    public init(page: Binding<Int>, count: Int) {
        self._page = page
        self.count = max(0, count)
    }

    /// The first page, the last, and the ones beside this one: a thousand pages take no more room than ten.
    private var shown: [Int] {
        let last = max(count, 1), here = min(max(page, 1), last)
        return Set([1, last] + Array(max(1, here - 2)...(here > last - 2 ? last : here + 2))).sorted()
    }

    public var body: some View {
        HStack {
            Button(action: previous) { MetalIcon(.chevron, size: MetalRecipes.pagination.points("arrow.size"), act: previousActs).rotationEffect(.degrees(90)) }.metalPressStop(ring: MetalRadius.key, press: previous).disabled(page <= 1).accessibilityElement(children: .ignore).accessibilityLabel("Previous page")
            ForEach(shown, id: \.self) { p in
                if p > 1, !shown.contains(p - 1) { Text("…").accessibilityHidden(true) }
                Button("\(p)") { page = p }.metalPressStop(ring: MetalRadius.key) { page = p }.fontWeight(p == page ? .semibold : .regular).accessibilityLabel("Page \(p)")
            }
            Button(action: next) { MetalIcon(.chevron, size: MetalRecipes.pagination.points("arrow.size"), act: nextActs).rotationEffect(.degrees(270)) }.metalPressStop(ring: MetalRadius.key, press: next).disabled(page >= count).accessibilityElement(children: .ignore).accessibilityLabel("Next page")
        }
        .buttonStyle(.plain)
    }

    private func previous() { previousActs += 1; page -= 1 }
    private func next() { nextActs += 1; page += 1 }
}
