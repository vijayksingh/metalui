// The hard values, one component to a line, so a line that stops compiling can be left out by itself.
import AppKit
@testable import MetalUI
import Observation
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
    static func everything() { words(); lists(); amounts(); moments(); shapes(); blocks(); ordinary(); rowsAlike(); tallAndStacked(); parts(); fields(); floats(); reviewed(); november(); formControls(); overlays(); structure(); places(); frosted(); last() }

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

// MARK: panels that open beside something

extension Break {
    /// Panels that open beside something, in a window of their own.
    static func floats() {
        let places: [(String, Edge, MetalFloatAlign)] = [
            ("below, from the start", .bottom, .start), ("below, in the middle", .bottom, .center), ("below, to the end", .bottom, .end),
            ("above, so it turns to below", .top, .center), ("after it", .trailing, .start), ("before it, so it turns to after", .leading, .center),
        ]
        for (what, edge, align) in places {
            add("Float", what, use: false, shows: ["Harbour"]) { Floated(edge: edge, align: align) }
        }
        add("Float", "from the far end: it stays inside", use: false, shows: ["Harbour"]) { HStack { Spacer(); Floated(edge: .bottom, align: .start) }.frame(width: 620, alignment: .trailing).fixedSize().frame(width: 300, alignment: .leading) }
        add("Float", "inside a scroller that is too short for it: whole", use: false, shows: ["Harbour"]) { ScrollView { Floated(edge: .bottom, align: .start) }.frame(width: 200, height: 40) }
        add("Float", "a click on its key: pressed 1", use: false, click: CGPoint(x: 40, y: 88), shows: ["pressed 1"]) { Floated(edge: .bottom, align: .start) }
        add("Float", "a click outside: gone", use: false, click: CGPoint(x: 290, y: 300), lacks: ["Harbour"]) { Floated(edge: .bottom, align: .start) }
        add("Float", "Escape: gone", use: false, click: CGPoint(x: 90, y: 52), keys: [53], lacks: ["Harbour"]) { Floated(edge: .bottom, align: .start) }
        add("Float", "typing under it goes on in the field", use: false, click: CGPoint(x: 60, y: 12), keys: [31, 40], shows: ["typed ok", "Harbour"]) { FloatedField() }
        add("Float", "a list that grows by three", use: false, shows: ["Line 5"]) { Later("2", "5") { count in Color.gray.frame(width: 60, height: 20).metalFloat(isPresented: .constant(true)) { VStack(alignment: .leading) { ForEach(0..<(Int(count) ?? 2), id: \.self) { Text("Line \($0 + 1)") } }.padding(14).metalFloatPlate(radius: 18) } } }
        add("Float", "what the app keeps in the environment", use: false, shows: ["from the app"]) { Color.gray.frame(width: 60, height: 20).metalFloat(isPresented: .constant(true)) { Kept().padding(14).metalFloatPlate(radius: 18) }.environmentObject(Keeps()) }
        add("Float", "a model the app watches", use: false, shows: ["from the model"]) { Color.gray.frame(width: 60, height: 20).metalFloat(isPresented: .constant(true)) { Watching().padding(14).metalFloatPlate(radius: 18) }.environment(Watched()) }
        add("Float", "a model shared as its parent type, from a disabled place", use: false, shows: ["from the shelf", "disabled"]) { Color.gray.frame(width: 60, height: 20).metalFloat(isPresented: .constant(true)) { Shelved().padding(14).metalFloatPlate(radius: 18) }.environmentObject(TallShelf() as Shelf).disabled(true) }
        add("Float", "a setting of the app's own that panels keep, in French", use: false, shows: ["the harbour", "janvier"]) { Color.gray.frame(width: 60, height: 20).metalFloat(isPresented: .constant(true)) { Planned().padding(14).metalFloatPlate(radius: 18) }.environment(\.planner, "the harbour").environment(\.locale, Locale(identifier: "fr")).metalPanels(keep: \.planner) }
        add("Float", "a menu closed inside a slow animation: gone", use: false, click: CGPoint(x: 30, y: 14), then: CGPoint(x: 30, y: 14), lacks: ["Duplicate"]) { Opened { open in MetalButton("Open") { withAnimation(.linear(duration: 4)) { open.wrappedValue.toggle() } }.metalMenu(isPresented: open, items: [MetalMenuItem("Duplicate") {}]) } }
        add("Float", "a popover closed inside a slow animation: gone", use: false, click: CGPoint(x: 30, y: 14), then: CGPoint(x: 30, y: 14), lacks: ["Harbour plan"]) { Opened { open in MetalPopover("Harbour plan", isPresented: open) { MetalButton("Open") { withAnimation(.linear(duration: 4)) { open.wrappedValue.toggle() } } } content: { Text("Saved") } } }
        add("Float", "open already, then the pointer rests: a tooltip beside the edge", use: false, hover: CGPoint(x: 8, y: 8), shows: ["SELECT"]) { MetalIconButton("Select", icon: .select) {}.metalTooltip("Select a part of the page to move", shortcut: "V") }
        add("Float", "a tooltip inside a short scroller: whole", use: false, hover: CGPoint(x: 30, y: 14), shows: ["SELECT"]) { ScrollView { MetalIconButton("Select", icon: .select) {}.metalTooltip("Select", shortcut: "V") }.frame(width: 60, height: 32) }
    }

    /// One line of text, and the button that opens search.
    static func fields() {
        for (what, s) in texts { add("Field", what) { Hold(s) { t in MetalField(s, text: t, prompt: s, icon: .pen) { MetalKbd(s, size: .small) } } } }
        for (what, s) in texts { add("Search field", what) { MetalSearchField(s, shortcut: s) {} } }
        add("Ordinary", "three sizes of field", use: false, shows: ["Large", "Regular", "Compact"]) { VStack(spacing: 12) { MetalField("A", text: .constant("Large"), icon: .search, size: .large); MetalField("B", text: .constant("Regular"), icon: .pen); MetalField("C", text: .constant("Compact"), icon: .pen, size: .compact) }.frame(width: 300) }
        add("Ordinary", "fields: empty, not accepted, disabled, dots", use: false, shows: ["Region name", "Trip to", "Locked"], lacks: ["secret"]) { VStack(spacing: 12) { MetalField("A", text: .constant(""), prompt: "Region name"); MetalField("B", text: .constant("Trip to"), invalid: true); MetalField("C", text: .constant("Locked")).disabled(true); MetalField("D", text: .constant("secret"), secure: true) }.frame(width: 300) }
        add("Ordinary", "search fields, graphite and light", use: false, shows: ["Lens or action"]) { VStack(spacing: 12) { MetalSearchField("Lens or action") {}; MetalSearchField("Lens or action", tone: .light) {} } }
        add("Typing", "a field clicked on its glyph takes the keyboard", use: false, click: CGPoint(x: 18, y: 16), keys: [31, 40], shows: ["has ok"], ring: true) { Hold("") { t in VStack(alignment: .leading, spacing: 12) { MetalField("Name", text: t, icon: .pen); Text("has \(t.wrappedValue)") } } }
        add("Typing", "a click on a form field's label puts the caret in its field", use: false, click: CGPoint(x: 10, y: 8), keys: [31, 40], shows: ["has ok"], ring: true) { Hold("") { t in VStack(alignment: .leading, spacing: 12) { MetalFormField("Name") { MetalField("Name", text: t) }; Text("has \(t.wrappedValue)") } } }
        add("Ordinary", "a field in a form field that isn't accepted", use: false, shows: ["Give the region a name."]) { Hold("") { t in MetalFormField("Region name", description: "Shown on its edge.", error: "Give the region a name.") { MetalField("Region name", text: t, prompt: "Trip to Lisbon") } } }
    }

    /// What an independent reader found in the panels before they were ever compiled.
    static func reviewed() {
        let many = (1...60).map { "Place \($0)" }
        add("Reviewed", "sixty choices: the list scrolls, and End shows the last", use: false, click: CGPoint(x: 60, y: 16), keys: [119], shows: ["Place 60"]) { Hold(Optional(1)) { v in MetalSelect("Place", selection: v, options: many.enumerated().map { MetalSelectOption($0.offset + 1, label: $0.element) }) } }
        add("Reviewed", "the same opened on the fortieth", use: false, click: CGPoint(x: 60, y: 16), shows: ["Place 40"]) { Hold(Optional(40)) { v in MetalSelect("Place", selection: v, options: many.enumerated().map { MetalSelectOption($0.offset + 1, label: $0.element) }) } }
        add("Reviewed", "sixty menu rows: the last is reached", use: false, click: CGPoint(x: 30, y: 14), keys: [119], shows: ["Place 60"]) { Opened { open in MetalButton("Open") { open.wrappedValue.toggle() }.metalMenu(isPresented: open, items: many.map { MetalMenuItem($0) {} }) } }
        add("Reviewed", "a select clicked twice: shut", use: false, click: CGPoint(x: 60, y: 16), then: CGPoint(x: 60, y: 16), lacks: ["Low"]) { Hold(Optional(1)) { v in MetalSelect("Priority", selection: v, options: [MetalSelectOption(1, label: "High"), MetalSelectOption(2, label: "Low")]) } }
        add("Reviewed", "a menu button clicked twice: shut", use: false, click: CGPoint(x: 30, y: 14), then: CGPoint(x: 30, y: 14), lacks: ["Duplicate"]) { Opened { open in MetalButton("Open") { open.wrappedValue.toggle() }.metalMenu(isPresented: open, items: [MetalMenuItem("Duplicate") {}]) } }
        add("Reviewed", "a combobox in a form field that isn't accepted: red, and why", use: false, shows: ["Choose a city."]) { Hold(Optional<String>.none) { v in MetalFormField("City", error: "Choose a city.") { MetalCombobox("City", items: ["Rome", "Oslo"], selection: v) } } }
        add("Reviewed", "a date picker clicked twice: shut", use: false, click: CGPoint(x: 100, y: 16), then: CGPoint(x: 100, y: 16), lacks: ["Today"]) { Hold(Optional(Date(timeIntervalSince1970: 1_798_700_000))) { v in MetalDatePicker("Due", selection: v) } }
    }

    /// What a host app asked for in November, which nobody had seen running.
    static func november() {
        add("November", "a menu with two headings", use: false, shows: ["Newest", "Oldest", "Grid"]) { MetalMenuPanel(heading: "Notes", items: [.section("Sort by"), MetalMenuItem("Newest", checked: true) {}, MetalMenuItem("Oldest", checked: false) {}, .section("Show as"), MetalMenuItem("Grid") {}]) {} }
        add("November", "the palette, Tab twice: the third is lit", use: false, click: CGPoint(x: 120, y: 24), keys: [48, 48]) { Hold("") { q in MetalCommandPalette(query: q, items: ["Harbour", "Crane", "Tide", "Berry"].map { MetalCommandPaletteItem(id: $0, label: $0, section: "Recent", icon: .document) }, onRun: { _, _ in }, onClose: {}).frame(height: 300) } }
        add("November", "an island that Tab reaches: a ring", use: false, click: CGPoint(x: 60, y: 12), keys: [48], ring: true) { Pressed { _ in MetalIsland("Harbour", detail: "3 boats", tone: .live, open: .constant(false)) { Text("menu") } }.environment(\.metalKeyboardStops, true) }
        add("November", "a bar whose tooltips open below", use: false, hover: CGPoint(x: 24, y: 24), shows: ["SELECT"]) { MetalToolbar("Tools") { MetalToolButton("Select", icon: .select) {}; MetalToolButton("Draw", icon: .pen) {} }.metalTooltipEdge(.bottom) }
        add("November", "the same bar holding its tooltips back", use: false, hover: CGPoint(x: 24, y: 24), lacks: ["SELECT"]) { MetalToolbar("Tools") { MetalToolButton("Select", icon: .select) {}; MetalToolButton("Draw", icon: .pen) {} }.metalTooltipsHeld(true) }
    }
}

