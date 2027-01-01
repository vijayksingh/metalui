import * as React from 'react';
import { Link, useLoaderData, useSearchParams, type LoaderFunctionArgs } from 'react-router';
import { useDialKit } from 'dialkit';
import { Button, useReducedMotion } from '@unlocalhosted/metalui';
import { Icon } from '@unlocalhosted/metalui/icons';
import { FROSTED_CATALOG, FROSTED_CATEGORIES, FROSTED_ICON_NAMES, FrostedIcon, type FrostedIconName, type FrostedPose, type FrostedToneName } from '@unlocalhosted/metalui/icons/frosted';
import { Code, CopyButton, PageHeader, Section } from '../ui/doc';
import { FrostedTray, TonePicker, frostedComponent, frostedPath, isFrostedTone, playFrosted } from '../ui/Frosted';
import './library.css';
import './icon-detail.css';
import './frosted-detail.css';

/* ─────────────────────────────────────────────────────────
 * A FROSTED ICON'S PAGE
 *
 *   hero      the icon large on a stage: point at it, click it, or press Play to watch the whole act
 *             · beside it: the tone, copy and download, its facts
 *   states    its five poses side by side, held still
 *   sizes     the same icon from 24 to 96, each one live
 *   code      React, SwiftUI, and the command that copies this one icon
 *   more      the rest of its category, then previous and next
 * The tone is in the address. Reduced motion: every state shows at once, so Play steps through the poses.
 * ───────────────────────────────────────────────────────── */

const POSES: { pose: FrostedPose; label: string }[] = [
  { pose: 'rest', label: 'Rest' }, { pose: 'hover', label: 'Hover' }, { pose: 'press', label: 'Press' }, { pose: 'selected', label: 'Selected' }, { pose: 'disabled', label: 'Disabled' },
];
const SIZES = [24, 32, 48, 64, 96];

export function loader({ params }: LoaderFunctionArgs) {
  const name = FROSTED_ICON_NAMES.find((name) => name === params.name);
  if (!name) throw new Response('Icon not found', { status: 404, statusText: 'Icon not found' });
  return { name, pageTitle: FROSTED_CATALOG[name].label };
}

function Size({ name, tone, size }: { name: FrostedIconName; tone: FrostedToneName; size: number }) {
  const [on, setOn] = React.useState(false);
  return <button type="button" className="frosted-size mu-icon-trigger" aria-pressed={on} aria-label={`Play at ${size} px`} onClick={() => setOn((value) => !value)}>
    <span className="frosted-size-icon"><FrostedIcon name={name} tone={tone} size={size} selected={on} /></span>
    <span className="type-doc-caption text-ink2">{size}</span>
  </button>;
}

export default function FrostedIconDetail() {
  const { name } = useLoaderData<typeof loader>();
  // Another icon is another page: nothing it was doing carries over.
  return <Detail key={name} name={name} />;
}

