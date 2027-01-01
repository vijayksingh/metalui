import SwiftUI

// Rows of a person's things, read across and compared down.
//
//   rest      engraved column labels over rows parted by hairlines
//   hover     a row sinks a touch, as the switcher's track does
//   sort      a sortable label is a button. Its arrow turns on the settle spring, and every row that moved comes in
//             from the side it was on: a short way on the settle spring, readable in 140 ms
//   select    a checkbox leads each row. The one in the head is mixed when some are chosen. Chosen rows carry a green tint
//   empty     one quiet line says there is nothing
// Reduce Motion: rows are in their places at once, and so is the arrow.
//
// The columns are measured from their words, over all the rows, by one layout. So nothing is drawn at a wrong width first.

/// Which side of its column a cell keeps to. Numbers go to the end, where their digits line up.
public enum MetalTableAlignment: Sendable { case start, end }

/// The column the rows are in the order of, and which way it runs.
public struct MetalTableSort: Equatable, Sendable {
    public enum Direction: Sendable { case ascending, descending }
    /// The column's id, which is its header unless it was given another.
    public var column: String
    public var direction: Direction

    public init(_ column: String, _ direction: Direction = .ascending) {
        self.column = column
        self.direction = direction
    }
}

/// One column: its engraved label, what each row shows in it, and what it sorts by.
public struct MetalTableColumn<Row> {
    let id: String
    let header: String
    let align: MetalTableAlignment
    let width: CGFloat?
    let sortBy: ((Row) -> (any Comparable)?)?
    let words: ((Row) -> String)?
    let cell: ((Row) -> AnyView)?

    /// A column of words or numbers.
    /// - Parameters:
    ///   - id: what a `MetalTableSort` calls it. The header by default.
    ///   - width: points, with the padding at its sides. Without it the column is as wide as its words need, and shares what is left.
    ///   - sortBy: makes the label a button that sorts by this value. Rows that have none go last.
    public init(_ header: String, id: String? = nil, align: MetalTableAlignment = .start, width: CGFloat? = nil,
                sortBy: ((Row) -> (any Comparable)?)? = nil, value: @escaping (Row) -> String) {
        self.id = id ?? header
        self.header = header
        self.align = align
        self.width = width.metalSize.map { min($0, MetalTableMetrics.widest) }
        self.sortBy = sortBy
        self.words = value
        self.cell = nil
    }

    /// A column of anything else: a badge, a swatch, a button.
    public init<Cell: View>(_ header: String, id: String? = nil, align: MetalTableAlignment = .start, width: CGFloat? = nil,
                            sortBy: ((Row) -> (any Comparable)?)? = nil, @ViewBuilder cell: @escaping (Row) -> Cell) {
        self.id = id ?? header
        self.header = header
        self.align = align
        self.width = width.metalSize.map { min($0, MetalTableMetrics.widest) }
        self.sortBy = sortBy
        self.words = nil
        self.cell = { row in AnyView(cell(row)) }
    }
}

/// Rows of things, sortable and selectable.
///
///     MetalTable("Trips", columns: [
///         MetalTableColumn("Place", sortBy: { $0.place }, value: { $0.place }),
///         MetalTableColumn("Days", align: .end, sortBy: { $0.days }, value: { "\($0.days)" }),
///     ], rows: trips, selection: $chosen)
///
/// `MetalTable(rows) { row in … }` draws the rows alone, for a list whose cells the host lays out.
public struct MetalTable<Row: Identifiable, Cells: View>: View {
    private enum Form {
        case lines([Row], (Row) -> Cells)
        case columns(MetalTableColumns<Row>)
    }
    private let form: Form

    public init(_ rows: [Row], @ViewBuilder cells: @escaping (Row) -> Cells) {
        form = .lines(rows, cells)
    }

