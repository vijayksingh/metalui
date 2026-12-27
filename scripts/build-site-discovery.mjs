// Publish one crawlable HTML document per docs route, plus discovery files.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const vite = await createServer({
  root: resolve(root, 'apps/docs'),
  server: { middlewareMode: true },
  appType: 'custom',
});
const { NAV } = await vite.ssrLoadModule('/src/app/nav.ts');
const iconPages = await vite.ssrLoadModule('/src/app/icon-pages.ts');
const ICON_PAGES = [...iconPages.ICON_PAGES, ...iconPages.FROSTED_PAGES];
await vite.close();
const dist = resolve(root, 'apps/docs/dist');
const origin = 'https://metalui.dev';
const template = readFileSync(resolve(dist, 'index.html'), 'utf8');
if (!template.includes('<div id="root"></div>') || !template.includes('<title>MetalUI</title>')) {
  throw new Error('Unexpected Vite HTML template; update site discovery replacements');
}
const manifest = JSON.parse(readFileSync(resolve(dist, 'components.json'), 'utf8'));
const components = new Map(manifest.components.map((item) => [item.name, item]));
const partDescriptions = new Map();
for (const family of ['components', 'blocks']) {
  const directory = resolve(root, `packages/metalui/src/${family}`);
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const metaPath = resolve(directory, entry.name, 'meta.json');
    if (!existsSync(metaPath)) continue;
    const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
    if (meta.page && meta.description) partDescriptions.set(meta.page, meta.description);
  }
}

const descriptions = {
  '/components': 'All the MetalUI controls, grouped by what they are for. Try each one on the page, then open it for the React and SwiftUI code.',
  '/': 'React and SwiftUI components that look and move like physical hardware: soft plastic, smoked glass, metal, and keys that press in. Open source, in alpha.',
  '/overview': 'What is in MetalUI and where to start: the components, the materials they are made of, how they move, and the guides for coding agents.',
  '/layers': 'How MetalUI is put together, from the small parts to the components, canvas objects, tools and places built from them.',
  '/foundations': 'The rules behind the materials, colour, type, spacing, radius, elevation and motion in MetalUI, with examples you can adjust.',
  '/foundations/color': 'The light and dark versions of MetalUI (bone and graphite), its text and status colours, and the tints for feelings.',
  '/foundations/typography': 'The fonts, weights and line spacing MetalUI uses, and which text style goes where.',
  '/foundations/radius': 'The corner sizes MetalUI uses, and how a rounded thing sits inside another rounded thing.',
  '/foundations/spacing': 'The spacing scale of MetalUI, in steps of four, and the name for each distance between two things.',
  '/foundations/sizing': 'How tall the controls are and how big their icons get, across buttons, fields and the rest.',
  '/foundations/elevation': 'The five heights a MetalUI surface can have, what each one is made of, and when to use it.',
  '/foundations/materials': 'How MetalUI draws bone, graphite, frost, metal and glass, with the CSS and the SwiftUI side by side.',
  '/foundations/sound': 'Play the sounds MetalUI makes, and see how each one goes with a movement.',
  '/foundations/motion': 'The springs, distances and durations behind MetalUI, and what happens when someone asks for less motion.',
  '/foundations/transitions': 'What changes, and how, when a MetalUI control is pressed, selected or opened.',
  '/changelog': 'What changed in each release of @unlocalhosted/metalui, newest first, with links to npm and the release tag.',
  '/performance': 'What MetalUI costs a laptop: work while idle, wake-ups and bytes shipped, measured on a separate machine, with what the numbers don\'t prove.',
  '/wip': 'What isn\'t finished in MetalUI: SwiftUI placeholders, blocks that only exist in React, and the open items by topic.',
  '/blocks/studio-week': 'One week of a canvas workspace on a dot display, hour by hour, with counts for notes, regions and confirmed cues.',
  '/blocks/ai-composer': 'A chat box for an AI app, built from MetalUI: a composer that grows, attachments, a model picker, and replies you can stop, copy or retry.',
  '/blocks/share-panel': 'A sharing panel built from MetalUI: drop files to upload them, invite people by email, and turn a share link on and copy it.',
  '/blocks/availability-picker': 'A booking screen built from MetalUI: pick a call length, a day in the next six weeks and a free time in your time zone, then confirm.',
  '/blocks/task-inbox': 'A task list built from MetalUI, with search and views, selecting several tasks to complete, assign, snooze or delete, and Undo.',
  '/blocks/settings': 'A settings screen built from MetalUI: a checked profile form, notification switches, light or dark, and a save bar that counts your changes.',
  '/icons': 'Animated icons for React and SwiftUI in two styles, with SVG downloads. Hover one to see it move, then copy the code.',
  '/icons/morph': 'Any MetalUI line icon can turn into any other when a control changes state. Try pairs here and see each step.',
  '/icons/life': 'Animated icons for meals, feelings, people, places, weather and everyday moments.',
  '/icons/frosted': '100 animated glass icons for React. Each previews on hover and acts out its meaning when clicked, in 13 colours. Free, with SVG downloads.',
  '/icons/life/guide': 'How to use the MetalUI life icons on a line of text: the whole set, how a feeling is drawn, which words find each icon, and the rules for tint and motion.',
  '/components/swatch': 'A glossy colour chip with a readable colour code on it. Click it to choose a new colour.',
  '/components/cue': 'Marks dates, amounts, tags and other things it recognises in your text. The letters don\'t move.',
  '/components/lens-bar': 'Shows which filter is on, how many things match and where they came from, and changes how the results are shown.',
  '/components/memory-scrubber': 'A slider that takes a canvas back into its past, with a button that brings it back to now.',
};

