import { expect, test } from '@playwright/test';
import { ONE_COLORWAY, capture, open } from './helpers';
import { ICON_NAMES } from '../packages/metalui/src/icons/catalog.generated';

// Every product glyph is on the Icons page and plays its act (docs/ICON-MOTION.md) from its key,
// and none moves under reduced motion.
const catalog = (page: import('@playwright/test').Page) =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: 'Glyphs', level: 2, exact: true }) });
const keys = (page: import('@playwright/test').Page) =>
  catalog(page).locator('button.mu-icon-trigger', { has: page.locator('svg.mu-icon') });

for (const colorway of ONE_COLORWAY) {
  test(`every glyph plays its act from its key in ${colorway}`, async ({ page }) => {
    await open(page, '/icons/guide', colorway);
    const all = keys(page);
    const count = await all.count();
    expect(count).toBe(ICON_NAMES.length);
    for (let i = 0; i < count; i++) {
      const key = all.nth(i);
      const svg = key.locator('svg.mu-icon');
      await key.hover();
      await expect(svg, `${await svg.getAttribute('class')} did not play`).toHaveAttribute('data-playing', '');
      await page.mouse.move(0, 0);
    }
    await page.waitForTimeout(1600); // every act back at rest
    await catalog(page).screenshot({ path: capture(`icons-${colorway}`) });
  });
}

test('no glyph moves under reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, '/icons/guide', 'bone');
  const all = keys(page);
  for (let i = 0; i < 6; i++) {
    const key = all.nth(i);
    await key.hover();
    await page.waitForTimeout(150);
    await expect(key.locator('svg.mu-icon')).not.toHaveAttribute('data-playing', '');
    expect(await key.locator('[data-part]').evaluateAll((els) => els.flatMap((el) => el.getAnimations()).length)).toBe(0);
  }
});
