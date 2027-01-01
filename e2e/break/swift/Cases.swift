// The hard values, one component to a line, so a line that stops compiling can be left out by itself.
import AppKit
import MetalUI
import SwiftUI

private let word = String(repeating: "Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbau", count: 4)
private let sentence = "The harbour plan needs a second reading before Friday, because the tide table and the crane schedule still disagree about the morning."
/// Some lines, or none at all.
private struct Lines: View {
    let count: Int
    var body: some View { if count > 0 { VStack(alignment: .leading) { ForEach(1...count, id: \.self) { Text("Line \($0)") } } } }
}
/// Rows with their own names and one id.
private struct Alike: Identifiable { let id = 1; let name: String }
private let texts: [(String, String)] = [("long word", word), ("sentence", sentence), ("no words", ""), ("right to left", "مخطط الميناء يحتاج إلى قراءة ثانية قبل يوم الجمعة لأن جدول المد لا يتفق"), ("emoji and lines", "👩‍👩‍👧‍👦🏳️‍🌈 Zoë\nsecond line\t<b>bold</b>")]
private let numbers: [(String, Double)] = [("not a number", .nan), ("infinite", .infinity), ("minus infinite", -.infinity), ("huge", 1e300), ("minus huge", -1e300), ("past the end", 140), ("tiny", 1e-300)]
private let counts: [(String, Int)] = [("none", 0), ("minus one", -1), ("a million", 1_000_000), ("largest", .max), ("smallest", .min)]
private let dates: [(String, Date)] = [("distant past", .distantPast), ("distant future", .distantFuture), ("not a date", Date(timeIntervalSince1970: .nan)), ("infinite date", Date(timeIntervalSince1970: .infinity)), ("before the calendar", Date(timeIntervalSince1970: -1e14)), ("today", Date(timeIntervalSince1970: 1_798_700_000))]
private let days = ["2026-02-30", "not a day", "", "0000-00-00", "99999-01-01", "2026-12-31"]
private let now = Date(timeIntervalSince1970: 1_798_700_000)

extension Break {
    static func everything() { words(); lists(); amounts(); moments(); shapes(); blocks(); ordinary(); rowsAlike(); tallAndStacked(); parts() }

    static func words() {
        for (what, s) in texts { add("Accordion", what) { Hold(true) { open in MetalAccordion(s, expanded: open) { Text(s) } } } }
        for (what, s) in texts { add("Attachment", what) { MetalAttachment(name: s, size: 1200, retry: {}, remove: {}) } }
        for (what, s) in texts { add("Attachment error", what) { MetalAttachment(name: s, uploadState: .error, error: s, retry: {}, remove: {}) } }
        for (what, s) in texts { add("Avatar", what) { MetalAvatar(name: s) } }
        for (what, s) in texts { add("Block silhouette", what) { MetalBlockSilhouette(.file, label: s) } }
        for (what, s) in texts { add("Breadcrumbs", what) { MetalBreadcrumbs(path: [s, "Plans", s]) { _ in } } }
        for (what, s) in texts { add("Button", what) { MetalButton(s) {} } }
        for (what, s) in texts { add("Button with icon", what) { MetalButton(s, icon: .document) {} } }
        for (what, s) in texts { add("Button waiting", what) { MetalButton("Save", state: .waiting, waitingLabel: s) {} } }
        for (what, s) in texts { add("Button to hold", what) { MetalButton(s, hold: true) {} } }
        for (what, s) in texts { add("Button group", what) { MetalButtonGroup(s) { MetalButton(s) {}; MetalButtonGroupReadout(s, label: s); MetalButton("Next") {} } } }
        for (what, s) in texts { add("Split button", what) { MetalSplitButton(s, heading: s, menu: [MetalMenuItem(s) {}]) { MetalButton(s) {} } } }
        for (what, s) in texts { add("Card", what) { MetalCard(s, description: s) { Text(s) } } }
        for (what, s) in texts { add("Chip", what) { MetalChip(.suggestion) { MetalChipText { Text(s) } } } }
        for (what, s) in texts { add("Cue tag", what) { MetalCueTag(s) } }
        for (what, s) in texts { add("Cue inferred", what) { MetalCueInferred(s, onConfirm: {}) } }
        for (what, s) in texts { add("Cue link", what) { MetalCueURLPill(host: s) {} } }
        for (what, s) in texts { add("Cue text", what) { MetalCueText(s, kind: .date) } }
        for (what, s) in texts { add("Dimple", what) { Hold(true) { on in MetalDimple(isOn: on, label: s) } } }
        for (what, s) in texts { add("Drop zone", what, use: false) { MetalDropZone(s, description: s) { _ in } } }
        for (what, s) in texts { add("Empty state", what) { MetalEmptyState(s, description: s, icon: .document) { MetalButton(s) {} } } }
        for (what, s) in texts { add("Form field", what) { MetalFormField(s, description: s, error: s) { Text("control") } } }
        for (what, s) in texts { add("Hover engraving", what) { MetalHoverEngraving(kind: s, details: [s], tags: [s, s]) } }
        for (what, s) in texts { add("Icon button", what) { MetalIconButton(s, icon: .document) {} } }
        for (what, s) in texts { add("Island", what) { MetalIsland(s, detail: s, tone: .working, toneLabel: s) } }
        for (what, s) in texts { add("Keycap", what) { MetalKbd(s) } }
        for (what, s) in texts { add("Label engraved", what) { MetalLabel(s) } }
        for (what, s) in texts { add("Label title", what) { MetalLabel(s, style: .title) } }
        for (what, s) in texts { add("Label name", what) { MetalLabel(s, style: .name) } }
        for (what, s) in texts { add("Label editable", what) { Hold(s) { t in MetalEditableLabel(s, text: t, placeholder: s) } } }
        for (what, s) in texts { add("Lens bar", what) { Hold(MetalLensMode.allCases[0]) { m in MetalLensBar(query: s, count: 12, source: MetalLensSource(s), mode: m, onPin: {}) {} } } }
        for (what, s) in texts { add("Link", what) { MetalLink(s, destination: URL(string: "https://example.com")!, external: true) } }
        for (what, s) in texts { add("Link face", what) { MetalLinkFace(s, tag: s, openLabel: s, preview: MetalLinkPreview(title: s, description: s)) } }
        for (what, s) in texts { add("Code face", what) { MetalCodeFace(s, language: s).frame(height: 160) } }
        for (what, s) in texts { add("Link cue", what) { MetalLinkCue(s, footprint: [s], label: s) { _ in true } } }
        for (what, s) in texts { add("Menu panel", what) { MetalMenuPanel(heading: s, items: [MetalMenuItem(s, icon: .document, shortcut: "⌘K") {}, MetalMenuItem(s, danger: true) {}]) {} } }
        for (what, s) in texts { add("Past banner", what) { MetalPastBanner(moment: s) {} } }
        for (what, s) in texts { add("Popover", what) { Hold(false) { p in MetalPopover(s, description: s, isPresented: p) { MetalButton("Open") { p.wrappedValue = true } } content: { Text(s) } } } }
        for (what, s) in texts { add("Preview card", what) { MetalPreviewCard(s, description: s, host: s) } }
        for (what, s) in texts { add("Provenance tooltip", what) { MetalProvenanceTooltip(source: s, detail: [s, s]) } }
        for (what, s) in texts { add("Region", what) { MetalRegionView(name: s, rule: s, dropRule: s, count: 3) { MetalRegionRow(s, meta: s) } } }
        for (what, s) in texts { add("Rename editor", what) { MetalRenameEditor(s, file: true, onRename: { _ in }, onCancel: {}) } }
        for (what, s) in texts { add("Result row", what) { MetalRegionResultRow(s, meta: s, isTask: true, onFocus: {}) } }
        for (what, s) in texts { add("Search opener", what) { MetalToolbarSearch(s, shortcut: s) {} } }
        for (what, s) in texts { add("Size readout", what) { MetalSizeReadout(value: s, unit: s) } }
        for (what, s) in texts { add("Spinner", what) { MetalSpinner(label: s, showDelay: 0) } }
        for (what, s) in texts { add("Status badge", what) { MetalStatusBadge(s, led: .link, hint: s) } }
        for (what, s) in texts { add("Status badge live", what) { MetalStatusBadge(s, led: .live, hint: s) } }
        for (what, s) in texts { add("Suggestion chip", what) { MetalSuggestionChip(label: s, confidence: 0.6, onAccept: {}, onDismiss: {}) } }
        for (what, s) in texts { add("Swatch", what) { MetalSwatch(hex: s, label: s) {} } }
        for (what, s) in texts { add("Switch", what) { Hold(true) { on in MetalSwitch(s, isOn: on, showsLabel: true) } } }
        for (what, s) in texts { add("Textarea", what) { Hold(s) { t in MetalTextarea(s, text: t, limit: 20) } } }
        for (what, s) in texts { add("Toast", what) { MetalToast(MetalToastModel(s, sub: s, undo: {}), onClose: {}) } }
        for (what, s) in texts { add("Toggle", what) { Hold(true) { on in MetalToggle(s, isOn: on) } } }
        for (what, s) in texts { add("Tooltip chip", what) { Text("Under").metalTooltipChip(s, shortcut: s) } }
        for (what, s) in texts { add("Passcode field", what) { Hold(s) { t in MetalPasscodeField(s, text: t) } } }
        for (what, s) in texts { add("Settings", what) { MetalSettings { MetalSettings.Section(s) { MetalSettings.Row(s, detail: s) { MetalButton("Change") {} }; MetalSettings.Keys(s, keys: ["⌘", s]) } } } }
    }

