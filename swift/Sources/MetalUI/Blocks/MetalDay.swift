import SwiftUI

// The day as an object: a tear-off page sunk into a raised slab.
//
//   MetalDay      the date in dots at 3× (Saturday blue, Sunday amber), with the month, the weekday and the clock in the
//                 pixel face beside it, and sixty small dots along the foot that fill with the minute. Then the year so
//                 far, a dot a day, with the days left and the moon, and one line for the day
//   MetalDayTile  the page alone: the date, the weekday and month, the days left and the moon
//
//   tear      a press tears the page off in 14 frames of 55 ms: the date's dots fall away over seven of them, and the
//             next day's settle in over the other seven
//   pulse     the clock's colon, the current second and today's dot are lit for the first half of each second
// Reduce Motion, or `animate: false`: the next day is there at once, and the pulses stay lit. The seconds still count.

/// One line for a day, and who said it.
public struct MetalDayLine: Equatable, Sendable {
    public var text: String
    public var by: String

    public init(_ text: String, by: String) {
        self.text = text
        self.by = by
    }

    /// The lines a day chooses from when the host gives none, one a day by the day of the year.
    public static let defaults: [MetalDayLine] = [
        MetalDayLine("How we spend our days is, of course, how we spend our lives.", by: "Annie Dillard, The Writing Life"),
        MetalDayLine("Tell me, what is it you plan to do with your one wild and precious life?", by: "Mary Oliver, The Summer Day"),
        MetalDayLine("The days are long, but the years are short.", by: "Gretchen Rubin"),
        MetalDayLine("First make a plan, then carry it out.", by: "Helmuth von Moltke"),
        MetalDayLine("What you do every day matters more than what you do once in a while.", by: "Gretchen Rubin"),
        MetalDayLine("Well begun is half done.", by: "Aristotle, Politics"),
        MetalDayLine("Nothing is worth more than this day.", by: "Johann Wolfgang von Goethe"),
    ]
}

/// Today, as a page to tear off.
///
///     MetalDay(onTear: { next in show(next) })
///
/// Its parts can be left out or put in another order:
///
///     MetalDay(date: day) {
///         MetalDayPage(clock: false, seconds: false)
///         MetalDayYear()
///     }
public struct MetalDay<Content: View>: View {
    private let date: Date?
    private let weekendInk: Bool
    private let animate: Bool
    private let onTear: ((Date) -> Void)?
    private let content: Content

    /// How many pages have been torn off.
    @State private var torn = 0
    /// Which frame of the tear is drawn, while there is one.
    @State private var beat: Int?
    @State private var tearing: Task<Void, Never>?
    /// What the parts on it need the time for.
    @State private var need = MetalDayNeed.minutes
    @MetalMotionPreference private var reduceMotion
    @Environment(\.scenePhase) private var scenePhase

    /// - Parameters:
    ///   - date: the day to show first. Without one it is today, and turns over at midnight. Tearing moves forward from it.
    ///   - weekendInk: Saturday's date in blue and Sunday's in amber.
    ///   - animate: the tear and the pulses. Reduce Motion turns them off whatever this says.
    ///   - onTear: called with the new day when its page is torn off.
    public init(date: Date? = nil, weekendInk: Bool = true, animate: Bool = true, onTear: ((Date) -> Void)? = nil,
                @ViewBuilder content: () -> Content) {
        self.date = date
        self.weekendInk = weekendInk
        self.animate = animate
        self.onTear = onTear
        self.content = content()
    }

    private var moves: Bool { animate && !reduceMotion }

    /// It wakes only as often as something on it changes: for a pulse, for a second, or with the minute.
    private var every: Double {
        switch need {
        case .minutes: MetalDayDraw.minute
        case .pulses: moves ? MetalDayDraw.pulse : MetalDayDraw.minute
        case .seconds: moves ? MetalDayDraw.pulse : MetalDayDraw.second
        }
    }

