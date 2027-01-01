/**
 * Lays component pages out from left to right and from right to left, and lists whatever isn't at the mirror image of
 * its usual place. The docs site has to be running.
 *
 *   node e2e/break/mirror.mjs                     every component
 *   node e2e/break/mirror.mjs switch progress     these pages
 *   SITE=http://localhost:4195 node …             another address
 *   CHROMIUM=/path/to/chrome node …               another browser than the one Playwright asks for
 *
 * Words that wrap inside a sentence, a canvas, and what keeps its order on purpose (code, a size, a code field, time)
 * are listed as well: read the list, it isn't a pass or a fail. Each line gives how far off it is, how wide it is and
 * its classes. A thing is listed once, and not again for what it holds. The docs site's own frame has four of its own:
 * the # beside a heading, the Copy buttons, the X-ray key and the commas in its code.
 */
import { chromium } from '@playwright/test';
import { readdirSync } from 'node:fs';

const site = process.env.SITE ?? 'http://127.0.0.1:4193';
const all = new URL('../../packages/metalui/src/components/', import.meta.url);
const pages = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(all, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

/** Every box on the page, by its place in the tree. */
const boxes = () => {
  const rows = [], width = document.documentElement.clientWidth;
  const walk = (el, path) => {
    if (el.matches('pre, code, canvas, [class*="dialkit"]') || (el.closest('svg') && el.tagName !== 'svg')) return;
    const box = el.getBoundingClientRect();
    rows.push({ path, left: box.left, wide: box.width, tall: box.height, width, tag: el.tagName.toLowerCase(), cls: String(el.className.baseVal ?? el.className).slice(0, 90), text: (el.textContent ?? '').trim().slice(0, 24) });
    [...el.children].forEach((child, i) => walk(child, `${path}/${i}`));
  };
  walk(document.querySelector('main') ?? document.body, '');
  return rows;
};

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const views = [];
for (const dir of ['ltr', 'rtl']) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' });
  // From the first moment, as in an app: a page turned round while it runs shows faults of its own.
  await context.addInitScript((dir) => {
    const set = () => { if (document.documentElement) document.documentElement.dir = dir; };
    set(); new MutationObserver(set).observe(document, { childList: true });
  }, dir);
  views.push(await context.newPage());
}

for (const name of pages) {
  try {
    const [usual, turned] = await Promise.all(views.map(async (page) => {
      await page.goto(`${site}/components/${name}`, { waitUntil: 'load', timeout: 20_000 });
      await page.waitForTimeout(800);
      return page.evaluate(boxes);
    }));
    const there = new Map(turned.map((row) => [row.path, row])), off = new Map(), seen = new Map();
    for (const a of usual) {
      const b = there.get(a.path);
      if (!b || b.tag !== a.tag || a.wide < 3 || a.tall < 1) continue;
      const by = Math.round(b.left - (a.width - a.left - a.wide));
      off.set(a.path, by);
      const own = by - (off.get(a.path.slice(0, a.path.lastIndexOf('/'))) ?? 0);
      if (Math.abs(own) <= 2) continue;
      const key = `${a.tag} ${a.cls}`, first = seen.get(key);
      if (first) first.times += 1; else seen.set(key, { own, wide: Math.round(a.wide), text: a.text, times: 1 });
    }
    if (seen.size) console.log(`\n${name}`);
    for (const [key, row] of seen) console.log(`  ${String(row.own).padStart(5)} px  ${row.wide} wide  x${row.times}  ${key}  “${row.text}”`);
  } catch (error) { console.log(`\n${name}\n  ${String(error).split('\n')[0]}`); }
}
await browser.close();