// What a page is called in a list of search results, where its name in the menu ("Color & ink") doesn't say its subject.
const searchTitles = {
  '/blocks': 'Complete UI blocks for React and SwiftUI',
  '/blocks/ai-composer': 'Streaming AI chat composer UI block',
  '/blocks/studio-week': 'Weekly canvas schedule UI block',
  '/components': 'React and SwiftUI components',
  '/foundations': 'Design system foundations: materials, color, and motion',
  '/foundations/color': 'Bone and graphite color palette and ink tokens',
  '/foundations/elevation': 'Surface elevation levels and material shadows',
  '/foundations/materials': 'CSS and SwiftUI material recipes for glass and metal',
  '/foundations/motion': 'Spring motion and reduced motion rules',
  '/foundations/principles': 'Soft hardware design system principles',
  '/foundations/radius': 'Border radius scale and nested corners',
  '/foundations/sizing': 'Control height and icon sizing scale',
  '/foundations/sound': 'Tactile UI sound gestures paired with motion',
  '/foundations/spacing': 'Four point spacing scale for UI layouts',
  '/foundations/transitions': 'UI state transitions for press, selection, and panels',
  '/foundations/typography': 'Type scale, font roles, and line spacing',
  '/icons': 'Animated React, SwiftUI, and SVG icons',
  '/icons/frosted': 'Frosted glass icons for React, animated',
  '/instruments': 'Canvas selection, drawing, and toolbar components',
  '/layers': 'Component architecture: parts, controls, and canvas',
  '/objects': 'Canvas folder, card, and connector components',
  '/overview': 'React and SwiftUI component library, an overview',
  '/parts': 'UI primitives: surfaces, labels, LEDs, and keycaps',
  '/performance': 'What MetalUI costs: idle CPU, wake-ups and bundle size',
  '/places': 'Canvas region, filter lens, and history components',
  '/wip': 'What isn\'t finished: SwiftUI gaps and open items',
};

