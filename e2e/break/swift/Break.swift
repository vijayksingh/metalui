// Tries to break the SwiftUI components: shows each one in a 320 point place with values it wasn't drawn for,
// measures it, takes its picture, then clicks and types in it at random. macOS only, off screen, never active.
//
//   break <folder>                   every try, each crash or hang recorded and stepped over
//   break <folder> --only "Tree /"   the tries whose name contains this
//   break <folder> --lane 0/3        every third try, so three can run side by side
//   break <folder> --seed 7 --steps 60 --graphite     other clicks, more of them, the dark colourway
//   break <folder> --after           takes the picture after the random use instead of before it
//   break <folder> --layers          draws the picture from the layers, and prints which scrollers cut what is past their edge
//   break <folder> --screen          asks macOS for the window as it is composited, which is what a person would see
//   break <folder> --rtl             the layout of an app that reads from right to left
//   break <folder> --keyboard        adds the "Setting" tries, for a Mac with Keyboard navigation on
//   break <folder> --sheets          only puts the pictures taken so far on pages, twenty to each
//   break <folder> --against <old>   lists the pictures that differ from the ones in another folder
//
// The "Alike" tries give rows with different names one id or value, and report a name that isn't in the picture.
// The "Keys" tries press the same keys every time. Their names say where the choice should end; the picture says where it did.
// A try that needs Tab to reach a control sets `metalKeyboardStops`, so it says the same on every Mac. The "Setting" tries
// don't. They need the Mac's Keyboard navigation on: SwiftUI takes it from the system, and nothing in this program can
// pretend it.
//
// Links go nowhere, and nothing here can open a file picker.
import AppKit
@testable import MetalUI
import SwiftUI
import Vision

struct Try {
    let name: String
    let use: Bool
    /// Where to click before the picture, from the component's own corner, and the keys pressed after it, by code.
    let clicks: [CGPoint]
    /// Where the pointer is dragged to after the last click went down.
    let to: CGPoint?
    let keys: [UInt16]
    /// Where the pointer rests, for what shows itself under it.
    let hover: CGPoint?
    /// Where the pointer goes once the clicks have opened something, before the keys.
    let over: CGPoint?
    /// Words that must be read off the picture: rows sharing an id were dropped once, and no picture looked wrong for it.
    let shows: [String]
    /// Words that must not be there, and the most height it may take.
    let lacks: [String]
    let within: CGFloat
    /// Whether a focus ring must be in the picture, or must not.
    let ring: Bool?
    let make: @MainActor () -> AnyView
}

/// A host that keeps what the component gives it.
struct Hold<V, C: View>: View {
    @State private var value: V
    private let content: (Binding<V>) -> C
    init(_ value: V, @ViewBuilder _ content: @escaping (Binding<V>) -> C) { _value = State(initialValue: value); self.content = content }
    var body: some View { content($value) }
}

/// A host whose words change a moment after they are first shown.
struct Later<C: View>: View {
    @State private var words: String
    private let next: String
    private let content: (String) -> C
    init(_ first: String, _ next: String, @ViewBuilder _ content: @escaping (String) -> C) { _words = State(initialValue: first); self.next = next; self.content = content }
    // In a stack of its own: a task on something that draws nothing never starts.
    var body: some View { VStack(alignment: .leading) { content(words) }.task { try? await Task.sleep(for: .milliseconds(60)); words = next } }
}

@MainActor final class Seen: ObservableObject { var size = CGSize.zero }

private struct Place: View {
    let content: AnyView
    let seen: Seen
    var body: some View {
        HStack(alignment: .top, spacing: 0) {
            // The part alone: its place stays at the left, where the checks and the clicks expect it.
            content.environment(\.layoutDirection, Break.mirrored ? .rightToLeft : .leftToRight).background(GeometryReader { g in
                Color.clear.onAppear { seen.size = g.size }.onChange(of: g.size) { _, now in seen.size = now }
            })
            Spacer(minLength: 0)
        }
        .frame(width: Break.width, alignment: .leading)
        .frame(maxHeight: 210, alignment: .top)
        .padding(.leading, Break.inset).padding(.top, Break.inset)
        .frame(width: Break.sheet.width, height: Break.sheet.height, alignment: .topLeading)
        .background(Break.colorway == .bone ? Color.white : Color(white: 0.1))
        .environment(\.openURL, OpenURLAction { _ in .handled })
        .environment(\.colorScheme, Break.colorway == .bone ? .light : .dark)
        // Icons keep still in an app that isn't in front, and this one never is.
        .environment(\.scenePhase, .active)
        .metalColorway(Break.colorway)
    }
}

