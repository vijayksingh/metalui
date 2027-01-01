import * as React from 'react';
import { useDialKit } from 'dialkit';
import { Button, Dial, Label, SwapText } from '@unlocalhosted/metalui';
import reactSource from '../../../../../packages/metalui/src/components/dial/dial.tsx?raw';
import swiftSource from '../../../../../swift/Sources/MetalUI/Components/MetalDial.swift?raw';
import cssSource from '../../../../../packages/metalui/src/components/theme.css?raw';
import agentSource from '../../../../../packages/metalui/src/components/dial/dial.agent.md?raw';
import { ComponentPage } from '../../ui/ComponentPage';
import { Bench } from '../../ui/doc';

const minutes = (n: number) => `${n} ${n === 1 ? 'minute' : 'minutes'}`;
const QUARTERS = [0, 15, 30, 45, 60];

/** An egg timer: wind it on, wind it back. */
function Timer() {
  const [value, setValue] = React.useState(12);
  return (
    <div className="mu-stack gap-mu-related items-center">
      <Dial
        value={value}
        min={0}
        max={60}
        step={1}
        largeStep={5}
        onValueChange={setValue}
        curl={1}
        ticks={QUARTERS.map((m) => ({ at: m / 60 }))}
        aria-label="Timer"
        aria-valuetext={minutes(value)}
      />
      <span aria-hidden className="type-figure tabular-nums text-ink"><SwapText value={minutes(value)} /></span>
    </div>
  );
}

/** The same track, straight and wound. */
function Winding() {
  const [value, setValue] = React.useState(40);
  const [wound, setWound] = React.useState(false);
  const d = useDialKit('Dial', {
    curl: [1, 0, 1],
    wind: { type: 'action', label: 'Wind or unwind' },
  }, { onAction: () => setWound((w) => !w) });
  return (
    <Bench caption={wound ? 'a ring' : 'a bar'}>
      <div className="mu-stack gap-mu-section items-center justify-between min-h-[220px] w-full">
        <div className="grid place-items-center flex-1">
          <Dial
            value={value}
            min={0}
            max={100}
            step={1}
            largeStep={10}
            onValueChange={setValue}
            curl={wound ? d.curl : 0}
            ticks={[{ at: 0, label: <Label variant="engraved">LOW</Label> }, { at: 1, label: <Label variant="engraved">HIGH</Label> }]}
            aria-label="Level"
            aria-valuetext={`${value} per cent`}
          />
        </div>
        <Button size="compact" onClick={() => setWound((w) => !w)}>{wound ? 'Unwind it' : 'Wind it up'}</Button>
      </div>
    </Bench>
  );
}

export default function DialPage() {
  return (
    <ComponentPage
      title="Dial"
      lede="A slider wound into a ring, for a value you turn. The disc follows your finger round and stops at each end."
      play={{ lede: 'Turn the disc, press anywhere on the ring, scroll over it, or use the arrow keys.', caption: 'an egg timer · a minute a step, five with Shift', node: <Timer /> }}
      more={[
        { id: 'winding', title: 'Bar or ring', lede: 'One track does both. Wind it up where there is no room for a bar: the ticks ride along, and the knob travels to the middle and grows into the disc. The Dial panel sets how far it winds.', node: <Winding /> },
      ]}
      usage={`<Dial
  value={minutes}
  min={0}
  max={60}
  step={1}
  largeStep={5}
  onValueChange={setMinutes}
  curl={1}
  aria-label="Timer"
  aria-valuetext={\`\${minutes} minutes\`}
/>`}
      sources={[
        { id: 'react', label: 'React', code: reactSource },
        { id: 'css', label: 'CSS', code: cssSource },
        { id: 'swift', label: 'SwiftUI', code: swiftSource },
        { id: 'agent', label: 'Agent guide', code: agentSource },
      ]}
      rules={[
        { id: 'DL1', title: 'For a value with a direction', body: 'Time you wind back, a level you turn up. For a few named options use a switcher, and for an exact number a field.', origin: 'Ours' },
        { id: 'DL2', title: 'It turns as far as you do', body: 'The value follows the finger’s angle from one move to the next. Past an end it waits there until the finger comes back, so it never jumps across the gap.', origin: 'Ours' },
        { id: 'DL3', title: 'Holding the disc changes nothing', body: 'A press on the disc takes hold of it. Only a press on the ring moves the value there.', origin: 'Ours' },
        { id: 'DL4', title: 'Say the value in words', body: 'Give aria-valuetext the unit too. Show the same words beside the dial, since the dial has no room for them.', origin: 'WAI-ARIA slider' },
      ]}
    />
  );
}
