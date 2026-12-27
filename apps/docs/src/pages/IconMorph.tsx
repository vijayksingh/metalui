import * as React from 'react';
import { Link } from 'react-router';
import { useDialKit } from 'dialkit';
import { Button, SwapText, Switcher } from '@unlocalhosted/metalui';
import { MORPH_NAMES, MorphIcon, type MorphIconName, type MorphTurn } from '@unlocalhosted/metalui/icons';
import { MorphFilmstrips, MorphMoments, MorphPairKey, MorphParity, MorphPlayground } from '../demos/MorphGlyphs';
import { Bench, Code, PageHeader, Rules, Section } from '../ui/doc';
import './icon-detail.css';
import '../ui/icon-showcase.css';
import './icon-morph.css';

/* ─────────────────────────────────────────────────────────
 * MORPHING ICONS · the page for icons that change state
 *
 *   try it        the playground: any wire glyph becomes any other, at full or quarter speed
 *   three ways    a tray of pairs for each way a change plays, to press, with one pair held at seven moments
 *   in controls   real Buttons whose glyph is their state; pressing one morphs it
 *   code          MorphIcon with the next name; a direction is a turn
 *   filmstrips    each pair at six points, with its strain
 *   at rest       the morph glyph and the authored icon are one drawing
 *   rules         the morph's grammar (moved here from the product guide)
 * Reduced motion: every glyph changes in place; the controls still change state.
 * ───────────────────────────────────────────────────────── */

type Control = { id: string; on: [MorphIconName, string]; off: [MorphIconName, string] };
const CONTROLS: Control[] = [
  { id: 'send', on: ['send', 'Send'], off: ['stop', 'Stop'] },
  { id: 'visibility', on: ['eye', 'Show'], off: ['eye-off', 'Hide'] },
  { id: 'sync', on: ['synced', 'Synced'], off: ['offline', 'Offline'] },
  { id: 'transport', on: ['play', 'Play'], off: ['pause', 'Pause'] },
  { id: 'count', on: ['plus', 'Add'], off: ['minus', 'Remove'] },
  { id: 'zoom', on: ['zoom-in', 'Zoom in'], off: ['zoom-out', 'Zoom out'] },
  { id: 'panel', on: ['sidebar', 'Collapse'], off: ['sidebar-collapsed', 'Expand'] },
  { id: 'paste', on: ['paste', 'Paste'], off: ['check', 'Pasted'] },
];

function MorphControl({ control }: { control: Control }) {
  const [flipped, setFlipped] = React.useState(false);
  const [name, label] = flipped ? control.off : control.on;
  return <Button data-morph-control={control.id} icon={<MorphIcon name={name} />} onClick={() => setFlipped(value => !value)}>
    <SwapText value={label} />
  </Button>;
}

function Disclosure() {
  const [open, setOpen] = React.useState(false);
  const turn: MorphTurn = open ? 180 : 0;
  return <Button aria-expanded={open} icon={<MorphIcon name="chevron" turn={turn} />} onClick={() => setOpen(value => !value)}>
    <SwapText value={open ? 'Less' : 'More'} />
  </Button>;
}

const USAGE = `import { MorphIcon } from '@unlocalhosted/metalui/icons';

// The glyph is the control's state: change the name, and it morphs from what is on screen.
<Button icon={<MorphIcon name={synced ? 'synced' : 'offline'} />}>
  <SwapText value={synced ? 'Synced' : 'Offline'} />
</Button>

// A direction is a turn of one glyph, never your own rotation.
<MorphIcon name="chevron" turn={open ? 180 : 0} />`;

const SWIFT = `MetalMorphIcon(synced ? .synced : .offline, size: 16)
MetalMorphIcon(.chevron, turn: open ? .up : .down)`;

type Pair = [[MorphIconName, string], [MorphIconName, string]];
const WAYS: { id: string; title: string; body: string; film: [MorphIconName, MorphIconName]; pairs: Pair[] }[] = [
  {
    id: 'score', title: 'Pairs with a story', film: ['eye', 'eye-off'],
    body: 'These are drawn shape by shape. The eye shuts. The night crosses the sun. Two dots go round a third, near and far, and land on the tips of the cross growing out of it. The satellite goes once round its core.',
    pairs: [[['eye', 'Show'], ['eye-off', 'Hide']], [['sun', 'Light'], ['moon', 'Dark']], [['more', 'More'], ['close', 'Close']], [['synced', 'Synced'], ['offline', 'Offline']], [['info', 'Info'], ['warning', 'Warning']], [['plus', 'Add'], ['minus', 'Remove']]],
  },
  {
    id: 'tick', title: 'Anything into a tick', film: ['copy', 'check'],
    body: 'The icon turns until only its edge is left, and the edge leans over into the tick. Going back, the tick stands up and turns round to the icon.',
    pairs: [[['copy', 'Copy'], ['check', 'Copied']], [['save', 'Save'], ['check', 'Saved']], [['paste', 'Paste'], ['check', 'Pasted']], [['download', 'Download'], ['check', 'Done']], [['attach', 'Attach'], ['check', 'Attached']], [['send', 'Send'], ['check', 'Sent']]],
  },
  {
    id: 'turn', title: 'Everything else turns', film: ['play', 'pause'],
    body: 'The icon turns like a card, and the next one is on its back. Neither changes shape. Icons that mirror each other turn on the side they mirror.',
    pairs: [[['play', 'Play'], ['pause', 'Pause']], [['retry', 'Retry'], ['stop', 'Stop']], [['undo', 'Undo'], ['redo', 'Redo']], [['download', 'Download'], ['upload', 'Upload']], [['group', 'Group'], ['ungroup', 'Ungroup']], [['bell', 'Alerts'], ['trash', 'Delete']]],
  },
];