    static func lists() {
        for (what, s) in texts { add("Tabs", what) { Hold(1) { v in MetalTabs(s, selection: v, options: (0..<12).map { MetalTab($0, title: s) }) { _ in Text(s) } } } }
        for (what, s) in texts { add("Tabs vertical", what) { Hold(1) { v in MetalTabs(s, selection: v, options: (0..<3).map { MetalTab($0, title: s) }, orientation: .vertical) { _ in Text(s) } } } }
        for (what, s) in texts { add("Switcher", what) { Hold(1) { v in MetalSwitcher(s, selection: v, options: (0..<4).map { (value: $0, title: s) }) } } }
        for (what, s) in texts { add("Radio keys", what) { Hold(1) { v in MetalRadioKeys(s, selection: v, options: (0..<3).map { .init($0, s) }) } } }
        for (what, s) in texts { add("Radio group", what) { Hold(1) { v in MetalRadioGroup(selection: v, options: (0..<3).map { MetalRadioOption($0, s) }) } } }
        for (what, s) in texts { add("Radio group in a row", what) { Hold(1) { v in MetalRadioGroup(selection: v, axis: .horizontal, options: (0..<3).map { MetalRadioOption($0, s) }) } } }
        for (what, s) in texts { add("Checkbox group", what) { Hold(Set(["a"])) { v in MetalCheckboxGroup(options: [(value: "a", label: s), (value: "a", label: s)], selection: v, all: s) } } }
        for (what, s) in texts { add("Select", what) { Hold(Optional(1)) { v in MetalSelect(s, selection: v, options: (0..<3).map { MetalSelectOption($0, label: s) }, placeholder: s) } } }
        for (what, s) in texts { add("Select, same value twice", what) { Hold(Optional(1)) { v in MetalSelect(s, selection: v, options: (0..<3).map { _ in MetalSelectOption(1, label: s) }) } } }
        for (what, s) in texts { add("Combobox", what) { Hold(Optional(s)) { v in MetalCombobox(s, items: [s, s, "Harbour"], selection: v) } } }
        for (what, s) in texts { add("Tag field", what) { Hold([s, s, "berry"]) { v in MetalTagField(s, tags: v, suggestions: [s, s, "berry"], prompt: s) } } }
        for (what, s) in texts { add("Tree", what) { Hold(Set(["a"])) { o in Hold(Set<String>()) { v in MetalTree(s, items: [MetalTreeNode("a", s, trail: s, children: [MetalTreeNode("a", s), MetalTreeNode("b", s)]), MetalTreeNode("b", s)], selection: v, expanded: o, mode: .multiple) } } } }
        for (what, s) in texts { add("Command palette", what) { Hold("") { q in MetalCommandPalette(query: q, items: (0..<4).map { _ in MetalCommandPaletteItem(id: "same", label: s, section: s, icon: .document) }, placeholder: s, status: s, onRun: { _, _ in }, onClose: {}).frame(height: 300) } } }
        for (what, s) in texts { add("Fan picker", what) { Hold(0) { v in MetalFan(s) { MetalFanPicker(s, value: v, options: (0..<4).map { MetalFanOption($0, s, icon: .document) }) } } } }
        for (what, s) in texts { add("Fan label", what) { MetalFanLabel(s, icon: .document) } }
        for (what, s) in texts { add("Choice cue", what) { MetalEnumCue(s, choices: [MetalEnumCueChoice(s, label: s), MetalEnumCueChoice(s, label: s)], label: s, onChange: { _ in }) } }
        for (what, s) in texts { add("Person cue", what) { MetalPersonCue(s, choices: [MetalPersonCueChoice(s, label: s), MetalPersonCueChoice(s, label: s)], label: s, onChange: { _ in true }) } }
        for (what, s) in texts { add("Tool strip", what) { MetalToolStrip(label: s, items: (0..<8).map { _ in MetalToolStripItem(s, id: "same", icon: .document) {} }, count: 3) } }
        for (what, s) in texts { add("Tool strip, room for two", what) { MetalToolStrip(label: s, items: (0..<8).map { MetalToolStripItem(s, id: "\($0)", icon: .document, disabledReason: s) {} }, maxVisible: 2) } }
        for (what, s) in texts { add("Toolbar", what) { MetalToolbar(s) { ForEach(0..<12, id: \.self) { _ in MetalToolButton(s, icon: .document) {} } } } }
        for (what, s) in texts { add("Sidebar", what) { MetalSidebar { MetalRow(.list, lead: { EmptyView() }, text: { MetalRowText(s) }, trail: { Text(s) }) } } }
        for (what, s) in texts { add("Row panel", what) { MetalRow(.panel, lead: { EmptyView() }, text: { MetalRowText(s) }, trail: { EmptyView() }) } }
        for (what, s) in texts { add("Menu bar", what) { MetalMenubar { ForEach(0..<6, id: \.self) { _ in MetalButton(s) {} } } } }
        for (what, s) in texts { add("Navigation", what) { MetalNavigationMenu { ForEach(0..<6, id: \.self) { _ in MetalButton(s) {} } } } }
        add("Tabs", "none") { Hold(1) { v in MetalTabs("Tabs", selection: v, options: [MetalTab<Int>]()) { _ in Text("panel") } } }
        add("Tabs", "same value three times") { Hold(1) { v in MetalTabs("Tabs", selection: v, options: (0..<3).map { _ in MetalTab(1, title: "Same") }) { _ in Text("panel") } } }
        add("Switcher", "none") { Hold(1) { v in MetalSwitcher("Switcher", selection: v, options: [(value: Int, title: String)]()) } }
        add("Switcher", "same value three times") { Hold(1) { v in MetalSwitcher("Switcher", selection: v, options: (0..<3).map { _ in (value: 1, title: "Same") }) } }
        add("Breadcrumbs", "none") { MetalBreadcrumbs(path: []) { _ in } }
        add("Breadcrumbs", "forty") { MetalBreadcrumbs(path: Array(repeating: "Folder", count: 40)) { _ in } }
        add("Select", "none") { Hold(Int?.none) { v in MetalSelect("Select", selection: v, options: [MetalSelectOption<Int>]()) } }
        add("Combobox", "none") { Hold(String?.none) { v in MetalCombobox("Combobox", items: [], selection: v) } }
        add("Choice cue", "none") { MetalEnumCue("gone", choices: [], label: "Choice", onChange: { _ in }) }
        add("Person cue", "none") { MetalPersonCue("gone", choices: [], label: "Person", onChange: { _ in true }) }
        add("Tool strip", "none") { MetalToolStrip(label: "Strip", items: []) }
        add("Tool strip", "room for minus one") { MetalToolStrip(label: "Strip", items: (0..<3).map { MetalToolStripItem("Item \($0)") {} }, maxVisible: -1) }
        add("Menu panel", "none") { MetalMenuPanel(items: []) {} }
        add("Command palette", "none") { Hold("zz") { q in MetalCommandPalette(query: q, items: [], onRun: { _, _ in }, onClose: {}).frame(height: 300) } }
        add("Fan picker", "none") { Hold(0) { v in MetalFan("Fan") { MetalFanPicker("Fan", value: v, options: [MetalFanOption<Int>]()) } } }
        add("Tree", "none") { Hold(Set<String>()) { v in MetalTree("Tree", items: [], selection: v, expanded: .constant([])) } }
        add("Tree", "sixty deep") { Hold(Set((0..<60).map { "\($0)" })) { o in Hold(Set<String>()) { v in MetalTree("Tree", items: [(0..<60).reversed().reduce(MetalTreeNode("leaf", "Leaf")) { MetalTreeNode("\($1)", "Level \($1)", children: [$0]) }], selection: v, expanded: o) } } }
        add("Tag field", "sixty tags, room for three") { Hold((0..<60).map { "tag \($0)" }) { v in MetalTagField("Tags", tags: v, max: 3) } }
        add("Tag field", "room for minus one") { Hold([String]()) { v in MetalTagField("Tags", tags: v, max: -1) } }
        add("Code face", "fewer marks than lines") { MetalCodeFace("a\nb\nc", diff: []).frame(height: 160) }
        add("Code face", "ten thousand lines") { MetalCodeFace(String(repeating: "let a = 1\n", count: 10_000)).frame(height: 160) }
        add("Radio group", "none") { Hold(1) { v in MetalRadioGroup(selection: v, options: [MetalRadioOption<Int>]()) } }
    }

