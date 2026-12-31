import SwiftUI
#if canImport(AppKit)
import AppKit
#endif

// Command palette (Soft Hardware spec §3). Mirrors components/command-palette from MetalPaletteMetrics:
// one field, sections of rows, a raised selected row, a footer of keys. Hover moves the selection;
// ↩ runs, ⇧↩ runs pinned, ⎋ closes. The selection is instant (rows are scanned, not watched).

/// One row of the palette.
public struct MetalCommandPaletteItem: Identifiable, Sendable {
    /// The right side of a row.
    public enum Hint: Sendable {
        /// A key on a small cap: "⌘Z".
        case key(String)
        /// A readout engraving: "8:52", "RULES".
        case readout(String)
        /// A readout, then a key: a block's time and ↩.
        case readoutKey(String, String)
    }

    public let id: String
    public let label: String
    /// LENS, LENSES, BLOCKS, ACTIONS. Rows of one name form one section, placed where the name first appears.
    public let section: String
    public let icon: MetalIconName?
    public let hint: Hint?
    public let keywords: [String]
    /// A destructive action: the row is red.
    public let danger: Bool
    /// How many the section holds when it shows fewer than that (five of 220 matches, then a
    /// "Show all" row): its header's count. Nil: the header counts its rows.
    public let sectionTotal: Int?

    public init(id: String, label: String, section: String, icon: MetalIconName? = nil, hint: Hint? = nil, keywords: [String] = [],
                danger: Bool = false, sectionTotal: Int? = nil) {
        self.id = id
        self.label = label
        self.section = section
        self.icon = icon
        self.hint = hint
        self.keywords = keywords
        self.danger = danger
        self.sectionTotal = sectionTotal
    }

    func matches(_ query: String) -> Bool {
        let words = query.lowercased().split(whereSeparator: \.isWhitespace)
        guard !words.isEmpty else { return true }
        let hay = ([label] + keywords).joined(separator: " ").lowercased()
        return words.allSatisfy { hay.contains($0) }
    }
}

/// ⌘K: lenses and actions. Present it with `.metalCommandPalette(isPresented:…)`, or place it yourself.
public struct MetalCommandPalette: View {
    @Binding var query: String
    let items: [MetalCommandPaletteItem]
    let filter: Bool
    let placeholder: String
    let status: String?
    /// The line shown when no row matches: what was searched, so an empty result is not a dead end.
    let empty: String
    let pinnable: Bool
    let onRun: (MetalCommandPaletteItem, Bool) -> Void
    let onClose: () -> Void

    @Environment(\.metalColorway) private var colorway
    @Environment(\.metalSnapshot) private var snapshot
    @Environment(\.metalPaletteContainerHeight) private var hostHeight
    @State private var selected = 0
        @FocusState private var fieldFocused: Bool
    @Namespace private var focusScope

    /// - Parameters:
    ///   - filter: true filters `items` by every query word against label and keywords; false shows them as given.
    ///   - empty: the line shown when no row matches.
    ///   - onRun: the row, and whether it was ⇧↩ (pin). Close the palette in it.
    public init(
        query: Binding<String>,
        items: [MetalCommandPaletteItem],
        filter: Bool = true,
        placeholder: String = "Try “open tasks about the poster”",
        status: String? = nil,
        empty: String = "Nothing matches",
        pinnable: Bool = true,
        onRun: @escaping (MetalCommandPaletteItem, _ pin: Bool) -> Void,
        onClose: @escaping () -> Void
    ) {
        _query = query
        self.items = items
        self.filter = filter
        self.placeholder = placeholder
        self.status = status
        self.empty = empty
        self.pinnable = pinnable
        self.onRun = onRun
        self.onClose = onClose
    }

    private var shown: [MetalCommandPaletteItem] { filter ? items.filter { $0.matches(query) } : items }

