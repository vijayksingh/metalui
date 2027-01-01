import SwiftUI

/// Time as a dimension of the canvas. A nil selection means Now.
/// The bar hands its track to MetalDial while winding, then takes it back at rest.
public struct MetalTimeScrubber: View {
    public enum Shape: Sendable { case bar, dial }
    let range: ClosedRange<Date>
    @Binding var selection: Date?
    let marks: [Date]
    let format: (Date) -> String
    let onFocusChange: ((Bool) -> Void)?
    let onScrubChange: ((Bool) -> Void)?
    let isScrubbing: Bool
    let shape: Shape
    /// The scrubber's own name on its readout ("MEMORY · NOW"); nil when its container
    /// already names it, and the readout is the moment alone.
    let title: String?
    @State private var wound: Bool
    @State private var initialCurl: Double?
    /// The bar as it is drawn: the recipe's length, or its place's when that is shorter. The dial unwinds to the same.
    @State private var barWidth = CGFloat(MetalScrubberMetrics.width)

    @Environment(\.metalColorway) private var colorway
    @MetalMotionPreference private var reduceMotion

    public init(range: ClosedRange<Date>, selection: Binding<Date?>,
                marks: [Date] = [],
                format: @escaping (Date) -> String = MetalTimeScrubber.defaultFormat,
                onFocusChange: ((Bool) -> Void)? = nil,
                onScrubChange: ((Bool) -> Void)? = nil,
                isScrubbing: Bool = false,
                shape: Shape = .bar,
                title: String? = "Memory") {
        self.range = range
        _selection = selection
        self.marks = marks
        self.format = format
        self.onFocusChange = onFocusChange
        self.onScrubChange = onScrubChange
        self.isScrubbing = isScrubbing
        self.shape = shape
        self.title = title?.metalWords
        _wound = State(initialValue: shape == .dial)
    }

    public static func defaultFormat(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.dateFormat = "EEE d MMM · HH:mm"
        return formatter.string(from: date).uppercased()
    }

    /// The chosen moment, held inside the range. A time that isn't one is Now.
    private var chosen: Date? { selection?.metalReal.map { min(max($0, range.lowerBound), range.upperBound) } }
    private var real: [Double] { marks.filter(range.contains).map(fraction) }

    private var span: TimeInterval {
        max(.leastNonzeroMagnitude, range.upperBound.timeIntervalSince(range.lowerBound))
    }

    private func fraction(_ date: Date) -> Double {
        min(max(date.timeIntervalSince(range.lowerBound) / span, .zero), .one)
    }

    private var dayTicks: [MetalSliderTick] {
        let calendar = Calendar.current
        var starts: [Date] = []
        var day = calendar.startOfDay(for: range.lowerBound)
        // Over a long span only every so many days are walked, so a century costs no more than a year.
        let every = max(1, Int(whole: span / 86_400 / 400))
        while day < range.upperBound, starts.count < 800 {
            starts.append(day)
            guard let next = calendar.date(byAdding: .day, value: every, to: day) else { break }
            day = next
        }
        // One set for both shapes: the dial takes the bar's track over at curl 0, so its ticks are
        // the bar's (the dial fades tick labels as it winds).
        let earlier = starts.filter { !calendar.isDate($0, inSameDayAs: range.upperBound) }
        let step = max(1, Int((Double(earlier.count) / 6).rounded(.up)))
        // One earlier day is only the range's margin, not history: no lone "SAT" on a new canvas.
        guard earlier.count >= 2 || chosen != nil else { return [] }
        let labels = earlier.enumerated().compactMap { offset, date -> MetalSliderTick? in
            guard offset % step == 0 else { return nil }
            let formatter = DateFormatter()
            formatter.dateFormat = "EEE"
            let noon = calendar.date(byAdding: .hour, value: 12, to: date) ?? date
            return MetalSliderTick(at: fraction(noon), label: formatter.string(from: date).uppercased())
        }
        // At Now the knob is the today mark and would cover the label; in the past it shows the way back.
        return labels + (chosen == nil ? [] : [MetalSliderTick(at: 1, label: "TODAY")])
    }

