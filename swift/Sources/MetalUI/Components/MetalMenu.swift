import CoreText
import SwiftUI

// Menu and the correction popover, painted from the generated menu recipe.
// A native `.contextMenu` cannot take this material, so the panel is drawn here and
// the host presents it: `.metalMenu(isPresented:at:…)` over a SwiftUI view, or an AppKit canvas
// shows `MetalMenuPanel` at the right-click point from its own input controller.

/// One row, or a separator.
public struct MetalMenuItem: Identifiable {
    public let id: String
    let label: String
    let icon: MetalIconName?
    let shortcut: String?
    let danger: Bool
    let disabled: Bool
    let action: (() -> Void)?
    let checked: Bool?
    let indeterminate: Bool
    let closeOnSelect: Bool
    /// A group's engraved name over its rows (not a row: nothing to choose).
    let section: String?

    /// A 30pt action or setting row. Supplying checked keeps the panel open; the host changes its state.
    public init(_ label: String, icon: MetalIconName? = nil, shortcut: String? = nil, danger: Bool = false, disabled: Bool = false, checked: Bool? = nil, indeterminate: Bool = false, closeOnSelect: Bool? = nil, action: @escaping () -> Void) {
        self.id = label
        self.label = label
        self.icon = icon
        self.shortcut = shortcut
        self.danger = danger
        self.disabled = disabled
        self.action = action
        self.checked = checked
        self.indeterminate = indeterminate
        self.closeOnSelect = closeOnSelect ?? (checked == nil)
        self.section = nil
    }

    private init(separator id: String, section: String? = nil) {
        self.id = id
        label = ""
        icon = nil
        shortcut = nil
        danger = false
        disabled = true
        action = nil
        checked = nil
        indeterminate = false
        closeOnSelect = true
        self.section = section
    }

    /// An engraved rule between groups of rows.
    public static var separator: MetalMenuItem { MetalMenuItem(separator: "separator") }

    /// A group's name, engraved over its rows, where rows need saying what they are about
    /// ("Recognised" over a block's corrections). It is never highlighted or chosen.
    public static func section(_ title: String) -> MetalMenuItem { MetalMenuItem(separator: "section:" + title, section: title) }

    var isSeparator: Bool { action == nil }
}

/// The plate: an optional engraved heading, rows that share one highlight for pointer and keyboard,
/// ↑ ↓ to move, ↩ to choose, ⎋ to close.
public struct MetalMenuPanel: View {
    let heading: String?
    let items: [MetalMenuItem]
    let onClose: () -> Void
    /// False: the rows without the menu's own plate, as the contents of a shape that is already
    /// painted (a `MetalMorphShape` that opens from the key that asked for the menu).
    let plated: Bool

    @Environment(\.metalColorway) private var colorway
    /// In a panel of its own, which shuts it on a click outside.
    @Environment(\.metalInFloat) private var inFloat
    @State private var highlighted: Int?
    @State private var keyed = 0
    /// The pointer lit the row, so it goes dark when the pointer leaves. A row the keys went to stays lit.
    @State private var pointed = false
    @FocusState private var focused: Bool
    @Namespace private var glide

    public init(heading: String? = nil, items: [MetalMenuItem], plated: Bool = true, onClose: @escaping () -> Void) {
        self.heading = heading
        self.items = items
        self.plated = plated
        self.onClose = onClose
    }

    private var hasIcons: Bool { items.contains { $0.icon != nil || $0.checked != nil } }

    private var choosable: [Int] { items.indices.filter { !items[$0].isSeparator && !items[$0].disabled } }

