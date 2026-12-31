import SwiftUI

// Swatch. Mirrors components/swatch: every value is the swatch recipe (MetalRecipes.swatch).

/// A colour as a hard, glossy square chip in its own colour: a sheen, a bright top edge and a
/// dark bottom rim, an inner glow, a contact shadow and a drop shadow in its own colour; a
/// recessed LED dimple top right; its value under it in the colorway's ink, so a 9 pt label
/// reads at APCA Lc 60 whatever the colour (a value engraved on the chip, with the dimple at its end, read
/// as a switch). With an action it is a button (the host opens its colour picker); hover lifts it.
public struct MetalSwatch: View {
    let hex: String
    let label: String?
    let action: (() -> Void)?
    @MetalMotionPreference private var reduceMotion
    @Environment(\.metalColorway) private var colorway
    @State private var hovering = false

    public init(hex: String, label: String? = nil, action: (() -> Void)? = nil) {
        self.hex = hex
        self.label = label
        self.action = action
    }

    public var body: some View {
        let r = MetalRecipes.swatch
        // A colour it can't read is a clear chip, as on the web. Black would be a claim.
        let own = MetalRGBA(hex: hex) ?? MetalRGBA(0, 0, 0, 0)
        let size = r.points("self.size")
        let radius = r.points("self.radius")
        let ledSize = r.points("led.size")
        let ledInset = r.points("led.inset")
        let role = r.typeRole("label.font", trackingKey: "label.tracking")
        let square = ZStack(alignment: .topLeading) {
            Color.clear
                .frame(width: ledSize, height: ledSize)
                .metalObjectRecipe(r, part: "led", in: Circle())
                .frame(maxWidth: .infinity, alignment: .trailing)
                .padding(.top, ledInset)
                .padding(.trailing, ledInset)
                .accessibilityHidden(true)
        }
        .frame(width: size, height: size)
        .metalObjectRecipe(r, part: "self", in: RoundedRectangle(cornerRadius: radius, style: .continuous), self: own)
        let chip = VStack(alignment: .leading, spacing: Self.valueGap) {
            square
            Text(label ?? hex)
                .font(.metal(role))
                .tracking(role.trackingPoints)
                .foregroundStyle(colorway.tokens.ink.color)
                .lineLimit(1)
                .frame(width: size, height: role.line, alignment: .leading)
        }
        .offset(y: hovering && !reduceMotion ? -MetalSpace.s2 : 0)
        .metalAnimation(.surface, value: hovering)
        .onHover { hovering = $0 }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Colour \(hex)")

        if let action {
            Button(action: action) { chip }.buttonStyle(.plain).metalPressStop(ring: MetalRadius.key, press: action)
        } else {
            chip
        }
    }

    /// The swatch's size for layout: the square and its value under it.
    public static var size: CGSize {
        let r = MetalRecipes.swatch
        let side = r.points("self.size")
        let line = r.typeRole("label.font", trackingKey: "label.tracking").line
        return CGSize(width: side, height: side + valueGap + line)
    }

    /// The gap between the square and its value: a tight step of the spacing ladder.
    public static let valueGap: Double = MetalSpace.s6
}
