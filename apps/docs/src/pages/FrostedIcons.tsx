import * as React from 'react';
import { Link, useSearchParams } from 'react-router';
import { Field } from '@unlocalhosted/metalui';
import { Icon } from '@unlocalhosted/metalui/icons';
import { FROSTED_CATALOG, FROSTED_CATEGORIES, FROSTED_ICON_NAMES, FrostedIcon, searchFrostedIcons, type FrostedCategory, type FrostedIconName, type FrostedToneName } from '@unlocalhosted/metalui/icons/frosted';
import { Code, Rules, Section, TokenTable } from '../ui/doc';
import { FrostedTray, TonePicker, isFrostedTone } from '../ui/Frosted';
import './library.css';
import './icon-library.css';
import './frosted-icons.css';

/* ─────────────────────────────────────────────────────────
 * FROSTED ICONS
 *
 * header    what they are, beside three of them, big and live
 * toolbar   search · tone for every icon on the page · the category index; it follows the reader
 * trays     one tray per category (ui/Frosted): point at an icon, click it, open its page by its name
 * use       install and one line of code · a real control built from them · props · rules
 * The search and the tone live in the address, so a link opens the same view.
 * ───────────────────────────────────────────────────────── */

const FEATURED: FrostedIconName[] = ['play', 'music', 'sound'];
const PENS: FrostedIconName[] = ['pencil', 'fountain-pen', 'ballpoint', 'brush', 'highlighter'];
const CATEGORIES = Object.keys(FROSTED_CATEGORIES) as FrostedCategory[];
const slug = (category: FrostedCategory) => `frosted-${category}`;

const INSTALL = 'npm install @unlocalhosted/metalui motion';
const USE = `import { FrostedMusicIcon } from '@unlocalhosted/metalui/icons/frosted';

// Hover previews the act. Turning \`selected\` on plays it and holds the result.
<button className="mu-icon-trigger" aria-pressed={on} onClick={() => setOn(!on)}>
  <FrostedMusicIcon size={48} tone="cobalt" selected={on} />
  Music
</button>`;
const BY_NAME = `import { FrostedIcon, type FrostedIconName } from '@unlocalhosted/metalui/icons/frosted';

const tabs: { icon: FrostedIconName; label: string }[] = [
  { icon: 'sound', label: 'Sound' },
  { icon: 'music', label: 'Music' },
];`;
const COPY = 'npx shadcn@latest add https://metalui.dev/r/frosted-music.json';
const SWIFT = `Button { isOn.toggle() } label: {
  MetalFrostedIcon(.music, size: 48, tone: .cobalt, selected: isOn)
}
.buttonStyle(.plain)`;

function Featured({ tone }: { tone: FrostedToneName }) {
  const [on, setOn] = React.useState<FrostedIconName | null>(null);
  return <div className="frosted-featured" role="group" aria-label="Three frosted icons to try">
    {FEATURED.map((name) => <button key={name} type="button" className="mu-icon-trigger" aria-pressed={on === name} aria-label={`Play ${FROSTED_CATALOG[name].label}`} onClick={() => setOn(on === name ? null : name)}>
      <FrostedIcon name={name} tone={tone} size={104} selected={on === name} />
    </button>)}
  </div>;
}

/** A tool rail: the one place where a held result is the point. */
function PenRail({ tone }: { tone: FrostedToneName }) {
  const group = React.useId();
  const [pen, setPen] = React.useState<FrostedIconName | null>(null);
  return <div className="frosted-rail" role="radiogroup" aria-label="Pen">
    {PENS.map((name) => <label key={name} className="mu-icon-trigger">
      <input type="radio" name={group} value={name} checked={pen === name} onChange={() => setPen(name)} aria-label={FROSTED_CATALOG[name].label} />
      <FrostedIcon name={name} tone={tone} size={56} selected={pen === name} />
    </label>)}
  </div>;
}