    public var body: some View {
        let recipe = MetalRecipes.day
        let width = CGFloat(recipe.points("self.width"))
        MetalSurface(.raise, radius: .card) {
            TimelineView(MetalDayBeat(every: every, running: scenePhase == .active)) { timeline in
                held(timeline.date)
            }
            .onPreferenceChange(MetalDayNeedKey.self) { need = $0 }
            .padding(recipe.points("self.pad"))
            // Its own width where there is room, and its place's where there isn't.
            .frame(minWidth: .zero, idealWidth: width, maxWidth: width, alignment: .top)
            .frame(height: recipe.points("self.height"), alignment: .top)
        }
        .layoutPriority(1)
        .onDisappear { finish() }
    }

    private func held(_ now: Date) -> some View {
        let calendar = MetalDayFacts.calendar
        let base = calendar.startOfDay(for: date?.metalReal ?? now)
        let day = calendar.date(byAdding: .day, value: torn, to: base) ?? base
        let next = calendar.date(byAdding: .day, value: 1, to: day) ?? day
        let facts = MetalDayFacts(day)
        let state = MetalDayState(
            day: facts, next: MetalDayFacts(next), clock: MetalDayClock(now), weekendInk: weekendInk,
            pulse: !moves || now.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: MetalDayDraw.second) < MetalDayDraw.pulse,
            shown: shown, leaving: leaving, tear: { tear(to: next) }
        )
        return VStack(alignment: .leading, spacing: MetalRecipes.day.points("self.gap")) { content }
            .frame(maxWidth: .infinity, alignment: .leading)
            .environment(\.metalDay, state)
            .accessibilityElement(children: .contain)
            .accessibilityLabel(facts.long + ", " + state.clock.words)
    }

    // MARK: The tear

    private var leaving: Bool { (beat ?? MetalDayDraw.half) < MetalDayDraw.half }

    /// How much of the date's dots are on the page.
    private var shown: Double {
        guard let beat else { return .one }
        let half = Double(MetalDayDraw.half)
        return leaving ? 1 - Double(beat + 1) / half : Double(beat - MetalDayDraw.half + 1) / half
    }

    private func tear(to next: Date) {
        guard beat == nil else { return }
        onTear?(next)
        guard moves else { torn += 1; return }
        beat = 0
        let step = MetalRecipes.day.durationSeconds("page.tear")
        tearing = Task { @MainActor in
            for count in 1...MetalDayDraw.frames {
                try? await Task.sleep(for: .metalWait(step))
                guard !Task.isCancelled else { return }
                if count == MetalDayDraw.half { torn += 1 }
                beat = count < MetalDayDraw.frames ? count : nil
            }
        }
    }

    /// Put away in the middle of a tear: the host has been told, so the page is off.
    private func finish() {
        tearing?.cancel()
        if leaving { torn += 1 }
        beat = nil
    }
}

extension MetalDay where Content == MetalDayStandard {
    /// The page, the year and the line.
    /// - Parameters:
    ///   - lines: what the line is chosen from, one a day by the day of the year. None, and there is no line.
    ///   - clock: the clock beside the date.
    ///   - seconds: the sixty dots of the minute along the foot of the page.
    public init(date: Date? = nil, lines: [MetalDayLine] = MetalDayLine.defaults, weekendInk: Bool = true, animate: Bool = true,
                clock: Bool = true, seconds: Bool = true, onTear: ((Date) -> Void)? = nil) {
        self.init(date: date, weekendInk: weekendInk, animate: animate, onTear: onTear) {
            MetalDayStandard(lines: lines, clock: clock, seconds: seconds)
        }
    }
}

/// What a day holds when the host doesn't say: the page, the year and the line.
public struct MetalDayStandard: View {
    let lines: [MetalDayLine]
    let clock: Bool
    let seconds: Bool

    public var body: some View {
        MetalDayPage(clock: clock, seconds: seconds)
        MetalDayYear()
        MetalDayWords(lines: lines)
    }
}

