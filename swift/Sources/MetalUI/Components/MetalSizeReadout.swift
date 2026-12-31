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

    public var body: some View {
        let w = Int(whole: Double(size.width)), h = Int(whole: Double(size.height))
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
            label
                .font(.metal(role))
                .tracking(MetalPresence.readoutTracking * role.size)
                .monospacedDigit()
                .foregroundColor(ink)
                .lineLimit(1)
                .fixedSize()
        }
        .padding(.leading, MetalPresence.readoutPadStart)
        .padding(.trailing, MetalPresence.readoutPadEnd)
        .frame(height: MetalPresence.readoutHeight)
        .metalObjectRecipe(MetalRecipes.surface, part: "self", state: MetalSurfaceMaterial.chrome.rawValue, in: Capsule(style: .continuous))
        .fixedSize()
    }
}