    public var body: some View {
        switch form {
        case .lines(let rows, let cells):
            VStack(alignment: .leading, spacing: .zero) {
                ForEach(rows.metalApart { $0.id }) { entry in
                    MetalTableLine(cells: cells(entry.element))
                }
            }
        case .columns(let table):
            table
        }
    }
}

extension MetalTable where Cells == EmptyView {
    /// - Parameters:
    ///   - caption: names the table. It stands above it, or is only read aloud (`captionHidden`).
    ///   - sort: the order, when the host keeps it. Without it the table keeps its own, from `defaultSort`.
    ///   - selection: the ids of the chosen rows. It turns the checkboxes on.
    ///   - rowLabel: what a row's checkbox is called ("Select Lisbon"). The first column's words by default.
    ///   - empty: what to say when there are no rows.
    public init(_ caption: String, captionHidden: Bool = false, columns: [MetalTableColumn<Row>], rows: [Row],
                sort: Binding<MetalTableSort?>? = nil, defaultSort: MetalTableSort? = nil,
                selection: Binding<Set<Row.ID>>? = nil, rowLabel: ((Row) -> String)? = nil,
                empty: String = "Nothing here yet.") {
        form = .columns(MetalTableColumns(caption: caption, captionHidden: captionHidden, columns: columns, rows: rows, sort: sort,
                                          defaultSort: defaultSort, selection: selection, rowLabel: rowLabel, empty: empty))
    }
}

private enum MetalTableMetrics {
    /// How much of a row shows in the first frame of its move, and of the arrow under the pointer. The web's own values.
    static let partly = 0.3, hinted = 0.5
    /// More than any screen is wide: a width past it is a mistake, and nothing that size can be drawn.
    static let widest: CGFloat = 4_000
    /// The drawn arrow points up and to the right. This stands it up.
    static let upright = -45.0
    /// The ui role with figures of one width, for a column of numbers.
    static let figures = MetalTypeRole(
        name: "table.figures", family: MetalType.ui.family, size: MetalType.ui.size, line: MetalType.ui.line, weight: MetalType.ui.weight,
        tracking: MetalType.ui.tracking, stretch: MetalType.ui.stretch, uppercase: false, tabular: true, maxSize: nil)
}

// MARK: The order

/// Comparing the values two rows sort by.
private enum MetalTableOrder {
    /// The value, or nil when there is nothing to sort by: no value, no words, a number or a date that isn't one.
    static func real(_ value: (any Comparable)?) -> (any Comparable)? {
        guard let value else { return nil }
        if let words = value as? String { return words.metalWords == nil ? nil : value }
        return isItself(value) ? value : nil
    }

    /// Only a number that isn't one differs from itself.
    private static func isItself<Value: Comparable>(_ value: Value) -> Bool {
        let same = value
        return value == same
    }

    /// Whether `a` comes first, or nil when neither does.
    static func first<Value: Comparable>(_ a: Value, _ b: any Comparable) -> Bool? {
        guard let b = b as? Value else { return nil }
        if let a = a as? String, let b = b as? String {
            let order = a.localizedCompare(b)
            return order == .orderedSame ? nil : order == .orderedAscending
        }
        return a == b ? nil : a < b
    }
}

private struct MetalTableRank<Entry> {
    let entry: Entry
    let at: Int
    let value: (any Comparable)?

    /// Rows with nothing to sort by go last, whichever way the column runs. Rows that are equal keep the host's order.
    func comes(before other: MetalTableRank<Entry>, _ direction: MetalTableSort.Direction) -> Bool {
        guard let mine = value else { return other.value == nil && at < other.at }
        guard let theirs = other.value else { return true }
        guard let first = MetalTableOrder.first(mine, theirs) else { return at < other.at }
        return direction == .ascending ? first : !first
    }
}

// MARK: The table

private struct MetalTableColumns<Row: Identifiable>: View {
    let caption: String
    let captionHidden: Bool
    let columns: [MetalTableColumn<Row>]
    let rows: [Row]
    let sort: Binding<MetalTableSort?>?
    let selection: Binding<Set<Row.ID>>?
    let rowLabel: ((Row) -> String)?
    let empty: String
    @State private var own: MetalTableSort?
    @Environment(\.metalColorway) private var colorway