// MARK: - The parts

/// The page: the date in dots, the month, the weekday and the clock beside it, the seconds along its foot. Press it to tear it off.
public struct MetalDayPage: View {
    private let clock: Bool
    private let seconds: Bool
    @Environment(\.metalDay) private var state
    @Environment(\.metalColorway) private var colorway

    public init(clock: Bool = true, seconds: Bool = true) {
        self.clock = clock
        self.seconds = seconds
    }

    public var body: some View {
        if let state {
            page(state).preference(key: MetalDayNeedKey.self, value: seconds ? .seconds : clock ? .pulses : .minutes)
        } else {
            let _ = metalWarn("a MetalDayPage sits inside a MetalDay")
            EmptyView()
        }
    }

    private func page(_ state: MetalDayState) -> some View {
        let recipe = MetalRecipes.day
        let radius = CGFloat(recipe.points("page.radius"))
        return MetalWell(.field, radius: radius) {
            ZStack(alignment: .topLeading) {
                MetalDayGrid(plan: .large, number: state.day.day, shown: state.shown, leaving: state.leaving, ink: state.ink)
                if seconds { MetalDaySeconds(second: state.clock.second, pulse: state.pulse) }
                press(state)
                side(state).frame(maxWidth: .infinity, alignment: .topTrailing)
            }
            .frame(maxWidth: .infinity)
            .frame(height: recipe.points("page.height"))
            .clipShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
            // A printed page: the date is on its left in every language, and the clock on its right.
            .metalFromLeft()
        }
    }

    private func press(_ state: MetalDayState) -> some View {
        let recipe = MetalRecipes.day
        let radius = recipe.points("page.tear-radius")
        return Button(action: state.tear) {
            Color.clear
                .frame(maxWidth: recipe.points("page.tear-width"))
                .frame(height: recipe.points("page.tear-height"))
                .contentShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
        }
        .buttonStyle(.plain)
        .metalPressStop(ring: radius, press: state.tear)
        .accessibilityLabel(state.day.long + ". Tear off this page to go to " + state.next.short + ".")
        .padding(.top, recipe.points("page.tear-top"))
        .padding(.leading, recipe.points("page.tear-left"))
    }

    private func side(_ state: MetalDayState) -> some View {
        let recipe = MetalRecipes.day
        let ink = colorway.tokens.ink.color
        return VStack(spacing: .zero) {
            word(state.day.monthShort, ink)
            word(state.day.weekdayShort, MetalDayDraw.ink(state.ink, colorway))
            if clock {
                word(state.clock.hours, ink).padding(.top, recipe.points("clock.gap"))
                colon.opacity(state.pulse ? Double.one : recipe.scalar("clock.colon-dim"))
                word(state.clock.minutes, ink)
            }
        }
        .frame(width: recipe.points("page.side"))
        .padding(.top, recipe.points("page.side-top"))
        .padding(.trailing, recipe.points("page.side-right"))
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private func word(_ text: String, _ ink: Color) -> some View {
        Text(verbatim: text)
            .font(.metal(MetalType.pixelSmall))
            .foregroundStyle(ink)
            .lineLimit(1)
            .fixedSize()
            .frame(height: MetalRecipes.day.lineHeight("clock.font"))
    }

    private var colon: some View {
        let recipe = MetalRecipes.day
        let size = CGFloat(recipe.points("clock.colon"))
        return Path { path in
            for dot in MetalDayDraw.colon { path.addRect(dot) }
        }
        .fill(colorway.tokens.ink.color)
        .frame(width: size, height: size)
        .padding(.vertical, recipe.points("clock.colon-gap"))
    }
}

/// The year so far: a dot a day, the days left in the pixel face, the day's number and the moon.
public struct MetalDayYear: View {
    @Environment(\.metalDay) private var state
    @Environment(\.metalColorway) private var colorway

    public init() {}

