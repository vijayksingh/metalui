# MetalUI: agent integration guide

MetalUI is a set of Soft Hardware components: bone and graphite soft-touch plastic, smoked glass, knurled metal, LEDs, and press-in mechanics. Each component exists as React on Base UI (`@unlocalhosted/metalui`) and as SwiftUI (the `MetalUI` Swift package), and the two render the same material recipes.

## Setup

React:

```sh
npm install @unlocalhosted/metalui
```

```tsx
import '@unlocalhosted/metalui/styles.css'; // once, at the app root
import '@unlocalhosted/metalui/icons.css';  // once, if you use icons
```

The package is ESM only: use `import`, not `require()`. In a Tailwind v3 app import `@unlocalhosted/metalui/styles.unlayered.css` instead of `styles.css` (the same rules without cascade layers, which Tailwind v3's PostCSS rejects). Components are client components (they carry `"use client"`), so they work in Next.js App Router.

Or copy the source into your project with the shadcn CLI (Tailwind v4): `npx shadcn@latest add https://metalui.dev/r/<name>.json`. The first install also adds `@unlocalhosted/metalui` and imports its `tokens.css` and `theme.css` into your global CSS, which is what styles the copied component; files land under `components/metalui/` in the same layout as the package, so imports between components resolve. Whole screens (blocks) install the same way as `https://metalui.dev/r/block-<name>.json` into `components/metalui/screens/<name>/`. Both routes work in Vite and Next.js (`app/` and `src/app/`). Release notes: https://metalui.dev/changelog.

SwiftUI: add the package `https://github.com/vijayksingh/metalui` and `import MetalUI`. It needs macOS 14 or iOS 17.

## Global rules

- **Colorway:** set `data-mu-colorway="bone" | "graphite"` on any ancestor, or use `.metalColorway(.bone)` in SwiftUI. Without it, the system color scheme decides. Don't restyle materials with custom backgrounds, borders or shadows.
- **Signal color:** one per object, at most. Phosphor green marks intent (focus, selection, live state), never a call to action. Red is destructive only. `--mu-success` always sits beside a check glyph and `--mu-warning` beside a label or glyph, never hue alone. `--mu-photon` is for its listed places only. Status LEDs: green on, amber waiting, red failed, blue capture or link kind, off idle.
- **Feelings tints** (`.mu-tint-ember | blush | tide | spark | graphite | dusk | iris`, SwiftUI `.metalTint(.blush)`): only on glyphs that carry a feeling, or a moment with an unmistakable one (a date is affection, a party is joy). The tint names the kind of feeling (joy, affection, calm, wonder, neutral, low, tension), never its strength, which the glyph's shape shows. The tint colors the glyph's stroke, so the line itself evokes the feeling; a tinted glyph's vessel is not filled. Never red or green, never on words, never for status or intent. Off under Increase Contrast and inside `data-mu-untinted` (`.metalUntinted()`), so the glyph must read without it.
- **Motion:** it comes from the component, and reduced motion is built in. Don't add your own transitions on top. Under Reduce Motion each spring class resolves one way (`tokens.json` `springs.*.reduced`): part, object, hinge and refusal apply at once; surface and settle lose travel and fade in place; release (the press) plays as authored. Lift is two motions (T5): a hover lift rides `settle` (one step, no overshoot, still by the time the pointer leaves); a land (a drop into place) rides `object`, a stop, and rare. Web: ride `--mu-spring-<class>-d` and multiply enter or exit offsets by `--mu-travel-<class>`; `data-mu-motion="reduce"` on any ancestor forces the policy. SwiftUI: `.metalAnimation(.settle, value:)` or `MetalMotion.resolve(_:reduceMotion:)`, never `accessibilityReduceMotion` directly.
- **Read motion policy:** `motionReduced(element)` combines the OS preference with `data-mu-motion="reduce"` on an ancestor and the docs site motion switch. `useReducedMotion(element)` subscribes to live changes for rendering; both are SSR safe.
- **Remove a row:** `leaveRow(element, onLeft, { onStart })` uses the release spring and the row's own nest distance. Capture neighboring bounds in `onStart`, remove in `onLeft`, and cancel on unmount. OS or scoped Reduce Motion removes rows immediately; the release spring for a pressed cap remains unchanged.
- **Carry a colorway through a portal:** `usePortalColorway(anchorElement)` reads the nearest explicit ancestor colorway and follows changes. Copy its result to `data-mu-colorway` on the portalled positioner; keep the popup outside clipping containers. SwiftUI carries `.metalColorway()` through its environment.
- **Choose by component name.** Only use exports listed in `components.json` and `icons.json`. Never invent names.
- **Show real outcomes.** An animation never stands in for a real result such as a save, delete or sync.

- **Extending styles:** read https://metalui.dev/css-system.md first. It covers layout utilities, spacing steps, cascade order and overrides.

---

## Components

Find the component here, then read its guide before you use it: `https://metalui.dev/r/<name>.md`. The guide has its props, states, accessibility rules and what not to use it for. `https://metalui.dev/components.json` is this list as data.

- [Accordion](https://metalui.dev/r/accordion.md) `Accordion`: Sections that open and close in place. The panel grows to fit its content and the chevron turns to point down.
- [Alert dialog](https://metalui.dev/r/alert-dialog.md) `AlertDialog`: A dialog for a question that needs an answer, such as deleting something. Focus starts on Cancel, and a click outside only shakes it.
- [Attachment](https://metalui.dev/r/attachment.md) `Attachment`: A small raised card for an attached file. It fills while uploading, offers a retry when that fails, and shows a check once it's confirmed.
- [Avatar](https://metalui.dev/r/avatar.md) `Avatar, AvatarGroup`: A person as a small raised disc, with initials until the photo loads and a light for their status. A group spreads apart on hover.
- [Block silhouette](https://metalui.dev/r/block-silhouette.md) `BlockSilhouette`: What a canvas block turns into when you zoom far out: one flat shape that still says its kind and is cheap to draw by the thousand.
- [Breadcrumbs](https://metalui.dev/r/breadcrumbs.md) `Breadcrumbs`: Shows where you are in a nested structure and lets you jump back up. Long paths fold their middle levels into a menu.
- [Brush cursor](https://metalui.dev/r/brush-cursor.md) `BrushCursor`: The pointer while you draw or erase: a dot as wide as the stroke, or a dashed ring the size of what the eraser removes.
- [Button](https://metalui.dev/r/button.md) `Button`: A pill button that presses in when you click it. It can wait for async work, show how it went, and ask you to hold to confirm.
- [Button group](https://metalui.dev/r/button-group.md) `ButtonGroup, ButtonGroupReadout, SplitButton`: Related buttons, or a split button, cut from one raised bar. Each one presses separately.
- [Calendar](https://metalui.dev/r/calendar.md) `Calendar, DatePicker`: A calendar for picking one day, a range, or several separate days, with typed input and time zones.
- [Card](https://metalui.dev/r/card.md) `Card`: A raised card for a picture, a title, some text and actions. When the whole card is a link, it lifts on hover.
- [Checkbox](https://metalui.dev/r/checkbox.md) `Checkbox (Dimple)`: A checkbox that turns from a recessed well into a dark pressed key with a drawn tick. It also has an in-progress state.
- [Checkbox group](https://metalui.dev/r/checkbox-group.md) `CheckboxGroup`: Several checkboxes with an optional parent. Ticking the parent ticks the rows one after another from the top.
- [Chip](https://metalui.dev/r/chip.md) `Chip`: Small labels for tags, suggestions and glass surfaces, with an optional status light, icon or trailing button.
- [Code card](https://metalui.dev/r/code-card.md) `CodeCard, tintCode`: Code on a canvas, in a dark glass card with line numbers and a header that names the language and the number of lines.
- [Colour cue](https://metalui.dev/r/colour-cue.md) `ColourCue`: A hex colour inside a sentence that you can click to open a colour picker. The line of text doesn't shift.
- [Combobox](https://metalui.dev/r/combobox.md) `Combobox`: Type to find one option in a long list. The menu resizes as the rows filter, and the highlight glides between them.
- [Command palette](https://metalui.dev/r/command-palette.md) `CommandPalette`: A ⌘K menu with sections, marked search matches, keyboard shortcuts, pinned commands, and dangerous ones in red.
- [Connector](https://metalui.dev/r/connector.md) `Connector`: A line or arrow between two canvas blocks. It has a label in the middle, dots on hover, and handles when you select it.
- [Date cue](https://metalui.dev/r/date-cue.md) `DateCue`: A date inside a sentence that you can step by day or week, or hold to open a calendar.
- [Day](https://metalui.dev/r/day.md) `Day, DayTile, DAY_LINES`: Today as a tear-off calendar page, with the date in dots, a pixel clock and the year's progress. There is a small date tile too.
- [Dial](https://metalui.dev/r/dial.md) `Dial`: A slider rolled up into a round knob. Turn it by dragging, scrolling or using the keyboard.
- [Dialog](https://metalui.dev/r/dialog.md) `Dialog`: A modal dialog over a dimmed page. Focus stays inside, and Escape or a click outside closes it.
- [Dot display](https://metalui.dev/r/dot-display.md) `DotDisplay`: A small screen of square dots for drawing your own graphics. It changes in steps, like an old display, with no fading in between.
- [Draw picks](https://metalui.dev/r/draw-picks.md) `InkPicks`: Five ink colours and three line widths to pick from. The one in use sits recessed.
- [Draw tools](https://metalui.dev/r/draw-tools.md) `DrawTools`: The drawing tools of a canvas toolbar: pen, pencil, marker, shapes and eraser, with five inks and three widths.
- [Drop zone](https://metalui.dev/r/drop-zone.md) `DropZone`: A tray that takes files by drop or by click. It lights up while you drag over the window, and shakes at a file it can't take.
- [Empty state](https://metalui.dev/r/empty-state.md) `EmptyState`: What to show when there's nothing yet: an icon, a line about what belongs here, and a button to start.
- [Enum cue](https://metalui.dev/r/enum-cue.md) `EnumCue`: A value in a sentence that has a fixed set of options. Click, scroll, drag or use the arrow keys to change it.
- [Fan](https://metalui.dev/r/fan.md) `Fan`: A small canvas toolbar that shows the current choices and unfolds the rest when you open one.
- [Field](https://metalui.dev/r/field.md) `Field, SearchField`: A text input with room for an icon in front and shortcut keys behind. SearchField is the version that opens search.
- [Filter bar](https://metalui.dev/r/filter-bar.md) `FilterBar, LensBar`: Shows which filter is on: the query, how many blocks match, and buttons to change the view, pin it or close it.
- [Folder](https://metalui.dev/r/folder.md) `Folder`: A folder on the canvas that holds other blocks. A few peek out of the top, and they fan out when you hover.
- [Form field](https://metalui.dev/r/form-field.md) `FormField, Fieldset, Form`: Puts a label, a hint and an error message around any input. The error slides out from under the control.
- [Glass face](https://metalui.dev/r/glass-face.md) `GlassFace`: A dark glass bezel with a little glare, for anything that should look like a small screen.
- [Glyph](https://metalui.dev/r/glyph.md) `Glyph`: Icons at three fixed sizes, coloured to match the text beside them.
- [Hover engraving](https://metalui.dev/r/hover-engraving.md) `HoverEngraving`: Rest your pointer on a canvas block and its type and tags appear beside its first line.
- [Icon button](https://metalui.dev/r/icon-button.md) `IconButton`: A button with only an icon: a dark tool key that stays pressed with a green light, a flat round one, or a tiny one for chips.
- [Island](https://metalui.dev/r/island.md) `Island`: A status capsule at the top of the window with a light, the workspace's name and a menu. Short messages roll through it.
- [Keycap](https://metalui.dev/r/kbd.md) `Kbd`: A keyboard key drawn as a small raised cap, for shortcuts in menus, toolbars and toasts.
- [Label](https://metalui.dev/r/label.md) `Label`: The library's text styles: headings, readouts, counts and small engraved captions. A label can also be edited in place.
- [Lasso](https://metalui.dev/r/lasso.md) `Lasso`: The box you draw on an empty canvas to select things, with a count of what it touches.
- [LED](https://metalui.dev/r/led.md) `Led`: A small status light to put beside words. It pulses while waiting, blinks twice on a failure, and holds steady with reduced motion.
- [Line handles](https://metalui.dev/r/line-handles.md) `LineHandles`: The two handles on a line or arrow. They show on hover, and you can drag them when the line is selected.
- [Link](https://metalui.dev/r/link.md) `Link`: A text link whose underline grows from where your pointer enters. It has visited, loading and unavailable states.
- [Link card](https://metalui.dev/r/link-card.md) `LinkCard, linkHueDegrees`: A link as a dark glass card tinted by its site, with the address and an Open button.
- [Link cue](https://metalui.dev/r/link-cue.md) `LinkCue`: A web address inside editable text. It still works as a link, and a separate field lets you edit the full URL.
- [Mark](https://metalui.dev/r/mark.md) `Mark, MarkLine, tagIdentity, tagColor, MarkUrl, MarkInferred, MarkUrgency, MarkLife (Cue*)`: Marks words in a sentence with an underline, a tag, a colour swatch, a URL chip or an urgency dot. The line spacing stays the same.
- [Menu and correction popover](https://metalui.dev/r/menu.md) `Menu, ContextMenu, MenuItem, MenuCheckboxItem, MenuSeparator`: A dropdown or right-click menu with headings, shortcuts, and red items for dangerous actions.
- [Menubar](https://metalui.dev/r/menubar.md) `Menubar`: An app's menus across the top of the window. Open one, then move across to open the next.
- [Meter](https://metalui.dev/r/meter.md) `Meter`: A level in a range, shown as a row of green, amber and red lamps that light up in sequence when it changes.
- [Navigation menu](https://metalui.dev/r/navigation-menu.md) `NavigationMenu`: A site's main navigation with panels of links. The panel slides and resizes as you move between sections.
- [Number field](https://metalui.dev/r/number-field.md) `NumberField`: A number you can type, step with plus and minus, or drag. The digits roll, and they shake at the limit.
- [Numeric cue](https://metalui.dev/r/numeric-cue.md) `NumericCue`: An amount inside a sentence. Drag up or down to change it, sideways to convert the unit, or type it.
- [Pagination](https://metalui.dev/r/pagination.md) `Pagination`: Page numbers with previous and next. A raised marker glides to the page you pick, and long ranges fold.
- [Passcode field](https://metalui.dev/r/passcode-field.md) `PasscodeField`: A field for a sign-in code or a PIN, with a socket for each character. Each key drops into place as you type.
- [Past banner](https://metalui.dev/r/past-banner.md) `PastBanner`: The banner a canvas shows while you look at its past, with the moment you're seeing and a button back to now.
- [Perfect preview](https://metalui.dev/r/perfect-preview.md) `PerfectPreview`: Draw a rough shape and hold the pen still. The clean shape appears as a faint outline, then replaces your stroke.
- [Person cue](https://metalui.dev/r/person-cue.md) `PersonCue`: A person's name in a text that opens a picker with faces. The full name stays in the document.
- [Popover](https://metalui.dev/r/popover.md) `Popover`: A small panel that opens from a button and fades out where it is when you close it.
- [Preview card](https://metalui.dev/r/preview-card.md) `PreviewCard`: Shows the picture, title and description behind a link after you rest your pointer on it.
- [Progress](https://metalui.dev/r/progress.md) `Progress`: How far a task has come, as a bar, a ring, steps or a buffered track. It covers paused, failed and finished too.
- [Provenance tooltip](https://metalui.dev/r/provenance-tooltip.md) `ProvenanceTooltip, ProvenanceProvider`: Tells you where a marked word in the text came from: a rule, a guess with its confidence, or you.
- [Radio group](https://metalui.dev/r/radio.md) `RadioGroup, Radio`: Pick one option from a short list. The old choice pops out as the new one latches in, like the buttons on an old radio.
- [Region](https://metalui.dev/r/region.md) `Region, RegionRow`: A named area you draw on the canvas. It can carry a grouping rule, and it lights up when you drag something over it.
- [Rename editor](https://metalui.dev/r/rename-editor.md) `RenameEditor`: Rename a file or an object in place. It selects the name for you, checks it before saving, and lets you undo.
- [Row](https://metalui.dev/r/row.md) `Row`: A row for lists, panels and menus. It lifts when selected and strikes its text when done.
- [Rule](https://metalui.dev/r/rule.md) `Rule`: A thin engraved line between two parts of an interface, for light surfaces and dark toolbars.
- [Scroll area](https://metalui.dev/r/scroll-area.md) `ScrollArea`: Scrolls the way your system does, with a thin bar that widens when you reach for it and edges that fade.
- [Select](https://metalui.dev/r/select.md) `Select`: Pick one option from a list. It opens right over the button, with the current choice marked by a green light.
- [Selection frame](https://metalui.dev/r/selection-frame.md) `SelectionFrame`: The green frame around whatever you've selected on the canvas, with eight resize handles and a readout of the size.
- [Settings](https://metalui.dev/r/settings.md) `Settings`: A settings page as sections of rows. Each row has a name, a line of detail and a control on the right.
- [Sheet](https://metalui.dev/r/sheet.md) `Sheet`: A panel that slides in from the side or the bottom. It follows your finger when you drag it and leaves when you flick it.
- [Sidebar](https://metalui.dev/r/sidebar.md) `Sidebar`: An app's side navigation, with a highlight that glides to the current place. It folds down to a strip of icons.
- [Size readout](https://metalui.dev/r/size-readout.md) `SizeReadout`: A small pill that shows a measurement on the canvas: an object's size, how many are selected, or the zoom.
- [Skeleton](https://metalui.dev/r/skeleton.md) `Skeleton`: Keeps a place for content that's still loading. It appears after a short wait, to keep quick loads from flashing.
- [Slider](https://metalui.dev/r/slider.md) `Slider`: A metal knob on a groove, for one value or a range. It can snap to steps, show the value in a bubble, and stand upright.
- [Snap guides](https://metalui.dev/r/snap-guides.md) `SnapGuides`: The green lines that show when something you drag lines up with its neighbours: solid for edges, dashed for centres.
- [Sparkline](https://metalui.dev/r/sparkline.md) `Sparkline`: A tiny line chart for a card or a row of text. It copes with gaps, marks the latest point and can show the average.
- [Spatial field](https://metalui.dev/r/spatial-field.md) `SpatialFieldCanvas`: The dot grid behind a canvas. It clears around objects and gets stronger in the selected area.
- [Spinner](https://metalui.dev/r/spinner.md) `Spinner`: For a wait of unknown length, inside an icon or a button. It appears after a moment, to spare quick tasks the flicker.
- [Split pane](https://metalui.dev/r/split-pane.md) `SplitPane`: Two panes with a divider you can drag. It snaps to its default size, or shut, and works with the keyboard.
- [Status badge](https://metalui.dev/r/status.md) `StatusBadge`: A small badge with a status word and a light or an icon, in quiet, tinted, frosted and solid versions.
- [Suggestion chip](https://metalui.dev/r/suggestion-chip.md) `SuggestionChip`: Asks about something the app isn't sure it recognised, beside the block in question. You accept it or dismiss it.
- [Surface](https://metalui.dev/r/surface.md) `Surface`: The materials every piece is made of, as a container you can put anything in: raised plastic, frosted glass and dark chrome.
- [Swatch](https://metalui.dev/r/swatch.md) `Swatch`: A colour as a glossy chip with its hex code on it. Click it to open a picker.
- [Switch](https://metalui.dev/r/switch.md) `Switch`: An on/off switch for settings that apply right away. The knob slides across and the track fills green.
- [Switcher](https://metalui.dev/r/switcher.md) `Switcher`: A segmented control for choosing between a few options. The raised thumb glides to the one you pick.
- [Table](https://metalui.dev/r/table.md) `Table`: A table with sorting and checkboxes. When you sort a column, each row travels to its new place.
- [Tabs](https://metalui.dev/r/tabs.md) `Tabs`: Tabs that switch between panels. The new panel slides in from the side you moved to.
- [Tag cue](https://metalui.dev/r/tag-cue.md) `TagCue`: A tag inside a sentence. Click through the recent ones, or type # to search for another.
- [Tag field](https://metalui.dev/r/tag-field.md) `TagField`: Several tags or names in one field. Type a word and add it, pick from suggestions, or paste a whole list.
- [Textarea](https://metalui.dev/r/textarea.md) `Textarea`: A text box that grows as you write. Near the limit a counter fades in, and it shakes when you go over.
- [Time scrubber](https://metalui.dev/r/time-scrubber.md) `TimeScrubber, MemoryScrubber`: A timeline for going back through a canvas's history, with marks for days and moments and a link back to now.
- [Toast](https://metalui.dev/r/toast.md) `ToastProvider, useToast`: A short message at the bottom after you do something, with Undo. Several stack up, fan out on hover and swipe away.
- [Toggle](https://metalui.dev/r/toggle.md) `Toggle, ToggleGroup, RadioKeys`: A button that stays pressed until you press it again. A small lamp on it lights while it's on.
- [Tool strip](https://metalui.dev/r/tool-strip.md) `ToolStrip`: The bar of actions that appears next to what you've selected. It shows the actions that all of it shares.
- [Toolbar and tool button](https://metalui.dev/r/toolbar.md) `Toolbar, ToolButton, ToolbarSeparator, ToolbarSearch`: A floating strip of round tool buttons, with separators, a search field, and tooltips that show shortcuts.
- [Tooltip](https://metalui.dev/r/tooltip.md) `Tooltip, TooltipProvider`: Names an icon button and its shortcut. Move along a row of buttons and the next one shows right away.
- [Tree](https://metalui.dev/r/tree.md) `Tree`: A nested list you open, close and choose from, such as folders or an outline. Branches slide open like drawers.
- [Weather](https://metalui.dev/r/weather.md) `Weather, WeatherTile, WeatherGlyph, WEATHER_SKIES, weatherScene, moonAge, moonPhaseName`: The weather as a small object: a dot-matrix sky that follows the time of day, the temperature, and the next hours and week.
- [Well](https://metalui.dev/r/well.md) `Well`: The recessed shape behind inputs, slider tracks, dark strips and drop areas.

---

# Icons

`@unlocalhosted/metalui/icons` has 79 Soft Hardware glyphs: monoline + duotone on a 24×24 grid, with a 1.7 stroke. Each glyph has an authored one-shot act on hover or press, then rests. Icons inherit `currentColor`. A static icon (`animate={false}`) at 16px or below uses a tuned small cut with a heavier stroke.

```tsx
import { SendAwayIcon, Icon } from '@unlocalhosted/metalui/icons';

<Button cap="destructive"><SendAwayIcon size={16} />Delete</Button>
<Icon name="synced" size={13} title="Synced" />
```

- **Signal levels:** `volume` names adjustable sound level; `brightness` names adjustable light level. Bell describes a notification event, while Sun/Moon describe daylight/night. Pair the level glyph with a real accessible control and its current value.
- **Actions and identity:** `stop` ends an operation; `retry` attempts it again (`redo` is an editor operation). `attach` catches a file; `person` names a profile or assignee; `bell` names a notification; `palette` chooses a paint or appearance family. These glyph acts describe a contact and rest; they never imply a successful operation.
- **Status and environment:** `info` names information; `warning` names a warning with its triangular enclosure. Morph `sun` ↔ `moon` when changing colorway. `sidebar` describes a rail in a fixed window; turn 180 for a rail on the right. Always retain a visible or accessible status label.
- **Adjustment and visibility:** `settings` adjusts values; `filter` narrows results; `sort` orders rows (turn for the reverse order). Morph `eye` ↔ `eye-off` when the same key changes visibility; `lock` describes access. The hidden state is the same eye, shut, and the lid closes on the way.
- **Transfer and record:** `save` retains a document; `download` receives into this device; `upload` transfers to the service; `send` dispatches a message. `copy` takes a paper copy to the clipboard (`paste` retrieves it, `duplicate` creates another object). `external` opens another context. Pair the glyph with the action verb.
- **Triggering:** an icon inside any element with the class `mu-icon-trigger` plays from that element, and MetalUI Buttons already have it. Otherwise the icon plays from its own hover and press.
- **Accessibility:** icons without `title` are decorative (`aria-hidden`). Give icon-only controls an `aria-label`.
- **State glyphs morph:** `MorphIcon` (copy, check, plus, close, minus, menu, arrows, chevrons, play/pause, download/upload) transforms into another state glyph instead of being replaced: `<MorphIcon name={copied ? 'check' : 'copy'} size={14} />`.
- **Disabled:** web disabled triggers and SwiftUI `.disabled(true)` ancestors prevent acts, holds and hover effects. Disabling a native host cancels its active clocks at rest; an enabled decorative glyph still responds to `act` requests.
- **Static:** `animate={false}` keeps a glyph static. Reduced motion does this automatically.
- **SwiftUI and SVG:** the same glyphs ship as custom SF Symbols, plus static and animated SVGs at `https://metalui.dev/icons/svg/<name>.svg`.

- **Tools:** `SelectIcon`, `TextIcon`, `NoteIcon`, `ImageIcon`, `LinkIcon`, `DrawIcon`, `PenIcon`, `MarkerIcon`, `LineIcon`, `ArrowIcon`, `RectangleIcon`, `EllipseIcon`, `EraserIcon`, `LayoutIcon`, `TidyIcon`, `SearchIcon`, `ZoomInIcon`, `ZoomOutIcon`, `FitIcon`, `SettingsIcon`, `FilterIcon`, `SortIcon`, `PersonIcon`, `PaletteIcon`, `VolumeIcon`, `BrightnessIcon`, `SidebarIcon`, `SidebarCollapsedIcon`, `RegionIcon`, `TaskIcon`, `TagIcon`, `CalendarIcon`, `DocumentIcon`, `MeIcon`
- **Actions:** `DuplicateIcon`, `CopyIcon`, `SaveIcon`, `DownloadIcon`, `UploadIcon`, `SendIcon`, `ExternalIcon`, `EyeIcon`, `EyeOffIcon`, `StopIcon`, `AttachIcon`, `RetryIcon`, `SendAwayIcon`, `TrashIcon`, `GroupIcon`, `UngroupIcon`, `PinIcon`, `BoardIcon`, `ShareIcon`, `UndoIcon`, `RedoIcon`, `MoreIcon`, `CloseIcon`, `PlayIcon`, `PauseIcon`, `CheckIcon`, `PlusIcon`, `MinusIcon`, `ChevronIcon`, `SeedIcon`
- **Status:** `LockIcon`, `BellIcon`, `InfoIcon`, `WarningIcon`, `SunIcon`, `MoonIcon`, `SyncedIcon`, `OfflineIcon`, `SyncErrorIcon`, `CaptureIcon`, `PasteIcon`, `KeeperIcon`, `SparkIcon`, `CoinIcon`, `ClockIcon`

Each icon's name, words and what it does on hover and press are in `https://metalui.dev/icons.json`.

## Frosted icons

`@unlocalhosted/metalui/icons/frosted` has 100 larger icons: a dark shape behind a sheet of frosted glass. In React they need `motion` (`npm install motion`) and no stylesheet. To copy one into a project instead: `npx shadcn@latest add https://metalui.dev/r/frosted-<name>.json`. In SwiftUI they are `MetalFrostedIcon`, with the same names.

```tsx
import { FrostedMusicIcon } from '@unlocalhosted/metalui/icons/frosted';

<button className="mu-icon-trigger" aria-pressed={on} onClick={() => setOn(!on)}>
  <FrostedMusicIcon size={48} tone="cobalt" selected={on} />Music
</button>
```

- **Use them** at 32 px and up, where a picture helps: a home screen, an empty state, a tool rail, a large tab. For a glyph beside a word, use the icons above.
- **State:** hover and keyboard focus preview the click. `selected` plays the act and holds its result; false plays it back. The icon never selects itself. `pose` holds one pose still.
- **Tone:** `tone` is one of graphite, slate, cobalt, iris, rose, ember, moss, spruce, ink, volt, lemon, signal, flamingo, or your own `{ back, mark }`. Use one tone for a group.
- **From data:** `<FrostedIcon name="music" />` carries the whole set; a named import ships one icon. `searchFrostedIcons('bell')` finds names by meaning.
- **Reduced motion:** each state shows at once.
- **SwiftUI:** `MetalFrostedIcon(.music, size: 48, tone: .cobalt, selected: isOn)`. Hover and press come from the MetalUI control it sits in, else hover comes from the pointer over it. `.disabled(true)` dims it. `pose: .hover` holds one pose, `accessibilityLabel:` names it, and your own colours are `MetalFrostedTone(back: (0x5E5E60, 0x2B2B2D), mark: (0x4B4B4D, 0x252526))`. Each part springs straight from one pose to the next. Previous, next and the snow globe end where they began, so nothing moves when they are selected.

- **Controls:** `FrostedPlayIcon`, `FrostedReplayIcon`, `FrostedPreviousIcon`, `FrostedNextIcon`, `FrostedStepIcon`, `FrostedFrameStepIcon`, `FrostedSlowIcon`, `FrostedTimelineIcon`, `FrostedAudioIcon`, `FrostedCopyIcon`, `FrostedDownloadIcon`, `FrostedExternalIcon`, `FrostedOpenLargerIcon`, `FrostedCloseIcon`, `FrostedResetIcon`, `FrostedSearchIcon`, `FrostedCompareIcon`, `FrostedVersionsIcon`, `FrostedFormattingIcon`, `FrostedTryItIcon`
- **Interface:** `FrostedSwitchIcon`, `FrostedSelectionIcon`, `FrostedMenusIcon`, `FrostedNavigationIcon`, `FrostedScrollingIcon`, `FrostedGesturesIcon`, `FrostedFormsIcon`, `FrostedFilteringIcon`, `FrostedListsIcon`, `FrostedFeedbackIcon`, `FrostedLoadingIcon`, `FrostedTextEditingIcon`, `FrostedSurfacesIcon`, `FrostedLayoutIcon`, `FrostedLayoutMotionIcon`, `FrostedResponsiveIcon`, `FrostedHugeCanvasIcon`
- **Making:** `FrostedDesignIcon`, `FrostedTypeIcon`, `FrostedColourIcon`, `FrostedSpacingIcon`, `FrostedAlignmentIcon`, `FrostedStandardsIcon`, `FrostedCraftIcon`, `FrostedRenderingIcon`, `FrostedBlocksIcon`, `FrostedBuildUpIcon`, `FrostedSketchIcon`, `FrostedTraceIcon`, `FrostedAnnotationIcon`, `FrostedDraftingIcon`, `FrostedInternalsIcon`, `FrostedToolboxIcon`, `FrostedWorkshopIcon`
- **Motion and sound:** `FrostedMotionIcon`, `FrostedTransitionIcon`, `FrostedKeyframeIcon`, `FrostedFlipbookIcon`, `FrostedCradleIcon`, `FrostedFeelIcon`, `FrostedSurpriseIcon`, `FrostedBeforeAfterIcon`, `FrostedDepthParallaxIcon`, `FrostedMultiplaneIcon`, `FrostedCinemagraphIcon`, `FrostedTileIcon`, `FrostedSoundIcon`, `FrostedMusicIcon`, `FrostedRhythmIcon`
- **Story and data:** `FrostedStoryboardIcon`, `FrostedScriptIcon`, `FrostedSceneIcon`, `FrostedCropIcon`, `FrostedMediaIcon`, `FrostedSnowGlobeIcon`, `FrostedChartIcon`, `FrostedScalesIcon`, `FrostedStructureIcon`
- **Things:** `FrostedHomeIcon`, `FrostedFolderIcon`, `FrostedCalendarIcon`, `FrostedCardsIcon`, `FrostedPeopleIcon`, `FrostedLaunchIcon`, `FrostedEntriesIcon`, `FrostedVocabularyIcon`, `FrostedBookshelfIcon`, `FrostedStickersIcon`, `FrostedAlarmIcon`
- **Writing:** `FrostedPencilIcon`, `FrostedFountainPenIcon`, `FrostedBallpointIcon`, `FrostedBrushIcon`, `FrostedNeonIcon`, `FrostedPrismIcon`, `FrostedGlitterIcon`, `FrostedHighlighterIcon`, `FrostedLetterStackIcon`, `FrostedLetterCandyIcon`, `FrostedLetterGlassIcon`