    /// One section per name, in the order names first appear; `offset` indexes
    /// this display order, which selection and ↩ follow. Rows given under the
    /// same name at two places join one section: two sections with one name
    /// left SwiftUI two children with one identity, and rows drew under the
    /// wrong heading after filtering.
    private var sections: [(name: String, rows: [Row])] {
        var order: [String] = []
        var groups: [String: [MetalCommandPaletteItem]] = [:]
        for item in shown {
            if groups[item.section] == nil { order.append(item.section) }
            groups[item.section, default: []].append(item)
        }
        var offset = 0
        return order.map { name in
            (name, groups[name, default: []].metalApart { $0.id }.map { entry in
                defer { offset += 1 }
                return Row(id: RowID(section: name, item: entry.id), offset: offset, element: entry.element)
            })
        }
    }

    /// A row's identity in the lazy list: its section and its id. By id alone, an item that moved
    /// to another section (Recent, then Blocks) kept the old row's label, glyph and hint.
    /// Two items with one id in one section are told apart, or the list would draw one of them twice.
    private struct RowID: Hashable { let section: String; let item: MetalNth<String> }
    private struct Row: Identifiable { let id: RowID; let offset: Int; let element: MetalCommandPaletteItem }

    /// The rows in display order.
    private var ordered: [MetalCommandPaletteItem] { sections.flatMap { $0.rows.map(\.element) } }