    public var body: some View {
        let recipe = MetalRecipes.menu
        VStack(alignment: .leading, spacing: 0) {
            if let heading {
                MetalLabel(heading, style: .engraved)
                    .padding(.top, recipe.points("heading.pad-top"))
                    .padding(.horizontal, recipe.points("heading.pad-x"))
                    .padding(.bottom, recipe.points("heading.pad-bottom"))
                    .accessibilityAddTraits(.isHeader)
            }
            ForEach(Array(items.enumerated()), id: \.offset) { index, item in
                if let section = item.section {
                    MetalLabel(section, style: .engraved)
                        .padding(.top, recipe.points("heading.pad-top"))
                        .padding(.horizontal, recipe.points("heading.pad-x"))
                        .padding(.bottom, recipe.points("heading.pad-bottom"))
                        .accessibilityAddTraits(.isHeader)
                } else if item.isSeparator {
                    Color.clear
                        .frame(height: recipe.points("sep.thickness"))
                        .metalObjectRecipe(recipe, part: "sep", in: Rectangle())
                        .padding(.vertical, recipe.points("sep.inset-y"))
                        .padding(.horizontal, recipe.points("sep.inset-x"))
                        .accessibilityHidden(true)
                } else {
                    row(item, index: index, recipe)
                }
            }
        }
        .padding(recipe.points("self.pad"))
        .metalAnimation(.chrome, value: highlighted)
        .frame(minWidth: recipe.points("self.min-width"), alignment: .leading)
        .metalYields(atMost: MetalRecipes.popover.points("self.max-width"))
        .metalListRoom(lit: highlighted, radius: recipe.points("self.radius"), keyed: keyed)
        .modifier(MetalMenuPlate(plated: plated))
        .focusable()
        .focusEffectDisabled()
        .focused($focused)
        .onAppear {
            #if os(macOS)
            // Opened by a key, it starts on its first row.
            if MetalInput.shared.byKey { highlighted = choosable.first }
            #endif
        }
        .metalTakesKeyboard { focused = true }
        .onHover { if !$0, pointed { highlighted = nil } }
        // A click elsewhere takes focus: the menu closes, nothing runs.
        .onChange(of: focused) { _, now in if !now, !inFloat { onClose() } }
        .onKeyPress(.downArrow) { move(1); return .handled }
        .onKeyPress(.upArrow) { move(-1); return .handled }
        .onKeyPress(.home) { light(choosable.first); return .handled }
        .onKeyPress(.end) { light(choosable.last); return .handled }
        .onKeyPress(.return) { choose(highlighted); return .handled }
        .onKeyPress(.space) { choose(highlighted); return .handled }
        .onKeyPress { press in
            guard let character = press.characters.first, character.isLetter || character.isNumber, press.modifiers.isDisjoint(with: [.command, .control, .option]) else { return .ignored }
            light(choosable.first { items[$0].label.localizedLowercase.hasPrefix(String(character).localizedLowercase) })
            return .handled
        }
        .onKeyPress(.escape) { onClose(); return .handled }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(heading ?? "Menu")
    }

    /// Lights the row a key went to and brings it into view. The keyboard is on the menu, so a screen reader has to be told
    /// which row that is.
    private func light(_ index: Int?) {
        guard let index else { return }
        highlighted = index
        pointed = false
        keyed += 1
        AccessibilityNotification.Announcement(items[index].label).post()
    }

    private func move(_ by: Int) {
        let rows = choosable
        guard !rows.isEmpty else { return }
        guard let current = highlighted, let at = rows.firstIndex(of: current) else {
            light(by > 0 ? rows.first : rows.last)
            return
        }
        light(rows[min(max(at + by, 0), rows.count - 1)])
    }

    private func choose(_ index: Int?) {
        guard let index, items.indices.contains(index), !items[index].disabled, let action = items[index].action else { return }
        if items[index].closeOnSelect { onClose() }
        action()
    }

    private func row(_ item: MetalMenuItem, index: Int, _ recipe: MetalObjectRecipe) -> some View {
        let t = colorway.tokens
        let ink = item.danger ? t.danger : t.ink
        let on = highlighted == index
        return HStack(spacing: recipe.points("row.gap")) {
            if let checked = item.checked {
                MetalTickGlyph(mark: item.indeterminate ? .dash : checked ? .tick : nil,
                               side: recipe.points("row.glyph"), color: t.ink.color)
            } else if let icon = item.icon {
                MetalIcon(icon, size: recipe.points("row.glyph"))
                    .foregroundStyle((item.danger ? t.danger : t.ink2).color)
            } else if hasIcons {
                // Rows without a glyph keep the glyph's slot: every label starts on one line.
                Color.clear.frame(width: recipe.points("row.glyph"), height: recipe.points("row.glyph"))
            }
            Text(item.label)
                .font(recipe.font("row.font"))
                .tracking(recipe.tracking("row.tracking", size: recipe.fontSize("row.font")))
                .foregroundColor(ink.color).lineLimit(1)
            Spacer(minLength: recipe.points("row.key-gap"))
            if let key = item.shortcut { MetalKbd(key, size: .small) }
        }
        .padding(.horizontal, recipe.points("row.pad"))
        .frame(height: recipe.points("row.height"))
        .background {
            if on {
                MetalListGlide()
                    .matchedGeometryEffect(id: "highlight", in: glide)
            }
        }
        .contentShape(Rectangle())
        .metalIconInteraction(MetalIconInteraction(isHovered: on, isPressed: false))
        .disabled(item.disabled)
        .opacity(item.disabled ? recipe.scalar("row.disabled") : .one)
        // Only the pointer's own move lights a row. One that scrolls under it while an arrow is held stays as it is.
        .metalPointerMoves { at in
            guard at != nil else { return }
            // Over a row that can't be chosen none is lit, or Return would run the one the pointer came from.
            if item.disabled { if pointed { highlighted = nil } } else { highlighted = index; pointed = true }
        }
        .onTapGesture { choose(index) }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isButton)
        .accessibilityValue(item.checked.map { item.indeterminate ? "Mixed" : $0 ? "On" : "Off" } ?? "")
        .accessibilityAddTraits(item.checked == true && !item.indeterminate ? .isSelected : [])
        .accessibilityAction { choose(index) }
    }
}

