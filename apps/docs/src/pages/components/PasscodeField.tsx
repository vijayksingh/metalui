import * as React from 'react';
import { useDialKit } from 'dialkit';
import { Button, FormField, GlassFace, PasscodeField, type WaitingState } from '@unlocalhosted/metalui';
import { type SpringName } from '../../../../../packages/metalui/src/motion/springs.generated';
import { SPRING_NAMES, springVars } from '../../ui/springTuning';
import reactSource from '../../../../../packages/metalui/src/components/passcode-field/passcode-field.tsx?raw';
import swiftSource from '../../../../../swift/Sources/MetalUI/Components/MetalPasscodeField.swift?raw';
import cssSource from '../../../../../packages/metalui/src/components/theme.css?raw';
import agentSource from '../../../../../packages/metalui/src/components/passcode-field/passcode-field.agent.md?raw';
import { ComponentPage } from '../../ui/ComponentPage';
import { Bench } from '../../ui/doc';

const CODE = '482915';
/** What a real check takes on a fair connection: long enough for the arc to show. */
const CHECK_MS = 1100;

/** A tablet shows a code; typing it here pairs the two. */
function Pairing() {
  const [code, setCode] = React.useState('');
  const [state, setState] = React.useState<WaitingState>('idle');
  const timer = React.useRef(0);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const check = (entered: string) => {
    setState('waiting');
    timer.current = window.setTimeout(() => setState(entered === CODE ? 'done' : 'error'), CHECK_MS);
  };
  const reset = () => { clearTimeout(timer.current); setCode(''); setState('idle'); };
  return (
    <div className="flex flex-wrap items-center justify-center gap-mu-section">
      <figure className="m-0 mu-stack gap-mu-related items-center">
        <GlassFace aria-label="The tablet's screen shows the code 482 915" role="img">
          <GlassFace.Screen className="grid place-items-center px-mu-space-24 py-mu-space-20">
            <span aria-hidden className="type-pixel-small text-ink">482 915</span>
          </GlassFace.Screen>
        </GlassFace>
        <figcaption className="type-meta text-ink3">On the tablet</figcaption>
      </figure>
      <div className="mu-stack gap-mu-related items-start min-h-[136px]">
        <FormField invalid={state === 'error'}>
          <FormField.Label>Pairing code</FormField.Label>
          <PasscodeField
            value={code}
            onValueChange={(next) => { setCode(next); if (state === 'error') setState('idle'); }}
            onValueComplete={check}
            state={state}
            doneLabel="Paired"
          />
          <FormField.Error match={state === 'error'}>That isn’t the code on the tablet.</FormField.Error>
        </FormField>
        <div className="mu-cluster gap-mu-space-8">
          <Button size="compact" disabled={state === 'waiting' || state === 'done'} onClick={() => { setCode(CODE); check(CODE); }}>Fill the right code</Button>
          <Button size="compact" cap="graphite" disabled={code === ''} onClick={reset}>Clear</Button>
        </div>
      </div>
    </div>
  );
}

function Kinds() {
  return (
    <Bench caption="masked · letters and digits · disabled · not accepted">
    <div className="grid grid-cols-1 min-[720px]:grid-cols-[auto_auto] items-start justify-center gap-x-mu-section gap-y-mu-space-32">
      <FormField>
        <FormField.Label>Notebook PIN</FormField.Label>
        <PasscodeField length={4} mask defaultValue="27" autoComplete="off" />
        <FormField.Description>Four digits, hidden as you type.</FormField.Description>
      </FormField>
      <FormField>
        <FormField.Label>Recovery code</FormField.Label>
        <PasscodeField length={8} kind="alphanumeric" size="regular" defaultValue="K7M2" normalizeValue={(v) => v.toUpperCase()} autoComplete="off" />
        <FormField.Description>Letters and digits, in the form size.</FormField.Description>
      </FormField>
      <FormField disabled>
        <FormField.Label>Sign-in code</FormField.Label>
        <PasscodeField size="regular" defaultValue="482915" />
        <FormField.Description>Disabled.</FormField.Description>
      </FormField>
      <FormField invalid>
        <FormField.Label>Sign-in code</FormField.Label>
        <PasscodeField size="regular" defaultValue="482" />
        <FormField.Description>Not accepted.</FormField.Description>
      </FormField>
    </div>
    </Bench>
  );
}