// A nav item can point at a section of a page (a path ending in #section); the page is the route.
const pageOf = (to) => to.split('#')[0];
const labelOf = (path) => path === '/' ? 'MetalUI' : NAV.find(group => group.to === path)?.label ?? NAV.flatMap((group) => group.items).find((item) => pageOf(item.to) === path)?.label ?? ICON_PAGES.find(icon => icon.to === path)?.label;
const paths = ['/', ...new Set([...NAV.flatMap((group) => [...(group.to ? [group.to] : []), ...group.items.map((item) => pageOf(item.to))]), ...ICON_PAGES.map(icon => icon.to)])];
const routerSource = readFileSync(resolve(root, 'apps/docs/src/app/routes.tsx'), 'utf8');
const routerPaths = [...routerSource.matchAll(/\bpath:\s*'([^']+)'/g)]
  .map((match) => match[1] === '/' ? '/' : `/${match[1]}`)
  .filter((path) => path !== '/*' && !path.includes(':'));
routerPaths.push(...ICON_PAGES.map(icon => icon.to));
if (paths.length !== routerPaths.length || paths.some((path) => !routerPaths.includes(path))) {
  throw new Error('Docs navigation and router routes differ; update both before publishing discovery pages');
}
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const escapeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

// A search result shows about 160 characters: keep whole sentences that fit, else cut at a word.
const MAX_DESCRIPTION = 160;
function fit(text) {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= MAX_DESCRIPTION) return clean;
  let out = '';
  for (const sentence of clean.split(/(?<=[.!?])\s+/)) {
    if ((out ? `${out} ${sentence}` : sentence).length > MAX_DESCRIPTION) break;
    out = out ? `${out} ${sentence}` : sentence;
  }
  if (out) return out;
  return `${clean.slice(0, MAX_DESCRIPTION - 1).replace(/\s+\S*$/, '').replace(/[.,;:]$/, '')}…`;
}

/** An icon's own line says only how it moves ("the sun moves on"). In a list of results that needs the rest: what it is, and what for. */
function iconDescription(icon) {
  if (!icon) return undefined;
  const act = icon.description.trim().replace(/\.$/, '');
  return `${icon.label} icon for ${icon.kind === 'frosted' ? 'React' : 'React and SwiftUI'}, from MetalUI's ${icon.kind} set (${icon.category.toLowerCase()}). On hover, ${act[0].toLowerCase()}${act.slice(1)}. Copy the code or download the SVG.`;
}

function pageFor(path) {
  const name = path.split('/').at(-1);
  const component = path.startsWith('/components/') ? components.get(name) : undefined;
  const label = labelOf(path);
  if (!label) throw new Error(`Missing navigation label for ${path}`);
  const description = component?.description ?? partDescriptions.get(path) ?? NAV.find(group => group.to === path)?.description ?? iconDescription(ICON_PAGES.find(icon => icon.to === path)) ?? descriptions[path === '/foundations/principles' ? '/foundations' : path === '/icons/guide' ? '/icons' : path];
  if (!description) throw new Error(`Missing search description for ${path}`);
  return {
    // A block shares its name with a component (Settings), and two pages must not share a title.
    title: path === '/' ? 'MetalUI: React and SwiftUI components that look like hardware' : searchTitles[path] ? `${searchTitles[path]} | MetalUI` : `${label}${path.startsWith('/blocks/') ? ' block for React' : component ? ' component for React' : ICON_PAGES.some(icon => icon.to === path) ? ` ${ICON_PAGES.find(icon => icon.to === path).kind} icon` : ''} | MetalUI`,
    description: fit(description),
    canonical: `${origin}${path}`,
    agent: component ? `${origin}/r/${component.name}.md` : `${origin}/AI.md`,
    label,
    component,
  };
}

/**
 * The day each page's own words last changed, for the sitemap. A date is never made up: search engines
 * stop reading them when it is. The site publishes a fingerprint and a date for every page
 * (/site-dates.json), and the next build compares with it: the same words keep their date, other words
 * get today's. When the live file can't be read, the sitemap goes out without dates.
 * scripts/site-dates.first.json holds the dates for the first time, from each page's last commit.
 */
