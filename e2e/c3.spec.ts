import { expect, test } from '@playwright/test';

test('chapter 3: know-how — creek, copy, size 1/10/100, stick, loss 10/10/6/1/0', async ({ page }) => {
  await page.goto('/world/?slide=c3_alone&fast=1');
  await page.getByTestId('creek-bake').click();
  await page.getByTestId('creek-boil').click();
  await expect(page.getByTestId('creek-ask')).toBeVisible();
  await page.getByTestId('creek-ask').click();
  await page.getByTestId('next').click();

  await page.getByTestId('hand-hoe').click();
  for (let i = 0; i < 3; i++) await page.getByTestId('pick-for-me').click();
  await page.getByTestId('spread-recipe').click();
  await expect(page.getByTestId('copy-count')).toHaveText('know the recipe: 12 of 12 · cost of copying: 0');
  await page.getByTestId('next').click();

  await page.getByTestId('bet-big').click();
  await expect(page.getByTestId('size-result')).toHaveText('recipes each villager can use: 1 · 10 · 100', { timeout: 6000 });
  await page.getByTestId('next').click();

  const hold = page.getByTestId('hold-stick');
  await hold.dispatchEvent('pointerdown');
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 6000 });
  await hold.dispatchEvent('pointerup');
  await page.getByTestId('next').click();

  const dial = page.getByTestId('dial-lines');
  for (const [idx, expected] of ['10', '10', '6', '1', '0'].entries()) {
    await dial.fill(String(idx));
    await dial.dispatchEvent('input');
    await page.getByTestId('run-60-seasons').click();
    await expect(page.getByTestId('loss-readout')).toHaveText(`recipes still known: ${expected} of 10`, { timeout: 4000 });
  }
  await page.getByTestId('next').click();

  await page.getByTestId('place-floor').click();
  await expect(page.getByTestId('next')).toBeVisible();
});
