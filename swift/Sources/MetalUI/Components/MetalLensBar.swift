import SwiftUI

// Lens bar. Mirrors components/lens-bar from MetalLensBarMetrics, the plate frost and MetalSegmented.

/// How a lens shows its answer.
public enum MetalLensMode: String, CaseIterable, Sendable {
    case place, list, table, timeline, gallery

    public var title: String {
        switch self {
        case .place: return "In Place"
        case .list: return "List"
        case .table: return "Table"
        case .timeline: return "Timeline"
        case .gallery: return "Gallery"
        }
    }
}

/// Where a lens's matches came from, in the host's words ("VIA …", "KEYWORDS ONLY").
/// `waiting` lights the amber LED while an answer is on its way.
public struct MetalLensSource: Sendable, Equatable {
    public let label: String
    public let waiting: Bool
    public init(_ label: String, waiting: Bool = false) {
        self.label = label
        self.waiting = waiting
    }
}

/// Names the question a lens asks, counts its matches and switches views; pin and close at the end.
public struct MetalLensBar: View {
    let query: String
    let count: Int?
    let source: MetalLensSource?
    @Binding var mode: MetalLensMode
    let modes: [MetalLensMode]
    let onPin: (() -> Void)?
    let onClose: () -> Void

    @Environment(\.metalColorway) private var colorway
    @MetalMotionPreference private var reduceMotion
    @State private var arrived = false

    public init(query: String, count: Int? = nil, source: MetalLensSource? = nil, mode: Binding<MetalLensMode>, modes: [MetalLensMode] = MetalLensMode.allCases, onPin: (() -> Void)? = nil, onClose: @escaping () -> Void) {
        self.query = query
        self.count = count
        self.source = source
        _mode = mode
        self.modes = modes
        self.onPin = onPin
        self.onClose = onClose
    }

    public var body: some View {
        let t = colorway.tokens
        let label = MetalType.label
        let travel = MetalMotion.resolve(.surface, reduceMotion: reduceMotion).allowsTravel
        HStack(spacing: MetalLensBarMetrics.gap) {
            MetalIcon(.search, size: MetalLensBarMetrics.glyph).foregroundStyle(t.ink2.color)
            // The count and the source carry their own gap, so one that goes leaves no hole. The row gives the views theirs.
            MetalLensRow {
                Text(query).font(.metal(MetalType.title)).foregroundColor(t.ink.color).lineLimit(1)
                    .layoutValue(key: MetalLensPart.self, value: .name)
                if let count {
                    Text("\(count) \(count == 1 ? "MATCH" : "MATCHES")").font(.metal(label)).tracking(label.trackingPoints).foregroundColor(t.engrave.color)
                        .padding(.leading, MetalLensBarMetrics.gap)
                        .metalWholeOrGoes()
                        .layoutValue(key: MetalLensPart.self, value: .count)
                }
                if let source {
                    HStack(spacing: MetalLensBarMetrics.noteLedGap) {
                        if source.waiting {
                            Circle().fill(MetalShared.ledAmber.gradient(diameter: MetalCue.urgencyLed))
                                .frame(width: MetalCue.urgencyLed, height: MetalCue.urgencyLed)
                        }
                        Text(source.label)
                            .font(.metal(label)).tracking(label.trackingPoints).foregroundColor(t.engrave.color)
                    }
                    .padding(.leading, MetalLensBarMetrics.gap)
                    .metalYieldsOrGoes()
                    .layoutValue(key: MetalLensPart.self, value: .source)
                }
                if !modes.isEmpty {
                    MetalSwitcher("View", selection: $mode, options: modes.map { ($0, $0.title) }, size: .compact)
                        .layoutValue(key: MetalLensPart.self, value: .views)
                }
            }
            if let onPin { MetalLensBarButton(icon: .pin, label: "Pin as a live region", action: onPin) }
            MetalLensBarButton(icon: .close, label: "Close lens", action: onClose)
        }
        .padding(.leading, MetalLensBarMetrics.padStart)
        .padding(.trailing, MetalLensBarMetrics.padEnd)
        .frame(height: MetalLensBarMetrics.height)
        .metalYields()
        .metalFrost(.plate, in: Capsule(style: .continuous))
        .opacity(arrived ? .one : .zero)
        .offset(y: arrived || !travel ? 0 : -MetalLensBarMetrics.enterDrop)
        .scaleEffect(arrived || !travel ? 1 : MetalLensBarMetrics.enterScale)
        .onAppear { withMetalAnimation(.surface, reduceMotion: reduceMotion) { arrived = true } }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Lens: \(query)")
    }
}

