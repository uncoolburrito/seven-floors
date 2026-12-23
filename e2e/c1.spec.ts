import { expect, test } from '@playwright/test';

test('chapter 1: stuff — field, valve 40..10, crank, floor placement', async ({ page }) => {
  await page.goto('/world/?slide=c1_field&fast=1');
  await expect(page.getByTestId('field-count')).toHaveText('0 of 10 sacks');

  for (let i = 0; i < 10; i++) await page.getByTestId('wheat-field').click();
  await expect(page.getByTestId('bet-none')).toBeVisible();
  await page.getByTestId('bet-none').click();
  await expect(page.getByTestId('wasted-taps')).toContainText('wasted taps: 0');
  await page.getByTestId('wheat-field').click();
  await expect(page.getByTestId('wasted-taps')).toContainText('wasted taps: 1');
  await page.getByTestId('next').click();

  await page.getByTestId('use-recipe').click();
  await expect(page.getByTestId('recipe-count')).toHaveText('10 of 40 sacks');
  const hold = page.getByTestId('hold-harvest');
  await hold.dispatchEvent('pointerdown');
  await expect(page.getByTestId('next')).toBeVisible({ timeout: 5000 });
  await hold.dispatchEvent('pointerup');
  await page.getByTestId('next').click();

  const dial = page.getByTestId('dial-gas');
  for (const [idx, val] of ['40', '33', '25', '18', '10'].entries()) {
    await dial.fill(String(idx));
    await dial.dispatchEvent('input');
    await expect(page.getByTestId('valve-readout')).toHaveText(`this field can feed ${val}`);
  }
  await page.getByTestId('next').click();

  await page.getByTestId('bet-25m').click();
  const crankBtn = page.getByTestId('crank-mash');
  await crankBtn.dispatchEvent('pointerdown');
  await expect(page.getByTestId('burn-diesel')).toBeVisible({ timeout: 5000 });
  await crankBtn.dispatchEvent('pointerup');
  await page.getByTestId('burn-diesel').click();
  await page.getByTestId('next').click();

  for (let i = 0; i < 3; i++) await page.getByTestId('stamp-pad').click();
  await page.getByTestId('place-floor').click();
  await expect(page.getByTestId('toast-meter')).toHaveText('toast: 1 of 7 floors');
  await expect(page.getByTestId('next')).toBeVisible();
});
