import SwiftUI
import os
#if os(macOS)
import AppKit
#endif

/// What a component does with a value it can't use. The same rules as the web's: a number that isn't one
/// becomes a stated fallback, limits work in either order, and two entries with one id both show.
extension Double {
    /// This number without the noise arithmetic leaves behind: 560.0000000000003 is 560, and 0.1 + 0.2 is 0.3.
    var metalTidy: Double { isFinite && rounded() != self ? Double(String(format: "%.13g", self)) ?? self : self }
}

extension BinaryFloatingPoint {
    /// This number, or the fallback when it isn't one.
    func finite(or fallback: Self) -> Self { isFinite ? self : fallback }

    /// Held between two limits given in either order; a number that isn't one is the lower limit.
    func within(_ a: Self, _ b: Self) -> Self {
        let low = Swift.min(a, b), high = Swift.max(a, b)
        return isFinite ? Swift.min(Swift.max(self, low), high) : low
    }
}

extension Optional where Wrapped: BinaryFloatingPoint {
    /// A size a host asked for, or nil, which is the component's own, when it is no size at all.
    var metalSize: Wrapped? { flatMap { $0.isFinite && $0 > 0 ? $0 : nil } }
}

extension String {
    /// These words, or nil when there are none to show, so no separator is left standing by itself.
    var metalWords: String? { allSatisfy(\.isWhitespace) ? nil : self }
}

extension Date {
    /// This date, or nil when it isn't one. A failed parse can leave a time that isn't a number, and outside the
    /// years 1 to 9999 the calendar starts repeating days.
    var metalReal: Date? {
        self >= .distantPast && self <= Date(timeIntervalSince1970: 253_402_300_799) ? self : nil
    }
}

extension Int {
    /// A count from a measurement. `Int(_:)` traps on a number that isn't one or is out of range: the first is the
    /// fallback here, and the second stops at a thousand million million, which arithmetic can still add to.
    init(whole value: Double, fallback: Int = 0) {
        self = value.isFinite ? Int(Swift.min(Swift.max(value.rounded(), -1e15), 1e15)) : fallback
    }
}

extension Duration {
    /// A wait a host asked for. `.seconds(_:)` traps on a number that isn't one or is too large: the first is no
    /// wait here, and the second stops at a year.
    static func metalWait(_ seconds: Double) -> Duration {
        .seconds(seconds.isNaN ? 0 : Swift.min(Swift.max(seconds, 0), 31_536_000))
    }
}

/// Two ends in either order. `a...b` traps when a is past b.
func metalRange<Bound: Comparable>(_ a: Bound, _ b: Bound) -> ClosedRange<Bound> { Swift.min(a, b)...Swift.max(a, b) }

#if DEBUG
private let metalSaid = OSAllocatedUnfairLock(initialState: Set<String>())
#endif

/// A rounded rectangle whose corners may meet, for an outline.
///
/// SwiftUI's own folds back on itself once a continuous corner reaches half the side, and a stroke shows the fold
/// as a small tick at each end.
struct MetalRounded: InsettableShape {
    let radius: CGFloat
    var inset = CGFloat.zero

    func path(in rect: CGRect) -> Path {
        let rect = rect.insetBy(dx: inset, dy: inset)
        guard !rect.isNull, rect.width > 0, rect.height > 0 else { return Path() }
        let half = min(rect.width, rect.height) / 2, corner = max(.zero, radius.finite(or: .zero) - inset)
        guard corner < half - 0.5 else { return Path(roundedRect: rect, cornerRadius: half, style: .circular) }
        let outline = Path(roundedRect: rect, cornerRadius: corner, style: .continuous)
        // A continuous corner runs on for about half its radius more. Where that doesn't fit, the system fills a rounded
        // rectangle rounder than it outlines one, so what is filled and what is cut out around it part at the corners.
        // Written out curve by curve it is the same either way.
        return corner * 1.6 < half ? outline : outline.metalWrittenOut
    }
    func inset(by amount: CGFloat) -> MetalRounded { MetalRounded(radius: radius, inset: inset + amount) }
}