    typealias Column = MetalKeyed<MetalTableColumn<Row>>
    typealias Entry = MetalApart<Row.ID, Row>

    init(caption: String, captionHidden: Bool, columns: [MetalTableColumn<Row>], rows: [Row], sort: Binding<MetalTableSort?>?,
         defaultSort: MetalTableSort?, selection: Binding<Set<Row.ID>>?, rowLabel: ((Row) -> String)?, empty: String) {
        self.caption = caption
        self.captionHidden = captionHidden
        self.columns = columns
        self.rows = rows
        self.sort = sort
        self.selection = selection
        self.rowLabel = rowLabel
        self.empty = empty
        _own = State(initialValue: defaultSort)
    }

    private var current: MetalTableSort? {
        if let sort { return sort.wrappedValue }
        return own
    }

    private func turn(_ column: String) {
        let now = current
        let back = now?.column == column && now?.direction == .ascending
        let next = MetalTableSort(column, back ? .descending : .ascending)
        if let sort { sort.wrappedValue = next } else { own = next }
    }

    private func ordered(_ columns: [Column]) -> [Entry] {
        let entries: [Entry] = rows.metalApart { $0.id }
        guard let sort = current, let by = columns.first(where: { $0.id == sort.column })?.element.sortBy else { return entries }
        var ranks: [MetalTableRank<Entry>] = []
        for (at, entry) in entries.enumerated() {
            ranks.append(MetalTableRank(entry: entry, at: at, value: MetalTableOrder.real(by(entry.element))))
        }
        ranks.sort { $0.comes(before: $1, sort.direction) }
        return ranks.map { $0.entry }
    }

    var body: some View {
        let recipe = MetalRecipes.table
        VStack(alignment: .leading, spacing: .zero) {
            if !captionHidden, let words = caption.metalWords {
                Text(words)
                    .metalType(MetalType.title)
                    .foregroundStyle(colorway.tokens.ink.color)
                    .fixedSize(horizontal: false, vertical: true)
                    .padding(.bottom, recipe.points("caption.gap"))
                    .accessibilityAddTraits(.isHeader)
            }
            grid
            if rows.isEmpty { nothing }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(caption)
    }

    private var grid: some View {
        let recipe = MetalRecipes.table
        // Two columns with one id are two columns: each sorts by itself.
        let columns: [Column] = self.columns.metalKeyed(by: \.id)
        let entries = ordered(columns)
        var asked: [CGFloat?] = columns.map { $0.element.width }
        var chooseAll: ((Bool) -> Void)?
        if selection != nil {
            // The checkboxes' column is as wide as a row is tall.
            asked.insert(CGFloat(recipe.points("row.height")), at: 0)
            chooseAll = { on in choose(all: on) }
        }
        let layout = MetalTableLayout(
            asked: asked,
            head: recipe.points("head.height"),
            row: recipe.points("row.height"),
            least: CGFloat(recipe.points("row.pad-x")) * 2 + metalFewestLetters,
            most: MetalLayout.columnMin)
        return layout {
            MetalTableHead(columns: columns, sort: current, all: all, some: some, chooseAll: chooseAll, turn: turn)
            ForEach(Array(entries.enumerated()), id: \.element.id) { place, entry in
                line(entry.element, at: place, columns)
            }
        }
        // A host that sorts inside an animation would send every row the whole way. They cross in one place and nothing can be read.
        .transaction(value: entries.map { $0.id }) { $0.animation = nil }
        .metalScrollsWhenTight(in: Rectangle(), words: true)
    }

    private func line(_ row: Row, at place: Int, _ columns: [Column]) -> some View {
        let id = row.id
        let chosen = selection?.wrappedValue.contains(id) ?? false
        var choose: ((Bool) -> Void)?
        if let selection {
            choose = { on in
                if on { selection.wrappedValue.insert(id) } else { selection.wrappedValue.remove(id) }
            }
        }
        return MetalTableRow(row: row, place: place, columns: columns, chosen: chosen, name: "Select \(name(row))", choose: choose)
    }

    private func name(_ row: Row) -> String {
        if let rowLabel { return rowLabel(row) }
        return columns.first?.words?(row).metalWords ?? "\(row.id)"
    }

    private var nothing: some View {
        let recipe = MetalRecipes.table
        return Text(empty)
            .metalType(MetalType.body)
            .foregroundStyle(colorway.tokens.ink3.color)
            .multilineTextAlignment(.center)
            .padding(.horizontal, recipe.points("row.pad-x"))
            .frame(maxWidth: .infinity, minHeight: recipe.points("row.height"))
    }

    // MARK: Choosing

    private var all: Bool {
        guard let chosen = selection?.wrappedValue, !rows.isEmpty else { return false }
        return rows.allSatisfy { chosen.contains($0.id) }
    }

    private var some: Bool {
        guard let chosen = selection?.wrappedValue, !all else { return false }
        return rows.contains { chosen.contains($0.id) }
    }

    private func choose(all on: Bool) {
        selection?.wrappedValue = on ? Set(rows.map { $0.id }) : []
    }
}

// MARK: The head

/// The labels. Each piece is handed to the layout by itself: the plate behind them, then a cell for every column.
private struct MetalTableHead<Row>: View {
    let columns: [MetalKeyed<MetalTableColumn<Row>>]
    let sort: MetalTableSort?
    let all: Bool
    let some: Bool
    let chooseAll: ((Bool) -> Void)?
    let turn: (String) -> Void

