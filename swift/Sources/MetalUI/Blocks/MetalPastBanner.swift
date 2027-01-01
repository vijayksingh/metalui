import SwiftUI

/// The graphite reminder that the canvas is showing an earlier moment.
public struct MetalPastBanner: View {
    let moment: String
    let onBack: () -> Void

    @MetalMotionPreference private var reduceMotion
    @FocusState private var backFocused: Bool
    @State private var arrived = false
    @State private var hovering = false

    public init(moment: String, onBack: @escaping () -> Void) {
        self.moment = moment
        self.onBack = onBack
    }

    public var body: some View {
        let travel = MetalMotion.resolve(.surface, reduceMotion: reduceMotion).allowsTravel
        MetalSurface(.graphitePlain, radius: .pill) {
            HStack(spacing: MetalPastBannerMetrics.gap) {
                MetalLabel("MEMORY", style: .dark)
                MetalLabel(moment, style: .onGraphite)
                Button(action: onBack) {
                    HStack(spacing: MetalPastBannerMetrics.keyGap) {
                        MetalIcon(.clock, size: MetalRecipes.button.points("compact.glyph"))
                            .foregroundStyle(MetalRecipes.label.color("on-graphite.color", colorway: .bone)?.color ?? .white)
                        MetalLabel("Back to Now", style: .onGraphite)
                        MetalKbd("⎋", size: .small, surface: .strip)
                    }
                    .padding(.horizontal, MetalPastBannerMetrics.buttonPad)
                    .frame(height: MetalPastBannerMetrics.buttonHeight)
                    .background {
                        Capsule().fill((hovering ? MetalPastBannerMetrics.buttonHover :
                            MetalPastBannerMetrics.buttonBg).color)
                    }
                    .contentShape(Capsule())
                }
                .buttonStyle(.plain)
                .metalKeyboardStop(press: onBack)
                .focusEffectDisabled()
                .focused($backFocused)
                .overlay {
                    if backFocused {
                        MetalRounded(radius: MetalPastBannerMetrics.buttonHeight / 2)
                            .stroke(MetalShared.focus.color, lineWidth: MetalRecipes.button.points("self.focus-width"))
                    }
                }
                .onHover { hovering = $0 }
                .keyboardShortcut(.escape, modifiers: [])
                .accessibilityLabel("Back to Now")
                // The way back keeps its words; the moment gives way.
                .layoutPriority(2)
            }
            .padding(.leading, MetalPastBannerMetrics.padStart)
            .padding(.trailing, MetalPastBannerMetrics.padEnd)
            .frame(height: MetalPastBannerMetrics.height)
            .metalYields()
        }
        .opacity(arrived ? .one : .zero)
        .offset(y: arrived || !travel ? .zero : -MetalRadius.nest)
        .onAppear { withMetalAnimation(.surface, reduceMotion: reduceMotion) { arrived = true } }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Memory, \(moment)")
    }
}