/// A host that keeps whether something is open.
private struct Opened<C: View>: View {
    @State private var open = false
    @ViewBuilder let content: (Binding<Bool>) -> C
    var body: some View { content($open) }
}
@MainActor private final class Keeps: ObservableObject { let words = "from the app" }
private struct Kept: View { @EnvironmentObject private var keeps: Keeps; var body: some View { Text(keeps.words) } }
@Observable private final class Watched { var words = "from the model" }
private struct Watching: View { @Environment(Watched.self) private var model; var body: some View { Text(model.words) } }
@MainActor private class Shelf: ObservableObject { let words = "from the shelf" }
@MainActor private final class TallShelf: Shelf {}
private struct Shelved: View { @EnvironmentObject private var shelf: Shelf; @Environment(\.isEnabled) private var enabled; var body: some View { Text("\(shelf.words), \(enabled ? "enabled" : "disabled")") } }
private struct PlannerKey: EnvironmentKey { static let defaultValue = "nothing" }
private extension EnvironmentValues { var planner: String { get { self[PlannerKey.self] } set { self[PlannerKey.self] = newValue } } }
private struct Planned: View { @Environment(\.planner) private var planner; @Environment(\.locale) private var locale; var body: some View { Text("\(planner), \(Date(timeIntervalSince1970: 0).formatted(.dateTime.month(.wide).locale(locale)))") } }

private struct Floated: View {
    let edge: Edge
    let align: MetalFloatAlign
    @State private var open = true
    @State private var presses = 0
    var body: some View {
        MetalButton("Open") { open.toggle() }
            .metalFloat(isPresented: $open, edge: edge, align: align) {
                VStack(alignment: .leading, spacing: 8) {
                    Text("Harbour plan")
                    MetalButton("Save", size: .compact) { presses += 1 }
                    Text("pressed \(presses)")
                }
                .padding(14).metalFloatPlate(radius: 18)
            }
    }
}

private struct FloatedField: View {
    @State private var words = ""
    var body: some View {
        VStack(alignment: .leading) {
            TextField("Name", text: $words).frame(width: 120)
                .metalFloat(isPresented: .constant(true), takesKeyboard: false) { Text("Harbour plan").padding(14).metalFloatPlate(radius: 18) }
            Text("typed \(words)").padding(.top, 90)
        }
    }
}


// MARK: fields and choices

extension Break {
    static func formControls() {
        let field = CGPoint(x: 60, y: 12), control = CGPoint(x: 14, y: 46)
        let formats = [MetalRadioOption("png", "PNG"), MetalRadioOption("svg", "SVG"), MetalRadioOption("pdf", "PDF")]
        let kinds: [(value: String, label: String)] = [(value: "notes", label: "Notes"), (value: "photos", label: "Photos"), (value: "links", label: "Links")]

        // Radio group. Rows are 24 tall and 4 apart: their middles are at 12, 40 and 68.
        add("Ordinary", "radio group: SVG chosen", use: false, shows: ["PNG", "SVG", "PDF"], ring: false) { Hold("svg") { v in MetalRadioGroup("Export format", selection: v, options: formats) } }
        add("Ordinary", "radio group in a row, the last one disabled", use: false, shows: ["Dots", "Lines", "None"]) { Hold("dots") { v in MetalRadioGroup("Grid", selection: v, axis: .horizontal, options: [MetalRadioOption("dots", "Dots"), MetalRadioOption("lines", "Lines"), MetalRadioOption("none", "None", disabled: true)]) } }
        add("Ordinary", "radio group, not accepted: a red ring on the two not chosen", use: false) { Hold("svg") { v in MetalRadioGroup("Export format", selection: v, options: formats, invalid: true) } }
        add("Ordinary", "radio group in a row with more than fits: two lines", use: false, shows: ["Harbour plan", "Tide table", "Crane schedule"]) { Hold(0) { v in MetalRadioGroup("Plan", selection: v, axis: .horizontal, options: [MetalRadioOption(0, "Harbour plan"), MetalRadioOption(1, "Tide table"), MetalRadioOption(2, "Crane schedule"), MetalRadioOption(3, "Second reading")]) } }
        add("Pointer", "radio row clicked on its words: pdf, no ring", use: false, click: CGPoint(x: 36, y: 68), shows: ["chosen pdf"], ring: false) { Hold("png") { v in VStack(alignment: .leading, spacing: 12) { MetalRadioGroup("Export format", selection: v, options: formats); Text("chosen \(v.wrappedValue)") } } }
        add("Pointer", "radio row clicked when it is read only: still png", use: false, click: CGPoint(x: 36, y: 68), shows: ["chosen png"]) { Hold("png") { v in VStack(alignment: .leading, spacing: 12) { MetalRadioGroup("Export format", selection: v, options: formats, readOnly: true); Text("chosen \(v.wrappedValue)") } } }
        add("Tab", "a chosen radio that is disabled: the ring is on it", use: false, click: field, keys: [48], shows: ["chosen svg"], ring: true) {
            Hold("svg") { v in UnderAField { MetalRadioGroup("Export format", selection: v, options: [MetalRadioOption("png", "PNG", disabled: true), MetalRadioOption("svg", "SVG", disabled: true)]); Text("chosen \(v.wrappedValue)") } }.environment(\.metalKeyboardStops, true)
        }
        add("Tab", "radio group, down past a disabled one: pdf", use: false, click: field, keys: [48, 125], shows: ["chosen pdf"], ring: true) {
            Hold("png") { v in UnderAField { MetalRadioGroup("Export format", selection: v, options: [MetalRadioOption("png", "PNG"), MetalRadioOption("svg", "SVG", disabled: true), MetalRadioOption("pdf", "PDF")]); Text("chosen \(v.wrappedValue)") } }.environment(\.metalKeyboardStops, true)
        }

        // Checkbox group. Rows are 28 tall and 2 apart: 14, 44, 74, 104. Under a parent they start 22 in.
        func chosen(_ v: Binding<Set<String>>, all: String? = "Everything", disabled: Set<String> = []) -> some View {
            VStack(alignment: .leading, spacing: 12) { MetalCheckboxGroup("Include", options: kinds, selection: v, all: all, disabled: disabled); Text("chosen \(v.wrappedValue.sorted().joined(separator: ", "))") }
        }
        add("Ordinary", "checkbox group, some ticked: a dash on the first", use: false, shows: ["Everything", "Notes", "Photos", "Links"]) { Hold(Set(["notes"])) { v in chosen(v) } }
        add("Ordinary", "checkbox group with no parent: nothing set in", use: false, shows: ["Notes", "Photos", "Links"]) { Hold(Set(["notes", "links"])) { v in chosen(v, all: nil) } }
        add("Ordinary", "checkbox group, one row disabled", use: false) { Hold(Set(["photos"])) { v in chosen(v, disabled: ["photos"]) } }
        add("Ordinary", "checkbox group, disabled", use: false) { Hold(Set(["photos"])) { v in chosen(v) }.disabled(true) }
        add("Pointer", "checkbox row clicked on its words: photos too", use: false, click: CGPoint(x: 62, y: 74), shows: ["chosen notes, photos"], ring: false) { Hold(Set(["notes"])) { v in chosen(v) } }
        add("Pointer", "a dash clicked: all three", use: false, click: CGPoint(x: 8, y: 14), shows: ["chosen links, notes, photos"]) { Hold(Set(["notes"])) { v in chosen(v) } }
        add("Pointer", "a dash clicked twice: none, and the one it can't change", use: false, click: CGPoint(x: 8, y: 14), then: CGPoint(x: 8, y: 14), shows: ["chosen photos"], lacks: ["notes, photos"]) { Hold(Set(["photos", "notes"])) { v in chosen(v, disabled: ["photos"]) } }
        add("Typing", "a click on a checkbox row leaves the caret in the field", use: false, click: field, then: control, keys: [31, 40], shows: ["pressed 1", "typed ok"], ring: false) { Pressed { hit in MetalCheckboxGroup(options: kinds, selection: Binding(get: { [] }, set: { _ in hit() })) } }
        add("Tab", "a checkbox row, then Space", use: false, click: field, keys: [48, 49], shows: ["pressed 1"], ring: true) { Pressed { hit in MetalCheckboxGroup(options: kinds, selection: Binding(get: { [] }, set: { _ in hit() })) }.environment(\.metalKeyboardStops, true) }

        // Number field. The label is 16 tall and the well starts at 22: the keys are at 16 and 116 along, 38 down.
        func number(_ v: Binding<Int>, in range: ClosedRange<Int> = 1...20) -> some View {
            VStack(alignment: .leading, spacing: 12) { MetalNumberField("Copies", value: v, in: range); Text("at \(v.wrappedValue)") }
        }
        add("Ordinary", "number field at 4", use: false, shows: ["Copies", "4"], ring: false) { Hold(4) { v in number(v) } }
        add("Ordinary", "number field at its most: plus is dimmed", use: false) { Hold(12) { v in MetalNumberField("Columns", value: v, in: 1...12) } }
        add("Ordinary", "number field, disabled, and one not accepted", use: false, shows: ["Locked", "Seats"]) { VStack(alignment: .leading, spacing: 12) { MetalNumberField("Locked", value: .constant(4), in: 1...9).disabled(true); MetalNumberField("Seats", value: .constant(0), in: 0...8, invalid: true) } }
        add("Ordinary", "number field with a unit", use: false, shows: ["12 pt"]) { Hold(12) { v in MetalNumberField("Size", value: v, in: 6...96, format: { "\($0) pt" }) } }
        add("Pointer", "number field, plus clicked: 5, once", use: false, click: CGPoint(x: 116, y: 38), shows: ["at 5"], ring: false) { Hold(4) { v in number(v) } }
        add("Pointer", "number field scrubbed 20 along its label: ten more", use: false, click: CGPoint(x: 10, y: 8), drag: CGPoint(x: 30, y: 8), shows: ["at 14"]) { Hold(4) { v in number(v) } }
        add("Pointer", "number field scrubbed far past its most: 20", use: false, click: CGPoint(x: 10, y: 8), drag: CGPoint(x: 200, y: 8), shows: ["at 20"]) { Hold(4) { v in number(v) } }
        add("Keys", "number field clicked, two up and one down: 5", use: false, click: CGPoint(x: 66, y: 38), keys: [126, 126, 125], shows: ["at 5"], ring: true) { Hold(4) { v in number(v) } }
        add("Keys", "number field, a letter typed: nothing of it stays", use: false, click: CGPoint(x: 66, y: 38), keys: [31], shows: ["at 4"], lacks: ["4o", "o4"]) { Hold(4) { v in number(v) } }
        add("Keys", "number field, 1 typed after Tab, which selects it all: 1 (types 1)", use: false, click: field, keys: [48, 18], shows: ["at 1"], ring: true) { Hold(4) { v in UnderAField { number(v) } } }
        add("Typing", "a click on a number's key leaves the caret in the field", use: false, click: field, then: control, keys: [31, 40], shows: ["pressed 1", "typed ok"], ring: false) { Pressed { hit in MetalNumberField("", value: Binding(get: { 4 }, set: { _ in hit() }), in: 0...9) } }

        // Textarea. Three rows of 20 and an edge of 11: 82 tall.
        add("Ordinary", "textarea with nothing in it", use: false, shows: ["Write a note"], ring: false) { Hold("") { t in MetalTextarea("Note", text: t, limit: 120, prompt: "Write a note…") } }
        add("Ordinary", "textarea, not accepted, and one disabled", use: false, shows: ["This needs a date.", "Read only for now."]) { VStack(spacing: 12) { MetalTextarea("Note", text: .constant("This needs a date."), minRows: 2, invalid: true); MetalTextarea("Note", text: .constant("Read only for now."), minRows: 2).disabled(true) } }
        add("Ordinary", "textarea near its limit: the counter", use: false, shows: ["17/20"]) { Hold("Seventeen letters") { t in MetalTextarea("Note", text: t, minRows: 1, limit: 20) } }
        add("Ordinary", "textarea as tall as its words: five lines", use: false, shows: ["one", "five"]) { Hold("one\ntwo\nthree\nfour\nfive") { t in MetalTextarea("Note", text: t) } }
        add("Ordinary", "textarea with twelve lines in three rows: cut at the third", use: false, lacks: ["line 9"], within: 90) { Hold((1...12).map { "line \($0)" }.joined(separator: "\n")) { t in MetalTextarea("Note", text: t, minRows: 1, maxRows: 3) } }
        add("Ordinary", "textarea that came in too long: all of it kept", use: false, shows: ["34/20"]) { Hold("The harbour needs a second reading") { t in MetalTextarea("Note", text: t, limit: 20) } }
        add("Keys", "textarea at its limit, o typed: nothing added", use: false, click: CGPoint(x: 200, y: 20), keys: [31], shows: ["tide", "4/4"], lacks: ["tideo"], ring: true) { Hold("tide") { t in VStack(alignment: .leading, spacing: 12) { MetalTextarea("Note", text: t, limit: 4); Text("has \(t.wrappedValue)") } } }
        add("Keys", "textarea, Return starts a line (Return)", use: false, click: CGPoint(x: 200, y: 20), keys: [36, 31, 40], shows: ["lines 2"], ring: true) { Hold("tide") { t in VStack(alignment: .leading, spacing: 12) { MetalTextarea("Note", text: t); Text("lines \(t.wrappedValue.split(separator: "\n").count)") } } }

        // Form field.
        add("Ordinary", "form field with a description", use: false, shows: ["Region name", "Shown on its edge"]) { Hold("") { t in MetalFormField("Region name", description: "Shown on its edge and in search.") { MetalTextarea("Region name", text: t, minRows: 1) } } }
        add("Ordinary", "form field with an error: a red ring, and why", use: false, shows: ["Give the region a name."]) { Hold("") { t in MetalFormField("Region name", description: "Shown on its edge and in search.", error: "Give the region a name.") { MetalTextarea("Region name", text: t, minRows: 1) } } }
        add("Ordinary", "form field whose error comes a moment later", use: false, shows: ["Give the region a name.", "below"]) { Later("", "Give the region a name.") { words in VStack(alignment: .leading, spacing: 12) { MetalFormField("Seats", error: words) { MetalNumberField("Seats", value: .constant(0), in: 0...8) }; Text("below") } } }
        add("Ordinary", "form field, disabled", use: false) { MetalFormField("Region name", description: "Shown on its edge and in search.") { MetalTextarea("Region name", text: .constant("Harbour"), minRows: 1) }.disabled(true) }
        add("Ordinary", "form field and a number field with one label: said once", use: false, shows: ["Copies"]) { Hold(4) { v in MetalFormField("Copies") { MetalNumberField("Copies", value: v, in: 1...9) } } }
        add("Ordinary", "fieldset round a radio group", use: false, shows: ["EXPORT AS", "PNG"]) { Hold("png") { v in MetalFieldset("Export as") { MetalRadioGroup(selection: v, axis: .horizontal, options: formats) } } }
        add("Typing", "a click on a form field's label puts the caret in its textarea", use: false, click: CGPoint(x: 10, y: 8), keys: [31, 40], shows: ["has ok"], ring: true) { Hold("") { t in VStack(alignment: .leading, spacing: 12) { MetalFormField("Notes") { MetalTextarea("Notes", text: t) }; Text("has \(t.wrappedValue)") } } }
    }
}


