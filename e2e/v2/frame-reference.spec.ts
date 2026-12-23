/**
 * Runs the experience checks against docs/frame-reference.html, in the four windows.
 * It shows what a beat that passes looks like, and it keeps the checks themselves honest.
 * It opens the file directly, so it needs no server.
 */
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import {
  WINDOWS,
  changedShare,
  expectDecorationInert,
  expectFeel,
  expectStageChanged,
  pulsing,
  stageShot,
  wordsOnScreen,
  type FrameMemo,
} from './feel';

const url = `${pathToFileURL(resolve('docs/frame-reference.html')).href}?reduce-motion`;

// The page is opened as a local file, which only Chromium does without extra set-up.
test.skip(({ browserName }) => browserName !== 'chromium', 'opens a local file');

for (const [name, viewport] of Object.entries(WINDOWS)) {
  test.describe(`frame reference, ${name} ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    test('one beat passes every experience check from start to finish', async ({ page }) => {
      const memo: FrameMemo = {};
      await page.goto(url);
      await page.waitForFunction(() => document.documentElement.dataset.step === '0' && document.querySelector('[data-live="pulse"]'));
      await page.evaluate(() => document.fonts.ready);

      // Step 0: the bet. Three flags, one ring, one decision.
      await expectFeel(page, memo);
      expect(await pulsing(page)).toEqual(['bet']);
      await expectDecorationInert(page);
      const atStart = await stageShot(page);

      // Space does not skip a beat that has not been played.
      await page.keyboard.press('Space');
      await expect(page.locator('html')).toHaveAttribute('data-step', '0');

      // Bet with the thing itself: plant a flag on the post.
      await page.getByRole('button', { name: '20 sacks' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-step', '1');
      await expectFeel(page, memo);
      expect(await pulsing(page)).toEqual(['valve']);

      // The world answers: four stops down, and the pile follows.
      const valve = page.getByRole('slider', { name: 'the gas valve' });
      for (let stop = 1; stop <= 4; stop++) {
        await valve.click();
        await page.waitForTimeout(80);
      }
      await expect(page.locator('html')).toHaveAttribute('data-step', '2');
      await expect(page.locator('[data-label="count"]')).toHaveText('10 of 10 sacks');
      await expect(page.locator('[data-label="gap"]')).toHaveText('you said 20 · it was 10');
      await expect(page.getByTestId('plate')).toContainText('1.0×');
      await expectFeel(page, memo);
      await expectStageChanged(page, atStart);
      await expect(page.getByTestId('continue')).toBeHidden();

      // The goal is stated and the way to it is ringed: turn it back on.
      await expect(page.locator('[data-note="q"]')).toHaveText('Better turn it back on.');
      for (let stop = 3; stop >= 0; stop--) {
        await valve.click();
        await page.waitForTimeout(80);
      }
      await expect(page.locator('html')).toHaveAttribute('data-done', 'true');
      await expect(page.getByTestId('plate')).toContainText('4.0×');
      await expectFeel(page, memo);
      expect(await pulsing(page)).toEqual(['continue']);
      await expect(page.getByTestId('continue')).toBeFocused();

      // The valve is still a toy (a quiet ring), and Continue is one key away.
      await expect(valve).toHaveAttribute('data-live', 'idle');
      await page.keyboard.press('Space');
      await expect(page.locator('html')).toHaveAttribute('data-done', 'false');
    });

    test('the checks can tell a changed stage from an unchanged one', async ({ page }) => {
      await page.goto(url);
      await page.waitForFunction(() => document.documentElement.dataset.step === '0');
      await page.evaluate(() => document.fonts.ready);
      const a = await stageShot(page);
      const b = await stageShot(page);
      // Two pictures of a still stage are the same to within a few stray pixels.
      expect(await changedShare(page, a, b)).toBeLessThan(0.0005);
      // The caption (23 words) and the question (12); the count on the pile is a label and is not counted.
      expect(await wordsOnScreen(page)).toBe(35);
    });
  });
}