    var body: some View {
        Color.clear
            .overlay(alignment: .bottom) { MetalTableHairline() }
            .allowsHitTesting(false)
            .accessibilityHidden(true)
            .layoutValue(key: MetalTableSlot.self, value: MetalTableSlot.head)
        if let chooseAll {
            MetalTableCheck(name: "Select all", on: all, mixed: some, change: chooseAll)
                .layoutValue(key: MetalTableSlot.self, value: 0)
        }
        ForEach(Array(columns.enumerated()), id: \.element.id) { index, column in
            heading(column)
                .layoutValue(key: MetalTableSlot.self, value: chooseAll == nil ? index : index + 1)
        }
    }

    private func heading(_ column: MetalKeyed<MetalTableColumn<Row>>) -> some View {
        MetalTableHeading(header: column.element.header, end: column.element.align == .end, sorts: column.element.sortBy != nil,
                          direction: sort?.column == column.id ? sort?.direction : nil, turn: { turn(column.id) })
    }
}

private struct MetalTableHeading: View {
    let header: String
    let end: Bool
    let sorts: Bool
    /// Which way the rows run, when they are in this column's order.
    let direction: MetalTableSort.Direction?
    let turn: () -> Void
    @State private var hovering = false
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        label
            .padding(.horizontal, MetalRecipes.table.points("row.pad-x"))
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: end ? .trailing : .leading)
    }

    @ViewBuilder private var label: some View {
        if sorts { button } else { MetalLabel(header).accessibilityAddTraits(.isHeader) }
    }

    private var button: some View {
        // The label is twelve tall. It takes a press as tall as anything else does.
        let line = CGFloat(MetalRecipes.label.lineHeight("engraved.font"))
        let reach = max(CGFloat.zero, (CGFloat(MetalTarget.min) - line) / 2)
        return Button(action: turn) {
            HStack(spacing: MetalRecipes.table.points("sort.gap")) {
                MetalLabel(header)
                arrow
            }
            .contentShape(Rectangle().inset(by: -reach))
        }
        .buttonStyle(.plain)
        .metalPressStop(ring: MetalShared.zero, press: turn)
        .onHover { hovering = $0 }
        .accessibilityLabel(header)
        .accessibilityValue(said)
        .accessibilityAddTraits(.isHeader)
    }

    private var arrow: some View {
        let seen = hovering ? MetalTableMetrics.hinted : direction == nil ? Double.zero : Double.one
        let ink = MetalRecipes.label.color("engraved.color", colorway: MetalRecipeColorway(colorway)) ?? colorway.tokens.engrave
        return MetalMorphIcon(.arrow, size: MetalRecipes.table.points("sort.glyph"), turn: direction == .descending ? .up : .down)
            .rotationEffect(.degrees(MetalTableMetrics.upright))
            // Up is up in every language: only an arrow that points along the line turns round.
            .metalFromLeft()
            .foregroundStyle(ink.color)
            .opacity(seen)
            .metalAnimation(.settle, value: seen)
    }

    private var said: String {
        switch direction {
        case .ascending?: return "Sorted ascending"
        case .descending?: return "Sorted descending"
        case nil: return "Not sorted"
        }
    }
}

