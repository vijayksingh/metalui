import SwiftUI
import os
#if os(macOS)
import AppKit
#endif

/// What a component does with a value it can't use. The same rules as the web's: a number that isn't one
/// becomes a stated fallback, limits work in either order, and two entries with one id both show.
extension BinaryFloatingPoint {
    /// This number, or the fallback when it isn't one.
    func finite(or fallback: Self) -> Self { isFinite ? self : fallback }

    /// Held between two limits given in either order; a number that isn't one is the lower limit.
    func within(_ a: Self, _ b: Self) -> Self {
        let low = Swift.min(a, b), high = Swift.max(a, b)
        return isFinite ? Swift.min(Swift.max(self, low), high) : low
    }
}

extension Int {
    /// A count from a measurement. `Int(_:)` traps on a number that isn't one or is out of range: the first is the
    /// fallback here, and the second stops at a thousand million million, which arithmetic can still add to.
    init(whole value: Double, fallback: Int = 0) {
        self = value.isFinite ? Int(Swift.min(Swift.max(value.rounded(), -1e15), 1e15)) : fallback
    }
}

/// Two ends in either order. `a...b` traps when a is past b.
func metalRange<Bound: Comparable>(_ a: Bound, _ b: Bound) -> ClosedRange<Bound> { Swift.min(a, b)...Swift.max(a, b) }

#if DEBUG
private let metalSaid = OSAllocatedUnfairLock(initialState: Set<String>())
#endif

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

extension Sequence {
    /// Every entry in order, keyed by its id; the second entry with an id is keyed "id·2".
    func metalKeyed(by id: (Element) -> String) -> [MetalKeyed<Element>] {
        var seen: [String: Int] = [:]
        return map { element in
            let key = id(element)
            seen[key, default: 0] += 1
            let turn = seen[key] ?? 1
            return MetalKeyed(id: turn == 1 ? key : "\(key)·\(turn)", element: element)
        }
    }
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