    static func amounts() {
        for (what, n) in numbers { add("Progress", what) { MetalProgress("Copying", value: n, buffer: n) } }
        for (what, n) in numbers { add("Progress total", what) { MetalProgress("Copying", value: 20, total: n) } }
        for (what, n) in numbers { add("Progress ring", what) { MetalProgress("Copying", value: n, total: n, shape: .ring) } }
        for (what, n) in numbers { add("Progress buffered", what) { MetalProgress("Copying", value: 20, shape: .buffered, buffer: n) } }
        for (what, c) in counts { add("Progress steps", what) { MetalProgress("Copying", value: 20, shape: .segmented, steps: c) } }
        for (what, s) in texts { add("Progress label", what) { MetalProgress(s, value: 0.4) } }
        for (what, s) in texts { add("Meter label", what) { MetalMeter(s, value: 0.4) } }
        for (what, n) in numbers { add("Meter", what) { MetalMeter("Storage", value: n, warn: n, danger: n) } }
        for (what, c) in counts { add("Meter segments", what) { MetalMeter("Storage", value: 40, segments: c) } }
        add("Meter", "a range with one value") { MetalMeter("Storage", value: 4, in: 4...4) }
        add("Meter", "an endless range") { MetalMeter("Storage", value: 4, in: -Double.infinity...Double.infinity) }
        add("Meter", "the widest range") { MetalMeter("Storage", value: 4, in: -Double.greatestFiniteMagnitude...Double.greatestFiniteMagnitude) }
        for (what, n) in numbers { add("Slider", what) { Hold(n) { v in MetalSlider(value: v, in: 0...100, step: 1, largeStep: 10, showsValue: true, label: "Level", valueText: { "\($0)" }) } } }
        for (what, n) in numbers { add("Slider step", what) { Hold(40) { v in MetalSlider(value: v, in: 0...100, step: n, largeStep: n, marks: [n], ticks: [MetalSliderTick(at: n, label: "Here")], label: "Level", valueText: { String(format: "%.0f", $0) }) } } }
        for (what, n) in numbers { add("Slider two knobs", what) { Hold([n, 20]) { v in MetalSlider(values: v, in: 0...100, step: 1, largeStep: 10, label: "Range", valueText: { String(format: "%.0f", $0) }) } } }
        add("Slider", "a range with one value") { Hold(4.0) { v in MetalSlider(value: v, in: 4...4, step: 1, largeStep: 1, label: "Level", valueText: { "\($0)" }) } }
        add("Slider", "an endless range") { Hold(4.0) { v in MetalSlider(value: v, in: 0...Double.infinity, step: 1, largeStep: 1, label: "Level", valueText: { "\($0)" }) } }
        add("Slider", "no knobs") { Hold([Double]()) { v in MetalSlider(values: v, in: 0...10, step: 1, largeStep: 1, label: "Range", valueText: { "\($0)" }) } }
        add("Slider", "knobs that can't fit apart") { Hold([1.0, 2, 3, 4]) { v in MetalSlider(values: v, in: 0...10, step: 1, largeStep: 1, minStepsBetweenValues: 9, label: "Range", valueText: { "\($0)" }) } }
        for (what, n) in numbers { add("Dial", what) { Hold(n) { v in MetalDial(value: v, in: 0...100, label: "Dial") } } }
        for (what, n) in numbers { add("Dial step", what) { Hold(0.4) { v in MetalDial(value: v, step: n, largeStep: n, curl: n, initialCurl: n, barLength: n, marks: [n], ticks: [MetalSliderTick(at: n, label: "Here")], label: "Dial") } } }
        add("Dial", "a range with one value") { Hold(4.0) { v in MetalDial(value: v, in: 4...4, label: "Dial") } }
        add("Dial", "an endless range") { Hold(4.0) { v in MetalDial(value: v, in: -Double.infinity...Double.infinity, label: "Dial") } }
        for (what, c) in counts { add("Number field", what) { Hold(c) { v in MetalNumberField("Count", value: v, in: 0...10) } } }
        for (what, c) in counts { add("Number field step", what) { Hold(4) { v in MetalNumberField("Count", value: v, in: Int.min...Int.max, step: c) } } }
        add("Number field", "at the largest number") { Hold(Int.max) { v in MetalNumberField("Count", value: v, in: Int.min...Int.max, step: Int.max) } }
        for (what, c) in counts { add("Pagination", what) { Hold(3) { v in MetalPagination(page: v, count: c) } } }
        for (what, c) in counts { add("Pagination page", what) { Hold(c) { v in MetalPagination(page: v, count: 9) } } }
        for (what, c) in counts { add("Passcode length", what) { Hold("12") { t in MetalPasscodeField("Code", text: t, length: c, split: c) } } }
        for (what, c) in counts { add("Attachment size", what) { MetalAttachment(name: "Plan.pdf", size: c) } }
        for (what, n) in numbers { add("Attachment progress", what) { MetalAttachment(name: "Plan.pdf", progress: n, uploadState: .uploading) } }
        for (what, n) in numbers { add("Sparkline", what) { MetalSparkline(points: [MetalSparklinePoint(value: 1), MetalSparklinePoint(value: n), nil, MetalSparklinePoint(value: 3)]) } }
        add("Sparkline", "no points") { MetalSparkline(points: []) }
        add("Sparkline", "one point") { MetalSparkline(points: [MetalSparklinePoint(value: 4)]) }
        for (what, c) in counts { add("Dot display", what) { MetalDotDisplay(cols: c, rows: c, dots: [1, 200, 3], inks: [MetalDotInk(.rain)]) } }
        add("Dot display", "fewer dots than places") { MetalDotDisplay(cols: 10, rows: 7, dots: [1, 1], inks: []) }
        for (what, n) in numbers { add("Suggestion chip confidence", what) { MetalSuggestionChip(label: "Berries", confidence: n, onAccept: {}, onDismiss: {}) } }
        for (what, n) in numbers { add("Number cue", what) { Hold(MetalNumericCueValue(value: n, unit: "kg")) { v in MetalNumericCue("Weight", value: v, units: [MetalNumericCueUnit(id: "kg", label: "kg", factor: 1, format: { "\($0) kg" }, source: { "\($0)kg" })], in: 0...100, footprint: ["100 kg"]) } } }
        for (what, n) in numbers { add("Number cue unit", what) { Hold(MetalNumericCueValue(value: 4, unit: "gone")) { v in MetalNumericCue("Weight", value: v, units: [MetalNumericCueUnit(id: "kg", label: "kg", factor: n, step: n, smallStep: n, largeStep: n, format: { "\($0) kg" }, source: { "\($0)kg" })], in: 0...100, footprint: []) } } }
        add("Number cue", "no units") { Hold(MetalNumericCueValue(value: 4, unit: "kg")) { v in MetalNumericCue("Weight", value: v, units: [], in: 0...100, footprint: []) } }
        add("Number cue", "half an endless range") { Hold(MetalNumericCueValue(value: 4, unit: "kg")) { v in MetalNumericCue("Weight", value: v, units: [MetalNumericCueUnit(id: "kg", label: "kg", factor: 1, format: { "\($0) kg" }, source: { "\($0)kg" })], in: 1e12...Double.infinity, footprint: ["4 kg"]) } }
        for (what, n) in numbers { add("Spinner timing", what) { MetalSpinner(diameter: n, showDelay: n, minVisible: n) } }
        for (what, c) in counts { add("Textarea rows", what) { Hold("Words") { t in MetalTextarea("Notes", text: t, minRows: c, maxRows: 2, limit: c) } } }
        for (what, c) in counts { add("Block silhouette lines", what) { MetalBlockSilhouette(.text, lines: c) } }
        for (what, c) in counts { add("Lasso", what) { MetalLasso(rect: CGRect(x: 20, y: 20, width: 80, height: 40), count: c) } }
    }

    static func moments() {
        for (what, d) in dates { add("Calendar", what) { Hold(d) { v in MetalCalendar("Day", selection: v) } } }
        for (what, d) in dates { add("Calendar month", what) { Hold(now) { v in Hold(d) { m in MetalCalendar("Day", selection: v, month: m) } } } }
        for (what, d) in dates { add("Calendar range", what) { Hold(MetalDateRange(start: d, end: now)) { v in MetalCalendar("Days", range: v, minDays: 9, maxDays: 2) } } }
        add("Calendar limits", "the whole of time") { Hold(now) { v in MetalCalendar("Day", selection: v, in: Date.distantPast...Date.distantFuture) } }
        for (what, d) in dates { add("Date picker", what) { Hold(Optional(d)) { v in MetalDatePicker("Day", selection: v, showTime: true) } } }
        add("Date picker", "nothing chosen", shows: ["Choose a day"]) { Hold(Date?.none) { v in MetalDatePicker("Day", selection: v, required: true) } }
        add("Date picker", "a range with nothing chosen", shows: ["Choose a day", "End date"]) { Hold(MetalDateRange()) { v in MetalDatePicker("Days", range: v) } }
        add("Date picker", "three days", shows: ["3 days chosen"]) { Hold(Set((1...3).map { Date(timeIntervalSince1970: Double($0) * 86_400) })) { v in MetalDatePicker("Days", dates: v) } }
        for day in days { add("Date cue", day.isEmpty ? "no day" : day) { Hold(day) { v in MetalDateCue("Due", value: v, today: "2026-12-31", in: "2026-01-01"..."2027-01-01", footprint: [day]) } } }
        for day in days { add("Date cue today", day.isEmpty ? "no day" : day) { Hold("2026-12-30") { v in MetalDateCue("Due", value: v, today: day, in: min(day, "zz")...max(day, "zz"), footprint: []) } } }
        for (what, d) in dates { add("Time scrubber", what) { Hold(Optional(d)) { v in MetalTimeScrubber(range: now.addingTimeInterval(-9e5)...now, selection: v, marks: [d]) } } }
        add("Time scrubber", "the whole of time") { Hold(Optional(now)) { v in MetalTimeScrubber(range: Date.distantPast...Date.distantFuture, selection: v) } }
        add("Time scrubber", "one moment") { Hold(Optional(now)) { v in MetalTimeScrubber(range: now...now, selection: v) } }
        add("Time scrubber dial", "the whole of time") { Hold(Optional(now)) { v in MetalTimeScrubber(range: Date.distantPast...Date.distantFuture, selection: v, shape: .dial) } }
        for hex in ["", "red", "#zzz", "#12", "#8040ff", "#8040ff80", "javascript:alert(1)"] { add("Colour cue", hex.isEmpty ? "no colour" : hex) { Hold(hex) { v in MetalColourCue("Colour", value: v) } } }
        for hex in ["", "red", "#zzz", "#12", "#8040ff"] { add("Swatch colour", hex.isEmpty ? "no colour" : hex) { MetalSwatch(hex: hex) } }
    }

    static func shapes() {
        for (what, n) in numbers { add("Selection frame", what) { MetalSelectionFrame(size: CGSize(width: n, height: 40), radius: n) } }
        for (what, n) in numbers { add("Size readout size", what) { MetalSizeReadout(size: CGSize(width: n, height: n)) } }
        for (what, n) in numbers { add("Connector", what) { MetalConnector(from: .init(CGPoint(x: n, y: 20), attached: true), to: .init(CGPoint(x: 200, y: 60), attached: false), width: n, label: "Leads to", scale: n).frame(width: 300, height: 120) } }
        for (what, n) in numbers { add("Connector current", what) { MetalConnector(from: .init(CGPoint(x: 10, y: 20), attached: true), to: .init(CGPoint(x: 200, y: n), attached: true), look: .current, scale: 1).frame(width: 300, height: 120) } }
        for (what, n) in numbers { add("Lasso shape", what) { MetalLasso(rect: CGRect(x: 20, y: 20, width: n, height: 40), count: 2, scale: n) } }
        for (what, n) in numbers { add("Snap guides", what) { MetalSnapGuides(guides: [MetalSnapGuide(axis: .vertical, position: n, start: 0, end: n, kind: .edge)], scale: n).frame(width: 200, height: 100) } }
        for (what, n) in numbers { add("Skeleton", what) { MetalSkeleton(width: n, height: 12) } }
        for (what, n) in numbers { add("Status lamp", what) { MetalLED(.link, diameter: n, phase: n) } }
        for (what, n) in numbers { add("Spatial field", what) { MetalSpatialFieldView(scene: MetalSpatialFieldScene(regions: [MetalSpatialFieldRegion(id: "a", frame: CGRect(x: 10, y: 10, width: n, height: 40)), MetalSpatialFieldRegion(id: "a", frame: CGRect(x: n, y: 10, width: 40, height: 40))], object: CGRect(x: n, y: n, width: n, height: n))).frame(width: 300, height: 120) } }
        for (what, n) in numbers { add("Perfect preview", what) { MetalPerfectPreview(outline: Path(ellipseIn: CGRect(x: 10, y: 10, width: n, height: 60)), phase: .holding, scale: n, holdDuration: n).frame(width: 200, height: 100) } }
        for (what, n) in numbers { add("Icon", what) { MetalIcon(.document, size: n) } }
        for (what, n) in numbers { add("Morph icon", what) { MetalMorphIcon(.document, size: n) } }
        for (what, n) in numbers { add("Image face", what) { MetalImageFace(size: CGSize(width: n, height: 40)) { Color.gray } } }
        for (what, n) in numbers { add("Link face width", what) { MetalLinkFace("https://example.com/plan", width: n) } }
        for (what, n) in numbers { add("Well", what) { MetalWell(.field, radius: n) { Text("Inside").padding(8) } } }
        add("Split pane", "long words", use: true) { MetalSplitPane { Text(word) } second: { Text(word) }.frame(height: 160) }
        add("Scroll area", "long words", use: true) { MetalScrollArea { Text(sentence) }.frame(height: 80) }
        add("Surface", "nothing inside") { MetalSurface(.plate) { EmptyView() } }
        add("Draw tools", "used at random") { Hold(MetalDrawTool?.none) { t in Hold(MetalInk.ink) { i in Hold(MetalInkWidth.allCases[0]) { w in MetalDrawTools(tool: t, ink: i, width: w) } } } }
        add("Sidebar toggle", "used at random") { Hold(false) { v in MetalSidebarToggle(collapsed: v) } }
    }