// MARK: A row

/// One row, handed to the layout in pieces as the head is.
private struct MetalTableRow<Row>: View {
    let row: Row
    /// How many rows are above it.
    let place: Int
    let columns: [MetalKeyed<MetalTableColumn<Row>>]
    let chosen: Bool
    let name: String
    let choose: ((Bool) -> Void)?
    /// The piece the pointer is over. Leaving one for the next is told in either order, so each clears only itself.
    @State private var over: Int?
    @State private var move = MetalTableMove()
    @MetalMotionPreference private var reduceMotion

    var body: some View {
        MetalTablePlate(hovering: over != nil, chosen: chosen)
            .onChange(of: place) { was, now in
                guard !reduceMotion else { return }
                move = MetalTableMove(turn: move.turn + 1, side: was > now ? 1 : -1)
            }
            .modifier(MetalTablePiece(slot: MetalTableSlot.row, over: $over, move: move))
        if let choose {
            MetalTableCheck(name: name, on: chosen, mixed: false, change: choose)
                .modifier(MetalTablePiece(slot: 0, over: $over, move: move))
        }
        ForEach(Array(columns.enumerated()), id: \.element.id) { index, column in
            MetalTableValue(row: row, column: column.element, chosen: chosen)
                .modifier(MetalTablePiece(slot: choose == nil ? index : index + 1, over: $over, move: move))
        }
    }
}

/// What every piece of a row does: it says where it goes, tells the row about the pointer, and moves with the row.
private struct MetalTablePiece: ViewModifier {
    let slot: Int
    @Binding var over: Int?
    let move: MetalTableMove

    func body(content: Content) -> some View {
        content
            .contentShape(Rectangle())
            .onHover { inside in
                if inside { over = slot } else if over == slot { over = nil }
            }
            .modifier(MetalTableArrival(move: move))
            .layoutValue(key: MetalTableSlot.self, value: slot)
    }
}

private struct MetalTableMove: Equatable {
    /// How many times it has moved.
    var turn = 0
    /// Where it was: 1 is below where it is now, -1 above.
    var side: CGFloat = 0
}

private struct MetalTableDrift {
    var y = CGFloat.zero
    var seen = Double.one
}

private struct MetalTableArrival: ViewModifier {
    let move: MetalTableMove

    func body(content: Content) -> some View {
        let spring = MetalSprings.settle
        let from = move.side * CGFloat(MetalMotionTokens.content)
        content.keyframeAnimator(initialValue: MetalTableDrift(), trigger: move.turn) { view, now in
            view.offset(y: now.y).opacity(now.seen)
        } keyframes: { _ in
            KeyframeTrack(\MetalTableDrift.y) {
                MoveKeyframe(from)
                SpringKeyframe(CGFloat.zero, duration: spring.duration,
                               spring: Spring(mass: .one, stiffness: spring.stiffness, damping: spring.damping))
            }
            KeyframeTrack(\MetalTableDrift.seen) {
                MoveKeyframe(MetalTableMetrics.partly)
                LinearKeyframe(Double.one, duration: MetalMotionTokens.appear, timingCurve: .easeOut)
            }
        }
    }
}

