// Everything in the library that a finger turns, drags, swipes or types in, on a few pages. Each part says under itself
// where it ended. See build.sh.
import SwiftUI

@main struct Touch: App {
    var body: some Scene { WindowGroup { Pages() } }
}

private struct Hold<V, C: View>: View {
    @State private var value: V
    private let content: (Binding<V>) -> C
    init(_ value: V, @ViewBuilder _ content: @escaping (Binding<V>) -> C) { _value = State(initialValue: value); self.content = content }
    var body: some View { content($value) }
}

private struct Part<C: View>: View {
    let name: String
    @ViewBuilder let content: () -> C
    @Environment(\.metalColorway) private var colorway
    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(name).font(.footnote).foregroundStyle(colorway.tokens.ink3.color)
            content()
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct Pages: View {
    @State private var page = 0
    @State private var dark = false
    @State private var sheet = false
    private let names = ["Turn", "Drag", "Type", "Choose", "Open", "Places"]

    var body: some View {
        VStack(spacing: 0) {
            HStack {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack { ForEach(names.indices, id: \.self) { at in Button(names[at]) { page = at }.padding(8).fontWeight(at == page ? .bold : .regular) } }
                }
                Button(dark ? "Light" : "Dark") { dark.toggle() }.padding(8)
            }
            ScrollView {
                VStack(alignment: .leading, spacing: 28) {
                    switch page {
                    case 0: turn
                    case 1: drag
                    case 2: type
                    case 3: choose
                    case 4: Openers(sheet: $sheet)
                    default: Places()
                    }
                }
                .padding(20).padding(.bottom, 200)
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .background(Color(white: dark ? 0.1 : 0.95).ignoresSafeArea())
        // On the root, so it covers the screen.
        .metalSheet("A sheet", isPresented: $sheet, edge: .bottom) { Text("Drag me away") }
        .metalColorway(dark ? .graphite : .bone)
    }

    @ViewBuilder private var turn: some View {
        Part(name: "Dial") { Hold(40.0) { v in VStack { MetalDial(value: v, in: 0...100, step: 1, label: "Level"); Text("at \(Int(v.wrappedValue))") } } }
        Part(name: "Slider") { Hold(40.0) { v in VStack(alignment: .leading) { MetalSlider(value: v, in: 0...100, step: 1, largeStep: 10, showsValue: true, label: "Level", valueText: { "\(Int($0))" }); Text("at \(Int(v.wrappedValue))") } } }
        Part(name: "A week of time") { Hold(Optional(Date().addingTimeInterval(-2 * 86_400))) { v in MetalTimeScrubber(range: Date().addingTimeInterval(-6 * 86_400)...Date(), selection: v) } }
    }

    @ViewBuilder private var drag: some View {
        Part(name: "A number in a sentence") { Hold(MetalNumericCueValue(value: 12, unit: "kg")) { v in VStack(alignment: .leading) { MetalNumericCue("Weight", value: v, units: [MetalNumericCueUnit(id: "kg", label: "kg", factor: 1, format: { "\($0) kg" }, source: { "\($0)kg" })], in: 0...100, footprint: ["100 kg"]); Text("is \(v.wrappedValue.value)") } } }
        Part(name: "Number field") { Hold(12) { v in MetalNumberField("Copies", value: v, in: 0...40) } }
        Part(name: "Split pane") { MetalSplitPane { Text("Left").frame(maxWidth: .infinity, maxHeight: .infinity) } second: { Text("Right").frame(maxWidth: .infinity, maxHeight: .infinity) }.frame(height: 160) }
        Part(name: "Scroll area") { MetalScrollArea { VStack(alignment: .leading) { ForEach(0..<30, id: \.self) { Text("Line \($0)") } } }.frame(height: 120) }
    }

    @ViewBuilder private var type: some View {
        Part(name: "Field") { Hold("") { t in MetalField("Name", text: t, prompt: "Trip to Lisbon", icon: .pen) } }
        Part(name: "Code") { Hold("") { t in MetalPasscodeField("Code", text: t) } }
        Part(name: "Tags") { Hold(["tide"]) { v in MetalTagField("Tags", tags: v, suggestions: ["berry", "harbour", "crane"]) } }
        Part(name: "Several lines") { Hold("The plan for the harbour") { t in MetalTextarea("Notes", text: t, limit: 200) } }
        Part(name: "Find one") { Hold(Optional<String>.none) { v in MetalCombobox("Find a place", items: ["Harbour", "Crane", "Tide", "Berry", "Anchor"], selection: v) } }
    }

    @ViewBuilder private var choose: some View {
        Part(name: "Switcher") { Hold(0) { v in MetalSwitcher("Zoom", selection: v, options: [(value: 0, title: "Day"), (value: 1, title: "Week"), (value: 2, title: "Month")]) } }
        Part(name: "Radio") { Hold(1) { v in MetalRadioGroup(selection: v, options: [MetalRadioOption(0, "Ten"), MetalRadioOption(1, "Eleven"), MetalRadioOption(2, "Twelve", disabled: true)]) } }
        Part(name: "Checkboxes") { Hold(Set(["tide"])) { v in MetalCheckboxGroup(options: [(value: "tide", label: "Tide"), (value: "crane", label: "Crane"), (value: "berry", label: "Berry")], selection: v, all: "All of them") } }
        Part(name: "Calendar") { Hold(Date()) { v in MetalCalendar("Day", selection: v) } }
        Part(name: "Tree") { Hold(Set(["a"])) { o in Hold(Set<String>()) { v in MetalTree("Files", items: [MetalTreeNode("a", "Plans", children: [MetalTreeNode("b", "Harbour"), MetalTreeNode("c", "Crane")]), MetalTreeNode("d", "Outside")], selection: v, expanded: o) } } }
        Part(name: "Pages") { Hold(3) { v in MetalPagination(page: v, count: 20) } }
    }
}

private struct Openers: View {
    @Binding var sheet: Bool
    @State private var popover = false
    @State private var open = false
    @State private var choice: Int? = 1
    var body: some View {
        Part(name: "Popover") {
            MetalPopover("Share the plan", description: "Anyone with the link can read it.", isPresented: $popover) { MetalButton("Share") { popover.toggle() } } content: { MetalButton("Copy the link", size: .compact) { popover = false } }
        }
        Part(name: "Select") { MetalSelect("Priority", selection: $choice, options: [MetalSelectOption(1, label: "High"), MetalSelectOption(2, label: "Low")]) }
        Part(name: "Accordion") { MetalAccordion("What is in the plan", expanded: $open) { Text("The harbour wall, the crane and the tide table.") } }
        Part(name: "Icon button with a name") { MetalIconButton("Close", icon: .close) {}.metalTooltip("Close", shortcut: "⌘W") }
        Part(name: "Sheet") { MetalButton("Open the sheet") { sheet = true } }
    }
}

private struct Places: View {
    var body: some View {
        Part(name: "Path") { MetalBreadcrumbs(path: ["Plans", "Harbour", "Wall", "North end", "Stones"]) { _ in } }
        Part(name: "Card") { MetalCard("Harbour plan", description: "Due on Friday") { MetalButton("Open", size: .compact) {} } }
        Part(name: "Person") { HStack { MetalAvatar(name: "Ada Lovelace"); MetalAvatar(name: "Zoë") } }
        Part(name: "Waiting") { VStack(alignment: .leading) { MetalSkeleton(width: 200); MetalSkeleton(width: 140) } }
    }
}