/// One material highlight travels between live list rows. Menu and Select share this part.
struct MetalListGlide: View {
    var body: some View {
        let recipe = MetalRecipes.menu
        Color.clear.metalObjectRecipe(recipe, part: "row", state: "hover",
            in: RoundedRectangle(cornerRadius: recipe.points("row.radius"), style: .continuous))
    }
}

extension View {
    /// Presents a menu over this view: at `point` (a right-click, in this view's space), or 6 below its
    /// leading edge. It has a small window of its own, so nothing beside this view covers it; a click elsewhere closes it.
    ///
    ///     cue.metalMenu(isPresented: $correcting, at: clickPoint, heading: "NOTE · TASK BY RECOGNIZER 0.82", items: [
    ///         MetalMenuItem("Not a Task") { correct(.task(false)) },
    ///         .separator,
    ///         MetalMenuItem("Gather Similar", icon: .layout) { gather() },
    ///     ])
    public func metalMenu(isPresented: Binding<Bool>, at point: CGPoint? = nil, heading: String? = nil, items: [MetalMenuItem]) -> some View {
        modifier(MetalMenuPresenter(isPresented: isPresented, point: point, heading: heading, items: items))
    }
}

private struct MetalMenuPresenter: ViewModifier {
    @Binding var isPresented: Bool
    let point: CGPoint?
    let heading: String?
    let items: [MetalMenuItem]
    @Environment(\.layoutDirection) private var direction

    func body(content: Content) -> some View {
        content.background {
            if isPresented {
                GeometryReader { geo in
                    let whole = point == nil
                    Color.clear
                        .frame(width: whole ? geo.size.width : .zero, height: whole ? geo.size.height : .zero)
                        .metalFloat(isPresented: $isPresented, gap: whole ? CGFloat(MetalMenuMetrics.offset) : .zero) {
                            MetalMenuPanel(heading: heading, items: items) { isPresented = false }
                                .environment(\.layoutDirection, direction)
                        }
                        .offset(x: point?.x ?? .zero, y: point?.y ?? .zero)
                }
                // A click is measured from the left. The leading edge is wherever the app reads from.
                .environment(\.layoutDirection, point == nil ? direction : .leftToRight)
                .allowsHitTesting(false)
                // Closed inside an animation it goes at once, and the menu with it.
                .transition(.identity)
            }
        }
    }
}

/// The menu's own plate, shared with the tag field's suggestions; nothing when the rows are the contents of a shape that is
/// painted already.
struct MetalMenuPlate: ViewModifier {
    let plated: Bool

    func body(content: Content) -> some View {
        if plated { content.metalFloatPlate(radius: MetalRecipes.menu.points("self.radius")) } else { content }
    }
}

extension MetalMenuPanel {
    /// The panel's height for these rows, from the tokens it draws with: its frame before it is
    /// drawn, for a host that must place it (or cap and scroll it) first. Matches `body`: the
    /// plate's padding, the heading, each row, separator and section.
    public static func height(items: [MetalMenuItem], heading: String? = nil) -> CGFloat {
        let recipe = MetalRecipes.menu
        let role = MetalRecipes.label.typeRole("engraved.font", trackingKey: "engraved.tracking")
        let font = MetalFonts.ctFont(role, size: role.size)
        let line = (CTFontGetAscent(font) + CTFontGetDescent(font) + CTFontGetLeading(font)).rounded(.up)
        let headed = line + recipe.points("heading.pad-top") + recipe.points("heading.pad-bottom")
        var height = recipe.points("self.pad") + recipe.points("self.pad") + (heading == nil ? .zero : headed)
        for item in items {
            if item.section != nil {
                height += headed
            } else if item.isSeparator {
                height += recipe.points("sep.thickness") + recipe.points("sep.inset-y") + recipe.points("sep.inset-y")
            } else {
                height += recipe.points("row.height")
            }
        }
        return height
    }
}