    public var body: some View {
        let t = colorway.tokens
        let rows = ordered
        VStack(spacing: 0) {
            field(t)
            if rows.isEmpty {
                Text(empty).font(.metal(MetalType.ui)).foregroundColor(t.ink3.color)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, MetalPaletteMetrics.rowPad).padding(.vertical, MetalPaletteMetrics.emptyPadY)
            } else {
                list(t)
            }
            footer(t)
        }
        .padding(MetalPaletteMetrics.pad)
        // Its own width, or its place when that is narrower.
        .frame(idealWidth: MetalPaletteMetrics.width, maxWidth: MetalPaletteMetrics.width)
        .metalFrost(.plate, in: RoundedRectangle(cornerRadius: MetalRadius.card, style: .continuous))
        // Asked once the field is in the window: in `onAppear` the field has no
        // window yet and the request is dropped (audit F-063).
        .task { fieldFocused = true }
        .onChange(of: query) { _, _ in selected = 0 }
        .onKeyPress(.downArrow) { move(1, count: rows.count); return .handled }
        .onKeyPress(.upArrow) { move(-1, count: rows.count); return .handled }
        // Tab and ⇧Tab step through the rows too, as in Spotlight; the field keeps the keyboard.
        .onKeyPress(.tab, phases: .down) { press in
            move(press.modifiers.contains(.shift) ? -1 : 1, count: rows.count)
            return .handled
        }
        .onKeyPress(.return, phases: .down) { press in
            guard rows.indices.contains(selected) else { return .handled }
            onRun(rows[selected], pinnable && press.modifiers.contains(.shift))
            return .handled
        }
        .onKeyPress(.escape) { onClose(); return .handled }
        // While the field types, ⎋ arrives as `cancelOperation:` from its field
        // editor, never as a key press.
        #if os(macOS)
        .onExitCommand { onClose() }
        #endif
        // The field is the palette's default focus: when the host view takes the
        // keyboard, focus lands here, not on the first focusable view in the tree.
        #if os(macOS)
        .focusScope(focusScope)
        .defaultFocus($fieldFocused, true)
        #endif
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Search")
        .accessibilityAddTraits(.isModal)
    }

    private func move(_ by: Int, count: Int) {
        guard count > 0 else { return }
        selected = min(max(selected + by, 0), count - 1)
    }

    private func field(_ t: MetalColorwayTokens) -> some View {
        HStack(spacing: MetalPaletteMetrics.fieldGap) {
            MetalIcon(.search, size: MetalPaletteMetrics.fieldGlyph).foregroundStyle(t.ink3.color)
            Group {
                if snapshot {
                    // ImageRenderer cannot draw a text field: the same text and its caret, drawn.
                    HStack(spacing: 1) {
                        // The hint reads at 4.5:1 or more over a translucent field (ink2, not ink3).
                        Text(query.isEmpty ? placeholder : query).foregroundColor((query.isEmpty ? t.ink2 : t.ink).color)
                        Rectangle().fill(MetalShared.greenDeep.color).frame(width: MetalPaletteMetrics.caretWidth, height: MetalPaletteMetrics.caretHeight)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                } else {
                    TextField("", text: $query, prompt: Text(placeholder).foregroundColor(t.ink2.color))
                        .textFieldStyle(.plain)
                        .foregroundColor(t.ink.color)
                        .tint(MetalShared.greenDeep.color)
                        .focused($fieldFocused)
                        .accessibilityLabel("Search")
                }
            }
            .font(.metal(MetalType.content))
            .tracking(MetalType.content.trackingPoints)
            MetalKbd("⎋", size: .small, label: "Escape closes")
        }
        .padding(.leading, MetalPaletteMetrics.fieldPadStart)
        .padding(.trailing, MetalPaletteMetrics.fieldPadEnd)
        .frame(height: MetalPaletteMetrics.fieldHeight)
        .metalRecipe(MetalRecipe(fill: MetalGradient(angle: 180, stops: [.init(t.wellTop, 0), .init(t.wellBot, 1)]), shadows: t.well),
                     in: RoundedRectangle(cornerRadius: MetalPaletteMetrics.fieldRadius, style: .continuous))
    }

    private func engraving(_ text: String, _ t: MetalColorwayTokens) -> some View {
        Text(text).font(.metal(MetalType.label)).tracking(MetalType.label.trackingPoints)
            .foregroundColor(t.engrave.color)
            .shadow(color: t.lip.color, radius: .zero, x: .zero, y: MetalPaletteMetrics.lipY)
    }

    private func rowsView(_ t: MetalColorwayTokens) -> some View {
        LazyVStack(alignment: .leading, spacing: 0) {
            ForEach(sections, id: \.name) { section in
                HStack {
                    engraving(section.name, t)
                    Spacer()
                    engraving("\(section.rows.lazy.compactMap(\.element.sectionTotal).first ?? section.rows.count)", t)
                        .accessibilityHidden(true)
                }
                .padding(.top, MetalPaletteMetrics.secPadTop)
                .padding(.bottom, MetalPaletteMetrics.secPadBottom)
                .padding(.horizontal, MetalPaletteMetrics.rowPad)
                .accessibilityAddTraits(.isHeader)
                ForEach(section.rows) { row in
                    MetalCommandPaletteRow(item: row.element, query: query, selected: row.offset == selected)
                        .id(row.id)
                        .onHover { if $0 { selected = row.offset } }
                        .onTapGesture { onRun(row.element, false) }
                }
            }
        }
        .padding(.top, MetalPaletteMetrics.listPadTop).padding(.bottom, MetalPaletteMetrics.listPadBottom)
        // The selected row's bar sits 2 outside the row: room for it inside the scroll clip.
        .padding(.horizontal, -MetalPaletteMetrics.barLeft)
    }

    private var availableHeight: CGFloat {
        #if os(macOS)
        NSScreen.main?.visibleFrame.height ?? CGFloat(MetalPaletteMetrics.screenFallbackHeight)
        #else
        hostHeight ?? CGFloat(MetalPaletteMetrics.screenFallbackHeight)
        #endif
    }

    @ViewBuilder private func list(_ t: MetalColorwayTokens) -> some View {
        if snapshot {
            rowsView(t).padding(.horizontal, MetalPaletteMetrics.barLeft)
        } else {
            ScrollViewReader { proxy in
                ScrollView { rowsView(t) }
                    .frame(maxHeight: availableHeight * MetalPaletteMetrics.listMax)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.horizontal, MetalPaletteMetrics.barLeft)
                    .onChange(of: selected) { _, now in
                        let rows = sections.flatMap(\.rows)
                        if rows.indices.contains(now) { proxy.scrollTo(rows[now].id) }
                    }
            }
        }
    }

    private func footer(_ t: MetalColorwayTokens) -> some View {
        HStack(spacing: MetalPaletteMetrics.footGap) {
            // The keys keep their words; the status takes what is left.
            Group {
                HStack(spacing: MetalPaletteMetrics.footKeyGap) { MetalKbd("↑", size: .small); MetalKbd("↓", size: .small); engraving("MOVE", t) }
                HStack(spacing: MetalPaletteMetrics.footKeyGap) { MetalKbd("↩", size: .small); engraving("OPEN", t) }
                if pinnable { HStack(spacing: MetalPaletteMetrics.footKeyGap) { MetalKbd("⇧↩", size: .small); engraving("PIN", t) } }
            }
            .layoutPriority(1)
            Spacer(minLength: 0)
            if let status { engraving(status, t).metalYieldsOrGoes() }
        }
        .lineLimit(1)
        .padding(.top, MetalPaletteMetrics.footPadTop)
        .padding(.bottom, MetalPaletteMetrics.footPadBottom)
        .padding(.horizontal, MetalPaletteMetrics.rowPad)
        .overlay(alignment: .top) {
            VStack(spacing: .zero) { Rectangle().fill(t.rule.color).frame(height: MetalPaletteMetrics.edge); Rectangle().fill(t.ruleLip.color).frame(height: MetalPaletteMetrics.edge) }
        }
        .padding(.top, MetalPaletteMetrics.footMarginTop)
        .accessibilityHidden(true)
    }
}