/// The program never comes to the front, and macOS gives an app behind another only its buttons' clicks: no drag ever
/// reached a slider. So it tells SwiftUI that it is in front.
private final class Front: NSApplication {
    override var isActive: Bool { true }
}

private final class Host<Content: View>: NSHostingView<Content> {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

private final class Desk: NSWindow {
    override var canBecomeKey: Bool { true }
    override var isKeyWindow: Bool { Panels.keyed == nil }
    override var isMainWindow: Bool { true }
    override func makeKey() {
        let back = Panels.keyed != nil
        Panels.keyed = nil
        super.makeKey()
        if back { becomeKey() }
    }
    override func constrainFrameRect(_ frameRect: NSRect, to screen: NSScreen?) -> NSRect { frameRect }
}

/// The library opens some things in small windows of their own. A panel that asks for the keyboard would take it from
/// whatever the person at this Mac is typing in, so here it is only told that it has it.
@MainActor private enum Panels {
    static weak var keyed: NSPanel?

    static func pretend() {
        let make: @convention(block) (NSPanel) -> Void = { panel in
            MainActor.assumeIsolated {
                guard panel.canBecomeKey, keyed !== panel else { return }
                keyed = panel
                panel.parent?.resignKey()
                panel.becomeKey()
            }
        }
        let isKey: @convention(block) (NSPanel) -> Bool = { panel in MainActor.assumeIsolated { keyed === panel } }
        class_replaceMethod(NSPanel.self, NSSelectorFromString("makeKeyWindow"), imp_implementationWithBlock(make), "v@:")
        class_replaceMethod(NSPanel.self, NSSelectorFromString("isKeyWindow"), imp_implementationWithBlock(isKey), "B@:")
    }

    /// The panels open over a window, the lowest first.
    static func over(_ window: NSWindow) -> [NSWindow] { (window.childWindows ?? []).filter { far($0) }.flatMap { [$0] + over($0) } }

    /// Off every screen, as everything here is. Apple's own popovers put themselves on one, and are hidden.
    static func far(_ window: NSWindow) -> Bool { !NSScreen.screens.contains { $0.frame.intersects(window.frame) } }

    /// What a press at a point of the window would land on, and the point in there.
    static func under(_ desk: NSWindow, _ at: CGPoint) -> (NSWindow, CGPoint) {
        let there = CGPoint(x: desk.frame.minX + at.x, y: desk.frame.minY + at.y)
        guard let top = over(desk).last(where: { !$0.ignoresMouseEvents && $0.frame.contains(there) }) else { return (desk, at) }
        return (top, CGPoint(x: there.x - top.frame.minX, y: there.y - top.frame.minY))
    }

    /// Puts the open panels on the picture of the window they are over.
    static func add(to picture: NSBitmapImageRep, over desk: NSWindow) {
        guard let context = NSGraphicsContext(bitmapImageRep: picture) else { return }
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = context
        for panel in over(desk) {
            guard let view = panel.contentView, view.bounds.width > 0, view.bounds.height > 0, let part = view.bitmapImageRepForCachingDisplay(in: view.bounds) else { continue }
            view.cacheDisplay(in: view.bounds, to: part)
            part.draw(in: CGRect(x: panel.frame.minX - desk.frame.minX, y: panel.frame.minY - desk.frame.minY, width: panel.frame.width, height: panel.frame.height),
                      from: .zero, operation: .sourceOver, fraction: 1, respectFlipped: false, hints: nil)
        }
        context.flushGraphics()
        NSGraphicsContext.restoreGraphicsState()
    }
}

private struct Dice {
    var state: UInt64
    mutating func roll(_ sides: Int) -> Int {
        state = state &* 6_364_136_223_846_793_005 &+ 1_442_695_040_888_963_407
        return Int((state >> 33) % UInt64(max(1, sides)))
    }
}

@main @MainActor
enum Break {
    static let width: CGFloat = 320, inset: CGFloat = 40, sheet = CGSize(width: 700, height: 540)
    static var tries: [Try] = []
    nonisolated(unsafe) static var beat = Date()
    static var colorway = MetalColorway.bone, seed = 1, steps = 16, lane = 0, lanes = 1, after = false, layers = false, screen = false, mirrored = false, settle = 0.12