async function datesFor(words) {
  const first = JSON.parse(readFileSync(resolve(root, 'scripts/site-dates.first.json'), 'utf8'));
  const before = await fetch(`${origin}/site-dates.json`, { signal: AbortSignal.timeout(8000) })
    .then(async (response) => (response.status === 404 ? {} : response.ok ? response.json() : null)).catch(() => null);
  if (!before) return {};
  const today = new Date().toISOString().slice(0, 10);
  // The first time, a page whose date nobody knows gets none. Later, a page the live site lacks is new today.
  const begun = Object.keys(before).length > 0;
  return Object.fromEntries(Object.entries(words).map(([path, text]) => {
    const print = createHash('sha256').update(text).digest('hex').slice(0, 16);
    const was = before[path];
    return [path, { words: print, changed: was ? (was.words === print ? was.changed : today) : begun ? today : first[path] }];
  }));
}

function staticContent(path, page) {
  const groups = NAV.map((group) => `<section><h2>${group.to ? `<a href="${escapeHtml(group.to)}">${escapeHtml(group.label)}</a>` : escapeHtml(group.label)}</h2><ul>${[...group.items, ...(group.to === '/icons' ? ICON_PAGES : [])].map((item) => `<li><a href="${escapeHtml(item.to)}">${escapeHtml(item.label)}</a></li>`).join('')}</ul></section>`).join('');
  const guide = page.component ? `<p><a href="${escapeHtml(page.agent)}">Read the ${escapeHtml(page.label)} agent guide</a> · <a href="${origin}/r/${escapeHtml(page.component.name)}.json">Copy registry source</a></p>` : '';
  const guideText = page.component ? readFileSync(resolve(dist, `r/${page.component.name}.md`), 'utf8') : '';
  const excerpts = ['Use it for', "Don't use it for"].map((heading) => {
    const section = guideText.split(`## ${heading}\n`)[1]?.split('\n## ')[0];
    const bullets = section?.split('\n').filter((line) => line.startsWith('- ')).map((line) => `<li>${escapeHtml(line.slice(2).replace(/[*`]/g, ''))}</li>`);
    return bullets?.length ? `<section><h2>${escapeHtml(heading)}</h2><ul>${bullets.join('')}</ul></section>` : '';
  }).join('');
  return `<div class="discovery-page"><header><a href="/">MetalUI</a><span> / Soft Hardware</span></header><main><p class="discovery-kicker">React · SwiftUI · agent guides</p><h1>${escapeHtml(page.label)}</h1><p>${escapeHtml(page.description)}</p>${excerpts}${guide}<p><a href="/overview">Explore the documentation</a> · <a href="/llms.txt">Agent index</a> · <a href="https://github.com/vijayksingh/metalui">Source on GitHub</a></p></main><nav aria-label="Documentation">${groups}</nav></div>`;
}

function htmlFor(path, page) {
  const pageType = path === '/' ? 'SoftwareSourceCode' : 'TechArticle';
  const schema = path === '/' ? {
    '@context': 'https://schema.org', '@type': pageType, name: 'MetalUI', description: page.description,
    url: origin, codeRepository: 'https://github.com/vijayksingh/metalui',
    programmingLanguage: ['TypeScript', 'Swift'], license: 'https://opensource.org/license/mit',
  } : {
    '@context': 'https://schema.org', '@type': pageType, headline: page.label,
    description: page.description, url: page.canonical, isPartOf: { '@type': 'WebSite', name: 'MetalUI', url: origin },
  };
  const head = `    <title>${escapeHtml(page.title)}</title>\n` +
    `    <meta name="description" content="${escapeHtml(page.description)}" />\n` +
    `    <link rel="canonical" href="${page.canonical}" />\n` +
    `    <meta property="og:type" content="${path === '/' ? 'website' : 'article'}" />\n` +
    `    <meta property="og:site_name" content="MetalUI" />\n` +
    `    <meta property="og:title" content="${escapeHtml(page.title)}" />\n` +
    `    <meta property="og:description" content="${escapeHtml(page.description)}" />\n` +
    `    <meta property="og:url" content="${page.canonical}" />\n` +
    `    <meta property="og:image" content="${origin}/og.png" />\n` +
    `    <meta property="og:image:width" content="2400" />\n` +
    `    <meta property="og:image:height" content="1260" />\n` +
    `    <meta property="og:image:alt" content="MetalUI: UI components that feel like real objects, for React and SwiftUI" />\n` +
    `    <meta name="twitter:card" content="summary_large_image" />\n` +
    `    <meta name="twitter:image" content="${origin}/og.png" />\n` +
    `    <meta name="twitter:title" content="${escapeHtml(page.title)}" />\n` +
    `    <meta name="twitter:description" content="${escapeHtml(page.description)}" />\n` +
    `    <link rel="alternate" type="text/markdown" href="${page.agent}" title="Agent guide" />\n` +
    `    <script type="application/ld+json">${escapeJson(schema)}</script>`;
  const fallbackStyle = `<style>.discovery-page{font:16px/1.6 system-ui,sans-serif;max-width:1080px;margin:auto;padding:32px;color:#252524;background:#f1eee7}.discovery-page a{color:inherit}.discovery-page header{font-weight:700}.discovery-page header span,.discovery-kicker{color:#62625d}.discovery-page main{padding:80px 0 48px}.discovery-page h1{font-size:clamp(40px,7vw,76px);line-height:1.05;letter-spacing:-.05em}.discovery-page main>p{max-width:680px}.discovery-page nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:24px;border-top:1px solid #c9c5bb}.discovery-page nav ul{list-style:none;padding:0}.discovery-page nav li{padding:3px 0}</style>`;
  return template
    .replace(/    <title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>\s*<link rel="alternate"[^>]*>/, `${head}\n${fallbackStyle}`)
    .replace('<div id="root"></div>', `<div id="root">${staticContent(path, page)}</div>`);
}