// MARK: what opens

extension Break {
    /// What opens beside something and holds a task, a list or links.
    static func overlays() {
        popovers(); previews(); comboboxes(); menubars(); navigations()
    }

    private static func popovers() {
        add("Ordinary", "popover, open", use: false, shows: ["Rename region", "The name shows", "Save"]) { Hold(true) { p in MetalPopover("Rename region", description: "The name shows on its edge and in search.", isPresented: p) { MetalButton("Rename…") { p.wrappedValue.toggle() } } content: { Hold("This week") { t in TextField("Name", text: t) }; MetalButton("Save", cap: .primary) { p.wrappedValue = false } } } }
        add("Ordinary", "popover with only a title, after its button", use: false, shows: ["Saved"]) { Hold(true) { p in MetalPopover("Saved", isPresented: p, arrowEdge: .trailing, align: .start) { MetalButton("Open") { p.wrappedValue.toggle() } } content: { EmptyView() } } }
        for (what, s) in texts { add("Popover open", what) { Hold(true) { p in MetalPopover(s, description: s, isPresented: p) { MetalButton("Open") { p.wrappedValue.toggle() } } content: { Text(s) } } } }
        add("Popover open", "a hundred lines: it scrolls, the title in view", shows: ["Plan", "Line 1"]) { Hold(true) { p in MetalPopover("Plan", isPresented: p) { MetalButton("Open") { p.wrappedValue.toggle() } } content: { Lines(count: 100) } } }
        add("Keys", "popover, its button clicked: open", use: false, click: CGPoint(x: 30, y: 16), shows: ["Rename region"]) { Hold(false) { p in MetalPopover("Rename region", isPresented: p) { MetalButton("Open") { p.wrappedValue.toggle() } } content: { MetalButton("Save") {} } } }
        add("Keys", "popover, its button clicked twice: shut", use: false, click: CGPoint(x: 30, y: 16), then: CGPoint(x: 30, y: 16), lacks: ["Rename region"]) { Hold(false) { p in MetalPopover("Rename region", isPresented: p) { MetalButton("Open") { p.wrappedValue.toggle() } } content: { MetalButton("Save") {} } } }
        add("Keys", "popover, Escape: shut", use: false, click: CGPoint(x: 30, y: 16), keys: [53], lacks: ["Rename region"]) { Hold(false) { p in MetalPopover("Rename region", isPresented: p) { MetalButton("Open") { p.wrappedValue.toggle() } } content: { MetalButton("Save") {} } } }
        add("Keys", "popover that refuses to close, Escape: still open", use: false, click: CGPoint(x: 30, y: 16), keys: [53], shows: ["Saving"]) { MetalPopover("Saving", isPresented: .constant(true)) { MetalButton("Open") {} } content: { Text("One moment") } }
    }

    private static func previews() {
        add("Ordinary", "preview card", use: false, shows: ["Base UI", "Unstyled", "base-ui.com"]) { MetalPreviewCard("Base UI", description: "Unstyled, accessible parts for building your own library.", host: "base-ui.com") }
        add("Ordinary", "preview card whose picture doesn't load: no gap above the title", use: false, shows: ["Base UI"], within: 90) { MetalPreviewCard("Base UI", host: "base-ui.com", image: URL(string: "file:///nowhere.png")) }
        for (what, s) in texts { add("Preview card in a narrow place", what) { MetalPreviewCard(s, description: s, host: s).frame(width: 200) } }
        add("Pointer", "link with a card, rested on: the card", use: false, hover: CGPoint(x: 20, y: 8), shows: ["Unstyled"]) { MetalLink("Base UI", destination: URL(string: "https://example.com")!).metalPreviewCard { MetalPreviewCard("Base UI", description: "Unstyled, accessible parts.", host: "base-ui.com") } }
        add("Pointer", "link whose card hasn't loaded, rested on: no card", use: false, hover: CGPoint(x: 20, y: 8), lacks: ["Unstyled"]) { MetalLink("Base UI", destination: URL(string: "https://example.com")!).metalPreviewCard(isEnabled: false) { MetalPreviewCard("Base UI", description: "Unstyled, accessible parts.") } }
        add("Pointer", "link with no card for it, rested on: nothing", use: false, hover: CGPoint(x: 20, y: 8), shows: ["Base UI"]) { MetalLink("Base UI", destination: URL(string: "https://example.com")!).metalPreviewCard { nil } }
    }

