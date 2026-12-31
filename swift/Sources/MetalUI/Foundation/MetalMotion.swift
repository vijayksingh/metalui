import SwiftUI

/// What a spring class does right now: its spring, a crossfade, or nothing.
public enum MetalMotionResolution: Equatable, Sendable {
    case animate(MetalSpring)
    case crossfade(MetalSpring)
    case instant

    /// The animation to run, or nil when the change applies at once.
    public var animation: Animation? {
        switch self {
        case let .animate(spring), let .crossfade(spring): return spring.animation
        case .instant: return nil
        }
    }

    /// Whether offsets and scale may animate (false for a crossfade or an instant change).
    public var allowsTravel: Bool {
        if case .animate = self { return true }
        return false
    }
}

/// The one place Reduce Motion is resolved, per spring class, like `--mu-travel-*` and
/// `data-mu-motion` on the web. No view reads the accessibility setting on its own.
public enum MetalMotion {
    public static func resolve(_ springClass: MetalSpringClass, reduceMotion: Bool) -> MetalMotionResolution {
        guard reduceMotion else { return .animate(springClass.spring) }
        switch springClass.reducedMotion {
        case .unchanged: return .animate(springClass.spring)
        case .crossfade: return .crossfade(MetalSpringClass.crossfade.spring)
        case .instant: return .instant
        }
    }
}

private struct MetalReduceMotionKey: EnvironmentKey { static let defaultValue = false }

extension EnvironmentValues {
    var metalReduceMotion: Bool {
        get { self[MetalReduceMotionKey.self] }
        set { self[MetalReduceMotionKey.self] = newValue }
    }
}

/// The effective policy for this scope: a local opt-out can only add to the OS preference.
@propertyWrapper
public struct MetalMotionPreference: DynamicProperty {
    @Environment(\.accessibilityReduceMotion) private var system
    @Environment(\.metalReduceMotion) private var scoped
    public init() {}
    public var wrappedValue: Bool { system || scoped }
}

private struct MetalAnimationModifier<Value: Equatable>: ViewModifier {
    let springClass: MetalSpringClass
    let value: Value
    @MetalMotionPreference private var reduceMotion

    func body(content: Content) -> some View {
        content.animation(MetalMotion.resolve(springClass, reduceMotion: reduceMotion).animation, value: value)
    }
}

extension View {
    /// Reduces motion in this subtree. `false` never overrides an ancestor or the OS accessibility preference.
    public func metalReduceMotion(_ reduced: Bool = true) -> some View {
        transformEnvironment(\.metalReduceMotion) { $0 = $0 || reduced }
    }

    /// Animates changes to `value` on a spring class, resolved for Reduce Motion.
    public func metalAnimation<Value: Equatable>(_ springClass: MetalSpringClass, value: Value) -> some View {
        modifier(MetalAnimationModifier(springClass: springClass, value: value))
    }
}

/// Runs a state change on a spring class, resolved for Reduce Motion.
@MainActor
public func withMetalAnimation<Result>(
    _ springClass: MetalSpringClass,
    reduceMotion: Bool,
    _ body: () throws -> Result
) rethrows -> Result {
    try withAnimation(MetalMotion.resolve(springClass, reduceMotion: reduceMotion).animation, body)
}

extension AnyTransition {
    /// How a surface opens and leaves (docs/FEEL.md): it grows from its trigger's corner on the chrome spring, can be
    /// read in 140 ms, and is gone in 100 ms without travelling.
    static func metalSurface(rise: Double, scale: Double = MetalRecipes.popover.scalar("self.enter-scale"), anchor: UnitPoint = .topLeading,
                             reduceMotion: Bool) -> AnyTransition {
        let fade = AnyTransition.opacity.animation(.easeOut(duration: MetalMotionTokens.appear))
        let gone = AnyTransition.opacity.animation(.easeOut(duration: MetalMotionTokens.vanish))
        guard !reduceMotion else { return .asymmetric(insertion: fade, removal: gone) }
        let travel = AnyTransition.scale(scale: scale, anchor: anchor)
            .combined(with: .offset(y: rise)).animation(MetalSprings.chrome.animation)
        return .asymmetric(insertion: travel.combined(with: fade), removal: gone)
    }

    /// The page dimmed behind a surface: it comes and goes with the surface's own fades.
    static var metalScrim: AnyTransition {
        .asymmetric(insertion: .opacity.animation(.easeOut(duration: MetalMotionTokens.appear)),
                    removal: .opacity.animation(.easeOut(duration: MetalMotionTokens.vanish)))
    }

    /// What takes another thing's place starts part-way visible, so there is never a blank frame between them.
    static var metalReplace: AnyTransition { .modifier(active: MetalPartlyShown(opacity: 0.3), identity: MetalPartlyShown(opacity: 1)) }
}

private struct MetalPartlyShown: ViewModifier {
    let opacity: Double
    func body(content: Content) -> some View { content.opacity(opacity) }
}