const pages = Object.fromEntries(paths.map((path) => [path, pageFor(path)]));
const byTitle = new Map();
for (const [path, page] of Object.entries(pages)) byTitle.set(page.title, [...(byTitle.get(page.title) ?? []), path]);
for (const [title, at] of byTitle) if (at.length > 1) throw new Error(`Two pages share the title "${title}": ${at.join(', ')}`);
for (const [path, page] of Object.entries(pages)) {
  const filename = path === '/' ? 'index.html' : `${path.slice(1)}.html`;
  const target = resolve(dist, filename);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, htmlFor(path, page));
}
writeFileSync(resolve(dist, 'site-meta.json'), JSON.stringify(Object.fromEntries(Object.entries(pages).map(([path, { title, description, canonical, agent }]) => [path, { title, description, canonical, agent }])), null, 2) + '\n');
// The social card, captured from the landing page by scripts/build-og.mjs.
copyFileSync(resolve(root, 'apps/docs/og.png'), resolve(dist, 'og.png'));
writeFileSync(resolve(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
// The links around a page are the same everywhere, so they don't count as its words.
const dates = await datesFor(Object.fromEntries(Object.entries(pages).map(([path, page]) => [path, `${page.title}\n${staticContent(path, page).split('<nav ')[0]}`])));
if (Object.keys(dates).length > 0) writeFileSync(resolve(dist, 'site-dates.json'), `${JSON.stringify(dates)}\n`);
// The public file that lets Footfall tell Bing when a page changes (IndexNow).
writeFileSync(resolve(dist, '25f667b5ce12d5dd299749ff2e8131c5.txt'), '25f667b5ce12d5dd299749ff2e8131c5');
writeFileSync(resolve(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((path) => `  <url><loc>${origin}${path}</loc>${dates[path]?.changed ? `<lastmod>${dates[path].changed}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
writeFileSync(resolve(dist, '404.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page not found | MetalUI</title></head><body><main><h1>Page not found</h1><p><a href="/">Go to MetalUI</a></p></main></body></html>\n');
console.log(`site discovery: ${paths.length} pages, sitemap, robots.txt, and 404`);