    private static func comboboxes() {
        let cities = ["Amsterdam", "Athens", "Barcelona", "Berlin", "Bologna", "Lisbon", "Málaga", "Oslo", "Porto", "Rome"]
        func city(_ chosen: String? = nil, _ items: [String]? = nil, open: Bool = false) -> some View {
            Hold(chosen) { v in VStack(alignment: .leading, spacing: 12) { MetalCombobox("Choose a city", items: items ?? cities, selection: v, startsOpen: open).frame(width: 240); Text("to \(v.wrappedValue ?? "nowhere")").padding(.top, 250) } }
        }
        add("Ordinary", "comboboxes: empty, chosen, compact, invalid, disabled", use: false, shows: ["Choose", "Lisbon", "Compact", "Atlantis", "Disabled"]) { VStack(alignment: .leading, spacing: 12) { MetalCombobox("Choose a city", items: cities, selection: .constant(nil)); MetalCombobox("Choose a city", items: cities, selection: .constant("Lisbon")); MetalCombobox("Compact", items: cities, selection: .constant(nil), size: .compact); MetalCombobox("Invalid", items: cities, selection: .constant("Atlantis"), invalid: true); MetalCombobox("Disabled", items: cities, selection: .constant(nil)).disabled(true) }.frame(width: 240) }
        add("Ordinary", "combobox, open: seven rows of ten", use: false, shows: ["Amsterdam", "Lisbon"], lacks: ["Oslo"]) { city(open: true) }
        add("Ordinary", "combobox, open on its value near the end: in view and lit", use: false, shows: ["Porto"]) { city("Porto", open: true) }
        for (what, s) in texts { add("Combobox open", what) { Hold(String?.none) { v in MetalCombobox(s, items: [s, s, "Harbour"], selection: v, emptyText: s, startsOpen: true) } } }
        add("Combobox open", "none: one quiet row", shows: ["No matches"]) { Hold(String?.none) { v in MetalCombobox("Choose", items: [], selection: v, startsOpen: true) } }
        add("Combobox open", "five thousand rows") { Hold(String?.none) { v in MetalCombobox("Choose", items: (1...5_000).map { "City \($0)" }, selection: v, startsOpen: true) } }
        add("Combobox open", "one that is there twice, and one that looks like a repeat", use: false, shows: ["oak", "ash"]) { Hold(String?.none) { v in MetalCombobox("Tree", items: ["oak", "oak", "oak·2", "ash"], selection: v, startsOpen: true) } }
        add("Keys", "combobox, clicked, o typed: what holds an o", use: false, click: CGPoint(x: 60, y: 16), keys: [31], shows: ["Barcelona", "Oslo", "Porto"], lacks: ["Berlin", "Athens"]) { city() }
        add("Keys", "combobox, o typed, two down, Return: to Bologna", use: false, click: CGPoint(x: 60, y: 16), keys: [31, 125, 125, 36], shows: ["to Bologna"]) { city() }
        add("Keys", "combobox, ok typed: no matches", use: false, click: CGPoint(x: 60, y: 16), keys: [31, 40], shows: ["No matches", "to nowhere"]) { city() }
        add("Keys", "combobox, o typed, Escape: the value is back", use: false, click: CGPoint(x: 60, y: 16), keys: [31, 53], shows: ["to Lisbon"], lacks: ["Oslo"]) { city("Lisbon") }
        add("Keys", "combobox, its second row clicked: to Athens", use: false, click: CGPoint(x: 60, y: 16), then: CGPoint(x: 60, y: 89), shows: ["to Athens"]) { city() }
        func level() -> some View { Hold(Optional(1)) { v in VStack(alignment: .leading, spacing: 200) { MetalSelect("Priority", selection: v, options: [MetalSelectOption(1, label: "High"), MetalSelectOption(2, label: "Low"), MetalSelectOption(3, label: "Open"), MetalSelectOption(4, label: "Later")]); Text("level \(v.wrappedValue ?? 0)") } } }
        add("Keys", "select, two down, Return: level 3", use: false, click: CGPoint(x: 60, y: 16), keys: [125, 125, 36], shows: ["level 3"]) { level() }
        add("Keys", "select, o typed, Return: level 3", use: false, click: CGPoint(x: 60, y: 16), keys: [31, 36], shows: ["level 3"]) { level() }
        add("Keys", "select, one down, Escape: shut, still level 1", use: false, click: CGPoint(x: 60, y: 16), keys: [125, 53], shows: ["level 1"], lacks: ["Low"]) { level() }
        add("Keys", "select reached by Tab, three down in a row, Return: level 3", use: false, click: CGPoint(x: 300, y: 120), keys: [48, 125, 125, 125, 36], shows: ["level 3"]) { level().environment(\.metalKeyboardStops, true) }
        add("Keys", "date picker opened on 31 December, one right, Return: shut, 1 January", use: false, click: CGPoint(x: 100, y: 16), keys: [124, 36], shows: ["day 1 of 2027"]) { Hold(Optional(Date(timeIntervalSince1970: 1_798_700_000))) { v in VStack(alignment: .leading, spacing: 200) { MetalDatePicker("Due", selection: v); Text("day \(Calendar.current.component(.day, from: v.wrappedValue ?? .distantPast)) of \(String(Calendar.current.component(.year, from: v.wrappedValue ?? .distantPast)))") } } }
        add("Keys", "recent tags in a popover, o typed: harbour", use: false, click: CGPoint(x: 30, y: 14), keys: [31], shows: ["harbour"], lacks: ["crane"]) { Opened { open in MetalPopover("Tags", isPresented: open) { MetalButton("Open") { open.wrappedValue.toggle() } } content: { MetalTagCuePicker("Recent tags", recentTags: ["#harbour", "#crane", "#tide"]) { _ in } } } }
        // A row is 30 points high, and the first begins 12 under its trigger.
        add("Pointer", "select open, the pointer over its third row, Return: level 3", use: false, click: CGPoint(x: 60, y: 16), keys: [36], over: CGPoint(x: 60, y: 119), shows: ["level 3"]) { level() }
        add("Pointer", "select open, the pointer over its third row, one down, Return: level 4", use: false, click: CGPoint(x: 60, y: 16), keys: [125, 36], over: CGPoint(x: 60, y: 119), shows: ["level 4"]) { level() }
        add("Pointer", "menu open, the pointer over its second row: lit", use: false, click: CGPoint(x: 30, y: 14), over: CGPoint(x: 50, y: 85), shows: ["Duplicate", "Rename"]) { Opened { open in MetalButton("Open") { open.wrappedValue.toggle() }.metalMenu(isPresented: open, items: [MetalMenuItem("Duplicate") {}, MetalMenuItem("Rename") {}, MetalMenuItem("Archive", disabled: true) {}]) } }
        add("Pointer", "menu open, the pointer over its dim third row: none is lit", use: false, click: CGPoint(x: 30, y: 14), over: CGPoint(x: 50, y: 115), shows: ["Duplicate", "Rename"]) { Opened { open in MetalButton("Open") { open.wrappedValue.toggle() }.metalMenu(isPresented: open, items: [MetalMenuItem("Duplicate") {}, MetalMenuItem("Rename") {}, MetalMenuItem("Archive", disabled: true) {}]) } }
        add("Keys", "person cue, one down, Return: Grace", use: false, click: CGPoint(x: 10, y: 9), keys: [125, 36], shows: ["with Grace"]) { Hold("Ada") { v in VStack(alignment: .leading, spacing: 200) { MetalPersonCue(v.wrappedValue, choices: ["Ada", "Grace", "Linus"].map { MetalPersonCueChoice($0) }, label: "Person") { v.wrappedValue = $0; return true }; Text("with \(v.wrappedValue)") } } }
        // Read from right to left its edit key is at the left edge.
        add("Keys", "link cue, its edit key clicked, ok typed, Return: it says what an address needs", use: false, click: CGPoint(x: 7, y: 9), keys: [31, 40, 36], shows: ["Enter an absolute"]) { MetalLinkCue("https://example.com/plan", footprint: ["https://example.com/plan"], label: "Plan") { _ in true }.metalCuePresentation(.documentLine).environment(\.layoutDirection, .rightToLeft) }
        add("Keys", "combobox, its cross clicked: to nowhere", use: false, click: CGPoint(x: 222, y: 16), shows: ["to nowhere"]) { city("Lisbon") }
    }

    private static func menubars() {
        func menus(_ did: Binding<String>) -> [MetalMenubarMenu] {
            [MetalMenubarMenu("File", items: [MetalMenuItem("New canvas", icon: .board, shortcut: "⌘N") { did.wrappedValue = "new" }, MetalMenuItem("Open…", icon: .document, shortcut: "⌘O") { did.wrappedValue = "open" }, .separator, MetalMenuItem("Export…", icon: .download, shortcut: "⇧⌘E") {}]),
             MetalMenubarMenu("Edit", items: [MetalMenuItem("Undo", icon: .undo, shortcut: "⌘Z") { did.wrappedValue = "undo" }, MetalMenuItem("Redo", icon: .redo, shortcut: "⇧⌘Z") {}]),
             MetalMenubarMenu("Arrange", disabled: true, items: [MetalMenuItem("Nothing selected") {}]),
             MetalMenubarMenu("View", items: [MetalMenuItem("Show the grid", icon: .layout) {}])]
        }
        func bar() -> some View { Hold("nothing") { did in VStack(alignment: .leading, spacing: 12) { MetalMenubar("App", menus: menus(did)); Text("did \(did.wrappedValue)").padding(.top, 180) } } }
        add("Ordinary", "menu bar: three words and a dim one", use: false, shows: ["File", "Edit", "Arrange", "View"]) { bar() }
        add("Ordinary", "menu bar, File pressed: its menu, the word lifted", use: false, click: CGPoint(x: 20, y: 15), shows: ["New canvas", "Export"]) { bar() }
        for (what, s) in texts { add("Menu bar of menus", what) { MetalMenubar(s, menus: (0..<6).map { _ in MetalMenubarMenu(s, heading: s, items: [MetalMenuItem(s) {}]) }) } }
        add("Menu bar of menus", "none") { MetalMenubar("App", menus: []) }
        add("Menu bar of menus", "three of one name", shows: ["File"]) { MetalMenubar("App", menus: ["a", "b", "c"].map { MetalMenubarMenu("File", items: [MetalMenuItem($0) {}]) }) }
        add("Keys", "menu bar, File open, one right: Edit's menu", use: false, click: CGPoint(x: 20, y: 15), keys: [124], shows: ["Undo"], lacks: ["New canvas"]) { bar() }
        add("Keys", "menu bar, File open, two right past the dim one: View's menu", use: false, click: CGPoint(x: 20, y: 15), keys: [124, 124], shows: ["Show the grid"], lacks: ["Undo", "Nothing selected"]) { bar() }
        add("Keys", "menu bar, File open, two down, Return: did open", use: false, click: CGPoint(x: 20, y: 15), keys: [125, 125, 36], shows: ["did open"], lacks: ["New canvas"]) { bar() }
        add("Keys", "menu bar, File pressed twice: shut", use: false, click: CGPoint(x: 20, y: 15), then: CGPoint(x: 20, y: 15), lacks: ["New canvas"]) { bar() }
    }

    private static func navigations() {
        func site(width: CGFloat? = nil) -> some View {
            Hold("home") { at in VStack(alignment: .leading, spacing: 12) {
                MetalNavigationMenu("Site", items: [
                    MetalNavigationItem("Foundations", width: 300, links: [
                        MetalNavigationLink("Color & ink", description: "Inks, colorways and the signals.") { at.wrappedValue = "color" },
                        MetalNavigationLink("Typography", description: "The type roles every control uses.", active: true) { at.wrappedValue = "type" },
                        MetalNavigationLink("Motion", description: "Springs by mass, travel by the grid.") { at.wrappedValue = "motion" }]),
                    MetalNavigationItem("Components", columns: 2, width: width, links: [
                        MetalNavigationLink("Button", description: "Press-in caps.") { at.wrappedValue = "button" },
                        MetalNavigationLink("Field", description: "Text in a well.") { at.wrappedValue = "field" },
                        MetalNavigationLink("Select", description: "One of many, in a list.") { at.wrappedValue = "select" }]),
                    .link("Icons") { at.wrappedValue = "icons" }])
                Text("at \(at.wrappedValue)").padding(.top, 220) } }
        }
        add("Ordinary", "navigation: two sections and a link", use: false, shows: ["Foundations", "Components", "Icons"]) { site() }
        add("Ordinary", "navigation, Foundations clicked: its panel", use: false, click: CGPoint(x: 40, y: 15), shows: ["Typography", "travel by the grid"]) { site() }
        for (what, s) in texts { add("Navigation of panels", what) { MetalNavigationMenu(s, items: (0..<5).map { _ in MetalNavigationItem(s, columns: 2, links: [MetalNavigationLink(s, description: s) {}, MetalNavigationLink(s) {}]) }) } }
        add("Navigation of panels", "none, and a section with no links") { VStack(alignment: .leading) { MetalNavigationMenu("Site", items: []); MetalNavigationMenu("Site", items: [MetalNavigationItem("Empty", columns: -2, width: .nan, links: [])], delay: .nan, closeDelay: -1) } }
        add("Keys", "navigation, from Foundations to Components: one panel, two columns", use: false, click: CGPoint(x: 40, y: 15), then: CGPoint(x: 150, y: 15), shows: ["Button", "Text in a well"], lacks: ["Typography"]) { site(width: 420) }
        add("Keys", "navigation, a panel of the app's own", use: false, click: CGPoint(x: 30, y: 15), shows: ["A panel", "Harbour"]) { MetalNavigationMenu("Site", items: [.panel("Places") { VStack(alignment: .leading) { Text("A panel"); MetalNavigationLink("Harbour") {} }.frame(width: 200) }]) }
        add("Keys", "navigation by key: into the panel, two down, Return: at motion", use: false, click: CGPoint(x: 300, y: 200), keys: [48, 125, 125, 125, 36], shows: ["at motion"], lacks: ["Typography"]) { site().environment(\.metalKeyboardStops, true) }
        add("Pointer", "navigation, rested on: its panel", use: false, hover: CGPoint(x: 40, y: 15), shows: ["Typography"]) { site() }
    }
}


