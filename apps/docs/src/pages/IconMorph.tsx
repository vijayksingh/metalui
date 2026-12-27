import * as React from 'react';
import { Link } from 'react-router';
import { useDialKit } from 'dialkit';
import { Button, SwapText, Switcher } from '@unlocalhosted/metalui';
import { MORPH_NAMES, MORPH_STAGE, MorphIcon, type MorphIconName, type MorphTurn } from '@unlocalhosted/metalui/icons';
import { MorphFilmstrips, MorphMoments, MorphPairKey, MorphParity, MorphPlayground } from '../demos/MorphGlyphs';
import { Bench, Code, PageHeader, Rules, Section } from '../ui/doc';
import './icon-detail.css';
import '../ui/icon-showcase.css';
import './icon-morph.css';

/* ─────────────────────────────────────────────────────────
 * MORPHING ICONS · the page for icons that change state
 *
 *   try it        the playground: any wire glyph becomes any other, at full or quarter speed; the dials
 *                 tune the stage it plays on (the camera, the swing, the orbits)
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
    id: 'swing', title: 'Close pairs swing', film: ['eye', 'eye-off'],
    body: 'The two icons share most of their parts. The icon swings to one side and back, and whatever changes goes round the rest: toward you on the way in, behind on the way out.',
    pairs: [[['eye', 'Show'], ['eye-off', 'Hide']], [['plus', 'Add'], ['minus', 'Remove']], [['zoom-in', 'Zoom in'], ['zoom-out', 'Zoom out']], [['synced', 'Synced'], ['offline', 'Offline']], [['info', 'Info'], ['warning', 'Warning']], [['sidebar', 'Open'], ['sidebar-collapsed', 'Closed']]],
  },
  {
    id: 'turn', title: 'Far pairs turn right round', film: ['copy', 'check'],
    body: 'The two icons have little in common. The icon turns like a card, its layers at different depths, and changes shape while it is edge-on to you.',
    pairs: [[['copy', 'Copy'], ['check', 'Copied']], [['sun', 'Light'], ['moon', 'Dark']], [['play', 'Play'], ['pause', 'Pause']], [['send', 'Send'], ['stop', 'Stop']], [['more', 'More'], ['close', 'Close']], [['lock', 'Locked'], ['check', 'Unlocked']]],
  },
  {
    id: 'flip', title: 'Mirror pairs flip', film: ['download', 'upload'],
    body: 'One icon is the other seen from behind, or upside down. It turns over on that axis and nothing else has to change.',
    pairs: [[['undo', 'Undo'], ['redo', 'Redo']], [['download', 'Download'], ['upload', 'Upload']]],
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
    camera: { lens: [MORPH_STAGE.lens, 16, 120, 1], back: [MORPH_STAGE.back, 0, 12, 0.5], tip: [MORPH_STAGE.tip, 0, 60, 1] },
    movement: { swing: [MORPH_STAGE.swing, 0, 80, 1], orbit: [MORPH_STAGE.orbit, 0, 2, 0.05], lone: [MORPH_STAGE.lone, 0, 8, 0.1], wind: [MORPH_STAGE.wind, 0, 180, 5], heave: [MORPH_STAGE.heave, 0.8, 2, 0.05] },
    depth: { layer: [MORPH_STAGE.layer, 0, 8, 0.1], gap: [MORPH_STAGE.gap, 0, 2, 0.05], shade: [MORPH_STAGE.shade, 0, 4, 0.1] },
  });
  const stage = { ...MORPH_STAGE, ...d.camera, ...d.movement, ...d.depth };
  return <div className="icon-page">
    <PageHeader title="Morphing icons" kicker="Icons · Morphing" lede={`When a control changes state, its icon turns into the next one. The change happens in depth: parts pass in front of and behind each other, near ones larger, far ones smaller and lighter. Any of the ${MORPH_NAMES.length} icons here can become any other, and a change you interrupt carries on from what is on screen.`} />

    <Section id="try" title="Try it" lede="Pick an icon, or click the large one to step through them all. The dials in the corner slow it down and move the camera.">
      <Bench caption="Live · one spring for every part (turn, k90 c15)">
        <MorphPlayground size={d.size} speed={d.speed} stage={stage} />
      </Bench>
    </Section>

    <Section id="three-ways" title="Three ways to change" lede="The engine picks one from how much the two icons have in common. You only ever change the name.">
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

    <Section id="filmstrips" title="Filmstrips" lede="Each pair at 0, 20, 40, 60, 80 and 100% of its change, so the frames in between can be judged. Strain says how far apart two icons are. Under 1 the icon swings, and at 1 and over it turns right round.">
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
        { id: 'I5', title: 'One material, one depth', body: 'A bead is a wire of zero length and tint is the area a wire holds, so the morph moves material and never swaps it: beads draw out, rings open and close with round caps, tint fills and drains with its area, solid ink is conserved. Depth is live: a clearance travels with the part that casts it, so parts keep their distance while they move and nothing tears.', origin: 'Ours' },
        { id: 'I6', title: 'Nothing fades, nothing appears from nowhere', body: 'A part the next icon lacks tucks behind a body that can hide it, or gathers into the nearest point of a wire that stays and ends at its weight, inside it. A part the next icon gains emerges from behind a body or buds from a staying wire. A mirror pair (undo ↔ redo) turns over on its axis.', origin: 'Ours' },
        { id: 'I7', title: 'Strain picks how an icon changes', body: 'Every plan carries a strain (travel, lone material, topology, traits, crossing). Under 1 the change reads as one object, so the icon swings and comes back. At 1 and over it turns right round and changes shape while it is edge-on, so a pair with little in common still reads. The filmstrips print it.', origin: 'Ours' },
        { id: 'I12', title: 'A change happens in depth', body: 'At rest an icon is flat. While it changes it is on a stage in front of a camera: a part that travels goes round an orbit, the icon’s own layers lift apart, and whatever passes in front is larger and keeps a clearance on what it passes over. Far parts are smaller and lighter. Lightness is only distance: no part arrives or leaves by fading.', origin: 'Ours' },
        { id: 'I8', title: 'Character glyphs ride the drum', body: 'A solid glyph (the character glyph: a filled body with no wire) belongs to a different system and never morphs. A control switching to or from one uses SwapIcon (T1). The generator keeps such glyphs out of the morph family by structure, not by name.', origin: 'Ours' },
        { id: 'I11', title: 'A direction is a turn of one glyph', body: 'The chevron is drawn once, pointing down. turn={90 | 180 | 270} points it left, up or right, act and all, so its thrust always goes the way it points. When a control’s direction is its state (a disclosure opening), MorphIcon’s turn changes and the glyph morphs: a quarter turn rides a rigid carriage, a half turn turns over on its axis. A change of direction rides the quicker settle spring without a swing, so an arrow keeps pace with the menu it opens. Never rotate a glyph with your own CSS transition.', origin: 'Ours' },
      ]} />
    </Section>
  </div>;
}
