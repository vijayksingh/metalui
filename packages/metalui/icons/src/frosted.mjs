// The frosted set's catalog: the one place an icon gets its public name, label, category, search words and the two
// lines that say what it does. The drawings and their motion are in src/icons/frosted/glyphs/<file>.ts.
// `npm run generate` (scripts/build-frosted.mjs) turns this into the typed catalog, the named React components,
// icons-frosted.json and the static SVGs, and (scripts/build-frosted-swift.mjs) into what SwiftUI draws from. SwiftUI reads
// frosted-poses.json beside this file: after changing a drawing or an act, run `npm run frosted:bake` first.
//
//   name       what <FrostedIcon name="…"> takes; the component is Frosted<Name>Icon
//   keywords   other words a person might search for
//   hover      what pointing at it shows: a preview
//   click      what selecting it plays: the result, held while `selected` is true
//   file       only when the drawing's file has another name; `export` only when the file holds more than one

export const CATEGORIES = {
  controls: 'Controls',
  interface: 'Interface',
  making: 'Making',
  motion: 'Motion and sound',
  story: 'Story and data',
  things: 'Things',
  writing: 'Writing',
};

const icon = (name, label, category, keywords, hover, click, from = {}) => ({ name, label, category, keywords: keywords.split(' '), hover, click, file: from.file ?? name, export: from.export ?? 'icon' });