// MARK: tables, cards and panes

extension Break {
    static func structure() {
        let field = CGPoint(x: 60, y: 12)

        // Table. Its labels are 32 tall and its rows 40; with checkboxes the first column starts 40 in.
        func trips(_ rows: [Trip], sort: Binding<MetalTableSort?>? = nil, chosen: Binding<Set<String>>? = nil) -> some View {
            MetalTable("Trips", columns: tripColumns, rows: rows, sort: sort, defaultSort: MetalTableSort("Place"), selection: chosen, empty: "No trips yet.").frame(width: 320)
        }
        add("Ordinary", "table, sorted by place, one row chosen", use: false, shows: ["Trips", "Lisbon", "31"]) { Hold(Set(["kyo"])) { v in trips(Trip.all, chosen: v) } }
        add("Ordinary", "table with nothing in it", use: false, shows: ["PLACE", "No trips yet"]) { Hold(Set<String>()) { v in trips([], chosen: v) } }
        add("Ordinary", "table read from right to left", use: false, shows: ["Lisbon"]) { Hold(Set(["kyo"])) { v in trips(Trip.all, chosen: v) }.environment(\.layoutDirection, .rightToLeft) }
        for (what, s) in texts { add("Table", what) { Hold(Set(["a"])) { v in MetalTable(s, columns: [MetalTableColumn(s, sortBy: { (t: Trip) in t.place }, value: { (t: Trip) in t.place }), MetalTableColumn("Days", align: .end, value: { (t: Trip) in "\(t.days)" })], rows: [Trip(id: "a", place: s, days: 3, notes: 1), Trip(id: "b", place: "Oslo", days: 12, notes: 2)], selection: v, empty: s) } } }
        add("Table", "ten columns in a narrow place: it scrolls") { MetalTable("Wide", columns: (0..<10).map { n in MetalTableColumn("Column \(n)", value: { (t: Trip) in t.place }) }, rows: Trip.all) }
        add("Alike", "table with columns", shows: ["Harbour", "Crane", "Anchor"]) { MetalTable("Places", columns: [MetalTableColumn("Name", sortBy: { (a: Alike) in a.name }, value: { (a: Alike) in a.name }), MetalTableColumn("Name", value: { (_: Alike) in "x" })], rows: ["Harbour", "Crane", "Anchor"].map { Alike(name: $0) }) }
        for (what, clicks, says) in [("once", false, "Place up"), ("twice", true, "Place down")] {
            let label = CGPoint(x: 24, y: 46)
            add("Pointer", "table's first label clicked \(what)", use: false, click: label, then: clicks ? label : nil, shows: [says]) {
                Hold(MetalTableSort?.none) { v in VStack(alignment: .leading, spacing: 12) { trips(Trip.all, sort: v); Text("\(v.wrappedValue?.column ?? "none") \(v.wrappedValue?.direction == .descending ? "down" : "up")") } }
            }
        }
        // By days: the two with no number of days stay last both ways, so the last row drawn is one of them.
        add("Ordinary", "table sorted by a number two rows haven't got: they are last", use: false, shows: ["Nowhere"]) { MetalTable("Trips", columns: [MetalTableColumn("Place", value: { (t: Trip) in t.place }), MetalTableColumn("Days", align: .end, sortBy: { (t: Trip) in t.days }, value: { (t: Trip) in t.days.isFinite ? "\(Int(t.days))" : "–" })], rows: [Trip(id: "x", place: "Nowhere", days: .nan, notes: 0)] + Trip.all + [Trip(id: "y", place: "Somewhere", days: .nan, notes: 0)], defaultSort: MetalTableSort("Days", .descending)) }

        // Card.
        let trip = "Trip to Lisbon", line = "14 notes, 3 photos, a tram map."
        add("Ordinary", "card with a picture and two actions, chosen", use: false, shows: ["Lisbon", "Choose", "Share"]) { MetalCard(trip, description: line, selected: true).media { LinearGradient(colors: [.orange, .brown], startPoint: .topLeading, endPoint: .bottomTrailing) }.actions { MetalButton("Choose", size: .compact) {}; MetalButton("Share", icon: .share, size: .compact) {} }.onOpen {}.frame(width: 240) }
        add("Ordinary", "card that goes nowhere", use: false, shows: ["Packing list"]) { MetalCard("Packing list", description: "This card goes nowhere, so it stays still.").frame(width: 240) }
        add("Ordinary", "card whose picture has no address: the well, and its place kept", use: false, shows: ["Lisbon"]) { MetalCard(trip, description: line).media { MetalCardPicture(nil, label: "Lisbon") }.frame(width: 240) }
        for (what, s) in texts { add("Card that opens", what) { MetalCard(s, description: s) { Text(s) }.media { Color.gray }.actions { MetalButton(s, size: .compact) {}; MetalButton("Share", size: .compact) {} }.onOpen {} } }
        add("Typing", "a click on a card opens it and leaves the caret in the field", use: false, click: field, then: CGPoint(x: 200, y: 60), keys: [31, 40], shows: ["pressed 1", "typed ok"], ring: false) { Pressed { hit in MetalCard(trip, description: line).onOpen(hit) } }
        add("Typing", "a click on a card's own button doesn't open it", use: false, click: CGPoint(x: 46, y: 86), shows: ["pressed 0"]) { Pressed(typing: false) { hit in MetalCard(trip, description: line).actions { MetalButton("Choose", size: .compact) {} }.onOpen(hit) } }
        add("Tab", "a card, then Space", use: false, click: field, keys: [48, 49], shows: ["pressed 1"], ring: true) { Pressed { hit in MetalCard(trip, description: line).onOpen(hit) }.environment(\.metalKeyboardStops, true) }

        // Accordion. A shut header is 40 tall.
        func sections(_ open: Binding<Set<String>>, multiple: Bool = false) -> some View {
            MetalAccordionGroup(expanded: open, sections: [MetalAccordionSection("export", title: "Export options"), MetalAccordionSection("sharing", title: "Sharing"), MetalAccordionSection("billing", title: "Billing (owners only)", disabled: true)], multiple: multiple) { value in Text("Inside \(value)") }.frame(width: 300)
        }
        add("Ordinary", "accordion, its first section open, its last disabled", use: false, shows: ["Inside export", "Sharing", "Billing"], lacks: ["Inside sharing"]) { Hold(Set(["export"])) { v in sections(v) } }
        add("Ordinary", "accordion read from right to left", use: false, shows: ["Inside export"]) { Hold(Set(["export"])) { v in sections(v) }.environment(\.layoutDirection, .rightToLeft) }
        for (what, s) in texts { add("Accordion group", what) { Hold(Set([1])) { v in MetalAccordionGroup(expanded: v, sections: [MetalAccordionSection(1, title: s), MetalAccordionSection(2, title: s)], multiple: true) { _ in Text(s) } } } }
        add("Alike", "accordion: three sections with one value", shows: ["Harbour", "Crane", "Anchor"]) { Hold(Set<Int>()) { v in MetalAccordionGroup(expanded: v, sections: ["Harbour", "Crane", "Anchor"].map { MetalAccordionSection(1, title: $0) }) { _ in Text("same") } } }
        for (what, multiple, lacks) in [("one at a time: the first shuts", false, ["Inside export"]), ("several at a time: the first stays", true, [String]())] {
            add("Pointer", "accordion, \(what)", use: false, click: CGPoint(x: 60, y: 90), shows: ["Inside sharing"], lacks: lacks) { Hold(Set(["export"])) { v in sections(v, multiple: multiple) } }
        }
        add("Pointer", "accordion, its disabled section clicked: nothing opens", use: false, click: CGPoint(x: 60, y: 100), lacks: ["Inside billing"]) { Hold(Set<String>()) { v in sections(v) } }
        add("Tab", "an accordion's second header, then Space", use: false, click: field, keys: [48, 48, 49], shows: ["Inside sharing"], ring: true) { Hold(Set<String>()) { v in UnderAField { sections(v) } }.environment(\.metalKeyboardStops, true) }

        // Split pane, 320 wide: a share of 30 puts the line at 96, and one step of the keys is 2.5.
        func panes(_ size: Binding<Double>, axis: Axis = .horizontal, collapsible: Bool = false) -> some View {
            VStack(alignment: .leading, spacing: 12) {
                MetalSplitPane("Resize", axis: axis, size: size, min: 20, max: 70, collapsible: collapsible) { Text("Notes").padding(8) } second: { Text("Detail").padding(8) }.frame(width: 320, height: 160)
                Text("at \(Int(size.wrappedValue.rounded()))")
            }
        }
        add("Ordinary", "split pane", use: false, shows: ["Notes", "Detail", "at 30"]) { Hold(30.0) { v in panes(v) } }
        add("Ordinary", "split pane, one over the other", use: false, shows: ["Notes", "Detail"]) { Hold(50.0) { v in panes(v, axis: .vertical) } }
        add("Ordinary", "split pane, its first pane shut", use: false, shows: ["Detail"], lacks: ["Notes"]) { Hold(0.0) { v in panes(v, collapsible: true) } }
        for (what, n) in numbers { add("Split pane", what) { MetalSplitPane("Resize", size: .constant(n), defaultSize: n, min: n, max: n) { Text("Notes") } second: { Text("Detail") }.frame(height: 160) } }
        let drags: [(String, LayoutDirection, Double, Double, Bool, String)] = [("to the middle of the right half", .leftToRight, 96.0, 192.0, false, "at 60"), ("right to left", .rightToLeft, 224.0, 128.0, false, "at 60"), ("near where it began: the detent", .leftToRight, 96.0, 103.0, false, "at 30"), ("under its minimum: back to it", .leftToRight, 96.0, 20.0, false, "at 20"), ("nearly shut: it shuts", .leftToRight, 96.0, 20.0, true, "at 0")]
        for (what, way, from, to, collapsible, ends) in drags {
            add("Pointer", "split pane dragged \(what)", use: false, click: CGPoint(x: from, y: 30), drag: CGPoint(x: to, y: 30), shows: [ends], ring: false) { Hold(30.0) { v in panes(v, collapsible: collapsible) }.environment(\.layoutDirection, way) }
        }
        add("Keys", "split pane clicked, two right: two steps and a ring", use: false, click: CGPoint(x: 96, y: 30), keys: [124, 124], shows: ["at 35"], ring: true) { Hold(30.0) { v in panes(v) } }

        // Scroll area, 300 by 160 over forty lines.
        func forty(_ seen: Binding<Double>) -> some View {
            VStack(alignment: .leading, spacing: 12) { MetalScrollArea("Lines", onScroll: { seen.wrappedValue = Double($0) }) { Lines(count: 40) }.frame(width: 300, height: 160); Text(seen.wrappedValue > 0 ? "scrolled" : "at the top") }
        }
        add("Ordinary", "scroll area at its top: only the lower edge fades", use: false, shows: ["Line 1", "at the top"], lacks: ["Line 40"]) { Hold(0.0) { v in forty(v) } }
        add("Ordinary", "scroll area with two lines: no fade, no bar", use: false, shows: ["Line 1", "Line 2"]) { MetalScrollArea { Lines(count: 2) }.frame(width: 300, height: 160) }
        add("Ordinary", "scroll area with nothing in it", use: false) { MetalScrollArea { EmptyView() }.frame(width: 300, height: 160) }
        add("Scroll area", "one long word, round corners") { MetalScrollArea(word, radius: 24) { Text(word) }.frame(height: 80) }
        add("Pointer", "scroll area, its thumb dragged to the end", use: false, click: CGPoint(x: 294, y: 12), drag: CGPoint(x: 294, y: 158), hover: CGPoint(x: 294, y: 12), shows: ["Line 40", "scrolled"]) { Hold(0.0) { v in forty(v) } }
        add("Pointer", "scroll area, pressed beside its thumb, low down", use: false, click: CGPoint(x: 294, y: 156), hover: CGPoint(x: 294, y: 156), shows: ["Line 40", "scrolled"]) { Hold(0.0) { v in forty(v) } }
        add("Tab", "scroll area, then Space eight times: its end, and a ring", use: false, click: field, keys: [48] + Array(repeating: 49, count: 8), shows: ["Line 40"], ring: true) { Hold(0.0) { v in UnderAField { forty(v) } }.environment(\.metalKeyboardStops, true) }

        // Skeleton.
        add("Ordinary", "skeleton of a note", use: false) { HStack(alignment: .top, spacing: 12) { MetalSkeletonCircle(); VStack(alignment: .leading, spacing: 8) { MetalSkeleton(width: 72); MetalSkeletonText(lines: 3) } }.frame(width: 300) }
        for (what, n) in numbers { add("Skeleton circle", what) { MetalSkeletonCircle(size: n) } }
        for (what, c) in counts { add("Skeleton lines", what) { MetalSkeletonText(lines: c, width: 200) } }
        for (what, s) in texts { add("Skeleton swap", what) { MetalSkeletonSwap(loading: true, label: s) { Text(s) } fallback: { MetalSkeletonText(lines: 2) } } }
        add("Ordinary", "skeleton whose words arrive", use: false, shows: ["Arrived"]) { Later("", "Arrived") { now in MetalSkeletonSwap(loading: now.isEmpty) { Text(now) } fallback: { MetalSkeletonText(lines: 2) }.frame(width: 300) } }
        add("Ordinary", "content that was never waited for", use: false, shows: ["Here"]) { MetalSkeletonSwap(loading: false) { Text("Here") } fallback: { MetalSkeletonText(lines: 2) } }
    }
}