    public var body: some View {
        if let state {
            year(state).preference(key: MetalDayNeedKey.self, value: .pulses)
        } else {
            let _ = metalWarn("a MetalDayYear sits inside a MetalDay")
            EmptyView()
        }
    }

    private func year(_ state: MetalDayState) -> some View {
        let recipe = MetalRecipes.day, day = state.day
        return HStack(spacing: recipe.points("year.gap")) {
            MetalDayYearDots(days: day.yearDays, today: day.ofYear, pulse: state.pulse)
                .frame(width: recipe.points("year.width"), height: recipe.points("year.height"))
                .accessibilityElement(children: .ignore)
                .accessibilityAddTraits(.isImage)
                .accessibilityLabel("Day \(day.ofYear) of \(day.yearDays): \(day.leftWords)")
            words(day)
        }
        .frame(height: recipe.points("year.height"))
    }

    private func words(_ day: MetalDayFacts) -> some View {
        let recipe = MetalRecipes.day, tokens = colorway.tokens
        return VStack(alignment: .leading, spacing: recipe.points("self.text-gap")) {
            HStack(alignment: .firstTextBaseline, spacing: recipe.points("self.left-gap")) {
                Text(verbatim: "\(day.left)")
                    .font(.metal(MetalType.pixel))
                    .foregroundStyle(tokens.ink.color)
                    .fixedSize()
                    .frame(height: recipe.lineHeight("left.font"))
                Text(day.left == 1 ? "day left" : "days left")
                    .metalType(MetalType.lead)
                    .foregroundStyle(tokens.ink.color)
            }
            Text(verbatim: "Day \(day.ofYear) · \(MetalDayMoon(day.date).name)")
                .metalType(MetalType.lead)
                .foregroundStyle(tokens.ink2.color)
        }
        .lineLimit(1)
        .accessibilityElement(children: .combine)
    }
}

/// One line for the day, and who said it.
public struct MetalDayWords: View {
    private let lines: [MetalDayLine]
    private let line: MetalDayLine?
    @Environment(\.metalDay) private var state
    @Environment(\.metalColorway) private var colorway

    /// - Parameters:
    ///   - lines: the lines to choose from, one a day by the day of the year.
    ///   - line: one line, whatever the day.
    public init(lines: [MetalDayLine] = MetalDayLine.defaults, line: MetalDayLine? = nil) {
        self.lines = lines
        self.line = line
    }

    private var chosen: MetalDayLine? {
        if let line { return line }
        guard let state, !lines.isEmpty else { return nil }
        return lines[max(0, state.day.ofYear) % lines.count]
    }

    public var body: some View {
        if let chosen {
            VStack(alignment: .leading, spacing: MetalRecipes.day.points("self.text-gap")) {
                if let text = chosen.text.metalWords {
                    Text(text).metalType(MetalType.title).foregroundStyle(colorway.tokens.ink.color)
                }
                if let by = chosen.by.metalWords {
                    // A long line gives way first, so who said it still shows.
                    Text(by).metalType(MetalType.meta).foregroundStyle(colorway.tokens.ink2.color).lineLimit(1).layoutPriority(1)
                }
            }
            .multilineTextAlignment(.leading)
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .combine)
        }
    }
}

// MARK: - The tile

/// A small day: the date in dots, the weekday and month, the days left and the moon.
public struct MetalDayTile: View {
    private let date: Date?
    private let weekendInk: Bool
    @Environment(\.metalColorway) private var colorway
    @Environment(\.scenePhase) private var scenePhase

    /// - Parameters:
    ///   - date: the day to show. Without one it is today, and turns over at midnight.
    ///   - weekendInk: Saturday's date in blue and Sunday's in amber.
    public init(date: Date? = nil, weekendInk: Bool = true) {
        self.date = date
        self.weekendInk = weekendInk
    }

    public var body: some View {
        let fixed = date?.metalReal
        TimelineView(MetalDayBeat(every: MetalDayDraw.minute, running: fixed == nil && scenePhase == .active)) { timeline in
            tile(fixed ?? timeline.date)
        }
    }

