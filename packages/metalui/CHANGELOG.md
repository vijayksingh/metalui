# Changelog

All notable changes to `@unlocalhosted/metalui`. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/) (while the package is `0.x`, a minor version may change behaviour, and every such change is listed under **Changed**).

## Unreleased

## 0.7.1 - 2027-01-02

### Added

- SwiftUI: `metalPanels(keep: \.yourSetting)` passes an `EnvironmentKey` of your own on to menus, popovers and everything else that opens in a panel. Language, reading direction, text size, colorway and your model objects go along by themselves.

### Changed

- SwiftUI: a panel no longer gets the whole environment of the place it opens from, which is what broke its keys. If the content of a popover reads a setting of your own, or SwiftData's `modelContext`, name it once with `metalPanels(keep:)`.

### Fixed

- A link in running text can be changed to a longer address again, up to what its `footprint` allows. 0.7.0 refused one that needed more room than the link took up already.
- The focus ring of an accordion header is drawn inside the header. It ran through the first line of an open section. React and SwiftUI.
- SwiftUI on the Mac: the arrow keys, Return and typed letters work in an open menu, select, menu bar, navigation panel, person cue and the fold of a path. In 0.7.0 they did nothing there. The address field of a link cue, the calendar of a date picker and the search of recent tags have the keyboard as soon as they open, and a key pressed while a panel is still opening isn't lost.
- SwiftUI: a panel that closes inside an animation goes at once. The calendar of a date picker stayed for half a second after a day was chosen, and a tooltip after the pointer had left.
- SwiftUI: the up and down arrows open a select that has the keyboard. A row that scrolls under a still pointer no longer takes the highlight from the arrow keys.
- SwiftUI: VoiceOver says which row of a menu, select or person cue the keys are on. On iPhone and iPad it reads an open panel and not what is behind it.
- SwiftUI: a text area with more lines than it shows draws its last line. It was left blank until someone wrote in it.
- SwiftUI: an island that has the keyboard shows its ring, and the corners of a low popover no longer have a grey edge.
- SwiftUI, in an app that reads from right to left: the arrow of a sorted table column points up or down.

## 0.7.0 - 2027-01-02

### Added