private struct Trip: Identifiable {
    let id: String
    let place: String
    let days: Double
    let notes: Int
    static let all = [Trip(id: "lis", place: "Lisbon", days: 5, notes: 14), Trip(id: "por", place: "Porto", days: 2, notes: 6), Trip(id: "kyo", place: "Kyoto", days: 9, notes: 31), Trip(id: "osl", place: "Oslo", days: 3, notes: 4), Trip(id: "mex", place: "Mexico City", days: 7, notes: 22)]
}

private let tripColumns: [MetalTableColumn<Trip>] = [
    MetalTableColumn("Place", sortBy: { $0.place }, value: { $0.place }),
    MetalTableColumn("Days", align: .end, sortBy: { $0.days }, value: { "\(Int($0.days))" }),
    MetalTableColumn("Notes", align: .end, sortBy: { $0.notes }, value: { "\($0.notes)" }),
]


// MARK: places

/// A sidebar with the docs page's places, in its own height.
private struct Sided: View {
    let sections: [MetalSidebarSection]
    let header: [MetalSidebarItem]
    @State private var here: String?
    @State private var rail: Bool
    init(_ here: String? = "notes", collapsed: Bool = false, header: [MetalSidebarItem] = [], sections: [MetalSidebarSection]) {
        self.sections = sections
        self.header = header
        _here = State(initialValue: here)
        _rail = State(initialValue: collapsed)
    }
    var body: some View {
        HStack(alignment: .top, spacing: 0) {
            MetalSidebar("Spaces", selection: $here, sections: sections, header: header, collapsed: $rail)
            Text("at \(here ?? "nowhere")").padding(8)
        }
    }
}

private let spaces = [
    MetalSidebarSection("Spaces", items: [MetalSidebarItem("board", "Board", icon: .board), MetalSidebarItem("notes", "Notes", icon: .note, count: 12), MetalSidebarItem("regions", "Regions", icon: .region)]),
    MetalSidebarSection("Kept", items: [MetalSidebarItem("pinned", "Pinned", icon: .pin), MetalSidebarItem("shared", "Shared with me", icon: .share), MetalSidebarItem("trash", "Trash", icon: .trash, disabled: true)]),
]
/// No titles: the rows' middles are 24, 58 and 92 from the top.
private let bare = [MetalSidebarSection(items: spaces[0].items)]

/// A place with a sheet over it, and words under it that say whether the sheet is open.
private struct Sheeted<C: View>: View {
    let title: String?
    let words: String?
    let edge: MetalSheetEdge
    let size: CGSize
    let content: C
    @State private var shown = true
    init(_ title: String? = "Share", words: String? = "Anyone with the link can view.", edge: MetalSheetEdge = .bottom, size: CGSize = CGSize(width: 300, height: 190), @ViewBuilder content: () -> C) {
        self.title = title; self.words = words; self.edge = edge; self.size = size; self.content = content()
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Color.gray.opacity(0.2).frame(width: size.width, height: size.height)
                .overlay(alignment: .topLeading) { Text("The canvas behind").padding(8) }
                .metalSheet(title, description: words, isPresented: $shown, edge: edge) { content }
            Text(shown ? "sheet open" : "sheet shut")
        }
    }
}