/* ─────────────────────────────────────────────────────────
 * KEY TUNER: the page's DialKit panel
 *
 *   land     the spring a key drops onto, and how far it drops (one grid step)
 *   lift     the spring it leaves on
 *   beat     the time between keys when a code is pasted or latched
 * Springs are the system's classes; slow stretches every duration.
 * ───────────────────────────────────────────────────────── */
function KeyTuner() {
  const [code, setCode] = React.useState('');
  const [state, setState] = React.useState<WaitingState>('idle');
  const d = useDialKit('Passcode keys', {
    land: { type: 'select', options: SPRING_NAMES, default: 'part' },
    lift: { type: 'select', options: SPRING_NAMES, default: 'release' },
    drop: [4, 0, 16],
    beat: [40, 0, 160],
    slow: [1, 1, 10],
    paste: { type: 'action', label: 'Paste a code' },
    accept: { type: 'action', label: 'Accept it' },
    refuse: { type: 'action', label: 'Refuse it' },
    clear: { type: 'action', label: 'Clear' },
  }, {
    onAction: (action) => {
      if (action === 'paste') { setState('idle'); setCode(CODE); }
      if (action === 'accept') { setCode(CODE); setState('done'); }
      if (action === 'refuse') { setCode(CODE); setState('idle'); requestAnimationFrame(() => setState('error')); }
      if (action === 'clear') { setState('idle'); setCode(''); }
    },
  });
  const vars = {
    ...springVars('part', d.land as SpringName, d.slow),
    ...springVars('release', d.lift as SpringName, d.slow),
    '--mu-spring-release-half': `${71 * d.slow}ms`,
    '--mu-motion-step': `${d.drop}px`,
    '--mu-r-passcode-field-self-beat': `${d.beat * d.slow}ms`,
  } as React.CSSProperties;
  return (
    <Bench>
      <div data-testid="passcode-tuner" style={{ ...vars, zoom: 1.4 }}>
        <PasscodeField aria-label="Tuned code" value={code} onValueChange={(next) => { setCode(next); setState('idle'); }} state={state} />
      </div>
    </Bench>
  );
}

export default function PasscodeFieldPage() {
  return (
    <ComponentPage
      title="Passcode field"
      lede="A code someone was sent, with a socket for each character. Each key drops into place as you type. When the code is right, the keys latch and the dash between the halves turns into a tick."
      play={{ lede: 'Type 482 915, or copy it and paste it at any socket. Then try a wrong code and correct one digit.', caption: 'a pairing code · checks itself when it is complete', wide: true, node: <Pairing /> }}
      more={[
        { id: 'kinds', title: 'Kinds and sizes', lede: 'A masked PIN, a code with letters, and the smaller size for a form.', node: <Kinds /> },
        { id: 'keys', title: 'Tune the keys', lede: 'The Passcode keys panel swaps the springs a key lands and leaves on, how far it drops, and the time between keys. Paste a code at a tenth of the speed to see the order.', node: <KeyTuner /> },
      ]}
      usage={`<FormField invalid={state === 'error'}>
  <FormField.Label>Sign-in code</FormField.Label>
  <PasscodeField state={state} onValueComplete={check} />
  <FormField.Error match={state === 'error'}>That code has expired.</FormField.Error>
</FormField>`}
      sources={[
        { id: 'react', label: 'React', code: reactSource },
        { id: 'css', label: 'CSS', code: cssSource },
        { id: 'swift', label: 'SwiftUI', code: swiftSource },
        { id: 'agent', label: 'Agent guide', code: agentSource },
      ]}
      rules={[
        { id: 'PC1', title: 'It sends itself', body: 'The last character sends the code. A button that repeats what the last key said is one more thing to press.', origin: 'Ours' },
        { id: 'PC2', title: 'A refused code stays', body: 'It can be compared with the one that was sent. Typing at the first socket starts over; anywhere else, only that character changes.', origin: 'Ours' },
        { id: 'PC3', title: 'Typing never waits', body: 'Focus moves on the moment a key is pressed, before the key has landed.', origin: 'Ours' },
        { id: 'PC4', title: 'Autofill gets the first socket', body: 'The first input is marked as a one-time code, so a phone can fill the whole row from a message.', origin: 'Base UI' },
        { id: 'PC5', title: 'Mask a PIN, not a code', body: 'A PIN someone chose is hidden. A code that was sent is easier to check when it can be read.', origin: 'Ours' },
      ]}
    />
  );
}
