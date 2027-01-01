# Line handles

The presence of a drawn line or arrow. React: `LineHandles` from `@unlocalhosted/metalui`. SwiftUI: `MetalLineHandles`.

## Use it for

- A line or arrow drawn with the Line or Arrow tool that is not a connector.

## Don't use it for

- Rectangles, ellipses and strokes: use `SelectionFrame` (eight handles).
- Connectors: `Connector` has the same chrome built in.

## States

| State | Look |
|---|---|
| rest | nothing |
| hover | green halo along the line, hollow dot at each end (part spring fade) |
| selected | halo, a handle at each end; dragging one moves that end |

Uses the connector recipe's halo, dot and handle, so every selection on the canvas looks alike. Sizes keep their screen size (`scale`).

## API

| React | SwiftUI | Notes |
|---|---|---|
| `from`, `to` | `from:`, `to:` | the two ends, in the canvas's own coordinates |
| `state` | `state:` | rest, hover or selected |
| `scale` | `scale:` | the canvas scale, 1 at 100 % |
| `onHandlePointerDown` | `onHandlePress:` | an end was pressed, while selected |
| none | `onHandleDrag:` | the end, and where it would go. Called from the press on |
| none | `onHandleRelease:` | the end was let go |

On the web the host follows the pointer itself after the press. In SwiftUI the handle keeps the drag and says where its end would go, so the host snaps that point and redraws the line:

```swift
MetalLineHandles(from: line.from, to: line.to, state: isSelected ? .selected : isHovered ? .hover : .rest, scale: zoom,
                 onHandleDrag: { end, point in line.move(end, to: snap(point)) }, onHandleRelease: { _ in clearGuides() })
```

Put it over the line, inside the transformed canvas, with its top left corner at the canvas's origin.