    public var body: some View {
        let readout = chosen.map(format) ?? "NOW"
        let named = title.map { "\($0.uppercased()) · \(readout)" } ?? readout
        let value = Binding<Double>(
            get: { (chosen ?? range.upperBound).timeIntervalSince1970 },
            set: { next in
                let date = Date(timeIntervalSince1970: next)
                selection = range.upperBound.timeIntervalSince(date) < span * MetalScrubberMetrics.snap
                    ? nil : min(max(date, range.lowerBound), range.upperBound)
            }
        )
        // One layout and one readout in both shapes (docs/ONE-SHAPE.md): the bar hands its track to
        // the dial at curl 0 and takes it back there, and the readout is the same view throughout,
        // so the wind moves things instead of swapping them. Positions travel on the surface spring,
        // the dial's own wind.
        MetalTimeScrubberLayout(shape: shape) {
            Group {
                if wound {
                    MetalDial(
                        value: value,
                        in: range.lowerBound.timeIntervalSince1970...range.upperBound.timeIntervalSince1970,
                        step: MetalScrubberMetrics.stepMs / 1000,
                        largeStep: MetalScrubberMetrics.largeStepMs / 1000,
                        curl: shape == .dial ? .one : .zero,
                        initialCurl: initialCurl,
                        barLength: Double(barWidth) - MetalRecipes.dial.points("self.knob"),
                        marks: real, ticks: dayTicks, tickStyle: .engraved,
                        label: title ?? "Time", valueText: { _ in named },
                        onCurlRest: { curl in
                            if curl == .zero && shape == .bar { wound = false; initialCurl = nil }
                        },
                        onFocusChange: onFocusChange,
                        onDragChange: onScrubChange
                    )
                } else {
                    MetalSlider(value: value,
                        in: range.lowerBound.timeIntervalSince1970...range.upperBound.timeIntervalSince1970,
                        step: MetalScrubberMetrics.stepMs / 1000,
                        largeStep: MetalScrubberMetrics.largeStepMs / 1000,
                        marks: real, ticks: dayTicks, tickStyle: .engraved,
                        label: title ?? "Time", valueText: { _ in named },
                        onFocusChange: onFocusChange, onDragChange: onScrubChange,
                        isExternallyDragging: isScrubbing)
                    .frame(minWidth: .zero, idealWidth: MetalScrubberMetrics.width, maxWidth: MetalScrubberMetrics.width)
                }
            }
            // As a bar the track sits in a slot one dial knob tall over the bar's room below its
            // line: the dial at curl 0 is exactly that, so the hand-off cannot move the line.
            .frame(height: wound ? nil : MetalRecipes.dial.points("self.knob"), alignment: .top)
            .padding(.bottom, wound ? .zero : MetalTimeScrubberLayout.room)
            // Time goes from the left here in every script, as in a film's timeline. The dial can't turn round, and the bar
            // becomes the dial.
            .metalFromLeft()
            readoutView(readout, shape: shape)
            // The place's width in either shape, so a dial in a narrow place unwinds to the bar that fits it.
            Color.clear.onGeometryChange(for: CGFloat.self, of: { $0.size.width }) { room in
                barWidth = CGFloat(min(MetalScrubberMetrics.width, max(MetalRecipes.dial.points("self.knob") * 2, Double(room))))
            }
            .allowsHitTesting(false).accessibilityHidden(true)
        }
        // Asked before a stretchy neighbour, which would otherwise take half of a bar that fits.
        .layoutPriority(1)
        .animation(MetalMotion.resolve(.surface, reduceMotion: reduceMotion).animation, value: shape)
        .onChange(of: shape) { _, next in
            if next == .dial && !wound { initialCurl = .zero; wound = true }
        }
    }

    private func readoutView(_ readout: String, shape: Shape) -> some View {
        HStack(spacing: MetalScrubberMetrics.readoutGap) {
                if shape == .dial {
                    VStack(alignment: .leading, spacing: MetalScrubberMetrics.glyphGap) {
                        if let title { MetalLabel(title.uppercased(), style: .small) }
                        ForEach(Array(readout.components(separatedBy: " · ").enumerated()), id: \.offset) { _, line in
                            MetalLabel(line, style: .engraved)
                        }
                    }
                    .allowsHitTesting(false)
                    .transition(.opacity)
                } else {
                    HStack(spacing: MetalScrubberMetrics.glyphGap) {
                        MetalIcon(.clock, size: MetalScrubberMetrics.readoutGlyph)
                            .offset(y: MetalScrubberMetrics.glyphDrop)
                        MetalLabel(title.map { "\($0.uppercased()) · \(readout)" } ?? readout, style: .engraved)
                    }
                    .allowsHitTesting(false)
                    .transition(.opacity)
                }
                if chosen != nil {
                    Button(action: now) {
                        HStack(spacing: MetalScrubberMetrics.glyphGap) {
                            MetalIcon(.clock, size: MetalRecipes.button.points("compact.glyph"))
                                .foregroundStyle((MetalRecipes.label.color("accent.color", colorway: MetalRecipeColorway(colorway))?.color) ?? .primary)
                            MetalLabel("NOW", style: .engraved, tone: .accent)
                        }
                    }
                    .buttonStyle(.plain)
                    .metalPressStop(ring: MetalRadius.key, press: now)
                    .accessibilityLabel("Back to Now")
                }
        }
    }

    private func now() {
        withMetalAnimation(.part, reduceMotion: reduceMotion) { selection = nil }
    }
}

public typealias MetalMemoryScrubber = MetalTimeScrubber