function Detail({ name }: { name: FrostedIconName }) {
  const icon = FROSTED_CATALOG[name];
  const [params, setParams] = useSearchParams();
  const asked = params.get('tone');
  const tone: FrostedToneName = isFrostedTone(asked) ? asked : 'cobalt';
  const d = useDialKit('Frosted icon', { size: [168, 48, 240, 8], slow: [1, 1, 8, 1] });
  const reduced = useReducedMotion();
  const stage = React.useRef<HTMLButtonElement>(null);
  const [on, setOn] = React.useState(false);
  const [playing, setPlaying] = React.useState(false);
  const stop = React.useRef<() => void>(undefined);
  React.useEffect(() => () => stop.current?.(), []);

  const [svg, setSvg] = React.useState('');
  const svgPath = `/icons/frosted/svg/${name}.svg`;
  React.useEffect(() => {
    const abort = new AbortController();
    fetch(svgPath, { signal: abort.signal }).then((response) => { if (!response.ok) throw new Error('SVG unavailable'); return response.text(); }).then(setSvg).catch(() => {});
    return () => abort.abort();
  }, [svgPath]);

  function play() {
    if (!stage.current) return;
    stop.current?.();
    setPlaying(true);
    stop.current = playFrosted(stage.current, { selected: on, select: setOn, slow: d.slow, done: () => { stop.current = undefined; setPlaying(false); } });
  }
  function setTone(next: FrostedToneName) {
    const search = new URLSearchParams(params);
    if (next === 'cobalt') search.delete('tone'); else search.set('tone', next);
    setParams(search, { replace: true, preventScrollReset: true });
  }

  const component = frostedComponent(name);
  const jsx = `import { ${component} } from '@unlocalhosted/metalui/icons/frosted';\n\n<button className="mu-icon-trigger" aria-pressed={on} onClick={() => setOn(!on)}>\n  <${component} size={48} tone="${tone}" selected={on} title="${icon.label}" />\n</button>`;
  const swift = `MetalFrostedIcon(.${name.replace(/-(\w)/g, (_, char: string) => char.toUpperCase())}, size: 48, tone: .${tone}, selected: isOn, accessibilityLabel: "${icon.label}")`;
  const copy = `npx shadcn@latest add https://metalui.dev/r/frosted-${name}.json`;
  const siblings = FROSTED_ICON_NAMES.filter((other) => FROSTED_CATALOG[other].category === icon.category);
  const at = siblings.indexOf(name);
  const previous = siblings[(at - 1 + siblings.length) % siblings.length];
  const next = siblings[(at + 1) % siblings.length];
  const category = FROSTED_CATEGORIES[icon.category];
  const search = tone === 'cobalt' ? '' : `?tone=${tone}`;

  return <div className="icon-page">
    <PageHeader title={icon.label} kicker={`Icons · Frosted · ${category}`} lede={`Point at it: ${icon.hover[0].toLowerCase()}${icon.hover.slice(1)} Click it: ${icon.click[0].toLowerCase()}${icon.click.slice(1)}`} />

    <div className="icon-hero">
      <div className="icon-detail-stage frosted-detail-stage">
        <button ref={stage} type="button" className="icon-detail-specimen mu-icon-trigger" aria-pressed={on} aria-label={`Play ${icon.label}`} onClick={() => { stop.current?.(); stop.current = undefined; setPlaying(false); setOn((value) => !value); }}>
          <FrostedIcon name={name} tone={tone} size={d.size} selected={on} slow={d.slow} />
        </button>
        <div className="icon-detail-play mu-cluster gap-mu-related">
          <Button size="compact" icon={<Icon name="play" />} onClick={play} disabled={playing}>Play</Button>
          <span className="type-doc-caption text-ink2">{reduced ? 'Motion is off, so each state shows at once' : on ? 'Click it again to take it back' : 'Or point at it, then click'}</span>
        </div>
      </div>
      <aside className="icon-hero-use mu-stack gap-mu-group" aria-label="Use this icon">
        <TonePicker value={tone} onValueChange={setTone} />
        <div className="mu-cluster gap-mu-related">
          <CopyButton text={component} label="Copy name" />
          {svg && <CopyButton text={svg} label="Copy SVG" />}
          <Button size="compact" icon={<Icon name="download" />} nativeButton={false} role="link" render={<a href={svgPath} download={`frosted-${name}.svg`} />}>Download SVG</Button>
        </div>
        <dl className="icon-facts">
          <div><dt>Name</dt><dd><code>{name}</code></dd></div>
          <div><dt>Set</dt><dd><Link to={`/icons/frosted${search}`}>Frosted icons</Link></dd></div>
          <div><dt>Category</dt><dd>{category}</dd></div>
          <div><dt>Tone</dt><dd>{tone}</dd></div>
          <div className="icon-facts-wide"><dt>Also found by</dt><dd className="icon-synonyms">{icon.keywords.map((word) => <span key={word}>{word}</span>)}</dd></div>
        </dl>
      </aside>
    </div>

    <Section id="states" title="States" lede="Each pose held still. The host decides when it is selected.">
      <div className="icon-cuts frosted-poses" role="group" aria-label="States">
        {POSES.map(({ pose, label }) => <div key={pose} className="icon-cut">
          <span className="icon-cut-glyph"><FrostedIcon name={name} tone={tone} size={56} pose={pose} /></span>
          <span className="type-doc-caption text-ink2">{label}</span>
        </div>)}
      </div>
    </Section>

    <Section id="sizes" title="Sizes" lede="One drawing at every size. The motion reads best from 32 up.">
      <div className="icon-cuts frosted-sizes" role="group" aria-label="Sizes">{SIZES.map((size) => <Size key={size} name={name} tone={tone} size={size} />)}</div>
    </Section>

    <Section id="code" title="Code" lede={<>Install <code>motion</code> beside MetalUI. <Link to="/icons/frosted#use">Every prop</Link></>}>
      <div className="mu-stack gap-mu-related"><Code label="React" code={jsx} /><Code label="SwiftUI" code={swift} /><Code label="Copy this icon" lang="bash" code={copy} /></div>
    </Section>

    <Section id="more" title={`More in ${category}`}>
      <FrostedTray names={siblings.filter((other) => other !== name)} tone={tone} label={`More in ${category}`} state={{ iconIndex: '/icons/frosted' }} />
      <nav className="icon-pager mu-cluster gap-mu-group" aria-label="Neighbouring icons">
        <Link to={`${frostedPath(previous)}${search}`} viewTransition rel="prev"><Icon name="chevron" turn={90} size={12} animate={false} /><span><span className="type-doc-caption text-ink2">Previous</span>{FROSTED_CATALOG[previous].label}</span></Link>
        <Link to={`${frostedPath(next)}${search}`} viewTransition rel="next"><span><span className="type-doc-caption text-ink2">Next</span>{FROSTED_CATALOG[next].label}</span><Icon name="chevron" turn={270} size={12} animate={false} /></Link>
      </nav>
    </Section>
  </div>;
}
