import * as React from 'react';
import { useDialKit } from 'dialkit';
import { Button, Island, Row, Switch, type IslandTone } from '@unlocalhosted/metalui';
import { type SpringName } from '../../../../../packages/metalui/src/motion/springs.generated';
import { SPRING_NAMES, springVars } from '../../ui/springTuning';
import reactSource from '../../../../../packages/metalui/src/components/island/island.tsx?raw';
import swiftSource from '../../../../../swift/Sources/MetalUI/Components/MetalIsland.swift?raw';
import cssSource from '../../../../../packages/metalui/src/components/theme.css?raw';
import agentSource from '../../../../../packages/metalui/src/components/island/island.agent.md?raw';
import { ComponentPage } from '../../ui/ComponentPage';
import { Bench } from '../../ui/doc';

const BOOKS = [
  { id: 'harbour', name: 'Harbour plan', blocks: 8 },
  { id: 'crane', name: 'Crane survey', blocks: 23 },
  { id: 'tide', name: 'Tide tables', blocks: 5 },
];

/** The island at the top of a notebook app: it says where you are, and opens to take you elsewhere. */
function Notebook() {
  const [open, setOpen] = React.useState(false);
  const [at, setAt] = React.useState(BOOKS[0]);
  const [online, setOnline] = React.useState(true);
  const [said, setSaid] = React.useState<string | null>(null);
  const saves = React.useRef(0);
  // A new string plays the message again, so two saves in a row don't say the same thing.
  const save = () => { saves.current += 1; setSaid(saves.current === 1 ? 'Saved' : `Saved ${saves.current} times`); };
  return (
    <div className="mu-stack gap-mu-section items-center justify-between min-h-[300px] w-full">
      <Island
        title={at.name}
        detail={online ? `${at.blocks} blocks` : 'Offline'}
        tone={online ? 'live' : 'offline'}
        toneLabel={online ? 'Saving as you write' : 'Kept on this computer until you are back'}
        announce={said}
        open={open}
        onOpenChange={setOpen}
      >
        <div role="group" aria-label="Notebooks">
          {BOOKS.map((book) => (
            <Row key={book.id} as="button" variant="option" selected={book.id === at.id} aria-pressed={book.id === at.id} className="w-full text-start" onClick={() => setAt(book)}>
              <Row.Text>{book.name}</Row.Text>
              <Row.Trail className="type-meta tabular-nums text-ink3">{book.blocks}</Row.Trail>
            </Row>
          ))}
        </div>
      </Island>
      <div className="mu-cluster gap-mu-related justify-center">
        <Button size="compact" disabled={!online} onClick={save}>Save</Button>
        <Switch label="Online" checked={online} onCheckedChange={setOnline} />
      </div>
    </div>
  );
}

const TONES: { tone: IslandTone; title: string; detail: string; says: string }[] = [
  { tone: 'live', title: 'Harbour plan', detail: '8 blocks', says: 'Live' },
  { tone: 'working', title: 'Harbour plan', detail: 'Importing', says: 'Working' },
  { tone: 'offline', title: 'Harbour plan', detail: 'Offline', says: 'Offline' },
  { tone: 'quiet', title: 'Harbour plan', detail: 'Archived', says: 'Quiet' },
];

function Tones() {
  return (
    <Bench caption="live · working · offline · quiet">
      <div className="mu-cluster gap-mu-related justify-center">
        {TONES.map((t) => <Island key={t.tone} title={t.title} detail={t.detail} tone={t.tone} toneLabel={t.says} />)}
      </div>
    </Bench>
  );
}

/* ─────────────────────────────────────────────────────────
 * OPENING TUNER: the page's DialKit panel
 *
 *   open    the spring the capsule's outline travels to the panel on
 *   close   the spring it travels back on
 * Springs are the system's classes; slow stretches both.
 * ───────────────────────────────────────────────────────── */
function OpeningTuner() {
  const [open, setOpen] = React.useState(false);
  const d = useDialKit('Island', {
    open: { type: 'select', options: SPRING_NAMES, default: 'surface' },
    close: { type: 'select', options: SPRING_NAMES, default: 'release' },
    slow: [1, 1, 10],
  });
  const vars = {
    ...springVars('surface', d.open as SpringName, d.slow),
    ...springVars('release', d.close as SpringName, d.slow),
  };
  // The outline travels in a view transition, which the browser draws for the whole page: the values have to be there.
  React.useEffect(() => {
    const page = document.documentElement;
    if (d.slow === 1 && d.open === 'surface' && d.close === 'release') return;
    Object.entries(vars).forEach(([name, value]) => page.style.setProperty(name, value));
    return () => Object.keys(vars).forEach((name) => page.style.removeProperty(name));
  }, [d.open, d.close, d.slow]);
  return (
    <Bench>
      <div className="grid min-h-[220px] justify-items-center content-start w-full">
        <Island title="Harbour plan" detail="8 blocks" tone="live" toneLabel="Live" open={open} onOpenChange={setOpen}>
          {BOOKS.map((book) => <Row key={book.id} as="button" variant="option" className="w-full text-start" onClick={() => setOpen(false)}><Row.Text>{book.name}</Row.Text></Row>)}
        </Island>
      </div>
    </Bench>
  );
}

export default function IslandPage() {
  return (
    <ComponentPage
      title="Island"
      lede="One capsule at the top of a place. It says where you are and how things stand, passes on short messages, and opens into the place's menu."
      play={{ lede: 'Press the capsule to open it and choose another notebook. Save to see a message roll through, or go offline.', caption: 'a notebook app · one capsule for its name, its state and its menu', wide: true, node: <Notebook /> }}
      more={[
        { id: 'tones', title: 'Tones', lede: 'The light follows how things stand. The detail says the same thing in words, so nobody has to read a colour.', node: <Tones /> },
        { id: 'opening', title: 'Tune the opening', lede: 'The Island panel swaps the springs the outline travels on. At a tenth of the speed you can see that it is one shape the whole way.', node: <OpeningTuner /> },
      ]}
      usage={`<Island
  title="Harbour plan"
  detail="8 blocks"
  tone="live"
  toneLabel="Saving as you write"
  announce={saved ? 'Saved' : null}
  open={open}
  onOpenChange={setOpen}
>
  {/* the place's menu: flat rows */}
</Island>`}
      sources={[
        { id: 'react', label: 'React', code: reactSource },
        { id: 'css', label: 'CSS', code: cssSource },
        { id: 'swift', label: 'SwiftUI', code: swiftSource },
        { id: 'agent', label: 'Agent guide', code: agentSource },
      ]}
      rules={[
        { id: 'IS1', title: 'One for each place', body: 'It replaces the row of status pills at the top of a window. Two of them would compete for the same job.', origin: 'Ours' },
        { id: 'IS2', title: 'A passing event leaves', body: 'A message shows in the detail’s place for a moment, then the detail comes back. What lasts, such as being offline, is the detail itself.', origin: 'Ours' },
        { id: 'IS3', title: 'Say the light in words', body: 'Give toneLabel a few words. A screen reader says them, and the detail shows the state to everyone else.', origin: 'WCAG 1.4.1' },
        { id: 'IS4', title: 'Flat things inside', body: 'The open panel is one surface. Put rows and strip buttons on it. A raised key on a raised cap looks like two objects.', origin: 'Ours' },
        { id: 'IS5', title: 'It becomes the panel', body: 'The capsule’s own outline grows into the panel, so the menu never hangs off it.', origin: 'Ours' },
      ]}
    />
  );
}
