import { expect, test } from '@playwright/test';
import { ONE_COLORWAY, capture, open } from './helpers';

// Lens bar (the FilterBar composition): names the question, counts, says the source; switches views;
// close ends it.
for (const colorway of ONE_COLORWAY) {
  test(`switch views and close a lens in ${colorway}`, async ({ page }) => {
    await open(page, '/components/lens-bar', colorway);
    const bar = page.getByRole('toolbar', { name: 'Filter: open tasks about the poster' });
    await expect(bar).toContainText('open tasks about the poster');
    await expect(bar).toContainText('6');
    const views = bar.getByRole('radiogroup', { name: 'View' });
    await views.getByRole('radio').nth(1).click();
    await expect(views.getByRole('radio').nth(1)).toBeChecked();
    await page.locator('section', { hasText: 'Playground' }).first().screenshot({ path: capture(`lens-bar-${colorway}`) });
    await bar.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(bar).toHaveCount(0);
    await expect(page.getByText('Closed. Use Open again')).toBeVisible();
    // A selection lens has no pin; the me lens has no views.
    await expect(page.getByRole('toolbar', { name: 'Filter: me' }).getByRole('radiogroup')).toHaveCount(0);
  });
}