export default function FrostedIcons() {
  const [params, setParams] = useSearchParams();
  const pending = React.useRef(params);
  React.useEffect(() => { pending.current = params; }, [params]);
  const query = params.get('q') ?? '';
  const asked = params.get('tone');
  const tone: FrostedToneName = isFrostedTone(asked) ? asked : 'cobalt';
  const found = React.useMemo(() => searchFrostedIcons(query), [query]);
  const shown = CATEGORIES.map((category) => ({ category, names: found.filter((name) => FROSTED_CATALOG[name].category === category) })).filter((group) => group.names.length);
  const total = FROSTED_ICON_NAMES.length;
  const state = { iconSearch: params.toString(), iconIndex: '/icons/frosted' };

  function update(key: string, value: string) {
    const next = new URLSearchParams(pending.current);
    if (!value || (key === 'tone' && value === 'cobalt')) next.delete(key); else next.set(key, value);
    pending.current = next;
    setParams(next, { replace: true, preventScrollReset: true });
  }

  return <div className="library icon-library mu-stack gap-mu-section">
    <header className="icon-header">
      <div className="library-heading mu-stack gap-mu-related">
        <h1>Frosted icons</h1>
        <p>{total} icons, each a dark shape behind a sheet of frosted glass. Point at one and it shows what a click would do. Click it and it does it.</p>
        <nav className="library-related icon-guides mu-cluster gap-mu-related" aria-label="Frosted icons">
          <a href="#use">How to use them</a>
          <Link to="/icons">All icons</Link>
        </nav>
      </div>
      <Featured tone={tone} />
    </header>

    <div className="icon-toolbar mu-stack gap-mu-related">
      <div className="frosted-toolbar-row">
        <Field className="library-search icon-search"><Icon name="search" size={16} /><Field.Input aria-label="Search frosted icons" placeholder={`Search ${total} icons…`} value={query} onChange={(event) => update('q', event.target.value)} />{query && <span className="icon-search-count" aria-hidden="true">{found.length} of {total}</span>}</Field>
        <p className="sr-only" role="status">{found.length === total ? `${total} icons` : `${found.length} of ${total} icons`}</p>
        <div className="frosted-tone"><span className="type-readout text-ink3" aria-hidden="true">Tone</span><TonePicker value={tone} onValueChange={(next) => update('tone', next)} /></div>
      </div>
      {shown.length > 1 && <nav className="icon-index" aria-label="Icon categories">{shown.map(({ category, names }) => <a key={category} href={`#${slug(category)}`}>{FROSTED_CATEGORIES[category]}<span>{names.length}</span></a>)}</nav>}
    </div>

    {shown.map(({ category, names }) => <section key={category} id={slug(category)} className="icon-category frosted-category mu-stack gap-mu-related">
      <div className="library-section-heading mu-cluster gap-mu-related"><h2 tabIndex={-1}>{FROSTED_CATEGORIES[category]} <span>{names.length}</span></h2></div>
      <FrostedTray names={names} tone={tone} state={state} />
    </section>)}
    {!found.length && <div className="library-empty mu-stack gap-mu-related"><h2>No icons found</h2><p>Try what it looks like or what it does: clock, bell, undo.</p><div className="mu-cluster gap-mu-related"><button type="button" className="type-ui text-ink" onClick={() => update('q', '')}>Clear search</button></div></div>}

    <div className="frosted-guide">
      <Section id="use" title="Use one" lede={<>They are a separate import, so an app that doesn't use them pays nothing. A named icon ships only itself. Their motion runs on Motion, which you install beside MetalUI. There is no stylesheet to add. For the icons without the components, install <code>@unlocalhosted/metalui-icons</code> instead and import from its <code>/frosted</code>. To keep an icon's source in your project, copy that one icon with the shadcn command. In SwiftUI the same icons are <code>MetalFrostedIcon</code>.</>}>
        <div className="mu-stack gap-mu-related">
          <Code label="Terminal" code={INSTALL} />
          <Code label="React" code={USE} />
          <Code label="From data" lang="tsx" code={BY_NAME} />
          <Code label="Copy one icon" lang="bash" code={COPY} />
          <Code label="SwiftUI" code={SWIFT} />
        </div>
      </Section>
      <Section id="control" title="In a control" lede="The icon listens to the control it sits in, so the whole key is its hover and press. Choose a pen and it writes its own letter, then stays chosen.">
        <div className="frosted-stage"><PenRail tone={tone} /></div>
      </Section>
      <Section id="props" title="Props">
        <TokenTable head={['Prop', 'Default', 'What it does']} mono={[0, 1]} rows={[
          ['size', '24', 'Width and height, in px or any CSS length. The motion reads best from 32 up.'],
          ['tone', 'graphite', 'One of 13 colours for the shape behind the glass, or your own back and mark, two hex values each.'],
          ['selected', 'false', 'Plays the act when it turns true and holds the result. Plays it back when it turns false.'],
          ['ground', 'pale grey', 'The colour the glass blurs. The default works on light and dark pages. Pass a coloured surface’s own colour to let it tint the glass.'],
          ['disabled', 'false', 'Dims it and stops it answering the pointer. A disabled button does this by itself.'],
          ['animate', 'true', 'Turn it off for a still icon that only ever shows rest or its selected pose.'],
          ['pose', 'none', 'Holds one pose with no pointer and no motion: rest, hover, press, selected or disabled.'],
          ['title', 'none', 'An accessible name. Without one the icon is decoration.'],
        ]} />
      </Section>
      <Section id="rules" title="Rules">
        <Rules rules={[
          { id: 'F1', title: 'Give them room', body: 'They are pictures with depth, for 32 px and up: a home screen, an empty state, a tool rail, a tab. For a 16 px glyph beside a word, use the product icons.' },
          { id: 'F2', title: 'Put them on a tone', body: 'Glass shows against a soft grey or a dark surface. On pure white its pale edges disappear.' },
          { id: 'F3', title: 'One tone at a time', body: 'A row of icons shares one tone, so the shapes tell them apart and the colour belongs to the product.' },
          { id: 'F4', title: 'The click is yours', body: 'The icon never selects itself. Keep the state in your control and pass it down, and say it in words too: a pressed button, a chosen tab.' },
          { id: 'F5', title: 'Reduced motion still shows the result', body: 'When someone asks for less motion, each state appears at once. Nothing is lost, because the result is a picture and not only a movement.' },
          { id: 'F6', title: 'SwiftUI goes straight there', body: 'SwiftUI has the same icons, tones and poses. Each part springs from one pose to the next, where the web plays the steps between. Previous, next and the snow globe end where they began, so nothing moves when they are selected.' },
        ]} />
      </Section>
    </div>
  </div>;
}