    static func add<V: View>(_ component: String, _ what: String, use: Bool = true, click: CGPoint? = nil, then: CGPoint? = nil, drag: CGPoint? = nil, keys: [UInt16] = [], hover: CGPoint? = nil, over: CGPoint? = nil, shows: [String] = [], lacks: [String] = [], within: CGFloat = .infinity, ring: Bool? = nil, @ViewBuilder _ make: @escaping @MainActor () -> V) {
        tries.append(Try(name: "\(component) / \(what)", use: use, clicks: [click, then].compactMap { $0 }, to: drag, keys: keys, hover: hover, over: over, shows: shows, lacks: lacks, within: within, ring: ring, make: { AnyView(make()) }))
    }

    static func main() {
        setvbuf(stdout, nil, _IOLBF, 0)
        let words = CommandLine.arguments
        guard words.count > 1 else { print("break <folder> [--only name]"); exit(64) }
        let folder = URL(fileURLWithPath: words[1])
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        everything()
        func option(_ name: String) -> String? { words.firstIndex(of: name).flatMap { words.count > $0 + 1 ? words[$0 + 1] : nil } }
        if let only = option("--only") { tries = tries.filter { $0.name.localizedCaseInsensitiveContains(only) } }
        if let given = option("--seed").flatMap({ Int($0) }) { seed = given }
        if let given = option("--steps").flatMap({ Int($0) }) { steps = given }
        if let given = option("--lane")?.split(separator: "/").compactMap({ Int($0) }), given.count == 2, given[1] > 0 { lane = given[0]; lanes = given[1] }
        if words.contains("--graphite") { colorway = .graphite }
        if words.contains("--after") { after = true }
        if words.contains("--layers") { layers = true }
        if words.contains("--screen") { screen = true }
        if words.contains("--rtl") { mirrored = true }
        if let given = option("--settle").flatMap({ Double($0) }) { settle = given }
        if let old = option("--against") { compare(folder, URL(fileURLWithPath: old)); exit(0) }
        if words.contains("--sheets") { sheets(folder); exit(0) }
        if let from = option("--from").flatMap({ Int($0) }) { child(folder, from: from) } else { parent(folder, Array(words.dropFirst(2))) }
    }

    // MARK: every try in turn, stepping over the ones that stop the program

    private static func parent(_ folder: URL, _ rest: [String]) {
        let results = folder.appendingPathComponent("results-\(lane).txt"), at = folder.appendingPathComponent("at-\(lane).txt")
        try? "".write(to: results, atomically: true, encoding: .utf8)
        var from = 0
        while from < tries.count {
            let run = Process(), err = folder.appendingPathComponent("stderr-\(lane).txt")
            FileManager.default.createFile(atPath: err.path, contents: nil)
            run.executableURL = URL(fileURLWithPath: CommandLine.arguments[0])
            run.arguments = [folder.path] + rest + ["--from", String(from)]
            run.standardError = try? FileHandle(forWritingTo: err)
            do { try run.run() } catch { print("couldn't start: \(error)"); exit(1) }
            run.waitUntilExit()
            if run.terminationStatus == 0, run.terminationReason == .exit { break }
            let stopped = max(from, (try? String(contentsOf: at, encoding: .utf8)).flatMap { Int($0) } ?? from)
            let why = run.terminationReason == .uncaughtSignal ? "CRASH signal \(run.terminationStatus)" : run.terminationStatus == 97 ? "HANG" : run.terminationStatus == 98 ? "MEMORY" : "EXIT \(run.terminationStatus)"
            let said = ((try? String(contentsOf: err, encoding: .utf8)) ?? "").split(separator: "\n").filter { $0.contains("rror") }.suffix(2).joined(separator: " | ")
            note(results, "\(why)\t\(tries[stopped].name)\t\(said)")
            from = stopped + 1
        }
        let lines = ((try? String(contentsOf: results, encoding: .utf8)) ?? "").split(separator: "\n")
        for line in lines where !line.hasPrefix("ok") { print(line) }
        print("\(lines.count) tries, \(lines.filter { !$0.hasPrefix("ok") }.count) reported")
        exit(0)
    }

