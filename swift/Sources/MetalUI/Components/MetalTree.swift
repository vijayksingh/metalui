import SwiftUI
#if os(macOS)
import AppKit
#endif

/// One row of a tree, and what it holds.
public struct MetalTreeNode: Identifiable, Sendable {
    public let id: String
    public let label: String
    public let icon: MetalIconName?
    /// A count or a time, at the end of the row.
    public let trail: String?
    public let children: [MetalTreeNode]
    /// It holds rows that aren't here yet: it can be opened, and `children` come later.
    public let branch: Bool
    /// Its rows are on their way.
    public let loading: Bool
    /// It can be reached and opened, not chosen.
    public let disabled: Bool

    public init(_ id: String, _ label: String, icon: MetalIconName? = nil, trail: String? = nil, branch: Bool = false,
                loading: Bool = false, disabled: Bool = false, children: [MetalTreeNode] = []) {
        self.id = id
        self.label = label
        self.icon = icon
        self.trail = trail
        self.children = children
        self.branch = branch
        self.loading = loading
        self.disabled = disabled
    }

    var isBranch: Bool { branch || !children.isEmpty }

    /// Whether any of these ids is inside it, at any depth.
    func holds(_ ids: Set<String>) -> Bool {
        children.contains { ids.contains($0.id) || $0.holds(ids) }
    }
}

public enum MetalTreeMode: Sendable { case single, multiple, none }

/// A nested list you open, close and choose from: folders, an outline, a project's files.
///
/// A branch opens as a drawer: its rows slide out from under it and the rows below ride down on its
/// edge. The chevron opens; the row chooses, and a double click on a branch opens it. With the keyboard,
/// ↑ ↓ move and choose, → and ← open, close and step between levels, ↩ opens a branch or runs `onAction`,
/// and typing a name goes to it. A closed branch that hides the chosen row shows a small green light.
public struct MetalTree: View {
    private let label: String
    private let items: [MetalTreeNode]
    @Binding private var selection: Set<String>
    @Binding private var expanded: Set<String>
    private let mode: MetalTreeMode
    private let onAction: ((String) -> Void)?

    /// The row the keyboard is on.
    @State private var current: Spot?
    /// The row a range starts from.
    @State private var anchor: Spot?
    @State private var typed = ""
    @State private var typedAt = Date.distantPast
    @FocusState private var focused: Bool
    @ObservedObject private var input = MetalInput.shared
    @MetalMotionPreference private var reduceMotion
    @Environment(\.layoutDirection) private var direction

    public init(_ label: String, items: [MetalTreeNode], selection: Binding<Set<String>>, expanded: Binding<Set<String>>,
                mode: MetalTreeMode = .single, onAction: ((String) -> Void)? = nil) {
        self.label = label
        self.items = items
        self._selection = selection
        self._expanded = expanded
        self.mode = mode
        self.onAction = onAction
    }

    /// `place` and `parent` are places in the tree, not ids: two rows may share an id.
    private struct Row { let node: MetalTreeNode; let place: String; let parent: String? }
    /// A row to come back to.
    private struct Spot { let place: String; let id: String }

    /// The row at a spot, or the one with its id if it has moved to another branch.
    private func find(_ spot: Spot?, in rows: [Row]) -> Int? {
        guard let spot else { return nil }
        return rows.firstIndex { $0.place == spot.place && $0.node.id == spot.id } ?? rows.firstIndex { $0.node.id == spot.id }
    }

    /// The rows on screen, top to bottom.
    private var rows: [Row] {
        func walk(_ nodes: [MetalTreeNode], _ parent: String?) -> [Row] {
            nodes.metalKeyed(by: \.id).flatMap { entry -> [Row] in
                let place = MetalTreePlace.of(entry.id, in: parent)
                return [Row(node: entry.element, place: place, parent: parent)]
                    + (expanded.contains(entry.element.id) ? walk(entry.element.children, place) : [])
            }
        }
        return walk(items, nil)
    }

    /// The keyboard's row: the last one used, else the chosen one, else the first.
    private var stop: String? {
        let rows = self.rows
        if let at = find(current, in: rows) { return rows[at].place }
        return (rows.first { selection.contains($0.node.id) } ?? rows.first)?.place
    }

    public var body: some View {
        MetalTreeList(nodes: items, parent: nil, level: 0, selection: selection, expanded: expanded, current: focused && input.byKey ? stop : nil,
                      choosable: mode != .none, open: { setOpen([$0], $1) }, press: press, act: act)
            .contentShape(Rectangle())
            .focusable()
            .focusEffectDisabled()
            .focused($focused)
            .onKeyPress(phases: [.down, .repeat], action: key)
            .accessibilityElement(children: .contain)
            .accessibilityLabel(label)
    }