    static func blocks() {
        for (what, n) in numbers { add("Weather tile", what) { MetalWeatherTile(sky: MetalWeatherSky(clouds: [MetalWeatherCloud(x: n, y: n, size: n)], rain: n, snow: n, mist: n, wind: n, heat: n, birds: 3, moonPhase: n), hour: n, temp: "\(n)°", name: "Here", accessibilityLabel: "Weather") } }
        for (what, n) in numbers { add("Weather", what) { MetalWeather(place: "Here", hour: n, sky: MetalWeatherSky(rain: n), condition: "Rain", temp: "9°", skyLabel: "Sky", hours: [MetalWeatherHour(label: "Now", hour: n, kind: .rain, temp: "9°", accessibilityLabel: "Now")], days: [MetalWeatherDay(name: "Thu", kind: .rain, low: .min, high: .max, accessibilityLabel: "Thursday")], now: n) } }
        for (what, c) in counts { add("Weather day", what) { MetalWeather(place: "Here", hour: 12, sky: MetalWeatherSky(windFrom: c, birds: c), condition: "Rain", temp: "9°", skyLabel: "Sky", days: [MetalWeatherDay(name: "Thu", kind: .rain, low: c, high: 9, accessibilityLabel: "Thursday")], scale: min(c, 0)...max(c, 0), tick: c) } }
        for (what, s) in texts { add("Weather words", what) { MetalWeather(place: s, summary: s, clock: s, hour: 12, sky: MetalWeatherSky(), condition: s, temp: s, readout: s, skyLabel: s, hours: (0..<6).map { _ in MetalWeatherHour(label: s, hour: 1, kind: .rain, temp: s, accessibilityLabel: s) }, days: (0..<3).map { _ in MetalWeatherDay(name: s, kind: .rain, low: 1, high: 9, accessibilityLabel: s) }) } }
        for (what, s) in texts { add("Weather tile words", what) { MetalWeatherTile(sky: MetalWeatherSky(), hour: 12, temp: s, name: s, meta: s, accessibilityLabel: s) } }
    }