extension Break {
    static func places() {
        let field = CGPoint(x: 60, y: 12), rest = CGPoint(x: 150, y: 150)
        let search = [MetalSidebarItem("search", "Search", icon: .search) {}]

        // Sidebar. Compare with the docs page's first bench: 380 tall, Notes current.
        add("Ordinary", "sidebar: Notes current, its count, Trash dimmed", use: false, shows: ["Search", "Board", "Notes", "12", "Shared with me", "Collapse"], ring: false) { Sided(header: search, sections: spaces).frame(height: 380) }
        add("Ordinary", "sidebar as a rail: glyphs where they were, no words", use: false, lacks: ["Board", "Search", "Collapse"]) { Sided(collapsed: true, header: search, sections: spaces).frame(height: 380) }
        add("Ordinary", "sidebar read from right to left", use: false, shows: ["Notes", "12"]) { Sided(header: search, sections: spaces).frame(height: 380).environment(\.layoutDirection, .rightToLeft) }
        add("Ordinary", "sidebar in a short place: the key at the foot is there, the sections are cut above it", use: false, shows: ["Search", "Collapse"]) { Sided(header: search, sections: spaces).frame(height: 200) }
        add("Pointer", "sidebar, its third item clicked: regions, no ring", use: false, click: CGPoint(x: 90, y: 92), shows: ["at regions"], ring: false) { Sided(sections: bare).frame(height: 200) }
        add("Pointer", "a rail under the pointer: the name beside the third glyph", use: false, hover: CGPoint(x: 26, y: 92), shows: ["Regions"]) { Sided(collapsed: true, sections: bare).frame(height: 200) }
        add("Tab", "sidebar, its second item, Space: notes", use: false, click: field, keys: [48, 48, 49], shows: ["at notes"], ring: true) { UnderAField { Sided("board", sections: bare).frame(height: 200) }.environment(\.metalKeyboardStops, true) }
        add("Alike", "sidebar: one id, one highlight", shows: ["Harbour", "Crane", "Anchor"]) { Sided("same", sections: [MetalSidebarSection("Places", items: [MetalSidebarItem("same", "Harbour", icon: .board), MetalSidebarItem("same", "Crane", icon: .note)]), MetalSidebarSection("More", items: [MetalSidebarItem("same", "Anchor", icon: .pin)])]).frame(height: 300) }
        for (what, s) in texts { add("Sidebar from data", what) { Sided(s, header: search, sections: [MetalSidebarSection(s, items: [MetalSidebarItem(s, s, icon: .note, count: 3), MetalSidebarItem("b", s, icon: .pin)]), MetalSidebarSection(s, items: [])]).frame(height: 300) } }
        for (what, c) in counts { add("Sidebar count", what) { Sided("a", sections: [MetalSidebarSection("Places", items: [MetalSidebarItem("a", "Shared with me", icon: .share, count: c)])]).frame(height: 200) } }
        add("Sidebar from data", "none") { Sided(nil, sections: []).frame(height: 200) }

        // Sheet. The first is a window of 600 by 400 at half its size, so the scrim shows beside the 380 wide sheet.
        add("Ordinary", "sheet beside the work: 380 wide, rounded on its inner edge, Done at the foot", use: false, hover: rest, shows: ["Done"]) {
            Sheeted("Region", words: "Trip to Lisbon · 14 notes, 3 photos.", edge: .trailing, size: CGSize(width: 600, height: 400)) { MetalSwitch("Show on the canvas", isOn: .constant(true), showsLabel: true); Spacer(); MetalButton("Done") {} }
                .scaleEffect(0.5, anchor: .topLeading).frame(width: 300, height: 215, alignment: .topLeading)
        }
        add("Ordinary", "sheet from below: a grip, as tall as what is in it", use: false, hover: rest, shows: ["Share", "Done", "sheet open"]) { Sheeted { MetalButton("Done") {} } }
        add("Ordinary", "sheet read from right to left: it stands at the left", use: false, hover: rest, shows: ["Region"]) { Sheeted("Region", edge: .trailing) { MetalButton("Done") {} }.environment(\.layoutDirection, .rightToLeft) }
        add("Pointer", "sheet, a click on the scrim: shut", use: false, click: CGPoint(x: 150, y: 10), shows: ["sheet shut", "The canvas behind"], lacks: ["Share"]) { Sheeted { MetalButton("Done") {} } }
        add("Pointer", "sheet pulled down past half-way: shut", use: false, click: CGPoint(x: 200, y: 175), drag: CGPoint(x: 200, y: 330), shows: ["sheet shut"], lacks: ["Share"]) { Sheeted { MetalButton("Done") {} }.metalReduceMotion() }
        add("Pointer", "sheet pulled a little: it goes home", use: false, click: CGPoint(x: 200, y: 175), drag: CGPoint(x: 200, y: 190), shows: ["sheet open", "Share"]) { Sheeted { MetalButton("Done") {} }.metalReduceMotion() }
        add("Keys", "sheet, (Escape): shut", use: false, click: CGPoint(x: 200, y: 175), keys: [53], shows: ["sheet shut"], lacks: ["Share"]) { Sheeted { MetalButton("Done") {} }.metalReduceMotion() }
        add("Ordinary", "sheet from below with sixty lines: 85% of its place, and it scrolls", use: false, hover: rest, shows: ["Share", "Line 1"], lacks: ["Line 40"]) { Sheeted { Lines(count: 60) } }
        for (what, s) in texts { add("Sheet", what) { Sheeted(s, words: s) { Text(s) } } }
        for (what, s) in texts { add("Sheet beside", what) { Sheeted(s, words: s, edge: .trailing) { Text(s) } } }

        // Pagination. Each key is 28 wide or a little more: with a pad of 3, Previous ends at 33 and the pages follow.
        add("Ordinary", "pagination: page 1 of 12", use: false, shows: ["1", "2", "12"], ring: false) { Hold(1) { v in MetalPagination(page: v, count: 12) } }
        add("Ordinary", "pagination: page 6 of 12, folded on both sides", use: false, shows: ["5", "6", "7", "12"], lacks: ["3", "9"]) { Hold(6) { v in MetalPagination(page: v, count: 12) } }
        add("Ordinary", "pagination: a gap of one page shows the page", use: false, shows: ["2", "3", "4", "5", "6"]) { Hold(4) { v in MetalPagination(page: v, count: 7) } }
        add("Ordinary", "pagination read from right to left, disabled", use: false) { Hold(2) { v in MetalPagination(page: v, count: 5) }.disabled(true).environment(\.layoutDirection, .rightToLeft) }
        add("Pointer", "pagination, Next clicked at page 2 of 3: page 3, no ring", use: false, click: CGPoint(x: 132, y: 17), shows: ["page 3"], ring: false) { Hold(2) { v in VStack(alignment: .leading, spacing: 12) { MetalPagination(page: v, count: 3); Text("page \(v.wrappedValue)") } } }
        add("Pointer", "pagination told of page 99 of 3, its 3 clicked: page 3", use: false, click: CGPoint(x: 103, y: 17), shows: ["page 3"]) { Hold(99) { v in VStack(alignment: .leading, spacing: 12) { MetalPagination(page: v, count: 3); Text("page \(v.wrappedValue)") } } }
        // Tab goes to Previous, 1, 2, 3, then Next. Next ends on page 3 and hands the keyboard to it.
        add("Tab", "pagination, Next from page 2 of 3, Space: page 3, ringed", use: false, click: field, keys: [48, 48, 48, 48, 48, 49], shows: ["page 3"], ring: true) { Hold(2) { v in UnderAField { MetalPagination(page: v, count: 3); Text("page \(v.wrappedValue)") } }.environment(\.metalKeyboardStops, true) }
        for (what, c) in counts { add("Pagination siblings", what) { Hold(50) { v in MetalPagination(page: v, count: 100, siblings: c) } } }

        // Breadcrumbs.
        let trip = ["Spaces", "Travel", "2026", "Lisbon", "Day two", "Photos", "Tram 28"]
        add("Ordinary", "breadcrumbs, seven levels: the first, the fold, the last two", use: false, shows: ["Spaces", "Photos", "Tram 28"], lacks: ["Travel", "Lisbon"]) { MetalBreadcrumbs(path: trip) { _ in } }
        add("Ordinary", "breadcrumbs, four levels with room: all four", use: false, shows: ["Spaces", "Travel", "2026", "Lisbon"]) { MetalBreadcrumbs(path: Array(trip.prefix(4))) { _ in } }
        add("Ordinary", "breadcrumbs, four levels in a narrow place: Travel folded", use: false, shows: ["Spaces", "Lisbon"], lacks: ["Travel"]) { MetalBreadcrumbs(path: Array(trip.prefix(4))) { _ in }.frame(width: 170, alignment: .leading) }
        add("Ordinary", "breadcrumbs, a level deeper a moment later: it is there", use: false, hover: CGPoint(x: 10, y: 100), shows: ["Travel", "2026"]) { Later("", "2026") { last in MetalBreadcrumbs(path: ["Spaces", "Travel"] + (last.isEmpty ? [] : [last])) { _ in } } }
        add("Ordinary", "breadcrumbs read from right to left", use: false, shows: ["Spaces", "Tram 28"]) { MetalBreadcrumbs(path: trip) { _ in }.environment(\.layoutDirection, .rightToLeft) }
        add("Pointer", "breadcrumbs, the first clicked: level 0, no ring", use: false, click: CGPoint(x: 16, y: 11), shows: ["level 0"], ring: false) { Hold(9) { v in VStack(alignment: .leading, spacing: 12) { MetalBreadcrumbs(path: trip) { v.wrappedValue = $0 }; Text("level \(v.wrappedValue)") } } }
        add("Tab", "breadcrumbs, the fold, Space, two down, Space: level 2", use: false, click: field, keys: [48, 48, 49, 125, 125, 49], shows: ["level 2"]) { Hold(9) { v in UnderAField { Text("level \(v.wrappedValue)"); MetalBreadcrumbs(path: trip) { v.wrappedValue = $0 } } }.environment(\.metalKeyboardStops, true) }
        add("Alike", "breadcrumbs", shows: ["Harbour", "Crane", "Anchor"]) { MetalBreadcrumbs(items: ["Harbour", "Crane", "Anchor"].map { MetalCrumb("same", $0) }) { _ in } }

        // Avatar.
        add("Ordinary", "avatars: three sizes, here, away and offline", use: false) { HStack(spacing: 16) { MetalAvatar(name: "Ana Rocha", size: .large, presence: .live); MetalAvatar(name: "Chen Wei", presence: .waiting); MetalAvatar(name: "Dara Lin", presence: .off); MetalAvatar(name: "Eli Park", size: .small) } }
        add("Ordinary", "avatar with a photo that isn't there: DL stays", use: false, hover: CGPoint(x: 200, y: 100), shows: ["DL"]) { MetalAvatar(name: "Dara Lin", photo: URL(fileURLWithPath: "/nowhere/dara.png"), size: .large) }
        add("Ordinary", "avatar with a photo: no letters through it", use: false, lacks: ["AR"]) { MetalAvatar(name: "Ana Rocha", image: Image(nsImage: NSImage(size: NSSize(width: 64, height: 32), flipped: false) { NSColor.orange.setFill(); $0.fill(); return true }), size: .large, presence: .live) }
        add("Ordinary", "initials: a family, flags, two Arabic letters apart, Hebrew, one word, a mark before the name", use: false) { VStack(alignment: .leading, spacing: 8) { HStack { MetalAvatar(name: "👩‍👩‍👧‍👦 Rocha", size: .large); MetalAvatar(name: "🏳️‍🌈 🇵🇹"); MetalAvatar(name: "محمد علي", size: .large) }; HStack { MetalAvatar(name: "דנה לוי", size: .large); MetalAvatar(name: "Zoë"); MetalAvatar(name: "\u{200F}محمد"); MetalAvatar(name: "ßa ǆ") } } }
        let people = ["Ana Rocha", "Ben Okafor", "Chen Wei", "Dara Lin", "Eli Park", "Fay Moss", "Gus Hale"].map { MetalAvatarPerson($0) }
        add("Ordinary", "seven people, room for five: four and +3", use: false, shows: ["+3"]) { MetalAvatarGroup("Shared with", people: people, max: 5) }
        add("Pointer", "the same under the pointer: spread", use: false, hover: CGPoint(x: 40, y: 16), shows: ["+3"]) { MetalAvatarGroup("Shared with", people: people, max: 5) }
        for (what, c) in counts { add("Avatar group, room for", what) { MetalAvatarGroup("Shared with", people: people, max: c) } }
        add("Avatar group", "one name three times, a thousand more, nobody") { VStack(alignment: .leading) { MetalAvatarGroup("Same", people: ["Ana", "Ana", "Ana"].map { MetalAvatarPerson($0) }); MetalAvatarGroup("Many", people: (0..<1_003).map { MetalAvatarPerson("P \($0)") }); MetalAvatarGroup("None", people: []) } }

        // Alert dialog: the question without the system's sheet, which the tool can't show.
        add("Ordinary", "a question: its words 4 under its title, Cancel ringed", use: false, hover: CGPoint(x: 10, y: 200), shows: ["Cancel", "Delete regions"], ring: true) { MetalAlertQuestion(title: "Delete 3 regions?", message: "Their notes move to the past, where you can bring them back for 30 days.", isPresented: .constant(true), confirm: "Delete regions", role: .destructive, cancel: "Cancel", hold: false, onConfirm: {}) }
        add("Keys", "a question, Space on Cancel: shut and nothing done", use: false, click: CGPoint(x: 500, y: 300), keys: [49], shows: ["shut", "done 0"]) { Hold(0) { hits in Hold(true) { open in VStack(alignment: .leading, spacing: 12) { Text(open.wrappedValue ? "asked" : "shut"); Text("done \(hits.wrappedValue)"); MetalAlertQuestion(title: "Delete it?", message: "It can't be brought back.", isPresented: open, confirm: "Delete", role: .destructive, cancel: "Cancel", hold: false, onConfirm: { hits.wrappedValue += 1 }) } } } }
        for (what, s) in texts { add("Alert dialog", what) { MetalAlertQuestion(title: s, message: s, isPresented: .constant(true), confirm: s, role: nil, cancel: s, hold: true, onConfirm: {}) } }
    }
}

// MARK: frosted icons

