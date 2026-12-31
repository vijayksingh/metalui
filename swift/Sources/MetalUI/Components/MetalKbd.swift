import SwiftUI

// Keycap. Mirrors components/kbd from MetalKbdMetrics and the cap material.

/// A key's glyph on a small raised cap, in the readout role.
public struct MetalKbd: View {
    public enum Size: Sendable { case `default`, small }
    public enum Surface: Sendable { case `default`, strip, sunk }

    let key: String
    let size: Size
    let surface: Surface
    let label: String?
    @Environment(\.metalColorway) private var colorway

    public init(_ key: String, size: Size = .default, surface: Surface = .default, label: String? = nil) {
        self.key = key
        self.size = size
        self.surface = surface
        self.label = label
    }

    public var body: some View {
        let t = colorway.tokens
        let small = size == .small
        let recipe: MetalRecipe?
        let ink: MetalRGBA
        switch surface {
        case .default: recipe = MetalRecipe(fill: t.capBg, shadows: t.capSh); ink = t.ink2
        case .strip: recipe = MetalRecipe(fill: MetalKbdMetrics.stripBg, shadows: MetalKbdMetrics.stripSh); ink = MetalKbdMetrics.stripInk
        // Sunk follows the colorway: pressed bone on bone, deep graphite on graphite.
        case .sunk: recipe = nil; ink = MetalRecipes.kbd.color("sunk.ink", colorway: MetalRecipeColorway(colorway)) ?? t.ink2
        }
        let shape = RoundedRectangle(cornerRadius: surface == .sunk ? MetalRadius.pill : MetalRadius.key, style: .continuous)
        let cap = Text(key)
            .font(.metal(MetalType.readout)).tracking(MetalType.readout.trackingPoints).monospacedDigit()
            .foregroundColor(ink.color)
            .padding(.horizontal, small ? MetalKbdMetrics.padSmall : MetalKbdMetrics.pad)
            .frame(minWidth: small ? MetalKbdMetrics.minSmall : MetalKbdMetrics.min, minHeight: small ? MetalKbdMetrics.small : MetalKbdMetrics.height, maxHeight: small ? MetalKbdMetrics.small : MetalKbdMetrics.height)
        return Group {
            if let recipe { cap.metalRecipe(recipe, in: shape) }
            else { cap.metalObjectRecipe(MetalRecipes.kbd, part: "sunk", in: shape) }
        }
        .metalYields()
        .accessibilityLabel(label ?? key)
    }
}
