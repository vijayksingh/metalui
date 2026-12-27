import * as React from 'react';
import { Link } from 'react-router';
import { MorphIcon, type MorphIconName } from '@unlocalhosted/metalui/icons';
import { FrostedLaunchIcon, FrostedMediaIcon, FrostedMusicIcon, FrostedPlayIcon, FrostedSnowGlobeIcon, FrostedSoundIcon } from '@unlocalhosted/metalui/icons/frosted';
import './icon-showcase.css';

/* ─────────────────────────────────────────────────────────
 * THE ICONS THAT MOVE THE MOST, WHERE PEOPLE ARRIVE
 *
 *   IconShowcase    the overview: a tray of frosted icons and a tray of morphing ones, both live
 *   IconFamilies    the icon library: the same two, as a pair of wide links
 *   MorphKey        one key whose glyph is its state: press it and the glyph becomes the next one
 *   FloatFrosted    an icon hanging among the floating objects: point at it and it previews, click opens its set
 *   FloatMorph
 * Icons are imported one by one, so this adds six drawings to a page and not a hundred.
 * ───────────────────────────────────────────────────────── */

type State = [icon: MorphIconName, label: string];
type FrostedDrawing = typeof FrostedPlayIcon;

const FROSTED: { Icon: FrostedDrawing; label: string }[] = [
  { Icon: FrostedPlayIcon, label: 'Play' },
  { Icon: FrostedMusicIcon, label: 'Music' },
  { Icon: FrostedSnowGlobeIcon, label: 'Snow globe' },
  { Icon: FrostedLaunchIcon, label: 'Launch' },
  { Icon: FrostedSoundIcon, label: 'Sound' },
  { Icon: FrostedMediaIcon, label: 'Media' },
];

const MORPHS: State[][] = [
  [['play', 'Play'], ['pause', 'Pause']],
  [['copy', 'Copy'], ['check', 'Copied']],
  [['sun', 'Light'], ['moon', 'Dark']],
  [['eye', 'Show'], ['eye-off', 'Hide']],
  [['send', 'Send'], ['stop', 'Stop']],
  [['more', 'More'], ['close', 'Close']],
];

function FrostedKey({ Icon, label }: { Icon: FrostedDrawing; label: string }) {
  const [on, setOn] = React.useState(false);
  return <button type="button" className="showcase-key mu-icon-trigger" aria-pressed={on} onClick={() => setOn((value) => !value)}>
    <Icon tone="cobalt" size={60} selected={on} />
    <span>{label}</span>
  </button>;
}

/** A key whose glyph is its state. Pressing it moves to the next state, and the glyph becomes the next one. */
export function MorphKey({ states, size = 40 }: { states: State[]; size?: number }) {
  const [at, setAt] = React.useState(0);
  const [name, label] = states[at];
  return <button type="button" className="showcase-key" onClick={() => setAt((index) => (index + 1) % states.length)}>
    <span className="showcase-key-glyph"><MorphIcon name={name} size={size} /></span>
    <span>{label}</span>
  </button>;
}

export function IconShowcase() {
  return <div className="two-col">
    <div className="panel raised showcase">
      <span className="eng">Frosted glass</span>
      <h3>A dark shape behind a sheet of glass</h3>
      <p>Point at one and it shows you what a click will do. Click it and it does it.</p>
      <div className="showcase-tray" role="group" aria-label="Frosted icons to try">{FROSTED.map((icon) => <FrostedKey key={icon.label} {...icon} />)}</div>
      <p><Link to="/icons/frosted" viewTransition>All frosted icons</Link></p>
    </div>
    <div className="panel raised showcase">
      <span className="eng">Morphing</span>
      <h3>One icon turns into the next</h3>
      <p>Press a key and its parts move until they are the next icon.</p>
      <div className="showcase-tray" role="group" aria-label="Morphing icons to try">{MORPHS.map((states) => <MorphKey key={states[0][0]} states={states} />)}</div>
      <p><Link to="/icons/morph" viewTransition>All morphing icons</Link></p>
    </div>
  </div>;
}

/** Steps through `names` each time the pointer arrives or the keyboard does. */
function useStepOnApproach(names: readonly MorphIconName[]) {
  const [at, setAt] = React.useState(0);
  const step = () => setAt((index) => (index + 1) % names.length);
  return [names[at], {
    onPointerEnter: (event: React.PointerEvent) => { if (event.pointerType !== 'touch') step(); },
    onFocus: (event: React.FocusEvent<HTMLElement>) => { if (event.currentTarget.matches(':focus-visible')) step(); },
  }] as const;
}

const FAMILY: MorphIconName[][] = [['play', 'pause'], ['sun', 'moon'], ['copy', 'check']];

/** The two sets that have galleries of their own, linked from the top of the icon library. */
export function IconFamilies() {
  const [step, approach] = useStepOnApproach(['play', 'pause']);
  const on = step === 'pause' ? 1 : 0;
  return <nav className="icon-families" aria-label="More icon sets">
    <Link to="/icons/frosted" viewTransition className="icon-family raised obj mu-icon-trigger">
      <span className="icon-family-words"><b>Frosted icons</b><span>Glass icons in 13 colours. Click one and it acts out what it means.</span></span>
      <span className="icon-family-specimens" aria-hidden="true"><FrostedPlayIcon tone="cobalt" size={64} /><FrostedMusicIcon tone="cobalt" size={64} /><FrostedSnowGlobeIcon tone="cobalt" size={64} /></span>
    </Link>
    <Link to="/icons/morph" viewTransition className="icon-family raised obj" {...approach}>
      <span className="icon-family-words"><b>Morphing icons</b><span>One icon turns into the next when a control changes state.</span></span>
      <span className="icon-family-specimens" aria-hidden="true">{FAMILY.map((names) => <MorphIcon key={names[0]} name={names[on]} size={36} />)}</span>
    </Link>
  </nav>;
}

/** A frosted icon among the floating objects. */
export function FloatFrosted({ of, size }: { of: 'music' | 'snow-globe'; size: number }) {
  const Drawing = of === 'music' ? FrostedMusicIcon : FrostedSnowGlobeIcon;
  return <Link to="/icons/frosted" viewTransition className="float-icon mu-icon-trigger" aria-label="Frosted icons"><Drawing tone="cobalt" size={size} /></Link>;
}

const FLOATING: MorphIconName[] = ['play', 'pause', 'sun', 'moon', 'copy', 'check'];

/** A morphing icon on a raised key among the floating objects: it becomes the next icon each time you point at it. */
export function FloatMorph() {
  const [name, approach] = useStepOnApproach(FLOATING);
  return <Link to="/icons/morph" viewTransition className="float-icon float-morph" aria-label="Morphing icons" {...approach}><MorphIcon name={name} size={34} /></Link>;
}
