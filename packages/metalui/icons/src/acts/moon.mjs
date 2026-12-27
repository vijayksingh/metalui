import { actor, ease, end, motion, pose, spring, T } from '../motion.mjs';

/* MOON / the crescent rocks once
 * Verb/object: show night. One crescent: a disc of 8 with a bite of 5.66 through its centre.
 * Receiver: the whole crescent tips back 14 degrees at 150ms, rocks to rest on the object spring.
 * Neighbours: Sun is a full illuminated disc with rays; Moon does not indicate loading.
 * Forbidden: a second line inside the crescent, sparkle decoration, a full turn or an idle loop.
 * Motion-off: the complete rest geometry remains visible at 16.
 */
const TIMING = { tip: 150 };
const rock = [pose(0, T(), ease.accelerate), ...spring(TIMING.tip, { r: -14 }, {}, 'object', { still: 0.6 })];
export const act = {
  body: `<path class="f" data-part="moon" style="--duo:.1" d="M12 4a8 8 0 1 0 8 8 5.66 5.66 0 0 1-8-8Z"/>`,
  study: motion(end(rock), 'The crescent tips back and rocks to rest.', ['Tip', 'Rock', 'Rest'], [
    actor('moon', '12px 12px', rock),
  ]),
  shape: 'One crescent: a disc 16 across with a round bite whose edge passes through its centre. It tips back 14 degrees and rocks to rest.',
};
