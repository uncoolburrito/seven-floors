import { expect, test, type Page } from '@playwright/test';

// These run at real speed, without ?fast=1, because they are about how long something
// takes for a person. A test click has no length; a person's press lasts 60 to 100 ms.

async function mashUntilDiesel(page: Page, pressMs: number, gapMs: number): Promise<number> {
  await page.goto('/world/?slide=c1_crank&mute=1');
  await page.getByTestId('bet-3m').click();
  const button = page.getByTestId('crank-mash');
  await expect(button).toBeVisible();
  const box = (await button.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

  const diesel = page.getByTestId('burn-diesel');
  const start = Date.now();
  while ((await diesel.count()) === 0 && Date.now() - start < 30000) {
    await page.mouse.down();
    await page.waitForTimeout(pressMs);
    await page.mouse.up();
    await page.waitForTimeout(gapMs);
  }
  return (Date.now() - start) / 1000;
}

test.describe('V0 at real speed', () => {
  test('mashing the crank button six times a second takes about ten seconds', async ({ page }) => {
    const seconds = await mashUntilDiesel(page, 70, 90);
    expect(seconds).toBeGreaterThan(9);
    expect(seconds).toBeLessThan(13);
    await expect(page.locator('.words-after')).toContainText('Ten seconds of hard cranking');
  });

  test('mashing it two or three times a second takes about ten seconds too', async ({ page }) => {
    const seconds = await mashUntilDiesel(page, 70, 330);
    expect(seconds).toBeGreaterThan(9);
    expect(seconds).toBeLessThan(13);
  });

  test('3.3: the line that says "But watch." comes before the villages run', async ({ page }) => {
    await page.goto('/world/?slide=c3_size&mute=1');
    await page.getByTestId('bet-same').click();
    await page.waitForTimeout(300);
    // Read once, with no retrying: the point is that the line is there while the run is still going.
    expect(await page.getByTestId('next').count()).toBe(0);
    expect(await page.locator('.bet-reaction').textContent()).toBe("Each person's luck is the same. But watch.");
  });

  test('3.3: a verdict comes after the villages have run', async ({ page }) => {
    await page.goto('/world/?slide=c3_size&mute=1');
    await page.getByTestId('bet-small').click();
    await page.waitForTimeout(300);
    expect(await page.getByTestId('next').count()).toBe(0);
    expect(await page.locator('.bet-reaction').textContent()).toBe('');

    await expect(page.getByTestId('next')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('.bet-reaction')).toHaveText('Cosy. But no.');
  });
});