    /// Words that fit, beside the neighbours they usually have. A change to how words give way leaves these as they were.
    static func ordinary() {
        add("Ordinary", "button", use: false) { MetalButton("Save changes") {} }
        add("Ordinary", "button beside a gap", use: false) { HStack { MetalButton("Save changes to the plan") {}; Spacer() } }
        add("Ordinary", "button beside a stretchy box", use: false) { HStack { MetalButton("Save changes to the plan") {}; Color.gray.opacity(0.2).frame(maxWidth: .infinity, maxHeight: 20) } }
        add("Ordinary", "two buttons and a gap", use: false) { HStack { Spacer(); MetalButton("Cancel") {}; MetalButton("Save changes", cap: .primary) {} } }
        add("Ordinary", "button sizes", use: false) { VStack(alignment: .leading) { MetalButton("Compact", icon: .document, size: .compact) {}; MetalButton("Hold to delete", cap: .destructive, hold: true) {}; MetalButton("Icon", icon: .document, iconOnly: true) {} } }
        add("Ordinary", "button group", use: false) { MetalButtonGroup("Zoom") { MetalButton("Out") {}; MetalButtonGroupReadout("100%", label: "Zoom"); MetalButton("In") {} } }
        add("Ordinary", "split button", use: false) { MetalSplitButton("More", menu: [MetalMenuItem("Copy") {}]) { MetalButton("Export") {} } }
        add("Ordinary", "keycaps in a sentence", use: false) { HStack(alignment: .firstTextBaseline) { Text("Press"); MetalKbd("⌘"); MetalKbd("K"); Text("to search") } }
        add("Ordinary", "status badges", use: false) { VStack(alignment: .leading) { MetalStatusBadge("Synced", led: .link); MetalStatusBadge("Waiting for review", led: .off, tone: .quiet) } }
        add("Ordinary", "chips", use: false) { HStack { MetalChip(.tag) { Text("harbour") }; MetalChip(.glass) { Text("Draft") } } }
        add("Ordinary", "suggestion", use: false) { MetalSuggestionChip(label: "Berries", confidence: 0.62, hostHovered: true, onAccept: {}, onDismiss: {}) }
        add("Ordinary", "labels", use: false) { VStack(alignment: .leading) { MetalLabel("Engraved"); MetalLabel("Title", style: .title); MetalLabel("A name that is long enough to wrap onto a second line here", style: .name); MetalLabel("On one baseline", style: .detail) } }
        add("Ordinary", "label beside a stretchy box", use: false) { HStack(alignment: .firstTextBaseline) { MetalLabel("Harbour plan", style: .title); Text("aside").frame(maxWidth: .infinity, alignment: .trailing) } }
        add("Ordinary", "editable label", use: false) { Hold("Harbour plan") { t in MetalEditableLabel("Name", text: t) } }
        add("Ordinary", "list row", use: false) { MetalRow(.list, lead: { MetalIcon(.document) }, text: { MetalRowText("Harbour plan") }, trail: { MetalKbd("⌘K"); Text("Friday") }) }
        add("Ordinary", "list row with no trail", use: false) { MetalRow(.panel, lead: { EmptyView() }, text: { MetalRowText("Harbour plan with a few more words so that it wraps once") }, trail: { EmptyView() }) }
        add("Ordinary", "result row", use: false) { MetalRegionResultRow("Harbour plan", meta: "Friday", isTask: true, onFocus: {}) }
        add("Ordinary", "region", use: false) { MetalRegionView(name: "This week", rule: "Due before Friday", count: 3) { MetalRegionRow("Harbour plan", meta: "Friday") } }
        add("Ordinary", "settings", use: false) { MetalSettings { MetalSettings.Section("Canvas") { MetalSettings.Row("Snap to grid", detail: "Objects land on the nearest line") { MetalButton("Change", size: .compact) {} }; MetalSettings.Keys("Search", keys: ["⌘", "K"]) } } }
        add("Ordinary", "tabs", use: false) { Hold(1) { v in MetalTabs("Views", selection: v, options: [MetalTab(0, title: "Plan"), MetalTab(1, title: "Tides"), MetalTab(2, title: "Cranes")]) { _ in Text("panel") } } }
        add("Ordinary", "tabs in a column", use: false) { Hold(1) { v in MetalTabs("Views", selection: v, options: [MetalTab(0, title: "Plan"), MetalTab(1, title: "Tides")], orientation: .vertical) { _ in Text("panel") } } }
        add("Ordinary", "switcher", use: false) { Hold(1) { v in MetalSwitcher("Zoom", selection: v, options: [(value: 0, title: "Day"), (value: 1, title: "Week"), (value: 2, title: "Month")]) } }
        add("Ordinary", "toolbar", use: false) { MetalToolbar("Tools") { ForEach(0..<4, id: \.self) { _ in MetalToolButton("Tool", icon: .document) {} } } }
        add("Ordinary", "dark toolbar", use: false) { MetalToolbar("Tools", variant: .graphite) { ForEach(0..<4, id: \.self) { _ in MetalToolButton("Tool", icon: .document) {} } } }
        add("Ordinary", "tool strip", use: false) { MetalToolStrip(label: "note", items: (0..<4).map { MetalToolStripItem("Item \($0)", icon: .document) {} }, count: 2, entrance: false) }
        add("Ordinary", "search opener", use: false) { MetalToolbarSearch {} }
        add("Ordinary", "menu", use: false) { MetalMenuPanel(heading: "File", items: [MetalMenuItem("Open", icon: .document, shortcut: "⌘O") {}, MetalMenuItem("Delete", danger: true) {}]) {} }
        add("Ordinary", "breadcrumbs", use: false) { MetalBreadcrumbs(path: ["Harbour", "Plans", "Friday"]) { _ in } }
        add("Ordinary", "island", use: false) { MetalIsland("Harbour", detail: "3 boats", tone: .live) }
        add("Ordinary", "island in the middle", use: false) { HStack { Spacer(); MetalIsland("Harbour", detail: "3 boats", tone: .live); Spacer() } }
        add("Ordinary", "island whose words grow", use: false) { Later("OK", "3 boats due before the tide") { MetalIsland("Harbour", detail: $0, tone: .live) } }
        add("Ordinary", "badge whose words grow", use: false) { Later("OK", "Waiting for the harbour") { MetalStatusBadge($0, led: .link) } }
        add("Ordinary", "toast", use: false) { MetalToast(MetalToastModel("Moved to Friday", undo: {}), onClose: {}) }
        add("Ordinary", "past banner", use: false) { MetalPastBanner(moment: "Friday 09:30") {} }
        add("Ordinary", "size readout", use: false) { MetalSizeReadout(size: CGSize(width: 320, height: 200)) }
        add("Ordinary", "size readout over a small object", use: false) { Color.gray.frame(width: 20, height: 20).overlay { MetalSizeReadout(size: CGSize(width: 320, height: 200)) }.padding(60) }
        add("Ordinary", "tooltip over a small object", use: false) { Color.gray.frame(width: 20, height: 20).metalTooltipChip("Duplicate the note", shortcut: "⌘D").padding(60) }
        add("Ordinary", "hover engraving", use: false) { MetalHoverEngraving(kind: "Note", details: ["2 days"], tags: ["tide"]) }
        add("Ordinary", "provenance", use: false) { MetalProvenanceTooltip(source: "Harbour log", detail: ["Friday"]) }
        add("Ordinary", "selection frame", use: false) { MetalSelectionFrame(size: CGSize(width: 120, height: 60), radius: 12).padding(30) }
        add("Ordinary", "empty state in a line", use: false) { MetalEmptyState("No boats", description: "yet", compact: true) { MetalButton("Add") {} } }
        add("Ordinary", "fan label", use: false) { MetalFanLabel("Drawing") }
        add("Ordinary", "lens bar", use: false) { Hold(MetalLensMode.allCases[0]) { m in MetalLensBar(query: "tide", count: 4, mode: m, modes: []) {} } }
        add("Ordinary", "date cue", use: false) { Hold("2026-12-31") { v in MetalDateCue("Due", value: v, today: "2026-12-31", in: "2026-01-01"..."2027-01-01", footprint: ["today"]) } }
        add("Ordinary", "colour cue", use: false) { Hold("#8040ff") { v in MetalColourCue("Colour", value: v) } }
        add("Ordinary", "link cue", use: false) { MetalLinkCue("https://example.com/plan", footprint: ["https://example.com/plan"], label: "Plan") { _ in true } }
        add("Ordinary", "number cue", use: false) { Hold(MetalNumericCueValue(value: 4, unit: "kg")) { v in MetalNumericCue("Weight", value: v, units: [MetalNumericCueUnit(id: "kg", label: "kg", factor: 1, format: { "\(Int($0)) kg" }, source: { "\(Int($0))kg" })], in: 0...100, footprint: ["100 kg"]) } }
        add("Ordinary", "choice cue", use: false) { MetalEnumCue("high", choices: [MetalEnumCueChoice("high"), MetalEnumCueChoice("low")], label: "Priority", onChange: { _ in }) }
        add("Ordinary", "slider with ticks", use: false) { Hold(40) { v in MetalSlider(value: v, in: 0...100, step: 1, largeStep: 10, marks: [0.2, 0.6], ticks: [MetalSliderTick(at: 0, label: "Low"), MetalSliderTick(at: 1, label: "High")], label: "Level", valueText: { "\(Int($0))" }).frame(height: 60) } }
        add("Ordinary", "connector label", use: false) { MetalConnector(from: .init(CGPoint(x: 10, y: 20), attached: true), to: .init(CGPoint(x: 250, y: 90), attached: true), label: "Leads to").frame(width: 300, height: 120) }
        add("Ordinary", "select", use: false) { Hold(Optional(1)) { v in MetalSelect("Priority", selection: v, options: [MetalSelectOption(1, label: "High"), MetalSelectOption(2, label: "Low")]) } }
        add("Ordinary", "code field", use: false) { Hold("123") { t in MetalPasscodeField("Code", text: t) } }
        add("Ordinary", "one crumb whose words grow", use: false) { Later("Plan", "Plan for the tide table") { MetalBreadcrumbs(path: [$0]) { _ in } } }
        add("Ordinary", "switcher whose words grow, beside words", use: false) { Later("Day", "The whole day") { words in HStack { Hold(0) { v in MetalSwitcher("Zoom", selection: v, options: [(value: 0, title: words), (value: 1, title: "Week"), (value: 2, title: "Month")]) }; Text("aside") } } }
        add("Ordinary", "switcher read from right to left", use: false) { Hold(1) { v in MetalSwitcher("Zoom", selection: v, options: [(value: 0, title: "Day"), (value: 1, title: "Week"), (value: 2, title: "Month")]) }.environment(\.layoutDirection, .rightToLeft) }
        add("Ordinary", "menu words", use: false) { MetalMenubar { MetalButton("File") {}; MetalButton("Edit") {}; MetalButton("View") {} } }
        add("Ordinary", "sliders in a column with room to spare", use: false, within: 150) { Hold(40.0) { v in VStack(alignment: .leading, spacing: 12) { Text("Level"); MetalSlider(value: v, in: 0...100, step: 1, largeStep: 10, showsValue: true, label: "Level", valueText: { "\(Int($0))" }); MetalSlider(value: v, in: 0...100, step: 1, largeStep: 10, ticks: [MetalSliderTick(at: 0, label: "Low"), MetalSliderTick(at: 1, label: "High")], label: "Level", valueText: { "\(Int($0))" }); Text("Below") } } }
        // Marks are places along the track. Once they were held against the range, and a week lost the names of its days.
        for shape in [MetalTimeScrubber.Shape.bar, .dial] { add("Ordinary", "a week of time, as a \(shape)", use: false, shows: shape == .bar ? ["TODAY"] : []) { MetalTimeScrubber(range: now.addingTimeInterval(-6 * 86_400)...now, selection: .constant(now.addingTimeInterval(-2 * 86_400)), marks: [now.addingTimeInterval(-86_400)], shape: shape) } }
        add("Ordinary", "marks from ten to twenty", use: false, shows: ["Low", "High"]) { MetalSlider(value: .constant(14), in: 10...20, step: 1, largeStep: 5, marks: [0.5], ticks: [MetalSliderTick(at: 0, label: "Low"), MetalSliderTick(at: 1, label: "High")], label: "Level", valueText: { "\(Int($0))" }).frame(width: 300) }
        add("Ordinary", "slider at its start", use: false) { Hold(0) { v in MetalSlider(value: v, in: 0...100, step: 1, largeStep: 10, label: "Level", valueText: { "\(Int($0))" }).frame(height: 60) } }
        add("Ordinary", "link card", use: false) { MetalLinkFace("https://example.com/plan") }
        add("Ordinary", "weather tile", use: false) { MetalWeatherTile(sky: MetalWeatherSky(), hour: 12, temp: "19°", name: "Lisbon", meta: "Feels 18°", running: false, accessibilityLabel: "Lisbon, 19°") }
        add("Ordinary", "region with a longer name", use: false) { MetalRegionView(name: "The plan for the week", rule: "Due before Friday", count: 3) { MetalRegionRow("Harbour plan", meta: "Friday") } }
        add("Ordinary", "settings in a short place", use: false) { MetalSettings { MetalSettings.Section("Canvas") { MetalSettings.Row("Snap to the grid while moving more than one thing at once", detail: "Objects land on the nearest line, and the ones beside them keep their distance from it") { MetalButton("Change", size: .compact) {} }; MetalSettings.Row("Show the size while resizing", detail: "Width and height, under the pointer") { MetalButton("Change", size: .compact) {} } } } }
        add("Ordinary", "lens bar with its views", use: false) { Hold(MetalLensMode.allCases[0]) { m in MetalLensBar(query: "Notes about the tide", count: 12, source: MetalLensSource("VIA MODEL"), mode: m, onPin: {}) {} } }
        add("Ordinary", "lens bar with some room", use: false) { Hold(MetalLensMode.allCases[0]) { m in MetalLensBar(query: "Notes about the tide", count: 12, source: MetalLensSource("VIA MODEL"), mode: m, onPin: {}) {} }.frame(width: 480, alignment: .leading).scaleEffect(0.6, anchor: .leading).frame(width: 300, alignment: .leading) }
        add("Ordinary", "lens bar with all its room", use: false) { Hold(MetalLensMode.allCases[0]) { m in MetalLensBar(query: "Notes about the tide", count: 12, source: MetalLensSource("VIA MODEL"), mode: m, onPin: {}) {} }.frame(width: 800, alignment: .leading).scaleEffect(0.375, anchor: .leading).frame(width: 300, alignment: .leading) }
        add("Ordinary", "narrow link card", use: false) { MetalLinkFace("https://example.com/plan", width: 140) }
        add("Ordinary", "tool strip with nothing in it", use: false) { HStack { MetalToolStrip(label: "note", items: [], entrance: false); Text("aside") } }
        add("Ordinary", "tooltip with a key and no name", use: false) { Color.gray.frame(width: 20, height: 20).metalTooltipChip("", shortcut: "⌘D").padding(60) }
        add("Ordinary", "lens bar in a very narrow place", use: false) { Hold(MetalLensMode.allCases[0]) { m in MetalLensBar(query: "Notes about the tide", count: 12, source: MetalLensSource("VIA MODEL"), mode: m, onPin: {}) {} }.frame(width: 180, alignment: .leading) }
        add("Ordinary", "lens bar with a short name", use: false) { Hold(MetalLensMode.allCases[0]) { m in MetalLensBar(query: "tide", count: 4, mode: m, onPin: {}) {} } }
        add("Ordinary", "tool strip that fills up", use: false, shows: ["selected"]) { Later("", "note") { words in MetalToolStrip(label: words, items: words.isEmpty ? [] : (0..<4).map { MetalToolStripItem("Item \($0)", icon: .document) {} }, count: words.isEmpty ? nil : 2) } }
        // Exact clicks and keys: the words under each say where the choice ended.
        add("Keys", "tree, four down past two alike: Outside", use: false, click: CGPoint(x: 90, y: 14), keys: [125, 125, 125, 125], ring: true) {
            Hold(Set(["a"])) { o in Hold(Set<String>()) { v in VStack(alignment: .leading, spacing: 12) {
                MetalTree("Files", items: [MetalTreeNode("a", "Plans", children: [MetalTreeNode("b", "Harbour"), MetalTreeNode("b", "Harbour, again"), MetalTreeNode("c", "Crane")]), MetalTreeNode("b", "Outside")], selection: v, expanded: o)
                Text("chosen \(v.wrappedValue.sorted().joined(separator: ", "))") } } }
        }
        add("Keys", "tree, down and up again: Plans", use: false, click: CGPoint(x: 90, y: 14), keys: [125, 125, 125, 126, 126, 126], ring: true) {
            Hold(Set(["a"])) { o in Hold(Set<String>()) { v in VStack(alignment: .leading, spacing: 12) {
                MetalTree("Files", items: [MetalTreeNode("a", "Plans", children: [MetalTreeNode("b", "Harbour"), MetalTreeNode("b", "Harbour, again"), MetalTreeNode("c", "Crane")]), MetalTreeNode("d", "Outside")], selection: v, expanded: o)
                Text("chosen \(v.wrappedValue.sorted().joined(separator: ", "))") } } }
        }
        let week = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        add("Ordinary", "switcher, the chosen one past the edge", use: false, shows: ["Sunday"]) { Hold(6) { v in MetalSwitcher("Day", selection: v, options: week.indices.map { (value: $0, title: week[$0]) }) } }
        for (what, x) in [("first", 26.0), ("second", 82.0)] {
            add("Keys", "switcher, the \(what) of two alike clicked: every word there, the cap on Day", use: false, click: CGPoint(x: x, y: 16)) {
                Hold(5) { v in VStack(alignment: .leading, spacing: 12) {
                    MetalSwitcher("Zoom", selection: v, options: [(value: 0, title: "Day"), (value: 0, title: "Day too"), (value: 1, title: "Week"), (value: 2, title: "Month")])
                    Text("chosen \(v.wrappedValue)") } }
            }
        }
        add("Keys", "switcher, two right past two alike: 2", use: false, click: CGPoint(x: 26, y: 16), keys: [48, 124, 124], shows: ["chosen 2"]) {
            Hold(5) { v in VStack(alignment: .leading, spacing: 12) {
                MetalSwitcher("Zoom", selection: v, options: [(value: 0, title: "Day"), (value: 0, title: "Day too"), (value: 1, title: "Week"), (value: 2, title: "Month")])
                Text("chosen \(v.wrappedValue)") } }.environment(\.metalKeyboardStops, true)
        }
        taking()
        add("Keys", "tag field, left twice past two alike: tide", use: false, click: CGPoint(x: 260, y: 18), keys: [123, 123]) {
            Hold(["tide", "tide", "berry"]) { v in VStack(alignment: .leading, spacing: 12) {
                MetalTagField("Tags", tags: v, suggestions: [])
                Text("tags \(v.wrappedValue.joined(separator: ", "))") } }
        }
        add("Keys", "tag field, left twice where the last is also the first: berry", use: false, click: CGPoint(x: 260, y: 18), keys: [123, 123]) {
            Hold(["tide", "berry", "tide"]) { v in VStack(alignment: .leading, spacing: 12) {
                MetalTagField("Tags", tags: v, suggestions: [])
                Text("tags \(v.wrappedValue.joined(separator: ", "))") } }
        }
    }

