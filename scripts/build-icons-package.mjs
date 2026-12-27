// After tsup: finish @unlocalhosted/metalui-icons (packages/icons/dist) with the SVGs and manifests the generators
// already made for the site, so the package and metalui.dev serve the same files.
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import postcss from 'postcss';
import { root } from './lib/emit.mjs';

const from = (path) => root('packages/metalui/public', path);
const to = (path) => root('packages/icons/dist', path);
for (const file of ['index.js', 'life.js', 'frosted.js', 'index.css', 'life.css']) if (!existsSync(to(file))) throw new Error(`packages/icons/dist/${file} is missing; run tsup first`);

rmSync(to('glyphs'), { recursive: true, force: true }); // entry wrappers; the chunks they share stay
mkdirSync(to('svg'), { recursive: true });
cpSync(from('icons/svg'), to('svg'), { recursive: true });
cpSync(from('icons/life/svg'), to('svg/life'), { recursive: true });
cpSync(from('icons/frosted/svg'), to('svg/frosted'), { recursive: true });
for (const [source, target] of [['icons.json', 'icons.json'], ['icons-life.json', 'life.json'], ['icons-frosted.json', 'frosted.json']]) cpSync(from(source), to(target));

// MetalUI's tokens.css is not in this package, so the few rules an icon reads come along with its styles: how strong the
// soft fill is in the dark colorway, and for the life set the tints of the feelings.
function tokenRules(property, selector) {
  const css = postcss.parse(readFileSync(root('packages/metalui/src/components/tokens.css'), 'utf8'));
  css.walkComments((comment) => { comment.remove(); });
  css.walkDecls((decl) => { if (!(decl.prop.startsWith('--') && property.test(decl.prop)) && !selector?.test(decl.parent.selector ?? '')) decl.remove(); });
  for (let empty = true; empty;) {
    empty = false;
    css.walk((node) => { if ((node.type === 'rule' || node.type === 'atrule') && !node.nodes?.length) { node.remove(); empty = true; } });
  }
  return css.toString().replace(/\n\s*\n/g, '\n').trim();
}
const fill = tokenRules(/^--mu-duo-k$/);
const life = tokenRules(/^--mu-(?:duo-k|tint-(?:ember|blush|tide|spark|graphite|dusk|iris))$/, /mu-tint-|mu-untinted/);
if (!fill.includes('--mu-duo-k') || !life.includes('.mu-tint-ember')) throw new Error('icons package: tokens.css no longer has the rules the icons read');
appendFileSync(to('index.css'), `\n${fill}\n`);
appendFileSync(to('life.css'), `\n${life}\n`);
console.log('icons package: SVGs and manifests added');