    // MARK: Opening and choosing

    private func setOpen(_ ids: [String], _ to: Bool) {
        // The keyboard's row, when it goes into a drawer, becomes the drawer's branch.
        if !to, let stop, let branch = rows.first(where: { ids.contains($0.node.id) && MetalTreePlace.holds($0.place, stop) }) { current = Spot(place: branch.place, id: branch.node.id) }
        // With motion off a drawer is open or shut: its rows don't travel.
        var change = Transaction(animation: reduceMotion ? nil : MetalMotion.resolve(to ? .settle : .release, reduceMotion: false).animation)
        change.disablesAnimations = reduceMotion
        withTransaction(change) {
            if to { expanded.formUnion(ids) } else { expanded.subtract(ids) }
        }
    }

    private func press(_ node: MetalTreeNode, at place: String) {
        input.used(key: false)
        focused = true
        current = Spot(place: place, id: node.id)
        guard mode != .none else {
            if node.isBranch { setOpen([node.id], !expanded.contains(node.id)) }
            return
        }
        #if os(macOS)
        let flags = NSEvent.modifierFlags
        pick(node, at: place, extend: flags.contains(.shift), toggle: flags.contains(.command) || flags.contains(.control))
        #else
        pick(node, at: place, extend: false, toggle: mode == .multiple)
        #endif
    }

    private func act(_ node: MetalTreeNode) {
        if node.isBranch { setOpen([node.id], !expanded.contains(node.id)) }
        else if !node.disabled { onAction?(node.id) }
    }

    private func pick(_ node: MetalTreeNode, at place: String, extend: Bool, toggle: Bool) {
        guard mode != .none else { return }
        let rows = self.rows
        if extend, mode == .multiple, let from = find(anchor, in: rows), let to = rows.firstIndex(where: { $0.place == place }) {
            selection = Set(rows[min(from, to)...max(from, to)].map(\.node).filter { !$0.disabled }.map(\.id))
            return
        }
        guard !node.disabled else { return }
        anchor = Spot(place: place, id: node.id)
        if toggle, mode == .multiple {
            if selection.contains(node.id) { selection.remove(node.id) } else { selection.insert(node.id) }
        } else {
            selection = [node.id]
        }
    }

    // MARK: The keyboard

    private func key(_ press: KeyPress) -> KeyPress.Result {
        input.used(key: true)
        let rows = self.rows
        guard let at = rows.firstIndex(where: { $0.place == stop }) else { return .ignored }
        let row = rows[at], node = row.node
        let isOpen = expanded.contains(node.id)
        let command = press.modifiers.contains(.command) || press.modifiers.contains(.control)

        func go(_ to: Int) {
            let next = rows[min(max(to, 0), rows.count - 1)]
            current = Spot(place: next.place, id: next.node.id)
            // The choice follows the arrows; with ⌘ or Control only the keyboard's row moves.
            if !(command && mode == .multiple) { pick(next.node, at: next.place, extend: press.modifiers.contains(.shift), toggle: false) }
        }

        // Into a branch is the way the script reads.
        let inward: KeyEquivalent = direction == .rightToLeft ? .leftArrow : .rightArrow
        let outward: KeyEquivalent = direction == .rightToLeft ? .rightArrow : .leftArrow

        switch press.key {
        case .downArrow: go(at + 1)
        case .upArrow: go(at - 1)
        case .home: go(0)
        case .end: go(rows.count - 1)
        case inward:
            if node.isBranch, !isOpen { setOpen([node.id], true) }
            else if rows.indices.contains(at + 1), rows[at + 1].parent == row.place { go(at + 1) }
        case outward:
            if node.isBranch, isOpen { setOpen([node.id], false) }
            else if let parent = row.parent, let above = rows.firstIndex(where: { $0.place == parent }) { go(above) }
        case .return:
            if !node.isBranch { pick(node, at: row.place, extend: false, toggle: false) }
            act(node)
        case .space:
            // Inside a name being typed a space is part of the name.
            if !typed.isEmpty, Date().timeIntervalSince(typedAt) < MetalTreeMetrics.typing { find(" ", from: at, in: rows) }
            else { pick(node, at: row.place, extend: false, toggle: mode == .multiple) }
        default:
            guard !command, let character = press.characters.first, !character.isNewline else {
                if command, press.characters.lowercased() == "a", mode == .multiple {
                    selection = Set(rows.map(\.node).filter { !$0.disabled }.map(\.id))
                    return .handled
                }
                return .ignored
            }
            if character == "*" {
                setOpen(rows.filter { $0.parent == row.parent && $0.node.isBranch }.map(\.node.id), true)
                return .handled
            }
            guard character.isLetter || character.isNumber || character.isPunctuation || character.isSymbol else { return .ignored }
            find(String(character), from: at, in: rows)
        }
        return .handled
    }

