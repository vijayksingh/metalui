// The site's favicon: the wordmark (apps/docs/src/ui/Wordmark.tsx) cut down to one letter. The same enamel, red meeting
// graphite at a clean seam, and one chrome M across it. The seam stands at the M's last stem, so red keeps the larger
// share it has in the wordmark. Run it by hand after changing the drawing; the files it writes are committed.
//
//   npm run favicon        writes packages/metalui/public/{favicon.svg, favicon.ico, apple-touch-icon.png}
//   CHROME=<path>          a Chromium to draw with, when Playwright's own isn't installed
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { root } from './lib/emit.mjs';

const stops = (list) => list.map(([at, color, opacity]) => `<stop offset="${at}" stop-color="${color}"${opacity === undefined ? '' : ` stop-opacity="${opacity}"`}/>`).join('');
const gradient = (id, list) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops(list)}</linearGradient>`;

const SEAM = 45;
// The M on the 64 grid: stems 9 wide, so they hold at 16 px (2.25 px each).
const M = 'M10 50V14H19L32 28.5L45 14H54V50H45V28.5L32 43L19 28.5V50Z';

/** `bleed`: square to the edges with no rim, for a phone's home screen, which cuts its own corners. */
function favicon({ bleed = false } = {}) {
  const corner = bleed ? 0 : 15;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>${[
    gradient('r', [[0, '#EA392E'], [0.55, '#C81F17'], [1, '#A1150F']]),
    gradient('g', [[0, '#424247'], [0.6, '#242427'], [1, '#161618']]),
    gradient('c', [[0, '#FFFFFF'], [0.24, '#ECEDEF'], [0.46, '#BFC1C5'], [0.53, '#FFFFFF'], [0.74, '#DDDFE1'], [1, '#ABADB1']]),
    gradient('h', [[0, '#FFFFFF', 0.26], [1, '#FFFFFF', 0]]),
  ].join('')}<clipPath id="k"><rect width="64" height="64" rx="${corner}"/></clipPath></defs>`
    + `<g clip-path="url(#k)"><rect width="64" height="64" fill="url(#r)"/><rect x="${SEAM}" width="${64 - SEAM}" height="64" fill="url(#g)"/><rect width="64" height="22" fill="url(#h)"/></g>`
    + (bleed ? '' : `<rect x=".5" y=".5" width="63" height="63" rx="${corner - 0.5}" fill="none" stroke="#FFFFFF" stroke-opacity=".18"/>`)
    + `<path d="${M}" fill="#000000" fill-opacity=".32" transform="translate(0 1.5)"/><path d="${M}" fill="url(#c)"/></svg>\n`;
}

/** An .ico holding PNGs, one per size. */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, png }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...images.map(({ png }) => png)]);
}

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const page = await browser.newPage();
async function draw(svg, size) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  return page.screenshot({ omitBackground: true });
}
const images = [];
for (const size of [16, 32, 48]) images.push({ size, png: await draw(favicon(), size) });
const touch = await draw(favicon({ bleed: true }), 180);
await browser.close();

const out = (name) => root('packages/metalui/public', name);
writeFileSync(out('favicon.svg'), favicon());
writeFileSync(out('favicon.ico'), ico(images));
writeFileSync(out('apple-touch-icon.png'), touch);
console.log('favicon: favicon.svg, favicon.ico (16, 32, 48) and apple-touch-icon.png written');
