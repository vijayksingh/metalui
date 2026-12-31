import SwiftUI

// Size readout: the selection readout on its own. Mirrors components/size-readout from MetalPresence.

/// A pill in the colorway (Surface chrome) that reads a measured value: "● 320 × 214", "● 3 · 540 × 180", "● COPIED · PNG 130 × 215", "● 100 %".
public struct MetalSizeReadout: View {
    let size: CGSize
    let count: Int?
    let copied: String?
    let value: String?
    let unit: String?
    let led: Bool
    @Environment(\.metalColorway) private var colorway

    public init(size: CGSize = .zero, count: Int? = nil, copied: String? = nil, value: String? = nil, unit: String? = nil, led: Bool = true) {
        self.size = size
        self.count = count
        self.copied = copied
        self.value = value
        self.unit = unit
        self.led = led
    }

    /// A side that has no length is a dash. It isn't zero.
    private static func words(_ side: CGFloat) -> String { side.isFinite ? Int(whole: Double(side)).formatted() : "–" }

    public var body: some View {
        let w = Self.words(size.width), h = Self.words(size.height)
        let labels = MetalRecipes.label, cw = MetalRecipeColorway(colorway)
        let ink = labels.color("readout.color", colorway: cw)?.color ?? .clear
        let dim = labels.color("readout-dim.color", colorway: cw)?.color ?? .clear
        let role = MetalType.readout
        let label: Text = {
            if let value {
                return Text(value) + (unit.map { Text(" \($0)").foregroundColor(dim) } ?? Text(""))
            }
            if let copied { return Text("COPIED ") + Text("·").foregroundColor(dim) + Text(" \(copied) \(w) ") + Text("×").foregroundColor(dim) + Text(" \(h)") }
            if let count, count > 1 { return Text("\(count) ") + Text("·").foregroundColor(dim) + Text(" \(w) ") + Text("×").foregroundColor(dim) + Text(" \(h)") }
            return Text("\(w) ") + Text("×").foregroundColor(dim) + Text(" \(h)")
        }()
        HStack(spacing: MetalPresence.readoutGapInner) {
            if led {
                Circle()
                    .fill(MetalShared.ledGreen.gradient(diameter: MetalPresence.readoutLed))
                    .frame(width: MetalPresence.readoutLed, height: MetalPresence.readoutLed)
            }
            // A size is read across, then down, in every script: turned round, 320 × 200 says something else.
            label
                .environment(\.layoutDirection, .leftToRight)
                .font(.metal(role))
                .tracking(MetalPresence.readoutTracking * role.size)
                .monospacedDigit()
                .foregroundColor(ink)
                .lineLimit(1)
        }
        .padding(.leading, MetalPresence.readoutPadStart)
        .padding(.trailing, MetalPresence.readoutPadEnd)
        .frame(height: MetalPresence.readoutHeight)
        .metalObjectRecipe(MetalRecipes.surface, part: "self", state: MetalSurfaceMaterial.chrome.rawValue, in: Capsule(style: .continuous))
        .metalYields(floating: MetalRecipes.tooltip.points("self.max-width"))
    }
}