    /// Goes to the row whose name begins with what was typed; the same letter again goes to the next one.
    private func find(_ character: String, from at: Int, in rows: [Row]) {
        let now = Date()
        typed = (now.timeIntervalSince(typedAt) < MetalTreeMetrics.typing ? typed : "") + character.localizedLowercase
        typedAt = now
        let text = Set(typed).count == 1 ? String(typed.prefix(1)) : typed
        let start = text.count == 1 ? at + 1 : at
        let order = rows[min(start, rows.count)...] + rows[..<min(start, rows.count)]
        if let found = order.first(where: { $0.node.label.localizedLowercase.hasPrefix(text) }) { current = Spot(place: found.place, id: found.node.id) }
    }
}

/// Where a row is: its branch's place, then its own id, told apart from another with the same id beside it.
private enum MetalTreePlace {
    /// A character no id is likely to hold.
    static let step = "\u{1F}"
    static func of(_ id: String, in parent: String?) -> String { parent.map { $0 + step + id } ?? id }
    static func holds(_ branch: String, _ row: String) -> Bool { row.hasPrefix(branch + step) }
}

private enum MetalTreeMetrics {
    /// How long a typed name waits for its next letter, in seconds.
    static let typing: TimeInterval = 0.6
    /// Past this many levels rows stop stepping in, so a deep branch keeps room for its names.
    static let deepest = 10
    /// The smallest side a pointer or a finger is asked to hit.
    static let target: CGFloat = 24
}

/// The rows of one level, each with its drawer.
private struct MetalTreeList: View {
    let nodes: [MetalTreeNode]
    /// The place of the branch they are in.
    let parent: String?
    let level: Int
    let selection: Set<String>
    let expanded: Set<String>
    let current: String?
    let choosable: Bool
    let open: (String, Bool) -> Void
    let press: (MetalTreeNode, String) -> Void
    let act: (MetalTreeNode) -> Void
    @MetalMotionPreference private var reduceMotion

