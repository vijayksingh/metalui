# Passcode field

A short code with a socket for each character. React: `PasscodeField` from `@unlocalhosted/metalui`, on Base UI OTPField. SwiftUI: `MetalPasscodeField`. The sockets are the `well` recipe's field look and the keys are the compact button cap; the `passcode-field` recipe adds the sizes and the timing between keys.

## Use it for

- A code someone was sent (sign-in, email or phone confirmation), a pairing code shown on another device, a PIN of 4 to 8 characters.

## Don't use it for

- Passwords, or anything with no fixed length (use a field). Card and phone numbers, which have their own grouping (use a field). An amount (use a number field).

## Anatomy

- Socket: a well for each position, 38 × 44 at `large`, 28 × 32 at `regular`. Sockets shrink together on a narrow screen.
- Key: a raised compact cap seated 3 inside its socket (2 at `regular`), with the character on it. With `mask`, a dot.
- Mark: with one gap, the dash between the halves. It also shows the result: arc, then tick. With no gap, or several, a coded field with `state` keeps room for the result after the last socket.

## States and motion

| State | Look | Motion |
|---|---|---|
| empty | a sunk socket; the caret when focused | – |
| type | a raised key | drops one grid step on the part spring; focus moves on at once |
| paste | every key | they land left to right, 40 ms apart |
| replace | the new character | the key stays; its face turns one drum step |
| delete | an empty socket | the key lifts out on the release spring; later characters move up |
| waiting | the arc replaces the dash after 400 ms | the code can't be edited from the moment the request starts |
| done | the keys sit flush, a green tick | they latch left to right; the dash turns into the tick |
| error | the invalid ring | the keys rattle in their sockets on the refusal spring; focus goes to the first socket |
| focus | the flush green ring on one socket | – |
| disabled | 40 % | – |

Reduce Motion: keys fade in place, the tick replaces the dash, nothing rattles.

## After a refusal

The code stays, so it can be compared with the one that was sent. Typing at the first socket starts over. Typing at any other socket replaces that character only, and then the last socket, or Enter, sends the code again. The invalid ring goes as soon as the code changes.

SwiftUI edits from the end, as the system's own passcode entry does: Backspace takes back the last character, and typing on after a refusal starts over.

## API

| React | SwiftUI |
|---|---|
| `value`, `defaultValue`, `onValueChange` | `text:` |
| `onValueComplete(code)` | `onComplete:` |
| `length` (6), `split` (half of 6 and 8, otherwise 0) | `length:`, `split:` |
| `kind`: `numeric`, `alphanumeric`, `alpha` | `kind:` |
| `size`: `large`, `regular` | `size:` |
| `mask` | `masked:` |
| `state`: `idle`, `waiting`, `done`, `error` | `state:` |
| `waitingLabel`, `doneLabel`, `errorLabel` | `waitingLabel:`, `doneLabel:`, `errorLabel:` |
| `invalid`, `disabled`, `readOnly` | `.disabled()` |
| `name`, `required`, `form`, `autoSubmit`, `normalizeValue` | – |

```tsx
<FormField invalid={state === 'error'}>
  <FormField.Label>Sign-in code</FormField.Label>
  <PasscodeField state={state} onValueComplete={check} />
  <FormField.Error match={state === 'error'}>That code has expired. Ask for a new one.</FormField.Error>
</FormField>
```

## Keyboard and accessibility

- Digits fill and move on. ← → move between sockets, Home and End go to the ends, Backspace clears and moves back, ⌘/Ctrl+Backspace clears everything. A whole code can be pasted at any socket; spaces and dashes are dropped.
- The first input carries `autocomplete="one-time-code"`, so iOS, Android and password managers can fill the whole code.
- Name it with a form field's label, or `aria-label`. The first socket takes that name; the rest are "Character 2 of 6" (`characterLabel` changes it, for other languages too).
- `state` is announced once per change with the three labels. Say why a code was refused in the form field's error, near the field.
- The code reads left to right in right-to-left languages too, and the arrow keys follow it.

## Rules

- Send the code as soon as it is complete. Don't add a button that only repeats what the last key said.
- Always offer a way to get a new code beside it.
- Mask only a PIN someone chose. A code that was sent is easier to check when it can be read.