/// Behind a row: the sunk look under the pointer, or the tint of a chosen one, and the hairline at its foot.
private struct MetalTablePlate: View {
    let hovering: Bool
    let chosen: Bool
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let sunk = hovering && !chosen
        let fade = Animation.easeInOut(duration: MetalRecipes.row.durationSeconds("self.fade"))
        let tint = MetalRecipes.table.color("select.tint", colorway: MetalRecipeColorway(colorway))
        ZStack {
            Color.clear
            if sunk {
                Color.clear
                    .metalObjectRecipe(MetalRecipes.switcher, part: "self", in: Rectangle())
                    .transition(.opacity)
            }
            if chosen, let tint {
                Rectangle().fill(tint.color).transition(.opacity)
            }
        }
        .animation(fade, value: sunk)
        .animation(fade, value: chosen)
        .overlay(alignment: .bottom) { MetalTableHairline() }
        .accessibilityHidden(true)
    }
}

private struct MetalTableHairline: View {
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        Rectangle()
            .fill(colorway.tokens.rule.color)
            .frame(height: MetalRecipes.rule.points("self.thickness"))
            .allowsHitTesting(false)
    }
}

private struct MetalTableValue<Row>: View {
    let row: Row
    let column: MetalTableColumn<Row>
    let chosen: Bool
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let end = column.align == .end
        // A stack, so the layout gets one piece whatever the host puts in the cell.
        VStack(alignment: end ? .trailing : .leading, spacing: .zero) {
            if let words = column.words?(row) {
                Text(words)
                    .accessibilityLabel(column.header)
                    .accessibilityValue(words)
                    .accessibilityAddTraits(chosen ? .isSelected : [])
            } else if let cell = column.cell {
                cell(row)
            }
        }
        .metalType(end ? MetalTableMetrics.figures : MetalType.ui)
        .foregroundStyle(colorway.tokens.ink.color)
        .multilineTextAlignment(end ? .trailing : .leading)
        .padding(.horizontal, MetalRecipes.table.points("row.pad-x"))
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: end ? .trailing : .leading)
    }
}

private struct MetalTableCheck: View {
    let name: String
    let on: Bool
    let mixed: Bool
    let change: (Bool) -> Void

    var body: some View {
        MetalDimple(isOn: Binding(get: { on }, set: { change($0) }), mixed: mixed, size: .row, label: name)
            // The dimple says "done" and "open", which are a task's words.
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(name)
            .accessibilityValue(on ? "Selected" : mixed ? "Some selected" : "Not selected")
            .accessibilityAddTraits([.isButton, .isToggle])
            .accessibilityAction { change(!on) }
            .padding(.horizontal, MetalRecipes.table.points("row.pad-x"))
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}

/// A row whose cells the host lays out itself.
private struct MetalTableLine<Cells: View>: View {
    let cells: Cells
    @State private var hovering = false
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let recipe = MetalRecipes.table
        HStack(spacing: recipe.points("row.pad-x")) { cells }
            .metalType(MetalType.ui)
            .foregroundStyle(colorway.tokens.ink.color)
            .padding(.horizontal, recipe.points("row.pad-x"))
            .frame(maxWidth: .infinity, minHeight: recipe.points("row.height"), alignment: .leading)
            .background { MetalTablePlate(hovering: hovering, chosen: false) }
            .contentShape(Rectangle())
            .onHover { hovering = $0 }
            .accessibilityElement(children: .contain)
    }
}

// MARK: The layout

/// Where a piece goes: the plate behind a row, the plate behind the head, or a column counted from 0.
private struct MetalTableSlot: LayoutValueKey {
    static let row = -1
    static let head = -2
    static let defaultValue = -1
}

