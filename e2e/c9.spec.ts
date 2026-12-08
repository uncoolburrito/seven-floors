import { expect, test } from '@playwright/test';

test('chapter 9: ending — which floor, sandbox, three lines, biggest one, quiet, one breath', async ({ page }) => {
  await page.goto('/world/?slide=c9_which&fast=1');

  const answers = [5, 6, 3, 4, 7, 6, 1, 2];
  for (const f of answers) {
    await page.getByTestId(`which-f${f}`).click();
  }
  await expect(page.getByTestId('which-card')).toHaveText('8 of 8 on the first try.');
  await page.getByTestId('open-sandbox').click();
  await expect(page.getByTestId('sb-c9_sandbox_field')).toBeVisible();
  await page.getByTestId('sb-c9_sandbox_field').click();
  await expect(page.getByTestId('sandbox-back')).toBeVisible();
  await page.getByTestId('sandbox-back').click();
  await page.getByTestId('next').click();

  for (let i = 0; i < 3; i++) await page.getByTestId('three-stamp').click();
  await page.getByTestId('next').click();

  for (const f of [1, 2, 3]) await page.getByTestId(`big-f${f}`).click();
  await page.getByTestId('next').click();

  await expect(page.getByTestId('next')).toBeVisible();
  await page.getByTestId('next').click();

  const hold = page.getByTestId('hold-breath');
  await hold.dispatchEvent('pointerdown');
  await expect(page.getByTestId('play-again')).toBeVisible({ timeout: 6000 });
  await hold.dispatchEvent('pointerup');
});