    private func tile(_ date: Date) -> some View {
        let recipe = MetalRecipes.day
        let facts = MetalDayFacts(date), moon = MetalDayMoon(date)
        let radius = CGFloat(recipe.points("page.radius")), screen = recipe.points("tile.screen")
        return MetalSurface(.raise, radius: .card) {
            MetalWell(.field, radius: radius) {
                ZStack(alignment: .bottom) {
                    MetalDayGrid(plan: .small, number: facts.day, shown: .one, leaving: false, ink: facts.ink(weekend: weekendInk))
                    foot(facts, moon)
                }
                .frame(width: screen, height: screen)
                .clipShape(RoundedRectangle(cornerRadius: radius, style: .continuous))
            }
            .padding(recipe.points("tile.pad"))
            .frame(width: recipe.points("tile.size"), height: recipe.points("tile.size"))
        }
        .accessibilityElement(children: .ignore)
        .accessibilityAddTraits(.isImage)
        .accessibilityLabel(facts.long + ", " + moon.name)
    }

    private func foot(_ facts: MetalDayFacts, _ moon: MetalDayMoon) -> some View {
        let recipe = MetalRecipes.day
        let size = recipe.points("tile.moon")
        return HStack(alignment: .bottom, spacing: .zero) {
            VStack(alignment: .leading, spacing: recipe.points("self.text-gap")) {
                MetalLabel(facts.weekdayShort + " · " + facts.monthShort)
                Text(facts.leftWords)
                    .metalType(MetalType.readout)
                    .foregroundStyle(colorway.tokens.ink2.color)
                    .lineLimit(1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            MetalDayMoonDots(moon: moon).frame(width: size, height: size)
        }
        .padding(.horizontal, recipe.points("tile.inset"))
        .padding(.bottom, recipe.points("tile.foot"))
    }
}

// MARK: - What the parts share

/// The day the parts inside a MetalDay draw.
struct MetalDayState {
    fileprivate let day: MetalDayFacts
    fileprivate let next: MetalDayFacts
    fileprivate let clock: MetalDayClock
    fileprivate let weekendInk: Bool
    fileprivate let pulse: Bool
    fileprivate let shown: Double
    fileprivate let leaving: Bool
    fileprivate let tear: () -> Void

    fileprivate var ink: String { day.ink(weekend: weekendInk) }
}

private struct MetalDayKey: EnvironmentKey { static var defaultValue: MetalDayState? { nil } }
extension EnvironmentValues {
    var metalDay: MetalDayState? {
        get { self[MetalDayKey.self] }
        set { self[MetalDayKey.self] = newValue }
    }
}

/// A date as a wall calendar says it.
private struct MetalDayFacts: Equatable {
    let date: Date
    let year: Int
    /// From 0, as the names are listed.
    let month: Int
    let weekday: Int
    let day: Int
    let ofYear: Int
    let yearDays: Int

    static var calendar: Calendar { Calendar(identifier: .gregorian) }
    private static let weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    private static let months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
                                 "November", "December"]

    init(_ date: Date) {
        let calendar = Self.calendar
        let parts = calendar.dateComponents([.year, .month, .day, .weekday], from: date)
        self.date = date
        year = parts.year ?? 1
        month = min(max((parts.month ?? 1) - 1, 0), Self.months.count - 1)
        weekday = min(max((parts.weekday ?? 1) - 1, 0), Self.weekdays.count - 1)
        day = parts.day ?? 1
        ofYear = calendar.ordinality(of: .day, in: .year, for: date) ?? 1
        yearDays = calendar.range(of: .day, in: .year, for: date)?.count ?? 365
    }

    var left: Int { max(0, yearDays - ofYear) }
    var leftWords: String { "\(left) " + (left == 1 ? "day left" : "days left") }
    /// "Saturday 2 January"
    var short: String { "\(Self.weekdays[weekday]) \(day) \(Self.months[month])" }
    /// "Saturday 2 January 2027"
    var long: String { short + " \(year)" }
    var weekdayShort: String { String(Self.weekdays[weekday].prefix(3)).uppercased() }
    var monthShort: String { String(Self.months[month].prefix(3)).uppercased() }

    /// The recipe's ink for the date.
    func ink(weekend: Bool) -> String {
        if weekend && weekday == 6 { return "ink.saturday" }
        if weekend && weekday == 0 { return "ink.sunday" }
        return "ink.date"
    }
}

private struct MetalDayClock: Equatable {
    let hours: String
    let minutes: String
    let second: Int
    var words: String { hours + ":" + minutes }

