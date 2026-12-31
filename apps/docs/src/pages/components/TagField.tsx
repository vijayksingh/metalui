import * as React from 'react';
import { useDialKit } from 'dialkit';
import { FormField, Surface, TagField } from '@unlocalhosted/metalui';
import { type SpringName } from '../../../../../packages/metalui/src/motion/springs.generated';
import { SPRING_NAMES, springVars } from '../../ui/springTuning';
import reactSource from '../../../../../packages/metalui/src/components/tag-field/tag-field.tsx?raw';
import swiftSource from '../../../../../swift/Sources/MetalUI/Components/MetalTagField.swift?raw';
import cssSource from '../../../../../packages/metalui/src/components/theme.css?raw';
import agentSource from '../../../../../packages/metalui/src/components/tag-field/tag-field.agent.md?raw';
import { ComponentPage } from '../../ui/ComponentPage';
import { Bench } from '../../ui/doc';

/** The tags already used in the sample notebook. */
const USED = ['birds', 'field notes', 'harbour', 'low tide', 'reading', 'sketches', 'sunday', 'tide tables', 'to print', 'weather'];

/** A note, and the tags it is filed under. */
function Note() {
  const [tags, setTags] = React.useState(['harbour', 'low tide']);
  return (
    <Surface material="raise" radius="plate" className="mu-stack gap-mu-related w-full max-w-[420px] p-mu-space-20">
      <div className="mu-stack gap-mu-space-4">
        <span className="type-title text-ink">North jetty, 6:40</span>
        <p className="m-0 type-body text-ink2">Water right out past the second marker. Two oystercatchers on the slip, and the old mooring chain showing again.</p>
      </div>
      <FormField>
        <FormField.Label>Tags</FormField.Label>
        <TagField value={tags} onValueChange={setTags} suggestions={USED} placeholder="Add a tag" />
      </FormField>
    </Surface>
  );
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function Kinds() {
  return (
    <Bench caption="addresses · a limit · compact · not accepted · disabled">
      <div className="grid grid-cols-1 min-[720px]:grid-cols-[260px_260px] items-start justify-center gap-x-mu-section gap-y-mu-space-32">
        <FormField>
          <FormField.Label>Share with</FormField.Label>
          <TagField defaultValue={['noor@example.com']} normalize={(text) => (EMAIL.test(text) ? text.toLowerCase() : null)} placeholder="name@example.com" />
          <FormField.Description>Free text, no menu. Anything that isn’t an address is refused.</FormField.Description>
        </FormField>
        <FormField>
          <FormField.Label>Pinned tags</FormField.Label>
          <TagField defaultValue={['harbour', 'reading']} suggestions={USED} creatable={false} max={3} placeholder="Pick up to three" />
          <FormField.Description>From the notebook’s own tags, three at most.</FormField.Description>
        </FormField>
        <FormField>
          <FormField.Label>Filter</FormField.Label>
          <TagField size="compact" defaultValue={['weather']} suggestions={USED} creatable={false} placeholder="Any tag" />
          <FormField.Description>The compact size.</FormField.Description>
        </FormField>
        <FormField invalid>
          <FormField.Label>Tags</FormField.Label>
          <TagField placeholder="Add a tag" suggestions={USED} />
          <FormField.Error match>Add at least one tag.</FormField.Error>
        </FormField>
        <FormField disabled>
          <FormField.Label>Tags</FormField.Label>
          <TagField defaultValue={['sketches', 'sunday']} disabled />
        </FormField>
      </div>
    </Bench>
  );
}

/* ─────────────────────────────────────────────────────────
 * TAG TUNER: the page's DialKit panel
 *
 *   seat     the spring a key drops onto under its word, and how far it drops
 *   glide    the spring the tags close a gap on, and the well grows on
 *   lift     the spring a removed tag leaves on
 * Springs are the system's classes; slow stretches every duration.
 * ───────────────────────────────────────────────────────── */
function TagTuner() {
  const [tags, setTags] = React.useState(['harbour', 'low tide', 'reading', 'weather']);
  const d = useDialKit('Tag field', {
    seat: { type: 'select', options: SPRING_NAMES, default: 'part' },
    glide: { type: 'select', options: SPRING_NAMES, default: 'settle' },
    lift: { type: 'select', options: SPRING_NAMES, default: 'release' },
    drop: [4, 0, 16],
    slow: [1, 1, 10],
    add: { type: 'action', label: 'Add one' },
    first: { type: 'action', label: 'Remove the first' },
  }, {
    onAction: (action) => setTags((now) => (action === 'first' ? now.slice(1) : [...now, ...USED.filter((t) => !now.includes(t)).slice(0, 1)])),
  });
  const vars = {
    ...springVars('part', d.seat as SpringName, d.slow),
    ...springVars('settle', d.glide as SpringName, d.slow),
    ...springVars('release', d.lift as SpringName, d.slow),
    '--mu-motion-step': `${d.drop}px`,
  } as React.CSSProperties;
  return (
    <Bench>
      <div data-testid="tag-field-tuner" className="w-[260px]" style={{ ...vars, zoom: 1.4 }}>
        <TagField aria-label="Tuned tags" value={tags} onValueChange={setTags} suggestions={USED} />
      </div>
    </Bench>
  );
}

export default function TagFieldPage() {
  return (
    <ComponentPage
      title="Tag field"
      lede="Several short values in one field. The word you type stays where it is and a key seats under it. Take a tag away and the ones after it glide over."
      play={{ lede: 'Type a word and press ↩, or a comma to take it exactly as typed. Paste “birds, sketches, sunday”. Press ⌫ twice to remove the last tag.', caption: 'a note and its tags', node: <Note /> }}
      more={[
        { id: 'kinds', title: 'Kinds and states', lede: 'With or without suggestions, with a limit, and with its own idea of what a word may be.', node: <Kinds /> },
        { id: 'motion', title: 'Tune the tags', lede: 'The Tag field panel swaps the springs a tag seats, glides and leaves on. Remove the first tag at a tenth of the speed to watch the rows close up.', node: <TagTuner /> },
      ]}
      usage={`<FormField>
  <FormField.Label>Tags</FormField.Label>
  <TagField value={tags} onValueChange={setTags} suggestions={used} placeholder="Add a tag" />
</FormField>`}
      sources={[
        { id: 'react', label: 'React', code: reactSource },
        { id: 'css', label: 'CSS', code: cssSource },
        { id: 'swift', label: 'SwiftUI', code: swiftSource },
        { id: 'agent', label: 'Agent guide', code: agentSource },
      ]}
      rules={[
        { id: 'TF1', title: 'The word doesn’t move', body: 'A typed word becomes a tag where it stands. Only the key under it arrives.', origin: 'Ours' },
        { id: 'TF2', title: 'Backspace asks once', body: 'The first press picks up the last tag and shows its ring. The second removes it.', origin: 'Ours' },
        { id: 'TF3', title: 'Nothing typed is lost', body: 'Leaving the field adds the word in progress. A refused word stays in the input to be edited.', origin: 'Ours' },
        { id: 'TF4', title: 'One of each', body: 'Tags are compared without case. Adding one that is already there rattles it and adds nothing.', origin: 'Ours' },
        { id: 'TF5', title: 'Suggest what is in use', body: 'Offer the tags people already have, so the same idea keeps one spelling.', origin: 'Ours' },
      ]}
    />
  );
}