private extension Path {
    var metalWrittenOut: Path {
        var path = Path()
        forEach { element in
            switch element {
            case .move(let to): path.move(to: to)
            case .line(let to): path.addLine(to: to)
            case .quadCurve(let to, let control): path.addQuadCurve(to: to, control: control)
            case .curve(let to, let first, let second): path.addCurve(to: to, control1: first, control2: second)
            case .closeSubpath: path.closeSubpath()
            }
        }
        return path
    }
}

/// Says once, in a debug build, what a component was given and what it shows instead. It never stops the app.
func metalWarn(_ message: @autoclosure () -> String) {
    #if DEBUG
    let words = message()
    if metalSaid.withLock({ $0.insert(words).inserted }) { print("MetalUI: \(words)") }
    #endif
}

/// One entry of a list with a key no other entry has, so a repeated id can't make SwiftUI drop a row.
struct MetalKeyed<Element>: Identifiable {
    let id: String
    let element: Element
}

/// A value, and which of the entries that share it this is: 1 for the first.
struct MetalNth<Value: Hashable>: Hashable {
    let value: Value
    let turn: Int
    init(_ value: Value, _ turn: Int = 1) { self.value = value; self.turn = turn }
}

/// One entry of a list chosen by value.
struct MetalApart<Value: Hashable, Element>: Identifiable {
    let id: MetalNth<Value>
    let element: Element
}

extension Sequence {
    /// Every entry in order, keyed by its id; the second entry with an id is keyed "id·2", or the next one free.
    func metalKeyed(by id: (Element) -> String) -> [MetalKeyed<Element>] {
        var seen: [String: Int] = [:], used = Set<String>()
        return map { element in
            let own = id(element)
            var turn = (seen[own] ?? 0) + 1, key = turn == 1 ? own : "\(own)·\(turn)"
            while !used.insert(key).inserted { turn += 1; key = "\(own)·\(turn)" }
            seen[own] = turn
            return MetalKeyed(id: key, element: element)
        }
    }

    /// Every entry in order, told apart from the others that share its value. SwiftUI needs one name per row, and
    /// anything drawn once (a travelling cap, a focus ring) needs one row to be on.
    func metalApart<Value: Hashable>(by value: (Element) -> Value) -> [MetalApart<Value, Element>] {
        var seen: [Value: Int] = [:]
        return map { element in
            let own = value(element), turn = (seen[own] ?? 0) + 1
            seen[own] = turn
            return MetalApart(id: MetalNth(own, turn), element: element)
        }
    }

    /// The first entry with each value: what the arrow keys step through where a choice is kept by value. With both
    /// of two alike in the list, a step from the first reaches the second, which is the first again, for ever.
    func metalFirsts<Value: Hashable>(by value: (Element) -> Value) -> [Element] {
        var seen = Set<Value>()
        return filter { seen.insert(value($0)).inserted }
    }
}

extension View {
    /// For what is drawn at a place that was measured. SwiftUI measures from the left (a frame, an anchor, a click). In a
    /// right-to-left layout it draws an offset, a position and a shape from the right, so each lands on the wrong side.
    /// Words inside read this way too: give them the app's own direction back with `environment(\.layoutDirection, …)`.
    func metalFromLeft() -> some View { environment(\.layoutDirection, .leftToRight) }
}

/// Whether the focused field is composing a character (an accent, a script typed in steps). Its arrows,
/// Escape and Return belong to the input method until it is done.
var metalIsComposing: Bool {
    #if os(macOS)
    // Key handlers run on the main thread; older compilers can't tell.
    return MainActor.assumeIsolated { (NSApp.keyWindow?.firstResponder as? NSTextView)?.hasMarkedText() ?? false }
    #else
    return false
    #endif
}