    init(_ now: Date) {
        let parts = MetalDayFacts.calendar.dateComponents([.hour, .minute, .second], from: now)
        func two(_ number: Int?) -> String { String(format: "%02ld", number ?? 0) }
        hours = two(parts.hour)
        minutes = two(parts.minute)
        second = parts.second ?? 0
    }
}

/// What a part is drawn from, the most often changing last.
private enum MetalDayNeed: Int { case minutes, pulses, seconds }

private struct MetalDayNeedKey: PreferenceKey {
    static let defaultValue = MetalDayNeed.minutes
    static func reduce(value: inout MetalDayNeed, nextValue: () -> MetalDayNeed) {
        let next = nextValue()
        if next.rawValue > value.rawValue { value = next }
    }
}

/// Whole beats of the clock, so a pulse changes on the second and a page on the minute. Stopped, it says the time once.
private struct MetalDayBeat: TimelineSchedule {
    let every: Double
    let running: Bool

    func entries(from start: Date, mode: TimelineScheduleMode) -> AnyIterator<Date> {
        let step = mode == .lowFrequency ? max(every, MetalDayDraw.minute) : every
        let first = (start.timeIntervalSinceReferenceDate / step).rounded(.down) * step
        let goesOn = running
        var count = 0
        return AnyIterator<Date> {
            guard goesOn || count == 0 else { return nil }
            let beat = Date(timeIntervalSinceReferenceDate: first + Double(count) * step)
            count += 1
            return beat
        }
    }
}

// MARK: - Dots

private enum MetalDayDot { case off, hole, date, falling }

/// Where the date is on a page, in dots.
private struct MetalDayPlan: Equatable {
    let cols: Int
    let rows: Int
    /// How many dots one dot of a digit becomes, each way.
    let scale: Int
    let left: Int
    let top: Int
    let between: Int
    /// Points before the first column.
    let shift: CGFloat
    let firstHole: Int

    static let large = MetalDayPlan(cols: 41, rows: 23, scale: 3, left: 2, top: 2, between: 2, shift: 2, firstHole: 1)
    static let small = MetalDayPlan(cols: 21, rows: 21, scale: 2, left: 0, top: 2, between: 1, shift: 0, firstHole: 0)

    /// The size the page is drawn for.
    var drawn: CGSize {
        let recipe = MetalRecipes.day
        if self == .small { return CGSize(width: recipe.points("tile.screen"), height: recipe.points("tile.screen")) }
        return CGSize(width: recipe.points("self.width") - 2 * recipe.points("self.pad"), height: recipe.points("page.height"))
    }