    /// How a control that is pressed takes the keyboard: never on a click, and on Tab where the host asks for it.
    /// Each one starts in a text field, so the keyboard is somewhere known.
    static func taking() {
        let field = CGPoint(x: 60, y: 12), control = CGPoint(x: 14, y: 46)
        func every<V: View>(_ what: String, clicked: Bool = true, by key: UInt16 = 49, _ make: @escaping (@escaping () -> Void) -> V) {
            if clicked {
                add("Typing", "a click on \(what) leaves the caret in the field", use: false, click: field, then: control, keys: [31, 40], shows: ["pressed 1", "typed ok"], ring: false) { Pressed { make($0) } }
                add("Typing", "the same with every stop on, \(what)", use: false, click: field, then: control, keys: [31, 40], shows: ["pressed 1", "typed ok"], ring: false) { Pressed { make($0) }.environment(\.metalKeyboardStops, true) }
            }
            add("Tab", "\(what), then its key", use: false, click: field, keys: [48, key], shows: ["pressed 1"], ring: true) { Pressed { make($0) }.environment(\.metalKeyboardStops, true) }
            // Only the Mac's own setting reaches these, so they fail unless it is on (see Break.swift, `--keyboard`).
            if CommandLine.arguments.contains("--keyboard") { add("Setting", "\(what), then its key", use: false, click: field, keys: [48, key], shows: ["pressed 1"], ring: true) { Pressed { make($0) } } }
        }
        let right: UInt16 = 124
        every("a button") { hit in MetalButton("Save") { hit() } }
        every("a toggle") { hit in MetalToggle("Grid", isOn: Binding(get: { false }, set: { _ in hit() })) }
        every("radio keys", by: right) { hit in MetalRadioKeys("Time", selection: Binding(get: { 1 }, set: { _ in hit() }), options: [.init(0, "Ten"), .init(1, "Eleven")]) }
        every("a group's toggle") { hit in MetalButtonGroup("View") { MetalButtonGroupToggle("Grid", isOn: Binding(get: { false }, set: { _ in hit() })) } }
        every("an icon button") { hit in MetalIconButton("Close", icon: .close) { hit() } }
        every("a tool") { hit in MetalToolButton("Close", icon: .close) { hit() } }
        every("a switch") { hit in MetalSwitch("Grid", isOn: Binding(get: { false }, set: { _ in hit() })) }
        every("a checkbox") { hit in MetalDimple(isOn: Binding(get: { false }, set: { _ in hit() }), label: "Done") }
        every("a switcher", by: right) { hit in MetalSwitcher("Zoom", selection: Binding(get: { 1 }, set: { _ in hit() }), options: [(value: 0, title: "Day"), (value: 1, title: "Week")]) }
        every("a radio group", by: right) { hit in MetalRadioGroup(selection: Binding(get: { 1 }, set: { _ in hit() }), options: [MetalRadioOption(0, "Ten"), MetalRadioOption(1, "Eleven")]) }
        every("a link") { hit in MetalLink("The harbour plan", destination: URL(string: "https://example.com")!) { hit() } }
        every("width picks", by: right) { hit in MetalWidthPicks(value: Binding(get: { .regular }, set: { _ in hit() })) }
        every("a toast's key", clicked: false) { hit in MetalToast(MetalToastModel("Moved", undo: {}, undoShortcut: false), onUndo: { hit() }) }
        // A row of choices, or a month, is one stop: the next Tab is on the button after it.
        add("Tab", "past a switcher: one stop", use: false, click: field, keys: [48, 48, 49], shows: ["pressed 1"], ring: true) {
            Pressed { hit in HStack { MetalSwitcher("Zoom", selection: .constant(1), options: [(value: 0, title: "Day"), (value: 1, title: "Week"), (value: 2, title: "Month")]); MetalButton("Save") { hit() } } }.environment(\.metalKeyboardStops, true)
        }
        add("Tab", "past radio keys: one stop", use: false, click: field, keys: [48, 48, 49], shows: ["pressed 1"], ring: true) {
            Pressed { hit in HStack { MetalRadioKeys("Time", selection: .constant(1), options: [.init(0, "Ten"), .init(1, "Eleven")]); MetalButton("Save") { hit() } } }.environment(\.metalKeyboardStops, true)
        }
        add("Tab", "past a calendar: its three keys, the month, then the button", use: false, click: field, keys: [48, 48, 48, 48, 48, 49], shows: ["pressed 1"], ring: true) {
            Pressed { hit in MetalButton("Save") { hit() } } above: { MetalCalendar("Day", selection: .constant(Date(timeIntervalSince1970: 1_798_700_000))) }.environment(\.metalKeyboardStops, true)
        }
        // The Mac as it comes: Tab goes past the keys to the month, which holds a value.
        for (what, way, ends) in [("a day later", LayoutDirection.leftToRight, "later by 1"), ("right to left, a day earlier", LayoutDirection.rightToLeft, "earlier by 1")] {
            add("Tab", "calendar with nothing chosen, right, Space: \(what)", use: false, click: field, keys: [48, 124, 49], shows: [ends], ring: true) {
                Hold(Date(timeIntervalSince1970: .nan)) { v in UnderAField { Text(fromToday(v.wrappedValue)); MetalCalendar("Day", selection: v).environment(\.layoutDirection, way) } }
            }
        }
        add("Tab", "radio keys, then right: Eleven", use: false, click: field, keys: [48, 124], shows: ["chosen 1"], ring: true) {
            Hold(0) { v in UnderAField { MetalRadioKeys("Time", selection: v, options: [.init(0, "Ten"), .init(1, "Eleven")]); Text("chosen \(v.wrappedValue)") } }.environment(\.metalKeyboardStops, true)
        }
        add("Tab", "switcher read from right to left, then left: Week", use: false, click: field, keys: [48, 123], shows: ["chosen 1"], ring: true) {
            Hold(0) { v in UnderAField { MetalSwitcher("Zoom", selection: v, options: [(value: 0, title: "Day"), (value: 1, title: "Week"), (value: 2, title: "Month")]).environment(\.layoutDirection, .rightToLeft); Text("chosen \(v.wrappedValue)") } }.environment(\.metalKeyboardStops, true)
        }
        for (what, way, ends) in [("the third", LayoutDirection.leftToRight, "chosen 2"), ("right to left, the first", LayoutDirection.rightToLeft, "chosen 0")] {
            add("Tab", "a fan on its second, Space, right, Space: \(what)", use: false, click: field, keys: [48, 49, 124, 49], shows: [ends]) {
                Hold(1) { v in UnderAField { MetalFan("Shape") { MetalFanPicker("Shape", value: v, options: [MetalFanOption(0, "Harbour", icon: .document), MetalFanOption(1, "Crane", icon: .search), MetalFanOption(2, "Anchor", icon: .close)]) }.padding(60).environment(\.layoutDirection, way); Text("chosen \(v.wrappedValue)") } }.environment(\.metalKeyboardStops, true)
            }
        }
        // The order the open choices stand in: document, search, cross from the left, or from the right.
        for (what, way) in [("", LayoutDirection.leftToRight), (" read from right to left", LayoutDirection.rightToLeft)] {
            add("Ordinary", "fan open\(what)", use: false) { Hold(1) { v in MetalFan("Shape", initialOpen: .picker) { MetalFanPicker("Shape", value: v, options: [MetalFanOption(0, "Harbour", icon: .document), MetalFanOption(1, "Crane", icon: .search), MetalFanOption(2, "Anchor", icon: .close)]) }.padding(60).environment(\.layoutDirection, way) } }
        }
        add("Tab", "a button, then a shut fan, Space: the second Tab is on its cap", use: false, click: field, keys: [48, 48, 49], shows: ["fan open"]) {
            Hold(MetalFanCell?.none) { o in Hold(0) { v in UnderAField {
                MetalButton("Save") {}
                Text(o.wrappedValue == nil ? "fan shut" : "fan open")
                MetalFan("Shape", open: o) { MetalFanPicker("Shape", value: v, options: [MetalFanOption(0, "Harbour", icon: .document), MetalFanOption(1, "Crane", icon: .search)]) }.padding(60)
            } } }.environment(\.metalKeyboardStops, true)
        }
        // The question an alert dialog asks: Cancel has the keyboard as it opens, and a ring to say so.
        add("Tab", "a question: Cancel ringed, Space presses it", use: false, click: CGPoint(x: 500, y: 300), keys: [49], shows: ["pressed 1"], ring: true) { Pressed(typing: false) { hit in Asked(hit: hit) } }
        // Measured from the left, drawn from the right: a click near the left end is the most in a right-to-left app.
        for (what, way, clicked, dragged) in [("", LayoutDirection.leftToRight, "at 0", "at 100"), (", right to left", LayoutDirection.rightToLeft, "at 100", "at 0")] {
            func level(_ v: Binding<Double>) -> some View {
                VStack(alignment: .leading, spacing: 12) { MetalSlider(value: v, in: 0...100, step: 50, largeStep: 50, label: "Level", valueText: { "\(Int($0))" }).frame(width: 300, height: 30); Text("at \(Int(v.wrappedValue))") }.environment(\.layoutDirection, way)
            }
            add("Pointer", "slider clicked near its left end\(what)", use: false, click: CGPoint(x: 30, y: 15), shows: [clicked]) { Hold(50.0) { level($0) } }
            add("Pointer", "slider dragged from its middle to its right end\(what)", use: false, click: CGPoint(x: 150, y: 15), drag: CGPoint(x: 290, y: 15), shows: [dragged]) { Hold(50.0) { level($0) } }
        }
        // The ring runs clockwise from seven to five; its middle is 49.5 in from both sides. It once went to 0 for three of these.
        func turned(_ from: Double) -> some View {
            Hold(from) { v in VStack(alignment: .leading, spacing: 12) { MetalDial(value: v, in: 0...100, step: 1, largeStep: 10, label: "Level"); Text("at \(Int(v.wrappedValue))") } }
        }
        add("Pointer", "dial at 10, its ring pressed at three", use: false, click: CGPoint(x: 88, y: 49.5), shows: ["at 80"]) { turned(10) }
        add("Pointer", "dial dragged from nine straight across to three", use: false, click: CGPoint(x: 11, y: 49.5), drag: CGPoint(x: 88, y: 49.5), shows: ["at 80"]) { turned(50) }
        add("Pointer", "dial dragged from eight round the bottom: the low end", use: false, click: CGPoint(x: 18, y: 72), drag: CGPoint(x: 86, y: 72), shows: ["at 0"]) { turned(50) }
        add("Pointer", "dial pressed on its disc: nothing turns", use: false, click: CGPoint(x: 72, y: 50), shows: ["at 50"]) { turned(50) }
        // Cues are dragged inside a sentence. Two points are one step, so twenty up is ten.
        add("Pointer", "number cue dragged up 20: ten more", use: false, click: CGPoint(x: 12, y: 30), drag: CGPoint(x: 12, y: 10), shows: ["50"]) {
            Hold(MetalNumericCueValue(value: 40, unit: "kg")) { v in MetalNumericCue("Weight", value: v, units: [MetalNumericCueUnit(id: "kg", label: "kg", factor: 1, format: { "\(Int($0)) kg" }, source: { "\(Int($0))kg" })], in: 0...100, footprint: ["100 kg"]) }.padding(.top, 20)
        }
        add("Pointer", "choice cue dragged up one stop: no ring", use: false, click: CGPoint(x: 12, y: 50), drag: CGPoint(x: 12, y: 24), shows: ["Low"], ring: false) {
            Hold("High") { v in MetalEnumCue(v.wrappedValue, choices: [MetalEnumCueChoice("High"), MetalEnumCueChoice("Low"), MetalEnumCueChoice("Later")], label: "Priority", onChange: { v.wrappedValue = $0 }) }.padding(.top, 40)
        }
        // Two knobs on one spot: the one that can go that way goes. The lower one used to be picked, and couldn't pass the other.
        for (what, both, to, end) in [("shut at its start, opened", 0.0, 200.0, "at 0 and 50"), ("shut at its end, opened", 100.0, 100.0, "at 50 and 100"), ("shut in the middle, opened down", 50.0, 20.0, "at 0 and 50")] {
            add("Pointer", "range \(what)", use: false, click: CGPoint(x: 11 + both * 2.78, y: 11), drag: CGPoint(x: to, y: 11), shows: [end]) {
                Hold([both, both]) { v in VStack(alignment: .leading, spacing: 12) { MetalSlider(values: v, in: 0...100, step: 50, largeStep: 50, label: "Range", valueText: { "\(Int($0))" }).frame(width: 300); Text("at \(Int(v.wrappedValue[0])) and \(Int(v.wrappedValue[1]))") } }
            }
        }
        add("Pointer", "dial gripped on its disc, pulled across the middle: nothing turns", use: false, click: CGPoint(x: 26, y: 49.5), drag: CGPoint(x: 73, y: 49.5), shows: ["at 50"]) { turned(50) }
        add("Pointer", "time scrubber dragged back: not now", use: false, click: CGPoint(x: 300, y: 26), drag: CGPoint(x: 60, y: 26), lacks: ["at now"]) {
            Hold(Date?.none) { v in VStack(alignment: .leading, spacing: 12) { MetalTimeScrubber(range: now.addingTimeInterval(-6 * 86_400)...now, selection: v); Text(v.wrappedValue == nil ? "at now" : "at then") } }
        }
        // The ring is for who came by key. A click on a row or a day used to draw it.
        add("Pointer", "tree row clicked: chosen, no ring", use: false, click: CGPoint(x: 90, y: 101), shows: ["chosen c"], ring: false) {
            Hold(Set(["a"])) { o in Hold(Set<String>()) { v in VStack(alignment: .leading, spacing: 12) {
                MetalTree("Files", items: [MetalTreeNode("a", "Plans", children: [MetalTreeNode("b", "Harbour"), MetalTreeNode("d", "Tide"), MetalTreeNode("c", "Crane")]), MetalTreeNode("e", "Outside")], selection: v, expanded: o)
                Text("chosen \(v.wrappedValue.sorted().joined(separator: ", "))") } } }
        }
        for (what, keys, ring) in [("no ring", [UInt16](), false), ("then one day right by key: a ring", [124], true)] {
            add("Pointer", "calendar day clicked: \(what)", use: false, click: CGPoint(x: 92, y: 162), keys: keys, shows: ["day 14"], ring: ring) {
                Hold(now) { v in VStack(alignment: .leading, spacing: 12) { MetalCalendar("Day", selection: v); Text("day \(Calendar.current.component(.day, from: v.wrappedValue))") } }
            }
        }
        // One limit that names no day is no limit on that side. It used to stand for today, or for 1970.
        add("Pointer", "date cue with one bad limit, dragged up 6: three days later", use: false, click: CGPoint(x: 20, y: 26), drag: CGPoint(x: 20, y: 20), shows: ["2027-01-03"]) {
            Hold("2026-12-31") { v in VStack(alignment: .leading, spacing: 30) { MetalDateCue("Due", value: v, today: "2026-12-31", in: "2026-12-30"..."no day", footprint: ["31 December"]); Text("on \(v.wrappedValue)") } }
        }
        add("Ordinary", "code of thirty lines: eighteen drawn", use: false, shows: ["line 18"], lacks: ["line 19"]) { MetalCodeFace((1...30).map { "line \($0)" }.joined(separator: "\n")).frame(height: 460) }
        add("Typing", "tags beside one that looks like a repeat: oak and oak·2", use: false, click: CGPoint(x: 200, y: 16), keys: [31], shows: ["oak", "2"]) { Hold([String]()) { v in MetalTagField("Tags", tags: v, suggestions: ["oak", "oak", "oak·2"]).frame(height: 200, alignment: .top) } }
        add("Ordinary", "menu at a click 200 along", use: false) { Color.gray.opacity(0.2).frame(width: 300, height: 40).metalMenu(isPresented: .constant(true), at: CGPoint(x: 200, y: 20), items: [MetalMenuItem("Open", icon: .document) {}, MetalMenuItem("Rename") {}]) }
        // Tab with nowhere to go starts the edit again in the same field. The ring was gone, and the code field had a second caret.
        add("Typing", "a code field, Tab, then a key", use: false, click: CGPoint(x: 20, y: 20), keys: [48, 31], ring: true) { Hold("12") { t in MetalPasscodeField("Code", text: t) } }
        add("Typing", "a name, Tab, then a key", use: false, click: CGPoint(x: 60, y: 40), keys: [48, 31], ring: true) { MetalRenameEditor("Plan.pdf", file: true, onRename: { _ in }, onCancel: {}) }
        // Nothing is opened, clicked or pressed: a page doesn't start with a ring on it.
        add("Typing", "a page as it opens", use: false, ring: false) { VStack(alignment: .leading) { MetalButton("Save") {}; MetalToggle("Grid", isOn: .constant(false)); MetalSwitcher("Zoom", selection: .constant(1), options: [(value: 0, title: "Day"), (value: 1, title: "Week")]) } }
    }