extension Break {
    static func frosted() {
        let all = MetalFrostedIconName.allCases, tones = MetalFrostedTone.all
        func tray<V: View>(@ViewBuilder _ icons: () -> V) -> some View {
            LazyVGrid(columns: Array(repeating: GridItem(.fixed(48), spacing: 16), count: 5), alignment: .leading, spacing: 6) { icons() }.frame(width: 304)
        }
        // Twenty to a picture, held still. The web's are in the frosted gallery, in the same order.
        for (what, pose) in [("at rest", MetalFrostedPose.rest), ("hovered", .hover), ("pressed", .press), ("selected", .selected)] {
            for page in 0..<((all.count + 19) / 20) {
                add("Frosted icons", "\(what), \(page + 1)", use: false) { tray { ForEach(Array(all.dropFirst(page * 20).prefix(20)), id: \.self) { MetalFrostedIcon($0, size: 48, pose: pose) } } }
            }
        }
        add("Frosted icons", "thirteen tones", use: false) { tray { ForEach(tones.indices, id: \.self) { MetalFrostedIcon(.folder, size: 48, tone: tones[$0].tone) } } }
        add("Frosted icons", "thirteen tones, selected", use: false) { tray { ForEach(tones.indices, id: \.self) { MetalFrostedIcon(.folder, size: 48, tone: tones[$0].tone, pose: .selected) } } }
        add("Frosted icons", "a tone of its own, and a blue ground", use: false) { HStack(spacing: 24) { MetalFrostedIcon(.launch, size: 96, tone: MetalFrostedTone(back: (0xFF6F3C, 0x9B1D1D), mark: (0x3A1010, 0x1A0505))); MetalFrostedIcon(.launch, size: 96, ground: .blue) } }
        add("Frosted icons", "32, 48 and 96 points", use: false) { HStack(alignment: .bottom, spacing: 24) { MetalFrostedIcon(.music, size: 32); MetalFrostedIcon(.music, size: 48); MetalFrostedIcon(.music, size: 96) } }
        add("Frosted icons", "enabled beside disabled, selected beside both", use: false) { HStack(spacing: 24) { MetalFrostedIcon(.alarm, size: 48); MetalFrostedIcon(.alarm, size: 48).disabled(true); MetalFrostedIcon(.alarm, size: 48, selected: true).disabled(true); MetalFrostedIcon(.alarm, size: 48, pose: .disabled) } }
        for (what, n) in numbers { add("Frosted icon", "size \(what)") { MetalFrostedIcon(.folder, size: n) } }
        add("Frosted icon", "no size", use: false) { HStack(spacing: 0) { MetalFrostedIcon(.folder, size: 0); Text("beside it") } }
        add("Frosted icon", "a blank spoken name") { MetalFrostedIcon(.folder, size: 48, accessibilityLabel: " ") }
        // Live: run these with a few --settle times to see the way there. Music's record makes one and a half turns, replay's arrow one.
        for name in [MetalFrostedIconName.play, .music, .replay, .folder, .stickers] {
            add("Frosted icon", "\(name.rawValue) in a button, clicked once: selected", use: false, click: CGPoint(x: 24, y: 24)) { Hold(false) { on in Button { on.wrappedValue.toggle() } label: { MetalFrostedIcon(name, size: 48, selected: on.wrappedValue) }.buttonStyle(.plain) } }
            add("Frosted icon", "\(name.rawValue) in a button, clicked twice: at rest again", use: false, click: CGPoint(x: 24, y: 24), then: CGPoint(x: 24, y: 24)) { Hold(false) { on in Button { on.wrappedValue.toggle() } label: { MetalFrostedIcon(name, size: 48, selected: on.wrappedValue) }.buttonStyle(.plain) } }
        }
        add("Frosted icon", "clicked with less motion: selected at once", use: false, click: CGPoint(x: 24, y: 24)) { Hold(false) { on in Button { on.wrappedValue.toggle() } label: { MetalFrostedIcon(.folder, size: 48, selected: on.wrappedValue) }.buttonStyle(.plain).metalReduceMotion() } }
    }
}

// MARK: the last four

extension Break {
    static func last() {
        // Folder. Its cards rise past its own box, so the tries that open it leave room above.
        let peeks = [
            MetalFolderPeek(id: "poster", fill: LinearGradient(colors: [.orange, .red], startPoint: .topLeading, endPoint: .bottomTrailing)),
            MetalFolderPeek(id: "type", fill: Color.blue, link: true),
            MetalFolderPeek(id: "night", fill: Color.black),
        ]
        add("Ordinary", "folder at rest, three cards", use: false, shows: ["poster refs", "3 BLOCKS"]) { MetalFolder("poster refs", count: 3, peeks: peeks) }
        add("Ordinary", "folder under the pointer: its cards fan and its flap tips", use: false, hover: CGPoint(x: 110, y: 150), shows: ["poster refs"]) { MetalFolder("poster refs", count: 3, peeks: peeks, hue: .violet) }
        add("Ordinary", "folder open", use: false, shows: ["poster refs"]) { MetalFolder("poster refs", count: 3, peeks: peeks, hue: .amber, open: true).padding(.top, 60) }
        add("Ordinary", "folder open, the front slot held empty", use: false) { MetalFolder("poster refs", count: 3, peeks: peeks + [MetalFolderPeek(id: "photo", fill: Color.yellow, waiting: true)], hue: .green, open: true).padding(.top, 60) }
        add("Ordinary", "folder with nothing in it", use: false, shows: ["0 BLOCKS"]) { MetalFolder("Later", count: 0, hue: .blue) }
        add("Ordinary", "folder a block has just landed in: shut, and one more", use: false, shows: ["4 BLOCKS"]) { Landing(peeks: peeks) }
        add("Tab", "folder, then Return: pressed 1, its cards fanned and a ring", use: false, click: CGPoint(x: 60, y: 12), keys: [48, 36], shows: ["pressed 1"], ring: true) { Pressed { hit in MetalFolder("poster refs", count: 3, peeks: peeks, onUnfold: hit) } above: { Color.clear.frame(width: 1, height: 70) }.environment(\.metalKeyboardStops, true) }
        for (what, s) in texts { add("Folder", what) { MetalFolder(s, count: 3, peeks: peeks) {} } }
        for (what, c) in counts { add("Folder count", what) { MetalFolder("poster refs", count: c, peeks: peeks, landed: c) {} } }
        var nine: [MetalFolderPeek] = []
        for turn in 0..<9 { nine.append(MetalFolderPeek(id: turn > 6 ? "same" : "\(turn)", fill: Color(hue: Double(turn) / 9, saturation: 0.6, brightness: 0.9))) }
        let crowd = nine
        add("Folder", "nine cards, the front two with one id: six show", use: false, shows: ["9 BLOCKS"]) { MetalFolder("poster refs", count: 9, peeks: crowd) }

        // Line handles.
        add("Ordinary", "line at rest: no handles", use: false) { Lined(state: .rest) }
        add("Ordinary", "line under the pointer: a halo and two hollow dots", use: false) { Lined(state: .hover) }
        add("Ordinary", "line chosen: a halo and two handles", use: false) { Lined(state: .selected) }
        add("Ordinary", "line chosen on a canvas at 200 %: handles of the same size", use: false) { Lined(state: .selected, scale: 2) }
        add("Pointer", "line, its far end dragged: to 240, 90", use: false, click: CGPoint(x: 200, y: 40), drag: CGPoint(x: 240, y: 90), shows: ["to 240, 90", "let go"]) { Lined(state: .selected) }
        for (what, n) in numbers { add("Line handles scale", what) { MetalLineHandles(from: CGPoint(x: 40, y: 120), to: CGPoint(x: 200, y: 40), state: .selected, scale: n).frame(width: 300, height: 160) } }
        for (what, n) in numbers { add("Line handles", what) { MetalLineHandles(from: CGPoint(x: n, y: 20), to: CGPoint(x: 200, y: n), state: .selected).frame(width: 300, height: 160) } }

        // Day.
        func on(_ year: Int, _ month: Int, _ day: Int) -> Date { Calendar(identifier: .gregorian).date(from: DateComponents(year: year, month: month, day: day)) ?? now }
        let saturday = on(2026, 9, 26), page = CGPoint(x: 100, y: 110)
        add("Ordinary", "day, a Saturday: the date in blue", use: false, shows: ["days left", "Day 269", "Full moon"]) { MetalDay(date: saturday).frame(width: 364) }
        add("Ordinary", "day in a narrow place", use: false, shows: ["Day 269"]) { MetalDay(date: saturday) }
        add("Ordinary", "day without its clock, its seconds or its line", use: false, shows: ["Day 269"]) { MetalDay(date: saturday) { MetalDayPage(clock: false, seconds: false); MetalDayYear() }.frame(width: 364) }
        add("Ordinary", "day tile, a Sunday: the date in amber", use: false, shows: ["SUN", "95 days left"]) { MetalDayTile(date: on(2026, 9, 27)) }
        add("Ordinary", "the day before the year's last: one day left", use: false, shows: ["1 day left"]) { MetalDayTile(date: on(2026, 12, 30)) }
        add("Pointer", "day pressed: the page is off, and it is the next day", use: false, click: page, shows: ["Day 270", "told 1"]) { Hold(0) { n in VStack(alignment: .leading) { MetalDay(date: saturday) { _ in n.wrappedValue += 1 }.frame(width: 364); Text("told \(n.wrappedValue)") } } }
        add("Pointer", "day pressed twice under Reduce Motion: two days on", use: false, click: page, then: page, shows: ["Day 271"]) { MetalDay(date: saturday).frame(width: 364).metalReduceMotion() }
        for (what, d) in dates { add("Day", what) { MetalDay(date: d) } }
        for (what, d) in dates { add("Day tile", what) { MetalDayTile(date: d) } }
        for (what, s) in texts { add("Day words", what) { MetalDay(date: saturday, lines: [MetalDayLine(s, by: s)]) } }
        add("Day words", "no lines at all") { MetalDay(date: saturday, lines: []) }

        // Code card.
        let poster = "const poster = {\n  size: 'A2',\n  stock: \"matte\", // not gloss\n  weight: 170,\n};\nexport default poster;"
        let patch = "--- a/poster.ts\n+++ b/poster.ts\n const poster = {\n-  stock: 'gloss',\n+  stock: 'matte',\n   weight: 170,\n };"
        add("Ordinary", "code card", use: false, shows: ["TS", "6 LINES", "poster"]) { MetalCodeCard(code: poster, lang: "ts") }
        add("Ordinary", "code card of a diff", use: false, shows: ["DIFF", "7 LINES", "matte"]) { MetalCodeCard(code: patch, lang: "diff") }
        add("Ordinary", "code card, two lines of six, in the host's words", use: false, shows: ["Poster", "size"], lacks: ["weight"]) { MetalCodeCard(code: poster, lang: "ts", maxLines: 2, tag: "Poster") }
        add("Ordinary", "code card with Windows line ends", use: false, shows: ["3 LINES"]) { MetalCodeCard(code: "one\r\ntwo\r\nthree") }
        for (what, s) in texts { add("Code card", what) { MetalCodeCard(code: s, lang: s, tag: s) } }
        for (what, c) in counts { add("Code card lines", what) { MetalCodeCard(code: poster, maxLines: c) } }
    }
}

/// A folder held open that a block drops into a moment later.
private struct Landing: View {
    let peeks: [MetalFolderPeek]
    @State private var landed = 0
    var body: some View {
        MetalFolder("poster refs", count: 3 + landed, peeks: landed == 0 ? peeks : peeks + [MetalFolderPeek(id: "photo", fill: Color.yellow)], open: landed == 0, landed: landed)
            .padding(.top, 60)
            .task { try? await Task.sleep(for: .milliseconds(40)); landed = 1 }
    }
}

/// A line whose ends are where its handles put them.
private struct Lined: View {
    let state: MetalLineHandles.State
    var scale: CGFloat = 1
    @State private var from = CGPoint(x: 40, y: 120)
    @State private var to = CGPoint(x: 200, y: 40)
    @State private var words = ""
    var body: some View {
        VStack(alignment: .leading) {
            ZStack(alignment: .topLeading) {
                Path { $0.move(to: from); $0.addLine(to: to) }.stroke(Color.gray, lineWidth: 2.5 / scale)
                MetalLineHandles(from: from, to: to, state: state, scale: scale, onHandleDrag: { end, point in
                    if end == .from { from = point } else { to = point }
                }, onHandleRelease: { _ in words = "let go" })
            }
            .frame(width: 300 / scale, height: 160 / scale)
            .scaleEffect(scale, anchor: .topLeading)
            .frame(width: 300, height: 160, alignment: .topLeading)
            Text("to \(Int(to.x)), \(Int(to.y)) \(words)")
        }
    }
}