function Ways() {
  const [speed, setSpeed] = React.useState('1');
  return <div className="mu-stack gap-mu-group">
    <div className="mu-cluster gap-mu-space-8 items-center"><span className="type-readout text-ink3" aria-hidden="true">Speed</span><Switcher size="compact" aria-label="Speed" value={speed} onValueChange={setSpeed} options={[{ value: '1', label: 'Full' }, { value: '0.25', label: 'Quarter' }]} /></div>
    {WAYS.map(way => <div key={way.id} className="morph-way">
      <div className="mu-stack gap-mu-related">
        <h3>{way.title}</h3>
        <p className="type-doc-prose text-ink2">{way.body}</p>
        <MorphMoments from={way.film[0]} to={way.film[1]} />
      </div>
      <div className="showcase-tray" role="group" aria-label={way.title}>{way.pairs.map(states => <MorphPairKey key={states[0][0]} states={states} speed={Number(speed)} />)}</div>
    </div>)}
  </div>;
}

export default function IconMorph() {
  const d = useDialKit('Morph playground', {
    size: [96, 48, 160, 8],
    speed: [1, 0.1, 1, 0.05],
  });
  return <div className="icon-page">
    <PageHeader title="Morphing icons" kicker="Icons · Morphing" lede={`When a control changes state, its icon turns into the next one. An eye shuts, the night crosses the sun, a sheet turns to its edge and becomes a tick. Any of the ${MORPH_NAMES.length} icons here can become any other, and you can interrupt a change half way.`} />

    <Section id="try" title="Try it" lede="Pick an icon, or click the large one to step through them all. The dials in the corner set its size and speed.">
      <Bench caption="Live · one spring for every part (turn, k90 c15)">
        <MorphPlayground size={d.size} speed={d.speed} />
      </Bench>
    </Section>

    <Section id="three-ways" title="Three ways to change" lede="You only ever change the name. The pair decides how it plays.">
      <Ways />
    </Section>

    <Section id="in-controls" title="In controls" lede="The glyph is the control's state, so pressing the control morphs it. The label turns on the drum alongside it.">
      <Bench caption="Press any control · reduced motion changes them in place">
        <div className="mu-cluster gap-mu-related justify-center">
          {CONTROLS.map(control => <MorphControl key={control.id} control={control} />)}
          <Disclosure />
        </div>
      </Bench>
    </Section>

    <Section id="code" title="Code">
      <div className="mu-stack gap-mu-related"><Code label="React" code={USAGE} /><Code label="SwiftUI" code={SWIFT} /></div>
    </Section>

    <Section id="filmstrips" title="Filmstrips" lede="Each pair at 0, 20, 40, 60, 80 and 100% of its change, so the frames in between can be judged. Strain says how far apart the two drawings are.">
      <Bench tone="page" caption="Pairs products actually switch between, then a few far ones">
        <MorphFilmstrips />
      </Bench>
    </Section>

    <Section id="at-rest" title="At rest" lede="When a morph settles it is the authored icon, exactly. Each pair below is the icon (left) and the morph's last frame (right).">
      <Bench tone="page" caption={`All ${MORPH_NAMES.length} glyphs of the morph family`}>
        <MorphParity />
      </Bench>
    </Section>

    <Section id="rules" title="Rules" lede={<>Which glyphs belong to the family and how a new one joins are in <Link to="/icons/guide">the product icon guide</Link> and docs/MORPH.md.</>}>
      <Rules rules={[
        { id: 'I4', title: 'Icons that change state morph, they are never replaced', body: 'When a control’s icon changes (paste → check, synced → offline, zoom in → zoom out), use MorphIcon with the next icon’s name. Any wire icon can become any other. Every part moves on one spring (turn), and an interrupted morph continues from the frame on screen.', origin: 'Ours' },
        { id: 'I5', title: 'Every frame is a drawing', body: 'Stop a change anywhere and what is on screen is a clean shape: a lid half down, a card half turned, a disc with a bite out of it. A pair that products use a lot has a score, drawn shape by shape. Every other pair turns, because what lies between two different drawings is a mess.', origin: 'Ours' },
        { id: 'I6', title: 'Depth is an arc or a turn', body: 'A dot or a small part swings round on an arc, larger as it comes toward you, smaller and lighter behind. A whole icon turns about an upright or level axis, like a card on a pin. A body never tilts or skews: at 16 pixels that reads as a mistake.', origin: 'Ours' },
        { id: 'I7', title: 'Back the way it came', body: 'A score is written once and plays backwards for the other direction, so an eye opens the way it shut. Interrupt it half way and it returns through the same shapes. Send it on to a third icon and it turns from where it is, unless the three share a body, like synced, offline and failed: then the body stands still and only the parts move.', origin: 'Ours' },
        { id: 'I8', title: 'Character glyphs ride the drum', body: 'A solid glyph (the character glyph: a filled body with no wire) belongs to a different system and never morphs. A control switching to or from one uses SwapIcon (T1). The generator keeps such glyphs out of the morph family by structure, not by name.', origin: 'Ours' },
        { id: 'I11', title: 'A direction is a turn of one glyph', body: 'The chevron is drawn once, pointing down. turn={90 | 180 | 270} points it left, up or right, act and all, so its thrust always goes the way it points. When a control’s direction is its state (a disclosure opening), MorphIcon’s turn changes and the glyph morphs: a quarter turn is rigid and a half turn turns over on its axis. A change of direction rides the quicker settle spring, so an arrow keeps pace with the menu it opens. Never rotate a glyph with your own CSS transition.', origin: 'Ours' },
      ]} />
    </Section>
  </div>;
}