- [Passcode field](https://metalui.dev/components/passcode-field): a sign-in code or a PIN, with a socket for each character. Each key drops into place as you type, and a pasted code fills the row. Pass the result of your check as `state`: a right code latches flush and the dash turns into a tick, a wrong one stays to be corrected. React and SwiftUI (`MetalPasscodeField`).
- [Tag field](https://metalui.dev/components/tag-field): several tags, names or addresses in one field, typed, picked from suggestions or pasted as a list. Backspace picks up the last tag before it removes it, and a word still being typed is added when you leave. React and SwiftUI (`MetalTagField`).
- [Tree](https://metalui.dev/components/tree): a nested list with one or several rows chosen, full keyboard control and branches that load when opened. A branch slides open like a drawer and only transforms move. React and SwiftUI (`MetalTree`).
- [Frosted icons](https://metalui.dev/icons/frosted) in SwiftUI: `MetalFrostedIcon(.music, size: 48, tone: .cobalt, selected: isOn)`, with the same 100 names, 13 tones and poses as React. Each part springs from one pose to the next; the steps an act takes on the way are on the web only.
- Frosted icons in the shadcn registry, one item each: `npx shadcn@latest add https://metalui.dev/r/frosted-play.json`.
- `morphSeconds` from `@unlocalhosted/metalui/icons`: how long a morph plan takes on its spring, for drawing a morph yourself.
- SwiftUI: a text field and a search opener (`MetalField`, `MetalSearchField`), [Folder](https://metalui.dev/components/folder), [Line handles](https://metalui.dev/components/line-handles), [Day](https://metalui.dev/components/day) and [Code card](https://metalui.dev/components/code-card). The library had none of them in SwiftUI.
- SwiftUI: 22 components that were placeholders are written in full: Accordion, Alert dialog, Avatar, Breadcrumbs, Card, Checkbox group, Combobox, Form field, Menubar, Navigation menu, Number field, Pagination, Popover, Preview card, Radio group, Scroll area, Sheet, Sidebar, Skeleton, Split pane, Table and Textarea. Options were added to most of them; each page on the site shows its SwiftUI code.
- The SwiftUI additions above, the frosted icons and the floating panels under Changed compile for macOS and iOS. They haven't been tried on screen yet, so treat them as a preview and report what looks wrong.
- `MenuSection` in [Menu](https://metalui.dev/components/menu): rows under a heading such as "Sort by", with a rule above it unless it comes first. React.
- `TooltipSide` in [Tooltip](https://metalui.dev/components/tooltip): the side that every tooltip inside it opens on, for a bar that sits under the thing it acts on. React.
- Tab and Shift Tab step through the rows of the [Command palette](https://metalui.dev/components/command-palette), as the arrow keys do. React.

### Changed

- Menus, [Select](https://metalui.dev/components/select), [Combobox](https://metalui.dev/components/combobox), [Popover](https://metalui.dev/components/popover), dialogs, the command palette and the navigation menu open quicker. They grow from their trigger, can be read in 140 ms and are gone in 100 ms. A menu or popover opened by a key is there at once. React and SwiftUI.
- [Button](https://metalui.dev/components/button), [Toggle](https://metalui.dev/components/toggle) and the tool [Icon button](https://metalui.dev/components/icon-button): under the pointer a cap gains light on its face and shadow under it, and keeps still. A key in a [Button group](https://metalui.dev/components/button-group) shows its hover on bone too. React and SwiftUI.
- The thumb of [Tabs](https://metalui.dev/components/tabs), [Switcher](https://metalui.dev/components/switcher) and [Pagination](https://metalui.dev/components/pagination) lands exactly where it's going. It used to run past the end of its track on a long jump. `SlidingIndicator`'s `spring` prop does nothing now and is deprecated.
- [Checkbox](https://metalui.dev/components/checkbox): the tick is drawn in about 200 ms, down from about 300 ms.
- A chevron turns in about 200 ms, together with what it opens.
- [Table](https://metalui.dev/components/table): sorted rows slide in a short way. They used to cross in one spot, words on top of words.
- [Sidebar](https://metalui.dev/components/sidebar): it folds at once. Its words are gone in 100 ms and are never cut on the way back.
- A label that changes again before it has finished rolling shows the new words at once, so a value can be read while a key is held.
- [Morphing icons](https://metalui.dev/icons/morph): the three dots go round the middle one and land on the tips of the cross, so the icon keeps its size on the way. The plus or minus of a zoom icon is drawn out of the lens's rim. A tick reads as a tick about 30 ms sooner, and the night reaches the sun sooner.
- SwiftUI: a click on a button, toggle, radio key, link or person cue no longer takes the keyboard from the field someone is typing in. Tab reaches what is pressed when the Mac's Keyboard navigation is on, as it does Apple's own. To have Tab reach all of it always, set `.environment(\.metalKeyboardStops, true)`. That used to cover tool buttons and the Island only.
- SwiftUI: a switcher, tabs, radio keys, a radio group, ink picks and a calendar are one keyboard stop each, on what is chosen, and the arrow keys move the choice. A calendar was 42 stops, and opened with the keyboard on a day of the month before.
- SwiftUI `MetalMorphIcon` performs the new icon's act as soon as the change is over, about 0.4 s after it starts instead of 0.8 s.
- SwiftUI: menus, selects, tooltips, popovers and pickers open in a panel of their own, so on a Mac they can reach past the edge of the window. Tooltips no longer need `metalTooltipHost()`.
- SwiftUI: `metalSheet` draws MetalUI's own sheet, from the trailing edge. It used to show the system's; pass `edge: .bottom` for one that rises from the bottom. A popover opens below its button, as on the web; pass `arrowEdge: .top` for the old side.

### Fixed

- [Sheet](https://metalui.dev/components/sheet): a dragged sheet stays under the finger. It moved twice as far.
- Dial: a press on the ring lands where it was pressed, and a quick turn is followed over the top or straight across the middle. Anything more than half a turn from the value used to send it to the nearest end and keep it there. A press on the disc takes hold of it without moving it, a drag lands on whole steps, and a slow scroll on a trackpad no longer races. React and SwiftUI. In React it also follows the pointer on a canvas that is scaled, turned or tilted.
- [Numeric cue](https://metalui.dev/components/numeric-cue) and [Date cue](https://metalui.dev/components/date-cue): a drag counts from where it began, one step for 2 px, so back at that spot the first value is back. It depended on how fast the pointer went. Past a limit the value waits there until the pointer has come back, in SwiftUI too. The label of a [Number field](https://metalui.dev/components/number-field) is dragged the same way. None of them locks the pointer any more, which a browser announces with a banner. A click opens a number for typing, and a right click no longer takes hold of it. A converted amount no longer shows arithmetic noise such as `560.0000000000003 min`, and the date's two bubbles don't cover each other.
- [Enum cue](https://metalui.dev/components/enum-cue): the choices above and below sit on a plate while it's held. They lay bare over the neighbouring lines. React and SwiftUI. A mouse drag on any of these cues no longer draws the keyboard's ring.
- Dial: on the web an empty dial shows no dot on its track, and the ring is as long as it was designed, its ends at seven and five o'clock. The code couldn't read the shared value and used its own. In a wound [Time scrubber](https://metalui.dev/components/memory-scrubber) the day ticks stand outside the ring; they were squeezed between it and the knob. React and SwiftUI.
- SwiftUI: a click on a choice cue, a day or a row of a tree no longer draws the focus ring. It comes with the first key.
- [Button](https://metalui.dev/components/button) with `hold`: let go early and the fill slides back in 0.3 s, and an icon's lid closes with it. Both snapped back. Held to the end, the cap settles.
- [Combobox](https://metalui.dev/components/combobox) and [Tag field](https://metalui.dev/components/tag-field): a long list shows seven rows and scrolls. It used to fill the window.
- [Split pane](https://metalui.dev/components/split-pane): `defaultSize={0}` starts a collapsible pane folded away. [Region](https://metalui.dev/components/region) takes a `height` without a `width`.
- [Split pane](https://metalui.dev/components/split-pane): taking hold of the divider no longer moves it, and from its smallest size a pane that can close closes on the next arrow key. It used to shrink step by step.
- [Table](https://metalui.dev/components/table): the arrow on a sorted column shows at full strength under the pointer.
- [Frosted icons](https://metalui.dev/icons/frosted): under reduced motion every icon comes back to rest after the pointer leaves, and a folded corner goes white again.
- [Day](https://metalui.dev/components/day): on a page that reads from right to left the clock no longer lies over the date, and 30 December says "1 day left".
- SwiftUI: an amount with no upper limit takes values over two thousand million, and a date cue with one limit that isn't a date keeps its other limit. It used to shut out every day before today.
- Dial: with no `step`, a step is a hundredth of the range. On a dial from 0 to 1 one arrow key went from end to end. React and SwiftUI.
- [Attachment](https://metalui.dev/components/attachment): the card no longer jumps when its status changes. The new words wrapped to the width of the old ones. [Tag field](https://metalui.dev/components/tag-field): a removed tag is gone before the next one takes its place.
- [Dialog](https://metalui.dev/components/dialog), [Sheet](https://metalui.dev/components/sheet) and [Command palette](https://metalui.dev/components/command-palette): a click right after closing reaches the page. The fading scrim used to take it.
- [Navigation menu](https://metalui.dev/components/navigation-menu): its panel takes the colorway of the place it opens from. So do tooltips and [preview cards](https://metalui.dev/components/preview-card). Everything that opens from a control takes its reduced-motion setting too.
- [Switch](https://metalui.dev/components/switch): a disabled switch no longer stretches when pressed. [Checkbox](https://metalui.dev/components/checkbox): pressing a ticked box, or its label, dims the tick. A half-ticked box stays dark under the pointer; its white dash used to vanish on bone.
- [Toast](https://metalui.dev/components/toast): a toast rises into place and the ones behind it step back. The motion was written and never played.
- [Calendar](https://metalui.dev/components/calendar): the grid no longer goes blank for a moment when the month changes.
- [Passcode field](https://metalui.dev/components/passcode-field): a length over 32 counts as 32.
- A person's mark in a sentence keeps to its row. The disc used to cover the first letter of the name.
- [Dialog](https://metalui.dev/components/dialog), [Alert dialog](https://metalui.dev/components/alert-dialog) and [Popover](https://metalui.dev/components/popover): one with more in it than the window holds scrolls. It used to run off the bottom, with its buttons out of reach.
- SwiftUI: a dialog with a long body scrolls between its title and its buttons, and it gives way in a place narrower than 360 points.
- SwiftUI: rows that share an id or a value all show, each with its own words. The command palette drew one row of four, and the thumb of a switcher could cover a word.
- SwiftUI: a tag field with tags in it no longer shows its label as if it had been typed. Tabs and a switcher with no options draw nothing.
- SwiftUI [Slider](https://metalui.dev/components/slider): two knobs on one spot can be pulled apart again. The press always took the lower one, so a range closed at its start stayed closed. A slider is as tall as its knob and its tick labels; it used to take all the height it was offered.
- SwiftUI: in a window with one field, Tab no longer takes the green ring off a code field or a rename field that is still being typed in, and the code field no longer shows the system's own caret beside ours. The caret is green in every text field, as on the web.
- SwiftUI: a click in the empty middle of a radio button chooses it, and its rows stand as far apart as on the web. An icon that is changing into another still takes the press.
- SwiftUI: whatever Tab reaches shows the green ring, and Space presses it. A toggle and a person or colour cue ignored Space, radio keys showed no ring, and links, ink picks and checkboxes had one that was never drawn.
- SwiftUI: a suggested word in a sentence is accepted when it's pressed. Reaching it with Tab used to be enough.
- [Calendar](https://metalui.dev/components/calendar): on a page that reads right to left, the left and right arrow keys move the way they point. In SwiftUI so do a switcher's, radio keys', a fan's and a tool strip's.
- SwiftUI: the shape that holds a place while something loads is drawn. It was an empty box. So are the sunk fields of a button group's readout and the date picker.
- SwiftUI `MetalDatePicker` with no date says "Choose a day". It said today's date, as if someone had chosen it. Several days read "3 days chosen", as on the web.
- SwiftUI `MetalCalendar` on a page no longer takes the keyboard when it appears. One that opens from a date field still does.
- On a page that reads from right to left: the thumb of a [Switch](https://metalui.dev/components/switch) stays in its track, [Progress](https://metalui.dev/components/progress) and [Slider](https://metalui.dev/components/slider) fill from the right, the arrows of a calendar, pagination, breadcrumbs and an accordion point the right way, and a size such as 320 × 214, code and a row of keys keep their order. The arrow keys in tabs, toolbars, switchers, menus and the navigation menu follow the page's direction by themselves, and so does the divider of a split pane.
- SwiftUI, in an app that reads from right to left: a slider fills from the right and its knob follows the pointer, the focus ring in a button group is on the focused key, and a tooltip, a menu at a click and a tool strip open where they should. Ticks, drawing icons and code aren't turned round, and a size or a row of keys keeps its order.
- SwiftUI: a menu bar or a strip that scrolls no longer cuts the shadows under its buttons flat.
- SwiftUI: the recent tags picker shows which tag the arrow keys are on, and a long list scrolls.
- SwiftUI: a long word stays inside its place, as on the web. Labels, badges, chips, menus and tips end it with an ellipsis, and tabs, toolbars and paths scroll sideways.
- SwiftUI: a spinner or a perfect-shape preview with an endless time, page numbers at the largest count and a spatial field with a frame far away no longer stop the app.
- SwiftUI: a calendar given a broken date opens on today, a readout with no number shows a dash, and a line, mark or lasso that isn't anywhere isn't drawn.
- SwiftUI: the focus ring of a fully round control no longer has a small tick at each end, and in a button group or a split button it follows the bar's rounded ends.
- SwiftUI: a tab, crumb or menu word longer than its row ends in an ellipsis. It used to be cut at both ends.
- SwiftUI: settings rows, attachments, tag fields and drop zones keep their height in a short place, so their words don't lie across what comes next.
- SwiftUI: in a narrow place a lens bar keeps the first letters of its name, and its views scroll. The count shows whole or not at all.
- SwiftUI: a tool strip with no tools, and a tooltip with no words, draw nothing.
- SwiftUI: the two tags of a link card share one row, the time scrubber and a link in a sentence shrink with their place, and a connector's label is a solid chip, as on the web. A colour a swatch can't read shows a clear chip where it used to show black.
- SwiftUI: a long name no longer leaves the words beside it one sliver of a letter, in regions, rows and the search opener.
- SwiftUI: a closing branch of a tree goes back under its row. Its words used to cross the row's.
- SwiftUI: the tool strip says "2 selected", as on the web, and two tools with one id both show.
- A long word stays inside its place in every component. Buttons, tabs and keys end it with an ellipsis, and titles, errors and descriptions wrap. Tabs, toolbars and page numbers with too many items scroll sideways, and menus stay inside the window.
- A number that isn't one no longer reaches the page as `NaN`. A readout shows a dash, a slider or a dial starts at its lower end, and limits work in either order.
- A bad date, language, time zone, colour or unit no longer takes the page down in [Calendar](https://metalui.dev/components/calendar), Date picker, Day, Weather and the inline cues. A cue shows the words it was given and warns once in the console. Colour, date and number cues used to throw.
- Two entries with the same id or name both show, in tables, trees, menus, tags and the command palette. In a [Tree](https://metalui.dev/components/tree) the arrow keys tell them apart, and a node that contains itself is drawn once. In SwiftUI tabs, toggles, selects and tag fields, the arrow keys pass two entries with the same value.
- [Link card](https://metalui.dev/components/link-card): a picture that doesn't load is left out, a long site name ends in an ellipsis, and an address that would run code in the page (`javascript:`, `data:`) isn't a link.
- Bold or emphasised words inside a [Button](https://metalui.dev/components/button) keep their spaces and shorten with the rest of the label. A long waiting label ends in an ellipsis. It used to be cut at both ends.
- The sidebar and the command palette end long names, hints and status lines with an ellipsis.
- [Island](https://metalui.dev/components/island) and other morphing shapes: opening and closing quickly keeps each morph's starting shape, and no longer reports an unhandled error.
- A label that changes in place fits its words inside a scaled page.
- [Swatch](https://metalui.dev/components/swatch) and [Sparkline](https://metalui.dev/components/sparkline) can be used from the keyboard wherever they can be clicked.
- An avatar's initials keep an emoji or an accented letter whole, and a table sorts rows with a missing value last.
- SwiftUI: date, colour and number cues, the slider, the dial and the weather widget no longer stop the app when a value is wrong.
- A [Combobox](https://metalui.dev/components/combobox) inside an invalid form field shows the red ring.
- A refusal shake stays still under `data-mu-motion="reduce"` and `.rm`, as it already did under the system's Reduce Motion setting.
- A morphing icon stops drawing when its change is over. Most changes were finished after 0.43 s and went on redrawing the same picture until 0.8 s.
- A chevron turned by a quarter turn pivots. Half way round it used to look like a T.
- Changing a chevron's direction again while it is still turning takes it back the way it came, at its usual speed. It used to turn over once more, slowly.
- Interrupting synced, offline or sync-error with another of the three keeps the ring still. It used to flip the whole icon.
- SwiftUI `MetalMorphIcon`: interrupting a change no longer jumps back a few frames.

## 0.6.0 - 2026-12-27

### Added

- [Frosted icons](https://metalui.dev/icons/frosted): 100 animated icons for React, each a dark shape behind a sheet of frosted glass. Hover previews what a click does; `selected` plays it and holds the result. 13 tones, or your own colours. Import them from `@unlocalhosted/metalui/icons/frosted` and install `motion` beside MetalUI (an optional peer, used only by this import). A named icon ships only itself. Still SVGs are on each icon's page.
- A `turn` spring (`--mu-spring-turn`, SwiftUI `MetalSprings.turn`; stiffness 90, damping 15) for an icon turning as it becomes the next one.
- `springAt` from `@unlocalhosted/metalui/icons`, and a `kind` on every morph plan (`score`, `turn`, `tick` or `parts`), for drawing a morph yourself.
- A smallest pointer target, `target.min` (`--mu-target-min`, SwiftUI `MetalTarget.min`): a control drawn smaller than 24 pt keeps its look and takes a 24 pt square hit area. The [Toast](https://metalui.dev/components/toast)'s close key uses it.
- Appear and vanish timing for a surface summoned over other work (`--mu-motion-appear`, `--mu-motion-vanish`; SwiftUI `MetalMotionTokens.appear` and `.vanish`): a 140 ms fade and settle in, 100 ms out, instant under reduced motion.
- SwiftUI [Menu](https://metalui.dev/components/menu): `MetalMenuPanel(plated: false)` draws the rows without the plate, for a panel that opens inside a `MetalMorphShape`; `MetalMenuItem.section(_:)` engraves a group's name over its rows; `MetalMenuPanel.height(items:heading:)` gives the panel's height before it is drawn.
- SwiftUI [Tooltip](https://metalui.dev/components/tooltip): `metalTooltipEdge(_:)` sets the side for every tooltip inside a container, and `metalTooltipsHeld(_:)` keeps them hidden while it is true.
- SwiftUI [Command palette](https://metalui.dev/components/command-palette): `empty:` names what was searched when nothing matches; Tab and ⇧Tab step through the rows; a row can carry its section's total (`sectionTotal`) for the header's count.
- SwiftUI tool keys: a [Toolbar](https://metalui.dev/components/toolbar) button's `keyHint` names a key bound elsewhere, such as ⌘C in a menu.
- SwiftUI keyboard stops: with `metalKeyboardStops`, tool buttons and the Island capsule take focus without the Mac's keyboard-navigation setting, and `MetalStopFocus` lets a host bind the capsule to its own focus state. Off by default.
- SwiftUI `MetalFlowLayout` wraps children into rows at their ideal size.
- SwiftUI time scrubber: the readout's `title` may be `nil`.
- A file card recipe on both platforms.
- A `danger` ink per colorway (`--mu-danger`, Tailwind `text-danger`; SwiftUI `tokens.danger`): `#B8352C` on Bone and `#FF8A7E` on Graphite, for danger words on the colorway's own surfaces.

### Changed

- [Morphing icons](https://metalui.dev/icons/morph) (`MorphIcon`, SwiftUI `MetalMorphIcon`) are choreographed. An eye shuts, the night crosses the sun, three dots swing round each other and open into a cross, a satellite goes once round its core. Anything becomes a tick by turning to its edge and leaning over. Other pairs turn like a card, so nothing passes through a half-melted shape. A change takes about 350 ms to read, up from about 210. Chevrons and arrows that only change direction keep their old speed.
- `eye-off` is a shut eye with three lashes instead of an eye with a slash through it, and `moon` is one clean crescent. Both have a new hover motion.
- [Code card](https://metalui.dev/components/code-card): the code face follows the colorway. Bone has a pale screen with inks at 4.5:1 or more; Graphite keeps its dark screen.
- [Swatch](https://metalui.dev/components/swatch): a square chip in its own colour with its value underneath, so it no longer reads as a switch. SwiftUI `MetalSwatch.size` grows by the value's line.
- [Checkbox](https://metalui.dev/components/checkbox): a ticked box on Bone is mid grey instead of near black; the white tick reads at 5.2:1.
- Region: its name uses the display role, larger than the items it holds.
- [Link card](https://metalui.dev/components/link-card), code card, file card, swatch and region sit on the foundations: one 12 pt margin and MetalUI type roles.
- SwiftUI Island: a new title rises in as the old one leaves, and the capsule settles to the new width on the same spring.
- Component descriptions (registry, `llms.txt`, `components.json`, search) are one plain sentence about what each component is for.

### Fixed

- Engraved labels, `readout-dim` and the palette's hint read at 4.5:1 or better on their own surfaces in both colorways; so do code line numbers on Graphite and the link card's path on Bone.
- SwiftUI `MetalMorphShape` growing from `.bottom` or `.trailing` puts its contents on the far side, so a menu meant to rise no longer grows down.
- SwiftUI Island: the capsule never takes a new width in one frame, and it shows its focus ring when a host's Tab lands on it.
- SwiftUI Command palette: the field is named "Search" for screen readers (the web default too); a row that moves to another section shows its new content.
- SwiftUI Toast: the deck's Undo key acts on the card it shows now, not the first one; `bindsUndoShortcut: false` leaves ⌘Z to the host.
- SwiftUI Region: a pinned lens plate is rimmed under Increase Contrast.
- Danger text now meets WCAG AA. The danger rows in [Menu](https://metalui.dev/components/menu) and [Command palette](https://metalui.dev/components/command-palette), a Toast's error, a [Textarea](https://metalui.dev/components/textarea) counter at its limit and a link cue's error used the shared red `#D8453B` in both colorways: 4.1:1 on Bone's menu and 3.7:1 on Graphite's. They use the `danger` ink, at 5.2:1 or better on Bone and 6.3:1 or better on Graphite, on web and SwiftUI.
- The destructive [Button](https://metalui.dev/components/button)'s label meets WCAG AA: its red runs `#D2443A` to `#BC362D` (was `#E6594E` to `#D0433A`), so white reads at 4.5:1 or better across the cap (it was 3.6:1 at the top); the pressed face darkens by the same step.
- [Swatch](https://metalui.dev/components/swatch) no longer reads the host's spacing scale for the gap under its chip.
- `styles.unlayered.css` no longer overrides the host's own theme. Its `:root` block, which sets Tailwind's `--spacing` and fonts, outweighed a host's `:root` when imported after it, so a host's `p-4` shrank from its own scale to 16px. That block now sits inside `:where()`, so the host's values win whatever the import order, as they do with `styles.css`.

## 0.5.1 - 2026-11-04

The first published release of this line. The `v0.5.0` tag was cut but never reached npm: its publish stopped on a type error in the docs site's build config, now fixed. Everything below is in 0.5.1.

### Added

- **Island.** A capsule that says where you are and how things stand. It opens into its panel as one shape, lies flush when open, follows the colorway, and takes events one at a time. SwiftUI: `MetalIsland`, which morphs as one body on the part spring.
- **Dial.** A slider wound into a ring: a knurled disc in a slim groove. A bar winds onto a reel rather than bending, and the host says where the bar's line sits. SwiftUI: `MetalDial`, with `woundSize` for hosts laying out around the disc.
- **One shape, many states.** A motion principle and primitive for anything that changes what it shows: the outline travels on the surface spring with true corners while the content dissolves inside it ([the principle](https://github.com/vijayksingh/metalui/blob/main/docs/ONE-SHAPE.md); see it on [Motion](https://metalui.dev/foundations/motion)). Morphs run on the platform's View Transitions and snapshot only their own shape. The [Fan](https://metalui.dev/components/fan)'s tray and the Island use it. SwiftUI: `MetalMorphShape`, which can pin its part across the growing edge (`align`), and token springs.
- **Time scrubber** folds to a pill where room is short, narrows with its slot up to 330 px, and winds into the Dial.
- **Glass face** without the bezel: a bare face keeps only the blurred lift.
- Colorway following for the [Toast](https://metalui.dev/components/toast)'s Undo key, the [size readout](https://metalui.dev/components/size-readout) and the Island.
- [Tool keys](https://metalui.dev/components/tool-strip) lift under the pointer (web and SwiftUI).
- [Menu](https://metalui.dev/components/menu) and [command palette](https://metalui.dev/components/command-palette) have a class of their own; the menu's gap is a prop. [Link card](https://metalui.dev/components/link-card): a host can set its width, and size reports the preview height.
- The [selection frame](https://metalui.dev/components/selection-frame) is quiet while you write (only the caret) and full while you select.
- SwiftUI parity for wrapping labels, settings rows, quiet writing and a real `MetalEmptyState` ([empty state](https://metalui.dev/components/empty-state): sunk well, arrival, compact).

### Changed

- **Every component inherits the CSS habits, linted on the shipped CSS** ([the habits](https://github.com/vijayksingh/metalui/blob/main/docs/CSS_HABITS.md)): hover looks only under a fine pointer; inline sides are logical, so a right-to-left page mirrors; overlays size against `svh`/`dvh`, never `vh`; stacking orders are named tokens; every duration and curve comes from the motion language; inner scrollers keep their scroll; a focus shown as a fill also carries a ring for forced colours; every ellipsis states its truncation; titles that wrap balance their lines; text entries never make iOS zoom the page.
- [Settings](https://metalui.dev/components/settings) rows wrap their text and drop the control under it when narrow; a row without its control lays out its sentence.

### Fixed

- Duration tokens are read in seconds.
- [Icon](https://metalui.dev/icons) motion starts on hover only under a fine pointer, and the reduced-motion hover cancel sits behind the same gate.
- [Fan](https://metalui.dev/components/fan): folding by an outside click returns focus from a hidden option to its cap, and the picker focuses the chosen option once its morph lands.
- SwiftUI: the mono role is SF Mono, not Courier; the time scrubber winds as one shape; `MetalEnumCue`'s body is split so Swift 6.2 type-checks it in time.
- [Slider](https://metalui.dev/components/slider) measures the control by its layout box, not its screen box. The [numeric cue](https://metalui.dev/components/numeric-cue)'s scrub scale holds its width while the value changes.
- [Toast](https://metalui.dev/components/toast): the deck folds again after you dismiss the card under the pointer. Removing that card meant the deck never heard the pointer leave, so it stayed fanned out until hovered again. While it is open, a pointer anywhere outside it now folds it (after any card still animating out); nothing listens while it is folded.

## 0.4.1 - 2026-10-06

### Fixed

- **SwiftUI builds again on Xcode 16 (Swift 6.1).** 0.4.0 compiled only with Swift 6.4, so `swift build` and the iOS Simulator build failed on Xcode 16.4, CI's macOS runner included. Four expressions that newer compilers resolve implicitly are now explicit: `MetalButton`'s width conversion, two `Double`/`CGFloat` mixes in `MetalSlider`'s marks and ticks, `MetalStatus`'s lamp diameter, and `MetalEnumCue`'s body, which is split so the type-checker solves it in parts. Nothing changes on screen. Verified with `swift build` and the iOS Simulator build on Xcode 16.4.

## 0.4.0 - 2026-10-06

### Added

- **SwiftUI on iOS 17.** `Package.swift` now declares `.macOS(.v14), .iOS(.v17)`, and CI builds both macOS and the iOS Simulator. The AppKit-only parts got UIKit twins: icons, fonts, the Fan (closes on a tap outside, keys from a hardware keyboard), Slider, the brush cursor (drawn into the canvas, since iOS has no pointer cursor), snap guides (system selection feedback), the command palette (sized from its container) and ToolStrip arrow keys. `MetalHaptic` plays through UIKit feedback generators on iOS. `MetalHapticWebViewBridge` is macOS only.
- **30 new glyphs**, all morphable with `MorphIcon` and shipped as custom SF Symbols for `MetalIcon`. Transfer and record: `copy`, `save`, `download`, `upload`, `send`, `external`. Adjustment and visibility: `settings`, `filter`, `sort`, `eye`, `eye-off`, `lock`. Status and environment: `info`, `warning`, `sun`, `moon`, `sidebar`. Action and identity: `stop`, `attach`, `retry`, `person`, `bell`, `palette`. Levels: `volume`, `brightness`. Playback: `play`, `pause`. And `coin` (an amount of money), `spark` (a finished edit, played once) and `sidebar-collapsed` (the sidebar folded to its rail, so `sidebar` ↔ `sidebar-collapsed` morphs). The set grows from 49 to 79 glyphs.
- **Morphing in SwiftUI**: `MetalMorphIcon` (and `MetalMorphTurn`) is the same morph as React's `MorphIcon`. It runs the web planner itself (bundled as `MetalMorph.generated.js`), so both platforms take the same path from one glyph to the next. It plans only when the meaning or turn changes, and it stays still under Reduce Motion, while disabled and while the scene is inactive.
- `act` on `Icon` (React) and `act:` on `MetalIcon`: increase it after a host result to play the glyph's act once. A trigger that arrives during an act is ignored.
- **Hold to confirm** on `Button`: `hold` (`true` for 800 ms, or a number of milliseconds) on the destructive and strip-danger caps. Pointer, Space and Enter share one clock. Letting go early, leaving the cap, blur, Escape or a hidden tab cancels, and the action never runs. A short tap shows "Hold to confirm". A darker red fill grows across the cap, and the trash glyph's lid opens during the hold and closes on confirmation. `AlertDialog.Confirm` takes `hold` and `icon`. SwiftUI: `MetalButton(..., hold: true)`, with long press, held Space or Return, and an accessible Confirm action.
- **Async actions in the key**: `Button` `state` (`'idle' | 'waiting' | 'done' | 'error'`, type `ButtonState`) with `waitingLabel`, `doneLabel` and `errorLabel`. The key keeps room for its glyph and its widest label, so its width never changes. The waiting arc appears after `showDelay` (400 ms) and stays for at least `minVisible` (300 ms). The key refuses repeat presses while waiting or done, and announces start and result once through a polite status outside the busy key. `iconOnly` makes a square glyph key that still shows the wait and the result. SwiftUI: `MetalButton(..., state:, waitingLabel:, doneLabel:, errorLabel:, iconOnly:)` and `MetalButtonState`.
- **A shared waiting foundation**: tokens `--mu-waiting-show-delay` (400 ms), `--mu-waiting-minimum-visible` (300 ms) and `--mu-waiting-long-after` (10 s), plus the `useWaiting(state, ref, timing)` hook, which returns `phase` and `long`. `Spinner` adds `active` (stay mounted and switch it), `announce`, a numeric `size` (a host's glyph diameter), `showDelay` and `minVisible`. SwiftUI: `MetalWaiting`, `MetalWaitingPresentation`, `MetalWaitingShape`, and `MetalSpinner(diameter:)`.
- **Calendar ranges and eligibility**: `mode` (`single`, `range`, `multiple`, typed `CalendarMode`, `DateRange` and `CalendarValue`), inclusive `minDays` and `maxDays`, `isDateUnavailable` with `unavailableLabel` (unavailable days can still be focused but not chosen), `weekStartsOn`, ISO `weekNumbers`, `months={2}`, `markedDays`, `readOnly`, a controlled displayed `month` with `onMonthChange`, and `today`. The title opens a month and year picker. SwiftUI: `MetalCalendar` with `selection:`, `range:` (`MetalDateRange`) or `dates:`, plus `.calendarMonths`, `.calendarLocale(_:weekStartsOn:weekNumbers:)`, `.calendarUnavailable`, `.calendarMarks`, `.calendarReadOnly` and `.calendarTimeZone`.
- **Date picker forms and time zones**: `DatePicker` takes `name` (submits `YYYY-MM-DD`, `start/end` or a comma-separated list), `required`, `readOnly`, `presets` (`DatePickerPreset`), Clear and Today. It also takes `showTime` with `timeZone`, `defaultTimeZone`, `onTimeZoneChange` and `timeZones`: the value is then an instant, and a wall-clock time that falls in a DST gap is refused. `FormField` labels, descriptions and errors reach the typed segments. SwiftUI: `MetalDatePicker` with the same contracts.
- **Slider ranges, vertical sliders and detents**: an array `value` or `defaultValue` draws a range, with `minStepsBetweenValues` and `thumbs` (a name and a disabled flag per knob). Also `orientation="vertical"` with `height`, `centered`, `tone="neutral"`, `detents` (one haptic catch per accepted step), `valueBubble` and `knobIcon`. Page Up and Page Down take large steps, and arrows follow RTL. `onValueChange` also receives Base UI's change details. SwiftUI: `values:`, `minStepsBetweenValues:`, `thumbLabels:`, `disabledThumbs:`, `orientation:`, `centered:`, `tone:`, `detents:`, `valueBubble:` and `knobIcon:`.
- **Radio keys** (`RadioKeys`, with `RadioKeys.Key`, `RadioKeysProps` and `RadioKeyProps`): one form value chosen from latching caps, such as time slots. It is a real radio group with one Tab stop and a hidden native input for `name`, and it takes `required` and `readOnly`. SwiftUI: `MetalRadioKeys`. `ToggleGroup joined` sets toggles in the machined Button group bar.
- Button group: `ButtonGroup` takes `cap` (`standard`, `primary`), `size`, `disabled` (passed to every key) and `rocker`, an optional tilt for exactly two keys. `ButtonGroupReadout` is a value window that is never a tab stop, for a zoom level between two keys. SwiftUI: `MetalButtonGroupReadout`, `MetalButtonGroupToggle` and `MetalSplitButton`.
- **Progress states and shapes**: `state` (`idle`, `running`, `paused`, `failed`, `cancelled`, `complete`; type `ProgressState`), `shape` (`bar`, `slim`, `ring`, `segmented`, `buffered`; type `ProgressShape`), `size` (`compact`, `regular`), `segments`, `buffer`, `detail` and `completeLabel`. Failed shows `sync-error` and complete shows `check` once the fill has finished. SwiftUI: `MetalProgress(..., state:, shape:, size:, steps:, buffer:, detail:, completeLabel:, showValue:)`.
- **Toast results that stay on one card**: `toast.update(id, options)` replaces a live card in place, and `toast.promise(work, { loading, success, error })` (`ToastPromiseOptions`) holds one loading card until the work settles. `glyph` sets a state shape such as `synced`, `offline` or `sync-error`, and `undoShortcut: false` leaves ⌘Z to the host. SwiftUI: `deck.show(_:)` now returns the card's id, plus `deck.update(_:_:)`, `deck.promise(...)`, and `glyph:`, `timeout:` and `undoShortcut:` on `MetalToastModel`.
- **Cues you operate inside the text**: `ColourCue` (hue), `NumericCue` (a quantity with units, scrub and keyboard steps), `EnumCue` (a host's finite states), `DateCue` (a civil day, with `relativeDateWords`), `TagCue` (recent tags, and `TagCue.Picker` for a half-typed `#`), `PersonCue` (known names) and `LinkCue` (edit the written URL; the link stays a real link). Each one edits the source words only after a deliberate gesture, records one Undo per gesture, cancels on Escape, and reserves its widest face so neighbouring words never move. `CueDocument` and `useCueDocument` (`CueSelection`, `CueSourceRange`, `CueDocumentSnapshot`) keep the source text, its UTF-16 selection and its history. SwiftUI: `MetalColourCue`, `MetalNumericCue`, `MetalEnumCue`, `MetalDateCue`, `MetalTagCue`, `MetalTagCuePicker`, `MetalPersonCue`, `MetalLinkCue` and `MetalCueDocument`.
- Mark: `MarkLine` (`presentation="semantic" | "reading"`) sets a sentence of cues on one baseline with room for meaning glyphs. `Mark` takes `meaning` (`time`, `money`, `sleep`, `steps`, `colour`, `person`), `meaningLabel`, `meaningGlyph`, `raw`, `recognition` (plays the recognition once per identity), `formatted` and `inferred`. `tagColor` and `tagIdentity` give a tag its stable colour. SwiftUI: `MetalCueText`, `MetalCueInferred(confirmed:onConfirm:)` and `.metalCuePresentation(.documentLine)`. `ProvenanceTooltip` takes `disabled` (SwiftUI `enabled:`) to stay shut while a cue is being operated.
- **Rename editor** (`RenameEditor`, `MetalRenameEditor`): the name field and its confirm key, for a popover or dialog. It selects the basename without the extension, validates, locks while saving, keeps a failure for retry, and passes the original name to `onRenamed(name, original)` for Undo. `MetalDialog` takes `dismissible:` and draws no empty footer when it has no actions.
- `MenuCheckboxItem` (`MenuCheckboxItemProps`): a menu row that ticks with the checkbox's pen, with `indeterminate` and `closeOnClick` (false by default). SwiftUI: `MetalMenuItem(..., checked:, indeterminate:, closeOnSelect:)`.
- Status badge: `tone` (`default`, `quiet`, `strong`; type `StatusTone`), `surface` (`solid`, `transparent`, `frosted`; type `StatusSurface`), `solid`, `gesture`, and `glyph` (`synced`, `offline` or `sync-error` in place of the lamp, morphing as the words change). SwiftUI `MetalStatusBadge` matches.
- Link: `visited`, `disabled` with `disabledReason` (still focusable, so the reason can be read), `loading` (a sweep under the words while a route loads), `download` with `fileSize`, `kind` (`inline`, `quiet`, `standalone`) and `aria-current="page"`. SwiftUI: `MetalLink(..., external:, visited:, current:, disabled:, disabledReason:, loading:, download:, fileSize:, kind:, action:)`.
- Fan: `Fan.Action` (a glyph key with a tooltip), `Fan.Ink` and `Fan.Width` (named groups of inks and stroke widths), and `label` on `Fan.Label`, so a glyph can name the context. SwiftUI: `MetalFanAction`, `MetalFanInk`, `MetalFanWidth` and `MetalFanLabel(_:icon:)`.
- Tool strip: `selection` and `verbSets` with `verbsFor` (`ToolStripSelection`, `ToolStripVerbSets`) offer only the verbs shared by every selected kind. `anchor` and `boundary` place the strip above a selection and flip or shift it at the edges. `maxVisible` folds extra verbs into More while keeping the destructive verb visible. Items take `icon`, `menu`, `disabledReason`, `busy` and `irreversible` (hold to confirm). SwiftUI: `metalVerbsFor`, `MetalToolStripSelection`, and `anchor:`, `viewport:` and `maxVisible:`.
- Attachment: `uploadState` (`AttachmentUploadState`) shows an explicit complete or failed receipt, and its glyph morphs between upload, check and sync-error. The host decides completion; reaching 100 % never implies success. `onLeaveStart` fires before the removal motion. SwiftUI: `uploadState:` and `onLeaveStart:`.
- Drop zone: `glyph` (`document` by default, or `image`) morphs to `check` on receipt and `close` on refusal, then returns after 1.6 s. SwiftUI `MetalDropZone` adds `icon:`, `maxSize:`, `multiple:`, `compact:` and `onRefused:` (`MetalDropRefusal`).
- Tabs: `orientation="vertical"` for settings panels, and `aria-describedby` per item. SwiftUI: `orientation: .vertical`.
- Textarea: `size` (`regular` and `compact` use Field's UI type; `large`, the default, keeps prose type) and `counterThreshold`. SwiftUI: `size:` and `counterThreshold:`.
- Row: `selected` (a persistent selected plate, with `aria-selected` for row, option, treeitem and tab roles) and `opened` (a leading rail for the row whose detail is open). SwiftUI: `selected:` and `opened:`.
- Checkbox: `mixed`, for a select-all with some children checked.
- Switch: `label` renders visible words that toggle it too. SwiftUI: `showsLabel: true`.
- Avatar: `aria-label` (also on each `AvatarGroup` entry) names the person independently of the initials; `""` hides it from assistive tech. SwiftUI: `accessibilityLabel:`.
- Scroll area: `viewportRef` for the scrollable element, and `onScroll` now listens on the viewport, so wheel, keyboard and programmatic scrolling all reach it.
- Popover: `Popover.Content` takes `anchor`, to open from an existing input without a wrapper button. `AlertDialog.Popup` passes on Base UI's `initialFocus` and `finalFocus`.
- Combobox: `defaultOpen`, `autoFocus` and `renderItem`.
- Tooltip: `onOpenChange`.
- Sidebar: `Sidebar.Toggle` draws the `sidebar` / `sidebar-collapsed` morph by default (`icon` is optional now). SwiftUI: `MetalSidebarToggle(collapsed:)`.
- Meter (SwiftUI): `showValue:`, `valueText:`, `warn:`, `danger:` and `bad:`, matching React.
- **Layout foundations**: `--mu-space-0` … `--mu-space-80`, `--mu-layout-gap-related` (12), `--mu-layout-gap-group` (24), `--mu-layout-gap-section` (48), `--mu-layout-column-min` (240) and a line height for every type role (`--mu-type-*-line`). Tailwind gets `mu-stack`, `mu-cluster` and `mu-auto-grid`, the `*-mu-space-N` steps and `gap-mu-related`, `gap-mu-group` and `gap-mu-section`. SwiftUI: `MetalLayout`.
- Motion helpers: `motionReduced(element)` and `useReducedMotion(element)` read the OS preference and MetalUI's scoped switch (`data-mu-motion="reduce"` or `.rm` on an ancestor). `leaveRow(element, onLeft, { onStart })` makes a row leave one nest down and can be cancelled. SwiftUI: `.metalReduceMotion()` reduces motion for a subtree and adds to the system setting, and `MetalMotionPreference` reads both.
- Colorway across portals: `usePortalColorway(anchor)` copies the nearest `data-mu-colorway` onto a portalled popup and follows live changes.
- Haptics in a Mac web view: `connectWebKitHaptics()` routes `haptic()` to the new SwiftUI `MetalHapticWebViewBridge` (macOS) on a `WKWebView`. `setHapticBridge` now returns a cleanup function that never removes a newer host's bridge. SwiftUI: `MetalHaptic` (`.alignment`, `.detent`, `.refusal`).
- shadcn registry: items for every new component (the seven cues, `rename-editor`), plus shared `morph-icons`, `tick-glyph`, `colorway`, `cue-document` and `life-icons` items that components now depend on.

### Changed

- **Status lamps are re-cut.** An `Led` is now an 8 lens in an opaque dark socket (10 overall; small is 6 in 8). It was a bare 5 or 4 dot. Every lit kind has the same soft halo in new per-colorway inks (`--mu-r-status-ink-*`, measured in `docs/STATUS-COLORS.md`). Status badge words are 12 px sans at 0.01em; they were 9.5 px mono at 0.1em. Meter segments sit in the same socket inside their existing footprint. SwiftUI follows.
- **Lamps behave by default.** `waiting` now breathes and `failed` double-blinks once unless you pass `gesture`; `off` always stays dark. In 0.3.3 every lamp held steady. Pass `gesture="steady"` when amber names a static fact (Avatar presence already does). Looping lamps pause off screen, in a hidden tab, and inside a hidden hover engraving. `MetalLED` matches.
- **Button group is one machined bar.** There used to be separate caps in a sunk tray. Now one raised cap is cut by engraved seams, with square inner faces and only the outer ends rounded; one key sinks and its neighbours stay still. A `ButtonGroup` now applies its own `cap`, `size` and `disabled` to the `Button`s inside it, so a `cap` set on a child is replaced (use `cap="primary"` on the group). `SplitButton` takes its cap and size from its main Button, and its chevron morphs down ↔ up instead of rotating. `MetalButtonGroup` is no longer a placeholder.
- **Controls use the shared glyphs in place of their own drawings.** Accordion, Select, Navigation menu, Split button and Calendar navigation use the shared `chevron`, and a state change now morphs on the settle spring instead of rotating on the part spring. Table sorts with `arrow`. Breadcrumb separators are `chevron`, and the fold key is `more` instead of "…". Pagination uses `chevron`, Combobox clear and Attachment remove use `close`, and Number field steps use `minus` and `plus`. External links and Link card's OPEN use `external`; Link card's OPEN loses its "↗". Past banner and Time scrubber show `clock` on their return key, and Suggestion chip uses `check` and `close`. The chosen row in a Select list is now marked with the checkbox's tick pen, not a green LED.
- **Toast**: each card shows its kind's glyph (`info` for default and loading, `check`, `sync-error`), which morphs as its title turns on the drum. ⌘Z or Ctrl+Z anywhere outside a text field now runs the focused card's Undo, or else the newest one's, and dismisses it; set `undoShortcut: false` to keep the shortcut yourself. Pressing Undo now also dismisses the card. Folded cards share the front card's width, the `+N` count sits in the back card's edge, and one polite status reads the front card. The SwiftUI deck has the same shortcut and folding.
- **Tags look like tags.** A `tag` Mark is a raised tab with a punched hole, in full ink with a stable tint from its name (`tagColor`). It was an ink2 soft pill. A derived tag is dashed until a host confirms it.
- **Spinner** takes the host's ink and glyph size: no sunk well and no fixed green arc. It is a `status` only while it shows. `MetalSpinner` follows and is no longer a placeholder.
- **Date picker**: the field now shows the browser's typed date segments plus a calendar key, not one button showing the formatted date (`editable={false}` restores the button face). `onValueChange` now passes `null` when the field is cleared. The callback is typed by `mode` (`CalendarValue`).
- Attachment fills its host's column; the 240–360 width clamp is gone. Its status line leads with a glyph, and a failure puts Try again on its own line, so the plate grows. `MetalAttachment` is no longer a placeholder.
- Drop zone always shows its glyph well (`document` by default). Before, the well appeared only when you passed `icon`. `MetalDropZone` is no longer a placeholder.
- Link: the hairline grows thicker on hover from the side the pointer entered, a faint row tint appears, and a press sinks the words. The external mark is the 14 `external` glyph instead of a 0.72em arrow. `MetalLink` now renders these states.
- Fan: the picker unfolds as a grouped grid of three columns that arrows move through in two dimensions. A tray wraps on narrow hosts, and its width change scales the material instead of animating `width`.
- SwiftUI `MetalCalendar` draws MetalUI's own six-row grid instead of the system graphical `DatePicker`. `MetalProgress`, `MetalMeter` and `MetalToggle` render MetalUI materials, and `MetalNumberField` uses MetalUI step keys instead of the system `Stepper`. None of these are placeholders any more, so their native look changes.
- Motion that JavaScript drives now follows reduced motion set on a scope, live, and not only the OS setting: icon acts, `MorphIcon`, `Led`, `Spinner`, Slider jumps and `leaveRow`. The scope is `data-mu-motion="reduce"` or `.rm` on any ancestor. The Skeleton sheen also stops under `.rm`.
- shadcn registry: the `tokens` item and all six blocks now require `@unlocalhosted/metalui@^0.4.0` (they required `^0.3.3` and `^0.3.0`, which on 0.x exclude 0.4.0, so `shadcn add` would have installed 0.3.x under components that need the new tokens).

### Removed

- CSS variables `--mu-r-status-led-*` (use `--mu-r-status-lamp-*`, `--mu-r-status-socket-*` and `--mu-r-status-ink-*`) and `--mu-r-select-led-size` and `--mu-r-select-led-slot` (now `--mu-r-select-mark-glyph` and `--mu-r-select-mark-slot`). Also the theme names `--spacing-status-led-size`, `--spacing-status-led-size-small`, `--spacing-select-led-size` and `--spacing-select-led-slot`, and the `tokens.json` keys `recipes.status.props.led` and `recipes.select.props.led`.
- Tailwind utilities `accordion-chevron`, `button-group-chevron`, `navigation-menu-chevron`, `select-led`, `select-led-slot` and `duration-spinner-delay`. The chevrons now morph through `MorphIcon`, and the spinner's delay is the waiting foundation's.

### Fixed

- Glyph morphs choose cleaner paths, on both platforms, because SwiftUI runs the same planner:
  - A part that a tinted body already covers now gathers into a wire that stays, instead of switching off. The plus's upright no longer vanishes on the first frame of plus → minus, and the sidebar's rail marks and the warning dot no longer pop in at rest.
  - A closed ring hides a lone part whatever its shape, so in play → pause the second bar slides out from behind the shrinking triangle instead of budding from its edge.
  - A small tinted mark may now fold flat, so send → stop no longer hooks through the middle.
  - On React, a `MorphIcon` under reduced motion changes its glyph in the same render, so `data-glyph` no longer names the new icon for one frame while the old one is still drawn.
- `--mu-spring-chrome` was `linear(NaN, …)` in 0.3.3, so anything eased with it had no valid curve. It is now sampled correctly.
- Importing one component no longer bundles every other component's recipe data: the package keeps an entry chunk per component.
- Select lists, Menu and ContextMenu popups, and Popovers keep the colorway set on the element that opened them (a nearby `data-mu-colorway`), including when it changes while they are open. Before, they took the document's colorway.
- An Escape that closes a Tooltip now reaches the panel around it, so a surrounding popover or sheet closes on the first Escape.
- Compact `primary` and `destructive` Buttons are now compact (26 tall). The `link`, `graphite` and `strip` caps size their glyph at 14.
- Calendar keeps the displayed month separate from day focus. Focusing a day of a neighbouring month no longer swaps its button, and recreating a `Date` for the same day keeps the month being browsed.
- Sidebar item glyphs no longer add tab stops in Chrome.
- A compact Drop zone truncates its title inside a narrow host instead of overflowing.
- Checkbox, Select and menu ticks settle to their full stroke under reduced motion.
- `ProvenanceTooltip` adds its source to the cue's own `aria-description` instead of replacing it.
- SwiftUI: icons stop playing while disabled or while the scene is inactive. `MetalNumberField`'s step keys have their own names and repeat while held.
- shadcn registry: components that use `MorphIcon` now install it (`morph-icons`), and `suggestion-chip` lists its icons dependency. Installed blocks name their container queries (`@container/block`), so a nested container no longer changes their layout. The AI composer's scroll fade no longer covers its title.

## 0.3.3 - 2026-10-01

### Added

- `@unlocalhosted/metalui/styles.unlayered.css`: `styles.css` without cascade layers, for Tailwind v3 apps (their PostCSS plugin rejects `@layer` rules it has no `@tailwind` directive for, so `styles.css` failed their build). Same rules in the same order; verified in a Vite + Tailwind 3.4 app: styled, interactive, and the host's own `p-4` still 16px.

### Changed

- **Tertiary text and engraved labels now meet WCAG AA (4.5:1) in both colorways.** `ink3` was 2.5:1 on Bone and 3.1 to 4.3:1 on Graphite, and `engrave` 2.7:1 and 3.3 to 3.6:1. Bone `ink3` is now `#6C6C6F` (was `#9A9A9D`), Graphite `ink3` `#939397` (was `#77777B`), and `engrave` is `rgba(40,38,32,.65)` on Bone (was .46) and `rgba(255,255,255,.49)` on Graphite (was .38). Placeholders, captions, hints, counts, tags and engraved labels read a little firmer; ink and ink2 are unchanged. SwiftUI tokens follow.
- The mini icon button (the accept and reject marks inside chips) has a 24 × 24 hit area (WCAG 2.5.8); it looks the same.
- SwiftUI package: `Package.swift` declares macOS 14 only. It listed iOS 17, but eight files use AppKit and the package does not build for iOS; the README, agent guide and `docs/BACKLOG.md` ("SwiftUI on iOS") say so, with the file-by-file port list.

### Fixed

- The npm tarball no longer contains `dist/index.css`, an unreferenced duplicate of `icons.css` (13 kB smaller packed). Nothing imported it; import `icons.css` for icons as before.
- The landing page has a `<main>` landmark and one (visually hidden) `<h1>` once it renders, so it has a heading structure for assistive technology.
## 0.3.2 - 2026-10-01

### Fixed

- TypeScript projects on the legacy `moduleResolution: "node"` can now import `@unlocalhosted/metalui/icons`, `/icons/life` and `/sound` with types (`typesVersions`). CI runs `publint` and are-the-types-wrong on every change.
- Server rendering on React 18 no longer logs `useLayoutEffect does nothing on the server` (25 warnings for Calendar, Checkbox, Combobox and others): components use one shared `useIsoLayoutEffect`, a layout effect in the browser and a plain effect on the server. The shadcn `motion` item includes it.

## 0.3.1 - 2026-10-01

### Fixed

- `theme.css` no longer redefines `--spacing`, `--font-sans` or `--font-mono`. Importing it into an app with its own Tailwind (the shadcn route) used to set the spacing scale to 1px per step, shrinking that app's `p-4`, `gap-2` and `h-10` to a quarter of their size, and to replace its fonts. It now adds names of its own only, so the host's layout and fonts are untouched. `check:host-safe` keeps it that way. The `styles.css` build is unchanged.
- shadcn registry: the `tokens` item imports `tokens.css` and `theme.css` from `@unlocalhosted/metalui` instead of a copied path that Next.js could not resolve; it works in Vite and Next.js (`app/` and `src/app/`) with no edits.
- `Icon` is marked `'use client'` in source, so a copy of it works as a Next.js client component.

## 0.3.0 - 2026-10-01

### Added

- **Blocks in the shadcn registry**: Settings, Studio week, Task inbox, Share panel, AI composer and Availability picker install with `npx shadcn@latest add https://metalui.dev/r/block-<name>.json`, into `components/metalui/screens/<name>/`; they need this package installed.
- **Radio group** (`RadioGroup`, `Radio`): one choice from a short list; the pressed well darkens, releasing latches a pip in while the old one drops out.
- **Textarea** (`Textarea`): grows with what is written between `minRows` and `maxRows`; with `maxLength`, a counter appears near the limit and refuses writing past it.
- **Popover** (`Popover`): a small panel that rises out of its trigger; `Title`, `Description`, `Body`, `Close` slots.
- **Alert dialog** (`AlertDialog`): a question that must be answered; focus starts on Cancel, a click outside is refused.
- **Progress** (`Progress`) and **Spinner** (`Spinner`): a task's progress, known or unknown; steady work that shows only after a beat.
- **Number field** (`NumberField`): step, scrub or type a number; the value turns like a counter drum.
- **Toggle** and **Toggle group** (`Toggle`, `ToggleGroup`): latching push buttons with a lamp.
- **Accordion** (`Accordion`): sections that open in place.
- **Meter** (`Meter`): a level in a range as lit segments, coloured by position (`bad="low"` for a battery).
- **Sheet** (`Sheet`): a panel from the right or bottom edge that follows a drag.
- **Scroll area** (`ScrollArea`): the system's own scrollbar and edge fades.
- **Checkbox group** (`CheckboxGroup`): choices with an optional parent that ticks them in a cascade.
- **Combobox** (`Combobox`): type to find one of many.
- **Form field**, **Fieldset** and **Form** (`FormField`, `Fieldset`, `Form`): labels, descriptions and errors tied to any control; invalid and disabled reach every control inside; `Form` validates on submit and focuses the first field not accepted.
- **Field** sizes `regular` (32) and `compact` (28) for forms, with a visible focus ring; `invalid` and `disabled` on `Field`.
- `invalid` on `Combobox` and `NumberField`; `size` on `Combobox`.
- Checkbox has a pressed state; checkbox group rows press from anywhere on the row.
- A foundation for invalid: `--mu-invalid` per colorway, `--mu-invalid-width`, and the `invalid-ring` utility; `MetalRing.invalidWidth` in SwiftUI.
- `buttonParts` (the button cap's frame and size without its press) for keys that travel their own way.
- **Skeleton** (`Skeleton`): the shape of content still loading, with a slow sheen.
- **Link** (`Link`): inline text that goes somewhere; an external link carries a small arrow.
- **Button group** and **Split button** (`ButtonGroup`, `SplitButton`): caps joined into one bar; an action with a menu of its variants.
- **Breadcrumbs** (`Breadcrumbs`): the way back up; long trails fold into a menu.
- **Pagination** (`Pagination`): pages of results; the current page's lift glides between numbers.
- **Menubar** (`Menubar`): an app's menus in a row; moving along the bar opens the next at once.
- **Navigation menu** (`NavigationMenu`): site sections whose panels open under the bar.
- **Preview card** (`PreviewCard`): a glance at where a link goes, on hover or focus.
- **Calendar** and **Date picker** (`Calendar`, `DatePicker`): a month of days; the chosen day lands with a small press.
- **Avatar** (`Avatar`, `AvatarGroup`): a person, as a photo or initials, with presence.
- **Card** (`Card`): a person's thing on a raised plate that lifts when it can be opened.
- **Attachment** (`Attachment`, `formatBytes`): a file someone attached, with upload progress and failure.
- **Table** (`Table`): rows that travel to their places when sorted; selectable rows.
- **Empty state** (`EmptyState`): a place with nothing in it yet, and how to start.
- **Split pane** (`SplitPane`): two places with a divider you can move, with a detent at the default.
- **Sidebar** (`Sidebar`): an app's side place that folds to a rail with tooltips.
- **Drop zone** (`DropZone`): a place that receives files by drop or by picking; it lights while files are dragged in the window and refuses what it won't take.
- `disabled` on `Tooltip`, to keep it shut without changing the tree.
- A shadcn registry entry for every new component at `https://metalui.dev/r/<name>.json`.

### Changed

- The modal layer (Dialog, Alert dialog, Sheet) moves from `z-index` 30 to 50, above page chrome and still under menus and popovers (60). If your app puts chrome between 30 and 50, it now sits under open dialogs.
- The modal scrim is stronger: half the colorway's own tone with a light backdrop blur (nearly opaque under Reduce Transparency).
- Select, Radio and Textarea draw the shared invalid ring; the recipe values `select.error.*`, `radio.error.*` and `textarea.error.*` are gone (use `--mu-invalid` and `--mu-invalid-width`).
- `Field.Input` and `Textarea` render Base UI's field control, so inside a `FormField` they take its label, description, error and states.

### SwiftUI

- `MetalRadioGroup`, `MetalTextarea`, `MetalPopover`, `MetalAlertDialog`, `MetalProgress`, `MetalSpinner`, `MetalNumberField`, `MetalToggle`, `MetalAccordion`, `MetalMeter`, `MetalSheet`, `MetalScrollArea`, `MetalCheckboxGroup`, `MetalCombobox` and `MetalFormField` exist as work-in-progress placeholders with the React API's shape; web is the reference until they are finished.

### Fixed

- shadcn registry: `add …/button.json` now imports `tokens.css` and `theme.css` into your global CSS, so a copied component is styled. Files land under `components/metalui/` in the same layout as the package, so imports between components, `motion` and `icons` resolve; shared code comes as `motion`, `icons` and `icon-components` items, and each item lists the components it uses. Removed components are no longer served.

## 0.2.1

Earlier releases are recorded in the git history and tags (`v0.1.0`, `v0.2.0`, `v0.2.1`).