    nonisolated private static func note(_ file: URL, _ line: String) {
        guard let out = try? FileHandle(forWritingTo: file) else { return }
        out.seekToEndOfFile(); out.write(Data((line + "\n").utf8)); try? out.close()
    }

    // MARK: one program that shows them until one stops it

    private static func child(_ folder: URL, from: Int) {
        let app = Front.shared
        app.setActivationPolicy(.prohibited)
        app.finishLaunching()
        Panels.pretend()
        watch()
        let results = folder.appendingPathComponent("results-\(lane).txt"), at = folder.appendingPathComponent("at-\(lane).txt")
        for index in from..<max(from, tries.count) where index % lanes == lane {
            let one = tries[index]
            try? String(index).write(to: at, atomically: false, encoding: .utf8)
            beat = Date()
            autoreleasepool { note(results, show(one, index, folder)) }
        }
        exit(0)
    }

    /// Ends the program when one step of a try takes over ten seconds, or a try two gigabytes.
    private static func watch() {
        Thread.detachNewThread {
            while true {
                usleep(100_000)
                if Date().timeIntervalSince(beat) > 10 { _exit(97) }
                var info = task_vm_info_data_t(), count = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<natural_t>.size)
                let got = withUnsafeMutablePointer(to: &info) { $0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) { task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), $0, &count) } }
                if got == KERN_SUCCESS, info.phys_footprint > 2_000_000_000 { _exit(98) }
            }
        }
    }

    private static func show(_ one: Try, _ index: Int, _ folder: URL) -> String {
        let seen = Seen()
        let host = Host(rootView: Place(content: one.make(), seen: seen))
        host.frame = CGRect(origin: .zero, size: sheet)
        let desk = Desk(contentRect: CGRect(x: -30_000, y: -30_000, width: sheet.width, height: sheet.height), styleMask: .borderless, backing: .buffered, defer: false)
        desk.isReleasedWhenClosed = false
        // macOS opens a window with a small zoom, and a press during it lands a point away from where it was sent.
        desk.animationBehavior = .none
        desk.contentView = host
        desk.orderBack(nil); desk.makeKey()
        spin(settle)
        // Where a try has both, the pointer comes to rest first, as it does before anyone presses.
        if let hover = one.hover { rest(host, desk, hover) }
        if !one.clicks.isEmpty { press(desk, one.clicks, one.to, one.over == nil ? one.keys : []) }
        if let over = one.over {
            roam(desk, over)
            press(desk, [], nil, one.keys)
        }
        if after, one.use { play(desk, seen.size, UInt64(index + 1) &+ UInt64(seed) &* 7919) }
        var faults: [String] = [], read: [String] = []
        let size = seen.size
        if size.width > width + 1 { faults.append("wider by \(Int((min(size.width, 99_999) - width).rounded()))") }
        if !size.width.isFinite || !size.height.isFinite { faults.append("size isn't a number") }
        if screen, shot(desk) == nil { faults.append("no picture of the window") }
        if let picture = screen ? shot(desk) : host.bitmapImageRepForCachingDisplay(in: host.bounds) {
            if screen { } else if layers { draw(host, in: picture); clips(host) } else { host.cacheDisplay(in: host.bounds, to: picture); Panels.add(to: picture, over: desk) }
            read = words(in: picture, carefully: !one.shows.isEmpty || !one.lacks.isEmpty)
            if let ring = one.ring, ringed(picture) != ring { faults.append(ring ? "no focus ring" : "a focus ring") }
            if let far = ink(picture), far > Int(inset + width) + 6 { faults.append("drawn \(far - Int(inset + width)) past its place") }
            try? picture.representation(using: .png, properties: [:])?.write(to: folder.appendingPathComponent(String(format: "%04d.png", index)))
        }
        for said in read where said.range(of: #"(?<![A-Za-z])(-?nan|-?inf|infinity|optional\(|nil)(?![A-Za-z])"#, options: [.regularExpression, .caseInsensitive]) != nil {
            faults.append("says “\(said.prefix(60))”"); break
        }
        let said = read.joined(separator: " ").lowercased()
        // Whole words: "Line 1" isn't there because "Line 12" is.
        func has(_ word: String) -> Bool { said.range(of: "(?<![a-z0-9])\(NSRegularExpression.escapedPattern(for: word.lowercased()))(?![a-z0-9])", options: .regularExpression) != nil }
        for word in one.shows where !has(word) { faults.append("doesn't show “\(word)”") }
        for word in one.lacks where has(word) { faults.append("still shows “\(word)”") }
        if size.height > one.within { faults.append("\(Int(min(size.height, 99_999))) tall, more than \(Int(one.within))") }
        if one.use, !after { play(desk, seen.size, UInt64(index + 1) &+ UInt64(seed) &* 7919) }
        for extra in NSApp.windows where extra !== desk { extra.close() }
        Panels.keyed = nil
        desk.contentView = nil; desk.close()
        spin(0.02)
        return (faults.isEmpty ? "ok" : "LOOK") + "\t\(one.name)\t\(faults.joined(separator: "; "))"
    }

    /// The window server's own picture of the window. The call is gone from the SDK and still in the system.
    private static func shot(_ desk: NSWindow) -> NSBitmapImageRep? {
        typealias Shot = @convention(c) (CGRect, UInt32, UInt32, UInt32) -> Unmanaged<CGImage>?
        guard let found = dlsym(UnsafeMutableRawPointer(bitPattern: -2), "CGWindowListCreateImage") else { return nil }
        CATransaction.flush(); spin(0.05)
        // This window alone (8), without its frame (1), at its best (8).
        guard let image = unsafeBitCast(found, to: Shot.self)(.null, 8, UInt32(desk.windowNumber), 9)?.takeRetainedValue(), image.width > 1 else { return nil }
        return NSBitmapImageRep(cgImage: image)
    }

    /// The usual picture asks each view to draw itself, and a scroll view cuts that at its edge whatever it does on a screen.
    private static func draw(_ host: NSView, in picture: NSBitmapImageRep) {
        guard let layer = host.layer, let context = NSGraphicsContext(bitmapImageRep: picture)?.cgContext else { return }
        context.setFillColor(.white); context.fill(CGRect(origin: .zero, size: host.bounds.size))
        // Layers of a flipped view count down from the top, a picture up from the bottom.
        context.translateBy(x: 0, y: host.bounds.height); context.scaleBy(x: 1, y: -1)
        layer.render(in: context)
    }

    private static func clips(_ view: NSView) {
        if view is NSScrollView || view is NSClipView { print("\(type(of: view)) cuts: view \(view.clipsToBounds), layer \(view.layer?.masksToBounds ?? false), \(Int(view.bounds.width)) x \(Int(view.bounds.height))") }
        view.subviews.forEach(clips)
    }

    // MARK: use

    /// A click or two and the keys after them, the same every time: for what the keyboard should reach.
    private static func press(_ desk: NSWindow, _ clicks: [CGPoint], _ to: CGPoint?, _ keys: [UInt16]) {
        func point(_ type: NSEvent.EventType, _ at: CGPoint) {
            let (window, spot) = Panels.under(desk, CGPoint(x: inset + at.x, y: sheet.height - inset - at.y))
            if let event = NSEvent.mouseEvent(with: type, location: spot, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: type == .leftMouseUp ? 0 : 1) { NSApp.postEvent(event, atStart: false) }
        }
        for (index, click) in clicks.enumerated() {
            point(.leftMouseDown, click)
            if let to, index == clicks.count - 1 {
                for step in 1...8 { spin(0.02, hiding: desk); let part = CGFloat(step) / 8; point(.leftMouseDragged, CGPoint(x: click.x + (to.x - click.x) * part, y: click.y + (to.y - click.y) * part)) }
                spin(0.02, hiding: desk); point(.leftMouseUp, to)
            } else {
                // No wait before the button comes up: a text field that hears it go down doesn't return until it does.
                point(.leftMouseUp, click)
            }
            // Past the wait for a second click, so what comes next doesn't arrive before the click has counted.
            spin(NSEvent.doubleClickInterval + 0.1, hiding: desk)
        }
        let named: [UInt16: String] = [48: "\t", 49: " ", 31: "o", 40: "k", 18: "1", 19: "2", 36: "\r", 53: "\u{1B}", 115: "\u{F729}", 119: "\u{F72B}"]
        let arrows: [UInt16: String] = [123: "\u{F702}", 124: "\u{F703}", 125: "\u{F701}", 126: "\u{F700}"]
        for key in keys {
            for type in [NSEvent.EventType.keyDown, .keyUp] {
                let said = arrows[key] ?? named[key] ?? ""
                if let event = NSEvent.keyEvent(with: type, location: .zero, modifierFlags: arrows[key] == nil ? [] : [.numericPad, .function], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: (Panels.keyed ?? desk).windowNumber, context: nil, characters: said, charactersIgnoringModifiers: said, isARepeat: false, keyCode: key) { (Panels.keyed ?? desk).sendEvent(event) }
            }
            spin(0.05, hiding: desk)
        }
        spin(0.4, hiding: desk)
    }

    /// The pointer comes to a point and stays there for a second. The real pointer isn't touched: the view is told.
    private static func rest(_ host: NSView, _ desk: NSWindow, _ at: CGPoint) {
        // SwiftUI's own hover begins when the pointer comes in over one of the window's tracked areas.
        let first = CGPoint(x: inset + at.x, y: sheet.height - inset - at.y)
        for area in host.trackingAreas where area.options.contains(.mouseEnteredAndExited) {
            if let event = NSEvent.enterExitEvent(with: .mouseEntered, location: first, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: desk.windowNumber, context: nil, eventNumber: 0, trackingNumber: Int(bitPattern: Unmanaged.passUnretained(area).toOpaque()), userData: nil) { host.mouseEntered(with: event) }
        }
        for step in 0..<12 {
            let spot = CGPoint(x: inset + at.x + CGFloat(step % 2), y: sheet.height - inset - at.y)
            if let event = NSEvent.mouseEvent(with: .mouseMoved, location: spot, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: desk.windowNumber, context: nil, eventNumber: 0, clickCount: 0, pressure: 0) {
                host.mouseMoved(with: event)
                watchers(of: host, at: spot).forEach { $0.mouseMoved(with: event) }
            }
            spin(0.08, hiding: desk)
        }
    }

    /// The pointer moves over whatever lies at a point, an open panel too.
    private static func roam(_ desk: NSWindow, _ at: CGPoint) {
        for step in 0..<6 {
            let (window, spot) = Panels.under(desk, CGPoint(x: inset + at.x + CGFloat(step), y: sheet.height - inset - at.y))
            guard let content = window.contentView else { continue }
            if let event = NSEvent.mouseEvent(with: .mouseMoved, location: spot, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil, eventNumber: 0, clickCount: 0, pressure: 0) {
                watchers(of: content, at: spot).forEach { $0.mouseMoved(with: event) }
            }
            spin(0.03, hiding: desk)
        }
    }

    /// The library's own views that follow the pointer at a point of the window.
    private static func watchers(of view: NSView, at spot: CGPoint) -> [NSResponder] {
        let here = view.bounds.contains(view.convert(spot, from: nil))
        let own = !here ? [] : view.trackingAreas.filter { $0.options.contains(.mouseMoved) }.compactMap { $0.owner as? NSResponder }.filter { $0 === view }
        return (view.superview == nil ? [] : own) + view.subviews.flatMap { watchers(of: $0, at: spot) }
    }

    private static func play(_ desk: NSWindow, _ size: CGSize, _ seed: UInt64) {
        var dice = Dice(state: seed)
        let wide = Int(min(max(size.width, 1), width)), tall = Int(min(max(size.height, 1), 460))
        func spot() -> CGPoint { CGPoint(x: inset + CGFloat(dice.roll(wide)), y: sheet.height - inset - CGFloat(dice.roll(tall))) }
        func mouse(_ type: NSEvent.EventType, _ at: CGPoint, _ clicks: Int = 1) {
            let (window, spot) = Panels.under(desk, at)
            if let event = NSEvent.mouseEvent(with: type, location: spot, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: window.windowNumber, context: nil, eventNumber: 0, clickCount: clicks, pressure: type == .leftMouseUp ? 0 : 1) { NSApp.postEvent(event, atStart: false) }
        }
        let keys: [(String, UInt16)] = [("\t", 48), (" ", 49), ("\r", 36), ("\u{1B}", 53), ("\u{F702}", 123), ("\u{F703}", 124), ("\u{F701}", 125), ("\u{F700}", 126), ("a", 0), ("7", 26), ("é", 14), ("\u{7F}", 51), ("\u{F729}", 115), ("\u{F72B}", 119)]
        for _ in 0..<max(0, steps) {
            // On a busy machine forty steps can take ten seconds without one of them being stuck.
            beat = Date()
            switch dice.roll(5) {
            case 0, 1:
                let at = spot(); mouse(.leftMouseDown, at); mouse(.leftMouseUp, at)
            case 2:
                let a = spot(), b = spot(); mouse(.leftMouseDown, a)
                for step in 1...4 { mouse(.leftMouseDragged, CGPoint(x: a.x + (b.x - a.x) * CGFloat(step) / 4, y: a.y + (b.y - a.y) * CGFloat(step) / 4)) }
                mouse(.leftMouseUp, b)
            default:
                let key = keys[dice.roll(keys.count)]
                for type in [NSEvent.EventType.keyDown, .keyUp] {
                    if let event = NSEvent.keyEvent(with: type, location: .zero, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: (Panels.keyed ?? desk).windowNumber, context: nil, characters: key.0, charactersIgnoringModifiers: key.0, isARepeat: false, keyCode: key.1) { (Panels.keyed ?? desk).sendEvent(event) }
                }
            }
            spin(0.01, hiding: desk)
        }
        spin(0.08, hiding: desk)
    }

    private static func spin(_ seconds: Double, hiding desk: NSWindow? = nil) {
        let end = Date(timeIntervalSinceNow: seconds)
        repeat {
            if let event = NSApp.nextEvent(matching: .any, until: min(end, Date(timeIntervalSinceNow: 0.01)), inMode: .default, dequeue: true) { NSApp.sendEvent(event) }
            if let desk { for extra in NSApp.windows where extra !== desk && extra.alphaValue > 0 && !Panels.far(extra) { extra.alphaValue = 0; extra.ignoresMouseEvents = true } }
        } while Date() < end
    }

    // MARK: looking

    /// The furthest column with something solid in it. Shadows are too faint to count.
    private static func ink(_ picture: NSBitmapImageRep) -> Int? {
        guard let data = picture.bitmapData, picture.bitsPerPixel == 32 else { return nil }
        let scale = CGFloat(picture.pixelsWide) / sheet.width
        var x = picture.pixelsWide - 1
        while x > Int((inset + width) * scale) {
            var y = 0
            while y < picture.pixelsHigh {
                let p = data + y * picture.bytesPerRow + x * 4
                if colorway == .bone ? (p[0] < 150 || p[1] < 150 || p[2] < 150) : (p[0] > 130 || p[1] > 130 || p[2] > 130) { return Int(CGFloat(x) / scale) }
                y += 1
            }
            x -= 1
        }
        return nil
    }

    /// Enough of the ring's own green for a ring. A lamp or a caret has less.
    private static func ringed(_ picture: NSBitmapImageRep) -> Bool {
        guard let data = picture.bitmapData, picture.bitsPerPixel == 32 else { return false }
        var green = 0
        for y in 0..<picture.pixelsHigh {
            for x in 0..<picture.pixelsWide {
                let p = data + y * picture.bytesPerRow + x * 4
                let other = (Int(min(p[0], p[2])), Int(max(p[0], p[2])))
                if p[1] > 160, Int(p[1]) - other.0 > 80, Int(p[1]) - other.1 > 30 { green += 1 }
            }
        }
        return green > 300
    }

    /// The words in the picture, read off it. A screen reader's tree isn't built for a program nobody is asking.
    private static func words(in picture: NSBitmapImageRep, carefully: Bool) -> [String] {
        guard let image = picture.cgImage else { return [] }
        let request = VNRecognizeTextRequest()
        request.recognitionLevel = carefully ? .accurate : .fast
        request.usesLanguageCorrection = false
        try? VNImageRequestHandler(cgImage: image).perform([request])
        return (request.results ?? []).compactMap { $0.topCandidates(1).first?.string }
    }

    /// Every picture that isn't the same as its namesake in another run, and by how many pixels.
    private static func compare(_ folder: URL, _ old: URL) {
        var same = 0, other = 0
        // A picture takes 6 MB unpacked, and each try has two. A full run kept them all, 4 GB.
        for index in tries.indices {
            autoreleasepool {
                guard let what = difference(index, folder, old) else { return }
                if what.isEmpty { same += 1 } else { print("\(what)\t\(index) \(tries[index].name)"); other += 1 }
            }
        }
        print("\(same) the same, \(other) not")
    }

    /// What is different between two pictures of one try: nothing said when they are alike, nil when one is missing.
    private static func difference(_ index: Int, _ folder: URL, _ old: URL) -> String? {
        let name = String(format: "%04d.png", index)
        guard let a = NSImage(contentsOf: old.appendingPathComponent(name))?.representations.first as? NSBitmapImageRep,
              let b = NSImage(contentsOf: folder.appendingPathComponent(name))?.representations.first as? NSBitmapImageRep else { return nil }
        guard a.pixelsWide == b.pixelsWide, a.pixelsHigh == b.pixelsHigh, let p = a.bitmapData, let q = b.bitmapData, a.bytesPerRow == b.bytesPerRow else { return "other size" }
        var changed = 0
        let step = max(1, a.bitsPerPixel / 8)
        for y in 0..<a.pixelsHigh {
            for x in 0..<a.pixelsWide {
                let at = y * a.bytesPerRow + x * step
                if abs(Int(p[at]) - Int(q[at])) > 24 || abs(Int(p[at + 1]) - Int(q[at + 1])) > 24 || abs(Int(p[at + 2]) - Int(q[at + 2])) > 24 { changed += 1 }
            }
        }
        return changed > 12 ? "\(changed) pixels" : ""
    }

    /// The pictures, twenty to a page, with their names.
    private static func sheets(_ folder: URL) {
        let cell = CGSize(width: 440, height: 250), across = 4, down = 5, page = across * down
        for start in stride(from: 0, to: tries.count, by: page) {
            autoreleasepool {
                let wide = Int(cell.width) * across, tall = Int(cell.height) * down
                guard let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: wide, pixelsHigh: tall, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0),
                      let context = NSGraphicsContext(bitmapImageRep: rep) else { return }
                NSGraphicsContext.saveGraphicsState()
                NSGraphicsContext.current = context
                NSColor.white.setFill(); NSRect(x: 0, y: 0, width: wide, height: tall).fill()
                for index in start..<min(start + page, tries.count) {
                    let spot = index - start, x = CGFloat(spot % across) * cell.width, y = CGFloat(tall) - CGFloat(spot / across + 1) * cell.height
                    let part = CGSize(width: cell.width, height: cell.height - 18)
                    if let one = NSImage(contentsOf: folder.appendingPathComponent(String(format: "%04d.png", index))) {
                        one.size = sheet
                        one.draw(in: CGRect(origin: CGPoint(x: x, y: y), size: part), from: CGRect(x: 0, y: sheet.height - part.height, width: part.width, height: part.height), operation: .sourceOver, fraction: 1)
                    }
                    NSColor.lightGray.setStroke(); NSBezierPath.stroke(CGRect(x: x + 0.5, y: y + 0.5, width: cell.width - 1, height: cell.height - 1))
                    NSColor.systemRed.withAlphaComponent(0.35).setFill(); CGRect(x: x + inset + width, y: y, width: 1, height: part.height).fill()
                    ("\(index) \(tries[index].name)" as NSString).draw(at: CGPoint(x: x + 6, y: y + part.height + 2), withAttributes: [.font: NSFont.systemFont(ofSize: 11), .foregroundColor: NSColor.systemBlue])
                }
                NSGraphicsContext.restoreGraphicsState()
                try? rep.representation(using: .png, properties: [:])?.write(to: folder.appendingPathComponent(String(format: "sheet-%02d.png", start / page)))
            }
        }
    }
}
