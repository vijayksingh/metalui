import SwiftUI
#if os(macOS)
import AppKit
#endif

// A question that must be answered before going on.
//
//   open      the plate settles a step into place, its fade done in 140 ms; the keyboard starts on Cancel, the safe answer
//   outside   a click on the window behind doesn't close it: the plate shakes once on the refusal spring, one nest aside
//   answer    Cancel or Escape closes with nothing done; the confirm button does the thing and closes
//   hold      for a loss that can't be undone the confirm button is held until it fills; let go early and nothing is done
// Reduce Motion: no shake, and the plate fades in where it stands.
//
// The plate and its layout are the dialog's. The system's sheet keeps the keyboard inside and gives it back.

/// The question itself, without the sheet it is asked in.
struct MetalAlertQuestion: View {
    let title: String
    let message: String
    @Binding var isPresented: Bool
    let confirm: String
    let role: ButtonRole?
    let cancel: String
    let hold: Bool
    let onConfirm: () -> Void
    @State private var arrived = false
    @State private var refusals = 0
    @FocusState private var cancelFocused: Bool
    @MetalMotionPreference private var reduceMotion
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let recipe = MetalRecipes.dialog
        question
            // A question holds the keyboard: Tab goes round its answers whatever the Mac is set to.
            .environment(\.metalKeyboardStops, true)
            .modifier(MetalAlertShake(refusals: refusals))
            .opacity(arrived ? Double.one : .zero)
            .animation(.easeOut(duration: MetalMotionTokens.appear), value: arrived)
            .offset(y: arrived || reduceMotion ? .zero : recipe.points("self.enter-y"))
            .scaleEffect(arrived || reduceMotion ? Double.one : recipe.scalar("self.enter-scale"))
            .modifier(MetalAlertOutside(refuse: refuse))
            .onAppear {
                withMetalAnimation(.settle, reduceMotion: reduceMotion) { arrived = true }
                cancelFocused = true
            }
    }

    private var question: some View {
        MetalDialogPopup(title) {
            if let message = message.metalWords {
                Text(message)
                    .font(.metal(MetalType.body))
                    .foregroundStyle(colorway.tokens.ink2.color)
                    .padding(.top, closer)
            }
        } actions: {
            MetalButton(cancel) { isPresented = false }
                .focused($cancelFocused)
                .keyboardShortcut(.cancelAction)
            MetalButton(confirm, icon: role == .destructive ? .trash : .check,
                        cap: role == .destructive ? .destructive : .primary, hold: hold) {
                onConfirm()
                isPresented = false
            }
        }
    }

    /// The words of a question stand nearer its title than a dialog's body does.
    private var closer: CGFloat {
        CGFloat(MetalRecipes.alertDialog.points("self.text-gap") - MetalRecipes.dialog.points("self.gap"))
    }

    private func refuse() {
        MetalHaptic.refusal.perform()
        guard MetalMotion.resolve(.refusal, reduceMotion: reduceMotion).allowsTravel else { return }
        refusals += 1
    }
}

/// Released from one nest aside, it rings against where it stands and dies out.
private struct MetalAlertShake: ViewModifier {
    let refusals: Int

    func body(content: Content) -> some View {
        content.keyframeAnimator(initialValue: Double.zero, trigger: refusals) { plate, aside in
            plate.offset(x: aside)
        } keyframes: { _ in
            KeyframeTrack {
                MoveKeyframe(MetalMotionTokens.nest)
                SpringKeyframe(.zero, duration: MetalSprings.refusal.duration,
                               spring: Spring(mass: .one, stiffness: MetalSprings.refusal.stiffness, damping: MetalSprings.refusal.damping))
            }
        }
    }
}

/// Hears a click on the window the question is attached to. The system does nothing with one.
private struct MetalAlertOutside: ViewModifier {
    let refuse: () -> Void
    #if os(macOS)
    @State private var monitor: Any?
    /// The question's own window: another window's question isn't this one's.
    @State private var place = MetalAlertPlace()
    #endif

    func body(content: Content) -> some View {
        #if os(macOS)
        content
            .background { MetalAlertProbe(place: place) }
            .onAppear {
                guard monitor == nil else { return }
                monitor = NSEvent.addLocalMonitorForEvents(matching: [.leftMouseDown]) { event in
                    if let own = place.view?.window, event.window?.attachedSheet === own { refuse() }
                    return event
                }
            }
            .onDisappear {
                if let monitor { NSEvent.removeMonitor(monitor) }
                monitor = nil
            }
        #else
        content
        #endif
    }
}

#if os(macOS)
private final class MetalAlertPlace { weak var view: NSView? }
private struct MetalAlertProbe: NSViewRepresentable {
    let place: MetalAlertPlace
    func makeNSView(context: Context) -> NSView {
        let view = NSView()
        place.view = view
        return view
    }
    func updateNSView(_ view: NSView, context: Context) {}
}
#endif

public extension View {
    /// Use `MetalButton("Delete regions…", icon: .trash)` for the launcher; the destructive
    /// confirm uses the same canonical glyph while Cancel stays a plain choice.
    /// Set `hold` only for irreversible loss. Undoable deletion uses an ordinary press.
    /// Hosts may set it false when a pointer cannot sustain a hold; the question still guards loss.
    func metalAlertDialog(
        _ title: String,
        message: String,
        isPresented: Binding<Bool>,
        confirm: String,
        role: ButtonRole? = .destructive,
        cancel: String = "Cancel",
        hold: Bool = false,
        onConfirm: @escaping () -> Void
    ) -> some View {
        sheet(isPresented: isPresented) {
            MetalAlertQuestion(title: title, message: message, isPresented: isPresented,
                               confirm: confirm, role: role, cancel: cancel, hold: hold,
                               onConfirm: onConfirm)
                .interactiveDismissDisabled()
        }
    }
}

/// The alert dialog as a type, for the registry and parity checks.
public enum MetalAlertDialog {}
