// @ts-nocheck
/** Everything at once, for the console of the running docs site (see README.md). */
import { probe, sweep, sleep } from './rig';
import { cases as inputs } from './inputs';
import { cases as rest } from './rest';
import { cases as parts, plays as partPlays } from './parts';
import { plays as wholes, rampage } from './gremlin';

const cases = [...inputs, ...rest, ...parts], plays = [...wholes, ...partPlays];

/** Every component, once with each hard value. */
export async function values(match = /./, out: Record<string, string[]> = {}) {
  const wanted = cases.filter(([name]) => match.test(name));
  for (let i = 0; i < wanted.length; i += 10) Object.assign(out, (await probe(wanted.slice(i, i + 10), 12)).bad);
  return out;
}

/** Every component, pressed, typed at, dragged and re-rendered at random. The same seed plays the same run. */
export async function use(match = /./, { seeds = [1, 2, 3], steps = 60 } = {}, out: Record<string, string[]> = {}) {
  for (const play of plays) if (match.test(play.name)) await rampage([play], { seeds, steps }, out);
  return out;
}

/** Runs both in the background. Read `result` while it works: the page stays usable. */
export function start(match = /./, options = {}) {
  const result = { cases: cases.filter(([name]) => match.test(name)).length, plays: plays.filter((p) => match.test(p.name)).length, values: {}, use: {}, done: false };
  (async () => { await values(match, result.values); await sleep(50); await use(match, options, result.use); result.done = true; })();
  return result;
}

export { sweep };
