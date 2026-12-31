# Tree

A nested list you open, close and choose from: folders, an outline, a project's files. React: `Tree` from `@unlocalhosted/metalui`. SwiftUI: `MetalTree`. Base UI has no tree, so the keyboard and roles follow the WAI-ARIA tree view pattern. The chosen row is the row recipe's lifted list look; the `tree` recipe adds the sizes, the rail and the drawer.

## Use it for

- Things inside things, two levels or more, where people open what they need and choose from it.

## Don't use it for

- One level (use rows, or a sidebar). Sections of prose (use an accordion). Where you are in a path (use breadcrumbs). An app's main places (use a sidebar).

## Anatomy

- Row: 28 tall. A chevron's slot, an optional 14 glyph, the name, an optional readout at the end. Each level steps in by 16.
- Chevron: right when shut, down when open. A row with nothing inside keeps the slot, so names line up.
- Rail: an engraved line from a branch down the side of what it holds.
- Light: a closed branch that hides the chosen row shows a small green dot.

## States and motion

| State | Look | Motion |
|---|---|---|
| open | the chevron points down | the rows slide out from under the branch, and the rows below ride on the edge, on the settle spring |
| close | the chevron points right | the drawer slides back on the release spring |
| toggled part-way | – | it turns round from where it is |
| chosen | a lifted row | – |
| loading (`loading` on an open branch) | an arc in the chevron's place, after 400 ms | – |
| hover | a light wash, ink text | – |
| focus | the green ring on one row | – |
| disabled | 40 %; it can be reached and opened, not chosen | – |

Reduce Motion: branches open and close at once.

Opening moves rows by transform only. The tree takes its new height at once, so give it a place of its own to scroll in rather than stacking content under it.

## API

| React | SwiftUI |
|---|---|
| `items`: `{ id, label, icon, trail, children, branch, loading, disabled }` | `items:` (`MetalTreeNode`) |
| `value`, `defaultValue`, `onValueChange` (ids) | `selection:` |
| `selection`: `single`, `multiple`, `none` | `mode:` |
| `expanded`, `defaultExpanded`, `onExpandedChange` (ids) | `expanded:` |
| `onAction(id)`: ↩ or a double click on a row that isn't a branch | `onAction:` |
| `aria-label`, `aria-labelledby` | `label` |

```tsx
<Tree
  aria-label="Outline"
  items={[
    { id: 'walk', label: 'Morning walk', icon: <Icon name="region" />, children: [
      { id: 'jetty', label: 'North jetty', icon: <Icon name="note" /> },
    ] },
  ]}
  defaultExpanded={['walk']}
  value={chosen}
  onValueChange={setChosen}
/>
```

To load a branch when it is opened, give it `branch: true`. When its id arrives in `onExpandedChange`, set `loading: true`, then replace it with its `children`.

## Keyboard and accessibility

- Tab goes to one row: the last one used, else the chosen one, else the first. Tab again leaves the tree.
- ↑ and ↓ move and choose. → opens a branch, then goes to its first row. ← closes it, or goes up to its parent. Home and End go to the ends. Typing a name goes to it.
- ↩ opens or closes a branch, or runs `onAction`. Space chooses. `*` opens every branch at that level.
- `multiple`: Shift extends from the last row chosen, ⌘ or Ctrl with a click adds or takes away one, ⌘ or Ctrl with an arrow moves without choosing, ⌘A chooses every row on screen. On a touchscreen, a tap adds or takes away one.
- Rows are `treeitem`s with their level, position and set size. Name the tree with `aria-label`.
- Closing a branch that holds the focus moves the focus to the branch.

## Rules

- Open the branches that lead to the chosen row. The light says where it is when one is shut.
- Keep names short. A long one is cut with an ellipsis before its readout is.
- Don't put controls inside a row. Act on the chosen row from a toolbar or a menu.
