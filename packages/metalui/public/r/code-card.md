# Code card

Code as a glass object. A custom block: `GlassFace` with a dark screen of numbered, tinted lines and a `Chip` tag. React: `CodeCard` (and `tintCode`) from `@unlocalhosted/metalui`. SwiftUI: `MetalCodeCard`.

## Use it for

- A fenced block of code placed on a canvas: `● CODE · SWIFT · 6 LINES` over the lines.

## Don't use it for

- Inline code in prose, or an editor. It shows code; it does not edit it.

## Anatomy

260 to 460 wide: `GlassFace` (bezel 6, radius 22; screen radius 16 with its glare). The screen pads 40 above, 12 at the sides and 8 below, and follows the colorway: pale on bone, dark on graphite. `Chip variant="glass"` with a code `Led` at 10 / 10. The code is 10.5 mono on a 17 line, with numbers 18 wide. Its inks are the `code-card` recipe's `tint.*`, each at 4.5:1 or more on its screen. At most 18 lines show; the tag counts all.

## Why custom

The tinted code is drawn by no component. The bezel, glare and tag are `GlassFace` and `Chip`.

## API

| React | SwiftUI | Notes |
|---|---|---|
| `code` | `code:` | |
| `lang` | `lang:` | in the tag, uppercase |
| `maxLines` | `maxLines:` | default 18 |
| `tag` | `tag:` | the host's words; default CODE · LANG · N LINES |

`tintCode(code, maxLines)` returns the escaped, tinted HTML the card renders.

```swift
MetalCodeCard(code: fence.text, lang: "swift")
MetalCodeCard(code: patch, lang: "diff", diff: fence.classes)
```

In SwiftUI the card is drawn by `MetalCodeFace`, which holds the bezel, the tints and the diff bands. `MetalCodeFace.size(for:maxLines:)` is its size before it is drawn, for a canvas that lays blocks out. A line too long for the card ends in an ellipsis.

## Tokens

The code-card recipe (screen, code, tint, chip inset), the glass-face and chip recipes.

## Diff fences

A fence tagged `diff` tints whole lines: added lines a faint green band with a green `+`, removed lines a faint red band with a red `-`, context lines plain; `+++` and `---` headers are context. Pass the core's classes (`diff` in both, one per line, from the fence's `classes`) so both clients tint the same lines; without them the card classes the lines the core's way.