private struct MetalLensPart: LayoutValueKey {
    enum Part { case name, count, source, views }
    static let defaultValue = Part.name
}

/// The name, the count, the source and the views on one line. Short of room, the source goes first and then the count.
/// The name keeps its first letters and the views about one word; what is over goes to the name, then to the views,
/// which scroll. An `HStack` shares by how far each can shrink, so one more digit in the count could cut the name.
private struct MetalLensRow: Layout {
    /// One view's name and the start of the next, enough to see that it scrolls.
    private static let viewsLeast = metalFewLetters * 1.5

    static var layoutProperties: LayoutProperties {
        var properties = LayoutProperties()
        properties.stackOrientation = .horizontal
        return properties
    }

    private struct Slot { let gap: CGFloat; let width: CGFloat; let offer: ProposedViewSize }

    private func slots(_ room: CGFloat?, _ subviews: Subviews) -> [Slot] {
        typealias Part = MetalLensPart.Part
        let gap: CGFloat = MetalLensBarMetrics.gap, longest: CGFloat = MetalLensBarMetrics.queryMax
        var wants: [Part: CGFloat] = [:]
        for item in subviews {
            let part = item[MetalLensPart.self], own = item.sizeThatFits(.unspecified).width
            wants[part] = part == .name ? min(own, longest) : part == .views ? own + gap : own
        }
        let tight = room.map { $0.isFinite && wants.values.reduce(.zero, +) > $0 + 0.01 } ?? false
        var gets = wants
        if tight {
            let name = wants[.name] ?? .zero, count = wants[.count] ?? .zero, views = wants[.views] ?? .zero
            var left = max(.zero, room ?? .zero)
            func take(_ part: Part, _ most: CGFloat) {
                let more = max(.zero, min(most - (gets[part] ?? .zero), left))
                gets[part, default: .zero] += more
                left -= more
            }
            gets = [:]
            take(.name, min(name, metalFewLetters))
            // Less than a few letters of a view is no use to anyone: the name has it instead.
            if left >= metalFewLetters { take(.views, min(views, Self.viewsLeast)) }
            if left >= count { take(.count, count) }
            take(.name, name)
            if gets[.views] != nil { take(.views, views) }
            take(.source, left)
        }
        return subviews.map { item in
            let part = item[MetalLensPart.self], got = gets[part] ?? .zero, before = part == .views && got > gap ? gap : .zero
            // With room to spare the views aren't told a width, or their strip would take it for all the room there is.
            let offer = ProposedViewSize(width: tight || part == .name ? got - before : nil, height: nil)
            return Slot(gap: before, width: min(item.sizeThatFits(offer).width, tight ? got - before : .infinity), offer: offer)
        }
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let row = slots(proposal.width, subviews)
        return CGSize(width: row.reduce(.zero) { $0 + $1.gap + $1.width },
                      height: zip(subviews, row).map { $0.sizeThatFits($1.offer).height }.max() ?? .zero)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var x = bounds.minX
        for (item, slot) in zip(subviews, slots(proposal.width, subviews)) {
            item.place(at: CGPoint(x: x + slot.gap, y: bounds.midY), anchor: .leading, proposal: slot.offer)
            x += slot.gap + slot.width
        }
    }
}

private struct MetalLensBarButton: View {
    let icon: MetalIconName
    let label: String
    let action: () -> Void
    @Environment(\.metalColorway) private var colorway
    @State private var hovering = false

    var body: some View {
        let t = colorway.tokens
        Button(action: action) {
            MetalIcon(icon, size: MetalLensBarMetrics.glyph, interaction: MetalIconInteraction(isHovered: hovering))
                .foregroundStyle((hovering ? t.ink : t.ink2).color)
                .frame(width: MetalLensBarMetrics.iconButton, height: MetalLensBarMetrics.iconButton)
                .background(Circle().fill(t.ink.color.opacity(hovering ? MetalLensBarMetrics.iconHoverOpacity : .zero)))
                .contentShape(Circle())
        }
        .buttonStyle(.plain)
        .metalPressStop(ring: MetalLensBarMetrics.iconButton / 2, press: action)
        .onHover { hovering = $0 }
        .metalAnimation(.settle, value: hovering)
        .help(label)
        .accessibilityLabel(label)
    }
}
