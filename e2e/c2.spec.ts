import { expect, test } from '@playwright/test';

test('chapter 2: people — malthus plate 4.0 to 1.0, levers 326', async ({ page }) => {
  await page.goto('/world/?slide=c2_meet&fast=1');
  await expect(page.getByTestId('bet-same')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('.words-top')).toContainText('FLOOR 2: PEOPLE.');
  await expect(page.getByTestId('plate-readout')).toContainText('4.0×');

  await page.getByTestId('bet-same').click();
  await expect(page.getByTestId('gen-readout')).toHaveText('generation 7 · 40 villagers', { timeout: 6000 });
  await expect(page.getByTestId('plate-readout')).toHaveText('food per head: 1.0×');
  await page.getByTestId('next').click();

  await page.getByTestId('toggle-deaths').click({ force: true });
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 10000 });
  await expect(page.getByTestId('levers-pop')).toContainText('8');
  await page.getByTestId('next').click();

  await page.getByTestId('bet-no').click();
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 4000 });
  await page.getByTestId('next').click();

  await page.getByTestId('place-floor').click();
  await expect(page.getByTestId('next')).toBeVisible();
});