/// A 36 row: glyph, the label with matches marked, the hint. Selected: a raised cap with a green bar.
private struct MetalCommandPaletteRow: View {
    let item: MetalCommandPaletteItem
    let query: String
    let selected: Bool
    @Environment(\.metalColorway) private var colorway
    @State private var hovering = false

    var body: some View {
        let t = colorway.tokens
        let ink = item.danger ? t.danger : t.ink
        HStack(spacing: MetalPaletteMetrics.rowGap) {
            if let icon = item.icon {
                MetalIcon(icon, size: MetalPaletteMetrics.rowGlyph).foregroundStyle((item.danger ? t.danger : t.ink2).color)
            }
            Text(marked(ink: ink)).lineLimit(1).truncationMode(.tail)
            Spacer(minLength: 0)
            if let hint = item.hint { hintView(hint, t) }
        }
        .padding(.horizontal, MetalPaletteMetrics.rowPad)
        .frame(height: MetalPaletteMetrics.rowHeight)
        .background {
            if selected {
                Color.clear.metalRecipe(MetalRecipe(fill: t.rowOnBg, shadows: t.raiseSm), in: RoundedRectangle(cornerRadius: MetalRadius.row, style: .continuous))
            }
        }
        .overlay(alignment: .leading) {
            if selected {
                Capsule().fill(MetalShared.greenDeep.color)
                    .frame(width: MetalPaletteMetrics.barWidth)
                    .padding(.vertical, MetalPaletteMetrics.barInset)
                    .offset(x: MetalPaletteMetrics.barLeft)
            }
        }
        .contentShape(Rectangle())
        .metalIconInteraction(MetalIconInteraction(isHovered: selected, isPressed: false))
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(selected ? [.isButton, .isSelected] : .isButton)
    }

    /// The label with each query word at 650 (semibold) and a green underline.
    private func marked(ink: MetalRGBA) -> AttributedString {
        var s = AttributedString(item.label)
        s.font = .metal(MetalType.ui)
        s.foregroundColor = ink.color
        let lower = item.label.lowercased()
        for word in query.lowercased().split(whereSeparator: \.isWhitespace) {
            var from = lower.startIndex
            while let r = lower.range(of: word, range: from..<lower.endIndex) {
                let lo = lower.distance(from: lower.startIndex, to: r.lowerBound)
                let hi = lower.distance(from: lower.startIndex, to: r.upperBound)
                let a = s.index(s.startIndex, offsetByCharacters: lo), b = s.index(s.startIndex, offsetByCharacters: hi)
                s[a..<b].font = Font.metal(MetalType.ui).weight(.semibold)
                s[a..<b].underlineStyle = Text.LineStyle(pattern: .solid, color: MetalPaletteMetrics.markColor.color)
                from = r.upperBound
            }
        }
        return s
    }

