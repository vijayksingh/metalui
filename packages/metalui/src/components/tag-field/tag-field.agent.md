# Tag field

Several short values in one field: tags on a note, people to invite, words to filter by. React: `TagField` from `@unlocalhosted/metalui`, on Base UI Combobox (multiple). SwiftUI: `MetalTagField`. The well is the form field's, each tag is the compact button cap, and suggestions open in the menu's plate. The `tag-field` recipe adds the sizes and the motion.

## Use it for

- A short list of short values where order hardly matters and new ones are welcome: tags, labels, email addresses, keywords.

## Don't use it for

- One value from a list (use a combobox). A few fixed choices that fit on screen (use a checkbox group). A tag inside a sentence (use the tag cue).

## Anatomy

- Well: the form field's, 32 for one row at `regular`, 28 at `compact`. It grows by a row when the tags need one.
- Tag: a raised key, 24 tall (22 at `compact`), with its word and a ×.
- Input: after the last tag, on the same line while there is room.
- Menu: suggestions that aren't in the field yet. A new word is offered last, as Add “word”.

## States and motion

| State | Look | Motion |
|---|---|---|
| add | the word on a key | the word stays where it was typed; the key drops one grid step under it on the part spring |
| pick up (⌫ once, or ←) | the green ring on a tag | – |
| remove (×, or ⌫ again) | the tag is gone | it lifts out on the release spring; the tags after it glide over on the settle spring |
| already there | unchanged | that tag rattles on the refusal spring |
| not accepted, or full | the word stays to be edited | the word, or the last tag, rattles |
| another row | a taller well | the height settles |
| focus | the flush green ring on the well | – |
| invalid, disabled | the form field's | – |

Reduce Motion: keys fade in place, nothing travels or rattles, and the well changes size at once.

## API

| React | SwiftUI |
|---|---|
| `value`, `defaultValue`, `onValueChange` (string arrays) | `tags:` |
| `suggestions` (without them, no menu opens) | `suggestions:` |
| `creatable` (true): take words outside the suggestions | `creatable:` |
| `normalize(text)`: tidy a new word, or return null to refuse it | `normalize:` |
| `max` | `max:` |
| `placeholder` | `prompt:` |
| `size`: `regular`, `compact` | `size:` |
| `invalid`, `disabled` | `invalid:`, `.disabled()` |
| `readOnly`, `required`, `name`, `emptyText` | – |
| `labels` (every word it says, for another language) | – |

```tsx
<FormField>
  <FormField.Label>Tags</FormField.Label>
  <TagField value={tags} onValueChange={setTags} suggestions={used} placeholder="Add a tag" />
</FormField>
```

## Keyboard and accessibility

- ↩ takes the highlighted suggestion. A comma takes exactly what was typed. Leaving the field adds the word in progress, so a form never loses it.
- ⌫ at the start of the line picks up the last tag; ⌫ again removes it. ← and → move along the tags, and typing returns to the input.
- Escape closes the menu, then clears the word in progress. It never removes tags.
- Pasting text with commas, tabs or line breaks adds each part. Chinese, Japanese and Arabic commas count too.
- Adding, removing and refusing are announced. Name the field with a form field's label, or `aria-label`.

## Rules

- Suggest what is already in use. It keeps `design` and `Design` from becoming two tags; the field compares without case.
- Use `normalize` for shape (an email address, no leading #). Say why a word was refused in the form field's error.
- Keep tags short. A tag wider than the field is cut with an ellipsis.
