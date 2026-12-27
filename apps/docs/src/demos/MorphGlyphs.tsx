import * as React from 'react';
import { Icon, ICON_CATALOG, MORPH_NAMES, MORPH_STAGE, MorphGlyph, morphAt, morphMotion, morphParts, planMorph, springAt, type MorphFrame, type MorphIconName, type MorphStage } from '@unlocalhosted/metalui/icons';
import { SPRINGS } from '../../../../packages/metalui/src/motion/springs.generated';
import { useReducedMotion } from '@unlocalhosted/metalui';

/** A frame drawn statically, with the same rendering MorphIcon uses. */
function Still({ frame, size = 32 }: { frame: MorphFrame; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <MorphGlyph frame={frame} />
    </svg>
  );
}

// Pairs a product actually switches between, then a few far ones to show any-to-any.
const PAIRS: [MorphIconName, MorphIconName][] = [
  ['send', 'stop'],
  ['eye', 'eye-off'],
  ['synced', 'offline'],
  ['offline', 'sync-error'],
  ['paste', 'check'],
  ['play', 'pause'],
  ['plus', 'minus'],
  ['duplicate', 'check'],
  ['zoom-in', 'zoom-out'],
  ['group', 'ungroup'],
  ['undo', 'redo'],
  ['more', 'close'],
  ['search', 'zoom-in'],
  ['link', 'check'],
  ['board', 'pin'],
  ['note', 'trash'],
];
const STEPS = [0, 0.2, 0.4, 0.6, 0.8, 1];

/** Filmstrips: each pair at six points along its morph, so the in-between glyphs can be judged,
 *  with the plan's strain (under 1 reads as one object changing; docs/MORPH.md). */
export function MorphFilmstrips() {
  return (
    <div className="grid w-full gap-x-32 gap-y-16 lg:grid-cols-2 [&>*]:min-w-0">
      {PAIRS.map(([a, b]) => {
        const plan = planMorph(morphParts(a), b);
        const moves = [...new Set(plan.tracks.map((t) => t.move))].join(' · ');
        return (
          <div key={`${a}-${b}`} data-md="row" className="flex items-center gap-10 text-icon">
            <span className="flex w-[140px] shrink-0 flex-col gap-2">
              <span className="type-readout text-ink2">{a} → {b}</span>
              <span className="type-meta text-ink3">strain {plan.strain.total.toFixed(2)}{plan.turn !== undefined ? ' · turn' : ''} · {moves}</span>
            </span>
            {STEPS.map((s) => <Still key={s} frame={s === 1 ? morphParts(b) : morphAt(plan, s)} />)}
          </div>
        );
      })}
    </div>
  );
}

/** At rest a morph glyph is the authored icon: each pair here should be identical. */
export function MorphParity() {
  return (
    <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-12">
      {MORPH_NAMES.map((n) => (
        <div key={n} data-md="skip" className="flex flex-col items-center gap-6 text-icon">
          <div className="flex gap-4">
            <Icon name={n} size={32} animate={false} strokeWidth={1.7} />
            <Still frame={morphParts(n)} />
          </div>
          <span className="type-meta text-ink3">{n}</span>
        </div>
      ))}
    </div>
  );
}

/** MorphIcon with a clock you can slow and a stage you can tune: the same engine, for looking closely. */
export function MorphPlayer({ name, size = 40, speed = 1, stage }: { name: MorphIconName; size?: number; speed?: number; stage?: MorphStage }) {
  const [frame, setFrame] = React.useState<MorphFrame>(() => morphParts(name));
  const shown = React.useRef({ frame, name });
  const live = React.useRef({ speed, stage });
  live.current = { speed, stage };
  const reduced = useReducedMotion();
  React.useEffect(() => {
    const show = (next: MorphFrame) => { shown.current.frame = next; setFrame(next); };
    if (shown.current.name === name) return;
    shown.current.name = name;
    if (reduced) return show(morphParts(name));
    const plan = planMorph(shown.current.frame, name), motion = morphMotion(false), { stiffness, damping, duration } = SPRINGS[motion.spring];
    let raf = 0, at = 0, last = performance.now();
    const tick = (now: number) => {
      at += ((now - last) / 1000) * live.current.speed;
      last = now;
      show(at >= duration ? morphParts(name) : morphAt(plan, springAt(stiffness, damping, at), live.current.stage ?? motion.stage));
      if (at < duration) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [name, reduced]);
  return <Still frame={frame} size={size} />;
}

/** One pair held at seven moments, drawn still. */
export function MorphMoments({ from, to, size = 44 }: { from: MorphIconName; to: MorphIconName; size?: number }) {
  const plan = React.useMemo(() => planMorph(morphParts(from), to), [from, to]);
  return <div className="morph-moments text-icon" role="img" aria-label={`${ICON_CATALOG[from].label} turning into ${ICON_CATALOG[to].label}, at seven moments`}>
    {[0, 0.2, 0.36, 0.5, 0.64, 0.8, 1].map((at) => <Still key={at} size={size} frame={at === 0 ? morphParts(from) : at === 1 ? morphParts(to) : morphAt(plan, at)} />)}
  </div>;
}

type State = [icon: MorphIconName, label: string];

/** A key whose glyph is its state, for a tray of pairs. */
export function MorphPairKey({ states, speed }: { states: [State, State]; speed: number }) {
  const [on, setOn] = React.useState(false);
  const [name, label] = states[on ? 1 : 0];
  return <button type="button" className="showcase-key" data-morph-pair={states[0][0]} onClick={() => setOn((value) => !value)}>
    <span className="showcase-key-glyph"><MorphPlayer name={name} speed={speed} /></span>
    <span>{label}</span>
  </button>;
}

/** Pick any icon; the live glyph morphs from whatever is on screen. */
export function MorphPlayground({ size = 96, speed = 1, stage = MORPH_STAGE }: { size?: number; speed?: number; stage?: MorphStage }) {
  const [name, setName] = React.useState<MorphIconName>('copy');
  return (
    <div className="flex w-full flex-col items-center gap-24">
      <button
        type="button"
        aria-label={`${ICON_CATALOG[name].label}: morph to the next icon`}
        onClick={() => setName((n) => MORPH_NAMES[(MORPH_NAMES.indexOf(n) + 1) % MORPH_NAMES.length])}
        className="grid cursor-pointer place-items-center text-icon hover:text-ink"
      >
        <MorphPlayer name={name} size={size} speed={speed} stage={stage} />
      </button>
      <div role="radiogroup" aria-label="Icon" className="flex max-w-[640px] flex-wrap justify-center gap-6">
        {MORPH_NAMES.map((g) => (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={g === name}
            aria-label={ICON_CATALOG[g].label}
            onClick={() => setName(g)}
            className={['grid size-36 cursor-pointer place-items-center rounded-row transition-colors duration-150', g === name ? 'material-pressed text-ink' : 'material-cap text-icon hover:text-ink'].join(' ')}
          >
            <Icon name={g} size={16} />
          </button>
        ))}
      </div>
    </div>
  );
}