export const FROSTED = [
  // controls: what a button does
  icon('play', 'Play', 'controls', 'start video resume pause', 'The play mark leans in and the glass brightens.', 'The mark splits into two pause bars and the film behind steps on.'),
  icon('replay', 'Replay', 'controls', 'again restart loop repeat', 'The arrow winds back a little, loading up.', 'It is let go for one full turn and drags the disc behind round with it.'),
  icon('previous', 'Previous', 'controls', 'back left earlier page', 'The glass arrow draws back, winding up.', 'It shoves the page away and the previous one slides in behind it.', { file: 'pager', export: 'previous' }),
  icon('next', 'Next', 'controls', 'forward right later page', 'The glass arrow draws back, winding up.', 'It shoves the page away and the next one slides in behind it.', { file: 'pager', export: 'next' }),
  icon('step', 'Step', 'controls', 'station stop stage metro train', 'The train shuts its doors and the next station waits.', 'It pulls away, brakes into the next station and opens its doors.'),
  icon('frame-step', 'Frame step', 'controls', 'film projector single advance', 'The claw drops into a sprocket hole.', 'It yanks the strip along exactly one frame and stops dead.'),
  icon('slow', 'Slow motion', 'controls', 'stopwatch speed half timer', 'The stopwatch hand ticks twice at normal pace.', 'The crown stays down and the next tick stretches into one long sweep.'),
  icon('timeline', 'Timeline', 'controls', 'tape measure length duration', 'The tape is pulled out a little.', 'A hand pulls the tape right out and the lock slides across to hold it.'),
  icon('audio', 'Audio', 'controls', 'speaker volume mute unmute', 'The speaker cone draws back, as if before a beat.', 'It pushes out and two arcs of sound leave its mouth.'),
  icon('copy', 'Copy', 'controls', 'duplicate clipboard', 'A glass duplicate peels off the card.', 'It lands on the card behind and a check draws itself.'),
  icon('download', 'Download', 'controls', 'save parcel parachute receive', 'A parcel peeks out under the cloud.', 'It drops, its parachute opens and it drifts down into the tray.'),
  icon('external', 'Open elsewhere', 'controls', 'reference link new window tab arrow', 'The arrow leans further out of the box.', 'It shoots away and a new window grows open where it went.'),
  icon('open-larger', 'Open larger', 'controls', 'expand enlarge fullscreen zoom', 'An expand mark comes out of the corner.', 'The corner is pulled out and the card grows to full size, picture and all.'),
  icon('close', 'Close', 'controls', 'shut dismiss cabinet doors', 'The two glass doors swing a little toward each other.', 'They swing shut and meet in the middle with a knock.'),
  icon('reset', 'Reset', 'controls', 'clear wipe erase clean slate', 'A squeegee settles on the slate’s left side.', 'It sweeps across once and wipes the scribble away under its edge.'),
  icon('search', 'Search', 'controls', 'find magnifier lens look', 'The lens drifts along and each word swells under it.', 'It settles on one word and a ring draws round it.'),
  icon('compare', 'Compare', 'controls', 'before after split divider', 'The divider eases in and the end of the line bends.', 'It sweeps across, bends the whole line into an ease and comes back to the middle.'),
  icon('versions', 'Versions', 'controls', 'alternatives history variants deck', 'The top card lifts at its corner.', 'It goes round behind the stack and the next version is on top.'),
  icon('formatting', 'Formatting', 'controls', 'align tidy format prettify', 'The card’s edge lifts, ready to turn.', 'It turns over and the same three bars are lined up.'),
  icon('try-it', 'Try it', 'controls', 'write draw practice pen', 'The nib touches down and a bead of ink gathers.', 'It writes a shaky line that smooths into a clean curve behind the nib.'),

  // interface: the parts and patterns of an app
  icon('switch', 'Switch', 'interface', 'patterns toggle on off setting', 'The knob swells and colour gathers at its edge.', 'It runs to the other end and drags the colour along the track behind it.'),
  icon('selection', 'Selection', 'interface', 'radio option choice pick', 'The dot leans toward the second ring.', 'It stretches across, lands in the next ring and squashes round.'),
  icon('menus', 'Menus', 'interface', 'command dropdown options context', 'The highlight slides down to the middle item.', 'The item presses in, springs back and gets a check.'),
  icon('navigation', 'Navigation', 'interface', 'tabs wayfinding pages', 'The indicator stretches toward the second tab.', 'It goes, and the page slides across under it.'),
  icon('scrolling', 'Scrolling', 'interface', 'list momentum flick overscroll', 'The list is drawn up a hair.', 'It is flicked, coasts to the end, stretches and springs back.'),
  icon('gestures', 'Gestures', 'interface', 'touch drag swipe finger', 'A fingertip touches the glass and a ring spreads under it.', 'It drags the card and lets go, and the card flies on and springs back.'),
  icon('forms', 'Forms', 'interface', 'validation clipboard approve submit', 'A stamp comes over the form.', 'It presses down and leaves its mark: a ring with a check.'),
  icon('filtering', 'Filtering', 'interface', 'filter funnel sort narrow', 'The funnel is shaken.', 'The circles run through into the cup and the square jams in the cone.'),
  icon('lists', 'Lists', 'interface', 'data records file cabinet', 'A finger walks along the file’s tabs.', 'One record is pulled up out of the file and held.'),
  icon('feedback', 'Feedback', 'interface', 'service bell status respond notify', 'A finger rests on the bell’s plunger.', 'The plunger is struck, and the dome shivers and rings.'),
  icon('loading', 'Loading', 'interface', 'hourglass wait progress time', 'The first grains trickle through.', 'The sand runs down until it is all in the bottom.'),
  icon('text-editing', 'Text editing', 'interface', 'typewriter type write letters', 'A type arm rises, ready.', 'Three letters strike, the bell rings and the carriage slides home.'),
  icon('surfaces', 'Surfaces', 'interface', 'overlay sheet blind modal window', 'A hand tugs the cord and the blind dips.', 'The frosted blind runs down, bounces at the sill and softens the view.'),
  icon('layout', 'Layout', 'interface', 'foldable columns reflow phone', 'The folding phone opens a crack.', 'It opens on its hinge and the text reflows into two columns.'),
  icon('layout-motion', 'Make room', 'interface', 'layout motion insert reorder cards', 'The middle two cards lean apart, looking up.', 'They shuffle aside, the glass card drops in and they lean back against it.'),
  icon('responsive', 'Responsive', 'interface', 'volume web phone browser adapt device', 'The component lifts off the browser window.', 'It travels to the phone and refits itself to the smaller screen on the way.'),
  icon('huge-canvas', 'Huge canvas', 'interface', 'viewport minimap pan zoom map', 'The canvas is nudged under the view.', 'It travels across while the minimap’s box keeps up with it.'),

  // making: design and build
  icon('design', 'Design', 'making', 'vector corner radius handle', 'A curve handle draws out of the card’s corner.', 'It is dragged out, and all four corners round to follow it.'),
  icon('type', 'Type', 'making', 'typography letters font aa', 'The letters lift off the line and loosen apart.', 'The A lands, then the a, and the second knock pulls them into a word.'),
  icon('colour', 'Colour', 'making', 'color dropper beaker palette light', 'A bead swells at the dropper’s tip.', 'The drop falls and the colour blooms out through the water.'),
  icon('spacing', 'Spacing', 'making', 'rhythm accordion gap even', 'The accordion breathes in a little.', 'It is pulled open and its bunched folds spread out evenly.'),
  icon('alignment', 'Alignment', 'making', 'balance level picture straight', 'The crooked picture sways toward level.', 'It swings level, and a guide draws across both tops.'),
  icon('standards', 'Standards', 'making', 'rules ruler set square quality', 'The set square slides partway to the next mark.', 'It seats on the mark and a check draws on the glass.'),
  icon('craft', 'Craft', 'making', 'trim cut knife finish edge', 'The knife comes down onto the grid line.', 'It cuts down the line and the ragged edge falls away.'),
  icon('rendering', 'Rendering', 'making', 'pixels heart stitch embroidery', 'The needle comes down over the gap.', 'The last square fills in and the heart, whole, beats once.'),
  icon('blocks', 'Building blocks', 'making', 'primitives shapes pieces house', 'A hand picks up the glass block.', 'It is set on the dark block, the triangle goes on top, and it is a house.'),
  icon('build-up', 'Build up', 'making', 'assemble wireframe plan slots', 'The image is held up over its slot.', 'It drops in, then the title, then the button, each into its place.'),
  icon('sketch', 'Sketch', 'making', 'concepts icon idea draft pencil', 'The wobbly lines ease toward straight.', 'Each side pulls true and the outline fills in as a clean icon.'),
  icon('trace', 'Trace', 'making', 'copy film shot by shot study', 'The pen lifts, ready.', 'It finishes the traced line and the film steps on to the next shot.'),
  icon('annotation', 'Annotation', 'making', 'mark label callout circle note', 'A dashed ring hovers round the figure.', 'A pen circles it, a leader line runs out and a label pops at its end.'),
  icon('drafting', 'Drafting', 'making', 'drawings blueprint set square rule', 'The set square nudges along the rule.', 'It slides along and stops, and a pencil rules a line up its edge.'),
  icon('internals', 'Internals', 'making', 'making circuit board screws inside', 'The first screw backs out a hair.', 'All four turn out, the panel swings off and the board lights up.'),
  icon('toolbox', 'Toolbox', 'making', 'tools wrench screwdriver utilities', 'The clasps flip up and the wrench nudges loose.', 'It rises out, turns once in the air and drops back with a clank.'),
  icon('workshop', 'Workshop', 'making', 'desk lamp light studio bench', 'The lamp’s shade turns toward the board.', 'It lights, leans in, and a pool of light opens on the sheet.'),

  // motion and sound
  icon('motion', 'Motion', 'motion', 'animation easing curve ball', 'The ball draws back a hair.', 'It leaves slowly, overshoots, and draws its own curve behind it.'),
  icon('transition', 'Transition', 'motion', 'shared element morph hero', 'The thumbnail lifts toward you.', 'It grows into the next screen’s hero while the rows make way.'),
  icon('keyframe', 'Keyframe', 'motion', 'volume playhead diamond film', 'The playhead scrubs partway through the frame.', 'It plays to the end, where the frame beneath turns into a keyframe.'),
  icon('flipbook', 'Flipbook', 'motion', 'techniques pages animation frames', 'The thumb lifts the pages’ edge further.', 'The pages flip one after another and the drawn ball hops across them.'),
  icon('cradle', 'Newton’s cradle', 'motion', 'principles physics cause effect momentum', 'A hand draws the left ball back.', 'It falls, hits the row, and the far ball flies out.'),
  icon('feel', 'Feel', 'motion', 'jelly squash wobble interaction', 'A fingertip comes down over the jelly.', 'It springs up, wobbles and flicks the cherry off its top.'),
  icon('surprise', 'Surprise', 'motion', 'moves jack in the box pop overshoot', 'The crank turns and the lid rattles.', 'The flaps fly open and the jack pops out too far, then settles.'),
  icon('before-after', 'Before and after', 'motion', 'change onion skin compare', 'The after shows as a dashed outline.', 'The shape becomes it and leaves a dashed ghost where it was.'),
  icon('depth-parallax', 'Depth', 'motion', 'parallax layers camera landscape', 'The camera eases aside and the layers part.', 'It pans: the tree slides furthest, the hill less, the mountains least.'),
  icon('multiplane', 'Multiplane', 'motion', 'occlusion layers hide reveal', 'The near glass leans in.', 'It passes in front of the circle, which comes out a star.'),
  icon('cinemagraph', 'Cinemagraph', 'motion', 'photo water loop still', 'The water stirs at its left edge.', 'A ripple runs across and only the water keeps moving.'),
  icon('tile', 'World tile', 'motion', 'tile kit map river grid', 'The tile lowers and turns to fit.', 'It drops in, the river runs on across it and a pine pops up.'),
  icon('sound', 'Sound', 'motion', 'waveform hit thud clip', 'The ball winds up above a quiet clip.', 'It drops, and the line spikes on the frame it lands.'),
  icon('music', 'Music', 'motion', 'record vinyl turntable song', 'The tonearm lifts, cueing.', 'The needle drops into the groove and the record starts to turn.'),
  icon('rhythm', 'Rhythm', 'motion', 'drum sticks beat tempo', 'A stick lifts off the drum.', 'The sticks beat long, short, short, long, and a ring leaves with each strike.'),

  // story and data
  icon('storyboard', 'Storyboard', 'story', 'board panels shots comic', 'The little figure lifts a foot.', 'It hops from panel to panel and leaves a pale copy in each.'),
  icon('script', 'Script', 'story', 'megaphone page words narration', 'The page starts to curl.', 'It rolls itself into a megaphone and sound goes out of its mouth.'),
  icon('scene', 'Scene', 'story', 'moments clapperboard take film', 'The clapper lifts open.', 'It claps shut and the scene number rolls over to the next.'),
  icon('crop', 'Crop', 'story', 'frame composition thirds picture', 'The four corners twitch inward.', 'They snap round the figure, and the thirds grid flashes.'),
  icon('media', 'Media', 'story', 'canvas paint brush fish picture', 'The brush lifts toward the canvas.', 'One stroke closes into a fish, which blinks and swims off.'),
  icon('snow-globe', 'Snow globe', 'story', 'visual language world winter', 'It rocks and two flakes lift.', 'It is shaken, and the snow drifts down round the house.'),
  icon('chart', 'Chart', 'story', 'evidence bars graph data target', 'The bars stir up.', 'They grow one by one, and the last breaks through the dashed line.'),
  icon('scales', 'Scales', 'story', 'argument balance weigh evidence', 'A first weight hovers over the empty pan.', 'Three drop in, and the third swings the beam over.'),
  icon('structure', 'Structure', 'story', 'tower blocks stack stable', 'The dark block slides out a little.', 'It is pulled free; the tower sways and stands.'),

  // things: places, people and objects
  icon('home', 'Home', 'things', 'house door start welcome', 'The windows light up.', 'A cursor knocks twice, the door opens and light spills out.'),
  icon('folder', 'Folder', 'things', 'files documents directory', 'A page rises and tips the front open.', 'The page lifts clear, and the front falls shut.'),
  icon('calendar', 'Calendar', 'things', 'date day schedule event', 'The page lifts toward you.', 'It stays lifted.'),
  icon('cards', 'Cards', 'things', 'stack notes documents', 'The front card lifts toward you.', 'It stays lifted.'),
  icon('people', 'People', 'things', 'users team person contacts', 'The front person lifts toward you.', 'They stay lifted.'),
  icon('launch', 'Launch', 'things', 'icons app dock bounce open', 'The app swells, as a dock magnifies it.', 'It bounces on the dock and the light under it comes on.'),
  icon('entries', 'Entries', 'things', 'register index log contents', 'One line starts to slide out of the page.', 'It opens into a card, and a ball pops up along its arc.'),
  icon('vocabulary', 'Vocabulary', 'things', 'speech bubble word glossary chat', 'The bubble’s three dots drift together.', 'They bounce in a wave and run together into one word.'),
  icon('bookshelf', 'Bookshelf', 'things', 'skills books guide library learn', 'The leaning book tips toward upright.', 'It is pushed into the row, and each book rocks in turn.'),
  icon('stickers', 'Stickers', 'things', 'peel star label badge', 'One corner lifts, ready to peel.', 'It peels off the sheet and lands a little to one side.'),
  icon('alarm', 'Alarm', 'things', 'hook clock bell wake reminder', 'The hammer leans toward a bell.', 'It rattles bell to bell, and the clock hops on its feet.'),

  // writing: each pen writes its own letter; three letters in three materials
  icon('pencil', 'Pencil', 'writing', 'graphite draw edit eraser', 'It lifts off the paper.', 'It writes again, makes a wrong stroke, flips over and rubs it out.'),
  icon('fountain-pen', 'Fountain pen', 'writing', 'nib ink calligraphy sign', 'It lifts off the paper.', 'The nib writes its letter again, thick going down and thin going up.'),
  icon('ballpoint', 'Ballpoint', 'writing', 'biro pen ink', 'It lifts, a bead of ink at the ball.', 'It rolls its letter out again in a thin even line.'),
  icon('brush', 'Brush', 'writing', 'paint watercolour stroke', 'It lifts, a bead of paint at its tip.', 'It paints its letter again, pressing on every downstroke.'),
  icon('neon', 'Neon marker', 'writing', 'felt tip glow bright', 'It lifts, a bead of ink at the felt.', 'It draws its letter again, then the line flickers on.'),
  icon('prism', 'Rainbow pencil', 'writing', 'prism colours stripes', 'It lifts, a bead of colour at the point.', 'It writes its letter again in all its colours.'),
  icon('glitter', 'Glitter pen', 'writing', 'gel sparkle shine', 'It lifts, a bead of ink at the point.', 'It writes its letter again, and the ink sparkles.'),
  icon('highlighter', 'Highlighter', 'writing', 'marker emphasis band', 'It lifts, a bead of ink at the chisel.', 'It sweeps its line again, then the next one down.'),
  icon('letter-stack', 'Stacked letter', 'writing', 'stack sign painted layers extrusion', 'The layers behind the letter ease apart.', 'They step out deep, one after the other.'),
  icon('letter-candy', 'Candy letter', 'writing', 'candy glossy sweet puffy', 'The letter swells a little.', 'It puffs up full while a shine runs round it.'),
  icon('letter-glass', 'Glass letter', 'writing', 'glass tube light glint', 'The lit panel behind it edges over.', 'It slides behind the whole letter, and a glint runs along the tube.'),
];