    // 5 × 7 digits.
    private static let digits: [[String]] = [
        [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
        ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
        [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
        ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
        ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
        ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
        ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
        ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
        [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
        [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
    ]

    /// The order the dots leave and arrive in: scattered, and the same as the web's.
    private static func rank(_ index: Int) -> Double {
        let value = sin(Double(index) * 12.9898 + 78.233) * 43758.5453
        return value - value.rounded(.down)
    }

    /// One frame of the page, row by row: the perforations, the date, and while it is being torn the dots that fall.
    func dots(_ number: Int, shown: Double, leaving: Bool) -> [MetalDayDot] {
        var grid = [MetalDayDot](repeating: .off, count: cols * rows)
        for x in stride(from: firstHole, to: cols, by: 2) { grid[x] = .hole }
        let day = max(0, number)
        var index = 0
        for (turn, digit) in [day / 10 % 10, day % 10].enumerated() {
            let start = left + turn * (5 * scale + between)
            for (row, line) in Self.digits[digit].enumerated() {
                for (column, mark) in line.enumerated() where mark == "#" {
                    for down in 0..<scale {
                        for across in 0..<scale {
                            let x = start + column * scale + across, y = top + row * scale + down
                            let order = Self.rank(index)
                            index += 1
                            guard x < cols, y < rows else { continue }
                            if order < shown {
                                grid[y * cols + x] = .date
                            } else if leaving, order < shown + MetalDayDraw.falling, y + 1 < rows, grid[(y + 1) * cols + x] == .off {
                                grid[(y + 1) * cols + x] = .falling
                            }
                        }
                    }
                }
            }
        }
        return grid
    }
}

private struct MetalDayGrid: View {
    let plan: MetalDayPlan
    let number: Int
    let shown: Double
    let leaving: Bool
    let ink: String
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let grid = plan.dots(number, shown: shown, leaving: leaving)
        let date = MetalDayDraw.ink(ink, colorway)
        let inks: [(MetalDayDot, Color)] = [
            (.off, MetalDayDraw.ink("ink.off", colorway)), (.hole, MetalDayDraw.ink("ink.hole", colorway)),
            (.date, date), (.falling, date.opacity(MetalRecipes.day.scalar("ink.fall-opacity"))),
        ]
        let pitch = MetalDotDisplay.pitch(), size = MetalDotDisplay.dot()
        Canvas { context, place in
            MetalDayDraw.fit(&context, place, plan.drawn)
            for (kind, color) in inks {
                var path = Path()
                for (index, dot) in grid.enumerated() where dot == kind {
                    path.addRect(MetalDayDraw.square(index % plan.cols, index / plan.cols, size, pitch, CGPoint(x: plan.shift, y: .zero)))
                }
                context.fill(path, with: .color(color))
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// The minute along the foot of the page.
private struct MetalDaySeconds: View {
    let second: Int
    let pulse: Bool
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let inks = MetalDayDraw.progress(colorway)
        Canvas { context, place in
            MetalDayDraw.fit(&context, place, MetalDayPlan.large.drawn)
            MetalDayDraw.fill(&context, count: 60, at: second, pulse: pulse, inks: inks) { index in
                MetalDayDraw.square(index, 0, MetalDayDraw.small, MetalDayDraw.secondPitch, MetalDayDraw.secondsFrom)
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// The year, a dot a day.
private struct MetalDayYearDots: View {
    let days: Int
    /// From 1.
    let today: Int
    let pulse: Bool
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let recipe = MetalRecipes.day
        let drawn = CGSize(width: recipe.points("year.width"), height: recipe.points("year.height"))
        let inks = MetalDayDraw.progress(colorway)
        Canvas { context, place in
            MetalDayDraw.fit(&context, place, drawn)
            MetalDayDraw.fill(&context, count: days, at: today - 1, pulse: pulse, inks: inks) { index in
                MetalDayDraw.square(index % MetalDayDraw.yearRow, index / MetalDayDraw.yearRow, MetalDayDraw.small, MetalDayDraw.yearPitch, .zero)
            }
        }
        .metalFromLeft()
    }
}

// MARK: - The moon

private struct MetalDayMoon: Equatable {
    /// 0 new, 0.5 full.
    let age: Double
    private static let phases = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous",
                                 "Last quarter", "Waning crescent"]

    init(_ date: Date) { age = metalMoonAge(date).within(0, 1) }

    var name: String { Self.phases[Int(whole: age * Double(Self.phases.count)) % Self.phases.count] }

    /// Whether the dot this far from the middle is lit.
    func lit(_ across: Int) -> Bool {
        let part = (1 - cos(age * 2 * .pi)) / 2, at = Double(across) / 3.2
        return age < 0.5 ? at >= 1 - 2 * part : at <= 2 * part - 1
    }
}

private struct MetalDayMoonDots: View {
    let moon: MetalDayMoon
    @Environment(\.metalColorway) private var colorway

    var body: some View {
        let size = CGFloat(MetalRecipes.day.points("tile.moon"))
        let bright = MetalDayDraw.ink("ink.moon", colorway), dark = MetalDayDraw.ink("ink.off", colorway)
        let pitch = MetalDotDisplay.pitch(.mini), dot = MetalDotDisplay.dot(.mini)
        Canvas { context, place in
            MetalDayDraw.fit(&context, place, CGSize(width: size, height: size))
            for y in 0..<7 {
                for x in 0..<7 where (x - 3) * (x - 3) + (y - 3) * (y - 3) <= 10 {
                    let path = Path(MetalDayDraw.square(x, y, dot, pitch, .zero))
                    context.fill(path, with: .color(moon.lit(x - 3) ? bright : dark))
                }
            }
        }
        // The moon waxes from the right, whatever way the words run.
        .metalFromLeft()
        .accessibilityHidden(true)
    }
}

// MARK: - Drawing

/// How the page is drawn, as the web draws it. The recipe holds the sizes around it.
private enum MetalDayDraw {
    /// Seconds: how often the pulses change, and how often the time is read without them.
    static let pulse = 0.5, second = 1.0, minute = 60.0
    /// The frames of a tear, and the one at which the next day is on the page.
    static let frames = 14, half = 7
    /// How many of the dots that have just left are seen falling.
    static let falling = 0.14
    /// The small dots: the seconds and the year.
    static let small: CGFloat = 3.5
    static let secondPitch: CGFloat = 5.3
    static let secondsFrom = CGPoint(x: 7, y: 185)
    static let yearPitch: CGFloat = 5
    static let yearRow = 27
    static let colon = [CGRect(x: 3, y: 1, width: 6, height: 4), CGRect(x: 3, y: 7, width: 6, height: 4)]

    typealias Inks = (left: Color, past: Color, now: Color)

    static func ink(_ key: String, _ colorway: MetalColorway) -> Color {
        MetalRecipes.day.color(key, colorway: MetalRecipeColorway(colorway))?.color ?? .clear
    }

    static func progress(_ colorway: MetalColorway) -> Inks {
        (left: ink("ink.left", colorway), past: colorway.tokens.ink2.color, now: ink("ink.sunday", colorway))
    }

    static func square(_ x: Int, _ y: Int, _ size: CGFloat, _ pitch: CGFloat, _ from: CGPoint) -> CGRect {
        let inset = (pitch - size) / 2
        return CGRect(x: from.x + CGFloat(x) * pitch + inset, y: from.y + CGFloat(y) * pitch + inset, width: size, height: size)
    }

    /// As large as the place allows and in its middle, as a picture on the web fits its box.
    static func fit(_ context: inout GraphicsContext, _ place: CGSize, _ drawn: CGSize) {
        let scale = min(place.width / max(1, drawn.width), place.height / max(1, drawn.height))
        context.translateBy(x: (place.width - drawn.width * scale) / 2, y: (place.height - drawn.height * scale) / 2)
        context.scaleBy(x: scale, y: scale)
    }

    /// A row of dots that fills: the ones gone, the one now, the ones to come.
    static func fill(_ context: inout GraphicsContext, count: Int, at now: Int, pulse: Bool, inks: Inks, square: (Int) -> CGRect) {
        var left = Path(), past = Path(), lit = Path()
        for index in 0..<max(0, count) {
            if index > now { left.addRect(square(index)) }
            else if index == now, pulse { lit.addRect(square(index)) }
            else { past.addRect(square(index)) }
        }
        context.fill(left, with: .color(inks.left))
        context.fill(past, with: .color(inks.past))
        context.fill(lit, with: .color(inks.now))
    }
}