    /// Different names under one id: each has to be there.
    static func rowsAlike() {
        let alike = ["Harbour", "Crane", "Anchor"]
        add("Alike", "tabs", shows: alike) { Hold(1) { v in MetalTabs("Tabs", selection: v, options: alike.map { MetalTab(1, title: $0) }) { _ in Text("panel") } } }
        add("Alike", "switcher", shows: alike) { Hold(1) { v in MetalSwitcher("Switcher", selection: v, options: alike.map { (value: 1, title: $0) }) } }
        add("Alike", "radio keys", shows: alike) { Hold(1) { v in MetalRadioKeys("Keys", selection: v, options: alike.map { .init(1, $0) }) } }
        add("Alike", "radio group", shows: alike) { Hold(1) { v in MetalRadioGroup(selection: v, options: alike.map { MetalRadioOption(1, $0) }) } }
        add("Alike", "checkbox group", shows: alike) { Hold(Set(["a"])) { v in MetalCheckboxGroup(options: alike.map { (value: "a", label: $0) }, selection: v, all: "All") } }
        add("Alike", "tree", shows: alike) { Hold(Set(["a"])) { o in Hold(Set<String>()) { v in MetalTree("Files", items: alike.map { MetalTreeNode("b", $0) }, selection: v, expanded: o) } } }
        add("Alike", "command palette", shows: alike) { Hold("") { q in MetalCommandPalette(query: q, items: alike.map { MetalCommandPaletteItem(id: "same", label: $0, section: "Recent", icon: .document) }, onRun: { _, _ in }, onClose: {}).frame(height: 300) } }
        add("Alike", "fan picker, open: three keys", use: false) { Hold(1) { v in MetalFan("Fan", initialOpen: .picker) { MetalFanPicker("Fan", value: v, options: [MetalFanOption(1, "Harbour", icon: .document), MetalFanOption(1, "Crane", icon: .search), MetalFanOption(2, "Tide", icon: .close)]) }.padding(100) } }
        add("Alike", "table", shows: alike) { MetalTable(alike.map { Alike(name: $0) }) { row in Text(row.name) } }
    }