    @ViewBuilder private func hintView(_ hint: MetalCommandPaletteItem.Hint, _ t: MetalColorwayTokens) -> some View {
        let readout = { (s: String) in
            Text(s).font(.metal(MetalType.label)).tracking(MetalType.label.trackingPoints).foregroundColor(t.engrave.color)
        }
        switch hint {
        case .key(let k): MetalKbd(k, size: .small)
        case .readout(let r): readout(r)
        case .readoutKey(let r, let k): HStack(spacing: 6) { readout(r); MetalKbd(k, size: .small) }
        }
    }
}

extension View {
    /// Presents the palette over this view: a page scrim at .25, the plate 16 % down, rising one nest
    /// (y −6, .985) on the surface spring; a click on the scrim closes.
    public func metalCommandPalette(
        isPresented: Binding<Bool>,
        query: Binding<String>,
        items: [MetalCommandPaletteItem],
        filter: Bool = true,
        status: String? = nil,
        onRun: @escaping (MetalCommandPaletteItem, _ pin: Bool) -> Void
    ) -> some View {
        modifier(MetalCommandPalettePresenter(isPresented: isPresented, query: query, items: items, filter: filter, status: status, onRun: onRun))
    }
}

private struct MetalCommandPalettePresenter: ViewModifier {
    @Binding var isPresented: Bool
    @Binding var query: String
    let items: [MetalCommandPaletteItem]
    let filter: Bool
    let status: String?
    let onRun: (MetalCommandPaletteItem, Bool) -> Void
    @Environment(\.metalColorway) private var colorway
    @MetalMotionPreference private var reduceMotion

    func body(content: Content) -> some View {
        let travel = MetalMotion.resolve(.surface, reduceMotion: reduceMotion).allowsTravel
        content.overlay {
            GeometryReader { geo in
                ZStack(alignment: .top) {
                    if isPresented {
                        colorway.tokens.scrim.color
                            .ignoresSafeArea()
                            .onTapGesture { close() }
                            .transition(.metalScrim)
                    }
                    // The place holds the distance from the top, so the panel grows from its own edge.
                    ZStack(alignment: .top) {
                        if isPresented {
                            MetalCommandPalette(query: $query, items: items, filter: filter, status: status, onRun: { item, pin in
                                close()
                                onRun(item, pin)
                            }, onClose: close)
                            .environment(\.metalPaletteContainerHeight, geo.size.height)
                            #if os(iOS)
                            .padding(.horizontal, MetalPaletteMetrics.pad)
                            #endif
                            .transition(.metalSurface(rise: -MetalPaletteMetrics.enterRise, scale: MetalPaletteMetrics.enterScale, anchor: .top, reduceMotion: !travel))
                        }
                    }
                    .padding(.top, geo.size.height * MetalPaletteMetrics.top)
                }
                // On its way out it lets clicks through.
                .allowsHitTesting(isPresented)
                .frame(width: geo.size.width, height: geo.size.height, alignment: .top)
            }
        }
        .metalAnimation(isPresented ? .chrome : .release, value: isPresented)
    }

    private func close() { isPresented = false }
}

private struct MetalPaletteContainerHeightKey: EnvironmentKey { static let defaultValue: CGFloat? = nil }
private extension EnvironmentValues {
    var metalPaletteContainerHeight: CGFloat? {
        get { self[MetalPaletteContainerHeightKey.self] }
        set { self[MetalPaletteContainerHeightKey.self] = newValue }
    }
}

private struct MetalSnapshotKey: EnvironmentKey { static let defaultValue = false }
extension EnvironmentValues {
    /// Rendering for a still image (ImageRenderer): AppKit-backed controls draw as their static look.
    var metalSnapshot: Bool {
        get { self[MetalSnapshotKey.self] }
        set { self[MetalSnapshotKey.self] = newValue }
    }
}
