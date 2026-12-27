import { actor, ease, end, motion, pose, spring, T } from '../motion.mjs';

/* EYE-OFF / the eye is shut
 * Verb/object: conceal the value. The lids have met in one line, with three lashes under it.
 * Receiver: the shut lid presses down 1.2 at 150ms and releases on the part spring.
 * Neighbours: Eye is the same width, open, with its iris; Lock describes access rather than visibility.
 * Forbidden: a slash across an open eye, which crowds to a tangle at 16.
 * Motion-off: the lid and its lashes are whole and unambiguous at 16.
 */
const TIMING = { press: 150, release: 210 };
const lid = [pose(0, T(), ease.accelerate), pose(TIMING.press, T({ y: 1.2 }), ease.smooth), ...spring(TIMING.release, { y: 1.2 }, {}, 'part')];
export const act = {
  body: `<g data-part="lid"><path d="M3.5 10Q12 18.6 20.5 10"/><path d="M6.9 12.75 5.35 15.32M12 14.3v3M17.1 12.75l1.55 2.57"/></g>`,
  study: motion(end(lid), 'The shut lid presses down and releases.', ['Shut', 'Press', 'Release'], [
    actor('lid', '12px 12px', lid),
  ]),
  shape: 'A shut eye as wide as Eye: one lid line 17 wide with three lashes 3 long under it. The lid presses 1.2 down and returns.',
};