    /// What opens over the page, with more in it than its place has.
    static func tallAndStacked() {
        for (what, s) in texts { add("Dialog", what) { MetalDialogPopup(s) { Text(s) } actions: { MetalButton(s) {}; MetalButton("Save", cap: .primary) {} } } }
        add("Dialog", "sixty lines", shows: ["Rename", "Line 1", "Save"]) { MetalDialogPopup("Rename") { Lines(count: 60) } actions: { MetalButton("Save", cap: .primary) {} } }
        // Asked for its own height, as a Mac sheet asks: it is held to the screen, not to the 210 points a try has here.
        add("Dialog", "a hundred lines at its own height", within: (NSScreen.screens.map(\.visibleFrame.height).min() ?? 900) * 0.6 + 140) { MetalDialogPopup("Rename") { Lines(count: 100) } actions: { MetalButton("Save", cap: .primary) {} }.fixedSize(horizontal: false, vertical: true) }
        add("Dialog", "three lines", shows: ["Rename", "Line 3", "Save"]) { MetalDialogPopup("Rename") { Lines(count: 3) } actions: { MetalButton("Save", cap: .primary) {} } }
        add("Dialog", "a title of three lines over sixty", shows: ["Rename", "together", "Save"]) { MetalDialogPopup("Rename the harbour plan, the tide table and the crane schedule for the spring season all together") { Lines(count: 60) } actions: { MetalButton("Save", cap: .primary) {} } }
        add("Dialog", "nothing inside", shows: ["Rename", "Save"], within: 112) { MetalDialogPopup("Rename") { Lines(count: 0) } actions: { MetalButton("Save", cap: .primary) {} } }
        add("Dialog", "a dot half past the edge of the body: a whole circle") { MetalDialogPopup("Rename") { Circle().fill(.red).frame(width: 24, height: 24).offset(x: -12) } actions: { MetalButton("Save", cap: .primary) {} } }
        add("Dialog", "only a title", shows: ["Rename"]) { MetalDialogPopup("Rename") { EmptyView() } actions: { EmptyView() } }
        for (what, s) in texts { add("Recent tag cue", what) { MetalTagCue(s, recentTags: [s, s, "#harbour"], label: s, onChange: { _ in }) } }
        for (what, s) in texts { add("Recent tags", what, shows: ["harbour"]) { MetalTagCuePicker(s, recentTags: [s, "#" + word, "#harbour", "#harbour"], onChoose: { _ in }) } }
        add("Recent tags", "none") { MetalTagCuePicker("Tags", recentTags: [], onChoose: { _ in }) }
        add("Recent tags", "forty", shows: ["tag1"], lacks: ["tag20"]) { MetalTagCuePicker("Tags", recentTags: (1...40).map { "#tag\($0)" }, onChoose: { _ in }) }
        // One icon becoming another, as on the site's morph page. Run these with a few `--settle` times to see the way there.
        let changes: [[(MetalIconName, MetalIconName)]] = [
            [(.eye, .eyeOff), (.sun, .moon), (.more, .close), (.synced, .offline), (.info, .warning), (.plus, .minus)],
            [(.copy, .check), (.save, .check), (.paste, .check), (.download, .check), (.attach, .check), (.send, .check)],
            [(.play, .pause), (.retry, .stop), (.undo, .redo), (.download, .upload), (.group, .ungroup), (.bell, .trash)],
        ]
        for side in [CGFloat(40), 16] {
            add("Morph", "every pair at \(Int(side))", use: false) {
                Later("before", "after") { now in
                    Grid(horizontalSpacing: 8, verticalSpacing: 12) {
                        ForEach(0..<3, id: \.self) { row in
                            GridRow { ForEach(0..<6, id: \.self) { at in MetalMorphIcon(now == "before" ? changes[row][at].0 : changes[row][at].1, size: side) } }
                        }
                    }
                }
            }
        }
        add("Keys", "recent tags, two down: tide is lit", use: false, click: CGPoint(x: 200, y: 16), keys: [125, 125]) { MetalTagCuePicker("Tags", recentTags: ["#harbour", "#crane", "#tide", "#berry"], onChoose: { _ in }) }
        add("Keys", "recent tags, twelve down of forty: tag13 is lit and in view", use: false, click: CGPoint(x: 200, y: 16), keys: Array(repeating: 125, count: 12), shows: ["tag13"]) { MetalTagCuePicker("Tags", recentTags: (1...40).map { "#tag\($0)" }, onChoose: { _ in }) }
        for (what, s) in texts { add("Toast stack", what) { MetalToastDeckView(stack([s, "Second", "Third", "Fourth", "Fifth"])) } }
        for (what, s) in texts { add("Toast stack fanned", what) { MetalToastDeckView(stack([s, "Second", "Third", "Fourth", "Fifth"]), expanded: true) } }
        add("Toast stack", "an Undo behind a short one") { MetalToastDeckView(undoBehind()) }
        add("Toast stack", "none") { MetalToastDeckView(MetalToastDeck()) }
        add("Toast stack", "one id twice", shows: ["Second", "Between"], lacks: ["First"]) { MetalToastDeckView(stack(["First", "Between", "Second"], id: UUID()), expanded: true) }
    }

    /// The smaller pieces a host puts together itself.
    static func parts() {
        for (what, s) in texts { add("Chip with a lead", what) { MetalChip(.suggestion) { MetalChipLead(led: .link) { EmptyView() }; MetalChipText { Text(s) }; MetalChipActions { MetalIconButton(s, icon: .check, variant: .mini) {} } } } }
        for (what, s) in texts { add("Group with a latch", what) { Hold(true) { v in MetalButtonGroup(s) { MetalButtonGroupToggle(s, isOn: v); MetalButton("Next") {} } } } }
        for (what, s) in texts { add("Fan tray", what) { MetalFan(s, initialOpen: .tray) { MetalFanTray(s) { MetalIcon(.document) } content: { MetalFanAction(s, icon: .document) {}; MetalFanAction(s, icon: .document) {} } } } }
        add("Fan tray", "ink and width") { Hold(MetalInk.red) { ink in Hold(MetalInkWidth.regular) { width in MetalFan("Draw", initialOpen: .tray) { MetalFanTray("Ink") { MetalIcon(.document) } content: { MetalFanInk(value: ink); MetalFanWidth(value: width, ink: ink.wrappedValue) } } } } }
        add("Picks", "ink and width") { Hold(MetalInk.red) { ink in Hold(MetalInkWidth.regular) { width in VStack(alignment: .leading) { MetalInkPicks(value: ink); MetalWidthPicks(value: width, ink: ink.wrappedValue) } } } }
        for (what, n) in numbers { add("Waiting shape", what) { MetalWaitingShape(width: n, height: n) } }
        for (what, n) in numbers { add("Waiting host", what) { MetalWaitingPresentation(state: .waiting, showDelay: n, minVisible: n, longAfter: n) { _, long in Text(long ? "Still working" : "Working") } } }
        for (what, n) in numbers { add("Waiting host, then done", what) { Later("waiting", "done") { now in MetalWaitingPresentation(state: now == "done" ? .done : .waiting, showDelay: 0, minVisible: n) { state, _ in Text(state == .done ? "Done" : "Working") } } } }
        for (what, n) in numbers { add("Life icon", what) { MetalLifeIcon(.coffee, size: n) } }
        for (what, n) in numbers { add("Drawing icon", what) { MetalDrawingIcon(.document, size: n) } }
        add("Dot clock", "running") { MetalDotClock { frame in MetalDotDisplay(cols: 8, rows: 4, dots: (0..<32).map { UInt8(clamping: ($0 + frame) % 200) }, inks: [MetalDotInk(.rain)]) } }
        add("Small parts", "in a row") { HStack { MetalRule(); MetalCueLife(.coffee); MetalCueUrgency(); MetalToolbarSeparator() }.frame(height: 30) }
    }

    private static func undoBehind() -> MetalToastDeck {
        let deck = MetalToastDeck()
        deck.show(MetalToastModel("Moved three blocks to the harbour plan", undo: {}))
        deck.show(MetalToastModel("Saved"))
        return deck
    }

    private static func stack(_ titles: [String], id: UUID? = nil) -> MetalToastDeck {
        let deck = MetalToastDeck()
        for (index, title) in titles.enumerated().reversed() where id == nil { deck.show(MetalToastModel(title, sub: index == 1 ? nil : title)) }
        if let id { for (index, title) in titles.enumerated() { deck.show(index == 1 ? MetalToastModel(title) : MetalToastModel(title, id: id)) } }
        return deck
    }
}

/// Counts what a control's press does, under a field to type in.
private struct Pressed<C: View, A: View>: View {
    let typing: Bool
    let control: (@escaping () -> Void) -> C
    let above: A
    @State private var text = ""
    @State private var hits = 0
    init(typing: Bool = true, @ViewBuilder control: @escaping (@escaping () -> Void) -> C, @ViewBuilder above: () -> A) { self.typing = typing; self.control = control; self.above = above() }
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if typing { TextField("Name", text: $text).textFieldStyle(.plain).frame(width: 200, height: 24) }
            above
            control { hits += 1 }
            Text("pressed \(hits)")
            if typing { Text("typed \(text)") }
        }
    }
}

extension Pressed where A == EmptyView {
    init(typing: Bool = true, @ViewBuilder control: @escaping (@escaping () -> Void) -> C) { self.init(typing: typing, control: control, above: { EmptyView() }) }
}

private struct UnderAField<C: View>: View {
    let content: C
    @State private var text = ""
    init(@ViewBuilder content: () -> C) { self.content = content() }
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            TextField("Name", text: $text).textFieldStyle(.plain).frame(width: 200, height: 24)
            content
        }
    }
}

private func fromToday(_ date: Date) -> String {
    guard date.timeIntervalSince1970.isFinite else { return "nothing" }
    let days = Calendar.current.dateComponents([.day], from: Calendar.current.startOfDay(for: Date()), to: date).day ?? 0
    return days < 0 ? "earlier by \(-days)" : "later by \(days)"
}

private struct Asked: View {
    let hit: () -> Void
    @FocusState private var focused: Bool
    init(hit: @escaping () -> Void) { self.hit = hit }
    var body: some View {
        MetalDialogPopup("Delete it?") { Text("It can't be brought back.") } actions: { MetalButton("Cancel") { hit() }.focused($focused); MetalButton("Delete", cap: .destructive) {} }
            .environment(\.metalKeyboardStops, true)
            .onAppear { focused = true }
    }
}
