import { expect, test } from '@playwright/test';
import { ONE_COLORWAY, open } from './helpers';

// Checkbox press: the press points at the result. Unticked, the well takes the dark on look while held;
// ticked, the key stays dark so the pen can draw the tick back on it after release, and only then goes
// light; releasing commits and dragging off cancels. A checkbox group's row presses
// the same from anywhere on the row.
const wellBg = (el: import('@playwright/test').Locator) => el.evaluate((e) => getComputedStyle(e).backgroundImage);

for (const colorway of ONE_COLORWAY) {
  test(`press previews, release commits, drag-off cancels, in ${colorway}`, async ({ page }) => {
    await open(page, '/components/checkbox-group', colorway);
    const group = page.getByRole('group', { name: 'Export contents', exact: true });
    const photos = group.getByRole('checkbox').nth(2);
    const notes = group.getByRole('checkbox').nth(1);
    const rest = await wellBg(photos);
    const on = await wellBg(notes);

    // Held on an unticked box: the on look; dragged off: nothing changes.
    const b = (await photos.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await expect.poll(() => wellBg(photos)).toBe(on);
    await page.mouse.move(b.x + 300, b.y + 200, { steps: 4 });
    await page.mouse.up();
    await expect(photos).not.toBeChecked();
    await expect.poll(() => wellBg(photos)).toBe(rest);

    // Held on a ticked box's label: the key stays dark; released, it unticks, the tick is drawn back,
    // and then the key goes light.
    const label = group.getByText('Notes', { exact: true });
    const l = (await label.boundingBox())!;
    await page.mouse.move(l.x + 4, l.y + l.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(120);
    expect(await wellBg(notes)).toBe(on);
    await page.mouse.up();
    await expect(notes).not.toBeChecked();
    expect(await wellBg(notes)).toBe(on);
    await expect(notes.locator('.mu-dimple-tick path')).toHaveAttribute('visibility', 'hidden');
    await expect.poll(() => wellBg(notes)).toBe(rest);
  });
}