    var body: some View {
        let recipe = MetalRecipes.tree
        VStack(alignment: .leading, spacing: .zero) {
            ForEach(nodes.metalKeyed(by: \.id)) { entry in
                let node = entry.element
                let isOpen = node.isBranch && expanded.contains(node.id)
                let place = MetalTreePlace.of(entry.id, in: parent)
                VStack(alignment: .leading, spacing: .zero) {
                    MetalTreeRow(node: node, level: level, isOpen: isOpen, chosen: selection.contains(node.id),
                                 holds: node.isBranch && !isOpen && node.holds(selection), current: current == place,
                                 choosable: choosable, open: open, press: { press($0, place) }, act: act)
                        .padding(.bottom, recipe.points("self.gap"))
                        .zIndex(Double.one)
                    // The drawer comes from under its row and goes back there. A resting row has no fill of its own,
                    // so the slot cuts the drawer off at the row's edge, or its words would cross the row's.
                    VStack(alignment: .leading, spacing: .zero) {
                        if isOpen, !node.children.isEmpty {
                            MetalTreeList(nodes: node.children, parent: place, level: level + 1, selection: selection, expanded: expanded,
                                          current: current, choosable: choosable, open: open, press: press, act: act)
                                .background(alignment: .topLeading) { rail }
                                .transition(reduceMotion ? .identity : .move(edge: .top))
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .clipShape(MetalTreeSlot())
                }
            }
        }
    }

    private var rail: some View {
        let recipe = MetalRecipes.tree
        let thickness = MetalRecipes.rule.points("self.thickness")
        // Down the middle of the branch's own chevron.
        let middle = (recipe.points("chevron.slot") - thickness) / 2
        let start = recipe.points("row.pad") + CGFloat(min(level, MetalTreeMetrics.deepest)) * recipe.points("self.indent") + middle
        return Color.clear
            .frame(width: thickness)
            .frame(maxHeight: .infinity)
            .metalObjectRecipe(MetalRecipes.rule, part: "self", in: Rectangle())
            .padding(.bottom, recipe.points("rail.end"))
            .padding(.leading, start)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

/// Clips a branch to its own height, so a drawer never shows above the row it comes from, and leaves the
/// sides free for the row's focus ring and shadow.
private struct MetalTreeSlot: Shape {
    func path(in rect: CGRect) -> Path {
        // Room at the sides for a chosen row's shadow, and above for the first row's focus ring.
        let side: CGFloat = MetalRing.focusWidth + MetalSpace.s12, above: CGFloat = MetalRing.focusWidth
        return Path(CGRect(x: rect.minX - side, y: rect.minY - above, width: rect.width + side + side, height: rect.height + above))
    }
}

private struct MetalTreeRow: View {
    let node: MetalTreeNode
    let level: Int
    let isOpen: Bool
    let chosen: Bool
    let holds: Bool
    let current: Bool
    let choosable: Bool
    let open: (String, Bool) -> Void
    let press: (MetalTreeNode) -> Void
    let act: (MetalTreeNode) -> Void
    @State private var hovering = false
    @Environment(\.metalColorway) private var colorway
    @Environment(\.layoutDirection) private var direction

    var body: some View {
        let recipe = MetalRecipes.tree
        let ink = chosen || (hovering && !node.disabled) ? colorway.tokens.ink : colorway.tokens.ink2
        let shape = RoundedRectangle(cornerRadius: recipe.points("row.radius"), style: .continuous)
        HStack(spacing: recipe.points("row.gap")) {
            chevron
            if let icon = node.icon {
                MetalIcon(icon, size: recipe.points("icon.glyph")).foregroundStyle(ink.color)
            }
            Text(node.label)
                .metalType(MetalType.ui)
                .foregroundStyle(ink.color)
                .lineLimit(1)
                .truncationMode(.tail)
            if holds {
                Circle().fill(MetalShared.greenDeep.color)
                    .frame(width: recipe.points("holds.size"), height: recipe.points("holds.size"))
                    // It comes on once the drawer that hides the choice has shut.
                    .transition(.asymmetric(insertion: .opacity.animation(MetalMotion.resolve(.settle, reduceMotion: true).animation?.delay(MetalSprings.release.duration)), removal: .opacity))
            }
            Spacer(minLength: .zero)
            if let trail = node.trail {
                Text(trail).metalType(MetalType.meta).monospacedDigit().lineLimit(1).foregroundStyle(colorway.tokens.ink3.color)
            }
        }
        .padding(.leading, recipe.points("row.pad") + CGFloat(min(level, MetalTreeMetrics.deepest)) * recipe.points("self.indent"))
        .padding(.trailing, recipe.points("row.pad"))
        .frame(maxWidth: .infinity, alignment: .leading)
        .frame(height: recipe.points("row.height"))
        .background {
            if chosen { Color.clear.metalObjectRecipe(MetalRecipes.row, part: "list", state: "hover", in: shape) }
            else if hovering && !node.disabled { Color.clear.metalObjectRecipe(MetalRecipes.iconButton, part: "ghost", state: "hover", in: shape) }
        }
        .overlay {
            if current {
                RoundedRectangle(cornerRadius: recipe.points("row.radius") + MetalRing.focusWidth, style: .continuous)
                    .strokeBorder(MetalShared.focus.color, lineWidth: MetalRing.focusWidth)
                    .padding(-MetalRing.focusWidth)
            }
        }
        .contentShape(Rectangle())
        .opacity(node.disabled ? recipe.scalar("self.disabled") : Double.one)
        .onHover { hovering = $0 }
        .simultaneousGesture(TapGesture(count: 2).onEnded { if choosable || !node.isBranch { act(node) } })
        .simultaneousGesture(TapGesture().onEnded { press(node) })
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(node.label)
        .accessibilityValue([node.isBranch ? (isOpen ? "Open" : "Closed") : nil, node.trail].compactMap { $0 }.joined(separator: ", "))
        .accessibilityHint("Level \(level + 1)")
        .accessibilityAddTraits(chosen ? [.isButton, .isSelected] : .isButton)
        .accessibilityAction { press(node) }
        .accessibilityActions { if node.isBranch { Button(isOpen ? "Close" : "Open") { act(node) } } }
    }

    @ViewBuilder private var chevron: some View {
        let recipe = MetalRecipes.tree
        let slot = recipe.points("chevron.slot")
        Group {
            if node.loading && isOpen {
                MetalSpinner(size: .small, announce: false)
            } else if node.isBranch {
                MetalIcon(.chevron, size: recipe.points("chevron.glyph"))
                    .rotationEffect(.degrees(isOpen ? .zero : direction == .rightToLeft ? 90 : -90))
            } else {
                Color.clear
            }
        }
        .foregroundStyle(colorway.tokens.ink3.color)
        .frame(width: slot, height: slot)
        .contentShape(Rectangle().inset(by: min(CGFloat.zero, (CGFloat(slot) - MetalTreeMetrics.target) / 2)))
        // The chevron opens without choosing.
        .highPriorityGesture(TapGesture().onEnded { open(node.id, !isOpen) }, including: node.isBranch ? .all : .none)
        .accessibilityHidden(true)
    }
}