/// Columns as wide as their widest words, as a browser lays out a table.
///
/// With room to spare each column gets a share of it by its own width. With too little they give way together, down to a
/// few letters, and past that the table is wider than its place and scrolls.
private struct MetalTableLayout: Layout {
    /// The width each column asks for, or nil for its words' own.
    let asked: [CGFloat?]
    /// The least height of the head, and of a row.
    let head: CGFloat
    let row: CGFloat
    /// The narrowest a column gets before the table scrolls, and the widest when nobody says how much room there is.
    let least: CGFloat
    let most: CGFloat

    /// How wide each column's words are.
    typealias Cache = [CGFloat]

    private struct Line {
        let plate: LayoutSubview
        let least: CGFloat
        var columns: [Int] = []
        var cells: [LayoutSubview] = []
    }

    func makeCache(subviews: Subviews) -> Cache {
        var widest = [CGFloat](repeating: .zero, count: asked.count)
        for view in subviews {
            let column = view[MetalTableSlot.self]
            guard widest.indices.contains(column) else { continue }
            widest[column] = max(widest[column], view.sizeThatFits(.unspecified).width)
        }
        return widest
    }

    private func lines(_ subviews: Subviews) -> [Line] {
        var lines: [Line] = []
        for view in subviews {
            let column = view[MetalTableSlot.self]
            if column < 0 {
                lines.append(Line(plate: view, least: column == MetalTableSlot.head ? head : row))
            } else if asked.indices.contains(column), !lines.isEmpty {
                lines[lines.count - 1].columns.append(column)
                lines[lines.count - 1].cells.append(view)
            }
        }
        return lines
    }

    private func widths(_ offered: CGFloat?, _ widest: Cache) -> [CGFloat] {
        var widths: [CGFloat] = []
        var fixed = CGFloat.zero, whole = CGFloat.zero, tight = CGFloat.zero
        for (column, width) in asked.enumerated() {
            let own = width ?? (widest.indices.contains(column) ? widest[column] : .zero)
            widths.append(own)
            if width == nil { whole += own; tight += min(own, least) } else { fixed += own }
        }
        guard let offered, offered.isFinite else {
            for column in asked.indices where asked[column] == nil { widths[column] = min(widths[column], most) }
            return widths
        }
        let room = max(CGFloat.zero, offered - fixed)
        for column in asked.indices where asked[column] == nil {
            let own = widths[column], small = min(own, least)
            if whole <= room { widths[column] = whole > .zero ? own * room / whole : .zero }
            else if room <= tight { widths[column] = small }
            else { widths[column] = small + (own - small) * (room - tight) / (whole - tight) }
        }
        return widths
    }

    private func height(_ line: Line, _ widths: [CGFloat]) -> CGFloat {
        var tallest = line.least
        for (column, cell) in zip(line.columns, line.cells) {
            tallest = max(tallest, cell.sizeThatFits(ProposedViewSize(width: widths[column], height: nil)).height)
        }
        return tallest
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout Cache) -> CGSize {
        let widths = self.widths(proposal.width, cache)
        let total = widths.reduce(CGFloat.zero, +)
        let heights = lines(subviews).map { height($0, widths) }
        let offered = proposal.width.flatMap { $0.isFinite ? $0 : nil } ?? total
        return CGSize(width: max(offered, total), height: heights.reduce(CGFloat.zero, +))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout Cache) {
        let widths = self.widths(bounds.width, cache)
        var y = bounds.minY
        for line in lines(subviews) {
            let tall = height(line, widths)
            line.plate.place(at: CGPoint(x: bounds.minX, y: y), proposal: ProposedViewSize(width: bounds.width, height: tall))
            for (column, cell) in zip(line.columns, line.cells) {
                let x = bounds.minX + widths[..<column].reduce(CGFloat.zero, +)
                cell.place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(width: widths[column], height: tall))
            }
            y += tall
        }
    }
}
