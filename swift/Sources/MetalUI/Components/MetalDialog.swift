import SwiftUI
#if os(macOS)
import AppKit
#endif

/// The dialog's title, body and trailing actions in the layout owned by its recipe.
/// This is also renderable without presenting a platform sheet for headless captures.
public struct MetalDialogPopup<Popup: View, Actions: View>: View {
    let title: String
    let material: MetalSurfaceMaterial
    let radius: MetalSurfaceRadius
    let popup: Popup
    let actions: Actions

    @Environment(\.metalColorway) private var colorway

    public init(_ title: String, material: MetalSurfaceMaterial = .plate, radius: MetalSurfaceRadius = .card,
                @ViewBuilder popup: () -> Popup, @ViewBuilder actions: () -> Actions) {
        self.title = title
        self.material = material
        self.radius = radius
        self.popup = popup()
        self.actions = actions()
    }

    public var body: some View {
        let recipe = MetalRecipes.dialog
        MetalSurface(material, radius: radius) {
            // The title and the buttons stay put; what is between them scrolls when it is taller than the place.
            VStack(alignment: .leading, spacing: .zero) {
                Text(title)
                    .font(.metal(MetalType.title))
                    .foregroundStyle(colorway.tokens.ink.color)
                    .accessibilityAddTraits(.isHeader)
                    // In a short place the body gives way first, not the title.
                    .layoutPriority(1)
                if Popup.self != EmptyView.self {
                    popup.metalScrollsWhenTall(atMost: tallest, gap: recipe.points("self.gap"), room: ringRoom)
                }
                if Actions.self != EmptyView.self { HStack(spacing: recipe.points("actions.gap")) {
                    Spacer(minLength: .zero)
                    actions
                }.padding(.top, recipe.points("self.gap")).layoutPriority(1) }
            }
            .padding(recipe.points("self.pad"))
            // Its own width, or its place when that is narrower.
            .frame(idealWidth: recipe.points("self.width"), maxWidth: recipe.points("self.width"), alignment: .leading)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(title)
        .accessibilityAddTraits(.isModal)
    }

    /// A focused field at the body's edge draws its ring this far outside it.
    private var ringRoom: CGFloat { MetalRing.focusWidth + MetalSpace.s4 }

    /// A Mac sheet is as tall as what is in it, so it is held here to the smallest screen it could open on; elsewhere the
    /// sheet has a height of its own.
    private var tallest: CGFloat {
        #if os(macOS)
        (NSScreen.screens.map(\.visibleFrame.height).min() ?? CGFloat(MetalPaletteMetrics.screenFallbackHeight)) * MetalDialogMetrics.bodyShare
        #else
        .infinity
        #endif
    }
}

private enum MetalDialogMetrics {
    /// The part of the screen's height a dialog's body may take before it scrolls.
    static let bodyShare: CGFloat = 0.6
}

/// A native modal sheet supplies focus containment, Escape, and focus restoration.
public struct MetalDialog<Popup: View, Actions: View>: View {
    @Binding private var isPresented: Bool
    private let title: String
    private let material: MetalSurfaceMaterial
    private let radius: MetalSurfaceRadius
    private let popup: Popup
    private let actions: Actions

    @MetalMotionPreference private var reduceMotion
    private let dismissible: Bool
    @State private var arrived = false

    public init(isPresented: Binding<Bool>, title: String,
                material: MetalSurfaceMaterial = .plate, radius: MetalSurfaceRadius = .card, dismissible: Bool = true,
                @ViewBuilder popup: () -> Popup, @ViewBuilder actions: () -> Actions) {
        _isPresented = isPresented
        self.dismissible = dismissible
        self.title = title
        self.material = material
        self.radius = radius
        self.popup = popup()
        self.actions = actions()
    }

    public var body: some View {
        Color.clear.frame(width: .zero, height: .zero)
            .sheet(isPresented: $isPresented, onDismiss: { arrived = false }) {
                let recipe = MetalRecipes.dialog
                MetalDialogPopup(title, material: material, radius: radius, popup: { popup }, actions: { actions })
                    .interactiveDismissDisabled(!dismissible)
                    .opacity(arrived ? .one : .zero)
                    .animation(.easeOut(duration: MetalMotionTokens.appear), value: arrived)
                    .offset(y: arrived || reduceMotion ? .zero : recipe.points("self.enter-y"))
                    .scaleEffect(arrived || reduceMotion ? .one : recipe.scalar("self.enter-scale"))
                    .onAppear {
                        withMetalAnimation(.settle, reduceMotion: reduceMotion) { arrived = true }
                    }
            }
    }
}
