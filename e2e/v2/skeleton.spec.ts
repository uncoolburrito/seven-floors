/**
 * Milestone V1 skeleton spec: plays s1_tap -> s2_bet -> s3_hold in all 4 WINDOWS
 * across Chromium, Firefox, and WebKit, checking feel, >=1% stage change, keyboard-only play
 * (with arrow keys inside choices), ?beat=, reload, Back, and phone rail dimensions.
 */
import { expect, test } from '@playwright/test';
import {
  WINDOWS,
  expectDecorationInert,
  expectFeel,
  expectStageChanged,
  pulsing,
  stageShot,
  type FrameMemo,
} from './feel';

for (const [name, viewport] of Object.entries(WINDOWS)) {
  test.describe(`v2 skeleton, ${name} ${viewport.width}×${viewport.height}`, () => {
    test.use({ viewport });

    test('plays all three beats passing every experience check', async ({ page }) => {
      const memo: FrameMemo = {};
      await page.goto('/world/v2/?reduce-motion&fast=1');
      await page.waitForFunction(() => document.documentElement.dataset.beat === 's1_tap' && !!document.querySelector('[data-testid="caption"] span'));
      // Wait for font before the first check (addition 9).
      await page.evaluate(() => document.fonts.ready);

      // Addition 10 check on shortPhone / phone rail: 44 px row, 108×20 dots, single-line label.
      if (name === 'shortPhone') {
        const railInfo = await page.evaluate(() => {
          const rail = document.querySelector('[data-testid="rail"]')!.getBoundingClientRect();
          const dots = document.querySelector('.building svg.dots')!.getBoundingClientRect();
          const label = document.querySelector('[data-testid="plate"] span')!;
          const lr = document.createRange();
          lr.selectNodeContents(label);
          return { railH: Math.round(rail.height), dotsW: Math.round(dots.width), dotsH: Math.round(dots.height), labelLines: lr.getClientRects().length };
        });
        expect(railInfo.railH).toBe(44);
        expect(railInfo.dotsW).toBe(108);
        expect(railInfo.dotsH).toBe(20);
        expect(railInfo.labelLines).toBe(1);
      }

      // Beat 1: s1_tap
      await expectFeel(page, memo);
      expect(await pulsing(page)).toEqual(['s1_block']);
      await expectDecorationInert(page);
      const s1Before = await stageShot(page);

      await page.getByRole('button', { name: 'put the floor on the building' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-done', 'true');
      await expectFeel(page, memo);
      await expectStageChanged(page, s1Before); // default 1%
      await page.getByTestId('continue').click();

      // Beat 2: s2_bet (borrowed f1_gas)
      await page.waitForFunction(() => document.documentElement.dataset.beat === 's2_bet' && document.documentElement.dataset.step === '0');
      await expect(page.locator('[data-testid="caption"] span')).toBeVisible();
      await expectFeel(page, memo);
      expect(await pulsing(page)).toEqual(['bet']);
      await expectDecorationInert(page);
      const s2Before = await stageShot(page);

      await page.getByRole('button', { name: '20 sacks' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-done', 'true', { timeout: 5000 });
      await expect(page.locator('[data-label="gap"]')).toHaveText('you said 20 · it was 10');
      await expect(page.getByTestId('plate')).toContainText('1.0×');
      await expectFeel(page, memo);
      await expectStageChanged(page, s2Before); // default 1%
      await page.getByTestId('continue').click();

      // Beat 3: s3_hold
      await page.waitForFunction(() => document.documentElement.dataset.beat === 's3_hold' && document.documentElement.dataset.step === '0');
      await expect(page.locator('[data-testid="caption"] span')).toBeVisible();
      await expectFeel(page, memo);
      expect(await pulsing(page)).toEqual(['s3_field']);
      await expectDecorationInert(page);
      const s3Before = await stageShot(page);

      const field = page.getByRole('button', { name: 'hold to harvest' });
      const box = (await field.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await expect(page.locator('html')).toHaveAttribute('data-done', 'true', { timeout: 5000 });
      await page.mouse.up();
      await expect(page.getByTestId('plate')).toContainText('4.0×');
      await expectFeel(page, memo);
      await expectStageChanged(page, s3Before); // default 1%
    });
  });
}

test('keyboard-only play with arrow keys in choice, ?beat=, reload, Back, and unknown save discard', async ({ page }) => {
  await page.setViewportSize(WINDOWS.laptop);

  // Unknown saved beat is discarded whole.
  await page.goto('/world/v2/?reduce-motion&fast=1');
  await page.evaluate(() => {
    localStorage.setItem('seven_floors_v2', JSON.stringify({
      version: 2,
      beat: 'nonexistent_beat',
      furthest: 'nonexistent_beat',
      floors: [1],
      bets: { f1_gas: '20' },
      choices: {},
      field: { recipe: true, gas: 1, sacks: 40 },
      heat: 'cold',
      village: { size: 10 },
      town: { size: 30 },
      cheat: { shunned: false, topHat: false },
      money: false,
      bank: { state: 'none', patches: [] },
      sound: true,
    }));
  });
  await page.goto('/world/v2/?reduce-motion&fast=1');
  await page.waitForFunction(() => document.documentElement.dataset.beat === 's1_tap');
  await page.evaluate(() => document.fonts.ready);

  // Beat 1 with keyboard alone
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-done', 'true');
  await page.keyboard.press('Space');

  // Beat 2: focus lands on stage (not a flag), arrow keys move between flags
  await page.waitForFunction(() => document.documentElement.dataset.beat === 's2_bet');
  await expect(page.getByTestId('stage')).toBeFocused();
  await page.getByRole('button', { name: '20 sacks' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: '10 sacks' })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('button', { name: '20 sacks' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-done', 'true');
  await expect(page.locator('[data-label="gap"]')).toHaveText('you called it');

  // Back returns to s1_tap and preserves bet
  await page.getByRole('button', { name: 'back one beat' }).click();
  await page.waitForFunction(() => document.documentElement.dataset.beat === 's1_tap');
  expect(await page.evaluate(() => window.__game?.world?.bets.f1_gas)).toBe('10');

  // Deep link ?beat=s3_hold and reload lands at start of s3_hold
  await page.goto('/world/v2/?beat=s3_hold&reduce-motion&fast=1');
  await page.waitForFunction(() => document.documentElement.dataset.beat === 's3_hold' && document.documentElement.dataset.step === '0');
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.beat === 's3_hold' && document.documentElement.dataset.step === '0');
});
