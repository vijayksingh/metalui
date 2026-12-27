# MetalUI icons

The icons from [MetalUI](https://metalui.dev), without the components. 287 animated icons for React in three sets, each also a plain SVG file.

```sh
npm install @unlocalhosted/metalui-icons
```

| Set | Icons | Import | Styles |
|---|---|---|---|
| [Product](https://metalui.dev/icons) | 79 | `@unlocalhosted/metalui-icons` | `@unlocalhosted/metalui-icons/styles.css` |
| [Life](https://metalui.dev/icons/life) | 108 | `@unlocalhosted/metalui-icons/life` | `@unlocalhosted/metalui-icons/life.css` |
| [Frosted](https://metalui.dev/icons/frosted) | 100 | `@unlocalhosted/metalui-icons/frosted` | none; install `motion` |

If you already use `@unlocalhosted/metalui`, you have these icons at `@unlocalhosted/metalui/icons`, `/icons/life` and `/icons/frosted`. Import them from there, so your bundle holds one copy.

## Product

Line icons with a soft fill, for buttons, menus and toolbars. They take the text colour around them. Each plays one short act when its control is hovered, focused or clicked, and then rests.

```tsx
import '@unlocalhosted/metalui-icons/styles.css';
import { CopyIcon, MorphIcon } from '@unlocalhosted/metalui-icons';

<button className="mu-icon-trigger"><CopyIcon size={16} /> Copy</button>
<MorphIcon name={copied ? 'check' : 'copy'} size={16} />
```

`mu-icon-trigger` makes the whole button the thing you hover. `MorphIcon` turns one icon into another when its name changes.

## Life

Icons for meals, sleep, feelings, people, places and weather, made to sit on a line of text.

```tsx
import '@unlocalhosted/metalui-icons/life.css';
import { LifeCoffeeIcon, searchLifeIcons } from '@unlocalhosted/metalui-icons/life';

<LifeCoffeeIcon size={16} />
searchLifeIcons('brekkie'); // ['breakfast']
```

Feelings carry a tint that follows light and dark. Set `data-mu-colorway="bone"` (light) or `"graphite"` (dark) on an ancestor to choose, or leave it to the system. `tint={false}` keeps an icon in the text colour.

## Frosted

A dark shape behind a sheet of frosted glass. Hover previews what a click does; `selected` plays it and holds the result. They are drawn for 32 px and up.

```sh
npm install motion
```

```tsx
import { FrostedMusicIcon } from '@unlocalhosted/metalui-icons/frosted';

<button className="mu-icon-trigger" aria-pressed={on} onClick={() => setOn(!on)}>
  <FrostedMusicIcon size={48} tone="cobalt" selected={on} />
  Music
</button>
```

There are 13 tones, or pass your own: `tone={{ back: ['#5CFF4A', '#00D41C'], mark: ['#2A3B47', '#14202A'] }}`.

## SVG files

Every icon is in the package as a still SVG, so any bundler or framework can use it:

```ts
import copyUrl from '@unlocalhosted/metalui-icons/svg/copy.svg';
import coffeeUrl from '@unlocalhosted/metalui-icons/svg/life/coffee.svg';
import musicUrl from '@unlocalhosted/metalui-icons/svg/frosted/music.svg';
```

The names, categories and search words of each set are in `icons.json`, `life.json` and `frosted.json`.

## Good to know

- An icon without a `title` is decoration and is hidden from screen readers. Give an icon-only button an `aria-label`.
- When someone asks for less motion, product and life icons stay still, and frosted icons show each state at once.
- A named frosted import ships that one icon; `<FrostedIcon name>` carries all 100. Product and life icons each read from one shared catalog, so the first one you import brings its set's drawings with it.
- The package is ESM only. It works with React 18 and 19, and in the Next.js App Router.

MIT licensed. The source is in the [MetalUI repository](https://github.com/vijayksingh/metalui), and so is the changelog.
